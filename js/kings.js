/* ==========================================================
   ისტორიის სამყარო - მეფეების გენეალოგიური ხე (kings.html)
   ----------------------------------------------------------
   - მონაცემები: js/kings-data.js (IMS_KINGS.TREES)
   - ხე ზემოდან ქვემოთ: თაობა = რიგი, ვაზის ღერო მშობლიდან შვილისკენ (SVG, შუაში ფოთლები);
     რიგში მარტო მეფე ზიგზაგად (მარცხნივ/მარჯვნივ), საუკუნის შეცვლისას - საუკუნის ზოლი
   - იერი - „მატიანე მინანქრის ფერებით“: სახელის საწყისი ასო ასომთავრულით, მედალიონი,
     მეფობის ხანგრძლივობის ზოლი (SVG); ფერები --kt-* (ნათელი - ეტრატი, ბნელი - ლაჟვარდი)
   - მეფეზე დაჭერა → ინფორმაცია (ფართოზე მარჯვნივ, ვიწროზე ქვემოდან ამოდის):
     ფაქტი, მამა/დედა, მემკვიდრეები, ძმა/და, ბმული გაკვეთილზე
   - გაკვეთილის ბმული: გახსნილი გაკვეთილი → lesson.html, დახურული → ბილიკი
     (იგივე წესი, რაც lesson.js-ში: გავლილი ან ბილიკის შემდეგი)
   - ავატარი - სტილიზებული ფრესკა, ფერები კლასებით (css/kings.css, --kt-*)
   ტექსტი DOM-ში მხოლოდ textContent-ით.
   ========================================================== */

