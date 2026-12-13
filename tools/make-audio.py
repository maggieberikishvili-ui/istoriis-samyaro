# -*- coding: utf-8 -*-
"""
ისტორიის სამყარო - თეორიული ბარათების აუდიო (Azure, ქართული ხელოვნური ხმა)
---------------------------------------------------------------------------
გაკვეთილის თეორიულ ბარათებს ხმად აქცევს და ინახავს:
  assets/audio/<გაკვეთილი>/<ნაბიჯი>-<ჰეში>.mp3
და ანახლებს js/audio-manifest.js-ს (lesson.js მისით აჩენს 🔊 ღილაკს).

გამოყენება (პროექტის საქაღალდიდან):
  python3 tools/make-audio.py grade-8 g8-l37            - აუდიოს დამზადება
  python3 tools/make-audio.py grade-8 g8-l37 --print    - მხოლოდ ტექსტის ნახვა (ხმის გარეშე)
  python3 tools/make-audio.py grade-8 g8-l37 --eleven   - ElevenLabs-ით (ავტორის ხმის კლონი) - იხ. ქვემოთ

ხმა: Azure (ka-GE-EkaNeural). ავტორის ნამდვილი ხმით ჩაწერილი ბარათები (tools/record.py, ფაილი <ნაბიჯი>-rec-<ჰეში>.mp3)
ამ სკრიპტით არ იცვლება და არ იშლება.
--eleven: ElevenLabs-ის support-ის თქმით (2026-12-12), 18 წლამდე მომხმარებლების აპში მათი აუდიო მხოლოდ Enterprise
ხელშეკრულებით შეიძლება - მოსწავლის გაკვეთილებისთვის ავტორის თანხმობის გარეშე ნუ გამოიყენებ.

გასაღებები (პროექტის გარეთ - არასოდეს git-ში ან ჩატში!):
  ~/.config/istoriis-samyaro/elevenlabs.env     ELEVENLABS_API_KEY=sk_…
  ~/.config/istoriis-samyaro/azure-speech.env   AZURE_SPEECH_KEY=…  AZURE_SPEECH_REGION=swedencentral

უკვე დამზადებული ფაილი თავიდან არ მზადდება (ჰეში ტექსტზეა დამოკიდებული):
ბარათის ტექსტი თუ შეიცვალა, ახალი ფაილი მზადდება, ძველი იშლება.
"""
import hashlib
import http.client
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request
from xml.sax.saxutils import escape

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JSC = "/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc"
KEY_FILE = os.path.expanduser("~/.config/istoriis-samyaro/azure-speech.env")
ELEVEN_KEY_FILE = os.path.expanduser("~/.config/istoriis-samyaro/elevenlabs.env")
ELEVEN_VOICE = "uy6jjDKAnXDZY69h1Txu"   # „georgian voice-Maggie“ - ავტორის ხმის კლონი
ELEVEN_MODEL = "eleven_v4"
MANIFEST = os.path.join(ROOT, "js", "audio-manifest.js")

VOICE = "ka-GE-EkaNeural"   # ქალის ხმა
RATE = "-5%"                # ოდნავ ნელა - მოსწავლისთვის
PITCH = "-5%"               # ოდნავ დაბალი ტონი (ავტორმა აირჩია 3 ვარიანტიდან)
STYLE = ""                  # Azure-ის სტილი (მაგ. „friendly“) - ქართულ ხმას შეიძლება არ ჰქონდეს

# პაუზები (მილიწამი)
PAUSE_TITLE = 700           # სათაურის შემდეგ
PAUSE_ITEM = 500            # სიის პუნქტებს შორის
PAUSE_FACT = 600            # „საინტერესო ფაქტის“ წინ
PAUSE_ASIDE = 200           # ფრჩხილების გარშემო

# ---------- ტექსტის მომზადება ხმისთვის ----------

ORDINALS = [None, "პირველი", "მეორე", "მესამე", "მეოთხე", "მეხუთე", "მეექვსე", "მეშვიდე", "მერვე",
            "მეცხრე", "მეათე", "მეთერთმეტე", "მეთორმეტე", "მეცამეტე", "მეთოთხმეტე", "მეთხუთმეტე",
            "მეთექვსმეტე", "მეჩვიდმეტე", "მეთვრამეტე", "მეცხრამეტე", "მეოცე", "ოცდამეერთე",
            "ოცდამეორე", "ოცდამესამე", "ოცდამეოთხე", "ოცდამეხუთე",
            "ოცდამეექვსე", "ოცდამეშვიდე", "ოცდამერვე", "ოცდამეცხრე", "ოცდამეათე"]
ROMAN = {"I": 1, "V": 5, "X": 10}


def roman_to_int(s):
    total = 0
    for i, ch in enumerate(s):
        v = ROMAN[ch]
        total += -v if i + 1 < len(s) and ROMAN[s[i + 1]] > v else v
    return total


def big_ordinal(n):
    """124 → „ას ოცდამეოთხე“, 68 → „სამოცდამერვე“, 112 → „ას მეთორმეტე“ (21–999)."""
    words = number_words(n).split(" ")
    last = words[-1]
    small = n % 20 if "და" in last else n % 100
    if "და" in last:
        head = last.rsplit("და", 1)[0]
        last = head + "და" + ("მეერთე" if small == 1 else ORDINALS[small])
    elif 0 < small < 20:
        last = "მეერთე" if small == 1 else ORDINALS[small]
    else:
        last = "მე" + last[:-1] + "ე" if last.endswith("ი") else "მე" + last + "ე"
    return " ".join(words[:-1] + [last])


