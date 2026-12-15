/* ==========================================================
   ისტორიის სამყარო - თემატური ილუსტრაციები ბილიკის გვერდით
   ----------------------------------------------------------
   მინიმალისტური, მქრქალი ვექტორული სტილი (viewBox 0 0 120 100).
   ფერები CSS კლასებით (იხ. css/dashboard.css → .il):
     f-terra / f-emerald / f-sand / f-ochre / f-paper / f-ink - შევსება
     o - შევსების გარეშე;  s-ink / s-thin / s-terra / s-ochre - კონტური
   ანიმაციები: a-flame (ცეცხლის რხევა), a-rays (მზის სხივები),
               a-wheel (ბორბლის ნელი ბრუნვა)
   სისქე: w4 / w5 / w6 / w8;  s-sand - ძვლისფერი კონტური

   თითო ბარათი = ერთი არტეფაქტი (საკუთარი სათაურით და ფაქტით).
   არასავალდებულო `after: "გაკვეთილის id"` - ბარათი ზუსტად ამ გაკვეთილის
   შემდეგ ჩაჯდება (მე-8 კლასში ყოველ მეორე გაკვეთილზე, თემის მიხედვით).
   `after`-ის გარეშე ბარათები ბილიკზე თანაბრად ნაწილდება (მე-7 კლასი).
   ბილიკზე ბარათები თანაბრად ნაწილდება და ერთ თავში არასოდეს
   მეორდება; თუ თავში ადგილი ბარათებზე მეტია, ფირფიტები უბრალოდ
   იშვიათად ჩნდება. თავებს შორის ბარათები არ იზიარება.

   გასაღები - თავის id (js/data.js); ბარათები დალაგებულია
   გაკვეთილების ქრონოლოგიით.
     g7-c5 - საქართველო - ქვეყანა და მისი მხარეები
     g7-c7 - ქვის ხანა საქართველოში
     g7-c8 - ბრინჯაოს და ადრე რკინის ხანა საქართველოში
     g7-c9 - უძველესი ქართული სახელმწიფოები
     g7-c10 - ქართლის (იბერიის) სამეფო
     g7-c4 - ანტიკური ხანის საქართველო (II ნაწილი)
     g7w-c5 - შესავალი: როგორ ვსწავლობთ ისტორიას (მსოფლიოს ისტორია)
     g7w-c1 - პრეისტორიული ხანა (მსოფლიოს ისტორია)
     g7w-c2 - ძველი აღმოსავლეთის ცივილიზაციები
     g7w-c3 - ანტიკური საბერძნეთი და ელინისტური სამყარო
     g7w-c4 - ძველი რომი
     g8-c1 - ადრეული და განვითარებული შუა საუკუნეები
     g10-c1 … g12-c1, ne-c1 - სხვა კლასების პირველი თავები (თითო ბარათი;
       ახალი გაკვეთილების დამატებისას ბარათებიც ემატება)
     g10-c2 - მე-10 კლასი: პიროვნება და ისტორია
     g9-c1 - ახალი დრო: საქართველო და მსოფლიო (XVII–XIX სს.)
     g9-c2 - საქართველო და მსოფლიო ომებისა და ცივი ომის პერიოდში
   ========================================================== */

