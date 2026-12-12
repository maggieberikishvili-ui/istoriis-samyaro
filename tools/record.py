#!/usr/bin/env python3
"""
ისტორიის სამყარო - თეორიული ბარათების ჩაწერა ავტორის ნამდვილი ხმით
------------------------------------------------------------------
  python3 tools/record.py grade-7                 - კლასის ყველა გაკვეთილი
  python3 tools/record.py grade-7 g7-l49 g7-l50   - მხოლოდ ეს გაკვეთილები

იხსნება ბრაუზერში (http://127.0.0.1:8765, მხოლოდ ამ კომპიუტერზე). ბარათის ტექსტი ჩანს დიდად,
„ჩაწერა“ (ან ჰარი) → კითხულობ → „გაჩერება“ → ისმენ → „შენახვა“ ან „თავიდან“.

ხმაურის ჩახშობა ორ ეტაპად:
  1. ბრაუზერი (Chrome) ჩაწერისას - noiseSuppression / echoCancellation;
  2. ffmpeg შენახვისას - დაბალი გუგუნის მოჭრა (highpass), მუდმივი ხმაურის ჩახშობა (afftdn:
     ვენტილატორი, მაცივარი, ქუჩის ფონი), სიჩუმის მოჭრა თავსა და ბოლოში, ხმის დონის გათანაბრება
     (loudnorm), 64 kbps mono mp3 - როგორც დანარჩენი აუდიო.
  უეცარ ხმებს (ძაღლი, ლაპარაკი, კარი) ვერ წაშლის - ასეთ დროს ჯობს თავიდან ჩაწერა.

ფაილი: assets/audio/<გაკვეთილი>/<ნაბიჯი>-rec-<ტექსტის ჰეში>.mp3 + ჩანაწერი js/audio-manifest.js-ში.
make-audio.py ჩაწერილ ბარათს არ ეხება; თუ ბარათის ტექსტი შემდეგ შეიცვალა, გაფრთხილებს - თავიდან ჩაწერე.
ჩანაწერის წაშლისას ბარათს ისევ Azure-ის ხმა უბრუნდება.
ffmpeg: PATH-ში ან ~/.local/bin/ffmpeg.
"""
import hashlib
import http.server
import importlib.util
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import urllib.parse
import webbrowser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE_DIR = os.path.join(ROOT, "tools", "recorder")
PORT = 8765
MAX_BODY = 40 * 1024 * 1024  # 40 MB - ~20 წუთი

DENOISE = "highpass=f=75,afftdn=nr=20:nf=-44:tn=1"
TRIM = ("silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.25,areverse,"
        "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.5,areverse")
LOUD = "loudnorm=I=-18:TP=-1.5:LRA=11"
GATE_BELOW = 16  # dB: პაუზებში ხმაური, რომელიც მეტყველებაზე 16 dB-ით ჩუმია, კიდევ ჩაიხშობა

spec = importlib.util.spec_from_file_location("make_audio", os.path.join(ROOT, "tools", "make-audio.py"))
ma = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ma)


def find_ffmpeg():
    for p in (shutil.which("ffmpeg"), os.path.expanduser("~/.local/bin/ffmpeg")):
        if p and os.path.exists(p):
            return p
    raise SystemExit("ffmpeg ვერ მოიძებნა (PATH ან ~/.local/bin/ffmpeg)")


def rec_digest(card):
    return hashlib.sha1(("rec|" + ma.card_text(card)).encode("utf-8")).hexdigest()[:10]


class State:
    def __init__(self, course_id, lesson_ids):
        self.course_id = course_id
        self.theory = ma.load_theory(course_id)
        titles = lesson_titles(course_id)
        ids = lesson_ids or list(self.theory.keys())
        self.lessons = [l for l in ids if self.theory.get(l)]
        missing = [l for l in ids if not self.theory.get(l)]
        if missing:
            print("⚠️  ვერ მოიძებნა: " + ", ".join(missing))
        if not self.lessons:
            raise SystemExit("გაკვეთილები ვერ მოიძებნა")
        self.titles = titles
        self.lock = threading.Lock()

    def card(self, lesson_id, i):
        for c in self.theory.get(lesson_id, []):
            if c["i"] == i:
                return c
        return None

    def listing(self):
        manifest = ma.read_manifest()
        out = []
        for lid in self.lessons:
            entry = manifest.get(lid, {})
            cards = []
            for c in self.theory[lid]:
                f = entry.get(str(c["i"]), "")
                rec = "-rec-" in f
                cards.append({
                    "i": c["i"], "title": c["title"], "paragraphs": c["paragraphs"], "fact": c["fact"],
                    "file": f, "recorded": rec,
                    "stale": rec and not f.endswith("-rec-%s.mp3" % rec_digest(c)),
                })
            out.append({"id": lid, "title": self.titles.get(lid, lid), "cards": cards})
        return {"course": self.course_id, "lessons": out}