def ordinal(n, suffix=""):
    word = ORDINALS[n] if 0 < n < len(ORDINALS) else str(n)
    if not suffix:
        return word
    # „II-ის“ → „მეორის“, „III-მ“ → „მესამემ“, „IV-ს“ → „მეოთხეს“
    if suffix[0] in "აეიოუ" and word.endswith("ე"):
        word = word[:-1]
    if suffix[0] in "აეიოუ" and word.endswith("ი"):
        word = word[:-1]
    # მიცემითი: „პეტრე I-ს“ → „პირველს“ (არა „პირველის“), „IV-ს“ → „მეოთხეს“
    if suffix == "ს" and word.endswith("ი"):
        word = word[:-1]
    # მოთხრობითი: „ბაიაზიდ I-მა“ → „პირველმა“, „II-მა“ → „მეორემ“
    if suffix == "მა":
        if word.endswith("ი"):
            word = word[:-1]
        else:
            suffix = "მ"
    return word + suffix


# ---------- რიცხვები სიტყვებით (Azure „1204 წელს“-ს „ათას ორას ოთხი წელს“-ად კითხულობს) ----------

UNITS = ["", "ერთი", "ორი", "სამი", "ოთხი", "ხუთი", "ექვსი", "შვიდი", "რვა", "ცხრა", "ათი",
         "თერთმეტი", "თორმეტი", "ცამეტი", "თოთხმეტი", "თხუთმეტი", "თექვსმეტი", "ჩვიდმეტი",
         "თვრამეტი", "ცხრამეტი"]
TWENTIES = {1: "ოც", 2: "ორმოც", 3: "სამოც", 4: "ოთხმოც"}
HUNDREDS = ["", "ას", "ორას", "სამას", "ოთხას", "ხუთას", "ექვსას", "შვიდას", "რვაას", "ცხრაას"]

# სიტყვები, რომელთა წინ რიცხვი ბოლო „ი“-ს კარგავს: „ოთხ წელს“, „ოცდაშვიდ ნოემბერს“
SHORT_BEFORE = ("წელს", "წლამდე", "იანვარს", "თებერვალს", "მარტს", "აპრილს", "მაისს", "ივნისს",
                "ივლისს", "აგვისტოს", "სექტემბერს", "ოქტომბერს", "ნოემბერს", "დეკემბერს", "საათში", "მილიონამდე")


def below_100(n):
    if n < 20:
        return UNITS[n]
    tens, rest = divmod(n, 20)
    return TWENTIES[tens] + ("ი" if rest == 0 else "და" + UNITS[rest])


def number_words(n):
    """1204 → „ათას ორას ოთხი“ (სრული ფორმა)."""
    if n == 0:
        return "ნული"
    parts = []
    millions, n = divmod(n, 1000000)
    if millions:
        parts.append(("" if millions == 1 else number_words(millions) + " ") + "მილიონ")
    thousands, n = divmod(n, 1000)
    if thousands:
        parts.append(("" if thousands == 1 else number_words(thousands) + " ") + "ათას")
    hundreds, n = divmod(n, 100)
    if hundreds:
        parts.append(HUNDREDS[hundreds])
    if n:
        parts.append(below_100(n))
    else:
        parts[-1] += "ი"  # „ათასი“, „ორასი“
    return " ".join(parts)


def short_form(words):
    """„ოთხი“ → „ოთხ“ (არსებითის წინ: „ოთხ წელს“); „რვა“, „ცხრა“ არ იცვლება."""
    return words[:-1] if words.endswith("ი") else words


def ablative(words):
    """„ორი“ → „ორიდან“, „რვა“ → „რვიდან“."""
    return words + "დან" if words.endswith("ი") else words[:-1] + "იდან"


def terminative(words):
    """„ოთხი“ → „ოთხამდე“, „რვა“ → „რვამდე“."""
    return (words[:-1] if words.endswith("ი") else words) + ("ამდე" if words.endswith("ი") else "მდე")


def say_numbers(t):
    # დიაპაზონი „1202–1204“ → „ათას ორას ორიდან ათას ორას ოთხამდე“
    t = re.sub(r"\b(\d{1,4})\s*[–-]\s*(\d{1,4})\b(?!-)",
               lambda m: ablative(number_words(int(m.group(1)))) + " " + terminative(number_words(int(m.group(2)))), t)

    def one(m):
        words = number_words(int(m.group(1)))
        nxt = m.group(2)
        # მიცემითი („125 ვაჭარს“) → მოკლე ფორმა; ნათესაობითი („1330 წლის“) - სრული
        dative = nxt.endswith("ს") and not nxt.endswith("ის")
        upto = nxt.endswith("მდე")  # „6 იანვრამდე“ → „ექვს იანვრამდე“
        return (short_form(words) if nxt.startswith(SHORT_BEFORE) or dative or upto else words) + " " + nxt

    # რიცხვი + შემდეგი სიტყვა; „1204-ში“-ის მსგავს ფორმებს Azure-ს ვუტოვებთ
    t = re.sub(r"\b(\d{1,4}) ([ა-ჰ]+)", one, t)
    t = re.sub(r"\b(\d{1,4})\b(?!-)", lambda m: number_words(int(m.group(1))), t)
    return t