(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";

  /* ---------- დამხმარეები ---------- */

  // ["tag", { attrs }, [children]]
  function el(tag, attrs, children) {
    return [tag, attrs || {}, children || []];
  }

  // ლურსმული ნიშნები (სოლისებური ჭდეები) თიხის ფირფიტაზე
  function cuneiform(x0, y0, cols, rows) {
    const out = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = x0 + c * 6 + (r % 2) * 2;
        const y = y0 + r * 8;
        out.push(el("path", { d: "M" + x + " " + y + " l4 1.6 l-4 1.6 z", class: "f-ink" }));
        if ((r + c) % 3 === 0) out.push(el("path", { d: "M" + (x + 1) + " " + (y + 4.5) + " v3", class: "s-thin o" }));
      }
    }
    return out;
  }

  // ბორბლის ღერძები
  function spokes(cx, cy, r, n) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n;
      out.push(el("line", {
        x1: cx, y1: cy,
        x2: (cx + Math.cos(a) * r).toFixed(1), y2: (cy + Math.sin(a) * r).toFixed(1),
        class: "s-ink o",
      }));
    }
    return out;
  }

  // მზის სხივები
  function rays(cx, cy, r1, r2, n) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n;
      out.push(el("line", {
        x1: (cx + Math.cos(a) * r1).toFixed(1), y1: (cy + Math.sin(a) * r1).toFixed(1),
        x2: (cx + Math.cos(a) * r2).toFixed(1), y2: (cy + Math.sin(a) * r2).toFixed(1),
        class: "s-ochre o",
      }));
    }
    return out;
  }

  // რომაული თაღების რიგი
  function arches(x0, y, count, w, h) {
    const out = [];
    for (let i = 0; i < count; i++) {
      const x = x0 + i * (w + 4);
      out.push(el("path", {
        d: "M" + x + " " + (y + h) + " v-" + (h - w / 2) + " a" + w / 2 + " " + w / 2 + " 0 0 1 " + w + " 0 v" + (h - w / 2) + " z",
        class: "f-terra",
      }));
    }
    return out;
  }

  const ground = (y) => el("path", { d: "M6 " + y + " H114", class: "s-thin o" });

  /* ---------- ილუსტრაციები ---------- */

  const ILLUSTRATIONS = {
    /* ================= თავი I - პრეისტორიული ხანა ================= */
    "g7-c5": [
      {
        id: "svan-tower",
        after: "g7-l50",
        title: "სვანური კოშკი",
        fact: "სვანეთის სოფლებში თავდაცვითი კოშკები დგას - თავდასხმისას ოჯახი კოშკში იკეტებოდა და მტერს ზემოდან იგერიებდა.",
        shapes: [
          ground(90),
          el("path", { d: "M2 90 L26 40 L44 62 L68 22 L94 58 L118 36 V90 Z", class: "f-sand s-ink" }),
          el("path", { d: "M60 34 L68 22 L76 34", class: "f-paper s-thin" }),
          el("path", { d: "M52 90 L55 26 H71 L74 90 Z", class: "f-paper s-ink" }),
          el("path", { d: "M51 26 H75 V18 H51 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M53 18 L63 9 L73 18 Z", class: "f-terra s-ink" }),
          el("rect", { x: 61, y: 32, width: 4, height: 7, class: "f-ink" }),
          el("rect", { x: 61, y: 50, width: 4, height: 7, class: "f-ink" }),
          el("path", { d: "M74 90 V66 H100 V90 Z", class: "f-sand s-ink" }),
          el("path", { d: "M72 66 L87 56 L102 66", class: "f-terra s-ink" }),
          el("path", { d: "M84 90 V80 H90 V90", class: "f-ink" }),
        ],
      },
    ],
    "g7-c6": [
      {
        id: "dig-layers",
        after: "g7-l52",
        title: "გათხრის ჭრილი ფენებით",
        fact: "ძველ ნამოსახლარზე მიწა ფენებად გროვდება, ამიტომ, ჩვეულებრივ, ღრმა ფენაში ნაპოვნი ნივთია უფრო ძველი.",
        shapes: [
          el("path", { d: "M8 30 H112 V90 H8 Z", class: "f-sand s-ink" }),
          el("path", { d: "M8 44 C30 41 50 47 72 43 C88 40 100 45 112 43", class: "s-thin o" }),
          el("path", { d: "M8 60 C28 63 52 57 74 61 C90 64 102 59 112 61", class: "s-thin o" }),
          el("path", { d: "M8 76 C30 73 54 79 76 75 C92 72 104 77 112 75", class: "s-thin o" }),
          el("path", { d: "M8 76 C30 73 54 79 76 75 C92 72 104 77 112 75 V90 H8 Z", class: "f-ochre" }),
          el("path", { d: "M24 36 h10 l-2 4 h-6 Z", class: "f-terra s-ink" }),
          el("circle", { cx: 84, cy: 52, r: 4, class: "f-paper s-ink" }),
          el("path", { d: "M44 66 l8 -3 l3 6 l-9 2 Z", class: "f-ink" }),
          el("path", { d: "M58 82 l10 -2 l2 4 l-10 2 Z", class: "f-paper s-ink" }),
          el("path", { d: "M96 8 L84 28", class: "s-ink w5 o" }),
          el("path", { d: "M80 24 L88 30 L84 36 L76 31 Z", class: "f-ink" }),
          el("path", { d: "M8 30 H112", class: "s-ink w4 o" }),
        ],
      },
    ],
    "g7-c7": [
      {
        id: "hand-axe",
        after: "g7-l3",
        title: "ქვის ხელის ცული (ბიფასი)",
        fact: "ბიფასი - ორივე მხრიდან ჩამოთლილი ქვის ცული. ქვის ხანის ადამიანი მას ჭრისთვის, თხრისა და ნადავლის დასაჭრელად იყენებდა.",
        shapes: [
          ground(90),
          el("path", { d: "M60 14 C80 28 86 60 66 88 L54 88 C34 60 40 28 60 14 Z", class: "f-sand s-ink" }),
          el("path", { d: "M60 26 L66 40 M52 44 L62 58 M68 52 L64 68 M54 66 L60 80", class: "s-thin o" }),
          el("path", { d: "M88 88 L95 79 L102 88 Z", class: "f-sand s-ink" }),
          el("path", { d: "M18 88 L23 82 L28 88 Z", class: "f-sand s-ink" }),
        ],
      },
      {
        id: "bow-arrow",
        after: "g7-l4",
        title: "მშვილდ-ისარი",
        fact: "მშვილდ-ისრით ნადირობა შორი მანძილიდან შეიძლებოდა - ეს გაცილებით უსაფრთხო და შედეგიანი იყო, ვიდრე შუბით ნადირთან ახლოს მისვლა.",
        shapes: [
          el("g", { transform: "translate(12 0)" }, [
            el("path", { d: "M32 16 Q4 50 32 84", class: "s-ochre o w4" }),
            el("path", { d: "M32 16 L44 50 L32 84", class: "s-thin o" }),
            el("line", { x1: 44, y1: 50, x2: 82, y2: 50, class: "s-ink o" }),
            el("path", { d: "M82 45 L92 50 L82 55 Z", class: "f-sand s-ink" }),
            el("path", { d: "M48 50 L42 44 M48 50 L42 56 M53 50 L47 44 M53 50 L47 56", class: "s-terra o" }),
          ]),
        ],
      },
      {
        id: "neolithic-pot",
        after: "g7-l8",
        title: "ორნამენტიანი თიხის ჭურჭელი",
        fact: "ნეოლითში ადამიანმა თიხის ჭურჭლის გამოწვა ისწავლა - მასში მოსავალს ინახავდნენ და საკვებს ხარშავდნენ.",
        shapes: [
          ground(92),
          el("g", { transform: "translate(-32 0)" }, [
            el("path", { d: "M84 52 H100 V58 H84 Z", class: "f-ochre s-ink" }),
            el("path", { d: "M84 58 C76 64 76 82 85 92 L99 92 C108 82 108 64 100 58 Z", class: "f-ochre s-ink" }),
            el("polyline", { points: "80,72 84,67 88,72 92,67 96,72 100,67 104,72", class: "s-thin o" }),
            el("path", { d: "M81 80 H103", class: "s-thin o" }),
          ]),
        ],
      },
    ],
    "g7-c8": [
      {
        id: "black-burnished-pot",
        after: "g7-l10",
        title: "შავპრიალა ჭურჭელი",
        fact: "მტკვარ-არაქსის კულტურის ჭურჭელი გარედან შავი და პრიალაა, შიგნიდან - წითელი ან მოვარდისფრო.",
        shapes: [
          ground(92),
          el("path", { d: "M44 30 H76 L74 36 C90 44 92 70 80 86 L40 86 C28 70 30 44 46 36 Z", class: "f-ink s-ink" }),
          el("path", { d: "M44 30 H76 L74 36 H46 Z", class: "f-terra s-ink" }),
          el("path", { d: "M50 48 C46 58 46 70 50 78", class: "s-thin o" }),
          el("path", { d: "M58 46 q6 6 12 0 M58 56 q6 6 12 0", class: "s-sand o" }),
        ],
      },
      {
        id: "trialeti-cup",
        after: "g7-l12",
        title: "თრიალეთის ოქროს თასი",
        fact: "თრიალეთის ოქროს თასი ოქროს ერთი ფურცლისგანაა გაკეთებული და გრეხილი მავთულის სპირალებით, სარდიონისა და ლაჟვარდის თვლებით არის შემკული.",
        shapes: [
          ground(90),
          el("path", { d: "M32 28 H88 L82 68 Q60 80 38 68 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M52 76 L48 88 H72 L68 76", class: "f-ochre s-ink" }),
          el("path", { d: "M34 36 H86", class: "s-thin o" }),
        ].concat(
          [40, 46, 52, 58, 64, 70, 76, 82].map((x) => el("circle", { cx: x, cy: 32, r: 1.5, class: "f-terra" })),
          [48, 60, 72].map((x) => el("circle", { cx: x, cy: 50, r: 4.5, class: "f-terra s-ink" })),
          [el("polyline", { points: "40,62 45,58 50,62 55,58 60,62 65,58 70,62 75,58 80,62", class: "s-thin o" })]
        ),
      },
      {
        id: "cyclopean-wall",
        after: "g7-l54",
        title: "ციკლოპური კედელი",
        fact: "ციკლოპურ ციხეებს უზარმაზარი ლოდებისგან, შემაკავშირებელი ხსნარის გარეშე - მშრალი წყობით - აშენებდნენ.",
        shapes: [
          ground(90),
          el("path", { d: "M14 90 L16 66 L40 64 L42 90 Z", class: "f-sand s-ink" }),
          el("path", { d: "M42 90 L44 62 L76 60 L78 90 Z", class: "f-paper s-ink" }),
          el("path", { d: "M78 90 L80 64 L106 66 L106 90 Z", class: "f-sand s-ink" }),
          el("path", { d: "M18 66 L20 42 L54 40 L56 62 L44 62 L40 64 Z", class: "f-paper s-ink" }),
          el("path", { d: "M56 62 L54 40 L90 38 L92 64 L80 64 L76 60 Z", class: "f-sand s-ink" }),
          el("path", { d: "M92 64 L90 38 L104 40 L106 66 Z", class: "f-paper s-ink" }),
          el("path", { d: "M24 42 L28 22 L62 20 L64 40 L54 40 Z", class: "f-sand s-ink" }),
          el("path", { d: "M64 40 L62 20 L96 22 L90 38 Z", class: "f-paper s-ink" }),
        ],
      },
    ],
    "g7-c9": [
      {
        id: "colchian-axe",
        after: "g7-l17",
        title: "კოლხური ცული",
        fact: "კოლხური ცულების აღმოჩენის ადგილებით არქეოლოგები კოლხური კულტურის საზღვრებს ადგენენ.",
        shapes: [
          ground(90),
          el("path", { d: "M40 34 H49 L50 88 H39 Z", class: "f-terra s-ink" }),
          el("path", { d: "M24 30 C40 27 58 27 74 25 L94 14 C102 26 102 46 94 58 L74 45 C58 43 40 43 24 40 Z", class: "f-ochre s-ink" }),
          el("ellipse", { cx: 44.5, cy: 35, rx: 4, ry: 5, class: "f-paper s-ink" }),
          el("path", { d: "M56 31 C64 30 70 30 76 29 M56 39 C64 40 70 40 76 41", class: "s-thin o" }),
          el("path", { d: "M80 30 l5 5 l-5 5", class: "s-thin o" }),
        ],
      },
      {
        id: "golden-fleece",
        after: "g7-l56",
        title: "ოქროს საწმისი",
        fact: "ბერძნული მითის მიხედვით, არგონავტები ოქროს საწმისისთვის კოლხეთში, აიეტ მეფის ქვეყანაში ჩავიდნენ; სტრაბონი მითს კოლხების მიერ ცხვრის ტყავით ოქროს მოპოვებას უკავშირებს.",
        shapes: [
          el("path", { d: "M30 90 V40 C30 31 34 27 40 26", class: "s-ochre o w6" }),
          ground(90),
          el("g", { transform: "translate(-32 4)" }, [
            el("path", { d: "M70 22 C84 18 100 20 114 24", class: "s-ink o" }),
            el("path", { d: "M92 21 V30", class: "s-thin o" }),
            el("circle", { cx: 86, cy: 38, r: 7, class: "f-ochre s-ink" }),
            el("circle", { cx: 98, cy: 38, r: 7, class: "f-ochre s-ink" }),
            el("circle", { cx: 84, cy: 49, r: 7, class: "f-ochre s-ink" }),
            el("circle", { cx: 100, cy: 49, r: 7, class: "f-ochre s-ink" }),
            el("circle", { cx: 92, cy: 56, r: 7, class: "f-ochre s-ink" }),
            el("circle", { cx: 92, cy: 45, r: 7, class: "f-ochre" }),
            el("path", { d: "M84 31 C80 26 86 24 88 28 M100 31 C104 26 98 24 96 28", class: "s-ink o" }),
          ]),
        ],
      },
      {
        id: "urartian-inscription",
        after: "g7-l16",
        title: "ურარტული წარწერა",
        fact: "დიაოხსა და კოლხაზე უძველეს ცნობებს ურარტუს მეფეების ლურსმული წარწერები გვაწვდის.",
        shapes: [
          ground(90),
          el("path", { d: "M30 90 L32 22 C32 16 36 14 42 14 H78 C84 14 88 16 88 22 L90 90 Z", class: "f-sand s-ink" }),
          el("path", { d: "M38 22 H82", class: "s-thin o" }),
        ].concat(cuneiform(40, 30, 7, 6)),
      },
      {
        id: "vani-gold",
        after: "g7-l19",
        title: "ვანის ოქროს სამკაული",
        fact: "ვანში აღმოჩენილი ოქროს ნივთები კოლხეთის სიმდიდრესა და ოქრომჭედლების ოსტატობას გვიჩვენებს.",
        shapes: [
          el("path", { d: "M24 24 C30 62 90 62 96 24", class: "s-ink o" }),
        ].concat(
          [[30, 40], [38, 49], [48, 55], [60, 57], [72, 55], [82, 49], [90, 40]].map((p, i) =>
            el("path", { d: "M" + (p[0] - 5) + " " + p[1] + " L" + p[0] + " " + (p[1] + 12) + " L" + (p[0] + 5) + " " + p[1] + " Z", class: (i % 2 ? "f-terra" : "f-ochre") + " s-ink" })),
          [[27, 32], [34, 45], [43, 52], [54, 56], [66, 56], [77, 52], [86, 45], [93, 32]].map((p) =>
            el("circle", { cx: p[0], cy: p[1], r: 2.6, class: "f-ochre s-ink" })),
          [el("circle", { cx: 60, cy: 76, r: 9, class: "f-ochre s-ink" }), el("circle", { cx: 60, cy: 76, r: 3.5, class: "f-terra" }),
            el("path", { d: "M60 69 V60", class: "s-ink o" })]
        ),
      },
      {
        id: "colchian-house",
        after: "g7-l57",
        title: "კოლხური ხის სახლი",
        fact: "კოლხები სახლს მთლიანი ხეებისგან აგებდნენ და გვირგვინისებრი სახურავით ხურავდნენ.",
        shapes: [
          ground(90),
        ].concat(
          [0, 1, 2, 3, 4].map((r) => el("rect", { x: r % 2 ? 28 : 22, y: 80 - r * 9, width: r % 2 ? 64 : 76, height: 8, rx: 4, class: "f-terra s-ink" })),
          [0, 1, 2, 3, 4].map((r) => el("rect", { x: 26 + r * 7, y: 34 - r * 6, width: 68 - r * 14, height: 6, rx: 3, class: "f-sand s-ink" })),
          [el("rect", { x: 54, y: 68, width: 12, height: 21, class: "f-ink" })]
        ),
      },
    ],
    /* ===== მე-7 კლასი, თავი VI - ქართლის (იბერიის) სამეფო ===== */
    "g7-c10": [
      {
        id: "alexander-stater",
        after: "g7-l31",
        title: "ოქროს სტატერი",
        fact: "ალექსანდრე მაკედონელისა და ლისიმაქეს ოქროს მონეტებს ქართლში ადგილზე ბაძავდნენ.",
        shapes: [
          ground(92),
          el("circle", { cx: 60, cy: 52, r: 34, class: "f-ochre s-ink" }),
          el("circle", { cx: 60, cy: 52, r: 28, class: "s-thin o" }),
          el("path", { d: "M72 40 C70 30 58 28 50 34 C44 39 44 47 47 52 C45 56 46 60 50 62 L49 70 H62 L62 64 C68 62 72 58 72 52 L76 50 L72 46 Z", class: "f-sand s-ink" }),
          el("path", { d: "M50 34 C46 30 42 34 44 38 M47 44 C42 42 40 48 45 50", class: "s-ink o" }),
          el("path", { d: "M58 36 C64 32 68 36 66 40", class: "s-thin o" }),
        ],
      },
      {
        id: "antiochus-coin",
        after: "g7-l59",
        title: "სელევკიდების მონეტა",
        fact: "სელევკიდების მეფე ანტიოქოს I-მა ფარნავაზს მეგობრობა დაუდასტურა და მხარდაჭერა აღუთქვა.",
        shapes: [
          ground(92),
          el("circle", { cx: 46, cy: 54, r: 30, class: "f-sand s-ink" }),
          el("circle", { cx: 46, cy: 54, r: 24, class: "s-thin o" }),
          el("path", { d: "M56 42 C54 34 44 32 38 37 C33 41 33 49 36 53 C34 57 35 61 39 63 L38 70 H49 L49 65 C54 63 57 59 57 54 L60 52 L57 48 Z", class: "f-paper s-ink" }),
          el("path", { d: "M36 41 C42 38 50 38 56 41", class: "s-terra o w4" }),
          el("circle", { cx: 88, cy: 70, r: 18, class: "f-sand s-ink" }),
          el("circle", { cx: 88, cy: 70, r: 13, class: "s-thin o" }),
          el("path", { d: "M82 78 V66 C82 62 86 60 88 62 C90 60 94 62 94 66 V78 M80 79 H96", class: "s-ink o" }),
        ],
      },
      {
        id: "nekresi-ruins",
        after: "g7-l61",
        title: "ნეკრესის ნაქალაქარი",
        fact: "ნეკრესის შენება ქართლის მეფე ფარნაჯომმა დაიწყო, არშაკმა კი დაასრულა.",
        shapes: [
          el("path", { d: "M6 46 L26 30 L42 40 L62 22 L84 38 L100 28 L114 40", class: "s-sand o w4" }),
          ground(90),
          el("path", { d: "M18 90 V70 H34 V64 H50 V90", class: "f-sand s-ink" }),
          el("path", { d: "M58 90 V58 H72 V66 H88 V90", class: "f-sand s-ink" }),
          el("path", { d: "M94 90 V76 H106 V90", class: "f-sand s-ink" }),
          el("path", { d: "M18 80 H50 M58 74 H88 M58 82 H88 M94 83 H106", class: "s-thin o" }),
          el("path", { d: "M26 70 V80 M42 64 V72 M66 58 V66 M80 66 V74", class: "s-thin o" }),
        ],
      },
    ],

    /* ========== თავი II - ბრინჯაოს ხანა / ძველი აღმოსავლეთი ========== */
    /* ===== თავი III - ანტიკური საბერძნეთი და ელინისტური სამყარო ===== */
    /* ======== თავი IV - ძველი რომი და ანტიკური საქართველო ======== */
    /* ===== მე-8 კლასი, თავი I - ადრეული და განვითარებული შუა საუკუნეები ===== */
    "g7-c4": [
      {
        id: "armaztsikhe",
        title: "არმაზციხე - ქართლის ციხე-ქალაქი",
        fact: "სტრაბონის „ჰარმოზიკე“ - არმაზციხე (ბაგინეთი) მცხეთასთან; „ქართლის ცხოვრების“ მიხედვით, მის მახლობლად ფარნავაზმა არმაზის კერპი აღმართა.",
        shapes: [
          ground(90),
          el("rect", { x: 30, y: 52, width: 60, height: 38, class: "f-sand s-ink" }),
          el("rect", { x: 22, y: 36, width: 16, height: 54, class: "f-sand s-ink" }),
          el("rect", { x: 82, y: 36, width: 16, height: 54, class: "f-sand s-ink" }),
          el("path", { d: "M22 36 V30 H26 V36 M30 36 V30 H34 V36 M82 36 V30 H86 V36 M90 36 V30 H94 V36", class: "s-ink o" }),
          el("path", { d: "M44 52 V47 H48 V52 M56 52 V47 H60 V52 M68 52 V47 H72 V52", class: "s-ink o" }),
          el("path", { d: "M52 90 V74 A8 8 0 0 1 68 74 V90 Z", class: "f-terra s-ink" }),
          el("path", { d: "M26 50 V56 M90 50 V56", class: "s-ink o" }),
        ],
      },
      {
        id: "vani-gold",
        title: "ვანის ოქრომჭედლობა",
        fact: "ანტიკური ვანის სამარხებში აღმოჩენილი ოქროს დიადემები, საყურეები და ყელსაბამები კოლხი ოქრომჭედლების უმაღლეს ოსტატობას ადასტურებს.",
        shapes: [
          el("path", { d: "M16 34 Q60 62 104 34", class: "s-ochre o w6" }),
          el("path", { d: "M16 34 Q60 62 104 34", class: "s-ink o" }),
        ].concat(
          [[29.2, 41.1], [44.6, 46.3], [60, 48], [75.4, 46.3], [90.8, 41.1]].reduce((acc, [x, y]) => acc.concat([
            el("path", { d: "M" + x + " " + y + " l6 10 l-6 10 l-6 -10 Z", class: "f-ochre s-ink" }),
            el("circle", { cx: x, cy: y + 10, r: 2, class: "f-terra" }),
            el("path", { d: "M" + x + " " + (y + 20) + " V" + (y + 24), class: "s-thin o" }),
            el("circle", { cx: x, cy: y + 27, r: 3, class: "f-ochre s-ink" }),
          ]), [])
        ),
      },
      {
        id: "kvevri",
        title: "ქართული ქვევრი",
        fact: "ქვევრი - მიწაში ჩაფლული დიდი თიხის ჭურჭელი ღვინის დასაყენებლად; ქვევრში ღვინის დაყენების ქართული ტრადიცია 2013 წელს UNESCO-ს არამატერიალური მემკვიდრეობის ნუსხაში შევიდა.",
        shapes: [
          ground(92),
          el("path", { d: "M50 16 C30 16 22 38 24 58 C26 78 40 90 50 92 C60 90 74 78 76 58 C78 38 70 16 50 16 Z", class: "f-terra s-ink" }),
          el("ellipse", { cx: 50, cy: 17, rx: 11, ry: 4, class: "f-ochre s-ink" }),
          el("path", { d: "M27 40 H73", class: "s-thin o" }),
          el("path", { d: "M92 26 C100 22 108 26 106 34 C100 34 94 32 92 26 Z", class: "f-emerald s-ink" }),
          el("path", { d: "M96 30 V38", class: "s-ink o" }),
        ].concat(
          [[92, 42], [100, 42], [96, 49], [104, 49], [88, 49], [92, 56], [100, 56], [96, 63]].map(([x, y]) =>
            el("circle", { cx: x, cy: y, r: 4, class: "f-emerald s-ink" }))
        ),
      },
      {
        id: "early-church",
        title: "ადრექრისტიანული ტაძარი",
        fact: "ქართლმა ქრისტიანობა სახელმწიფო რელიგიად IV საუკუნის პირველ ნახევარში, მეფე მირიანისა და წმინდა ნინოს დროს მიიღო.",
        shapes: [
          ground(90),
          el("rect", { x: 34, y: 54, width: 52, height: 36, class: "f-sand s-ink" }),
          el("path", { d: "M30 54 L60 40 L90 54 Z", class: "f-terra s-ink" }),
          el("rect", { x: 52, y: 28, width: 16, height: 16, class: "f-sand s-ink" }),
          el("path", { d: "M49 28 L60 14 L71 28 Z", class: "f-terra s-ink" }),
          el("path", { d: "M60 4 V14 M56 8 H64", class: "s-ink o" }),
          el("path", { d: "M55 90 V78 A5 5 0 0 1 65 78 V90 Z", class: "f-paper s-ink" }),
          el("path", { d: "M43 64 V72 M77 64 V72 M60 32 V38", class: "s-ink o" }),
        ],
      },
    ],

    "g7w-c5": [
      {
        id: "sundial-stick",
        after: "g7w-l2",
        title: "მზის საათი",
        fact: "ყველაზე ძველი დროის საზომი მზის საათია: მიწაში ჩასმული ჯოხის ჩრდილი მზის მოძრაობასთან ერთად ბრუნავს და დღის მონაკვეთებს აჩვენებს.",
        shapes: [
          ground(90),
          el("circle", { cx: 22, cy: 22, r: 9, class: "f-ochre" }),
          el("path", { d: "M18 86 L60 90 L102 86", class: "s-thin o" }),
          el("path", { d: "M30 92 l2 -5 M45 93 l1 -5 M75 93 l-1 -5 M90 92 l-2 -5", class: "s-ink o" }),
          el("path", { d: "M60 90 L96 80 L98 84 L60 92 Z", class: "f-ink" }),
          el("path", { d: "M60 90 V40", class: "s-ink w5 o" }),
          el("path", { d: "M56 40 h8", class: "s-ink w4 o" }),
        ],
      },
    ],

    "g7w-c1": [
      {
        id: "hearth",
        after: "g7w-l3",
        title: "კერა და ცეცხლი",
        fact: "ცეცხლი ადამიანს ათბობდა, უნათებდა, მხეცებს აფრთხობდა და საკვების მოხარშვის საშუალებას აძლევდა.",
        shapes: [
          ground(90),
          el("g", { transform: "translate(-19 0)" }, [
            el("line", { x1: 64, y1: 84, x2: 94, y2: 76, class: "s-ochre o w6" }),
            el("line", { x1: 64, y1: 76, x2: 94, y2: 84, class: "s-ochre o w6" }),
            el("circle", { cx: 64, cy: 87, r: 5, class: "f-sand s-ink" }),
            el("circle", { cx: 79, cy: 89, r: 5, class: "f-sand s-ink" }),
            el("circle", { cx: 94, cy: 87, r: 5, class: "f-sand s-ink" }),
            el("g", { class: "a-flame" }, [
              el("path", { d: "M79 76 C66 66 70 52 75 42 C77 52 83 52 81 40 C93 52 94 66 79 76 Z", class: "f-terra" }),
              el("path", { d: "M79 74 C72 68 73 60 76 55 C78 61 83 61 82 55 C87 63 86 70 79 74 Z", class: "f-ochre" }),
            ]),
          ]),
        ],
      },
      {
        id: "neo-grain-pot",
        after: "g7w-l4",
        title: "თიხის ჭურჭელი მარცვლისთვის",
        fact: "მარცვლის შესანახად თიხის ჭურჭელი დასჭირდათ - ასე გაჩნდა მეთუნეობა.",
        shapes: [
          ground(92),
          el("g", { transform: "translate(-20 0)" }, [
            el("path", { d: "M84 52 H100 V58 H84 Z", class: "f-ochre s-ink" }),
            el("path", { d: "M84 58 C76 64 76 82 85 92 L99 92 C108 82 108 64 100 58 Z", class: "f-ochre s-ink" }),
            el("path", { d: "M81 76 H103", class: "s-thin o" }),
          ]),
          el("g", { transform: "translate(0 0)" }, [
            el("path", { d: "M44 92 V60", class: "s-ink o" }),
            el("path", { d: "M44 62 c-4 -3 -4 -8 0 -11 c4 3 4 8 0 11 Z M44 70 c-5 -2 -6 -7 -3 -10 c4 2 5 7 3 10 Z M44 70 c5 -2 6 -7 3 -10 c-4 2 -5 7 -3 10 Z", class: "f-ochre s-ink" }),
          ]),
        ],
      },
    ],

    "g7w-c2": [
      {
        id: "chariot",
        title: "საბრძოლო ეტლი",
        fact: "ძვ. წ. II ათასწლეულში წინა აზიაში ფართოდ გავრცელდა მსუბუქი, ღერძებიანი ბორბლით აღჭურვილი საბრძოლო ეტლი, რომელშიც ცხენებს აბამდნენ.",
        shapes: [
          ground(90),
          el("g", { transform: "translate(20 0)" }, [
            el("path", { d: "M18 60 H50 L46 72 H22 Z", class: "f-terra s-ink" }),
            el("path", { d: "M50 66 L70 60", class: "s-ink o" }),
            el("g", { class: "a-wheel" }, [
              el("circle", { cx: 34, cy: 76, r: 13, class: "f-paper s-ink" }),
            ].concat(spokes(34, 76, 13, 6))),
            el("circle", { cx: 34, cy: 76, r: 2.5, class: "f-ink" }),
          ]),
        ],
      },
      {
        id: "ziggurat",
        after: "g7w-l47",
        title: "ზიქურათი",
        fact: "ზიქურათი - საფეხურებიანი აგურის ბაქანი, რომლის თავზეც ქალაქის მფარველი ღმერთის სალოცავი იდგა.",
        shapes: [
          ground(90),
          el("g", { transform: "translate(18 0)" }, [
            el("rect", { x: 10, y: 72, width: 64, height: 18, class: "f-ochre s-ink" }),
            el("rect", { x: 18, y: 56, width: 48, height: 16, class: "f-sand s-ink" }),
            el("rect", { x: 28, y: 42, width: 28, height: 14, class: "f-ochre s-ink" }),
            el("rect", { x: 36, y: 33, width: 12, height: 9, class: "f-terra s-ink" }),
            el("path", { d: "M38 90 V56 H46 V90", class: "f-paper s-ink" }),
            el("path", { d: "M38 62 H46 M38 68 H46 M38 74 H46 M38 80 H46 M38 86 H46", class: "s-thin o" }),
          ]),
        ],
      },
      {
        id: "cuneiform-tablet",
        after: "g7w-l48",
        title: "ლურსმული დამწერლობის ფირფიტა",
        fact: "მწიგნობარი ლერწმის ან ხის ჯოხის წვეროს სველ თიხაში აჭერდა - ასე ჩნდებოდა სოლისებური ნიშნები.",
        shapes: [
          el("rect", { x: 34, y: 14, width: 52, height: 74, rx: 7, class: "f-sand s-ink" }),
        ].concat(cuneiform(41, 22, 7, 8)),
      },
      {
        id: "pyramids",
        after: "g7w-l53",
        title: "გიზას პირამიდები",
        fact: "გიზას დიდი პირამიდა ძვ. წ. XXVI საუკუნეში აიგო და 3 800 წელზე მეტ ხანს მსოფლიოში ყველაზე მაღალი ნაგებობა იყო.",
        shapes: [
          el("g", { class: "a-rays" }, rays(96, 22, 12, 18, 10)),
          el("circle", { cx: 96, cy: 22, r: 9, class: "f-ochre" }),
          ground(90),
          el("g", { transform: "translate(8 0)" }, [
            el("path", { d: "M10 90 L42 40 L74 90 Z", class: "f-sand s-ink" }),
            el("path", { d: "M42 40 L74 90 L50 90 Z", class: "f-ochre" }),
            el("path", { d: "M10 90 L42 40 L74 90 Z", class: "s-ink o" }),
            el("path", { d: "M58 90 L76 62 L94 90 Z", class: "f-sand s-ink" }),
          ]),
        ],
      },
      {
        id: "sphinx",
        after: "g7w-l20",
        title: "დიდი სფინქსი",
        fact: "დიდი სფინქსი - ლომის სხეულისა და ადამიანის თავის მქონე ქანდაკება გიზაში; იგი ერთიანი კლდისგან არის გამოკვეთილი.",
        shapes: [
          ground(90),
          el("path", { d: "M12 90 V76 C12 68 20 64 28 64 H80 C90 64 98 70 98 78 V90 Z", class: "f-sand s-ink" }),
          el("path", { d: "M96 84 H112 V90 H96", class: "f-sand s-ink" }),
          el("path", { d: "M72 66 V44 C72 32 94 32 94 44 V66 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M76 46 V64 M90 46 V64", class: "s-thin o" }),
          el("rect", { x: 78, y: 42, width: 10, height: 16, rx: 2, class: "f-sand s-ink" }),
          el("path", { d: "M80 48 H82 M84 48 H86 M81 53 H85", class: "s-thin o" }),
          el("path", { d: "M24 72 H64", class: "s-thin o" }),
        ],
      },
      {
        id: "hammurabi-stele",
        after: "g7w-l50",
        title: "ხამურაბის კანონების სტელა",
        fact: "ხამურაბის კანონები (ძვ. წ. XVIII ს.) ბაზალტის სტელაზეა ამოკვეთილი; დღეს სტელა პარიზში, ლუვრის მუზეუმში ინახება.",
        shapes: [
          ground(90),
          el("path", { d: "M38 90 V30 C38 14 82 14 82 30 V90 Z", class: "f-sand s-ink" }),
          el("rect", { x: 45, y: 22, width: 30, height: 24, rx: 3, class: "f-paper s-thin" }),
          el("circle", { cx: 53, cy: 29, r: 3, class: "f-ink" }),
          el("path", { d: "M53 32 V44 M50 37 H56", class: "s-ink o" }),
          el("circle", { cx: 67, cy: 31, r: 3, class: "f-ink" }),
          el("path", { d: "M63 44 V36 H71 V44", class: "s-ink o" }),
        ].concat(cuneiform(46, 52, 5, 4)),
      },
      {
        id: "lamassu",
        after: "g7w-l52",
        title: "ლამასუ",
        fact: "ასურული სასახლის კარიბჭეებს ქვის ფრთოსანი ხარები ადამიანის თავით - ლამასუები - იცავდა; ზოგი მათგანი 4 მეტრზე მაღალია.",
        shapes: [
          ground(90),
          el("rect", { x: 34, y: 48, width: 62, height: 24, rx: 6, class: "f-sand s-ink" }),
          el("rect", { x: 38, y: 70, width: 8, height: 20, class: "f-sand s-ink" }),
          el("rect", { x: 50, y: 70, width: 8, height: 20, class: "f-sand s-ink" }),
          el("rect", { x: 78, y: 70, width: 8, height: 20, class: "f-sand s-ink" }),
          el("rect", { x: 88, y: 70, width: 8, height: 20, class: "f-sand s-ink" }),
          el("path", { d: "M44 50 C52 26 74 16 98 18 C96 30 88 42 76 50 Z", class: "f-paper s-ink" }),
          el("path", { d: "M54 46 C62 34 74 26 92 22 M62 48 C70 38 80 32 94 28 M70 50 C78 42 86 38 92 34", class: "s-thin o" }),
          el("rect", { x: 20, y: 30, width: 16, height: 18, rx: 3, class: "f-sand s-ink" }),
          el("rect", { x: 19, y: 16, width: 18, height: 14, rx: 2, class: "f-terra s-ink" }),
          el("path", { d: "M19 20 H37 M19 25 H37", class: "s-thin o" }),
          el("path", { d: "M20 40 H36 V58 C36 62 20 62 20 58 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M24 44 V58 M28 44 V60 M32 44 V58", class: "s-thin o" }),
          el("circle", { cx: 25, cy: 35, r: 1.6, class: "f-ink" }),
          el("circle", { cx: 31, cy: 35, r: 1.6, class: "f-ink" }),
          el("path", { d: "M96 52 C104 54 106 62 102 68", class: "s-ink o" }),
        ],
      },
      {
        id: "step-pyramid",
        after: "g7w-l54",
        title: "საფეხუროვანი პირამიდა",
        fact: "ფარაონ ჯოსერის საფეხუროვანი პირამიდა პირველი დიდი ნაგებობაა, რომელიც მთლიანად თლილი ქვით აშენდა.",
        shapes: [
          ground(90),
          el("rect", { x: 20, y: 76, width: 80, height: 14, class: "f-sand s-ink" }),
          el("rect", { x: 28, y: 63, width: 64, height: 13, class: "f-sand s-ink" }),
          el("rect", { x: 36, y: 51, width: 48, height: 12, class: "f-sand s-ink" }),
          el("rect", { x: 43, y: 40, width: 34, height: 11, class: "f-sand s-ink" }),
          el("rect", { x: 49, y: 30, width: 22, height: 10, class: "f-sand s-ink" }),
          el("rect", { x: 54, y: 21, width: 12, height: 9, class: "f-sand s-ink" }),
          el("path", { d: "M30 83 H90 M38 70 H82 M45 57 H75", class: "s-thin o" }),
          el("rect", { x: 56, y: 80, width: 8, height: 10, class: "f-ink" }),
          el("circle", { cx: 98, cy: 24, r: 8, class: "f-ochre s-ink" }),
        ],
      },
      {
        id: "urkesh-lion",
        after: "g7w-l56",
        title: "ურქეშის ლომი",
        fact: "ურქეშის მეფე თიშ-ათალმა ტაძრის საძირკველში ბრინჯაოს ლომები ჩადო; მათ ფირფიტაზე ხურიტულ ენაზე დაწერილი ყველაზე ძველი ტექსტია.",
        shapes: [
          ground(90),
          el("path", { d: "M52 90 L60 62 L68 90 Z", class: "f-ochre s-ink" }),
          el("rect", { x: 30, y: 56, width: 60, height: 8, rx: 2, class: "f-sand s-ink" }),
          el("path", { d: "M44 56 C44 40 52 30 62 28 C72 26 82 34 80 46 C79 52 74 56 70 56 Z", class: "f-ochre s-ink" }),
          el("circle", { cx: 66, cy: 38, r: 13, class: "f-terra s-ink" }),
          el("circle", { cx: 66, cy: 39, r: 8, class: "f-ochre s-ink" }),
          el("path", { d: "M62 43 Q66 47 70 43", class: "s-ink o" }),
          el("circle", { cx: 63, cy: 37, r: 1.3, class: "f-ink" }),
          el("circle", { cx: 69, cy: 37, r: 1.3, class: "f-ink" }),
          el("path", { d: "M46 56 v-6 M52 56 v-6", class: "s-ink o" }),
        ],
      },
      {
        id: "urartu-shield",
        after: "g7w-l58",
        title: "ურარტული ფარი",
        fact: "ურარტუს მეფეები ბრინჯაოს ფარებსა და ჩაფხუტებზე თავიანთ სახელს ამოატვიფრავდნენ - მაგალითად, არგიშთი I და სარდური II.",
        shapes: [
          el("circle", { cx: 60, cy: 50, r: 38, class: "f-ochre s-ink" }),
          el("circle", { cx: 60, cy: 50, r: 30, class: "s-thin o" }),
          el("circle", { cx: 60, cy: 50, r: 18, class: "s-thin o" }),
          el("circle", { cx: 60, cy: 50, r: 9, class: "f-terra s-ink" }),
          el("path", { d: "M30 46 h6 l2 -3 l2 3 h4 M78 54 h6 l2 -3 l2 3 h4 M54 24 h6 l2 -3 l2 3 h2 M54 78 h6 l2 -3 l2 3 h2", class: "s-ink o" }),
        ],
      },
      {
        id: "ark-covenant",
        after: "g7w-l60",
        title: "აღთქმის კიდობანი",
        fact: "ბიბლიის მიხედვით, იერუსალიმის ტაძრის ყველაზე წმინდა ადგილას აღთქმის კიდობანი იდგა - მოოქროვილი სკივრი ათი მცნების ფილებით.",
        shapes: [
          ground(90),
          el("path", { d: "M14 80 H106", class: "s-ink o" }),
          el("rect", { x: 30, y: 50, width: 60, height: 30, rx: 2, class: "f-ochre s-ink" }),
          el("rect", { x: 26, y: 44, width: 68, height: 8, rx: 2, class: "f-sand s-ink" }),
          el("path", { d: "M36 44 C34 30 42 24 50 30 L52 44 Z M84 44 C86 30 78 24 70 30 L68 44 Z", class: "f-ochre s-ink" }),
          el("rect", { x: 40, y: 58, width: 40, height: 14, rx: 1, class: "s-thin o" }),
          el("path", { d: "M14 64 H30 M90 64 H106", class: "s-ink o" }),
        ],
      },
      {
        id: "gold-daric",
        after: "g7w-l62",
        title: "ოქროს დარიკი",
        fact: "დარიოს I-ის ოქროს მონეტას, დარიკს, მხოლოდ მეფე ჭრიდა; მასზე მეფე მშვილდით ხელში იყო გამოსახული.",
        shapes: [
          ground(90),
          el("circle", { cx: 60, cy: 50, r: 32, class: "f-ochre s-ink" }),
          el("circle", { cx: 60, cy: 50, r: 26, class: "s-thin o" }),
          el("circle", { cx: 56, cy: 32, r: 5, class: "f-sand s-ink" }),
          el("path", { d: "M52 30 L54 25 L56 29 L58 25 L60 30", class: "s-ink o" }),
          el("path", { d: "M56 37 L52 56 L44 70 M54 52 L66 70 M54 42 L70 40", class: "s-ink o" }),
          el("path", { d: "M44 30 C36 40 36 54 44 64", class: "s-ink o" }),
          el("path", { d: "M44 30 L44 64", class: "s-thin o" }),
        ],
      },
      {
        id: "ashoka-lions",
        after: "g7w-l64",
        title: "აშოკას ლომები",
        fact: "აშოკას სვეტის თავზე ზურგით მიბჯენილი ოთხი ლომი დგას; ეს ქანდაკება დღეს ინდოეთის სახელმწიფო გერბია.",
        shapes: [
          ground(90),
          el("path", { d: "M44 88 C44 76 50 72 60 72 C70 72 76 76 76 88 Z", class: "f-sand s-ink" }),
          el("rect", { x: 36, y: 62, width: 48, height: 10, rx: 2, class: "f-ochre s-ink" }),
          el("circle", { cx: 60, cy: 67, r: 3.5, class: "s-thin o" }),
          el("path", { d: "M40 62 C38 48 42 36 50 32 C54 30 58 32 60 36 C62 32 66 30 70 32 C78 36 82 48 80 62 Z", class: "f-sand s-ink" }),
          el("circle", { cx: 50, cy: 38, r: 9, class: "f-ochre s-ink" }),
          el("circle", { cx: 70, cy: 38, r: 9, class: "f-ochre s-ink" }),
          el("circle", { cx: 50, cy: 38, r: 4.5, class: "f-sand s-thin" }),
          el("circle", { cx: 70, cy: 38, r: 4.5, class: "f-sand s-thin" }),
          el("path", { d: "M47 37 h1 M52 37 h1 M67 37 h1 M72 37 h1 M48 41 q2 1.5 4 0 M68 41 q2 1.5 4 0", class: "s-thin o" }),
          el("path", { d: "M48 62 V52 M54 62 V52 M66 62 V52 M72 62 V52", class: "s-thin o" }),
        ],
      },
      {
        id: "sinan-compass",
        after: "g7w-l66",
        title: "სინანი - ჩინური კომპასი",
        fact: "ხანის პერიოდში მაგნიტის ქვისგან გამოთლილი კოვზი ბრინჯაოს ფირფიტაზე ყოველთვის სამხრეთისკენ ტრიალდებოდა.",
        shapes: [
          ground(90),
          el("path", { d: "M18 84 L102 84 L92 64 L28 64 Z", class: "f-ochre s-ink" }),
          el("ellipse", { cx: 60, cy: 74, rx: 20, ry: 6, class: "f-sand s-ink" }),
          el("path", { d: "M24 70 L96 70 M34 66 L86 82 M86 66 L34 82", class: "s-thin o" }),
          el("ellipse", { cx: 68, cy: 70, rx: 11, ry: 6, class: "f-sand s-ink" }),
          el("path", { d: "M58 70 L36 63", class: "s-ink" }),
        ],
      },
    ],

    "g7w-c3": [
      {
        id: "trireme",
        title: "ბერძნული ტრიერა",
        fact: "ტრიერა - ბერძნული საბრძოლო ხომალდი ნიჩბოსანთა სამი რიგითა და ბრინჯაოს ტარანით; სალამინთან (ძვ. წ. 480 წ.) სწორედ ტრიერებმა გაანადგურეს სპარსეთის ფლოტი.",
        shapes: [
          el("path", { d: "M6 88 q6 -4 12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0", class: "s-thin o" }),
          el("line", { x1: 58, y1: 62, x2: 58, y2: 16, class: "s-ink o" }),
          el("rect", { x: 40, y: 20, width: 36, height: 30, class: "f-paper s-ink" }),
          el("path", { d: "M40 30 H76 M40 40 H76", class: "s-thin o" }),
        ].concat(
          [26, 35, 44, 53, 62, 71, 80, 89].map((x) => el("line", { x1: x, y1: 72, x2: x - 6, y2: 86, class: "s-ink o" })),
          [
            el("path", { d: "M10 60 H100 L110 54 L106 66 L116 70 L104 72 C80 78 40 78 18 72 Z", class: "f-terra s-ink" }),
            el("path", { d: "M10 60 C4 54 6 46 12 48", class: "s-ink o" }),
            el("circle", { cx: 98, cy: 64, r: 2.2, class: "f-paper s-ink" }),
            el("path", { d: "M18 66 H98", class: "s-thin o" }),
          ]
        ),
      },
      {
        id: "amphora",
        title: "ამფორა",
        fact: "ამფორა - ორყურა თიხის ჭურჭელი წვეტიანი ძირით; მასში ზღვით გადაჰქონდათ ღვინო, ზეითუნის ზეთი და კოლხური ფისი.",
        shapes: [
          ground(92),
          el("rect", { x: 50, y: 12, width: 20, height: 5, rx: 2, class: "f-terra s-ink" }),
          el("rect", { x: 53, y: 17, width: 14, height: 15, class: "f-terra s-ink" }),
          el("path", { d: "M53 32 C34 42 34 70 52 84 L56 92 H64 L68 84 C86 70 86 42 67 32 Z", class: "f-terra s-ink" }),
          el("path", { d: "M53 21 C40 21 40 36 46 40 M67 21 C80 21 80 36 74 40", class: "s-ink o" }),
          el("path", { d: "M42 50 H78 M41 64 H79", class: "s-thin o" }),
          el("polyline", { points: "46,59 50,55 54,59 58,55 62,59 66,55 70,59 74,55", class: "s-ochre o" }),
        ],
      },
      {
        id: "colchian-tetri",
        title: "კოლხური თეთრი",
        fact: "კოლხური თეთრი - ძვ. წ. VI საუკუნიდან კოლხეთში მოჭრილი ვერცხლის მონეტა, რომელზეც ხშირად ხარის თავია გამოსახული.",
        shapes: [
          el("circle", { cx: 60, cy: 50, r: 36, class: "f-sand s-ink" }),
          el("circle", { cx: 60, cy: 50, r: 30, class: "s-thin o" }),
          el("path", { d: "M50 44 C40 42 36 32 40 26 M70 44 C80 42 84 32 80 26", class: "s-ink o w4" }),
          el("path", { d: "M48 50 L40 52 L47 57 M72 50 L80 52 L73 57", class: "f-paper s-ink" }),
          el("path", { d: "M60 76 C52 76 48 66 48 56 C48 46 54 40 60 40 C66 40 72 46 72 56 C72 66 68 76 60 76 Z", class: "f-paper s-ink" }),
          el("circle", { cx: 55, cy: 54, r: 1.8, class: "f-ink" }),
          el("circle", { cx: 65, cy: 54, r: 1.8, class: "f-ink" }),
          el("path", { d: "M55 70 H57 M63 70 H65", class: "s-ink o" }),
        ],
      },
      {
        id: "ionic-column",
        title: "იონიური სვეტი",
        fact: "ბერძნები სამი სახის სვეტს (ორდერს) ქმნიდნენ - დორიულს, იონიურს და კორინთულს; იონიურ სვეტს თავზე ორი სპირალური ხვია (ვოლუტი) ამკობს.",
        shapes: [
          ground(90),
          el("rect", { x: 38, y: 84, width: 44, height: 6, class: "f-sand s-ink" }),
          el("rect", { x: 43, y: 79, width: 34, height: 5, class: "f-sand s-ink" }),
          el("rect", { x: 49, y: 30, width: 22, height: 49, class: "f-paper s-ink" }),
          el("path", { d: "M54 33 V77 M60 33 V77 M66 33 V77", class: "s-thin o" }),
          el("rect", { x: 38, y: 18, width: 44, height: 6, class: "f-sand s-ink" }),
          el("rect", { x: 42, y: 24, width: 36, height: 6, class: "f-sand s-ink" }),
          el("circle", { cx: 41, cy: 30, r: 6, class: "f-sand s-ink" }),
          el("circle", { cx: 79, cy: 30, r: 6, class: "f-sand s-ink" }),
          el("path", { d: "M41 30 m-2.5 0 a2.5 2.5 0 1 1 2.5 2.5 M79 30 m2.5 0 a2.5 2.5 0 1 0 -2.5 2.5", class: "s-thin o" }),
        ],
      },
      {
        id: "parthenon",
        title: "პართენონი",
        fact: "პართენონი ათენის აკროპოლისზე ძვ. წ. 447–432 წლებში, პერიკლეს დროს აიგო ქალღმერთ ათენას პატივსაცემად.",
        shapes: [
          el("g", { transform: "translate(12 0)" }, [
            el("path", { d: "M8 42 L48 26 L88 42 Z", class: "f-sand s-ink" }),
            el("rect", { x: 10, y: 42, width: 76, height: 7, class: "f-sand s-ink" }),
            el("rect", { x: 14, y: 49, width: 7, height: 32, class: "f-paper s-ink" }),
            el("rect", { x: 28, y: 49, width: 7, height: 32, class: "f-paper s-ink" }),
            el("rect", { x: 42, y: 49, width: 7, height: 32, class: "f-paper s-ink" }),
            el("rect", { x: 56, y: 49, width: 7, height: 32, class: "f-paper s-ink" }),
            el("rect", { x: 70, y: 49, width: 7, height: 32, class: "f-paper s-ink" }),
            el("rect", { x: 8, y: 81, width: 80, height: 5, class: "f-sand s-ink" }),
            el("rect", { x: 4, y: 86, width: 88, height: 5, class: "f-sand s-ink" }),
          ]),
        ],
      },
      {
        id: "hoplite-helmet",
        title: "ბერძენი ჰოპლიტის მუზარადი",
        fact: "ჰოპლიტი - ბერძენი მძიმედ შეიარაღებული ქვეითი. ბრინჯაოს მუზარადი, დიდი მრგვალი ფარი და გრძელი შუბი მას მარათონთან და თერმოპილესთან სპარსელებთან ბრძოლაში იცავდა.",
        shapes: [
          ground(90),
          el("path", { d: "M30 42 C32 16 76 10 94 30 L88 36 C74 22 46 24 38 44 Z", class: "f-terra s-ink" }),
          el("path", { d: "M38 44 C38 26 84 26 86 46 V80 H74 V62 H64 V84 H46 C40 72 38 58 38 44 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M46 54 Q55 50 64 54", class: "s-ink o w4" }),
          el("path", { d: "M74 62 V50", class: "s-thin o" }),
        ],
      },
      {
        id: "macedonian-shield",
        title: "მაკედონური ფარი და სარისა",
        fact: "ფილიპე II-ისა და ალექსანდრეს ფალანგის მეომრებს ეჭირათ მრგვალი ფარი და 6 მეტრამდე სიგრძის შუბი - სარისა; ფარებზე ზოგჯერ მაკედონური მზე (ვერგინას ვარსკვლავი) იყო გამოსახული.",
        shapes: [
          el("line", { x1: 12, y1: 96, x2: 104, y2: 8, class: "s-ochre o w4" }),
          el("path", { d: "M104 8 L94 12 L100 18 Z", class: "f-sand s-ink" }),
          el("circle", { cx: 58, cy: 52, r: 36, class: "f-ochre s-ink" }),
          el("circle", { cx: 58, cy: 52, r: 31, class: "s-thin o" }),
        ].concat(
          Array.from({ length: 16 }, (_, i) => {
            const a = (Math.PI * 2 * i) / 16;
            const r2 = i % 2 ? 16 : 23;
            return el("line", {
              x1: (58 + Math.cos(a) * 8).toFixed(1), y1: (52 + Math.sin(a) * 8).toFixed(1),
              x2: (58 + Math.cos(a) * r2).toFixed(1), y2: (52 + Math.sin(a) * r2).toFixed(1),
              class: "s-terra o",
            });
          }),
          [el("circle", { cx: 58, cy: 52, r: 7, class: "f-terra" })]
        ),
      },
      {
        id: "papyrus-scroll",
        title: "ალექსანდრიის ბიბლიოთეკის გრაგნილი",
        fact: "პტოლემეების დროს ალექსანდრიის ბიბლიოთეკაში ასობით ათასი პაპირუსის გრაგნილი ინახებოდა - იგი ელინისტური სამყაროს უდიდესი სამეცნიერო ცენტრი იყო.",
        shapes: [
          el("rect", { x: 24, y: 26, width: 72, height: 52, class: "f-paper s-ink" }),
          el("path", { d: "M32 36 H88 M32 44 H84 M32 52 H88 M32 60 H80 M32 68 H86", class: "s-thin o" }),
          el("rect", { x: 15, y: 22, width: 11, height: 60, rx: 5.5, class: "f-sand s-ink" }),
          el("rect", { x: 94, y: 22, width: 11, height: 60, rx: 5.5, class: "f-sand s-ink" }),
          el("path", { d: "M20.5 16 V22 M20.5 82 V88 M99.5 16 V22 M99.5 82 V88", class: "s-ink o w4" }),
        ],
      },
    ],

    "g7w-c4": [
      {
        id: "senate-scroll",
        title: "სენატის გრაგნილი",
        fact: "რომის რესპუბლიკაში სენატი განაგებდა ხაზინასა და საგარეო პოლიტიკას; სახელმწიფოს სიმბოლო იყო SPQR - „რომის სენატი და ხალხი“.",
        shapes: [
          el("rect", { x: 16, y: 38, width: 86, height: 24, rx: 12, class: "f-sand s-ink" }),
          el("ellipse", { cx: 102, cy: 50, rx: 6, ry: 12, class: "f-paper s-ink" }),
          el("path", { d: "M102 50 m-2.5 0 a2.5 2.5 0 1 1 2.5 2.5", class: "s-thin o" }),
          el("path", { d: "M28 44 H86 M28 56 H80", class: "s-thin o" }),
          el("path", { d: "M58 38 V62", class: "s-terra o" }),
          el("path", { d: "M54 74 L48 88 M62 74 L68 88", class: "s-terra o" }),
          el("circle", { cx: 58, cy: 68, r: 8, class: "f-terra s-ink" }),
          el("circle", { cx: 58, cy: 68, r: 4, class: "s-ochre o" }),
        ],
      },
      {
        id: "legion-eagle",
        title: "ლეგიონის არწივი (აკვილა)",
        fact: "ყოველ რომაულ ლეგიონს ჰქონდა თავისი სიმბოლო - არწივი ბუნიკზე; მისი დაკარგვა ლეგიონისთვის უდიდეს სირცხვილად ითვლებოდა.",
        shapes: [
          ground(90),
          el("rect", { x: 58, y: 54, width: 4, height: 36, class: "f-ochre s-ink" }),
          el("rect", { x: 48, y: 46, width: 24, height: 8, class: "f-terra s-ink" }),
          el("path", { d: "M56 34 C46 24 32 22 22 26 C30 30 34 36 42 38 C36 40 30 44 28 48 C40 48 50 44 56 40 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M64 34 C74 24 88 22 98 26 C90 30 86 36 78 38 C84 40 90 44 92 48 C80 48 70 44 64 40 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M60 46 C54 46 52 38 56 32 C58 28 62 28 64 32 C68 38 66 46 60 46 Z", class: "f-ochre s-ink" }),
          el("circle", { cx: 60, cy: 24, r: 5, class: "f-ochre s-ink" }),
          el("path", { d: "M64 23 L70 25 L64 27 Z", class: "f-terra" }),
          el("path", { d: "M52 90 H68", class: "s-ink o" }),
        ],
      },
      {
        id: "scutum",
        title: "ლეგიონერის ფარი - სკუტუმი",
        fact: "რომაელი ლეგიონერი მართკუთხა, მოხრილი ფარით - სკუტუმით იცავდა თავს; ფარებს მჭიდროდ აწყობდნენ და „კუს“ წყობას ქმნიდნენ.",
        shapes: [
          ground(92),
          el("rect", { x: 34, y: 12, width: 52, height: 76, rx: 7, class: "f-terra s-ink" }),
          el("rect", { x: 39, y: 17, width: 42, height: 66, rx: 4, class: "s-ochre o" }),
          el("path", { d: "M60 26 V42 M60 58 V74 M44 50 H51 M69 50 H76", class: "s-ochre o" }),
          el("path", { d: "M46 30 L52 36 M74 30 L68 36 M46 70 L52 64 M74 70 L68 64", class: "s-ochre o" }),
          el("circle", { cx: 60, cy: 50, r: 8, class: "f-ochre s-ink" }),
        ],
      },
      {
        id: "colosseum",
        title: "კოლოსეუმი",
        fact: "კოლოსეუმი (ფლავიუსების ამფითეატრი) ახ. წ. 80 წელს გაიხსნა და 50 ათასამდე მაყურებელს იტევდა - აქ გლადიატორთა ბრძოლები იმართებოდა.",
        shapes: [
          ground(90),
          el("path", { d: "M12 90 V36 H82 V44 H108 V90 Z", class: "f-sand s-ink" }),
          el("path", { d: "M12 52 H108 M12 68 H108", class: "s-thin o" }),
        ].concat(arches(18, 70, 7, 8, 18), arches(18, 54, 7, 8, 12), arches(18, 40, 5, 8, 10)),
      },
    ],

    "g8-c1": [
      {
        id: "gareja-cells",
        after: "g8-l12",
        title: "დავით გარეჯის კლდის სენაკები",
        fact: "VI საუკუნეში ასურელმა (სირიელმა) მამამ დავითმა გარეჯის უდაბნოში მონასტერი დააარსა; ბერები კლდეში გამოკვეთილ სენაკებში ცხოვრობდნენ და ლოცულობდნენ.",
        shapes: [
          ground(90),
          el("path", { d: "M8 90 C10 60 18 34 40 24 C58 16 80 18 96 30 C108 40 112 64 112 90 Z", class: "f-sand s-ink" }),
          el("path", { d: "M18 52 C30 48 40 50 48 46 M70 62 C84 58 96 60 106 56", class: "s-thin o" }),
          el("path", { d: "M30 70 V60 A6 6 0 0 1 42 60 V70 Z", class: "f-ink" }),
          el("path", { d: "M58 50 V42 A5 5 0 0 1 68 42 V50 Z", class: "f-ink" }),
          el("path", { d: "M80 72 V60 A6 6 0 0 1 92 60 V72 Z", class: "f-ink" }),
          el("path", { d: "M50 82 V76 A4 4 0 0 1 58 76 V82 Z", class: "f-ink" }),
          el("path", { d: "M26 70 H46 M54 50 H72 M76 72 H96", class: "s-thin o" }),
          el("path", { d: "M66 6 V20 M61 11 H71", class: "s-terra o" }),
        ],
      },
      {
        id: "manuscript",
        after: "g8-l18",
        title: "ხელნაწერი წიგნი",
        fact: "მონასტრებში წიგნებს ეტრატზე (სპეციალურად დამუშავებულ ტყავზე) ხელით წერდნენ და მოხატავდნენ - ერთი წიგნის გადაწერას ზოგჯერ წლები სჭირდებოდა.",
        shapes: [
          el("path", { d: "M60 30 C48 24 30 24 14 28 V82 C30 78 48 78 60 84 Z", class: "f-paper s-ink" }),
          el("path", { d: "M60 30 C72 24 90 24 106 28 V82 C90 78 72 78 60 84 Z", class: "f-paper s-ink" }),
          el("path", { d: "M22 40 H52 M22 47 H52 M22 54 H50 M22 61 H52 M22 68 H46", class: "s-thin o" }),
          el("rect", { x: 68, y: 36, width: 14, height: 14, class: "f-terra s-ink" }),
          el("circle", { cx: 75, cy: 43, r: 3, class: "f-ochre" }),
          el("path", { d: "M86 38 H98 M86 45 H98 M68 56 H98 M68 63 H96 M68 70 H98", class: "s-thin o" }),
          el("path", { d: "M60 84 V95", class: "s-terra o" }),
        ],
      },
      {
        id: "papal-keys",
        after: "g8-l2",
        title: "პაპის გასაღებები",
        fact: "რომის პაპის სიმბოლოა ორი გადაჯვარედინებული გასაღები - ოქროსა და ვერცხლის, „ცათა სასუფევლის გასაღებები“, რომლებიც, გადმოცემით, ქრისტემ მოციქულ პეტრეს გადასცა.",
        shapes: [
          ["f-sand", -38], ["f-ochre", 38],
        ].map(([fill, angle]) => el("g", { transform: "rotate(" + angle + " 60 54)" }, [
          el("circle", { cx: 60, cy: 22, r: 9, class: fill + " s-ink" }),
          el("circle", { cx: 60, cy: 22, r: 4, class: "f-paper s-ink" }),
          el("rect", { x: 57, y: 30, width: 6, height: 52, class: fill + " s-ink" }),
          el("path", { d: "M63 70 H72 V76 H68 V82 H63 Z", class: fill + " s-ink" }),
          el("path", { d: "M63 61 H70 V66 H63 Z", class: fill + " s-ink" }),
        ])).concat([
          el("path", { d: "M44 88 Q60 97 76 88", class: "s-terra o" }),
        ]),
      },
      {
        id: "francisca",
        title: "ფრანცისკა - ფრანკების ცული",
        fact: "ფრანცისკა ფრანკი მეომრების სატყორცნი ცული იყო - მას ბრძოლის დასაწყისში ისროდნენ, რომ მტრის ფარები დაემსხვრიათ და მწკრივი აერიათ.",
        shapes: [
          el("line", { x1: 30, y1: 92, x2: 70, y2: 18, class: "s-ink o w8" }),
          el("line", { x1: 30, y1: 92, x2: 70, y2: 18, class: "s-ochre o w5" }),
          el("path", { d: "M62 20 C70 14 84 10 96 16 C92 26 90 38 94 48 C84 44 74 36 66 34 Z", class: "f-sand s-ink" }),
          el("path", { d: "M96 16 C92 26 90 38 94 48", class: "s-ochre o" }),
          el("path", { d: "M36 80 L44 84 M40 72 L48 76", class: "s-terra o" }),
        ],
      },
      {
        id: "imperial-crown",
        after: "g8-l4",
        title: "საიმპერატორო გვირგვინი",
        fact: "800 წლის შობას, რომის წმინდა პეტრეს ტაძარში, პაპმა ლევ III-მ კარლოსს საიმპერატორო გვირგვინი დაადგა - დასავლეთში კვლავ გაჩნდა იმპერატორი.",
        shapes: [
          el("path", { d: "M24 78 H96 L92 88 H28 Z", class: "f-terra s-ink" }),
          el("path", { d: "M28 56 L28 34 L40 46 L50 28 L60 42 L70 28 L80 46 L92 34 L92 56 Z", class: "f-ochre s-ink" }),
          el("rect", { x: 28, y: 56, width: 64, height: 22, rx: 2, class: "f-ochre s-ink" }),
          el("circle", { cx: 40, cy: 67, r: 4, class: "f-terra s-ink" }),
          el("circle", { cx: 60, cy: 67, r: 4, class: "f-terra s-ink" }),
          el("circle", { cx: 80, cy: 67, r: 4, class: "f-terra s-ink" }),
          el("circle", { cx: 50, cy: 67, r: 2.6, class: "f-emerald" }),
          el("circle", { cx: 70, cy: 67, r: 2.6, class: "f-emerald" }),
          el("circle", { cx: 28, cy: 34, r: 2.5, class: "f-paper s-ink" }),
          el("circle", { cx: 50, cy: 28, r: 2.5, class: "f-paper s-ink" }),
          el("circle", { cx: 70, cy: 28, r: 2.5, class: "f-paper s-ink" }),
          el("circle", { cx: 92, cy: 34, r: 2.5, class: "f-paper s-ink" }),
          el("path", { d: "M60 12 V30 M54 18 H66", class: "s-ink o" }),
        ],
      },
      {
        id: "fire-altar",
        title: "სასანური ცეცხლის საკურთხეველი",
        fact: "სასანურ ირანში სახელმწიფო რელიგია ზოროასტრიზმი იყო - ცეცხლის ტაძრებში წმინდა ცეცხლი დღედაღამ ენთო და ქურუმები მას არასოდეს აქრობდნენ.",
        shapes: [
          ground(92),
          el("rect", { x: 38, y: 82, width: 44, height: 10, class: "f-sand s-ink" }),
          el("rect", { x: 44, y: 76, width: 32, height: 6, class: "f-sand s-ink" }),
          el("rect", { x: 52, y: 52, width: 16, height: 24, class: "f-sand s-ink" }),
          el("rect", { x: 44, y: 46, width: 32, height: 6, class: "f-sand s-ink" }),
          el("rect", { x: 38, y: 40, width: 44, height: 6, class: "f-sand s-ink" }),
          el("path", { d: "M42 46 Q34 56 38 66 M78 46 Q86 56 82 66", class: "s-terra o" }),
          el("g", { class: "a-flame" }, [
            el("path", { d: "M60 40 C48 32 50 20 56 10 C58 20 64 20 62 8 C74 20 74 32 60 40 Z", class: "f-terra" }),
            el("path", { d: "M60 38 C54 34 55 27 58 23 C60 28 64 28 63 23 C68 30 66 35 60 38 Z", class: "f-ochre" }),
          ]),
        ],
      },
      {
        id: "hagia-sophia",
        after: "g8-l23",
        title: "აია-სოფია",
        fact: "აია-სოფია 537 წელს აკურთხეს; მისი 30 მეტრზე მეტი დიამეტრის გუმბათი, ფანჯრების რიგის წყალობით, თითქოს ჰაერში ეკიდა.",
        shapes: [
          ground(90),
          el("rect", { x: 10, y: 66, width: 14, height: 24, class: "f-sand s-ink" }),
          el("rect", { x: 96, y: 66, width: 14, height: 24, class: "f-sand s-ink" }),
          el("path", { d: "M10 66 A7 7 0 0 1 24 66 Z M96 66 A7 7 0 0 1 110 66 Z", class: "f-terra s-ink" }),
          el("rect", { x: 24, y: 58, width: 72, height: 32, class: "f-sand s-ink" }),
          el("rect", { x: 34, y: 46, width: 52, height: 12, class: "f-sand s-ink" }),
          el("path", { d: "M40 49 V55 M46 49 V55 M52 49 V55 M58 49 V55 M64 49 V55 M70 49 V55 M76 49 V55 M82 49 V55", class: "s-thin o" }),
          el("path", { d: "M36 46 A24 22 0 0 1 84 46 Z", class: "f-terra s-ink" }),
          el("path", { d: "M60 12 V24 M56 16 H64", class: "s-ink o" }),
        ].concat(arches(46, 72, 3, 8, 18)),
      },
      {
        id: "justinian-code",
        after: "g8-l6",
        title: "იუსტინიანეს კოდექსი",
        fact: "529–534 წლებში იუსტინიანეს იურისტებმა რომაული სამართალი ერთ კრებულად შეკრიბეს - მის საფუძველზე ევროპის მრავალი ქვეყნის სამართალი დღემდე დგას.",
        shapes: [
          el("rect", { x: 86, y: 20, width: 5, height: 66, class: "f-paper s-ink" }),
          el("rect", { x: 32, y: 16, width: 56, height: 74, rx: 3, class: "f-terra s-ink" }),
          el("rect", { x: 28, y: 16, width: 9, height: 74, rx: 2, class: "f-ochre s-ink" }),
          el("rect", { x: 45, y: 26, width: 34, height: 54, class: "s-ochre o" }),
          el("path", { d: "M62 36 V66 M50 44 H74 M55 70 H69", class: "s-ochre o" }),
          el("path", { d: "M50 44 L46 54 M50 44 L54 54 M74 44 L70 54 M74 44 L78 54", class: "s-thin o" }),
          el("path", { d: "M45 54 A5 4 0 0 0 55 54 Z M69 54 A5 4 0 0 0 79 54 Z", class: "f-ochre s-ink" }),
        ],
      },
      {
        id: "astrolabe",
        after: "g8-l10",
        title: "არაბული ასტროლაბი",
        fact: "ასტროლაბით ვარსკვლავებისა და მზის სიმაღლეს ზომავდნენ. არაბმა მეცნიერებმა ის დახვეწეს და დროის, მიმართულებისა და გეოგრაფიული მდებარეობის დასადგენად იყენებდნენ.",
        shapes: [
          el("circle", { cx: 60, cy: 16, r: 5, class: "s-ink o w4" }),
          el("path", { d: "M60 21 V26", class: "s-ink o" }),
          el("circle", { cx: 60, cy: 56, r: 31, class: "f-ochre s-ink" }),
          el("circle", { cx: 60, cy: 56, r: 24, class: "f-paper s-ink" }),
        ].concat(rays(60, 56, 25, 29, 24), [
          el("path", { d: "M36 56 H84 M60 32 V80", class: "s-thin o" }),
          el("circle", { cx: 60, cy: 50, r: 14, class: "s-thin o" }),
          el("path", { d: "M60 56 L80 40", class: "s-terra o" }),
          el("circle", { cx: 60, cy: 56, r: 3, class: "f-ink" }),
        ]),
      },
      {
        id: "tbilisi-dirham",
        after: "g8-l8",
        title: "თბილისური დირჰემი",
        fact: "თბილისის ზარაფხანაში არაბული ვერცხლის მონეტა - დირჰემი იჭრებოდა. ასეთი მონეტები სხვა ქვეყნებშიც პოულობენ, რაც თბილისის საერთაშორისო ვაჭრობაში ჩართულობას ადასტურებს.",
        shapes: [
          el("circle", { cx: 88, cy: 72, r: 18, class: "f-sand s-ink" }),
          el("circle", { cx: 88, cy: 72, r: 13, class: "s-thin o" }),
          el("circle", { cx: 54, cy: 48, r: 32, class: "f-ochre s-ink" }),
          el("circle", { cx: 54, cy: 48, r: 25, class: "s-ink o" }),
          el("path", { d: "M38 42 q4 -7 8 0 t8 0 t8 0 t8 0 M38 54 H70", class: "s-ink o" }),
          el("circle", { cx: 46, cy: 61, r: 1.6, class: "f-ink" }),
          el("circle", { cx: 54, cy: 63, r: 1.6, class: "f-ink" }),
          el("circle", { cx: 62, cy: 61, r: 1.6, class: "f-ink" }),
        ],
      },
      {
        id: "knight-shield",
        after: "g8-l14",
        title: "რაინდის ფარი",
        fact: "რაინდის ფარზე მისი გერბი იყო გამოსახული - ჩაფხუტით სახედაფარულ რაინდს ბრძოლასა და ტურნირზე სწორედ გერბით ცნობდნენ.",
        shapes: [
          el("path", { d: "M14 26 H106", class: "s-ink o w5" }),
          el("path", { d: "M60 8 V26", class: "s-ink o w4" }),
          el("path", { d: "M30 22 H90 V48 C90 72 74 86 60 94 C46 86 30 72 30 48 Z", class: "f-terra s-ink" }),
          el("path", { d: "M60 30 V84 M38 50 H82", class: "s-ochre o w6" }),
          el("circle", { cx: 60, cy: 50, r: 5, class: "f-ochre s-ink" }),
        ],
      },
      {
        id: "caravan-camel",
        after: "g8-l16",
        title: "ქარავნის აქლემი",
        fact: "აბრეშუმის გზაზე ქარავნები აქლემებით მოძრაობდნენ: აქლემს ასობით კილოგრამი ტვირთის ტარება და დღეობით წყლის გარეშე სვლა შეუძლია.",
        shapes: [
          ground(90),
          el("path", { d: "M38 66 V88 M48 66 V88 M70 66 V88 M80 66 V88", class: "s-ink o w4" }),
          el("path", { d: "M30 60 C30 46 40 40 50 44 C54 32 66 32 70 44 C76 42 80 46 80 52 L82 40 C82 32 90 30 94 34 L99 38 L92 41 L90 54 C90 62 84 66 78 66 L34 66 C31 65 30 63 30 60 Z", class: "f-sand s-ink" }),
          el("path", { d: "M30 58 L24 68", class: "s-ink o" }),
          el("rect", { x: 50, y: 30, width: 18, height: 10, rx: 2, class: "f-terra s-ink" }),
          el("path", { d: "M54 40 V48 M64 40 V48", class: "s-ochre o" }),
          el("circle", { cx: 91, cy: 36, r: 1.4, class: "f-ink" }),
        ],
      },
      {
        id: "bagrati-cathedral",
        after: "g8-l21",
        title: "ბაგრატის ტაძარი",
        fact: "ქუთაისში, უქიმერიონის გორაზე, ბაგრატ III-ის დროს აგებული ტაძრის წარწერაში აგების თარიღად 1003 წელია მითითებული. ის ერთიანი საქართველოს სიმბოლოდ იქცა.",
        shapes: [
          ground(90),
          el("rect", { x: 18, y: 54, width: 84, height: 36, class: "f-sand s-ink" }),
          el("path", { d: "M14 54 L30 44 L46 54 M74 54 L90 44 L106 54", class: "f-terra s-ink" }),
          el("rect", { x: 49, y: 30, width: 22, height: 24, class: "f-sand s-ink" }),
          el("path", { d: "M46 30 L60 10 L74 30 Z", class: "f-terra s-ink" }),
          el("path", { d: "M56 36 V46 M64 36 V46", class: "s-ink o" }),
        ].concat(arches(29, 70, 5, 10, 20)),
      },
      {
        id: "chrysobull",
        after: "g8-l19",
        title: "ოქროს ბეჭდიანი სიგელი",
        fact: "ბიზანტიის იმპერატორი მოკავშირე მმართველებს ოქროს ბეჭდით დამოწმებულ სიგელს - ხრისობულს უგზავნიდა. ასე ფორმდებოდა ხელშეკრულებები და ბოძებული ტიტულები.",
        shapes: [
          el("rect", { x: 26, y: 12, width: 64, height: 58, rx: 2, class: "f-paper s-ink" }),
          el("rect", { x: 22, y: 10, width: 72, height: 7, rx: 3.5, class: "f-sand s-ink" }),
          el("path", { d: "M34 28 H82 M34 36 H78 M34 44 H82 M34 52 H72", class: "s-thin o" }),
          el("path", { d: "M54 70 L52 78 M62 70 L64 78", class: "s-terra o" }),
          el("circle", { cx: 58, cy: 86, r: 10, class: "f-ochre s-ink" }),
          el("path", { d: "M58 80 V92 M53 86 H63", class: "s-ink o" }),
        ],
      },
      {
        id: "seljuk-bow",
        after: "g8-l26",
        title: "სელჩუკური მშვილდი",
        fact: "სელჩუკი ცხენოსნები შედგენილ მშვილდს იყენებდნენ: ხის, რქისა და ძარღვისგან აწყობილი მშვილდი პატარა იყო, მაგრამ ძალიან შორს ისროდა - ცხენიდან სროლისთვის იდეალური.",
        shapes: [
          el("path", { d: "M44 12 C30 16 30 26 40 30 C56 38 56 62 40 70 C30 74 30 84 44 88", class: "s-ink o w6" }),
          el("path", { d: "M44 12 C30 16 30 26 40 30 C56 38 56 62 40 70 C30 74 30 84 44 88", class: "s-ochre o w4" }),
          el("path", { d: "M44 12 L44 88", class: "s-thin o" }),
          el("line", { x1: 44, y1: 50, x2: 100, y2: 50, class: "s-ink o" }),
          el("path", { d: "M100 45 L110 50 L100 55 Z", class: "f-sand s-ink" }),
          el("path", { d: "M50 50 L44 44 M50 50 L44 56 M56 50 L50 44 M56 50 L50 56", class: "s-terra o" }),
          el("rect", { x: 49, y: 46, width: 6, height: 8, rx: 1, class: "f-terra" }),
        ],
      },
      {
        id: "crusader-helm",
        after: "g8-l28",
        title: "ჯვაროსნის ჩაფხუტი",
        fact: "ჯვაროსანი რაინდის დახურული ჩაფხუტი თავსა და სახეს მთლიანად ფარავდა: რაინდი სამყაროს მხოლოდ ვიწრო ჭრილიდან ხედავდა, სუნთქავდა კი პატარა ნახვრეტებით.",
        shapes: [
          el("path", { d: "M34 32 Q34 14 60 14 Q86 14 86 32 V80 H34 Z", class: "f-sand s-ink" }),
          el("path", { d: "M60 15 V80", class: "s-ochre o w5" }),
          el("path", { d: "M38 44 H55 M65 44 H82", class: "s-ink o w4" }),
          el("path", { d: "M46 56 V72 M41 62 H51", class: "s-terra o" }),
          el("circle", { cx: 70, cy: 58, r: 1.6, class: "f-ink" }),
          el("circle", { cx: 76, cy: 62, r: 1.6, class: "f-ink" }),
          el("circle", { cx: 70, cy: 66, r: 1.6, class: "f-ink" }),
          el("circle", { cx: 76, cy: 70, r: 1.6, class: "f-ink" }),
          el("path", { d: "M28 80 H92", class: "s-ink o w4" }),
        ],
      },
      {
        id: "trebuchet",
        after: "g8-l30",
        title: "ტრებუშეტი",
        fact: "ტრებუშეტი საპირწონის სიმძიმით მუშაობდა: მძიმე ყუთი ქვემოთ ეშვებოდა, გრძელი მკლავი კი ასობით მეტრზე ტყორცნიდა ქვებს და ციხის კედლებს ანგრევდა.",
        shapes: [
          ground(92),
          el("rect", { x: 22, y: 84, width: 60, height: 7, class: "f-sand s-ink" }),
          el("path", { d: "M32 84 L52 42 L72 84 M40 68 H64", class: "s-ochre o w5" }),
          el("line", { x1: 30, y1: 54, x2: 100, y2: 18, class: "s-ink o w5" }),
          el("rect", { x: 18, y: 54, width: 20, height: 16, rx: 1, class: "f-terra s-ink" }),
          el("circle", { cx: 52, cy: 42, r: 3.2, class: "f-ink" }),
          el("path", { d: "M100 18 L106 32", class: "s-thin o" }),
          el("circle", { cx: 106, cy: 36, r: 5, class: "f-sand s-ink" }),
        ],
      },

      /* --- თამარ მეფის ეპოქა (g8-l33–l37) --- */
      {
        id: "magna-carta",
        after: "g8-l34",
        title: "თავისუფლებების დიდი ქარტია",
        fact: "1215 წელს ინგლისის მეფე ჯონ უმიწაწყლომ ქარტიას მოაწერა ხელი: ამიერიდან ახალ გადასახადს სამეფოს საერთო საბჭოს თანხმობის გარეშე ვეღარ დააწესებდა.",
        shapes: [
          el("rect", { x: 26, y: 20, width: 68, height: 58, class: "f-paper s-ink" }),
          el("rect", { x: 20, y: 14, width: 80, height: 10, rx: 5, class: "f-sand s-ink" }),
          el("rect", { x: 20, y: 72, width: 80, height: 10, rx: 5, class: "f-sand s-ink" }),
          el("path", { d: "M34 34 H86 M34 42 H82 M34 50 H86 M34 58 H66", class: "s-thin o" }),
          el("path", { d: "M74 82 L70 90 M78 82 L82 90", class: "s-terra o" }),
          el("circle", { cx: 76, cy: 91, r: 6, class: "f-terra s-ink" }),
          el("circle", { cx: 76, cy: 91, r: 2.4, class: "f-ochre" }),
        ],
      },
      {
        id: "caliph-banner",
        after: "g8-l36",
        title: "ხალიფას დროშა",
        fact: "1195 წელს, შამქორის ბრძოლაში, შალვა ახალციხელმა ხალიფას დროშა ხელთ იგდო. თამარმა ეს დროშა ხახულის ღვთისმშობლის ხატს შესწირა.",
        shapes: [
          ground(92),
          el("line", { x1: 36, y1: 12, x2: 36, y2: 92, class: "s-ink o w5" }),
          el("circle", { cx: 36, cy: 10, r: 4, class: "f-ochre s-ink" }),
          el("path", { d: "M38 18 H98 L86 36 L98 54 H38 Z", class: "f-terra s-ink" }),
          el("path", { d: "M46 28 H78 M46 44 H78", class: "s-ochre o w4" }),
          el("path", { d: "M26 92 H46", class: "s-ink o w4" }),
        ],
      },
      {
        id: "vardzia",
        after: "g8-l38",
        title: "ვარძია",
        fact: "ვარძია კლდეში ნაკვეთი ქალაქ-მონასტერია: აქ იყო სამეფო დარბაზი, მარნები და ეკლესიები, დიდ ეკლესიაში კი თამარის ფრესკული პორტრეტია.",
        shapes: [
          el("path", { d: "M8 92 L14 30 Q22 12 44 14 Q70 8 92 16 Q108 22 112 40 L112 92 Z", class: "f-sand s-ink" }),
          el("path", { d: "M22 34 h8 v-6 q-4 -4 -8 0 z M40 30 h8 v-7 q-4 -4 -8 0 z M60 28 h8 v-7 q-4 -4 -8 0 z M80 30 h8 v-6 q-4 -4 -8 0 z", class: "f-ink" }),
          el("path", { d: "M28 54 h9 v-8 q-4.5 -5 -9 0 z M50 52 h10 v-9 q-5 -5 -10 0 z M74 54 h9 v-8 q-4.5 -5 -9 0 z M94 56 h8 v-7 q-4 -4 -8 0 z", class: "f-ink" }),
          el("path", { d: "M20 76 h8 v-7 q-4 -4 -8 0 z M40 78 h8 v-7 q-4 -4 -8 0 z M84 78 h8 v-7 q-4 -4 -8 0 z", class: "f-ink" }),
          el("path", { d: "M56 80 v-12 l6 -6 l6 6 v12 z", class: "f-terra s-ink" }),
          el("path", { d: "M62 58 v-6 M59 55 h6", class: "s-ochre o" }),
          el("path", { d: "M16 62 H108 M12 84 H110", class: "s-thin o" }),
        ],
      },

      /* --- მონღოლები და საქართველო (g8-l39–) --- */
      {
        id: "yurt",
        after: "g8-l39",
        title: "იურტა",
        fact: "მონღოლები თექით დაფარულ მრგვალ კარვებში - იურტებში - ცხოვრობდნენ. იურტა ადვილად იშლებოდა და ახალ საძოვარზე გადაჰქონდათ.",
        shapes: [
          ground(90),
          el("path", { d: "M16 90 V58 Q60 46 104 58 V90 Z", class: "f-paper s-ink" }),
          el("path", { d: "M14 58 Q60 14 106 58 Q60 46 14 58 Z", class: "f-sand s-ink" }),
          el("path", { d: "M52 24 Q60 20 68 24", class: "s-ink o w4" }),
          el("path", { d: "M16 66 Q60 54 104 66 M16 80 Q60 68 104 80", class: "s-terra o" }),
          el("path", { d: "M50 90 V68 Q60 62 70 68 V90 Z", class: "f-terra s-ink" }),
          el("path", { d: "M54 74 H66 M54 80 H66", class: "s-ochre o" }),
        ],
      },
      {
        id: "metekhi-bridge",
        after: "g8-l41",
        title: "მეტეხის ხიდი",
        fact: "1226 წელს ჯალალ ად-დინის ბრძანებით სიონის ტაძრის ხატები მეტეხის ხიდზე დადეს - ვინც მათზე გადაბიჯებაზე უარს ამბობდა, თავს კვეთდნენ.",
        shapes: [
          el("path", { d: "M8 92 Q60 84 112 92", class: "s-thin o" }),
          el("path", { d: "M10 64 H110 V72 H10 Z", class: "f-sand s-ink" }),
          el("path", { d: "M22 72 V92 M98 72 V92", class: "s-ink o w4" }),
          el("path", { d: "M28 92 Q60 56 92 92", class: "f-paper s-ink" }),
          el("path", { d: "M74 64 V44 L84 34 L94 44 V64 Z", class: "f-terra s-ink" }),
          el("path", { d: "M84 34 V24 M80 28 H88", class: "s-ochre o" }),
          el("path", { d: "M38 60 h6 v4 h-6 z M52 60 h6 v4 h-6 z", class: "f-ochre s-ink" }),
        ],
      },
      {
        id: "rustavi-bowl",
        after: "g8-l43",
        title: "რუსთავის მოხატული ჭურჭელი",
        fact: "XX საუკუნის შუა ხანებში რუსთავის გათხრებისას აღმოჩნდა მოხატული ჭურჭლის ნამტვრევები - შუა საუკუნეების მჭიდროდ დასახლებული ქალაქის ნაშთი.",
        shapes: [
          ground(92),
          el("path", { d: "M18 46 L30 30 L52 24 L64 30 L80 24 L98 34 L104 52 L96 72 L78 86 L54 90 L34 82 L22 66 Z", class: "f-paper s-ink" }),
          el("path", { d: "M30 46 Q60 30 92 48 M28 70 Q60 84 92 66", class: "s-thin o" }),
          el("path", { d: "M44 64 Q46 48 60 46 Q68 40 76 44 L70 48 Q78 54 72 62 Q62 70 44 64 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M76 44 L84 42 L78 48", class: "f-terra s-ink" }),
          el("path", { d: "M50 62 L40 70 M58 64 L54 74", class: "s-terra o" }),
          el("path", { d: "M32 54 q6 -6 10 0 M84 66 q6 -6 10 0 M36 78 q4 -5 8 0", class: "s-ink o" }),
          el("path", { d: "M60 52 a3 3 0 1 0 0.1 0 z", class: "f-emerald s-ink" }),
        ],
      },
    ],

    /* ===== მე-8 კლასი, თავი II - გვიანდელი შუა საუკუნეები და ადრეული ახალი დრო ===== */
    "g8-c2": [
      {
        id: "giorgauli-coin",
        after: "g8-l45",
        title: "ვერცხლის „გიორგაული“",
        fact: "გიორგი V-მ ვაჭრობის ხელშესაწყობად სრულფასოვანი ვერცხლის მონეტა მოჭრა, რომელსაც „გიორგაული“ ერქვა.",
        shapes: [
          ground(92),
          el("circle", { cx: 84, cy: 70, r: 20, class: "f-sand s-ink" }),
          el("circle", { cx: 84, cy: 70, r: 14, class: "s-thin o" }),
          el("path", { d: "M78 66 H90 M78 72 H90 M80 78 H88", class: "s-ink o" }),
          el("circle", { cx: 50, cy: 52, r: 32, class: "f-paper s-ink" }),
          el("circle", { cx: 50, cy: 52, r: 25, class: "s-thin o" }),
          el("path", { d: "M50 34 V70 M32 52 H68", class: "s-ink o w4" }),
          el("path", { d: "M50 34 l-4 6 h8 z M50 70 l-4 -6 h8 z M32 52 l6 -4 v8 z M68 52 l-6 -4 v8 z", class: "f-ochre s-ink" }),
          el("path", { d: "M36 38 l3 3 M64 38 l-3 3 M36 66 l3 -3 M64 66 l-3 -3", class: "s-ink o" }),
        ],
      },
      {
        id: "timur-bust",
        after: "g8-l47",
        title: "თემურის ბიუსტი",
        fact: "რუსმა მეცნიერმა მიხეილ გერასიმოვმა თემურის სახე 1941 წელს მისი აკლდამიდან ამოღებული თავის ქალის მიხედვით აღადგინა.",
        shapes: [
          ground(92),
          el("rect", { x: 40, y: 82, width: 40, height: 10, class: "f-sand s-ink" }),
          el("path", { d: "M30 82 C32 70 44 64 60 64 C76 64 88 70 90 82 Z", class: "f-emerald s-ink" }),
          el("path", { d: "M52 58 V66 H68 V58", class: "f-sand s-ink" }),
          el("ellipse", { cx: 60, cy: 44, rx: 13, ry: 16, class: "f-sand s-ink" }),
          el("path", { d: "M49 50 C50 64 56 70 60 70 C64 70 70 64 71 50 C66 56 54 56 49 50 Z", class: "f-ink" }),
          el("path", { d: "M46 38 C46 26 52 20 60 12 C68 20 74 26 74 38 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M45 38 H75", class: "s-ink o w4" }),
          el("path", { d: "M54 44 h3 M63 44 h3", class: "s-ink o" }),
        ],
      },
      {
        id: "amilakhvari-arms",
        after: "g8-l49",
        title: "ამილახვრების გერბი",
        fact: "თავადი ამილახვრები აზნაურ ზედგენიძეთა შთამომავლები იყვნენ - გადმოცემით, იოთამ ზედგენიძემ სიცოცხლის ფასად გადაარჩინა მეფე გიორგი VII.",
        shapes: [
          ground(92),
          el("path", { d: "M36 14 H84 V54 C84 72 72 82 60 88 C48 82 36 72 36 54 Z", class: "f-paper s-ink" }),
          el("path", { d: "M36 40 H84 M60 14 V40", class: "s-ink o" }),
          el("path", { d: "M44 20 V34 M40 24 H48", class: "s-terra o w4" }),
          el("path", { d: "M66 20 h5 v10 h6 v5 h-11 z", class: "f-ochre s-ink" }),
          el("ellipse", { cx: 60, cy: 60, rx: 14, ry: 12, class: "s-ink o" }),
          el("path", { d: "M52 62 h16 M56 56 l4 -4 l4 4", class: "s-ink o" }),
        ],
      },
      {
        id: "basilica-bombard",
        after: "g8-l50",
        title: "ბომბარდა „ბაზილიკა“",
        fact: "მეჰმედ II-ის შეკვეთით უნგრელმა ინჟინერმა ურბანმა უზარმაზარი ბომბარდა ჩამოასხა - მისი ბირთვი 540–590 კგ-ს იწონიდა.",
        shapes: [
          ground(92),
          el("rect", { x: 22, y: 72, width: 58, height: 12, class: "f-sand s-ink" }),
          el("path", { d: "M20 70 L84 52 L88 66 L24 84 Z", class: "f-emerald s-ink" }),
          el("ellipse", { cx: 86, cy: 59, rx: 5, ry: 8, class: "f-ink" }),
          el("path", { d: "M40 64 L42 72 M58 59 L60 67 M72 55 L74 63", class: "s-ink o" }),
          el("circle", { cx: 98, cy: 82, r: 9, class: "f-paper s-ink" }),
          el("circle", { cx: 106, cy: 86, r: 6, class: "f-paper s-ink" }),
        ],
      },
      {
        id: "sealed-letter",
        after: "g8-l52",
        title: "წერილი ბურგუნდიაში",
        fact: "1459 წელს საქართველოს მეფე გიორგი VIII-მ და სამცხის ათაბაგმა ყვარყვარე II-მ ბურგუნდიის მთავარს ოსმალთა წინააღმდეგ ერთად ბრძოლის შესახებ მისწერეს.",
        shapes: [
          ground(92),
          el("path", { d: "M28 20 H92 V80 H28 Z", class: "f-paper s-ink" }),
          el("path", { d: "M24 16 H96 V24 H24 Z M24 76 H96 V84 H24 Z", class: "f-sand s-ink" }),
          el("path", { d: "M38 34 H82 M38 42 H82 M38 50 H74 M38 58 H66", class: "s-thin o" }),
          el("path", { d: "M76 74 V92 M84 74 V92", class: "s-terra o w4" }),
          el("circle", { cx: 80, cy: 68, r: 9, class: "f-terra s-ink" }),
          el("path", { d: "M80 62 V74 M74 68 H86", class: "s-sand o" }),
        ],
      },
      {
        id: "vakhtang-astrolabe",
        after: "g8-l54",
        title: "ასტროლაბი",
        fact: "ასტროლაბით მზისა და ვარსკვლავების მიხედვით ადგენდნენ, სად იმყოფებოდა გემი; ვახტანგ VI-ის XVIII საუკუნის ასტროლაბი საქართველოს მუზეუმშია დაცული.",
        shapes: [
          ground(94),
          el("circle", { cx: 60, cy: 12, r: 6, class: "s-ink o w4" }),
          el("path", { d: "M54 22 L60 16 L66 22 Z", class: "f-ochre s-ink" }),
          el("circle", { cx: 60, cy: 54, r: 34, class: "f-ochre s-ink" }),
          el("circle", { cx: 60, cy: 54, r: 28, class: "f-paper s-ink" }),
          el("circle", { cx: 60, cy: 54, r: 18, class: "s-thin o" }),
          el("circle", { cx: 60, cy: 60, r: 11, class: "s-thin o" }),
          el("path", { d: "M60 26 V82 M32 54 H88", class: "s-thin o" }),
          el("path", { d: "M38 70 L82 38", class: "s-terra o w5" }),
          el("circle", { cx: 60, cy: 54, r: 3, class: "f-ink" }),
          el("path", { d: "M45 41 l3 -2 l1 3 z M74 64 l3 -2 l1 3 z M70 36 l3 -2 l1 3 z", class: "f-terra" }),
        ],
      },
      {
        id: "machu-picchu",
        after: "g8-l56",
        title: "მაჩუ-პიკჩუ",
        fact: "ინკების XV საუკუნის ციხე-ქალაქი მაჩუ-პიკჩუ ესპანელების დაპყრობიდან ასიოდე წლის შემდეგ მიატოვეს; ის მხოლოდ 1911 წელს აღმოაჩინეს ხელახლა.",
        shapes: [
          ground(92),
          el("path", { d: "M70 62 L88 12 L96 20 L110 62 Z", class: "f-emerald s-ink" }),
          el("path", { d: "M6 92 V84 H20 V78 H34 V72 H48 V66 H96 V72 H106 V78 H114 V92 Z", class: "f-emerald s-ink" }),
          el("path", { d: "M6 84 H114 M20 78 H106 M34 72 H96", class: "s-thin o" }),
          el("path", { d: "M50 66 L52 50 H66 L68 66 Z M72 66 L74 52 H86 L88 66 Z", class: "f-sand s-ink" }),
          el("path", { d: "M49 51 L59 40 L69 51 Z M71 53 L80 43 L89 53 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M57 66 V59 H61 V66 Z M78 66 V60 H82 V66 Z", class: "f-ink" }),
          el("path", { d: "M24 78 V72 M38 72 V66", class: "s-ink o" }),
        ],
      },
      {
        id: "printing-press",
        after: "g8-l58",
        title: "საბეჭდი დაზგა",
        fact: "XV საუკუნეში იოჰან გუტენბერგმა ლითონის ასოები ჩამოასხა და პირველი საბეჭდი დაზგა შექმნა; მხოლოდ XV საუკუნეში ევროპაში 30 ათასი ნაბეჭდი წიგნი გამოიცა.",
        shapes: [
          ground(92),
          el("path", { d: "M30 92 V10 M90 92 V10", class: "s-ink o w5" }),
          el("path", { d: "M26 10 H94 V18 H26 Z", class: "f-sand s-ink" }),
          el("path", { d: "M54 18 V42 M66 18 V42", class: "s-ink o w4" }),
          el("path", { d: "M60 26 H96", class: "s-terra o w4" }),
          el("circle", { cx: 98, cy: 26, r: 4, class: "f-terra s-ink" }),
          el("path", { d: "M42 42 H78 V50 H42 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M36 56 H84 V64 H36 Z", class: "f-sand s-ink" }),
          el("path", { d: "M44 52 H76 V56 H44 Z", class: "f-paper s-ink" }),
          el("path", { d: "M30 74 H90", class: "s-ink o w4" }),
          el("path", { d: "M8 92 V74 H22 V92 Z", class: "f-paper s-ink" }),
          el("path", { d: "M11 79 H19 M11 83 H19 M11 87 H17", class: "s-thin o" }),
        ],
      },
      {
        id: "galileo-telescope",
        after: "g8-l60",
        title: "გალილეოს ტელესკოპი",
        fact: "გალილეო პირველი იყო, ვინც ლინზებიანი მილი ცისკენ მიმართა - ტელესკოპით დაინახა, რომ მთვარის ზედაპირი გლუვი არ არის, იუპიტერს კი თანამგზავრები ჰყავს.",
        shapes: [
          ground(92),
          el("path", { d: "M60 58 L44 92 M60 58 L76 92 M60 58 V92", class: "s-ink o w4" }),
          el("path", { d: "M22 74 L96 26 L102 35 L28 83 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M44 60 L50 69 M72 42 L78 51", class: "s-ink o" }),
          el("path", { d: "M96 26 L102 35", class: "s-terra o w5" }),
          el("circle", { cx: 60, cy: 58, r: 3, class: "f-ink" }),
          el("circle", { cx: 100, cy: 12, r: 7, class: "f-paper s-ink" }),
          el("circle", { cx: 98, cy: 10, r: 1.5, class: "f-sand" }),
          el("circle", { cx: 102, cy: 15, r: 1.2, class: "f-sand" }),
          el("circle", { cx: 18, cy: 16, r: 1.6, class: "f-ink" }),
          el("circle", { cx: 34, cy: 8, r: 1.2, class: "f-ink" }),
          el("circle", { cx: 72, cy: 10, r: 1.2, class: "f-ink" }),
        ],
      },
      {
        id: "jesuit-book",
        after: "g8-l62",
        title: "იეზუიტების სასკოლო წიგნი",
        fact: "იეზუიტების სკოლებში ასტრონომიას, ფიზიკასა და მათემატიკას ასწავლიდნენ, ორდენის წევრები კი აზიის ხალხების ენებს იკვლევდნენ და ლექსიკონებს ადგენდნენ.",
        shapes: [
          ground(92),
          el("path", { d: "M14 46 L18 42 V82 Q38 76 60 84 Q82 76 102 82 V42 L106 46 V88 Q82 82 60 90 Q38 82 14 88 Z", class: "f-terra s-ink" }),
          el("path", { d: "M18 42 Q38 36 60 44 V84 Q38 76 18 82 Z", class: "f-paper s-ink" }),
          el("path", { d: "M60 44 Q82 36 102 42 V82 Q82 76 60 84 Z", class: "f-paper s-ink" }),
          el("path", { d: "M24 52 Q38 48 54 53 M24 60 Q38 56 54 61 M24 68 Q38 64 54 69", class: "s-thin o" }),
          el("path", { d: "M66 53 Q82 48 96 52 M66 61 Q82 56 96 60 M66 69 Q82 64 96 68", class: "s-thin o" }),
          el("path", { d: "M92 22 H104 V34 H92 Z", class: "f-ink" }),
          el("path", { d: "M98 24 L82 4", class: "s-ink o w4" }),
          el("path", { d: "M82 4 Q76 14 90 16", class: "f-sand s-ink" }),
        ],
      },
      {
        id: "vardzia",
        after: "g8-l64",
        title: "ვარძია",
        fact: "1551 წელს შაჰ-თამაზმა ვარძია დიდი ბრძოლით აიღო და იქიდან დიდძალი ალაფი, მათ შორის წიგნები, წაიღო.",
        shapes: [
          ground(92),
          el("path", { d: "M6 92 L12 40 Q18 22 40 18 Q62 10 84 16 Q106 20 112 44 L116 92 Z", class: "f-sand s-ink" }),
          el("path", { d: "M24 50 h8 v-6 q-4 -4 -8 0 Z M44 46 h8 v-6 q-4 -4 -8 0 Z M64 46 h8 v-6 q-4 -4 -8 0 Z M84 50 h8 v-6 q-4 -4 -8 0 Z", class: "f-ink" }),
          el("path", { d: "M30 68 h8 v-6 q-4 -4 -8 0 Z M54 66 h8 v-6 q-4 -4 -8 0 Z M78 68 h8 v-6 q-4 -4 -8 0 Z", class: "f-ink" }),
          el("path", { d: "M18 58 H100 M22 76 H96", class: "s-thin o" }),
          el("path", { d: "M58 24 V34 M54 28 H62", class: "s-terra o w4" }),
        ],
      },
      {
        id: "yedikule",
        after: "g8-l66",
        title: "იედიყულეს ციხე",
        fact: "1600 წელს ფარცხისთან დატყვევებული სიმონ I სტამბოლის იედიყულეს ციხეში გამოკეტეს, სადაც ის 1611 წელს გარდაიცვალა.",
        shapes: [
          ground(92),
          el("path", { d: "M12 92 V36 H40 V92 Z M80 92 V36 H108 V92 Z", class: "f-sand s-ink" }),
          el("path", { d: "M12 36 v-6 h5 v6 m5 0 v-6 h6 v6 m5 0 v-6 h7 v6 M80 36 v-6 h5 v6 m5 0 v-6 h6 v6 m5 0 v-6 h7 v6", class: "s-ink o" }),
          el("path", { d: "M40 92 V56 H80 V92 Z", class: "f-paper s-ink" }),
          el("path", { d: "M40 56 v-5 h6 v5 m6 0 v-5 h6 v5 m6 0 v-5 h6 v5 m6 0 v-5 h4 v5", class: "s-ink o" }),
          el("path", { d: "M52 92 V74 Q60 66 68 74 V92 Z", class: "f-ink" }),
          el("path", { d: "M22 50 h8 v10 h-8 Z M90 50 h8 v10 h-8 Z", class: "f-ink" }),
          el("path", { d: "M24 50 V60 M28 50 V60 M92 50 V60 M96 50 V60", class: "s-sand o" }),
          el("path", { d: "M12 70 H40 M80 70 H108", class: "s-thin o" }),
        ],
      },
      {
        id: "gremi",
        after: "g8-l68",
        title: "გრემი",
        fact: "1614 წელს, შაჰ-აბასის პირველი ლაშქრობისას, ირანელებმა კახეთის სატახტო ქალაქი გრემი დაიკავეს.",
        shapes: [
          ground(92),
          el("path", { d: "M6 92 L22 74 H98 L114 92 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M24 74 V50 H62 V74 Z", class: "f-terra s-ink" }),
          el("path", { d: "M20 50 L43 40 L66 50 Z", class: "f-terra s-ink" }),
          el("path", { d: "M35 40 V26 H51 V40 Z", class: "f-terra s-ink" }),
          el("path", { d: "M33 26 L43 10 L53 26 Z", class: "f-ink" }),
          el("path", { d: "M43 10 V4 M40 6 H46", class: "s-ink o" }),
          el("path", { d: "M41 30 h4 v7 h-4 Z M38 74 V64 Q43 58 48 64 V74 Z", class: "f-ink" }),
          el("path", { d: "M74 74 V30 H98 V74 Z", class: "f-terra s-ink" }),
          el("path", { d: "M72 30 L86 22 L100 30 Z", class: "f-terra s-ink" }),
          el("path", { d: "M83 40 h6 v8 h-6 Z M83 56 h6 v8 h-6 Z", class: "f-ink" }),
          el("path", { d: "M24 62 H62 M74 50 H98", class: "s-thin o" }),
        ],
      },
      {
        id: "bazaleti",
        after: "g8-l70",
        title: "ბაზალეთის ტბა",
        fact: "1626 წელს ბაზალეთის ტბასთან ერთმანეთს თეიმურაზ I და გიორგი სააკაძე დაუპირისპირდნენ; დამარცხებული სააკაძე ოსმალეთში წავიდა.",
        shapes: [
          el("path", { d: "M0 70 L30 34 L52 56 L78 24 L120 70 Z", class: "f-sand s-ink" }),
          el("path", { d: "M78 24 L70 34 L78 32 L86 36 Z", class: "f-paper" }),
          el("path", { d: "M10 86 Q60 64 110 86 Q60 100 10 86 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M30 84 q6 -3 12 0 M56 80 q6 -3 12 0 M78 86 q6 -3 12 0", class: "s-thin o" }),
          el("path", { d: "M18 70 V50 M100 70 V46", class: "s-ink o" }),
          el("path", { d: "M18 50 L30 54 L18 58 Z", class: "f-terra" }),
          el("path", { d: "M100 46 L88 50 L100 54 Z", class: "f-ink" }),
        ],
      },
      {
        id: "mamluk",
        after: "g8-l72",
        title: "მამლუქი მეომარი",
        fact: "ეგვიპტეში XVI საუკუნიდან განსაკუთრებით ქართველი მამლუქები დაწინაურდნენ - მათ ხშირად ოლქების მმართველებადაც ნიშნავდნენ.",
        shapes: [
          ground(92),
          el("path", { d: "M46 92 L50 64 H70 L74 92 Z", class: "f-terra s-ink" }),
          el("path", { d: "M48 64 L52 40 H68 L72 64 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M52 40 L44 58 M68 40 L80 30", class: "s-ink w4" }),
          el("path", { d: "M60 26 m-8 0 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0", class: "f-sand s-ink" }),
          el("path", { d: "M50 24 Q60 8 70 24 Z", class: "f-paper s-ink" }),
          el("path", { d: "M78 34 L96 6", class: "s-ink w5" }),
          el("path", { d: "M50 52 H70 M56 64 V92 M64 64 V92", class: "s-thin o" }),
        ],
      },
      {
        id: "qvevri",
        after: "g8-l74",
        title: "ქვევრი",
        fact: "შარდენის ცნობით, სამეგრელოში ყურძენს ამოღარულ ხეში წურავდნენ, წვენს კი მიწაში ჩაფლულ ქვევრებში ასხამდნენ.",
        shapes: [
          ground(92),
          el("path", { d: "M14 60 H106 V92 H14 Z", class: "f-sand o" }),
          el("path", { d: "M48 40 Q30 56 40 78 Q52 98 60 98 Q68 98 80 78 Q90 56 72 40 Z", class: "f-terra s-ink" }),
          el("path", { d: "M48 40 H72 L70 34 H50 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M44 52 Q60 58 76 52", class: "s-thin o" }),
          el("path", { d: "M14 60 H106", class: "s-ink" }),
          el("path", { d: "M84 30 Q92 14 100 22 Q96 34 84 30 Z", class: "f-ochre s-thin" }),
          el("path", { d: "M90 32 m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 M98 36 m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 M94 42 m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0", class: "f-ink s-thin" }),
        ],
      },
      {
        id: "granada",
        after: "g8-l76",
        title: "გრანადის ციხე",
        fact: "1492 წელს ფერდინანდმა და ისაბელმა გრანადა შემოიერთეს - რეკონკისტა დასრულდა და ესპანეთი საბოლოოდ გაერთიანდა.",
        shapes: [
          ground(92),
          el("path", { d: "M20 92 V50 H34 V92 Z M86 92 V50 H100 V92 Z", class: "f-terra s-ink" }),
          el("path", { d: "M34 92 V62 H86 V92 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M18 50 V42 H22 V46 H26 V42 H30 V46 H34 V42 H36 V50 Z M84 50 V42 H88 V46 H92 V42 H96 V46 H100 V42 H102 V50 Z", class: "f-terra s-ink" }),
          el("path", { d: "M34 62 V56 H40 V60 H46 V56 H52 V60 H58 V56 H64 V60 H70 V56 H76 V60 H82 V56 H86 V62 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M52 92 V78 Q60 66 68 78 V92 Z", class: "f-ink s-ink" }),
          el("path", { d: "M27 66 V58 M93 66 V58", class: "s-ink w4" }),
          el("path", { d: "M60 56 V30 M60 30 L76 36 L60 42", class: "f-paper s-ink" }),
        ],
      },
      {
        id: "manuscript",
        after: "g8-l78",
        title: "ხელნაწერი წიგნი",
        fact: "როცა ევროპაში უკვე წიგნებს ბეჭდავდნენ, საქართველოში წიგნები კიდევ დიდხანს ხელით იწერებოდა და ეკლესიისა და ფეოდალური ზედაფენის ვიწრო წრეს ემსახურებოდა.",
        shapes: [
          ground(92),
          el("path", { d: "M16 84 L60 76 L104 84 L104 34 L60 26 L16 34 Z", class: "f-terra s-ink" }),
          el("path", { d: "M20 80 L60 72 V30 L20 37 Z M100 80 L60 72 V30 L100 37 Z", class: "f-paper s-ink" }),
          el("path", { d: "M26 44 L54 39 M26 51 L54 46 M26 58 L54 53 M26 65 L54 60 M66 39 L94 44 M66 46 L94 51 M66 53 L94 58", class: "s-thin o" }),
          el("path", { d: "M68 60 h12 v12 h-12 Z", class: "f-ochre s-thin" }),
          el("path", { d: "M60 30 V72", class: "s-ink" }),
          el("path", { d: "M84 20 L100 8 L96 18 Z", class: "f-ink s-thin" }),
        ],
      },
    ],

    /* ===== მე-9 კლასი - ახალი დრო (XVII–XIX სს.) ===== */
    "g9-c1": [
      {
        id: "silk",
        after: "g9-l2",
        title: "აბრეშუმის კოჭა",
        fact: "XVII საუკუნეში აღმოსავლეთსა და ევროპას შორის ვაჭრობაში პირველ ადგილზე აბრეშუმი იყო; ოლეარიუსის ცნობით, საქართველო და სომხეთი წელიწადში 5 000 საპალნე აბრეშუმს აწარმოებდნენ.",
        shapes: [
          ground(90),
          el("path", { d: "M30 22 H70 V30 H30 Z M30 82 H70 V90 H30 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M36 30 H64 V82 H36 Z", class: "f-terra s-ink" }),
          el("path", { d: "M36 38 H64 M36 46 H64 M36 54 H64 M36 62 H64 M36 70 H64 M36 78 H64", class: "s-thin o" }),
          el("path", { d: "M64 50 Q82 44 88 58 T104 70", class: "s-terra w4 o" }),
          el("ellipse", { cx: 96, cy: 82, rx: 9, ry: 6, class: "f-paper s-ink" }),
          el("path", { d: "M90 80 Q96 76 102 80 M90 84 Q96 88 102 84", class: "s-thin o" }),
        ],
      },
      {
        id: "kunstkamera",
        after: "g9-l4",
        title: "კუნსტკამერა",
        fact: "პეტრე I-ის თაოსნობით დაარსებული კუნსტკამერა (გერმანულად - „იშვიათი ნივთების ოთახი“) რუსეთის პირველი მუზეუმი იყო.",
        shapes: [
          ground(90),
          el("path", { d: "M14 52 H106 V90 H14 Z", class: "f-sand s-ink" }),
          el("path", { d: "M44 40 H76 V90 H44 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M50 28 H70 V40 H50 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M54 18 H66 V28 H54 Z", class: "f-terra s-ink" }),
          el("circle", { cx: 60, cy: 12, r: 5, class: "f-paper s-ink" }),
          el("path", { d: "M55 12 H65 M60 7 V17", class: "s-thin o" }),
          el("path", { d: "M52 90 V72 Q60 62 68 72 V90", class: "f-ink s-ink" }),
          el("path", { d: "M22 62 H30 V74 H22 Z M34 62 H40 V74 H34 Z M80 62 H86 V74 H80 Z M90 62 H98 V74 H90 Z", class: "f-paper s-thin" }),
          el("path", { d: "M10 52 H110", class: "s-ink w5 o" }),
        ],
      },
      {
        id: "petition",
        after: "g9-l6",
        title: "„პეტიცია უფლებათა შესახებ“",
        fact: "1628 წელს ინგლისის პარლამენტმა მეფეს მოსთხოვა, რომ პარლამენტის თანხმობის გარეშე არავისთვის დაეკისრებინა გადასახადი და თავისუფალი ადამიანი უმიზეზოდ არ დაეპატიმრებინა.",
        shapes: [
          ground(90),
          el("path", { d: "M30 20 H86 V80 H30 Z", class: "f-paper s-ink" }),
          el("path", { d: "M24 16 Q24 24 30 24 H90 Q96 24 96 16 Q96 10 90 10 H30 Q24 10 24 16 Z", class: "f-sand s-ink" }),
          el("path", { d: "M24 84 Q24 92 30 92 H90 Q96 92 96 84 Q96 78 90 78 H30 Q24 78 24 84 Z", class: "f-sand s-ink" }),
          el("path", { d: "M38 34 H78 M38 42 H78 M38 50 H72 M38 58 H76 M38 66 H64", class: "s-thin o" }),
          el("circle", { cx: 74, cy: 68, r: 6, class: "f-terra s-ink" }),
          el("path", { d: "M71 74 L68 84 M77 74 L80 84", class: "s-terra w4 o" }),
        ],
      },
      {
        id: "encyclopedia",
        after: "g9-l8",
        title: "დიდროს ენციკლოპედია",
        fact: "დიდროს ინიციატივით შედგენილ პირველ სამეცნიერო ენციკლოპედიაში ფიზიკა-მათემატიკის, ბუნებისმეტყველების, ეკონომიკის, პოლიტიკის, საინჟინრო საქმისა და ხელოვნების ძირითადი ცნებები გაერთიანდა.",
        shapes: [
          ground(90),
          el("path", { d: "M14 90 H106", class: "s-ink w6 o" }),
          el("rect", { x: 18, y: 30, width: 14, height: 58, class: "f-terra s-ink" }),
          el("rect", { x: 33, y: 26, width: 14, height: 62, class: "f-emerald s-ink" }),
          el("rect", { x: 48, y: 30, width: 14, height: 58, class: "f-terra s-ink" }),
          el("rect", { x: 63, y: 26, width: 14, height: 62, class: "f-emerald s-ink" }),
          el("path", { d: "M80 88 L92 34 L104 37 L92 90 Z", class: "f-terra s-ink" }),
          el("path", { d: "M20 40 H30 M35 36 H45 M50 40 H60 M65 36 H75 M20 76 H30 M35 76 H45 M50 76 H60 M65 76 H75", class: "s-ink w4 o" }),
          el("rect", { x: 21, y: 50, width: 8, height: 12, class: "f-ochre s-thin" }),
          el("rect", { x: 36, y: 50, width: 8, height: 12, class: "f-ochre s-thin" }),
          el("rect", { x: 51, y: 50, width: 8, height: 12, class: "f-ochre s-thin" }),
          el("rect", { x: 66, y: 50, width: 8, height: 12, class: "f-ochre s-thin" }),
        ],
      },
      {
        id: "aspindza",
        after: "g9-l10",
        title: "ასპინძის ბრძოლა",
        fact: "1770 წელს ტოტლებენის მიერ მიტოვებულმა ერეკლე II-მ ასპინძასთან თურქებისა და ლეკების გაერთიანებული ლაშქარი სასტიკად დაამარცხა.",
        shapes: [
          ground(90),
          el("path", { d: "M60 28 L86 38 V58 Q86 76 60 86 Q34 76 34 58 V38 Z", class: "f-emerald s-ink" }),
          el("path", { d: "M60 36 L78 43 V58 Q78 71 60 78 Q42 71 42 58 V43 Z", class: "f-sand s-thin" }),
          el("path", { d: "M50 48 L70 68 M70 48 L50 68", class: "s-terra w6 o" }),
          el("path", { d: "M22 18 Q40 40 50 62", class: "s-ink w4 o" }),
          el("path", { d: "M98 18 Q80 40 70 62", class: "s-ink w4 o" }),
          el("path", { d: "M16 22 L28 14 M104 22 L92 14", class: "s-ink w6 o" }),
          el("circle", { cx: 60, cy: 58, r: 4, class: "f-ochre s-ink" }),
        ],
      },
      {
        id: "manifesto-1801",
        after: "g9-l12",
        title: "1801 წლის მანიფესტი",
        fact: "1801 წლის 12 სექტემბერს ალექსანდრე I-მა ხელი მოაწერა მანიფესტს, რომლითაც ქართლ-კახეთის სამეფო გაუქმდა.",
        shapes: [
          ground(90),
          el("rect", { x: 30, y: 24, width: 60, height: 58, class: "f-paper s-ink" }),
          el("rect", { x: 26, y: 18, width: 68, height: 8, rx: 4, class: "f-sand s-ink" }),
          el("rect", { x: 26, y: 80, width: 68, height: 8, rx: 4, class: "f-sand s-ink" }),
          el("path", { d: "M40 36 H80 M40 44 H80 M40 52 H74 M40 60 H64", class: "s-thin o" }),
          el("path", { d: "M74 66 L70 84 M80 66 L84 84", class: "s-terra w4 o" }),
          el("circle", { cx: 77, cy: 66, r: 8, class: "f-terra s-ink" }),
          el("circle", { cx: 77, cy: 66, r: 4, class: "s-thin o" }),
        ],
      },
      {
        id: "bastille-g9",
        after: "g9-l14",
        title: "ბასტილიის ციხესიმაგრე",
        fact: "ბასტილია აბსოლუტიზმის სიმბოლო იყო - 1789 წლის 14 ივლისს მისი აღებით საფრანგეთის რევოლუცია დაიწყო.",
        shapes: [
          ground(90),
          el("rect", { x: 30, y: 40, width: 60, height: 50, class: "f-sand s-ink" }),
          el("rect", { x: 18, y: 28, width: 20, height: 62, class: "f-sand s-ink" }),
          el("rect", { x: 82, y: 28, width: 20, height: 62, class: "f-sand s-ink" }),
          el("path", { d: "M18 28 V22 H23 V28 M33 28 V22 H38 V28 M82 28 V22 H87 V28 M97 28 V22 H102 V28", class: "s-ink o" }),
          el("path", { d: "M44 40 V35 H49 V40 M58 40 V35 H63 V40 M72 40 V35 H77 V40", class: "s-ink o" }),
          el("path", { d: "M28 44 V52 M92 44 V52 M28 64 V72 M92 64 V72", class: "s-ink o" }),
          el("path", { d: "M52 90 V72 A8 8 0 0 1 68 72 V90 Z", class: "f-ink" }),
          el("path", { d: "M28 22 V4", class: "s-ink o" }),
          el("path", { d: "M28 4 H44 L40 8 L44 12 H28 Z", class: "f-terra" }),
        ],
      },
      {
        id: "republic-calendar",
        after: "g9-l16",
        title: "რესპუბლიკის კალენდარი",
        fact: "რესპუბლიკის კალენდარში ყოველი თვე 30 დღისგან შედგებოდა და შვიდდღიანი კვირის ნაცვლად ათ-ათ დღედ - დეკადებად - იყოფოდა.",
        shapes: [
          el("rect", { x: 25, y: 14, width: 70, height: 80, rx: 3, class: "f-paper s-ink" }),
          el("rect", { x: 25, y: 14, width: 70, height: 18, rx: 3, class: "f-terra s-ink" }),
          el("path", { d: "M40 8 V20 M80 8 V20", class: "s-ink w6 o" }),
          el("path", { d: "M32 40 H88 M32 58 H88 M32 76 H88", class: "s-thin o" }),
          el("path", { d: "M32 49 H88 M32 67 H88 M32 85 H88", class: "s-thin o" }),
          el("path", { d: "M60 88 C52 80 50 70 56 62 C60 70 64 72 60 88 Z", class: "f-emerald s-ink" }),
          el("path", { d: "M60 88 C66 80 70 72 66 64", class: "s-ink o" }),
          el("circle", { cx: 74, cy: 46, r: 5, class: "f-ochre s-ink" }),
        ],
      },
      {
        id: "trafalgar-ship",
        after: "g9-l18",
        title: "ხომალდი ტრაფალგართან",
        fact: "1805 წელს ტრაფალგართან ინგლისის ფლოტმა ადმირალ ნელსონის მეთაურობით საფრანგეთის ფლოტი გაანადგურა.",
        shapes: [
          el("path", { d: "M8 92 C24 86 40 98 60 92 C80 86 96 98 112 92", class: "s-thin o" }),
          el("path", { d: "M18 74 H102 L94 88 H28 Z", class: "f-terra s-ink" }),
          el("path", { d: "M24 80 H98", class: "s-ink o" }),
          el("path", { d: "M36 82 h4 M50 82 h4 M64 82 h4 M78 82 h4", class: "s-ink w6 o" }),
          el("path", { d: "M40 74 V18 M62 74 V10 M84 74 V22", class: "s-ink o" }),
          el("path", { d: "M30 26 H50 L52 44 H28 Z M28 48 H52 L54 68 H26 Z", class: "f-paper s-ink" }),
          el("path", { d: "M52 18 H72 L74 38 H50 Z M50 42 H74 L76 66 H48 Z", class: "f-paper s-ink" }),
          el("path", { d: "M76 30 H92 L94 46 H74 Z M74 50 H94 L96 68 H72 Z", class: "f-paper s-ink" }),
          el("path", { d: "M62 10 L74 13 L62 16 Z", class: "f-ochre s-ink" }),
        ],
      },
      {
        id: "borodino-cannon",
        after: "g9-l20",
        title: "ზარბაზანი ბოროდინოსთან",
        fact: "1812 წელს ნაპოლეონის არმია რუსეთში 600 ათასამდე ჯარისკაცითა და 1372 ზარბაზნით შევიდა.",
        shapes: [
          el("path", { d: "M8 96 H112", class: "s-thin o" }),
          el("path", { d: "M30 74 L92 40 L98 50 L38 84 Z", class: "f-ink s-ink" }),
          el("circle", { cx: 95, cy: 45, r: 6, class: "f-ink s-ink" }),
          el("path", { d: "M20 88 L60 66 L66 76 L30 94 Z", class: "f-terra s-ink" }),
          el("circle", { cx: 46, cy: 82, r: 14, class: "f-ochre s-ink" }),
          el("circle", { cx: 46, cy: 82, r: 3, class: "f-ink" }),
          el("path", { d: "M46 68 V96 M32 82 H60 M36 72 L56 92 M56 72 L36 92", class: "s-ink o" }),
          el("circle", { cx: 104, cy: 90, r: 5, class: "f-ink s-ink" }),
          el("circle", { cx: 112, cy: 90, r: 5, class: "f-ink s-ink" }),
        ],
      },
      {
        id: "barricade-flag",
        after: "g9-l22",
        title: "ბარიკადა და სამფეროვანი დროშა",
        fact: "1830 წლის ივლისში პარიზელებმა ბარიკადები აღმართეს და რევოლუციის სამფეროვანი დროშები ააფრიალეს.",
        shapes: [
          el("path", { d: "M8 96 H112", class: "s-thin o" }),
          el("path", { d: "M14 96 L22 78 L40 72 L58 76 L78 70 L98 78 L108 96 Z", class: "f-sand s-ink" }),
          el("path", { d: "M26 96 L32 84 L50 82 L54 96 Z", class: "f-ochre s-ink" }),
          el("circle", { cx: 74, cy: 86, r: 9, class: "f-paper s-ink" }),
          el("path", { d: "M74 77 V95 M65 86 H83", class: "s-thin o" }),
          el("path", { d: "M88 96 L92 84 L104 86 L104 96 Z", class: "f-terra s-ink" }),
          el("path", { d: "M56 76 V12", class: "s-ink w5 o" }),
          el("path", { d: "M56 14 H74 V42 H56 Z", class: "f-ink s-ink" }),
          el("path", { d: "M74 14 H92 V42 H74 Z", class: "f-paper s-ink" }),
          el("path", { d: "M92 14 H110 V42 H92 Z", class: "f-terra s-ink" }),
        ],
      },
      {
        id: "secret-letter",
        after: "g9-l24",
        title: "შეთქმულთა საიდუმლო წერილი",
        fact: "ფილადელფოს კიკნაძემ შეთქმულთა მიმოწერისთვის საიდუმლო ანბანი შექმნა - ძველი ქართული და ნაწილობრივ ლათინური ასოებით.",
        shapes: [
          el("path", { d: "M18 22 L92 16 L100 84 L26 90 Z", class: "f-paper s-ink" }),
          el("path", { d: "M30 34 L84 30 M31 44 L72 41 M32 54 L86 50 M33 64 L66 62", class: "s-ink w4 o" }),
          el("path", { d: "M74 41 l3 -4 l3 4 M88 49 l2 3 l3 -3 M68 61 l4 0 l-2 3", class: "s-thin o" }),
          el("circle", { cx: 80, cy: 74, r: 9, class: "f-terra s-ink" }),
          el("path", { d: "M76 74 h8 M80 70 v8", class: "s-sand o" }),
          el("path", { d: "M104 10 L60 76", class: "s-ink w5 o" }),
          el("path", { d: "M104 10 C96 14 92 22 90 30 C98 26 104 18 104 10 Z", class: "f-ochre s-ink" }),
        ],
      },
      {
        id: "sulfur-bath",
        after: "g9-l26",
        title: "თბილისის გოგირდის აბანო",
        fact: "პუშკინი წერდა, რომ თბილისის გოგირდის აბანოზე მეტი ნეტარება სიცოცხლეში არც რუსეთში, არც თურქეთში არ შეხვედრია.",
        shapes: [
          ground(90),
          el("path", { d: "M14 90 V72 C14 58 30 52 38 52 C46 52 62 58 62 72 V90", class: "f-sand s-ink" }),
          el("path", { d: "M58 90 V76 C58 64 72 58 80 58 C88 58 104 64 104 76 V90", class: "f-sand s-ink" }),
          el("circle", { cx: 38, cy: 50, r: 3, class: "f-paper s-ink" }),
          el("circle", { cx: 80, cy: 56, r: 3, class: "f-paper s-ink" }),
          el("path", { d: "M30 66 h16 M72 72 h16", class: "s-thin o" }),
          el("path", { d: "M36 44 C32 38 40 34 36 26 M42 44 C38 38 46 34 42 28", class: "s-thin o a-flame" }),
          el("path", { d: "M78 50 C74 44 82 40 78 32 M84 50 C80 44 88 40 84 34", class: "s-thin o a-flame" }),
          el("rect", { x: 33, y: 80, width: 10, height: 10, class: "f-ink" }),
        ],
      },
      {
        id: "steam-locomotive",
        after: "g9-l28",
        title: "ორთქლმავალი",
        fact: "ორთქლის ძრავით ამოძრავებულ ორთქლმავალს ვაგონები მიაბეს, მას კი სპეციალური გზა დასჭირდა - ასე გაჩნდა რკინიგზა.",
        shapes: [
          ground(90),
          el("path", { d: "M6 89 H114", class: "s-ink w4 o" }),
          el("rect", { x: 18, y: 52, width: 60, height: 22, rx: 8, class: "f-terra s-ink" }),
          el("rect", { x: 76, y: 38, width: 26, height: 36, class: "f-sand s-ink" }),
          el("rect", { x: 81, y: 44, width: 14, height: 10, class: "f-paper s-ink" }),
          el("path", { d: "M72 36 H106", class: "s-ink w5 o" }),
          el("rect", { x: 26, y: 36, width: 10, height: 16, class: "f-ink" }),
          el("path", { d: "M10 74 L18 64 V74 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M30 32 C24 26 34 22 28 14 M36 30 C32 24 42 20 38 12", class: "s-thin o a-flame" }),
          el("circle", { cx: 32, cy: 79, r: 9, class: "f-ink s-ink" }),
          el("circle", { cx: 56, cy: 79, r: 9, class: "f-ink s-ink" }),
          el("circle", { cx: 88, cy: 79, r: 9, class: "f-ink s-ink" }),
          el("circle", { cx: 32, cy: 79, r: 3, class: "f-sand" }),
          el("circle", { cx: 56, cy: 79, r: 3, class: "f-sand" }),
          el("circle", { cx: 88, cy: 79, r: 3, class: "f-sand" }),
          el("path", { d: "M32 79 H88", class: "s-sand w4 o" }),
        ],
      },
      {
        id: "factory-town",
        after: "g9-l30",
        title: "ინდუსტრიული ქალაქი",
        fact: "1851 წლის აღწერით, დიდ ბრიტანეთში ქალაქის მოსახლეობა პირველად გაუტოლდა სოფლის მოსახლეობას.",
        shapes: [
          ground(90),
          el("path", { d: "M10 90 V58 L28 46 V58 L46 46 V58 L64 46 V90 Z", class: "f-terra s-ink" }),
          el("rect", { x: 74, y: 22, width: 9, height: 68, class: "f-sand s-ink" }),
          el("rect", { x: 92, y: 34, width: 9, height: 56, class: "f-sand s-ink" }),
          el("path", { d: "M70 62 H108 V90 H70 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M16 66 h8 M32 66 h8 M48 66 h8 M16 76 h8 M32 76 h8 M48 76 h8", class: "s-ink w4 o" }),
          el("path", { d: "M78 72 h6 M92 72 h6 M78 80 h6 M92 80 h6", class: "s-ink w4 o" }),
          el("path", { d: "M78 18 C72 12 82 8 76 2 M96 30 C90 24 100 20 94 14", class: "s-thin o a-flame" }),
        ],
      },
      {
        id: "cotton-boll",
        after: "g9-l32",
        title: "ბამბის ბუჩქი",
        fact: "ბამბის საწმენდმა მანქანამ (1793) ბამბის დამუშავება გააიაფა - სამხრეთის პლანტაციები გაფართოვდა და მონების რიცხვი სწრაფად გაიზარდა.",
        shapes: [
          ground(90),
          el("path", { d: "M60 90 V40 M60 70 L40 52 M60 62 L82 46 M40 52 L34 36 M82 46 L90 30", class: "s-ink w4 o" }),
          el("path", { d: "M60 76 C48 74 42 80 38 86 C50 88 56 84 60 76 Z", class: "f-emerald s-ink" }),
          el("path", { d: "M60 58 C72 54 80 58 84 64 C72 68 64 64 60 58 Z", class: "f-emerald s-ink" }),
          el("path", { d: "M52 38 L60 44 L68 38 M26 34 L34 40 L42 34 M82 28 L90 34 L98 28", class: "f-ochre s-ink" }),
          el("circle", { cx: 55, cy: 30, r: 8, class: "f-paper s-ink" }),
          el("circle", { cx: 65, cy: 30, r: 8, class: "f-paper s-ink" }),
          el("circle", { cx: 60, cy: 22, r: 8, class: "f-paper s-ink" }),
          el("circle", { cx: 30, cy: 26, r: 7, class: "f-paper s-ink" }),
          el("circle", { cx: 38, cy: 26, r: 7, class: "f-paper s-ink" }),
          el("circle", { cx: 86, cy: 20, r: 7, class: "f-paper s-ink" }),
          el("circle", { cx: 94, cy: 20, r: 7, class: "f-paper s-ink" }),
        ],
      },
      {
        id: "caucasus-tower",
        after: "g9-l34",
        title: "მთის კოშკი",
        fact: "ჩრდილოეთ კავკასიის მთიანეთი ციხე-სიმაგრეებითა და კოშკებით იყო მოფენილი - ისინი მოსახლეობას მტრისგან იცავდა.",
        shapes: [
          ground(90),
          el("path", { d: "M2 90 L30 46 L48 66 L70 30 L96 62 L118 44 V90 Z", class: "f-sand s-ink" }),
          el("path", { d: "M62 42 L70 30 L78 42", class: "f-paper s-thin" }),
          el("path", { d: "M50 90 L54 34 H74 L78 90 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M52 34 L64 14 L76 34 Z", class: "f-terra s-ink" }),
          el("path", { d: "M55 28 H73 M58 22 H70", class: "s-ink o" }),
          el("rect", { x: 61, y: 42, width: 6, height: 9, class: "f-ink" }),
          el("rect", { x: 61, y: 60, width: 6, height: 9, class: "f-ink" }),
          el("path", { d: "M60 90 V80 Q64 74 68 80 V90", class: "f-ink" }),
          el("path", { d: "M8 90 V70 H24 V90", class: "f-sand s-ink" }),
          el("path", { d: "M90 90 V72 H108 V90", class: "f-sand s-ink" }),
        ],
      },
      {
        id: "steam-train",
        after: "g9-l38",
        title: "ორთქლმავალი",
        fact: "1872 წლის 10 ოქტომბერს ფოთსა და თბილისს შორის პირველი სამგზავრო მატარებელი გავიდა - ეს დღე საქართველოს რკინიგზის დაბადების დღედ ითვლება.",
        shapes: [
          ground(90),
          el("path", { d: "M4 88 H116", class: "s-ink w4" }),
          el("path", { d: "M18 56 H70 V80 H18 Z", class: "f-emerald s-ink" }),
          el("path", { d: "M70 40 H98 V80 H70 Z", class: "f-terra s-ink" }),
          el("path", { d: "M74 46 H94 V58 H74 Z", class: "f-paper s-ink" }),
          el("path", { d: "M66 36 H102 V40 H66 Z", class: "f-ink" }),
          el("path", { d: "M26 56 V40 H36 V56", class: "f-ink" }),
          el("path", { d: "M22 40 H40 L38 34 H24 Z", class: "f-ink" }),
          el("path", { d: "M30 30 Q24 20 34 14 Q44 8 40 2", class: "s-thin o" }),
          el("path", { d: "M8 80 L18 70 V80 Z", class: "f-ochre s-ink" }),
          el("circle", { cx: 30, cy: 82, r: 6, class: "f-ink" }),
          el("circle", { cx: 52, cy: 82, r: 6, class: "f-ink" }),
          el("circle", { cx: 84, cy: 80, r: 8, class: "f-ink" }),
          el("path", { d: "M30 82 H84", class: "s-ink w4" }),
        ],
      },
      {
        id: "deda-ena",
        after: "g9-l36",
        title: "„დედა ენა“",
        fact: "იაკობ გოგებაშვილის სახელმძღვანელო „დედა ენა“ 1876 წელს გამოიცა - მისით ქართველი ბავშვები წერა-კითხვას სწავლობდნენ.",
        shapes: [
          ground(92),
          el("path", { d: "M14 46 L18 42 V82 Q38 76 60 84 Q82 76 102 82 V42 L106 46 V88 Q82 82 60 90 Q38 82 14 88 Z", class: "f-emerald s-ink" }),
          el("path", { d: "M18 42 Q38 36 60 44 V84 Q38 76 18 82 Z", class: "f-paper s-ink" }),
          el("path", { d: "M60 44 Q82 36 102 42 V82 Q82 76 60 84 Z", class: "f-paper s-ink" }),
          el("path", { d: "M30 64 Q30 52 38 52 Q46 52 46 60 Q46 68 38 68 Q34 68 34 64", class: "s-ink o w4" }),
          el("path", { d: "M66 61 Q82 56 96 60 M66 69 Q82 64 96 68 M66 77 Q82 72 96 76", class: "s-thin o" }),
          el("path", { d: "M70 50 Q82 46 92 49", class: "s-ink o" }),
        ],
      },
      {
        id: "kvali-newspaper",
        after: "g9-l40",
        title: "გაზეთი „კვალი“",
        fact: "1893 წელს გიორგი წერეთელმა დააარსა გაზეთი „კვალი“, რომელიც შემდეგ „მესამე დასის“ - ქართველი სოციალ-დემოკრატების - ორგანო გახდა.",
        shapes: [
          ground(92),
          el("path", { d: "M22 30 H98 V88 H22 Z", class: "f-paper s-ink" }),
          el("path", { d: "M30 37 H90 V49 H30 Z", class: "f-terra s-ink" }),
          el("path", { d: "M30 55 H90", class: "s-ink w4" }),
          el("path", { d: "M30 62 H56 M30 68 H56 M30 74 H56 M30 80 H56", class: "s-thin o" }),
          el("path", { d: "M64 62 H90 V80 H64 Z", class: "f-sand s-ink" }),
          el("path", { d: "M68 76 L74 68 L79 73 L83 66 L87 76 Z", class: "f-ochre" }),
          el("path", { d: "M98 30 L104 36 V94 H28 L22 88", class: "s-ink o" }),
        ],
      },
      {
        id: "india-cotton",
        after: "g9-l41",
        title: "ინდოეთის ბამბა",
        fact: "1856 წელს ინდოეთის გენერალ-გუბერნატორი წერდა, რომ ბრიტანეთმა ბამბის საუკეთესო მინდვრები მიიღო და ინგლისის საფეიქრო მრეწველობას ნედლეულის ნაკლებობა აღარ ემუქრებოდა.",
        shapes: [
          ground(92),
          el("path", { d: "M60 92 V44 M60 70 L40 54 M60 62 L82 46", class: "s-ink w4" }),
          el("path", { d: "M48 30 Q40 22 46 16 Q52 12 56 18 Q60 10 66 14 Q74 18 70 26 Q78 30 72 38 Q66 44 60 40 Q52 44 48 38 Q42 34 48 30 Z", class: "f-paper s-ink" }),
          el("path", { d: "M50 40 L56 46 L60 42 L64 46 L70 40", class: "f-emerald s-ink" }),
          el("path", { d: "M30 46 Q24 40 30 36 Q34 32 38 36 Q44 34 46 40 Q48 48 40 50 Q32 52 30 46 Z", class: "f-paper s-ink" }),
          el("path", { d: "M32 50 L38 56 L44 50", class: "f-emerald s-ink" }),
          el("path", { d: "M78 34 Q76 26 84 26 Q90 24 92 30 Q98 32 96 38 Q94 44 86 44 Q80 44 78 34 Z", class: "f-paper s-ink" }),
          el("path", { d: "M80 44 L86 50 L92 44", class: "f-emerald s-ink" }),
          el("path", { d: "M46 70 Q52 66 58 70 M62 64 Q70 58 76 62", class: "s-thin o" }),
        ],
      },
      {
        id: "prussian-helmet",
        after: "g9-l42",
        title: "პრუსიული ჩაფხუტი",
        fact: "ბისმარკის სამხედრო რეფორმის შემდეგ პრუსიის არმია ევროპის ერთ-ერთ ყველაზე ძლიერ და დისციპლინირებულ არმიად იქცა.",
        shapes: [
          ground(92),
          el("path", { d: "M34 74 Q34 40 60 38 Q86 40 86 74 Z", class: "f-ink s-ink" }),
          el("path", { d: "M56 38 L58 16 L62 16 L64 38 Z", class: "f-ochre s-ink" }),
          el("circle", { cx: 60, cy: 15, r: 3, class: "f-ochre s-ink" }),
          el("path", { d: "M26 76 Q60 86 94 76 L90 72 Q60 80 30 72 Z", class: "f-ink s-ink" }),
          el("path", { d: "M60 48 L70 56 L66 66 L60 70 L54 66 L50 56 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M60 52 V64 M55 58 H65", class: "s-ink o" }),
          el("path", { d: "M40 84 Q60 90 80 84", class: "s-thin o" }),
        ],
      },
    ],

    /* ===== მე-9 კლასი - მსოფლიო ომებისა და ცივი ომის პერიოდი ===== */
    "g9-c2": [
      {
        id: "dreadnought",
        after: "g9-l44",
        title: "საბრძოლო ხომალდი „დრედნოუტი“",
        fact: "1906 წელს ბრიტანეთმა ახალი ტიპის საბრძოლო ხომალდი „დრედნოუტი“ ააგო - ამის შემდეგ გერმანიასთან საზღვაო შეჯიბრი გამძაფრდა.",
        shapes: [
          el("path", { d: "M64 38 Q70 28 80 28 Q90 28 96 20", class: "s-thin o" }),
          el("path", { d: "M51 46 V26 M46 32 H56", class: "s-ink o" }),
          el("path", { d: "M62 54 V40 H68 V54 Z M72 54 V42 H78 V54 Z", class: "f-terra s-ink" }),
          el("path", { d: "M42 66 V54 H82 V66 Z", class: "f-sand s-ink" }),
          el("path", { d: "M46 54 V46 H58 V54 Z", class: "f-sand s-ink" }),
          el("path", { d: "M26 62 H10 M88 62 H106", class: "s-ink w4 o" }),
          el("path", { d: "M24 66 V58 H36 V66 Z M84 66 V58 H96 V66 Z", class: "f-sand s-ink" }),
          el("path", { d: "M8 66 H112 L100 80 H20 Z", class: "f-ink s-ink" }),
          el("path", { d: "M4 86 Q14 82 24 86 T44 86 T64 86 T84 86 T104 86 T124 86", class: "s-thin o" }),
          el("path", { d: "M14 93 Q24 89 34 93 T54 93 T74 93 T94 93 T114 93", class: "s-thin o" }),
        ],
      },
      {
        id: "first-tank",
        after: "g9-l46",
        title: "პირველი ტანკი",
        fact: "ტანკები პირველად 1916 წლის სექტემბერში, სომის ბრძოლაში, გამოიყენეს - ისინი სანგრებისა და მავთულხლართების გასარღვევად შექმნეს.",
        shapes: [
          ground(86),
          el("path", { d: "M10 72 L28 36 H90 L110 72 L98 84 H22 Z", class: "f-emerald s-ink" }),
          el("path", { d: "M22 70 L34 46 H86 L98 70 L90 78 H30 Z", class: "f-sand s-thin" }),
          el("path", { d: "M50 52 H70 V64 H50 Z", class: "f-emerald s-ink" }),
          el("path", { d: "M70 58 H84", class: "s-ink w4 o" }),
        ].concat([36, 48, 60, 72, 84].map((x) =>
          el("circle", { cx: x, cy: 74, r: 4, class: "f-ink" }))).concat([
          el("path", { d: "M6 92 L14 88 L22 92 L30 88 M90 92 L98 88 L106 92 L114 88", class: "s-thin o" }),
        ]),
      },
      {
        id: "war-camera",
        after: "g9-l48",
        title: "ომის ფოტოგრაფის კამერა",
        fact: "ნინო ჯორჯაძე - პირველი ქართველი ქალი ფოტოგრაფი - კავკასიის ფრონტზე მოწყალების დად მსახურობდა და ფრონტის ყოველდღიურობას იღებდა.",
        shapes: [
          ground(92),
          el("path", { d: "M60 62 L38 92 M60 62 L82 92 M60 62 V92", class: "s-ink w4 o" }),
          el("path", { d: "M36 30 H84 V62 H36 Z", class: "f-terra s-ink" }),
          el("path", { d: "M84 34 H96 V58 H84", class: "f-sand s-ink" }),
          el("path", { d: "M96 38 H104 V54 H96 Z", class: "f-ink s-ink" }),
          el("path", { d: "M44 22 H60 V30 H44 Z", class: "f-sand s-ink" }),
          el("path", { d: "M40 36 H62 M40 42 H62", class: "s-thin o" }),
          el("circle", { cx: 72, cy: 46, r: 6, class: "f-sand s-ink" }),
        ],
      },
      {
        id: "winter-palace",
        after: "g9-l50",
        title: "ზამთრის სასახლე",
        fact: "1917 წლის 25 ოქტომბერს ბოლშევიკებმა ზამთრის სასახლე აიღეს, სადაც დროებითი მთავრობა იმყოფებოდა.",
        shapes: [
          ground(88),
          el("path", { d: "M10 88 V44 H110 V88 Z", class: "f-emerald s-ink" }),
          el("path", { d: "M6 44 H114 V38 H6 Z", class: "f-sand s-ink" }),
          el("path", { d: "M44 38 L60 26 L76 38 Z", class: "f-sand s-ink" }),
        ].concat([18, 30, 42, 54, 66, 78, 90, 102].map((x) =>
          el("path", { d: "M" + x + " 50 V84", class: "s-thin o" }))).concat([
          el("path", { d: "M54 88 V68 Q60 62 66 68 V88 Z", class: "f-ink" }),
          el("path", { d: "M60 26 V12 M60 12 H72 V18 H60", class: "s-ink o" }),
          el("path", { d: "M60 12 H72 V18 H60 Z", class: "f-terra" }),
        ]),
      },
      {
        id: "independence-act",
        after: "g9-l52",
        title: "დამოუკიდებლობის აქტი",
        fact: "1918 წლის 26 მაისს თბილისში ეროვნულმა საბჭომ საქართველოს დამოუკიდებლობის აქტი მიიღო.",
        shapes: [
          el("path", { d: "M30 14 H90 V92 H30 Z", class: "f-paper s-ink" }),
          el("path", { d: "M26 10 H94 V18 H26 Z M26 88 H94 V96 H26 Z", class: "f-sand s-ink" }),
          el("path", { d: "M44 28 H76", class: "s-ink o w4" }),
          el("path", { d: "M40 40 H80 M40 48 H80 M40 56 H80 M40 64 H70", class: "s-thin o" }),
          el("circle", { cx: 74, cy: 76, r: 7, class: "f-terra s-ink" }),
          el("path", { d: "M40 78 Q48 72 56 78", class: "s-ink o" }),
        ],
      },
      {
        id: "conkers-1917",
        after: "g9-l54",
        title: "ცხენის წაბლი",
        fact: "1917 წლის შემოდგომაზე ბრიტანელი მოსწავლეები ცხენის წაბლს აგროვებდნენ - მისგან დენთის დასამზადებლად საჭირო აცეტონს იღებდნენ.",
        shapes: [
          el("path", { d: "M14 62 Q14 30 46 26 Q62 40 56 70 Q38 86 14 62 Z", class: "f-emerald s-ink" }),
          el("path", { d: "M20 40 L12 34 M30 30 L26 20 M44 26 L46 16 M56 40 L66 36 M58 58 L68 62 M44 76 L46 86 M24 72 L16 80 M14 52 L4 52", class: "s-ink o" }),
          el("circle", { cx: 74, cy: 62, r: 24, class: "f-terra s-ink" }),
          el("path", { d: "M58 72 Q74 86 90 72 Q74 78 58 72 Z", class: "f-sand s-thin" }),
          el("path", { d: "M66 46 Q72 42 80 44", class: "s-sand o w4" }),
          el("circle", { cx: 98, cy: 40, r: 10, class: "f-terra s-ink" }),
        ],
      },
      {
        id: "flag-1918",
        after: "g9-l56",
        title: "რესპუბლიკის დროშა",
        fact: "საქართველოს დემოკრატიული რესპუბლიკის დროშის ძირითადი ფერი ქართლის სამეფოს დროშიდან აიღეს, შავი და თეთრი კი ისტორიკოსების რჩევით დაემატა.",
        shapes: [
          el("path", { d: "M18 12 L18 104", class: "s-ink w5 o" }),
          el("rect", { x: 18, y: 16, width: 86, height: 56, class: "f-terra s-ink" }),
          el("rect", { x: 18, y: 16, width: 34, height: 12, class: "f-ink s-thin" }),
          el("rect", { x: 18, y: 28, width: 34, height: 12, class: "f-paper s-thin" }),
          el("circle", { cx: 18, cy: 10, r: 4, class: "f-ochre s-ink" }),
        ],
      },
      {
        id: "textbook-1920",
        after: "g9-l58",
        title: "ქართული სახელმძღვანელო",
        fact: "ქაღალდის დიდი სიძვირის მიუხედავად, 1920 წლისთვის თბილისის წიგნის მაღაზიები ქართული სახელმძღვანელოებით იყო სავსე.",
        shapes: [
          el("path", { d: "M60 30 Q40 22 14 26 L14 88 Q40 84 60 92 Z", class: "f-paper s-ink" }),
          el("path", { d: "M60 30 Q80 22 106 26 L106 88 Q80 84 60 92 Z", class: "f-paper s-ink" }),
          el("path", { d: "M60 30 L60 92", class: "s-ink o" }),
          el("path", { d: "M22 40 Q38 37 52 41 M22 52 Q38 49 52 53 M22 64 Q38 61 52 65", class: "s-thin o" }),
          el("path", { d: "M68 41 Q82 37 98 40 M68 53 Q82 49 98 52 M68 65 Q82 61 98 64", class: "s-thin o" }),
          el("path", { d: "M14 88 Q40 84 60 92 Q80 84 106 88 L106 94 Q80 90 60 98 Q40 90 14 94 Z", class: "f-terra s-ink" }),
        ],
      },
      {
        id: "junker-cap-1921",
        after: "g9-l60",
        title: "იუნკრის ქუდი",
        fact: "1921 წლის 23 თებერვალს თბილისში დიდი პატივით დაკრძალეს დედაქალაქის დაცვისას დაღუპული იუნკრები - სამხედრო სასწავლებლის კურსანტები.",
        shapes: [
          el("path", { d: "M18 52 Q60 30 102 52 Q96 62 60 64 Q24 62 18 52 Z", class: "f-emerald s-ink" }),
          el("path", { d: "M26 60 Q60 68 94 60 L94 72 Q60 80 26 72 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M34 74 Q60 82 86 74 Q80 88 60 90 Q40 88 34 74 Z", class: "f-sand s-ink" }),
          el("circle", { cx: 60, cy: 66, r: 6, class: "f-terra s-ink" }),
          el("path", { d: "M30 54 Q60 42 90 54", class: "s-thin o" }),
        ],
      },
      {
        id: "khevsur-shield",
        after: "g9-l62",
        title: "ხევსურული ფარი და ხმალი",
        fact: "ხევსურმა დიმიტრი ჭინჭარაულმა ქაქუცა ჩოლოყაშვილის რაზმის წევრები ხევსურული წესით დააფიცა - ასე გაჩნდა სახელი „შეფიცულები“.",
        shapes: [
          el("path", { d: "M38 85 L91 22 L98 16 L95 25 L43 89 Z", class: "f-sand s-ink" }),
          el("path", { d: "M30 80 L34 77 L51 91 L47 94 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M38 90 L27 101 L31 104 L42 93 Z", class: "f-emerald s-ink" }),
          el("circle", { cx: 27, cy: 104, r: 3.5, class: "f-ochre s-ink" }),
          el("circle", { cx: 54, cy: 62, r: 28, class: "f-terra s-ink" }),
          el("circle", { cx: 54, cy: 62, r: 20, class: "s-thin o" }),
          el("circle", { cx: 54, cy: 62, r: 8, class: "f-ochre s-ink" }),
          el("circle", { cx: 54, cy: 38, r: 2.5, class: "f-sand s-ink" }),
          el("circle", { cx: 54, cy: 86, r: 2.5, class: "f-sand s-ink" }),
          el("circle", { cx: 30, cy: 62, r: 2.5, class: "f-sand s-ink" }),
          el("circle", { cx: 78, cy: 62, r: 2.5, class: "f-sand s-ink" }),
        ],
      },
      {
        id: "wheat-sheaf",
        after: "g9-l64",
        title: "ხორბლის ძნა",
        fact: "კოლექტივიზაციის დროს გლეხური მეურნეობები კოლმეურნეობებში გააერთიანეს - მიწა, საქონელი და მოსავალი საერთო გახდა.",
        shapes: [
          el("path", { d: "M60 96 L44 40 M60 96 L52 36 M60 96 L60 34 M60 96 L68 36 M60 96 L76 40", class: "s-ink" }),
          el("path", { d: "M44 40 Q38 28 42 18 Q50 26 44 40 Z M52 36 Q48 22 54 12 Q58 24 52 36 Z M60 34 Q56 20 60 8 Q64 20 60 34 Z M68 36 Q66 22 72 12 Q74 26 68 36 Z M76 40 Q78 26 86 18 Q84 30 76 40 Z", class: "f-ochre s-ink" }),
          el("rect", { x: 50, y: 70, width: 20, height: 8, rx: 2, class: "f-terra s-ink" }),
          el("path", { d: "M84 100 L92 76 Q96 60 84 52 Q98 54 100 70 Q100 82 94 88", class: "s-ink o" }),
          el("path", { d: "M80 104 L86 92", class: "s-ink" }),
        ],
      },
      {
        id: "hammer-sickle",
        after: "g9-l66",
        title: "ურო და ნამგალი",
        fact: "ურო და ნამგალი მუშებისა და გლეხების კავშირს განასახიერებდა - მათ ვერა მუხინას ქანდაკების „მუშა და კოლმეურნე ქალის“ ფიგურებსაც უჭირავთ.",
        shapes: [
          el("path", { d: "M42 26 Q90 20 92 64 Q90 92 60 96 Q82 82 82 62 Q80 34 42 26 Z", class: "f-sand s-ink" }),
          el("path", { d: "M56 90 L64 97 L48 112 L40 105 Z", class: "f-terra s-ink" }),
          el("path", { d: "M40 46 L46 40 L92 98 L86 104 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M24 42 L42 24 L54 36 L36 54 Z", class: "f-sand s-ink" }),
        ],
      },
      {
        id: "case-file-1937",
        after: "g9-l68",
        title: "საქმის საქაღალდე",
        fact: "1937–1938 წლებში საქმეებს ხშირად „სამეულები“ იხილავდნენ - განაჩენი ბრალდებულის დასწრების გარეშე, რამდენიმე წუთში გამოჰქონდათ.",
        shapes: [
          el("path", { d: "M22 30 L48 30 L54 24 L98 24 L98 92 L22 92 Z", class: "f-ochre s-ink" }),
          el("rect", { x: 26, y: 36, width: 68, height: 52, rx: 2, class: "f-sand s-ink" }),
          el("rect", { x: 38, y: 44, width: 44, height: 12, rx: 1, class: "f-paper s-ink" }),
          el("path", { d: "M44 50 H76 M36 66 H84 M36 74 H84 M36 82 H70", class: "s-thin o" }),
          el("path", { d: "M60 88 Q64 100 58 106 M60 88 Q54 98 62 104", class: "s-terra o" }),
          el("circle", { cx: 60, cy: 88, r: 3, class: "f-terra s-ink" }),
        ],
      },
      {
        id: "fasces",
        after: "g9-l70",
        title: "წკნელების კონა",
        fact: "სიტყვა „ფაშიზმი“ ლათინური fasces-დან მოდის - წკნელების კონა ძველ რომში ხელისუფლების სიმბოლო იყო.",
        shapes: [
          el("path", { d: "M44 20 L52 20 L52 100 L44 100 Z M54 18 L62 18 L62 102 L54 102 Z M64 20 L72 20 L72 100 L64 100 Z", class: "f-sand s-ink" }),
          el("path", { d: "M40 34 H76 M40 62 H76 M40 90 H76", class: "s-terra w5" }),
          el("path", { d: "M58 18 V8", class: "s-ink" }),
          el("path", { d: "M58 8 Q76 2 82 18 Q70 14 58 16 Z", class: "f-ochre s-ink" }),
        ],
      },
      {
        id: "munich-declaration",
        after: "g9-l72",
        title: "მიუნხენის დეკლარაცია",
        fact: "მიუნხენიდან დაბრუნებულმა ჩემბერლენმა ხალხს ჰიტლერთან ერთად ხელმოწერილი დეკლარაცია აჩვენა და განაცხადა, რომ მშვიდობა შეინარჩუნა.",
        shapes: [
          el("path", { d: "M34 14 H82 L86 18 V106 H34 Z", class: "f-paper s-ink" }),
          el("path", { d: "M44 30 H76 M44 40 H76 M44 50 H76 M44 60 H70 M44 70 H76", class: "s-thin o" }),
          el("path", { d: "M44 86 q4 -8 8 0 t8 0 M62 92 q5 -9 10 0 t6 -2", class: "s-ink o" }),
          el("path", { d: "M74 98 m-7 0 a7 7 0 1 0 14 0 a7 7 0 1 0 -14 0", class: "f-terra s-ink" }),
        ],
      },
      {
        id: "winter-front",
        after: "g9-l74",
        title: "ზამთრის ფრონტი",
        fact: "მოსკოვთან გერმანული არმია მკაცრი ზამთრისთვის მოუმზადებელი აღმოჩნდა: ჯარისკაცებს თბილი ტანსაცმელი აკლდათ.",
        shapes: [
          el("path", { d: "M14 96 Q40 86 60 92 T106 94 V108 H14 Z", class: "f-paper s-thin" }),
          el("path", { d: "M30 84 Q30 46 60 44 Q90 46 92 76 L98 80 Q98 88 90 88 H34 Q28 88 30 84 Z", class: "f-emerald s-ink" }),
          el("path", { d: "M38 70 Q60 62 86 68", class: "s-thin o" }),
          el("path", { d: "M24 22 V38 M17 26 L31 34 M17 34 L31 26 M92 14 V26 M86 17 L98 23 M86 23 L98 17 M58 18 V28 M53 21 L63 25 M53 25 L63 21", class: "s-thin o" }),
        ],
      },
      {
        id: "ice-axe",
        after: "g9-l76",
        title: "მთამსვლელის ყინულის ცული",
        fact: "1943 წლის თებერვალში საბჭოთა მთამსვლელებმა იალბუზიდან გერმანული დროშები ჩამოხსნეს.",
        shapes: [
          el("path", { d: "M8 106 L46 50 L60 66 L80 34 L112 106 Z", class: "f-paper s-thin" }),
          el("path", { d: "M72 46 L80 34 L88 48 L83 45 L78 50 Z", class: "s-thin o" }),
          el("path", { d: "M38 102 L74 30", class: "s-ink w6 o" }),
          el("path", { d: "M60 22 Q76 16 96 28 L92 33 Q78 26 68 30 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M66 28 L56 40 L53 36 Z", class: "f-ochre s-ink" }),
        ],
      },
      {
        id: "un-charter",
        after: "g9-l78",
        title: "გაეროს წესდება",
        fact: "1945 წლის 26 ივნისს სან-ფრანცისკოში 50-მა სახელმწიფომ გაეროს წესდებას მოაწერა ხელი.",
        shapes: [
          el("path", { d: "M30 20 H84 Q92 20 92 28 V96 Q92 104 84 104 H30 Z", class: "f-paper s-ink" }),
          el("path", { d: "M24 20 Q30 14 36 20 V104 Q30 110 24 104 Z", class: "f-sand s-ink" }),
          el("path", { d: "M44 36 H82 M44 46 H82 M44 56 H78 M44 66 H82 M44 76 H70", class: "s-thin o" }),
          el("circle", { cx: 74, cy: 90, r: 9, class: "f-terra s-ink" }),
          el("path", { d: "M68 98 L64 110 L70 106 L74 112 L76 99", class: "f-terra s-ink" }),
        ],
      },
      {
        id: "hungary-flag",
        after: "g9-l80",
        title: "დროშა ამოჭრილი გერბით",
        fact: "1956 წელს უნგრელმა მეამბოხეებმა დროშებიდან კომუნისტური გერბი ამოჭრეს.",
        shapes: [
          el("path", { d: "M28 14 H33 V114 H28 Z", class: "f-sand s-ink" }),
          el("path", { d: "M33 22 H98 V44 H33 Z", class: "f-terra s-ink" }),
          el("path", { d: "M33 44 H98 V66 H33 Z", class: "f-paper s-ink" }),
          el("path", { d: "M33 66 H98 V88 H33 Z", class: "f-emerald s-ink" }),
          el("circle", { cx: 66, cy: 55, r: 12, class: "f-sand s-ink" }),
          el("path", { d: "M58 49 L62 53 M70 61 L74 57", class: "s-thin o" }),
        ],
      },
      {
        id: "charkha",
        after: "g9-l99",
        title: "ჩარხა",
        fact: "განდი ინდოელებს მოუწოდებდა, ბრიტანული საქონლისთვის ბოიკოტი გამოეცხადებინათ და ძაფი თავად დაერთოთ ხელის სართავ დაზგაზე - ჩარხაზე.",
        shapes: [
          el("path", { d: "M14 88 H108", class: "s-ink w5 o" }),
          el("path", { d: "M30 74 L24 88 M50 74 L56 88 M100 46 V88", class: "s-ink w4 o" }),
          el("path", { d: "M40 18 V82 M8 50 H72 M17 27 L63 73 M63 27 L17 73", class: "s-ochre w4 o" }),
          el("path", { d: "M8 50 A32 32 0 1 0 72 50 A32 32 0 1 0 8 50 Z", class: "o s-ink w6" }),
          el("path", { d: "M34 50 A6 6 0 1 0 46 50 A6 6 0 1 0 34 50 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M40 18 Q70 22 92 44", class: "s-thin o" }),
          el("path", { d: "M80 46 H114", class: "s-ink w4 o" }),
          el("path", { d: "M86 40 L102 46 L86 52 Z", class: "f-sand s-ink" }),
        ],
      },
      {
        id: "typewriter",
        after: "g9-l82",
        title: "საბეჭდი მანქანა",
        fact: "დისიდენტები აკრძალულ ტექსტებს საბეჭდი მანქანით ამრავლებდნენ - ასე ვრცელდებოდა სამიზდატი.",
        shapes: [
          el("path", { d: "M44 18 H84 V52 H44 Z", class: "f-paper s-ink" }),
          el("path", { d: "M50 28 H78 M50 36 H78 M50 44 H70", class: "s-thin o" }),
          el("path", { d: "M26 50 H102 Q106 50 106 56 V62 H22 V56 Q22 50 26 50 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M20 62 H108 L116 100 Q117 106 110 106 H18 Q11 106 12 100 Z", class: "f-terra s-ink" }),
          el("circle", { cx: 32, cy: 76, r: 4, class: "f-sand s-ink" }),
          el("circle", { cx: 46, cy: 76, r: 4, class: "f-sand s-ink" }),
          el("circle", { cx: 60, cy: 76, r: 4, class: "f-sand s-ink" }),
          el("circle", { cx: 74, cy: 76, r: 4, class: "f-sand s-ink" }),
          el("circle", { cx: 88, cy: 76, r: 4, class: "f-sand s-ink" }),
          el("circle", { cx: 39, cy: 88, r: 4, class: "f-sand s-ink" }),
          el("circle", { cx: 53, cy: 88, r: 4, class: "f-sand s-ink" }),
          el("circle", { cx: 67, cy: 88, r: 4, class: "f-sand s-ink" }),
          el("circle", { cx: 81, cy: 88, r: 4, class: "f-sand s-ink" }),
          el("path", { d: "M40 98 H88", class: "s-ink w6" }),
        ],
      },
      {
        id: "ration-coupon",
        after: "g9-l84",
        title: "ტალონი",
        fact: "1980-იანი წლების ბოლოს ბევრ პროდუქტზე ტალონები დაწესდა - ისინი განსაზღვრავდა, რამდენი შაქარი თუ ხორცი ეკუთვნოდა ოჯახის ერთ წევრს.",
        shapes: [
          el("path", { d: "M20 30 H108 V98 H20 Z", class: "f-paper s-ink" }),
          el("path", { d: "M64 30 V98 M20 64 H108", class: "s-thin o" }),
          el("path", { d: "M28 40 H56 M28 48 H50 M72 40 H100 M72 48 H94 M28 74 H56 M28 82 H50 M72 74 H100 M72 82 H94", class: "s-thin" }),
          el("circle", { cx: 42, cy: 56, r: 3, class: "f-terra" }),
          el("circle", { cx: 86, cy: 56, r: 3, class: "f-terra" }),
          el("circle", { cx: 42, cy: 90, r: 3, class: "f-terra" }),
          el("circle", { cx: 86, cy: 90, r: 3, class: "f-terra" }),
          el("path", { d: "M12 22 H116 V106 H12 Z", class: "s-ink o" }),
        ],
      },
    ],

    /* ===== მე-9 კლასი - საქართველო და თანამედროვე მსოფლიო ===== */
    "g9-c3": [
      {
        id: "first-gymnasium",
        after: "g9-l86",
        title: "პირველი გიმნაზია",
        fact: "„თბილისის ომის“ დროს რუსთაველის გამზირზე დაიწვა და დაინგრა ისტორიული შენობები, მათ შორის - პირველი გიმნაზია.",
        shapes: [
          el("path", { d: "M16 46 L64 22 L112 46 Z", class: "f-sand s-ink" }),
          el("path", { d: "M16 46 H112 V54 H16 Z", class: "f-paper s-ink" }),
          el("path", { d: "M26 54 V96 M42 54 V96 M58 54 V96 M70 54 V96 M86 54 V96 M102 54 V96", class: "s-ink w5" }),
          el("path", { d: "M12 96 H116 V106 H12 Z", class: "f-paper s-ink" }),
          el("path", { d: "M92 40 L98 48 L94 56 L100 64", class: "s-terra o" }),
          el("path", { d: "M72 18 C68 12 76 8 72 2 M84 24 C80 16 90 12 86 4", class: "s-thin o" }),
        ],
      },
      {
        id: "ergneti-scales",
        after: "g9-l88",
        title: "ბაზრის სასწორი",
        fact: "ომის შემდეგაც ქართველები და ოსები ერგნეთის ბაზარზე ერთმანეთთან ვაჭრობდნენ.",
        shapes: [
          el("path", { d: "M60 16 V88 M42 92 H78", class: "s-ink w6" }),
          el("path", { d: "M20 28 H100", class: "s-ink w5" }),
          el("path", { d: "M20 28 L10 58 M20 28 L30 58 M100 28 L90 58 M100 28 L110 58", class: "s-thin" }),
          el("path", { d: "M6 58 H34 C32 70 8 70 6 58 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M86 58 H114 C112 70 88 70 86 58 Z", class: "f-ochre s-ink" }),
          el("circle", { cx: 60, cy: 14, r: 5, class: "f-terra s-ink" }),
          el("circle", { cx: 15, cy: 54, r: 4, class: "f-emerald s-ink" }),
          el("circle", { cx: 25, cy: 54, r: 4, class: "f-terra s-ink" }),
          el("path", { d: "M93 58 L100 48 L107 58 Z", class: "f-sand s-ink" }),
        ],
      },
      {
        id: "kerosene-stove",
        after: "g9-l90",
        title: "ნავთქურა",
        fact: "1990-იან წლებში, როცა შუქი და გაზი არ იყო, ბევრი ოჯახი საჭმელს ნავთქურაზე ამზადებდა.",
        shapes: [
          el("path", { d: "M32 58 H88 V86 H32 Z", class: "f-emerald s-ink" }),
          el("path", { d: "M42 66 H78 V78 H42 Z", class: "f-paper s-thin" }),
          el("path", { d: "M28 86 H92 M36 86 V96 M84 86 V96", class: "s-ink w5" }),
          el("path", { d: "M28 50 H92 V58 H28 Z", class: "f-ink" }),
          el("path", { d: "M50 50 C44 44 56 40 52 32 C62 38 60 44 56 50 Z", class: "f-terra s-ink" }),
          el("path", { d: "M66 50 C62 44 72 40 70 34 C78 40 74 46 72 50 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M40 16 H80 V28 H40 Z", class: "f-sand s-ink" }),
          el("path", { d: "M40 20 H34 M80 20 H86", class: "s-ink w4" }),
          el("path", { d: "M54 12 C50 8 58 6 54 2 M66 12 C62 8 70 6 66 2", class: "s-thin o" }),
        ],
      },
      {
        id: "revolution-rose",
        after: "g9-l92",
        title: "ვარდი",
        fact: "2003 წლის 22 ნოემბერს მომიტინგეები პარლამენტის სხდომათა დარბაზში ვარდებით შევიდნენ.",
        shapes: [
          el("path", { d: "M60 96 C58 80 62 64 60 46", class: "s-ink w4 o" }),
          el("path", { d: "M59 76 C48 70 40 72 34 66 C44 62 54 66 59 74 Z", class: "f-emerald s-ink" }),
          el("path", { d: "M61 62 C72 56 80 58 86 52 C76 48 66 52 61 60 Z", class: "f-emerald s-ink" }),
          el("path", { d: "M59 86 L54 84 M61 70 L66 68", class: "s-ink w4" }),
          el("path", { d: "M60 48 C44 48 38 36 42 22 C48 28 52 26 54 18 C58 24 62 24 66 18 C68 26 72 28 78 22 C82 36 76 48 60 48 Z", class: "f-terra s-ink" }),
          el("path", { d: "M50 30 C54 38 66 38 70 30 M54 24 C56 30 64 30 66 24", class: "s-thin o" }),
        ],
      },
      {
        id: "six-point-plan",
        after: "g9-l94",
        title: "ექვსპუნქტიანი გეგმა",
        fact: "2008 წლის 12 აგვისტოს ცეცხლის შეწყვეტის ექვსპუნქტიანი გეგმა საფრანგეთის პრეზიდენტის შუამავლობით შეთანხმდა.",
        shapes: [
          el("path", { d: "M34 8 H80 L90 18 V92 H34 Z", class: "f-paper s-ink" }),
          el("path", { d: "M80 8 V18 H90", class: "s-thin o" }),
          el("path", { d: "M42 24 h3 M42 34 h3 M42 44 h3 M42 54 h3 M42 64 h3 M42 74 h3", class: "s-ink w4" }),
          el("path", { d: "M50 24 H80 M50 34 H76 M50 44 H82 M50 54 H74 M50 64 H80 M50 74 H70", class: "s-thin o" }),
          el("path", { d: "M82 80 a9 9 0 1 0 0.1 0 Z", class: "f-terra s-ink" }),
          el("path", { d: "M77 80 h10 M82 75 v10", class: "s-sand" }),
        ],
      },
      {
        id: "memorial-pools",
        after: "g9-l96",
        title: "11 სექტემბრის მემორიალი",
        fact: "ნიუ-იორკში, ტყუპი კოშკების ადგილზე, ორი მემორიალური აუზია, რომელთა კიდეებზე დაღუპულთა სახელებია ამოკვეთილი.",
        shapes: [
          el("path", { d: "M6 18 H114 V86 H6 Z", class: "f-sand s-thin" }),
          el("path", { d: "M14 26 H54 V66 H14 Z", class: "o s-ochre w4" }),
          el("path", { d: "M17 29 H51 V63 H17 Z", class: "f-emerald s-ink" }),
          el("path", { d: "M28 40 H40 V52 H28 Z", class: "f-ink" }),
          el("path", { d: "M17 29 L28 40 M51 29 L40 40 M17 63 L28 52 M51 63 L40 52", class: "s-thin o" }),
          el("path", { d: "M66 38 H106 V78 H66 Z", class: "o s-ochre w4" }),
          el("path", { d: "M69 41 H103 V75 H69 Z", class: "f-emerald s-ink" }),
          el("path", { d: "M80 52 H92 V64 H80 Z", class: "f-ink" }),
          el("path", { d: "M69 41 L80 52 M103 41 L92 52 M69 75 L80 64 M103 75 L92 64", class: "s-thin o" }),
        ],
      },
      {
        id: "vote-board",
        after: "g9-l98",
        title: "კენჭისყრის დაფა",
        fact: "2022 წლის 2 მარტს გაეროს გენერალურმა ასამბლეამ 141 ხმით მოითხოვა, რომ რუსეთს ჯარი უკრაინიდან გაეყვანა.",
        shapes: [
          el("path", { d: "M40 82 L34 94 M80 82 L86 94", class: "s-ink w4 o" }),
          el("path", { d: "M10 14 H110 V82 H10 Z", class: "f-ink s-ink" }),
          el("path", { d: "M15 19 H105 V77 H15 Z", class: "f-paper s-thin" }),
          el("path", { d: "M22 28 H98 V38 H22 Z", class: "f-emerald s-ink" }),
          el("path", { d: "M22 46 H26 V56 H22 Z", class: "f-terra s-ink" }),
          el("path", { d: "M22 64 H41 V74 H22 Z", class: "f-sand s-ink" }),
        ],
      },
    ],

    /* ===== მე-10 კლასი - საქართველოს ისტორია: ძალაუფლება, საზოგადოება და მმართველობა ===== */
    "g10-c1": [
      {
        id: "armazi-bilingual",
        after: "g10-l1",
        title: "არმაზის ბილინგვა",
        fact: "II საუკუნის საფლავის ქვა არმაზისხევიდან, რომელზეც ერთი ტექსტი ბერძნულად და არამეულად წერია.",
        shapes: [
          ground(92),
          el("path", { d: "M34 92 V24 Q60 8 86 24 V92 Z", class: "f-sand s-ink" }),
          el("path", { d: "M42 28 H78 M42 34 H78 M42 40 H78 M42 46 H72", class: "s-ink o" }),
          el("path", { d: "M40 52 H80", class: "s-thin o" }),
          el("path", { d: "M78 58 H42 M78 64 H42 M78 70 H42 M78 76 H48", class: "s-terra o" }),
          el("path", { d: "M28 92 H92 V88 H28 Z", class: "f-ochre s-ink" }),
        ],
      },
      {
        id: "vespasian-stele",
        after: "g10-l3",
        title: "ვესპასიანეს სტელა",
        fact: "ახ. წ. 75 წლის ბერძნული წარწერა მოგვითხრობს, რომ რომაელებმა იბერთა მეფე მითრიდატეს ციხე-ქალაქის კედლები გაუმაგრეს.",
        shapes: [
          ground(92),
          el("path", { d: "M30 92 V30 L44 22 L52 28 L64 18 L76 26 L90 22 V92 Z", class: "f-sand s-ink" }),
          el("path", { d: "M38 38 H82 M38 45 H82 M38 52 H82 M38 59 H82 M38 66 H82 M38 73 H74", class: "s-ink o" }),
          el("path", { d: "M24 92 H96 V87 H24 Z", class: "f-ochre s-ink" }),
        ],
      },
      {
        id: "royal-charter",
        after: "g10-l5",
        title: "სამეფო სიგელი",
        fact: "მეფის სიგელს მწიგნობრები ორ ეგზემპლარად წერდნენ: ერთი სამეფო არქივში რჩებოდა, მეორე კი მიმღებს ეძლეოდა.",
        shapes: [
          ground(92),
          el("path", { d: "M30 20 H86 V70 H30 Z", class: "f-sand s-ink" }),
          el("path", { d: "M26 14 H90 Q96 17 90 20 H26 Q20 17 26 14 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M26 70 H90 Q96 73 90 76 H26 Q20 73 26 70 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M38 30 H78 M38 37 H78 M38 44 H78 M38 51 H70", class: "s-ink o" }),
          el("path", { d: "M58 76 V84", class: "s-terra o" }),
          el("circle", { cx: 58, cy: 87, r: 5, class: "f-terra s-ink" }),
        ],
      },
      {
        id: "dzeglisdzera",
        after: "g10-l7",
        title: "ძეგლისწერა",
        fact: "რუის-ურბნისის კრებამ თავისი დადგენილებები წერილობით - „ძეგლისწერად“ - ჩამოაყალიბა.",
        shapes: [
          ground(92),
          el("path", { d: "M60 30 Q44 22 24 26 V80 Q44 76 60 84 Z", class: "f-paper s-ink" }),
          el("path", { d: "M60 30 Q76 22 96 26 V80 Q76 76 60 84 Z", class: "f-paper s-ink" }),
          el("path", { d: "M60 30 V84", class: "s-ink o" }),
          el("path", { d: "M36 32 V48 M30 38 H42", class: "s-terra o" }),
          el("path", { d: "M30 54 H54 M30 60 H54 M30 66 H54 M30 72 H48", class: "s-thin o" }),
          el("rect", { x: 66, y: 32, width: 9, height: 10, class: "f-terra" }),
          el("path", { d: "M78 36 H90 M66 48 H90 M66 54 H90 M66 60 H90 M66 66 H90 M66 72 H84", class: "s-thin o" }),
          el("path", { d: "M20 84 H100 V88 H20 Z", class: "f-ochre s-ink" }),
        ],
      },
    ],

    /* ===== მე-10 კლასი - პიროვნება და ისტორია ===== */
    "g10-c2": [
      {
        id: "armaztsikhe-wall",
        after: "g10-l8",
        title: "არმაზციხის კედელი",
        fact: "ქართლის უძველესი დედაქალაქის, არმაზციხის, უძველესი ფენა ძვ. წ. IV–III საუკუნეებისაა.",
        shapes: [
          ground(92),
          el("path", { d: "M14 92 Q40 70 60 72 Q84 70 106 92 Z", class: "f-emerald s-ink" }),
          el("path", { d: "M32 76 V46 H88 V76 Z", class: "f-sand s-ink" }),
          el("path", { d: "M32 46 V38 H40 V46 M48 46 V38 H56 V46 M64 46 V38 H72 V46 M80 46 V38 H88 V46", class: "f-sand s-ink" }),
          el("path", { d: "M32 56 H88 M32 66 H88 M46 46 V56 M66 46 V56 M38 56 V66 M58 56 V66 M78 56 V66 M48 66 V76 M70 66 V76", class: "s-thin o" }),
          el("path", { d: "M54 76 V64 Q60 58 66 64 V76 Z", class: "f-ink s-ink" }),
        ],
      },
      {
        id: "jvari-cross",
        after: "g10-l10",
        title: "ჯვარი მცხეთის ბორცვზე",
        fact: "ტრადიციის მიხედვით, ქართლის მოქცევის შემდეგ ჯვარი აღმართეს მცხეთის პირდაპირ ბორცვზე, სადაც დღეს ჯვრის მონასტერი დგას.",
        shapes: [
          ground(92),
          el("path", { d: "M10 92 Q36 54 60 52 Q84 54 110 92 Z", class: "f-emerald s-ink" }),
          el("path", { d: "M57 14 H63 V54 H57 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M46 24 H74 V30 H46 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M20 92 Q40 74 56 70", class: "s-thin o" }),
        ],
      },
      {
        id: "anakopia-fortress",
        after: "g10-l12",
        title: "ანაკოფიის ციხე",
        fact: "VIII საუკუნის 30-იან წლებში ანაკოფიის ციხესთან მურვან ყრუს არაბული ლაშქარი დამარცხდა.",
        shapes: [
          ground(92),
          el("path", { d: "M8 92 Q34 46 62 44 Q90 46 112 92 Z", class: "f-emerald s-ink" }),
          el("path", { d: "M30 64 L36 50 H88 L94 64 Z", class: "f-sand s-ink" }),
          el("path", { d: "M50 50 V24 H70 V50 Z", class: "f-sand s-ink" }),
          el("path", { d: "M50 24 V18 H55 V24 M57.5 24 V18 H62.5 V24 M65 24 V18 H70 V24", class: "f-sand s-ink" }),
          el("path", { d: "M57 50 V40 Q60 36 63 40 V50 Z", class: "f-ink s-ink" }),
          el("path", { d: "M36 56 H88 M50 32 H70", class: "s-thin o" }),
        ],
      },
      {
        id: "david-coin",
        after: "g10-l14",
        title: "დავითის მონეტა",
        fact: "დავითის სპილენძის მონეტაზე არაბულად ეწერა: „მეფეთა მეფე დავით, ძე გიორგისა, მესიის მახვილი“.",
        shapes: [
          el("circle", { cx: 60, cy: 52, r: 36, class: "f-ochre s-ink" }),
          el("circle", { cx: 60, cy: 52, r: 29, class: "s-thin o" }),
          el("path", { d: "M42 40 H78 M38 50 H82 M40 60 H80 M46 70 H74", class: "s-ink o" }),
          el("path", { d: "M50 40 q3 -4 6 0 M64 50 q3 -4 6 0 M54 60 q3 -4 6 0", class: "s-thin o" }),
          el("path", { d: "M10 100 H110", class: "s-thin o" }),
        ],
      },
      {
        id: "metekhi-church",
        after: "g10-l16",
        title: "მეტეხის ეკლესია",
        fact: "დემეტრე II-მ თბილისში, ისანში, მეტეხის ღვთისმშობლის ეკლესია ააშენა.",
        shapes: [
          el("path", { d: "M10 100 L18 72 L34 64 L86 64 L100 74 L110 100 Z", class: "f-sand s-ink" }),
          el("rect", { x: 40, y: 38, width: 40, height: 26, class: "f-paper s-ink" }),
          el("rect", { x: 52, y: 24, width: 16, height: 14, class: "f-paper s-ink" }),
          el("path", { d: "M50 24 Q60 10 70 24 Z", class: "f-terra s-ink" }),
          el("path", { d: "M36 38 L60 30 L84 38", class: "s-ink o" }),
          el("path", { d: "M58 56 V64 M62 56 V64 M58 56 Q60 52 62 56", class: "s-thin o" }),
          el("path", { d: "M4 92 q8 -5 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0", class: "s-thin o" }),
        ],
      },
      {
        id: "svetitskhoveli-drum",
        after: "g10-l18",
        title: "სვეტიცხოვლის გუმბათი",
        fact: "თემურ-ლენგის შემოსევებისას დაზიანებულ სვეტიცხოველს ალექსანდრე I-ის დროს გუმბათის ყელი ხელახლა აუგეს.",
        shapes: [
          el("path", { d: "M10 100 H110", class: "s-thin o" }),
          el("rect", { x: 22, y: 60, width: 76, height: 40, class: "f-sand s-ink" }),
          el("path", { d: "M18 60 L60 46 L102 60 Z", class: "f-terra s-ink" }),
          el("rect", { x: 48, y: 26, width: 24, height: 22, class: "f-ochre s-ink" }),
          el("path", { d: "M46 26 L60 10 L74 26 Z", class: "f-terra s-ink" }),
          el("path", { d: "M54 32 V44 M60 32 V44 M66 32 V44", class: "s-ink o" }),
          el("path", { d: "M56 100 V84 Q60 78 64 84 V100", class: "s-ink o" }),
          el("path", { d: "M34 72 V82 M86 72 V82", class: "s-thin o" }),
        ],
      },
      {
        id: "gori-fortress",
        after: "g10-l20",
        title: "გორის ციხე",
        fact: "1599 წელს სიმონ I-მა ოსმალებს გორის ციხე დიდმარხვის დროს, ღამის მოულოდნელი იერიშით წაართვა.",
        shapes: [
          el("path", { d: "M4 100 Q30 70 60 62 Q90 70 116 100 Z", class: "f-emerald s-ink" }),
          el("path", { d: "M30 74 V52 H90 V74", class: "f-sand s-ink" }),
          el("path", { d: "M30 52 v-6 h6 v6 h6 v-6 h6 v6 h6 v-6 h6 v6 h6 v-6 h6 v6 h6 v-6 h6 v6", class: "f-sand s-ink" }),
          el("rect", { x: 50, y: 22, width: 20, height: 30, class: "f-ochre s-ink" }),
          el("path", { d: "M50 22 v-6 h5 v6 h5 v-6 h5 v6 h5 v-6", class: "f-ochre s-ink" }),
          el("path", { d: "M57 52 V42 Q60 37 63 42 V52", class: "f-ink" }),
          el("path", { d: "M60 30 V34", class: "s-ink o w4" }),
          el("circle", { cx: 98, cy: 18, r: 6, class: "f-paper s-thin" }),
          el("circle", { cx: 101, cy: 16, r: 5, class: "f-ink" }),
        ],
      },
      {
        id: "alaverdi-cathedral",
        after: "g10-l22",
        title: "ალავერდის ტაძარი",
        fact: "ავგუსტინელმა ბერებმა ქეთევან დედოფლის ნეშტის ნაწილი საქართველოში ჩამოიტანეს და ალავერდის მონასტერში დაკრძალეს.",
        shapes: [
          el("path", { d: "M4 100 Q60 84 116 100 Z", class: "f-emerald s-ink" }),
          el("rect", { x: 26, y: 58, width: 68, height: 34, class: "f-sand s-ink" }),
          el("path", { d: "M22 58 L60 44 L98 58 Z", class: "f-terra s-ink" }),
          el("rect", { x: 48, y: 24, width: 24, height: 24, class: "f-sand s-ink" }),
          el("path", { d: "M44 26 L60 12 L76 26 Z", class: "f-terra s-ink" }),
          el("path", { d: "M60 4 V12 M56 7 H64", class: "s-ink o" }),
          el("path", { d: "M57 46 V34 Q60 29 63 34 V46", class: "f-ink" }),
          el("path", { d: "M54 92 V76 Q60 68 66 76 V92", class: "f-ink" }),
          el("path", { d: "M36 70 V80 M84 70 V80", class: "s-thin o" }),
        ],
      },
      {
        id: "modinakhe-fortress",
        after: "g10-l24",
        title: "მოდინახეს ციხე",
        fact: "1766 წელს, როცა ოსმალებმა ქუთაისი დაიკავეს, წერეთლებმა სოლომონ I მოდინახეს ციხეს შეაფარეს.",
        shapes: [
          el("path", { d: "M4 100 L30 66 L46 76 L64 48 L84 68 L116 100 Z", class: "f-emerald s-ink" }),
          el("path", { d: "M46 76 V42 H82 V68", class: "f-sand s-ink" }),
          el("path", { d: "M46 42 v-6 h6 v6 h6 v-6 h6 v6 h6 v-6 h6 v6 h6 v-6", class: "f-sand s-ink" }),
          el("rect", { x: 56, y: 18, width: 16, height: 24, class: "f-ochre s-ink" }),
          el("path", { d: "M56 18 v-5 h4 v5 h4 v-5 h4 v5 h4 v-5", class: "f-ochre s-ink" }),
          el("path", { d: "M61 42 V34 Q64 30 67 34 V42", class: "f-ink" }),
          el("path", { d: "M64 24 V28", class: "s-ink o w4" }),
          el("path", { d: "M12 96 Q38 88 58 94", class: "s-thin o" }),
        ],
      },
      {
        id: "iveria-newspaper",
        after: "g10-l26",
        title: "გაზეთი „ივერია“",
        fact: "1877 წლიდან ილია ჭავჭავაძემ გაზეთ „ივერიას“ გამოცემა დაიწყო - 1906 წლამდე ის ილიასა და მისი თანამოაზრეების მთავარი გაზეთი იყო.",
        shapes: [
          el("rect", { x: 18, y: 10, width: 70, height: 84, class: "f-paper s-ink" }),
          el("rect", { x: 26, y: 18, width: 54, height: 12, class: "f-terra" }),
          el("path", { d: "M26 36 H80", class: "s-ink o" }),
          el("path", { d: "M26 44 H50 M26 50 H50 M26 56 H50 M26 62 H50 M26 68 H50 M26 74 H50 M26 80 H44", class: "s-thin o" }),
          el("rect", { x: 56, y: 42, width: 24, height: 18, class: "f-sand s-thin" }),
          el("path", { d: "M56 66 H80 M56 72 H80 M56 78 H80 M56 84 H72", class: "s-thin o" }),
          el("path", { d: "M112 14 Q96 30 84 64 L88 66 Q102 36 112 14 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M84 64 L82 74", class: "s-ink o" }),
          el("rect", { x: 92, y: 80, width: 16, height: 14, class: "f-ink" }),
        ],
      },
      {
        id: "okros-satsmisi-samizdat",
        after: "g10-l28",
        title: "სამიზდატ-ჟურნალი „ოქროს საწმისი“",
        fact: "„ოქროს საწმისი“ არალეგალური ჟურნალი იყო - 1970-იან წლებში ზვიად გამსახურდია და მერაბ კოსტავა მას ფარულად ამზადებდნენ და ამრავლებდნენ.",
        shapes: [
          el("rect", { x: 30, y: 16, width: 60, height: 78, class: "f-paper s-thin" }),
          el("rect", { x: 24, y: 10, width: 60, height: 78, class: "f-paper s-ink" }),
          el("path", { d: "M36 18 H72", class: "s-ink o" }),
          el("path", { d: "M42 20 Q54 17 66 20 L68 26 L64 28 Q66 33 61 34 Q59 39 54 36 Q49 39 47 34 Q42 33 44 28 L40 26 Z", class: "f-ochre s-ink" }),
          el("path", { d: "M49 25 Q51 23 53 25 M55 28 Q57 26 59 28 M50 31 Q52 29 54 31", class: "s-thin o" }),
          el("path", { d: "M32 50 H76 M32 56 H76 M32 62 H76 M32 68 H76 M32 74 H70 M32 80 H58", class: "s-thin o" }),
          el("path", { d: "M88 94 L100 70 L106 73 L94 96 Z", class: "f-ink" }),
        ],
      },
    ],

    /* ===== მე-11 კლასი - პირველი მსოფლიო ომი ===== */
    "g11-c1": [
      {
        id: "trench-helmet",
        title: "ფოლადის ჩაფხუტი",
        fact: "ფოლადის ჩაფხუტი მასობრივად პირველ მსოფლიო ომში, 1915 წლიდან გავრცელდა - ჯარისკაცები თვეობით სანგრებში იბრძოდნენ და ჭურვის ნამსხვრევებისგან თავს იცავდნენ.",
        shapes: [
          el("path", { d: "M30 60 C30 36 44 26 60 26 C76 26 90 36 90 60 Z", class: "f-emerald s-ink" }),
          el("path", { d: "M14 62 C30 56 90 56 106 62 C96 68 24 68 14 62 Z", class: "f-emerald s-ink" }),
          el("circle", { cx: 60, cy: 30, r: 2, class: "f-ink" }),
          el("path", { d: "M34 64 Q60 88 86 64", class: "s-ochre o" }),
          el("path", { d: "M8 90 H112", class: "s-thin o" }),
        ].concat([16, 36, 56, 76, 96].map((x) =>
          el("path", { d: "M" + x + " 86 l8 8 M" + (x + 8) + " 86 l-8 8", class: "s-ink o" }))),
      },
    ],

    /* ===== მე-12 კლასი - ცივი ომი ===== */
    "g12-c1": [
      {
        id: "sputnik",
        title: "„სპუტნიკ-1“",
        fact: "1957 წელს საბჭოთა კავშირმა დედამიწის პირველი ხელოვნური თანამგზავრი „სპუტნიკ-1“ გაუშვა - ასე დაიწყო ცივი ომის „კოსმოსური რბოლა“ აშშ-სთან.",
        shapes: [
          el("path", { d: "M58 52 L108 70 M60 46 L110 54 M56 56 L100 86 M50 58 L86 94", class: "s-ink o" }),
          el("circle", { cx: 46, cy: 44, r: 16, class: "f-sand s-ink" }),
          el("path", { d: "M30 44 H62", class: "s-thin o" }),
          el("path", { d: "M37 36 A11 11 0 0 1 47 31", class: "s-thin o" }),
          el("circle", { cx: 20, cy: 18, r: 1.8, class: "f-ochre" }),
          el("circle", { cx: 96, cy: 18, r: 1.8, class: "f-ochre" }),
          el("circle", { cx: 16, cy: 80, r: 1.8, class: "f-ochre" }),
          el("circle", { cx: 104, cy: 34, r: 1.8, class: "f-ochre" }),
          el("circle", { cx: 80, cy: 12, r: 1.4, class: "f-ochre" }),
        ],
      },
    ],

    /* ===== აბიტურიენტები - წყაროებთან მუშაობა ===== */
    "ne-c1": [
      {
        id: "magnifier",
        title: "წყაროს კვლევა",
        fact: "ისტორიკოსი წყაროს ყოველთვის კრიტიკულად კითხულობს: ვინ შექმნა, როდის, ვისთვის და რა მიზნით - და ადარებს მას სხვა წყაროებს.",
        shapes: [
          el("path", { d: "M14 14 H62 L74 26 V88 H14 Z", class: "f-paper s-ink" }),
          el("path", { d: "M62 14 V26 H74", class: "s-ink o" }),
          el("path", { d: "M22 28 H54 M22 36 H62 M22 44 H66 M22 52 H50 M22 60 H56 M22 68 H46", class: "s-thin o" }),
          el("circle", { cx: 30, cy: 79, r: 5, class: "f-terra s-ink" }),
          el("line", { x1: 89, y1: 69, x2: 106, y2: 88, class: "s-ink o w8" }),
          el("line", { x1: 89, y1: 69, x2: 106, y2: 88, class: "s-terra o w5" }),
          el("circle", { cx: 76, cy: 56, r: 18, class: "f-paper s-ochre w6" }),
          el("circle", { cx: 76, cy: 56, r: 18, class: "s-ink o" }),
          el("path", { d: "M66 52 H88 M66 60 H84", class: "s-ink o" }),
        ],
      },
    ],
  };

  /* ---------- SVG-ის აგება (createElementNS - innerHTML-ის გარეშე) ---------- */

  function build(node) {
    const [tag, attrs, children] = node;
    const elx = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs).forEach((k) => elx.setAttribute(k, String(attrs[k])));
    children.forEach((child) => elx.append(build(child)));
    return elx;
  }

  function createSvg(illustration) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 120 100");
    svg.setAttribute("class", "il");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    illustration.shapes.forEach((shape) => svg.append(build(shape)));
    return svg;
  }

  function forChapter(chapterId) {
    return ILLUSTRATIONS[chapterId] || [];
  }

  window.IMS_ILLUSTRATIONS = Object.freeze({
    forChapter: forChapter,
    createSvg: createSvg,
  });
})();
