/* ==========================================================
   Edubba - „ტესტის შედგენა“ (teacher-tests.html)
   ----------------------------------------------------------
   მარცხნივ - კლასი, გაკვეთილები, კითხვების რაოდენობა; მარჯვნივ - ფურცელი, როგორც დაიბეჭდება.
   კითხვის შეცვლა ან ამოღება - კითხვის ქვეშ. „ბეჭდვა“: ვარიანტები და პასუხების ფურცელი, ცალ-ცალკე გვერდებზე
   (დიალოგში PDF-ად შენახვაც შეიძლება). „საკუთარი კითხვა“ ემატება ტესტს ჩვენებთან ერთად; „მიეცი კლასს“ - ტესტი აპში,
   დავალებად (js/classroom.js, kind: "quiz"). შენახული ტესტები - IMS_TEACHER.save. ფურცელი - js/test-paper.js.
   ========================================================== */
(function () {
  "use strict";

  const tc = window.IMS_TEACHER;
  if (!tc.isTeacher) return;
  const { createEl, shuffle, confirmAction, dayLabel } = window.IMS_UTILS;
  const data = window.IMS_DATA;
  const paper = window.IMS_TEST_PAPER;
  const room = window.IMS_CLASSROOM;
  const view = window.IMS_CLASS_VIEW;
  const { sameItem } = data;
  const { LETTERS } = window.IMS_LESSON_VIEW;
  const $ = (id) => document.getElementById(id);
  const DEFAULTS = { choice: 6, fill: 2, truefalse: 3, match: 1, open: 0 };
  const TITLE_MAX = 80;
  const QUESTION_MAX = 300;
  const OPTION_MAX = 120;
  const OPTIONS = 4;
  const GIVE_DAYS = 7;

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
    const drop = view.button("tc-link tc-link--bad", "ამოღება", () => change((t) => { t.items = t.items.filter((x) => !sameItem(x, item)); }));
    if (item.own) {
      box.append(createEl("span", "tc-own-mark", "შენი კითხვა"), view.button("tc-link", "შეცვლა", () => ownDialog(item.own)), drop);
      return box;
    }
    const swap = createEl("button", "tc-link", "სხვა კითხვა");
    swap.type = "button";
    const used = paper.resolve(test);
    const others = paper.pool(data.getCourse(test.course), new Set(test.lessons))
      .filter((x) => x.type === item.type && !used.some((u) => sameItem(u, x)));
    swap.disabled = !others.length;
    swap.hidden = !others.length;
    swap.addEventListener("click", () => {
      const next = shuffle(others)[0];
      change((t) => { t.items = t.items.map((x) => (sameItem(x, item) ? { l: next.l, i: next.i, q: next.q } : x)); });
    });
    box.append(swap, drop);
    return box;
  }

  /** საკუთარი კითხვის ფანჯარა: own - შესაცვლელი კითხვა ან undefined. */
  function ownDialog(own) {
    let type = own ? own.type : "choice";
    let right = !own ? 0 : own.type === "choice" ? own.answer : own.answer ? 0 : 1;
    const seg = createEl("div", "tc-seg");
    seg.setAttribute("role", "group");
    seg.setAttribute("aria-label", "ტიპი");
    const text = createEl("textarea", "tc-input tc-area tc-area--sm");
    text.rows = 3;
    text.maxLength = QUESTION_MAX;
    text.value = own ? own.question || own.statement : "";
    const inputs = Array.from({ length: OPTIONS }, (_, i) => {
      const input = createEl("input", "tc-input");
      input.type = "text";
      input.maxLength = OPTION_MAX;
      input.autocomplete = "off";
      input.value = (own && own.options && own.options[i]) || "";
      input.setAttribute("aria-label", "ვარიანტი " + LETTERS[i]);
      return input;
    });
    const answers = createEl("fieldset", "tc-field tc-own-answers");
    const error = createEl("p", "tc-error");
    error.setAttribute("role", "alert");
    error.hidden = true;

    const draw = () => {
      Array.from(seg.children).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.type === type)));
      const list = type === "choice" ? inputs : window.IMS_TEST_REVIEW.TRUE_FALSE.map((label) => createEl("span", "", label));
      if (right >= list.length) right = 0;
      answers.replaceChildren(createEl("legend", "tc-field__label", "მონიშნე სწორი პასუხი"), ...list.map((node, i) => {
        const row = createEl(type === "choice" ? "div" : "label", "tc-own-answer");
        const radio = createEl("input");
        radio.type = "radio";
        radio.name = "right";
        radio.checked = i === right;
        if (type === "choice") radio.setAttribute("aria-label", "სწორია " + LETTERS[i]);
        radio.addEventListener("change", () => { right = i; });
        row.append(radio, node);
        return row;
      }));
    };
    [["choice", "ოთხი ვარიანტით"], ["truefalse", "სწორია თუ მცდარი"]].forEach(([id, label]) => {
      const b = view.button("tc-seg__btn", label, () => { type = id; draw(); });
      b.dataset.type = id;
      seg.append(b);
    });
    draw();

    const read = () => {
      const question = text.value.trim();
      const id = own ? own.id : "o" + Date.now().toString(36);
      if (!question) return null;
      if (type === "truefalse") return { id: id, type: type, statement: question, answer: right === 0 };
      const filled = inputs.map((x, i) => ({ text: x.value.trim(), right: i === right })).filter((x) => x.text);
      const answer = filled.findIndex((x) => x.right);
      return filled.length > 1 && answer !== -1 ? { id: id, type: type, question: question, options: filled.map((x) => x.text), answer: answer } : null;
    };
    view.openDialog("საკუთარი კითხვა", [seg, view.field("კითხვა", text), answers, error], own ? "შენახვა" : "დამატება", () => {
      const next = read();
      if (!next) {
        error.textContent = text.value.trim() ? "შეავსე პასუხები და მონიშნე სწორი." : "დაწერე კითხვა.";
        error.hidden = false;
        (text.value.trim() ? inputs.find((x) => !x.value.trim()) || inputs[0] : text).focus();
        return false;
      }
      if (tab === "key") tab = "0";
      change((t) => { t.items = own ? t.items.map((x) => (sameItem(x, { own: own }) ? { own: next } : x)) : t.items.concat({ own: next }); });
      const marks = document.querySelectorAll("#testSheet .tc-task--own");
      if (!own && marks.length) Array.from(marks).find((n) => n.textContent.includes(next.question || next.statement)).scrollIntoView({ behavior: "smooth", block: "center" });
      return true;
    });
    text.focus();
  }

  /** ტესტი აპში: კლასი და ვადა → დავალება (ტესტის ასლი - შემდეგი ცვლილება მიცემულს არ ეხება). */
  function give() {
    const classes = room.list(tc.profile.email).filter((c) => data.gradeOf(c.course) === data.gradeOf(test.course));
    if (!classes.length) {
      const link = createEl("a", "ex-btn", "კლასის შექმნა");
      link.href = "teacher-classes.html";
      view.openDialog("ტესტის მიცემა", [createEl("p", "tc-muted", "ამ კლასისთვის ჯგუფი ჯერ არ გაქვს."), link]);
      return;
    }
    if (!saved) save();
    view.giveDialog({
      title: "ტესტის მიცემა", classes: classes, days: GIVE_DAYS, action: "მიცემა",
      onGive: (cls, due) => {
        room.addTask(cls.code, { kind: "quiz", quiz: room.quizFrom(test), due: due });
        view.given(cls);
      },
    });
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
    $("testGive").disabled = !room.quizFrom(test).items.length;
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
  $("testOwn").addEventListener("click", () => ownDialog());
  $("testGive").addEventListener("click", give);

  renderSaved();
  const asked = tc.load().tests.find((t) => t.id === new URLSearchParams(window.location.search).get("test"));
  if (asked && data.getCourse(asked.course)) open(asked);
  else loadCourse().then(renderSheet);
})();