# შემოკლებები და უცხო სიტყვები (ახალი ცუდად წაკითხული სიტყვა → აქ დაამატე)
REPLACE = [
    (r"ჳ", "ვი"),                                       # ძველი ასო „ვიე“ (სოლომონისთჳს)
    (r"\b60-ობით", "სამოცობით"),                       # „60-ობით ითვლიდნენ“ (g7w-l2)
    (r"ერთნაირად ჟღერდა (\S) ti\.", r"ერთნაირად ჟღერდა \1 ტი."),   # შუმერული ti (g7w-l48)
    (r"ლათინურად cuneus", "ლათინურად კუნეუს"),          # g7w-l48
    (r"\b2 მეტრსა", "ორ მეტრსა"),                      # „2 მეტრსა და 25 სანტიმეტრს“ (g7w-l50)
    (r"(წელთაღრიცხვით) \((?:ძვ|ახ)\. ?წ\.\)", r"\1"),  # „ძველი წელთაღრიცხვით (ძვ. წ.)“ - ორჯერ არ წაიკითხოს
    (r"\s*\(ქრ\.შ-(?:მდე|დან)\)", ""),                  # „ქრისტეშობამდე (ქრ.შ-მდე)“ - სრული სიტყვა უკვე ნათქვამია
    (r"(?<![ა-ჰ])ქრ\.შ-მდე", "ქრისტეშობამდე"),
    (r"(?<![ა-ჰ])ქრ\.შ-დან", "ქრისტეშობიდან"),
    (r"23:01-ზე", "ოცდასამ საათსა და ერთ წუთზე"),     # კაპიტულაციის დრო (g9-l77)
    (r" \((D-Day|Little Boy|Fat Man)\)", ""),          # ინგლისური სახელები ფრჩხილებში - არ იკითხება
    (r"№227-ის", "ნომერ ორას ოცდაშვიდის"), (r"№", "ნომერი "),   # ბრძანება №227
    (r"\b224-ე", "ორას ოცდამეოთხე"),                  # 224-ე დივიზია
    (r"\b38-ე", "ოცდამეთვრამეტე"),                     # 38-ე პარალელი (კორეა)
    (r"„ვოსტოკ-1“-მა", "„ვოსტოკ-ერთმა“"), (r"„ვოსტოკ-1“-ით", "„ვოსტოკ-ერთით“"),
    (r"„სპუტნიკ-2“-ით", "„სპუტნიკ-ორით“"),
    (r"\s*\(კგბ\)", ""),                                # „უშიშროების სამსახური (კგბ)“ - სრული სახელი უკვე ნათქვამია
    (r"\bdissidens\b", "დისიდენს"),                    # ლათინური სიტყვა ქართულად წაიკითხოს
    (r"\s*\(The Plastic People of the Universe\)", ""),     # ინგლისური სახელი ხმით არ იკითხება
    (r"„My Way“ \(„ჩემი გზით“\)", "„ჩემი გზით“"),
    (r"\s*\(რუს\. [А-Яа-яЁё]+\)", ""),                # რუსული სიტყვა ფრჩხილებში ხმით არ იკითხება
    (r"\s*\(დსთ\)", ""),
    (r"(\d+)%-ზე", r"\1 პროცენტზე"),
    (r"(\d+)–(\d+) ათასი", r"\1 ათასიდან \2 ათასამდე"),  # „200–250 ათასი“ → „ორასი ათასიდან ორას ორმოცდაათ ათასამდე“
    (r"Human Rights Watch-?", "ჰიუმან რაიტს უოჩ"),        # ორგანიზაციის სახელი ქართულად წაიკითხოს
    (r"აშშ-დან", "ამერიკის შეერთებული შტატებიდან"),        # აბრევიატურა (g9-l90)
    (r"\bAES\b", "ეი ი ეს"),                                # ამერიკული კომპანია (g9-l91)
    (r"\bautos\b", "აუტოს"), (r"\bnomos\b", "ნომოს"),     # ბერძნული სიტყვები (g9-l87)                  # „90%-ზე მეტმა“ → „ოთხმოცდაათ პროცენტზე მეტმა“
    (r"(\d+)%-მა", r"\1-მა პროცენტმა"),
    (r"\b2,5 მილიონ", "ორნახევარ მილიონ"),
    (r"\s*\((?:გფრ|გდრ)\)", ""),                     # სრული სახელი უკვე ნათქვამია
    (r"გდრ-(?=[ა-ჰ])", "აღმოსავლეთ გერმანი"),          # „გდრ-ის“ → „აღმოსავლეთ გერმანიის“
    (r"გფრ-(?=[ა-ჰ])", "დასავლეთ გერმანი"),
    (r"(?<![ა-ჰ])გფრ(?![ა-ჰ-])", "დასავლეთ გერმანია"),
    (r"(\d) მ\)", r"\1 მეტრი)"),                     # (5642 მ)
    (r"\bfasces\b", "ფასკეს"),                       # ლათ. „წკნელების კონა“
    (r"drôle de guerre", "დროლ დე გერ"), (r"\bSitzkrieg", "ზიცკრიგ"), (r"\bBlitzkrieg", "ბლიცკრიგ"),
    (r"\bBBC", "ბი-ბი-სი"),
    (r"\btotus\b", "ტოტუს"),
    (r"\b46-ე\b", "ორმოცდამეექვსე"),                 # „46-ე მერიდიანი“
    (r"\b46°-სა", "ორმოცდაექვს გრადუსსა"),            # 1529 წლის ხელშეკრულება
    (r"\b142°-ს", "ას ორმოცდაორ გრადუსს"),
    (r"(?<![A-Za-z])C ვიტამინ", "ცე ვიტამინ"),
    (r"(?<![ა-ჰ])პორტ\.", "პორტუგალიურად"),
    (r"(?<![ა-ჰ])ესპ\.", "ესპანურად"),
    (r"(?<![ა-ჰ])იტალ\.", "იტალიურად"),
    (r"\b5–6 დეკემბერ", "ხუთ-ექვს დეკემბერ"),        # დღეების დიაპაზონი თვესთან
    (r"(?<![ა-ჰ])ე\. ?წ\.", "ეგრეთ წოდებული"),
    # ძვ. წ. / ახ. წ. / ჩვ. წ. - რიცხვის, საუკუნის, „წლების“ წინ ნათესაობითში („ძველი წელთაღრიცხვის V საუკუნე“),
    # სხვაგან - სახელობითში („(ძვ. წ.)“ → „ძველი წელთაღრიცხვა“)
    (r"(?<![ა-ჰ])ძვ\. ?წ\.(?= *(?:\d|[IVXL]+\b|წ|საუკ|ათასწ|სს))", "ძველი წელთაღრიცხვის"),
    (r"(?<![ა-ჰ])ახ\. ?წ\.(?= *(?:\d|[IVXL]+\b|წ|საუკ|ათასწ|სს))", "ახალი წელთაღრიცხვის"),
    (r"(?<![ა-ჰ])ჩვ\. ?წ\.(?= *(?:\d|[IVXL]+\b|წ|საუკ|ათასწ|სს))", "ჩვენი წელთაღრიცხვის"),
    (r"(?<![ა-ჰ])ძვ\. ?წ\.", "ძველი წელთაღრიცხვა"),
    (r"(?<![ა-ჰ])ქრ\. ?შ\.-მდე", "ქრისტეშობამდე"),
    (r"(?<![ა-ჰ])ქრ\. ?შ\.", "ქრისტეშობიდან"),
    (r"(?<![ა-ჰ])ქ\. ?შ\.", "ქრისტეს შობიდან"),
    (r"(?<![ა-ჰ])ქ\. ?წ\.", "ქრისტეს წინარე"),
    (r"(?<![ა-ჰ])ახ\. ?წ\.", "ახალი წელთაღრიცხვა"),
    (r"(?<![ა-ჰ])ქრ\. ?შ\.-მდე", "ქრისტეშობამდე"),
    (r"(?<![ა-ჰ])ქრ\. ?შ\.", "ქრისტეშობიდან"),
    (r"(?<![ა-ჰ])ჩვ\. ?წ\.", "ჩვენი წელთაღრიცხვა"),
    (r"(?<![ა-ჰ])მაგ\.", "მაგალითად"),
    (r"(?<![ა-ჰ])დაახლ\.", "დაახლოებით"),
    (r"(?<![ა-ჰ])სხვ\.", "სხვა"),
    (r"(?<![ა-ჰ])წმ\.", "წმინდა"),
    (r"(?<![ა-ჰ])ბერძნ\.", "ბერძნულად"),
    (r"(?<![ა-ჰ])ლათ\.", "ლათინურად"),
    (r"(?<![ა-ჰ])გერმ\.", "გერმანულად"),
    (r"(?<![ა-ჰ])ფრანგ\.", "ფრანგულად"),
    (r"(?<![ა-ჰ])არაბ\.", "არაბულად"),
    (r"(?<![ა-ჰ])სპარს\.", "სპარსულად"),
    (r"(?<![ა-ჰ])თურქ\.", "თურქულად"),
    (r"\bUNESCO-?", "იუნესკო"),
    (r"\bDictatus Papae\b", "დიქტატუს პაპე"),
    (r"\bland\b", "ლანდ"),
    (r"\btag\b", "ტაგ"),
    (r"(?<![ა-ჰ])ინგლ\.", "ინგლისურად"),
    (r"(?<![ა-ჰ])კმ-(?=[ა-ჰ])", "კილომეტრ"),
    (r"(?<![ა-ჰ])კგ-(?=[ა-ჰ])", "კილოგრამ"),
    (r"(?<![ა-ჰ])კგ(?![ა-ჰ])", "კილოგრამი"),
    (r"(?<![ა-ჰ])კმ(?![ა-ჰ])", "კილომეტრი"),
    # ლათინური/ბერძნული სიტყვები (მე-7 კლასი) - ქართული ასოებით, რომ ქართულმა ხმამ წაიკითხოს
    (r"\bchronos\b", "ქრონოს"), (r"\blogos\b", "ლოგოს"), (r"\bethnos\b", "ეთნოს"),
    (r"\bsaecularis\b", "სეკულარის"),
    (r"\bpalaios\b", "პალაიოს"), (r"\bmesos\b", "მესოს"), (r"\bneos\b", "ნეოს"), (r"\blithos\b", "ლითოს"), (r"\bmikros\b", "მიკროს"),
    (r"\baeneus\b", "ენეუს"), (r"\bantiquus\b", "ანტიკვუს"), (r"\barchaios\b", "არქაიოს"),
    (r"\bepigraphē\b", "ეპიგრაფე"), (r"\bScience\b", "საიენს"),
    (r"\bgrapho\b", "გრაფო"), (r"\bmageia\b", "მაგეია"), (r"\banima\b", "ანიმა"),
    (r"\bglobe\b", "გლოუბ"), (r"\bres publica\b", "რეს პუბლიკა"), (r"\bveto\b", "ვეტო"),
    (r"\bpublicum\b", "პუბლიკუმ"), (r"\bprivatum\b", "პრივატუმ"), (r"\bcivile\b", "ცივილე"),
    (r"\bius\b", "იუს"), (r"\bgladius\b", "გლადიუს"), (r"\bimperator\b", "იმპერატორ"),
    (r"\bentente cordiale\b", "ანტანტ კორდიალ"),
    (r"\btank\b", "ტენკ"),
    (r"\bde jure\b", "დე იურე"), (r"\bde facto\b", "დე ფაქტო"),
    (r"\s*\(სსრკ(?:, საბჭოთა კავშირი)?\)", ""),  # „კავშირი (სსრკ)“ - სრული სახელი უკვე ნათქვამია
    (r"სსრკ-ის", "საბჭოთა კავშირის"),  # აბრევიატურას ხმა ასოებად ვერ კითხულობს
    (r"(?<![\d.,])\b1 (?=(?:იანვ|თებერვ|მარტ|აპრილ|მაის|ივნის|ივლის|აგვისტო|სექტემბ|ოქტომბ|ნოემბ|დეკემბ))", "პირველ "),  # „1 აგვისტოს“
    (r"\bMare Nostrum\b", "მარე ნოსტრუმ"), (r"\bPax Romana\b", "პაქს რომანა"),
    (r"\s*/\s*", " ან "),
    (r"\s*\+\s*", " და "),
]


