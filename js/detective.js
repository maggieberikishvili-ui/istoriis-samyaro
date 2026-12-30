/* ==========================================================
   ისტორიის სამყარო - „დროში მოგზაურის დეტექტივი“ (მასწავლებლის რეჟიმი)
   ----------------------------------------------------------
   საქმეები - js/detective-data.js, დოკუმენტი - js/detective-board.js;
   ორივე საერთოა მოსწავლის თამაშთან (js/detective-game.js).
   მასწავლებელი ირჩევს საქმეს, კლასი მსჯელობს, მასწავლებელი ნიშნავს
   საეჭვო დეტალებს და აჭერს „შემოწმებას“. ანგარიში და XP არ არის.
   კლავიატურა: Enter - შემოწმება / შემდეგი საქმე.
   ========================================================== */

window.IMS_DATA.loadAll().then(function () {
  "use strict";

  const { iconText, toggleFullscreen, confirmAction } = window.IMS_UTILS;
  const detective = window.IMS_DETECTIVE;
  const boardApi = window.IMS_DETECTIVE_BOARD;
  const start = window.IMS_GAME_START; // თემა და საქმეების სია - js/game-start.js
  const store = window.IMS_STORE;

  const $ = (id) => document.getElementById(id);
  const el = {
    setup: $("setup"),
    caseList: $("caseList"),
    play: $("play"),
    counter: $("dcCounter"),
    lesson: $("dcLesson"),
    task: $("dcTask"),
    doc: $("dcDoc"),
    evidence: $("dcEvidence"),
    listBtn: $("listBtn"),
    mainBtn: $("mainBtn"),
    fullscreenBtn: $("fullscreenBtn"),
    exitBtn: $("exitBtn"),
  };

  /* ---------- პარამეტრები ---------- */

  /** ამ გაკვეთილების საქმეები - გაკვეთილების რიგით. */
  function casesIn(lessons, course) {
    const order = lessons.map((l) => l.id);
    return detective.forCourse(course.id)
      .filter((c) => order.includes(c.lesson))
      .sort((a, b) => order.indexOf(a.lesson) - order.indexOf(b.lesson));
  }

  const material = start.material({
    unit: "საქმე",
    count: (lessons, course) => casesIn(lessons, course).length,
    enough: (lessons, course) => casesIn(lessons, course).length > 0,
    wholeCourse: true,
    onChange: renderCases,
  });

  function casesInScope() {
    return casesIn(material.lessons(), material.course());
  }

  function lessonTitle(id) {
    const lesson = material.course().lessons.find((l) => l.id === id);
    return lesson ? lesson.title : id;
  }

  function renderCases() {
    start.items(el.caseList, casesInScope().map((c, i) => ({
      title: c.title, meta: lessonTitle(c.lesson), onPick: () => openCase(i),
    })), "არჩეულ მასალაში საქმე ჯერ არ არის.");
  }

  /* ---------- გამოძიება ---------- */

  let play = null; // { list, index, board, checked }

  function show(screen) {
    el.setup.hidden = screen !== "setup";
    el.play.hidden = screen !== "play";
    window.scrollTo(0, 0);
  }

  function openCase(index) {
    const list = casesInScope();
    play = { list: list, index: index, checked: false };
    const c = list[index];

    el.counter.textContent = "საქმე " + (index + 1) + " / " + list.length;
    iconText(el.lesson, "course", lessonTitle(c.lesson));
    el.listBtn.hidden = true;
    iconText(el.mainBtn, "check", "შემოწმება");

    play.board = boardApi.create({
      doc: el.doc,
      evidence: el.evidence,
      caseData: c,
      onChange: (marked, needed) => {
        el.task.textContent = "დოკუმენტში " + needed + " ყალბი დეტალია. რომელია საეჭვო? მონიშნულია: " + marked + " / " + needed;
      },
      onLimit: () => {
        el.task.textContent = "უკვე " + play.board.needed + " დეტალია მონიშნული - ჯერ მოხსენი რომელიმე.";
      },
    });
    show("play");
  }

  function check() {
    play.checked = true;
    const r = play.board.reveal();
    if (r.found === r.needed && !r.wrong) iconText(el.task, "trophy", "კლასმა ყველა ყალბი დეტალი იპოვა!");
    else el.task.textContent = "ნაპოვნია " + r.found + " / " + r.needed + (r.wrong ? " · ტყუილი ეჭვი: " + r.wrong : "") + ". განიხილეთ განმარტებები:";
    const last = play.index >= play.list.length - 1;
    el.listBtn.hidden = false;
    if (last) iconText(el.mainBtn, "list", "საქმეების სია");
    else iconText(el.mainBtn, "next", "შემდეგი საქმე", true);
    el.evidence.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  function mainAction() {
    if (!play) return;
    if (!play.checked) check();
    else if (play.index < play.list.length - 1) openCase(play.index + 1);
    else backToList();
  }

  function backToList() {
    play = null;
    show("setup");
  }

  /* ---------- მოვლენები ---------- */

  el.mainBtn.addEventListener("click", mainAction);
  el.listBtn.addEventListener("click", backToList);
  el.exitBtn.addEventListener("click", () => {
    if (!play) return backToList();
    confirmAction({ title: "დავასრულოთ საქმე?", text: "მიმდინარე საქმე შეწყდება.", ok: "დიახ, დავასრულოთ", cancel: "არა" }).then((ok) => { if (ok) backToList(); });
  });
  el.fullscreenBtn.addEventListener("click", toggleFullscreen);

  document.addEventListener("keydown", (e) => {
    if (el.play.hidden || !play || e.key !== "Enter") return;
    if (e.target.tagName === "BUTTON" || e.target.getAttribute("role") === "button") return;
    e.preventDefault();
    mainAction();
  });

  if (store && store.bindThemeToggle) store.bindThemeToggle($("themeToggle"));

  material.render();
}, window.IMS_DATA.showLoadError);