def lesson_titles(course_id):
    data_file = os.path.join(ROOT, "js", "data", course_id + ".js")
    stub = "var window={IMS_DATA:{register:function(c){globalThis.__course=c}}};var document={};"
    dump = ("var o={};(globalThis.__course.chapters||[]).forEach(function(ch){ch.lessons.forEach(function(l){"
            "o[l.id]=l.title;});});print(JSON.stringify(o));")
    out = subprocess.run([ma.JSC, "-e", stub, data_file, "-e", dump], capture_output=True, text=True)
    try:
        return json.loads(out.stdout)
    except ValueError:
        return {}


def ffmpeg(*args):
    r = subprocess.run([find_ffmpeg(), "-hide_banner", "-y"] + list(args), capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError("ffmpeg: " + r.stderr[-300:])
    return r.stderr


def process(src, dst, tmp, clean):
    """ხმაურის ჩახშობა → ხარისხის გათანაბრება (ორ გავლად, რომ პაუზების ხმაური არ გაძლიერდეს) → mp3."""
    mid = os.path.join(tmp, "mid.wav")
    ffmpeg("-i", src, "-af", (DENOISE + "," + TRIM) if clean else TRIM, "-ac", "1", "-ar", "48000", mid)
    log = ffmpeg("-i", mid, "-af", LOUD + ":print_format=json", "-f", "null", "-")
    m = json.loads(re.findall(r"\{[^{}]*\}", log)[-1])
    chain = []
    if clean:
        # ხმაურის კარიბჭე: ზღვარი - მეტყველების საშუალო დონეს ქვემოთ GATE_BELOW dB
        thr = min(0.5, max(0.0005, 10 ** ((float(m["input_i"]) - GATE_BELOW) / 20)))
        chain.append("agate=threshold=%.5f:ratio=4:attack=5:release=300:range=0.1" % thr)
    # ერთნაირი მოცულობა ყველა ბარათზე (-18 LUFS) და პიკების შეზღუდვა - ხმაური და მეტყველება ერთად იზრდება
    chain.append("volume=%.2fdB,alimiter=limit=0.84:level=false" % (-18 - float(m["input_i"])))
    ffmpeg("-i", mid, "-af", ",".join(chain), "-ac", "1", "-ar", "44100", "-b:a", "64k", dst)


def clean_folder(folder, i, keep):
    for f in os.listdir(folder):
        if f.endswith(".mp3") and f.split("-", 1)[0] == str(i) and f != keep:
            os.remove(os.path.join(folder, f))


def save_recording(state, lesson_id, i, data, clean):
    card = state.card(lesson_id, i)
    folder = os.path.join(ROOT, "assets", "audio", lesson_id)
    os.makedirs(folder, exist_ok=True)
    name = "%d-rec-%s.mp3" % (i, rec_digest(card))
    with tempfile.TemporaryDirectory() as tmp:
        src = os.path.join(tmp, "in.webm")
        dst = os.path.join(tmp, "out.mp3")
        open(src, "wb").write(data)
        process(src, dst, tmp, clean)
        shutil.move(dst, os.path.join(folder, name))
    with state.lock:
        clean_folder(folder, i, name)
        manifest = ma.read_manifest()
        manifest.setdefault(lesson_id, {})[str(i)] = "assets/audio/%s/%s" % (lesson_id, name)
        ma.write_manifest(manifest)
    print("🎙 %s ბარათი %d → %s" % (lesson_id, i, name))
    return "assets/audio/%s/%s" % (lesson_id, name)


def delete_recording(state, lesson_id, i):
    """ჩანაწერის ნაცვლად ისევ Azure-ის ხმა."""
    card = state.card(lesson_id, i)
    folder = os.path.join(ROOT, "assets", "audio", lesson_id)
    ssml = ma.card_ssml(card)
    name = "%d-%s.mp3" % (i, hashlib.sha1(ssml.encode("utf-8")).hexdigest()[:10])
    path = os.path.join(folder, name)
    if not os.path.exists(path):
        key, region = ma.read_key()
        open(path, "wb").write(ma.synthesize(ssml, key, region))
    with state.lock:
        clean_folder(folder, i, name)
        manifest = ma.read_manifest()
        manifest.setdefault(lesson_id, {})[str(i)] = "assets/audio/%s/%s" % (lesson_id, name)
        ma.write_manifest(manifest)
    print("↺ %s ბარათი %d - ისევ Azure" % (lesson_id, i))
    return "assets/audio/%s/%s" % (lesson_id, name)


STATIC = {"/": ("index.html", "text/html; charset=utf-8"),
          "/recorder.js": ("recorder.js", "text/javascript; charset=utf-8"),
          "/recorder.css": ("recorder.css", "text/css; charset=utf-8")}


def make_handler(state):
    class Handler(http.server.BaseHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def send(self, code, body, ctype="application/json; charset=utf-8"):
            if isinstance(body, (dict, list)):
                body = json.dumps(body, ensure_ascii=False).encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)

        def target(self, q):
            lid = q.get("lesson", [""])[0]
            try:
                i = int(q.get("i", [""])[0])
            except ValueError:
                return None, None
            if lid not in state.lessons or state.card(lid, i) is None:
                return None, None
            return lid, i

        def local_only(self):
            host = (self.headers.get("Host") or "").split(":")[0]
            return host in ("127.0.0.1", "localhost")

        def do_GET(self):
            if not self.local_only():
                return self.send(403, {"error": "host"})
            url = urllib.parse.urlparse(self.path)
            if url.path in STATIC:
                f, ctype = STATIC[url.path]
                return self.send(200, open(os.path.join(PAGE_DIR, f), "rb").read(), ctype)
            if url.path == "/api/cards":
                return self.send(200, state.listing())
            if url.path.startswith("/assets/audio/") and url.path.endswith(".mp3"):
                rel = os.path.normpath(urllib.parse.unquote(url.path).lstrip("/"))
                full = os.path.join(ROOT, rel)
                if rel.startswith(os.path.join("assets", "audio") + os.sep) and os.path.isfile(full):
                    return self.send(200, open(full, "rb").read(), "audio/mpeg")
            self.send(404, {"error": "not found"})

        def do_POST(self):
            if not self.local_only() or self.headers.get("X-Recorder") != "1":
                return self.send(403, {"error": "forbidden"})
            url = urllib.parse.urlparse(self.path)
            q = urllib.parse.parse_qs(url.query)
            lid, i = self.target(q)
            if lid is None:
                return self.send(400, {"error": "უცნობი ბარათი"})
            try:
                if url.path == "/api/save":
                    size = int(self.headers.get("Content-Length") or 0)
                    if size <= 0 or size > MAX_BODY:
                        return self.send(400, {"error": "ზომა"})
                    data = self.rfile.read(size)
                    f = save_recording(state, lid, i, data, q.get("clean", ["1"])[0] == "1")
                    return self.send(200, {"file": f})
                if url.path == "/api/delete":
                    return self.send(200, {"file": delete_recording(state, lid, i)})
            except Exception as e:  # შეცდომას გვერდზე ვაჩვენებთ
                print("⚠️ ", e)
                return self.send(500, {"error": str(e)[:300]})
            self.send(404, {"error": "not found"})

    return Handler


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        print(__doc__)
        sys.exit(1)
    find_ffmpeg()
    state = State(args[0], args[1:])
    server = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), make_handler(state))
    url = "http://127.0.0.1:%d/" % PORT
    print("ჩაწერის გვერდი: %s  (%d გაკვეთილი)  - გასაჩერებლად Ctrl+C" % (url, len(state.lessons)))
    if "--no-open" not in sys.argv:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nდასრულდა. არ დაგავიწყდეს: node tools/check.js, შემდეგ commit.")


if __name__ == "__main__":
    main()
