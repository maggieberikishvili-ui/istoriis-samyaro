/* ============================================================
   თავის ბარათის „მუზეუმის ვიტრინა“ - window.IMS_EXHIBITS
   ------------------------------------------------------------
   თითო თავს ერთი ექსპონატი აქვს (CHAPTERS ქვემოთ): ნივთი, მისი
   სახელი, პერიოდი და ბარათის ფერი (acc → css/variables.css --acc-*).
   ახალი თავი? დაამატე ერთი ჩანაწერი CHAPTERS-ში; თუ არ დაამატებ,
   ჩანს ზოგადი ექსპონატი (თიხის ფირფიტა).

   ნახატები - ჩვენივე SVG სტრიქონები (innerHTML მხოლოდ მათთვის;
   ფაილი check.js-ის HTML_OK სიაშია). მომხმარებლის ტექსტი აქ არ შედის.
   ============================================================ */
(function () {
  "use strict";

  const NS = "http://www.w3.org/2000/svg";

  // ბარათის ფერები: css/variables.css → --acc-<სახელი>
  const CHAPTERS = {
    "g7-c5": { art: "scroll", obj: "ძველი ხელნაწერი რუკა", period: "საქართველოს მხარეები", acc: "green" },
    "g7-c6": { art: "tablet", obj: "წარწერიანი თიხის ფირფიტა", period: "დრო, არქეოლოგია, წყაროები", acc: "bronze" },
    "g7-c7": { art: "flint", obj: "კაჟის ისრისპირი", period: "ქვის ხანა საქართველოში", acc: "ochre" },
    "g7-c8": { art: "goblet", obj: "თრიალეთის ოქროს თასი", period: "ბრინჯაოს და ადრე რკინის ხანა", acc: "bronze" },
    "g7-c9": { art: "coin", obj: "კოლხური თეთრი, ვერცხლის მონეტა", period: "ძვ. წ. XII-IV საუკუნეები", acc: "teal" },
    "g7-c10": { art: "helmet", obj: "მეომრის ჩაფხუტი", period: "ძვ. წ. IV-I საუკუნეები", acc: "lapis" },
    "g7-c4": { art: "cross", obj: "ადრექრისტიანული ჯვარი", period: "ძვ. წ. IV ს. - ახ. წ. VI ს.", acc: "purple" },
    "g7w-c5": { art: "scroll", obj: "ძველი ხელნაწერი გრაგნილი", period: "ისტორია, წყაროები, დრო", acc: "bronze" },
    "g7w-c1": { art: "flint", obj: "ქვის ხელცული", period: "პირველყოფილი საზოგადოება", acc: "olive" },
    "g7w-c2": { art: "tablet", obj: "ლურსმნული ფირფიტა", period: "ძვ. წ. IV–I ათასწლეულები", acc: "lapis" },
    "g7w-c3": { art: "amphora", obj: "შავფიგურული ამფორა", period: "ძვ. წ. VIII–I საუკუნეები", acc: "terra" },
    "g7w-c4": { art: "coin", obj: "რომაული ვერცხლის მონეტა", period: "ძვ. წ. VIII ს. - ახ. წ. V ს.", acc: "purple" },
    "g8-c1": { art: "cross", obj: "ბოლნისის ჯვარი, ქვის რელიეფი", period: "IV–XIII საუკუნეები", acc: "green" },
    "g8-c2": { art: "astrolabe", obj: "სპილენძის ასტროლაბია", period: "XIII–XVII საუკუნეები", acc: "bronze" },
    "g9-c1": { art: "inkwell", obj: "სამელნე და ბატის ფრთა", period: "XVII–XIX საუკუნეები", acc: "lapis" },
    "g9-c2": { art: "helmet", obj: "პირველი მსოფლიო ომის ჩაფხუტი", period: "1914–1991", acc: "olive" },
    "g9-c3": { art: "radio", obj: "ძველი რადიომიმღები", period: "1991 - დღემდე", acc: "teal" },
    "g10-c1": { art: "coin", obj: "ქართული მონეტა მეფის სახელით", period: "უძველესი დროიდან დღემდე", acc: "terra" },
    "g10-c2": { art: "scroll", obj: "„ქართლის ცხოვრების“ ხელნაწერი", period: "ძველი დროიდან XX საუკუნემდე", acc: "lapis" },
    "g11-c1": { art: "helmet", obj: "პირველი მსოფლიო ომის ჩაფხუტი", period: "1914–1918", acc: "olive" },
    "g12-c1": { art: "radio", obj: "ძველი რადიომიმღები", period: "1945–1991", acc: "teal" },
    "ne-c1": { art: "scroll", obj: "ხელნაწერი გრაგნილი", period: "ყველა ეპოქა", acc: "ochre" },
  };
  const FALLBACK = { art: "tablet", obj: "თიხის ფირფიტა", period: "", acc: "ochre" };

  // რამდენით ჩამოიწიოს ნივთი, რომ კვარცხლბეკზე დადგეს
  const DY = { flint: 8.5, tablet: 8, amphora: 1.5, goblet: 6, coin: 4, cross: 7, helmet: 9, astrolabe: 4, inkwell: 6, radio: 10, scroll: 6 };

  function rng(str) {
    let h = 2166136261;
    for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000) / 10000; };
  }
  const f1 = (n) => n.toFixed(1);

  /* ---------- საერთო ფილტრები (ერთხელ ემატება გვერდს) ---------- */
  const DEFS =
    '<filter id="ex-grain" x="0" y="0" width="100%" height="100%">' +
      '<feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" result="n"/>' +
      '<feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -.9 .55" result="d"/>' +
      '<feComposite in="d" in2="SourceAlpha" operator="in" result="dd"/>' +
      '<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="dd"/></feMerge></filter>' +
    '<filter id="ex-mottle" x="0" y="0" width="100%" height="100%">' +
      '<feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="3" seed="9" result="n"/>' +
      '<feColorMatrix in="n" type="matrix" values="0 0 0 0 .1  0 0 0 0 .07  0 0 0 0 .04  0 0 0 -1.6 .95" result="d"/>' +
      '<feComposite in="d" in2="SourceAlpha" operator="in" result="dd"/>' +
      '<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="dd"/></feMerge></filter>' +
    '<filter id="ex-emboss" x="-5%" y="-5%" width="110%" height="110%">' +
      '<feGaussianBlur in="SourceAlpha" stdDeviation="1.1" result="b"/>' +
      '<feDiffuseLighting in="b" surfaceScale="2.6" diffuseConstant="1.1" lighting-color="#fff" result="d"><feDistantLight azimuth="235" elevation="50"/></feDiffuseLighting>' +
      '<feSpecularLighting in="b" surfaceScale="2.6" specularConstant=".8" specularExponent="16" lighting-color="#fff" result="s"><feDistantLight azimuth="235" elevation="50"/></feSpecularLighting>' +
      '<feComposite in="d" in2="SourceAlpha" operator="in" result="dl"/>' +
      '<feComposite in="s" in2="SourceAlpha" operator="in" result="sl"/>' +
      '<feBlend in="SourceGraphic" in2="dl" mode="multiply" result="m"/>' +
      '<feComposite in="m" in2="sl" operator="arithmetic" k2="1" k3=".55"/></filter>' +
    '<filter id="ex-blur2"><feGaussianBlur stdDeviation="2"/></filter>' +
    '<filter id="ex-blur1"><feGaussianBlur stdDeviation=".8"/></filter>' +
    '<radialGradient id="ex-glow"><stop offset="0" stop-color="#ffc56e" stop-opacity=".55"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient>';

  let defsAdded = false;
  function ensureDefs() {
    if (defsAdded) return;
    defsAdded = true;
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "exhibit-defs");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.innerHTML = "<defs>" + DEFS + "</defs>";
    document.body.append(svg);
  }

  /* ================= ექსპონატები (100×100) ================= */

  // კაჟის ისრისპირი: ფოთლისებრი, წვრილად დაკბილული, ანატკეცის კვალით
  function flint() {
    const r = rng("flint");
    const N = 34, left = [], right = [];
    for (let k = 0; k <= N; k++) {
      const t = k / N, y = 5 + t * 69, hw = 21 * Math.pow(Math.sin((t * Math.PI) / 2), 0.75);
      const z = (k % 2 ? 1 : -0.2) * (0.6 + r() * 0.5);
      left.push([50 - hw - z, y]);
      right.push([50 + hw + z, y]);
    }
    const outline = [...left, [33, 84], [43, 76], [44, 92], [56, 92], [57, 76], [67, 84], ...right.reverse()];
    const d = "M" + outline.map(([x, y]) => f1(x) + " " + f1(y)).join("L") + "Z";
    let scars = "";
    for (let k = 0; k < 26; k++) {
      const y = 10 + r() * 66, lr = r() < 0.5 ? -1 : 1, w = ((y - 5) / 70) * 20;
      const x = 50 + lr * (w * 0.55 + r() * w * 0.4);
      const ang = lr < 0 ? -15 - r() * 25 : 15 + r() * 25;
      scars += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(4 + r() * 5)}" ry="${f1(2.2 + r() * 2)}" transform="rotate(${f1(ang)} ${f1(x)} ${f1(y)})" fill="url(#ex-fsc)" opacity="${f1(0.5 + r() * 0.4)}"/>`;
    }
    return `<defs><linearGradient id="ex-fbase" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b9ab95"/><stop offset=".5" stop-color="#857766"/><stop offset="1" stop-color="#4f463c"/></linearGradient>
      <radialGradient id="ex-fsc" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#d9cdb8"/><stop offset=".6" stop-color="#8b7d6a"/><stop offset="1" stop-color="#3e362e"/></radialGradient>
      <clipPath id="ex-fcl"><path d="${d}"/></clipPath></defs>
      <path d="${d}" fill="#000" opacity=".35" transform="translate(2 3)" filter="url(#ex-blur1)"/>
      <g clip-path="url(#ex-fcl)"><path d="${d}" fill="url(#ex-fbase)"/>${scars}
        <path d="M50 6 L50 74" stroke="#fff" stroke-opacity=".25" stroke-width="2.4"/><path d="M51.5 8 L52 72" stroke="#2a241e" stroke-opacity=".35" stroke-width="1.2"/>
        <rect width="100" height="100" opacity="0" filter="url(#ex-grain)"/></g>
      <path d="${d}" fill="none" stroke="#2f2923" stroke-opacity=".55" stroke-width=".8"/>`;
  }

  // ლურსმნული ფირფიტა: ბალიშისებრი, ჩამოტეხილი კუთხე, ჩაწნეხილი ნიშნები
  function wedgeH(x, y, len) {
    return `<path d="M${f1(x)} ${f1(y - 1.8)}l2.8 1.8-2.8 1.8z" fill="#5b3d22"/><path d="M${f1(x + 2.6)} ${f1(y)}h${f1(len)}" stroke="#5b3d22" stroke-width=".9"/><path d="M${f1(x + 0.4)} ${f1(y + 2)}l2.6-1.6" stroke="#f3dcb8" stroke-width=".6"/>`;
  }
  function wedgeV(x, y) {
    return `<path d="M${f1(x - 1.8)} ${f1(y)}h3.6l-1.8 2.8z" fill="#5b3d22"/><path d="M${f1(x)} ${f1(y + 2.6)}v4.6" stroke="#5b3d22" stroke-width=".9"/><path d="M${f1(x + 0.2)} ${f1(y + 2.9)}l1.6-2.6" stroke="#f3dcb8" stroke-width=".6"/>`;
  }
  function wink(x, y) {
    return `<path d="M${f1(x + 3.4)} ${f1(y)}l-3.4 2.2 3.4 2.2-1.1-2.2z" fill="#5b3d22"/><path d="M${f1(x + 0.3)} ${f1(y + 2.6)}l3 1.8" stroke="#f3dcb8" stroke-width=".6"/>`;
  }
  function tablet() {
    const r = rng("tab");
    const body = "M17 11Q50 5 84 10Q90 50 85 89Q50 95 16 90Q10 50 17 11Z";
    let marks = "";
    for (let row = 0; row < 7; row++) {
      const y = 18 + row * 10.5;
      marks += `<path d="M19 ${y + 7.2}Q50 ${y + 6.4} 82 ${y + 7}" stroke="#6d4b2c" stroke-width=".7" opacity=".55" fill="none"/><path d="M19 ${y + 7.9}Q50 ${y + 7.1} 82 ${y + 7.7}" stroke="#f0d9b5" stroke-width=".5" opacity=".5" fill="none"/>`;
      let x = 21 + r() * 3;
      while (x < 78) {
        const kind = r();
        if (kind < 0.45) { marks += wedgeH(x, y + 2.6, 5 + r() * 4); x += 8 + r() * 3; }
        else if (kind < 0.8) { marks += wedgeV(x, y); x += 4.5 + r() * 2; }
        else { marks += wink(x, y + 1.5); x += 5.5 + r() * 2; }
        if (r() < 0.18) x += 4;
      }
    }
    return `<defs><radialGradient id="ex-tg" cx=".42" cy=".38" r=".72"><stop offset="0" stop-color="#dcc19a"/><stop offset=".7" stop-color="#c3a077"/><stop offset="1" stop-color="#8e6c48"/></radialGradient>
      <clipPath id="ex-tcl"><path d="${body}"/></clipPath></defs>
      <path d="${body}" fill="#000" opacity=".4" transform="translate(2.5 4)" filter="url(#ex-blur2)"/>
      <path d="${body}" fill="#7a5a3a" transform="translate(1.2 2)"/>
      <g clip-path="url(#ex-tcl)"><path d="${body}" fill="url(#ex-tg)" filter="url(#ex-mottle)"/>${marks}
        <path d="M70 8 Q78 16 86 13 L90 0Z" fill="#7f5e3d"/><path d="M71 9 Q78 15 86 13" stroke="#e9d0aa" stroke-width=".8" fill="none"/>
        <path d="M24 90 L27 80 L25 72 L29 66" stroke="#5e4329" stroke-width=".8" fill="none" opacity=".7"/>
        <rect width="100" height="100" opacity="0" filter="url(#ex-grain)"/></g>
      <path d="${body}" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="1.5" transform="translate(-.6 -.6)" clip-path="url(#ex-tcl)"/>`;
  }

  // შავფიგურული ამფორა
  function amphora() {
    const body = "M44 6h12v12q1 4 6 7q10 8 10 26q0 22-12 34l-2 4h3v5H39v-5h3l-2-4Q28 73 28 51q0-18 10-26q5-3 6-7z";
    let tongues = "";
    for (let k = 0; k < 12; k++) tongues += `<path d="M${28 + k * 4} 30v4.5q2 1.2 2-.5V30" fill="#140f0b"/>`;
    return `<defs><linearGradient id="ex-ag" x1="0" x2="1"><stop offset="0" stop-color="#7c3a1a"/><stop offset=".3" stop-color="#c8743f"/><stop offset=".42" stop-color="#e59a62"/><stop offset=".62" stop-color="#bf6a37"/><stop offset="1" stop-color="#6c3015"/></linearGradient>
      <linearGradient id="ex-abk" x1="0" x2="1"><stop offset="0" stop-color="#0d0a08"/><stop offset=".4" stop-color="#3a3029"/><stop offset=".55" stop-color="#1c1713"/><stop offset="1" stop-color="#050403"/></linearGradient>
      <clipPath id="ex-acl"><path d="${body}"/></clipPath></defs>
      <ellipse cx="50" cy="96" rx="20" ry="2.5" fill="#000" opacity=".5" filter="url(#ex-blur1)"/>
      <path d="M44 13q-11 0-10 15" stroke="#120e0b" stroke-width="3" fill="none"/><path d="M56 13q11 0 10 15" stroke="#120e0b" stroke-width="3" fill="none"/>
      <g clip-path="url(#ex-acl)"><path d="${body}" fill="url(#ex-ag)" filter="url(#ex-mottle)"/>
        <rect x="20" y="0" width="60" height="28" fill="url(#ex-abk)"/>
        <rect x="20" y="86" width="60" height="14" fill="url(#ex-abk)"/>
        <path d="M26 30h48" stroke="#140f0b" stroke-width="1.2"/>${tongues}
        <path d="M24 40h52M24 68h52" stroke="#140f0b" stroke-width="1"/>
        <g fill="#120d0a"><circle cx="38" cy="47" r="2.2"/><path d="M36.5 49h3l1 8-1 .4 1.2 7h-1.6l-1.6-6-1.4 6h-1.6l1-7-1-.4z"/><circle cx="41.5" cy="54" r="4.2"/><path d="M33 61l12-17" stroke="#120d0a" stroke-width=".9"/>
          <path d="M50 55q6-4 13-2l4-4 2 1-1 5q2 4-1 6l1 5h-1.5l-1.4-4h-9l-1.4 4H54l.6-5q-4-1-4.6-6z"/></g>
        <path d="M41.5 51.5a2.4 2.4 0 0 1 0 5" stroke="#b4643a" stroke-width=".6" fill="none"/>
        <path d="M26 74h4v-3h-2v1M32 74h4v-3h-2v1M38 74h4v-3h-2v1M44 74h4v-3h-2v1M50 74h4v-3h-2v1M56 74h4v-3h-2v1M62 74h4v-3h-2v1M68 74h4v-3h-2v1" stroke="#140f0b" stroke-width="1" fill="none"/>
        <path d="M37 28q-5 20 0 50" stroke="#fff" stroke-opacity=".28" stroke-width="3.5" fill="none" filter="url(#ex-blur1)"/>
        <rect width="100" height="100" opacity="0" filter="url(#ex-grain)"/></g>
      <ellipse cx="50" cy="6" rx="7.5" ry="1.8" fill="#2a211b"/><ellipse cx="50" cy="6" rx="5" ry="1" fill="#050403"/>`;
  }

  // ოქროს თასი (თრიალეთის თასის მიხედვით): ოქროს ფურცელი, გრეხილი სპირალები, წითელი და მუქი თვლები
  function goblet() {
    const body = "M24 18h52l-4 40q-2 12-14 15v9q8 2 10 6v3H32v-3q2-4 10-6v-9q-12-3-14-15z";
    let stones = "";
    for (let k = 0; k < 9; k++) stones += `<circle cx="${28 + k * 5.5}" cy="23.5" r="1.7" fill="${k % 2 ? "#3c3a3a" : "#b5341f"}"/>`;
    for (let k = 0; k < 7; k++) stones += `<circle cx="${33 + k * 5.6}" cy="61" r="1.5" fill="${k % 2 ? "#b5341f" : "#3c3a3a"}"/>`;
    const spiral = (cx, flip) => `<path d="M${cx} 42m-9 0a9 9 0 1 1 9 9a6 6 0 1 1-6-6a3 3 0 1 1 3 3" transform="${flip ? `scale(-1 1) translate(${-2 * cx} 0)` : ""}" stroke="#8a5a12" stroke-width="1.3" fill="none" stroke-dasharray="1.6 .7"/>`;
    return `<defs><linearGradient id="ex-gg" x1="0" x2="1"><stop offset="0" stop-color="#7a5310"/><stop offset=".3" stop-color="#d9a93a"/><stop offset=".45" stop-color="#f6dc84"/><stop offset=".65" stop-color="#c9952c"/><stop offset="1" stop-color="#6b470d"/></linearGradient>
      <clipPath id="ex-gcl"><path d="${body}"/></clipPath></defs>
      <ellipse cx="50" cy="93" rx="22" ry="2.5" fill="#000" opacity=".5" filter="url(#ex-blur1)"/>
      <g clip-path="url(#ex-gcl)"><path d="${body}" fill="url(#ex-gg)"/>
        <path d="M24 27h52M26 57h48" stroke="#8a5a12" stroke-width="1" stroke-dasharray="1.6 .7"/>${stones}
        ${spiral(40, false)}${spiral(60, true)}
        <circle cx="40" cy="42" r="1.6" fill="#b5341f"/><circle cx="60" cy="42" r="1.6" fill="#b5341f"/>
        <path d="M33 20q-4 20 2 38" stroke="#fff" stroke-opacity=".35" stroke-width="3" fill="none" filter="url(#ex-blur1)"/>
        <rect width="100" height="100" opacity="0" filter="url(#ex-grain)"/></g>
      <ellipse cx="50" cy="18" rx="26" ry="2.6" fill="#5c3e0b"/><ellipse cx="50" cy="18" rx="24" ry="1.6" fill="#2a1c06"/>`;
  }

  // რომაული მონეტა: ვერცხლი, ცვეთა, რელიეფური პროფილი
  function coin() {
    const r = rng("coin");
    const pts = [];
    for (let k = 0; k < 44; k++) {
      const a = (k / 44) * Math.PI * 2, rr = 37 + r() * 2.2;
      pts.push([50 + Math.cos(a) * rr, 52 + Math.sin(a) * rr]);
    }
    const edge = "M" + pts.map((p) => p.map(f1).join(" ")).join("L") + "Z";
    let legend = "";
    for (let k = 0; k < 34; k++) {
      if (k % 9 === 8) continue;
      const a = -0.9 + (k / 34) * 4.4, x = 50 + Math.cos(a) * 30, y = 52 + Math.sin(a) * 30;
      legend += `<rect x="${f1(x - 0.8)}" y="${f1(y - 2.2)}" width="1.6" height="4.4" transform="rotate(${f1(a * 57.3 + 90)} ${f1(x)} ${f1(y)})"/>`;
    }
    let laurel = "";
    for (let k = 0; k < 7; k++) {
      const x = 42 + k * 2.2, y = 33 - k * 0.6 + (k > 3 ? (k - 3) * 1.6 : 0);
      laurel += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="2.4" ry="1.1" transform="rotate(${-30 + k * 14} ${f1(x)} ${f1(33 - k * 0.6)})"/>`;
    }
    return `<defs><radialGradient id="ex-cg" cx=".38" cy=".34" r=".75"><stop offset="0" stop-color="#f1efe9"/><stop offset=".45" stop-color="#bdb9b0"/><stop offset=".85" stop-color="#7f7b73"/><stop offset="1" stop-color="#5e5a53"/></radialGradient>
      <clipPath id="ex-ccl"><path d="${edge}"/></clipPath></defs>
      <path d="${edge}" fill="#000" opacity=".45" transform="translate(2 3)" filter="url(#ex-blur2)"/>
      <path d="${edge}" fill="#55524c" transform="translate(.8 1.4)"/>
      <g clip-path="url(#ex-ccl)"><path d="${edge}" fill="url(#ex-cg)" filter="url(#ex-mottle)"/>
        <circle cx="50" cy="52" r="33.5" fill="none" stroke="#8c887f" stroke-width="1.4" stroke-dasharray="1.2 1.4"/>
        <g fill="#a8a49b" filter="url(#ex-emboss)">${legend}
          <path d="M44 30q10-6 18 0 5 5 5 12l4 6-3.5 1.5 1.5 3.5-2.8 1.4 .6 3q-.3 4.5-6 5l-1.6 6q-8 3-16-1 3-6 1-10-5-3-6-10 0-12 6-17z"/>
          <path d="M40 66q10 6 22 3l2 6H38z"/></g>
        <g fill="#7f7a70" filter="url(#ex-emboss)">${laurel}</g>
        <path d="M22 70q20 14 50 4" stroke="#3d4a3f" stroke-opacity=".35" stroke-width="7" fill="none" filter="url(#ex-blur2)"/>
        <rect width="100" height="100" opacity="0" filter="url(#ex-grain)"/></g>
      <path d="M44 100l3-6h6l3 6z" fill="#2b2622"/>`;
  }

  // ბოლნისის ჯვარი ქვის ფილაზე (რელიეფი)
  function cross() {
    const slab = "M12 14 L86 10 L90 88 L14 92Z";
    const cr = "M50 24 L56 24 Q55 36 53 46 Q63 44 76 43 L76 49 L76 55 Q63 54 53 52 Q55 62 56 76 L44 76 Q45 62 47 52 Q37 54 24 55 L24 43 Q37 44 47 46 Q45 36 44 24Z";
    return `<defs><linearGradient id="ex-sg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d6cdbc"/><stop offset="1" stop-color="#958b7a"/></linearGradient>
      <clipPath id="ex-scl"><path d="${slab}"/></clipPath></defs>
      <path d="${slab}" fill="#000" opacity=".45" transform="translate(3 4)" filter="url(#ex-blur2)"/>
      <path d="${slab}" fill="#6d6457" transform="translate(1.5 2.5)"/>
      <g clip-path="url(#ex-scl)"><path d="${slab}" fill="url(#ex-sg)" filter="url(#ex-mottle)"/>
        <circle cx="50" cy="50" r="31" fill="#8f8574"/>
        <circle cx="50" cy="50" r="31" fill="none" stroke="#3f382f" stroke-opacity=".55" stroke-width="3" transform="translate(1.2 1.2)" filter="url(#ex-blur1)"/>
        <circle cx="50" cy="50" r="33" fill="none" stroke="#c9bfad" stroke-width="3" filter="url(#ex-emboss)"/>
        <path d="${cr}" fill="#000" opacity=".25" transform="translate(1.5 1.8)" filter="url(#ex-blur1)"/>
        <path d="${cr}" fill="#cfc5b3" filter="url(#ex-emboss)"/>
        <path d="M84 30 L78 46 L82 58" stroke="#5c5347" stroke-width=".9" fill="none" opacity=".6"/>
        <path d="M12 14 L22 13 L18 22Z" fill="#7a705f"/>
        <rect width="100" height="100" opacity="0" filter="url(#ex-grain)"/></g>`;
  }

  // პირველი მსოფლიო ომის ჩაფხუტი (ადრიანის ტიპის): შეღებილი ფოლადი, ცვეთა
  function helmet() {
    const dome = "M22 64Q21 31 50 28Q79 31 78 64Q50 57 22 64Z";
    const brim = "M8 66Q50 54 92 66L90 71Q50 61 10 71Z";
    return `<defs><linearGradient id="ex-hg" x1="0" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="#a3a77d"/><stop offset=".35" stop-color="#6f7550"/><stop offset="1" stop-color="#363a26"/></linearGradient>
      <linearGradient id="ex-hb" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#7d8259"/><stop offset="1" stop-color="#2f3220"/></linearGradient>
      <clipPath id="ex-hcl"><path d="${dome}"/></clipPath></defs>
      <ellipse cx="50" cy="74" rx="40" ry="5" fill="#000" opacity=".5" filter="url(#ex-blur2)"/>
      <path d="M38 64q-4 14 4 24q5 3 14 0q7-9 3-24" stroke="#5a3b22" stroke-width="2.4" fill="none"/><path d="M45 86h8v4h-8z" fill="#8c8a80"/>
      <path d="${brim}" fill="url(#ex-hb)" filter="url(#ex-mottle)"/>
      <path d="M9 66Q50 54 91 66" stroke="#c4c7a4" stroke-opacity=".6" stroke-width=".8" fill="none"/>
      <g clip-path="url(#ex-hcl)"><path d="${dome}" fill="url(#ex-hg)" filter="url(#ex-mottle)"/>
        <ellipse cx="38" cy="40" rx="9" ry="6" fill="#fff" opacity=".25" filter="url(#ex-blur2)"/>
        <circle cx="31" cy="54" r="1.4" fill="#9c9a8f"/><circle cx="66" cy="46" r="1" fill="#9c9a8f"/><path d="M58 58l6-2" stroke="#9c9a8f" stroke-width=".8"/>
        <rect width="100" height="100" opacity="0" filter="url(#ex-grain)"/></g>
      <path d="M30 42Q50 16 70 42L68 44Q50 22 32 44Z" fill="url(#ex-hg)" filter="url(#ex-emboss)"/>
      <ellipse cx="50" cy="48" rx="5.5" ry="6" fill="#7a7c58" filter="url(#ex-emboss)"/>
      <path d="M47 46l3-3 3 3-3 4z" fill="#3c3e2a"/>`;
  }

  // სპილენძის ასტროლაბია: რგოლი, გრადუსების შკალა, ღიობებიანი „რეტე“, ალიდადა
  function astrolabe() {
    let ticks = "";
    for (let k = 0; k < 72; k++) {
      const a = (k / 72) * Math.PI * 2, r1 = k % 6 ? 31.5 : 29.5;
      ticks += `<path d="M${f1(50 + Math.cos(a) * r1)} ${f1(56 + Math.sin(a) * r1)}L${f1(50 + Math.cos(a) * 33.5)} ${f1(56 + Math.sin(a) * 33.5)}"/>`;
    }
    let stars = "";
    [[-0.6, 22], [0.5, 25], [1.7, 19], [2.6, 24], [3.5, 21], [4.6, 23]].forEach(([a, rr]) => {
      const x = 50 + Math.cos(a) * rr, y = 56 + Math.sin(a) * rr;
      stars += `<path d="M${f1(50 + Math.cos(a) * (rr - 8))} ${f1(56 + Math.sin(a) * (rr - 8))}Q${f1(x + 3)} ${f1(y - 3)} ${f1(x)} ${f1(y)}" stroke-width="1.8"/><circle cx="${f1(x)}" cy="${f1(y)}" r="1.3"/>`;
    });
    return `<defs><radialGradient id="ex-brass" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#f3d58c"/><stop offset=".45" stop-color="#c99a45"/><stop offset=".85" stop-color="#8a6227"/><stop offset="1" stop-color="#5e4119"/></radialGradient></defs>
      <circle cx="52" cy="59" r="36" fill="#000" opacity=".45" filter="url(#ex-blur2)"/>
      <path d="M44 22a6 6 0 1 1 12 0" fill="none" stroke="#a87a35" stroke-width="3.2"/><path d="M45 21h10v4H45z" fill="#9c6f2e"/>
      <circle cx="50" cy="56" r="35" fill="url(#ex-brass)" filter="url(#ex-mottle)"/>
      <circle cx="50" cy="56" r="35" fill="none" stroke="#5e4119" stroke-width="1"/>
      <circle cx="50" cy="56" r="27.5" fill="#7d5a24"/>
      <circle cx="50" cy="56" r="27.5" fill="none" stroke="#3e2b10" stroke-opacity=".6" stroke-width="2" transform="translate(.8 .8)" filter="url(#ex-blur1)"/>
      <g stroke="#4a3412" stroke-width=".7">${ticks}</g>
      <g fill="#d9b267" stroke="#d9b267" filter="url(#ex-emboss)">
        <circle cx="50" cy="56" r="17" fill="none" stroke-width="2.2"/><circle cx="53" cy="50" r="11" fill="none" stroke-width="1.6"/>${stars}
        <path d="M24 80 L76 32" stroke-width="3.4"/><circle cx="50" cy="56" r="3.2"/></g>
      <circle cx="50" cy="56" r="1.2" fill="#5e4119"/>
      <ellipse cx="38" cy="38" rx="9" ry="5" fill="#fff" opacity=".25" filter="url(#ex-blur2)"/>`;
  }

  // სამელნე და ბატის ფრთა
  function inkwell() {
    let barbs = "";
    for (let k = 0; k < 16; k++) {
      const t = k / 16, x = 52 + t * 30, y = 62 - t * 56;
      barbs += `<path d="M${f1(x)} ${f1(y)}l${f1(-7 + t * 3)} ${f1(-2 - t)}M${f1(x)} ${f1(y)}l${f1(6 - t * 2)} ${f1(3 - t)}"/>`;
    }
    return `<defs><linearGradient id="ex-ink" x1="0" x2="1"><stop offset="0" stop-color="#0d1622"/><stop offset=".35" stop-color="#2d4766"/><stop offset=".5" stop-color="#5a7a9c"/><stop offset=".7" stop-color="#1d3047"/><stop offset="1" stop-color="#0a1019"/></linearGradient>
      <linearGradient id="ex-quill" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#e9dcc3"/><stop offset=".6" stop-color="#fbf6ea"/><stop offset="1" stop-color="#d8c7a8"/></linearGradient></defs>
      <ellipse cx="44" cy="93" rx="27" ry="4" fill="#000" opacity=".5" filter="url(#ex-blur2)"/>
      <path d="M18 90q-2-20 10-26h32q12 6 10 26z" fill="url(#ex-ink)"/>
      <path d="M33 64v-7h22v7z" fill="#22344c"/><ellipse cx="44" cy="57" rx="11" ry="2.6" fill="#3c5576"/><ellipse cx="44" cy="57" rx="7" ry="1.5" fill="#05080c"/>
      <path d="M24 70q-2 8 0 16" stroke="#fff" stroke-opacity=".35" stroke-width="2.4" fill="none" filter="url(#ex-blur1)"/>
      <path d="M48 60 L86 2 Q78 20 70 34 Q62 48 52 62Z" fill="url(#ex-quill)"/>
      <g stroke="#c9b48e" stroke-width=".5" opacity=".8">${barbs}</g>
      <path d="M47 64 L84 5" stroke="#b49a6e" stroke-width="1"/>`;
  }

  // XX საუკუნის მაგიდის რადიომიმღები
  function radio() {
    let cloth = "";
    for (let k = 0; k < 9; k++) cloth += `<path d="M18 ${44 + k * 4}h30" />`;
    let scale = "";
    for (let k = 0; k < 11; k++) scale += `<path d="M${58 + k * 2.4} ${k % 2 ? 49 : 47.5}v${k % 2 ? 2.5 : 4}"/>`;
    return `<defs><linearGradient id="ex-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a5a2c"/><stop offset=".5" stop-color="#7a4220"/><stop offset="1" stop-color="#4c2810"/></linearGradient>
      <linearGradient id="ex-dial" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff1c8"/><stop offset="1" stop-color="#e2c27e"/></linearGradient></defs>
      <ellipse cx="50" cy="88" rx="44" ry="4" fill="#000" opacity=".5" filter="url(#ex-blur2)"/>
      <path d="M8 86V40q0-12 12-14h60q12 2 12 14v46z" fill="url(#ex-wood)" filter="url(#ex-mottle)"/>
      <path d="M12 38q1-8 9-9h58q8 1 9 9" stroke="#c98a55" stroke-opacity=".6" stroke-width="1.6" fill="none"/>
      <rect x="15" y="40" width="36" height="40" rx="3" fill="#c9b48a"/>
      <g stroke="#8f7a52" stroke-width="1.2">${cloth}</g>
      <rect x="15" y="40" width="36" height="40" rx="3" fill="none" stroke="#3a1f0c" stroke-width="1.4"/>
      <rect x="55" y="42" width="31" height="16" rx="2" fill="url(#ex-dial)" stroke="#3a1f0c" stroke-width="1.2"/>
      <g stroke="#5a4320" stroke-width=".7">${scale}</g><path d="M71 43v14" stroke="#b02a1a" stroke-width="1.1"/>
      <circle cx="62" cy="71" r="5.5" fill="#2a1a10"/><circle cx="62" cy="71" r="3.5" fill="#5a3a22" filter="url(#ex-emboss)"/>
      <circle cx="79" cy="71" r="5.5" fill="#2a1a10"/><circle cx="79" cy="71" r="3.5" fill="#5a3a22" filter="url(#ex-emboss)"/>
      <path d="M8 86h84v3H8z" fill="#2e180a"/>`;
  }

  // ხელნაწერი გრაგნილი ბეჭდით
  function scroll() {
    const r = rng("scroll");
    let lines = "";
    for (let k = 0; k < 8; k++) {
      let x = 28 + r() * 3;
      const y = 26 + k * 6.5;
      while (x < 70) { const w = 3 + r() * 7; lines += `<path d="M${f1(x)} ${f1(y)}q${f1(w / 2)} ${f1(-1.5)} ${f1(w)} 0"/>`; x += w + 1.6 + r() * 1.5; }
    }
    return `<defs><linearGradient id="ex-parch" x1="0" x2="1"><stop offset="0" stop-color="#c9a875"/><stop offset=".2" stop-color="#efdcb4"/><stop offset=".8" stop-color="#e8d2a6"/><stop offset="1" stop-color="#b8935d"/></linearGradient>
      <linearGradient id="ex-roll" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a6a3e"/><stop offset=".45" stop-color="#e3c995"/><stop offset="1" stop-color="#6b4f2b"/></linearGradient></defs>
      <path d="M22 14h56v74H22z" fill="#000" opacity=".4" transform="translate(2 3)" filter="url(#ex-blur2)"/>
      <path d="M22 16h56v70H22z" fill="url(#ex-parch)" filter="url(#ex-mottle)"/>
      <g stroke="#4a2e18" stroke-width=".9" fill="none" opacity=".8">${lines}</g>
      <path d="M28 21h18" stroke="#8e2a1a" stroke-width="1.6"/>
      <rect x="18" y="8" width="64" height="9" rx="4.5" fill="url(#ex-roll)"/><ellipse cx="18" cy="12.5" rx="2" ry="4.5" fill="#5e4425"/><ellipse cx="82" cy="12.5" rx="2" ry="4.5" fill="#d9bd87"/>
      <rect x="18" y="84" width="64" height="9" rx="4.5" fill="url(#ex-roll)"/><ellipse cx="18" cy="88.5" rx="2" ry="4.5" fill="#5e4425"/><ellipse cx="82" cy="88.5" rx="2" ry="4.5" fill="#d9bd87"/>
      <path d="M60 82l-3 14 4-3 3 4 1-15z" fill="#7a1d14"/><circle cx="62" cy="80" r="6" fill="#9c2a1c" filter="url(#ex-emboss)"/>`;
  }

  // დალუქული თავი: ტილოს ქსოვილი ნაკეცებით
  function cloth() {
    return `<defs><linearGradient id="ex-cloth" x1="0" x2="1"><stop offset="0" stop-color="#4a3a2e"/><stop offset=".18" stop-color="#8b7560"/><stop offset=".3" stop-color="#5e4a3a"/><stop offset=".48" stop-color="#a08a72"/><stop offset=".62" stop-color="#6a5442"/><stop offset=".8" stop-color="#937c66"/><stop offset="1" stop-color="#3f3127"/></linearGradient></defs>
      <path d="M14 92 Q22 60 30 36 Q40 18 50 16 Q60 18 70 36 Q78 60 88 92 Q80 96 72 92 Q64 97 56 93 Q48 98 40 93 Q32 97 24 92 Q18 96 14 92Z" fill="url(#ex-cloth)" filter="url(#ex-grain)"/>
      <path d="M50 17 Q46 50 40 93M50 17 Q56 52 56 93M44 22 Q30 60 24 92M57 24 Q70 60 72 92" stroke="#2c221b" stroke-opacity=".35" stroke-width="1.2" fill="none"/>
      <ellipse cx="44" cy="30" rx="6" ry="9" fill="#fff" opacity=".12" filter="url(#ex-blur2)"/>`;
  }

  const ART = { flint, tablet, amphora, goblet, coin, cross, helmet, astrolabe, inkwell, radio, scroll };

  function info(chapterId) {
    const ex = CHAPTERS[chapterId];
    return ex && ART[ex.art] ? ex : FALLBACK;
  }

  // ვიტრინა: თბილი სინათლის სხივი (CSS), ნათება, მტვრის ნაწილაკები, კვარცხლბეკი, ნივთი
  function vitrine(chapterId, locked) {
    ensureDefs();
    const ex = info(chapterId);
    const box = document.createElement("div");
    box.className = "chapter-vitrine";
    box.setAttribute("aria-hidden", "true");
    const svg = document.createElementNS(NS, "svg");
    // მედალიონი (წრე): ჩანს ნივთი და კვარცხლბეკის ზედაპირი
    svg.setAttribute("viewBox", "8 30 84 92");
    svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
    svg.setAttribute("focusable", "false");
    let motes = "";
    for (let k = 0; k < (locked ? 3 : 7); k++) {
      motes += `<circle class="vit-mote" cx="${30 + ((k * 37) % 42)}" cy="${60 + ((k * 29) % 55)}" r="${(0.5 + (k % 3) * 0.3).toFixed(1)}"/>`;
    }
    const obj = locked
      ? `<g transform="translate(10 40) scale(.8)">${cloth()}</g>`
      : `<g transform="translate(14 ${42 + (DY[ex.art] || 0)}) scale(.72)">${ART[ex.art]()}</g>`;
    svg.innerHTML =
      (locked ? "" : '<circle class="vit-glow" cx="50" cy="82" r="38" fill="url(#ex-glow)"/>') +
      motes +
      '<ellipse cx="50" cy="119" rx="34" ry="5" fill="#000" opacity=".55"/>' +
      '<path class="vit-plinth" d="M22 117h56v33H22z"/><path class="vit-plinth-side" d="M62 117h16v33H62z"/>' +
      '<path d="M22 117h56v3H22z" fill="#ffe0a6" opacity=".7"/><ellipse cx="50" cy="117.5" rx="22" ry="2.4" fill="#ffd38a" opacity=".55"/>' +
      `<g class="vit-obj">${obj}</g>` +
      '<path d="M86 6 L74 150" stroke="#fff" stroke-opacity=".07" stroke-width="5"/>';
    box.append(svg);
    return box;
  }

  // თავის გახსნისას - ექსპონატი ხელახლა „გამოჩნდება“
  function reveal(box) {
    if (!box) return;
    box.classList.remove("is-revealing");
    void box.getBoundingClientRect();
    box.classList.add("is-revealing");
  }

  window.IMS_EXHIBITS = { info, vitrine, reveal };
})();