def stem(words):
    """ბოლო „ი“-ს მოშორება: „სამოცი“ → „სამოც“ (სუფიქსის წინ)."""
    return words[:-1] if words.endswith("ი") else words


def number_forms(t):
    """რიცხვი სუფიქსით/შემოკლებით - say_numbers-მდე."""
    # „ბრძანება #00447“ → „ნომერი ნული ნული ოთხას ორმოცდაშვიდი“
    t = re.sub(r"#(0*)(\d+)", lambda m: "ნომერი " + "ნული " * len(m.group(1)) + number_words(int(m.group(2))), t)
    # „1 700–1 800“ → „1700–1800“ (დიაპაზონის წესი ქვემოთ წაიკითხავს)
    t = re.sub(r"\b(\d{1,3})[ \u00a0](\d{3})(?=\s*[–-]\s*\d)", r"\1\2", t)
    t = re.sub(r"(?<=[–-])(\d{1,3})[ \u00a0](\d{3})\b", r"\1\2", t)
    # „1,7 მილიონი“ → „ერთი მილიონ შვიდასი ათასი“
    t = re.sub(r"\b(\d{1,3}),(\d) მილიონ([ა-ჰ]*)", lambda m: number_words(int(m.group(1))) + " მილიონ " + number_words(int(m.group(2)) * 100) + " ათას" + m.group(3), t)
    # „527–565 წწ.“ → „ხუთას ოცდაშვიდიდან ხუთას სამოცდახუთ წლამდე“
    t = re.sub(r"(\d{1,4})\s*[–-]\s*(\d{1,4}) (?:წწ\.|წლებში)",
               lambda m: ablative(number_words(int(m.group(1)))) + " " + short_form(number_words(int(m.group(2)))) + " წლამდე", t)
    # „800 წ.“ → „რვაასი წელი“
    t = re.sub(r"(\d{1,4}) წ\.", lambda m: number_words(int(m.group(1))) + " წელი", t)
    # „300-300 დეპუტატი“ → „სამას-სამასი დეპუტატი“ (ერთნაირი რიცხვები - არა შუალედი)
    t = re.sub(r"\b(\d{1,4})-\1\b(?!-)",
               lambda m: short_form(number_words(int(m.group(1)))) + "-" + number_words(int(m.group(1))), t)
    # „96%-ის“ → „ოთხმოცდათექვსმეტი პროცენტის“, „5%“ → „ხუთი პროცენტი“
    t = re.sub(r"(\d{1,3})%-ის", lambda m: number_words(int(m.group(1))) + " პროცენტის", t)
    # „45%-ით“ → „ორმოცდახუთი პროცენტით“
    t = re.sub(r"(\d{1,3})%-ით", lambda m: number_words(int(m.group(1))) + " პროცენტით", t)
    t = re.sub(r"(\d{1,3})%", lambda m: number_words(int(m.group(1))) + " პროცენტი", t)
    # „124-ე ადგილზე“ → „ას ოცდამეოთხე ადგილზე“ (21-დან ზემოთ; „მე-8“ ცალკე წესითაა)
    t = re.sub(r"(?<![\d-])(\d{2,3})-ე(?![ა-ჰ])", lambda m: big_ordinal(int(m.group(1))) if int(m.group(1)) > 20 else m.group(0), t)
    # „მე-8 ხარისხი“ → „მერვე ხარისხი“
    t = re.sub(r"მე-(\d{1,2})(?![\d-])", lambda m: ordinal(int(m.group(1))), t)
    # „35 000-იანი“ → „ოცდათხუთმეტი ათასიანი“ (ათასეულები ჰარით)
    t = re.sub(r"(\d{1,3})[ \u00a0](\d{3})-(იან[ა-ჰ]*)",
               lambda m: stem(number_words(int(m.group(1) + m.group(2)))) + m.group(3), t)
    # „60-იანი წლები“ → „სამოციანი“, „1170-იან“ → „ათას ას სამოცდაათიან“
    t = re.sub(r"(\d{1,4})-(იან[ა-ჰ]*)", lambda m: stem(number_words(int(m.group(1)))) + m.group(2), t)
    # „30-წლიანი“ → „ოცდაათწლიანი“
    t = re.sub(r"(\d{1,4})-(წლიან[ა-ჰ]*)", lambda m: short_form(number_words(int(m.group(1)))) + m.group(2), t)
    # „1104-ით“ → „ათას ას ოთხით“
    t = re.sub(r"(\d{1,4})-ით\b", lambda m: stem(number_words(int(m.group(1)))) + "ით", t)
    # „1100–1200°C-მდე“ → „ათას ასიდან ათას ორას გრადუსამდე“; „1085°C“ → „… გრადუსი“
    t = re.sub(r"(\d{1,4})\s*[–-]\s*(\d{1,4})\s*°C-მდე",
               lambda m: ablative(number_words(int(m.group(1)))) + " " + short_form(number_words(int(m.group(2)))) + " გრადუსამდე", t)
    t = re.sub(r"(\d{1,4})\s*°C-მდე", lambda m: short_form(number_words(int(m.group(1)))) + " გრადუსამდე", t)
    t = re.sub(r"(\d{1,4})\s*°C", lambda m: number_words(int(m.group(1))) + " გრადუსი", t)
    # „53 000 ჰექტარს“ → „ორმოცდაცამეტი ათას ჰექტარს“ (ათასეულები ჰარით; ბრუნვაში - მოკლე ფორმა)
    def thousands(m):
        words = number_words(int(m.group(1) + m.group(2)))
        nxt = m.group(3)
        return (short_form(words) if nxt.endswith("ს") and not nxt.endswith("ის") else words) + " " + nxt  # მიცემითი: „ჰექტარს“; ნათესაობითი „წლის“ - სრული
    # „1 803 392“ → „მილიონ რვაას სამი ათას სამას ოთხმოცდათორმეტი“ (მილიონები ორი ჰარით)
    t = re.sub(r"\b(\d{1,3})[ \u00a0](\d{3})[ \u00a0](\d{3})\b", lambda m: number_words(int(m.group(1) + m.group(2) + m.group(3))), t)
    # „24,5 მეტრი“ → „ოცდაოთხნახევარი მეტრი“
    t = re.sub(r"\b(\d{1,3}),5 (მეტრ|კილომეტრ|ტონ|საათ|წელ)", lambda m: number_words(int(m.group(1))).rstrip("ი") + "ნახევარი " + m.group(2), t)
    # „3,5-ჯერ“ → „სამნახევარჯერ“
    t = re.sub(r"\b(\d{1,2}),5-ჯერ", lambda m: number_words(int(m.group(1))).rstrip("ი") + "ნახევარჯერ", t)
    # „3,9 მილიონი“ → „სამი მთელი ცხრა მეათედი მილიონი“
    t = re.sub(r"\b(\d{1,3}),(\d) (მილიონ|მილიარდ)", lambda m: number_words(int(m.group(1))) + " მთელი " + number_words(int(m.group(2))) + " მეათედი " + m.group(3), t)
    t = re.sub(r"\b(\d{1,3})[  ](\d{3}) ([ა-ჰ]+)", thousands, t)
    # „დაახლოებით 600 000.“ - ათასეულები ჰარით, შემდეგ სიტყვის გარეშე
    t = re.sub(r"\b(\d{1,3})[ \u00a0](\d{3})\b(?![\d-])", lambda m: number_words(int(m.group(1) + m.group(2))), t)
    # „12 ჯორზე“ → „თორმეტ ჯორზე“, „100 მეტრზე“ → „ას მეტრზე“ (რიცხვი -ზე სიტყვის წინ - მოკლე ფორმა)
    t = re.sub(r"\b(\d{1,4}) (?!ყველაზე\b)([ა-ჰ]+ზე)\b", lambda m: short_form(number_words(int(m.group(1)))) + " " + m.group(2), t)
    # „12 ქვეყანაში“ → „თორმეტ ქვეყანაში“ (რიცხვი -ში სიტყვის წინ - მოკლე ფორმა)
    t = re.sub(r"\b(\d{1,4}) ([ა-ჰ]+ში)\b", lambda m: short_form(number_words(int(m.group(1)))) + " " + m.group(2), t)
    # „11 ქვეყანამ“ → „თერთმეტმა ქვეყანამ“, „10 ადამიანმა“ → „ათმა ადამიანმა“ (მოთხრობითი ბრუნვა)
    # არა: „22 წლისამ“ (ასაკი), „9 აპრილმა“ (თარიღი) - იქ რიცხვი არ იცვლება
    MONTHS = "იანვარ|თებერვალ|მარტ|აპრილ|მაის|ივნის|ივლის|აგვისტო|სექტემბერ|ოქტომბერ|ნოემბერ|დეკემბერ"
    # „5 ათასმა ადამიანმა“ → „ხუთ ათასმა“
    t = re.sub(r"\b(\d{1,3}) ((?:ათას|მილიონ|მილიარდ)მა)\b", lambda m: short_form(number_words(int(m.group(1)))) + " " + m.group(2), t)
    t = re.sub(r"\b(\d{1,4}) (?!წლის|თვის|დღის|ათას|მილიონ|მილიარდ|(?:" + MONTHS + r"))([ა-ჰ]+(?:[აეოუ]მ|[ბგდვზთკლმნპჟრსტფქღყშჩცძწჭხჯჰ]მა))\b",
               lambda m: stem(number_words(int(m.group(1)))) + "მა " + m.group(2), t)
    # „400-მდე“ → „ოთხასამდე“, „3-დან“ → „სამიდან“, „700-ზე“ → „შვიდასზე“
    # „100 000-მდე“ - ათასეულები ჰარით
    N = r"(\d{1,3}[ \u00a0]\d{3}|\d{1,4})"
    num = lambda m: number_words(int(re.sub(r"\D", "", m.group(1))))
    t = re.sub(N + r"-მდე\b", lambda m: terminative(num(m)), t)
    t = re.sub(N + r"-დან\b", lambda m: ablative(num(m)), t)
    t = re.sub(N + r"-ზე\b", lambda m: stem(num(m)) + "ზე", t)
    # „10-მა სახელმწიფომ“ → „ათმა“ (მოთხრობითი ბრუნვა)
    t = re.sub(N + r"-მა\b", lambda m: stem(num(m)) + "მა", t)
    # „30-ჯერ“ → „ოცდაათჯერ“, „150-ჯერ“ → „ას ორმოცდაათჯერ“
    t = re.sub(N + r"-ჯერ\b", lambda m: short_form(num(m)) + "ჯერ", t)
    # „8-ის“ → „რვის“, „10-ის“ → „ათის“ (ნათესაობითი ბრუნვა)
    t = re.sub(N + r"-ის\b", lambda m: (num(m)[:-1] if num(m)[-1] in "ია" else num(m)) + "ის", t)
    # „2 000-ს“ → „ორი ათასს“, „300-ს“ → „სამასს“
    t = re.sub(N + r"-ს(?![ა-ჰ])", lambda m: short_form(num(m)) + "ს", t)
    # „18-მეტრიანი“ → „თვრამეტმეტრიანი“, „8000-წლოვანი“, „365-დღიანი“, „12-მაგ“
    # „100 000-კაციანი“ → „ას ათასკაციანი“ (ათასეულები ჰარით)
    t = re.sub(N + r"-((?:[ა-ჰ]+(?:იან|ოვან)|მაგ)[ა-ჰ]*)",
               lambda m: short_form(num(m)) + m.group(2), t)
    return t


