/* ==========================================================
   Edubba - „ტესტის შედგენა“ (teacher-tests.html)
   ----------------------------------------------------------
   მარცხნივ - კლასი, გაკვეთილები, კითხვების რაოდენობა; მარჯვნივ - ფურცელი, როგორც დაიბეჭდება.
   კითხვის შეცვლა ან ამოღება - კითხვის ქვეშ. „ბეჭდვა“: ვარიანტები და პასუხების ფურცელი, ცალ-ცალკე გვერდებზე
   (დიალოგში PDF-ად შენახვაც შეიძლება). შენახული ტესტები - IMS_TEACHER.save. ფურცელი - js/test-paper.js.
   ========================================================== */
(function () {
  "use strict";

  const tc = window.IMS_TEACHER;
  if (!tc.isTeacher) return;
  const { createEl, shuffle, confirmAction, dayLabel } = window.IMS_UTILS;
  const data = window.IMS_DATA;
  const paper = window.IMS_TEST_PAPER;
  const $ = (id) => document.getElementById(id);
  const DEFAULTS = { choice: 6, fill: 2, truefalse: 3, match: 1, open: 0 };
  const TITLE_MAX = 80;

  let courseId = tc.courseId();
  let lessonIds = new Set();
  let counts = Object.assign({}, DEFAULTS);
  let test = null;      // გახსნილი ტესტი
  let saved = true;
  let tab = "0";        // "0" | "1" | "key"

  const course = () => data.getCourse(courseId);
  const pool = () => paper.pool(course(), lessonIds);

  /* ---------- პარამეტრები ---------- */

  function renderCounts() {
    const items = pool();
    $("testCounts").replaceChildren(...paper.TYPES.map((type) => {
      const have = items.filter((x) => x.type === type.id).length;
      if (type.id === "open" && !have) return null;
      const row = createEl("label", "tc-count");
      const text = createEl("span", "", type.label);
      text.append(createEl("small", "", "არის " + have));
      const input = createEl("input", "tc-input");
      input.type = "number";
      input.min = "0";
      input.max = String(have);
      input.value = String(Math.min(counts[type.id], have));
      input.disabled = !have;
      input.addEventListener("input", () => {
        counts[type.id] = Math.max(0, Math.min(have, Math.floor(Number(input.value)) || 0));
        renderReady();
      });
      input.addEventListener("blur", () => { input.value = String(Math.min(counts[type.id], have)); });
      row.append(text, input);
      return row;
    }).filter(Boolean));
    renderReady();
  }

  function planned() {
    const items = pool();
    return paper.TYPES.reduce((sum, t) => sum + Math.min(counts[t.id], items.filter((x) => x.type === t.id).length), 0);
  }

  function renderReady() {
    const n = planned();
    $("testBuild").disabled = !n;
    $("testReady").textContent = !lessonIds.size ? "აირჩიე ერთი გაკვეთილი მაინც." : n ? "ტესტში იქნება " + n + " კითხვა." : "მიუთითე, რამდენი კითხვა გინდა.";
  }

  function renderSettings() {
    window.IMS_LESSON_PICKER.render($("testLessons"), course(), lessonIds, renderCounts);
    renderCounts();
  }

  function defaultTitle() {
    const picked = course().lessons.filter((l) => lessonIds.has(l.id));
    if (picked.length === 1) return picked[0].title;
    const chapter = course().chapters.find((ch) => picked.every((l) => ch.lessons.includes(l)));
    return chapter ? chapter.title : "შემაჯამებელი ტესტი";
  }

  /* ---------- ფურცელი ---------- */

  function toolsFor(item) {
    const box = createEl("div", "tc-task__tools");
    const swap = createEl("button", "tc-link", "სხვა კითხვა");
    swap.type = "button";
    const used = paper.resolve(test);
    const others = paper.pool(data.getCourse(test.course), new Set(test.lessons))
      .filter((x) => x.type === item.type && !used.some((u) => paper.sameItem(u, x)));
    swap.disabled = !others.length;
    swap.hidden = !others.length;
    swap.addEventListener("click", () => {
      const next = shuffle(others)[0];
      change((t) => { t.items = t.items.map((x) => (paper.sameItem(x, item) ? { l: next.l, i: next.i, q: next.q } : x)); });
    });
    const drop = createEl("button", "tc-link tc-link--bad", "ამოღება");
    drop.type = "button";
    drop.addEventListener("click", () => change((t) => { t.items = t.items.filter((x) => !paper.sameItem(x, item)); }));
    box.append(swap, drop);
    return box;
  }

  function change(apply) {
    apply(test);
    saved = false;
    renderSheet();
  }

  function renderSheet() {
    const ready = Boolean(test && test.items.length);
    $("testEmpty").hidden = ready;
    $("testPreview").hidden = !ready;
    if (!ready) return;
    if (tab === "1" && test.variants < 2) tab = "0";
    [["sheetA", "0"], ["sheetB", "1"], ["sheetKey", "key"]].forEach(([id, value]) => $(id).setAttribute("aria-pressed", String(tab === value)));
    $("sheetA").textContent = test.variants > 1 ? "I ვარიანტი" : "ტესტი";
    $("sheetB").hidden = test.variants < 2;
    $("testSave").textContent = saved ? "შენახულია" : "შენახვა";
    $("testSave").disabled = saved;
    $("testSheet").replaceChildren(tab === "key" ? paper.key(test) : paper.sheet(test, Number(tab), toolsFor));
  }

  function build() {
    const items = paper.pick(pool(), counts).map((x) => ({ l: x.l, i: x.i, q: x.q }));
    test = {
      id: "t" + Date.now().toString(36),
      title: $("testTitle").value.trim().slice(0, TITLE_MAX) || defaultTitle(),
      course: courseId,
      lessons: Array.from(lessonIds),
      items: items,
      variants: $("testVariants").checked ? 2 : 1,
      seed: Math.floor(Math.random() * 1e9),
      at: window.IMS_STORE.todayKey(),
    };
    tab = "0";
    saved = false;
    renderSheet();
    $("testPreview").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function save() {
    tc.save((mine) => { mine.tests = mine.tests.filter((t) => t.id !== test.id).concat(test); });
    saved = true;
    renderSheet();
    renderSaved();
  }

  function print() {
    if (!saved) save();
    const box = $("testPrint");
    box.replaceChildren(...Array.from({ length: test.variants }, (_, k) => paper.sheet(test, k)), paper.key(test));
    window.print();
  }

  /* ---------- შენახული ტესტები ---------- */

  function open(t) {
    courseId = t.course;
    lessonIds = new Set(t.lessons);
    return data.load([courseId]).then(() => {
      test = Object.assign({}, t, { items: t.items.slice() });
      saved = true;
      tab = "0";
      $("testCourse").value = courseId;
      $("testTitle").value = t.title;
      $("testVariants").checked = t.variants > 1;
      renderSettings();
      renderSheet();
    }, data.showLoadError);
  }

  function renderSaved() {
    const tests = tc.load().tests.slice().reverse();
    $("savedPanel").hidden = !tests.length;
    $("savedList").replaceChildren(...tests.map((t) => {
      const li = createEl("li", "tc-item");
      const row = createEl("div", "tc-item__row");
      const text = createEl("div", "tc-item__text");
      text.append(createEl("span", "tc-item__title", t.title), createEl("span", "tc-item__meta",
        data.getCourse(t.course).title + " · " + t.items.length + " კითხვა · " + dayLabel(new Date(t.at + "T00:00:00"))));
      const openBtn = createEl("button", "tc-link", "გახსნა");
      openBtn.type = "button";
      openBtn.addEventListener("click", () => { open(t).then(() => window.scrollTo({ top: 0, behavior: "smooth" })); });
      const drop = createEl("button", "tc-link tc-link--bad", "წაშლა");
      drop.type = "button";
      drop.addEventListener("click", () => {
        confirmAction({ title: "წავშალოთ ტესტი?", text: "„" + t.title + "“ შენახულებიდან წაიშლება.", ok: "დიახ, წავშალოთ", cancel: "არა" }).then((ok) => {
          if (!ok) return;
          tc.save((mine) => { mine.tests = mine.tests.filter((x) => x.id !== t.id); });
          if (test && test.id === t.id) saved = false;
          renderSheet();
          renderSaved();
        });
      });
      row.append(text, openBtn, drop);
      li.append(row);
      return li;
    }));
  }

  /* ---------- მოვლენები ---------- */

  function loadCourse() {
    return data.load([courseId]).then(() => {
      const lesson = tc.lessonIn(course()) || course().lessons[0];
      lessonIds = new Set([lesson.id]);
      renderSettings();
    }, data.showLoadError);
  }

  tc.fillCourses($("testCourse"), courseId, (id) => {
    courseId = id;
    tc.setScope(id, "");
    window.history.replaceState(null, "", "teacher-tests.html");
    loadCourse();
  });
  $("testForm").addEventListener("submit", (e) => { e.preventDefault(); build(); });
  $("testVariants").addEventListener("change", (e) => { if (test) change((t) => { t.variants = e.target.checked ? 2 : 1; }); });
  $("testTitle").addEventListener("input", (e) => { if (test && e.target.value.trim()) change((t) => { t.title = e.target.value.trim().slice(0, TITLE_MAX); }); });
  [["sheetA", "0"], ["sheetB", "1"], ["sheetKey", "key"]].forEach(([id, value]) => $(id).addEventListener("click", () => { tab = value; renderSheet(); }));
  $("testSave").addEventListener("click", save);
  $("testPrintBtn").addEventListener("click", print);

  renderSaved();
  const asked = tc.load().tests.find((t) => t.id === new URLSearchParams(window.location.search).get("test"));
  if (asked && data.getCourse(asked.course)) open(asked);
  else loadCourse().then(renderSheet);
})();