(function () {
  "use strict";

  if (!window.IMS_STORE.requireAuth()) return;

  const { createEl, toRoman } = window.IMS_UTILS;
  const store = window.IMS_STORE;
  const data = window.IMS_DATA;
  const TREES = window.IMS_KINGS.TREES;
  const NS = "http://www.w3.org/2000/svg";
  const $ = (id) => document.getElementById(id);

  const treeBox = $("tree");
  const lines = $("treeLines");
  let tree = TREES[0];
  let byId = {};
  let selected = null;

  /* ---------- ავატარი (ფრესკა) ---------- */

  function svgEl(name, attrs, parent) {
    const node = document.createElementNS(NS, name);
    Object.keys(attrs).forEach((k) => node.setAttribute(k, attrs[k]));
    parent.append(node);
    return node;
  }

  function avatar(k) {
    const L = k.look || {};
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "12 14 76 98");
    svg.setAttribute("class", "kt-ava kt-ava--" + (L.robe || "red"));
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");

    svgEl("rect", { class: "kt-ava__bg", x: 0, y: 0, width: 100, height: 120 }, svg);
    const grey = L.beard === "grey";
    // თმა სახის უკან ან დედოფლის თავსაბურავი
    if (k.queen) svgEl("path", { class: "kt-ava__veil", d: "M31 78 Q28 34 50 32 Q72 34 69 78 Z" }, svg);
    else svgEl("path", { class: "kt-ava__hair" + (grey ? " is-grey" : ""), d: "M37 66 Q34 36 50 35 Q66 36 63 66 Q60 58 60 50 L40 50 Q40 58 37 66 Z" }, svg);
    // სახე
    svgEl("ellipse", { class: "kt-ava__face", cx: 50, cy: 51, rx: 10.5, ry: 13.5 }, svg);
    svgEl("ellipse", { class: "kt-ava__cheek", cx: 44, cy: 55, rx: 2.6, ry: 1.8 }, svg);
    svgEl("ellipse", { class: "kt-ava__cheek", cx: 56, cy: 55, rx: 2.6, ry: 1.8 }, svg);
    svgEl("path", { class: "kt-ava__brow", d: "M40.8 45 Q45 42.4 49 44.6 L49.2 54.5 Q50 56.2 52 55.4 M51 44.6 Q55 42.4 59.2 45" }, svg);
    [45, 55].forEach((cx) => {
      svgEl("path", { class: "kt-ava__eye", d: `M${cx - 4.2} 49.2 Q${cx} 45.8 ${cx + 4.2} 49.2 Q${cx} 52 ${cx - 4.2} 49.2 Z` }, svg);
      svgEl("circle", { class: "kt-ava__pupil", cx, cy: 49, r: 1.75 }, svg);
      svgEl("circle", { class: "kt-ava__glint", cx: cx + 0.6, cy: 48.4, r: 0.45 }, svg);
    });
    svgEl("path", { class: "kt-ava__mouth", d: "M47.6 59.2 H52.4" }, svg);
    if (L.beard === "short" || L.beard === "long" || grey) {
      const d = L.beard === "short"
        ? "M40 53 Q40.5 65 50 67.5 Q59.5 65 60 53 Q58 61 54 61.5 Q50 60.6 46 61.5 Q42 61 40 53 Z"
        : "M40 53 Q40 68 50 77 Q60 68 60 53 Q58 61 54 61.5 Q50 60.6 46 61.5 Q42 61 40 53 Z";
      svgEl("path", { class: "kt-ava__hair" + (grey ? " is-grey" : ""), d }, svg);
      svgEl("path", { class: "kt-ava__moustache" + (grey ? " is-grey" : ""), d: "M45.5 58 Q50 56.4 54.5 58" }, svg);
    }
    // სამოსი
    svgEl("path", { class: "kt-ava__robe", d: "M18 112 Q20 74 50 70 Q80 74 82 112 Z" }, svg);
    svgEl("path", { class: "kt-ava__gold", d: "M44 72 L50 112 L56 72 Z" }, svg);
    svgEl("path", { class: "kt-ava__collar", d: "M30 84 Q50 92 70 84" }, svg);
    [[36, 87.5], [50, 91], [64, 87.5]].forEach(([cx, cy]) => svgEl("circle", { class: "kt-ava__pearl", cx, cy, r: 1.8 }, svg));
    if (L.item === "sword") {
      svgEl("path", { class: "kt-ava__blade", d: "M76 66 V104" }, svg);
      svgEl("path", { class: "kt-ava__hilt", d: "M70 70 H82" }, svg);
      svgEl("circle", { class: "kt-ava__gem-gold", cx: 76, cy: 64, r: 2.5 }, svg);
    }
    if (L.item === "scroll") {
      svgEl("rect", { class: "kt-ava__scroll", x: 17, y: 82, width: 16, height: 22, rx: 2 }, svg);
      svgEl("path", { class: "kt-ava__scroll-lines", d: "M20 89 h10 M20 94 h10 M20 99 h7" }, svg);
    }
    // გვირგვინი - ყველას ერთნაირი, ღია სამკბილა
    const x = 50, y = 24, w = 23, h = w * 0.62;
    svgEl("path", {
      class: "kt-ava__crown",
      d: `M${x - w / 2} ${y + h} L${x - w / 2} ${y + h * 0.25} L${x - w / 4} ${y + h * 0.6} L${x} ${y} L${x + w / 4} ${y + h * 0.6} L${x + w / 2} ${y + h * 0.25} L${x + w / 2} ${y + h} Z`,
    }, svg);
    [[x - w / 2, y + h * 0.25], [x, y], [x + w / 2, y + h * 0.25]].forEach(([cx, cy]) => svgEl("circle", { class: "kt-ava__ruby", cx, cy, r: w * 0.07 }, svg));
    return svg;
  }

  /* ---------- გაკვეთილზე წვდომა ---------- */

  function lessonOpen(k) {
    if (store.isAuthor()) return true;
    const course = data.getCourse(k.course);
    if (!course || !course.loaded) return false;
    const done = new Set(store.loadProfile().completedLessons);
    if (done.has(k.lesson)) return true;
    const ids = course.lessons.map((l) => l.id);
    const first = ids.findIndex((id) => !done.has(id));
    return first !== -1 && ids.indexOf(k.lesson) <= first;
  }

  function lessonHref(k) {
    return store.URLS.lesson + "?" + new URLSearchParams({ course: k.course, lesson: k.lesson }).toString();
  }

  /* ---------- ხე ---------- */

  const childrenOf = (id) => tree.rulers.filter((k) => k.parent === id);
  const fullName = (k) => k.name + (k.epithet ? " " + k.epithet : "");

  /** მხედრული → ასომთავრული (მხოლოდ საწყისი ასოსთვის; U+10D0–10F5 → U+10A0–10C5) */
  function asom(ch) {
    const c = ch.codePointAt(0);
    return c >= 0x10d0 && c <= 0x10f5 ? String.fromCodePoint(c - 0x30) : ch;
  }

  /** სახელი ასომთავრული საწყისით: ეკრანის მკითხველი სრულ სახელს კითხულობს */
  function capName(parent, text) {
    parent.textContent = "";
    parent.setAttribute("aria-label", text);
    parent.append(createEl("span", "kt-cap", asom(text[0])), document.createTextNode(text.slice(1)));
  }

  function reign(k) {
    const [from, to] = k.years.split("–").map(Number);
    return { from, len: to ? to - from : 0 };
  }

  const century = (year) => Math.floor((year - 1) / 100) + 1;

  /** მეფობის ხანგრძლივობა - წერტილოვანი ზოლი, შევსება სიგრძით (SVG - inline სტილის გარეშე) */
  function reignBar(k) {
    const len = reign(k).len;
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "kt-node__bar");
    svg.setAttribute("viewBox", "0 0 100 4");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svgEl("title", {}, svg).textContent = len < 1 ? "მეფობდა 1 წელზე ნაკლებ ხანს" : "მეფობდა " + len + " წელი";
    svgEl("path", { class: "kt-node__bar-track", d: "M0 2 H100" }, svg);
    svgEl("rect", { class: "kt-node__bar-fill", x: 0, y: 0, height: 4, width: Math.min(100, Math.max(2, len * 2.2)) }, svg);
    return svg;
  }

  function renderTabs() {
    const tabs = $("treeTabs");
    tabs.textContent = "";
    TREES.forEach((t) => {
      const b = createEl("button", "kt__tab" + (t === tree ? " is-on" : ""), t.title);
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(t === tree));
      b.addEventListener("click", () => {
        tree = t;
        closeInfo();
        renderTabs();
        renderTree();
      });
      tabs.append(b);
    });
    const soon = createEl("button", "kt__tab", "სამი სამეფო · მალე");
    soon.type = "button";
    soon.disabled = true;
    tabs.append(soon);
  }

  function renderTree() {
    byId = {};
    tree.rulers.forEach((k) => { byId[k.id] = k; });
    treeBox.querySelectorAll(".kt-row, .kt-century").forEach((r) => r.remove());
    const rows = Math.max.apply(null, tree.rulers.map((k) => k.row)) + 1;
    let lastCentury = 0;
    for (let r = 0; r < rows; r += 1) {
      const list = tree.rulers.filter((k) => k.row === r);
      if (!list.length) continue;
      const c = century(Math.min.apply(null, list.map((k) => reign(k).from)));
      if (c !== lastCentury) {
        const mark = createEl("div", "kt-century");
        mark.append(createEl("span", "kt-century__label", toRoman(c) + " საუკუნე"));
        treeBox.append(mark);
        lastCentury = c;
      }
      // მარტო მეფე რიგში - ზიგზაგი (ვაზის ღერო ირხევა)
      const row = createEl("div", "kt-row" + (list.length === 1 ? (r % 2 ? " is-right" : " is-left") : ""));
      list.forEach((k) => row.append(node(k)));
      treeBox.append(row);
    }
    requestAnimationFrame(drawLines);
  }

  function node(k) {
    const b = createEl("button", "kt-node");
    b.type = "button";
    b.dataset.id = k.id;
    b.setAttribute("aria-label", fullName(k) + ", " + k.years);
    const ava = createEl("span", "kt-node__ava");
    ava.append(avatar(k));
    const text = createEl("span", "kt-node__text");
    const name = createEl("span", "kt-node__name");
    capName(name, fullName(k));
    text.append(name, createEl("span", "kt-node__years", k.years), reignBar(k));
    b.append(ava, text);
    b.addEventListener("click", () => select(k.id));
    return b;
  }

  // ფართოზე სახელი მედალიონის გვერდითაა - ღერო მედალიონიდან; ვიწროზე სახელი ქვემოთაა - მთელი ბლოკის ქვემოდან
  const sideName = window.matchMedia("(min-width: 601px)");

  function point(id, edge) {
    const btn = treeBox.querySelector('.kt-node[data-id="' + id + '"]');
    const el = edge === "top" || sideName.matches ? btn.querySelector(".kt-node__ava") : btn;
    const box = treeBox.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    return { x: r.left - box.left + r.width / 2, y: (edge === "top" ? r.top : r.bottom) - box.top };
  }

  function drawLines() {
    lines.replaceChildren();
    lines.setAttribute("width", treeBox.clientWidth);
    lines.setAttribute("height", treeBox.clientHeight);
    tree.rulers.filter((k) => k.parent).forEach((k) => {
      const a = point(k.parent, "bottom");
      const b = point(k.id, "top");
      const mid = a.y + (b.y - a.y) / 2;
      const hot = selected === k.id || selected === k.parent;
      const g = svgEl("g", { class: "kt-line" + (hot ? " is-hot" : "") }, lines);
      svgEl("path", { class: "kt-line__stem", d: `M${a.x} ${a.y} C${a.x} ${mid}, ${b.x} ${mid}, ${b.x} ${b.y}` }, g);
      // ორი ფოთოლი ღეროს შუაში
      const mx = (a.x + b.x) / 2;
      svgEl("path", { class: "kt-leaf", d: `M${mx} ${mid} q7 -9 15 -4 q-6 9 -15 4 Z` }, g);
      svgEl("path", { class: "kt-leaf", d: `M${mx} ${mid} q-7 -9 -15 -4 q6 9 15 4 Z` }, g);
    });
  }

  /* ---------- ინფორმაცია ---------- */

  function select(id) {
    const k = byId[id];
    if (!k) return;
    selected = id;
    const kin = new Set([k.parent].concat(childrenOf(id).map((c) => c.id)));
    treeBox.classList.add("has-pick");
    treeBox.querySelectorAll(".kt-node").forEach((n) => {
      n.classList.toggle("is-pick", n.dataset.id === id);
      n.classList.toggle("is-kin", kin.has(n.dataset.id));
    });
    drawLines();

    $("infoAva").replaceChildren(avatar(k));
    capName($("infoName"), fullName(k));
    $("infoYears").textContent = "მეფობდა " + k.years;
    $("infoFact").textContent = k.fact;
    const dl = $("infoKin");
    dl.replaceChildren();
    if (k.parent) addKin(dl, byId[k.parent].queen ? "დედა" : "მამა", [byId[k.parent]]);
    const kids = childrenOf(id);
    if (kids.length) addKin(dl, kids.length > 1 ? "მემკვიდრეები" : "მემკვიდრე", kids);
    const sibs = k.parent ? childrenOf(k.parent).filter((c) => c.id !== id) : [];
    if (sibs.length) addKin(dl, sibs[0].queen ? "და" : "ძმა", sibs);

    const open = lessonOpen(k);
    const go = $("infoGo");
    go.href = open ? lessonHref(k) : store.URLS.dashboard + "?course=" + encodeURIComponent(k.course);
    $("infoGoText").textContent = open ? "გაკვეთილზე" : "ბილიკზე";
    go.classList.toggle("rd-link--muted", !open);
    // სხვა კლასის გაკვეთილი ბილიკზე არ ჩანს - ბმული იმალება
    const mine = data.myCourses().some((c) => c.id === k.course);
    go.hidden = !open && !mine;
    $("infoLock").hidden = open || !mine;
    $("infoHint").hidden = true;
    $("infoBody").hidden = false;
    document.body.classList.add("is-info-open");
  }

  function addKin(dl, label, list) {
    const dd = createEl("dd");
    list.forEach((p) => {
      const chip = createEl("button", "kt-chip", fullName(p));
      chip.type = "button";
      chip.addEventListener("click", () => {
        select(p.id);
        const n = treeBox.querySelector('.kt-node[data-id="' + p.id + '"]');
        if (n) n.scrollIntoView({ block: "nearest", behavior: "smooth" });
      });
      dd.append(chip);
    });
    dl.append(createEl("dt", "", label), dd);
  }

  function closeInfo() {
    selected = null;
    document.body.classList.remove("is-info-open");
    treeBox.classList.remove("has-pick");
    treeBox.querySelectorAll(".kt-node").forEach((n) => n.classList.remove("is-pick", "is-kin"));
    $("infoHint").hidden = false;
    $("infoBody").hidden = true;
    drawLines();
  }

  store.bindThemeToggle($("themeToggle"));
  window.IMS_SIDE.mountDrawer("crown"); // ტელეფონის ბურგერი
  $("infoClose").addEventListener("click", closeInfo);
  $("scrim").addEventListener("click", closeInfo);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && selected) closeInfo();
  });
  window.addEventListener("resize", drawLines);
  renderTabs();
  renderTree();

  // გაკვეთილების რიგი - ბმულისთვის („გახსნილია?“); თუ არჩეულია, თავიდან ვამოწმებთ
  const courses = Array.from(new Set(TREES.flatMap((t) => t.rulers.map((k) => k.course))));
  data.load(courses).then(() => {
    if (selected) select(selected);
  }).catch(() => {});
})();