def speakable(text):
    # ტექსტებში ტირე „-“ წერია (ავტორის წესი); ხმისთვის - „—“ (პაუზა). ასე ძველი აუდიოს ჰეში არ იცვლება.
    t = re.sub(r"(^|\s)-(?=\s|$)", "\\1—", text)
    t = t.replace("•", " ").replace("\n", " ")
    for pattern, repl in REPLACE:
        t = re.sub(pattern, repl, t)
    # „XIII–XIV სს.“ → „მეცამეტე–მეთოთხმეტე საუკუნეები“
    t = re.sub(r"\b([IVX]+)\s*[–-]\s*([IVX]+) სს\.",
               lambda m: ordinal(roman_to_int(m.group(1))) + "–" + ordinal(roman_to_int(m.group(2))) + " საუკუნეები", t)
    t = number_forms(t)
    t = say_numbers(t)
    # „XIII ს.“ → „მეცამეტე საუკუნე“
    t = re.sub(r"\b([IVX]+) ს\.", lambda m: ordinal(roman_to_int(m.group(1))) + " საუკუნე", t)
    # „ისააკ II-ის“, „IV ლაშქრობა“ → რიგობითი რიცხვითი სახელი
    t = re.sub(r"\b([IVX]+)(?:-([ა-ჰ]+))?(?![A-Za-z])",
               lambda m: ordinal(roman_to_int(m.group(1)), m.group(2) or ""), t)
    t = re.sub(r"\s+", " ", t).strip()
    return t


def card_segments(card):
    """[(ტექსტი, პაუზა შემდეგ, მწ)] - სათაური, სიის თითო პუნქტი, ფაქტი."""
    segs = [(speakable(card["title"].rstrip(".") + "."), PAUSE_TITLE)]
    for para in card["paragraphs"]:
        for item in re.split(r"\n|•", para):
            item = speakable(item)
            if item:
                segs.append((item, PAUSE_ITEM))
    if card["fact"]:
        segs[-1] = (segs[-1][0], PAUSE_FACT)
        segs.append((speakable("საინტერესო ფაქტი: " + card["fact"]), 0))
    return segs


def card_text(card):
    return " ".join(t for t, _ in card_segments(card))


def card_ssml(card, rate=None, pitch=None, style=None):
    rate = RATE if rate is None else rate
    pitch = PITCH if pitch is None else pitch
    style = STYLE if style is None else style
    aside = '<break time="%dms"/>' % PAUSE_ASIDE
    body = ""
    for text, pause in card_segments(card):
        x = escape(text)
        x = x.replace(" (", " " + aside + "(").replace(") ", ")" + aside + " ")
        body += x + ('<break time="%dms"/>' % pause if pause else "") + " "
    body = '<prosody rate="%s" pitch="%s">%s</prosody>' % (rate, pitch, body.strip())
    if style:
        body = '<mstts:express-as style="%s">%s</mstts:express-as>' % (style, body)
    return ('<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" '
            'xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="ka-GE">'
            '<voice name="%s">%s</voice></speak>' % (VOICE, body))


# ---------- მონაცემები ----------

def load_theory(course_id):
    data_file = os.path.join(ROOT, "js", "data", course_id + ".js")
    stub = "var window={IMS_DATA:{register:function(c){globalThis.__course=c}}};var document={};"
    out = subprocess.run([JSC, "-e", stub, data_file, os.path.join(ROOT, "tools", "dump-theory.js")],
                         capture_output=True, text=True, check=True)
    return json.loads(out.stdout)


def read_manifest():
    if not os.path.exists(MANIFEST):
        return {}
    m = re.search(r"/\* DATA \*/(.*)/\* END \*/", open(MANIFEST, encoding="utf-8").read(), re.S)
    return json.loads(m.group(1)) if m else {}


def write_manifest(data):
    body = json.dumps(data, ensure_ascii=False, indent=2, sort_keys=True)
    open(MANIFEST, "w", encoding="utf-8").write(
        "/* ==========================================================\n"
        "   ისტორიის სამყარო - თეორიული ბარათების აუდიო (ხელოვნური ხმა)\n"
        "   ----------------------------------------------------------\n"
        "   ავტომატურად იქმნება: python3 tools/make-audio.py <კურსი> <გაკვეთილი>\n"
        "   ხელით ნუ შეცვლი. { გაკვეთილი: { ნაბიჯის ნომერი: ფაილი } }\n"
        "   ========================================================== */\n\n"
        "window.IMS_AUDIO = Object.freeze(/* DATA */" + body + "/* END */);\n")


# ---------- Azure ----------

def eleven_text(card):
    # ElevenLabs SSML-ის პაუზებს არ კითხულობს - სათაურს, პუნქტებსა და ფაქტს ცარიელი ხაზი ჰყოფს
    return "\n\n".join(t for t, _ in card_segments(card))


def read_eleven_key():
    for line in open(ELEVEN_KEY_FILE, encoding="utf-8"):
        if line.startswith("ELEVENLABS_API_KEY="):
            return line.strip().split("=", 1)[1]
    raise SystemExit("ElevenLabs-ის გასაღები ვერ მოიძებნა: " + ELEVEN_KEY_FILE)


def synthesize_eleven(text, key):
    body = json.dumps({"text": text, "model_id": ELEVEN_MODEL, "language_code": "ka"}).encode("utf-8")
    req = urllib.request.Request(
        "https://api.elevenlabs.io/v1/text-to-speech/%s?output_format=mp3_44100_64" % ELEVEN_VOICE,
        data=body,
        headers={"xi-api-key": key, "Content-Type": "application/json", "Accept": "audio/mpeg",
                 "User-Agent": "istoriis-samyaro-tts"},
    )
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=180) as resp:
                return resp.read()
        except urllib.error.HTTPError as e:
            if e.code != 429 or attempt == 3:
                raise SystemExit("ElevenLabs: %d %s" % (e.code, e.read()[:300].decode("utf-8", "replace")))
            print("… ElevenLabs-ის ლიმიტი, ველოდები")
            time.sleep(20 * (attempt + 1))
        except (http.client.IncompleteRead, urllib.error.URLError, TimeoutError, ConnectionError) as e:
            if attempt == 3:
                raise
            print("… კავშირი გაწყდა (%s), ვიმეორებ" % type(e).__name__)
            time.sleep(5 * (attempt + 1))


def read_key():
    env = {}
    for line in open(KEY_FILE, encoding="utf-8"):
        if "=" in line:
            k, v = line.strip().split("=", 1)
            env[k] = v
    return env["AZURE_SPEECH_KEY"], env["AZURE_SPEECH_REGION"]


def synthesize(ssml, key, region):
    req = urllib.request.Request(
        "https://%s.tts.speech.microsoft.com/cognitiveservices/v1" % region,
        data=ssml.encode("utf-8"),
        headers={
            "Ocp-Apim-Subscription-Key": key,
            "Content-Type": "application/ssml+xml",
            "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
            "User-Agent": "istoriis-samyaro-tts",
        },
    )
    # უფასო ტარიფს წუთში მოთხოვნების ლიმიტი აქვს - 429-ზე ველოდებით და ვიმეორებთ
    for attempt in range(6):
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                return resp.read()
        except urllib.error.HTTPError as e:
            if e.code != 429 or attempt == 5:
                raise
            wait = int(e.headers.get("Retry-After") or 0) or 15 * (attempt + 1)
            print("… Azure-ის ლიმიტი, ველოდები %d წმ" % wait)
            time.sleep(wait)
        except (http.client.IncompleteRead, urllib.error.URLError, TimeoutError, ConnectionError) as e:
            # კავშირი შუა გზაზე გაწყდა - ცოტას ვიცდით და ვიმეორებთ
            if attempt == 5:
                raise
            print("… კავშირი გაწყდა (%s), ვიმეორებ" % type(e).__name__)
            time.sleep(5 * (attempt + 1))


# ---------- მთავარი ----------

def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    only_print = "--print" in sys.argv
    use_azure = "--eleven" not in sys.argv
    if len(args) < 2:
        print(__doc__)
        sys.exit(1)
    course_id, lesson_ids = args[0], args[1:]
    theory = load_theory(course_id)
    manifest = read_manifest()
    key = region = eleven_key = None

    for lesson_id in lesson_ids:
        cards = theory.get(lesson_id)
        if not cards:
            print("⚠️  გაკვეთილი ვერ მოიძებნა: " + lesson_id)
            continue
        folder = os.path.join(ROOT, "assets", "audio", lesson_id)
        entries = {}
        old = manifest.get(lesson_id, {})
        for card in cards:
            text = card_text(card)
            rec = old.get(str(card["i"]), "")
            if "-rec-" in rec and os.path.exists(os.path.join(ROOT, rec)):
                # ავტორის ხმით ჩაწერილი - არ ვეხებით (tools/record.py)
                if not only_print:
                    print("🎙 %s ბარათი %d - ჩაწერილია ავტორის ხმით, ვტოვებ" % (lesson_id, card["i"]))
                    if not rec.endswith("-rec-%s.mp3" % hashlib.sha1(("rec|" + text).encode("utf-8")).hexdigest()[:10]):
                        print("   ⚠️  ტექსტი ჩაწერის შემდეგ შეიცვალა - თავიდან ჩაწერე: python3 tools/record.py %s %s" % (course_id, lesson_id))
                    entries[str(card["i"])] = rec
                continue
            if only_print:
                print("\n[%s · ნაბიჯი %d] %s" % (lesson_id, card["i"], text))
                continue
            if use_azure:
                ssml = card_ssml(card)
                digest = hashlib.sha1(ssml.encode("utf-8")).hexdigest()[:10]
            else:
                etext = eleven_text(card)
                digest = hashlib.sha1(("eleven|%s|%s|%s" % (ELEVEN_MODEL, ELEVEN_VOICE, etext)).encode("utf-8")).hexdigest()[:10]
            name = "%d-%s.mp3" % (card["i"], digest)
            path = os.path.join(folder, name)
            if not os.path.exists(path):
                os.makedirs(folder, exist_ok=True)
                if use_azure:
                    if key is None:
                        key, region = read_key()
                    audio = synthesize(ssml, key, region)
                else:
                    if eleven_key is None:
                        eleven_key = read_eleven_key()
                    audio = synthesize_eleven(etext, eleven_key)
                open(path, "wb").write(audio)
                print("✓ %s/%s (%d KB)" % (lesson_id, name, len(audio) // 1024))
            else:
                print("· %s/%s უკვე არსებობს" % (lesson_id, name))
            entries[str(card["i"])] = "assets/audio/%s/%s" % (lesson_id, name)

        if only_print:
            continue
        # ძველი ვერსიების წაშლა (ტექსტი შეიცვალა → ახალი ჰეში)
        keep = {os.path.basename(p) for p in entries.values()}
        for f in os.listdir(folder):
            if f.endswith(".mp3") and f not in keep:
                os.remove(os.path.join(folder, f))
                print("✕ წაიშალა ძველი: %s/%s" % (lesson_id, f))
        manifest[lesson_id] = entries
        write_manifest(manifest)  # ყოველი გაკვეთილის შემდეგ - შეწყვეტისას ნამუშევარი არ იკარგება

    if not only_print:
        write_manifest(manifest)
        print("js/audio-manifest.js განახლდა")


if __name__ == "__main__":
    main()
