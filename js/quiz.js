/* ==========================================================
   ისტორიის სამყარო - გუნდური ვიქტორინა (quiz.html, მასწავლებლის აქტივობა)
   ----------------------------------------------------------
   ეკრანები: პარამეტრები → თამაში (პროექტორი) → შედეგები.
   თამაშის ლოგიკა - js/quiz-engine.js (IMS_QUIZ); აქ მხოლოდ
   ეკრანის აწყობა, ტაიმერი და კლავიატურა.
   სერვერი არ სჭირდება: ქულებს მასწავლებელი უწერს გუნდებს.
   ========================================================== */

// ჯერ იტვირთება საჭირო კლასის მასალა (js/data/), შემდეგ - გვერდი
window.IMS_DATA.loadAll().then(function () {
  "use strict";

  const { createEl, iconEl, iconText, toggleFullscreen, confirmAction } = window.IMS_UTILS;
  const quiz = window.IMS_QUIZ;
  const team = window.IMS_TEAM_GAME; // გუნდები, ქულების დაფა, ადგილები - js/team-game.js
  const start = window.IMS_GAME_START; // თემა და პარამეტრები - js/game-start.js
  const store = window.IMS_STORE;

  const QUESTION_COUNTS = [10, 15, 20, 30];
  const TIME_LIMITS = [0, 20, 30, 45];
  const LETTERS = ["A", "B", "C", "D", "E", "F"];
  const MIN_COURSE_QUESTIONS = 10; // კურსს, სადაც ჯერ ცოტა კითხვაა, „მალე“ აწერია

  const $ = (id) => document.getElementById(id);
  const el = {
    setup: $("setup"),
    form: $("setupForm"),
    countChips: $("countChips"),
    timeChips: $("timeChips"),
    play: $("play"),
    counter: $("qCounter"),
    source: $("qSource"),
    timer: $("timer"),
    timerValue: $("timerValue"),
    timebar: $("timebar"),
    prompt: $("qPrompt"),
    options: $("qOptions"),
    explain: $("qExplain"),
    award: $("award"),
    awardList: $("awardList"),
    scoreboard: $("scoreboard"),
    mainBtn: $("mainBtn"),
    fullscreenBtn: $("fullscreenBtn"),
    exitBtn: $("exitBtn"),
    results: $("results"),
    podium: $("podium"),
    againBtn: $("againBtn"),
    setupBtn: $("setupBtn"),
  };

  /* ---------- პარამეტრები ---------- */

  const material = start.material({
    unit: "კითხვა",
    count: quiz.countQuestions,
    enough: (lessons) => quiz.countQuestions(lessons) >= MIN_COURSE_QUESTIONS,
  });
  const teams = team.teams($("teamCountChips"), $("teamNames"));
  const settings = { count: 15, timeLimit: 30 };

  function renderGameChips() {
    start.chips(el.countChips, QUESTION_COUNTS.map((n) => ({ value: n, label: String(n) })), settings.count, (n) => {
      settings.count = n;
      renderGameChips();
    });
    start.chips(el.timeChips, TIME_LIMITS.map((s) => ({ value: s, label: s ? s + " წამი" : "დროის გარეშე" })), settings.timeLimit, (s) => {
      settings.timeLimit = s;
      renderGameChips();
    });
  }

  /* ---------- ეკრანების გადართვა ---------- */

  function show(screen) {
    el.setup.hidden = screen !== "setup";
    el.play.hidden = screen !== "play";
    el.results.hidden = screen !== "results";
    window.scrollTo(0, 0);
  }

  /* ---------- თამაში ---------- */

  let game = null;
  let timerId = null;
  let deadline = 0;

  function startGame() {
    const lessons = material.lessons();
    const empty = !quiz.countQuestions(lessons);
    material.error(empty ? "აირჩიე მასალა, რომელშიც კითხვებია." : "");
    if (empty) return;
    game = quiz.createGame({
      lessons: lessons,
      teamNames: teams.names(),
      count: settings.count,
      timeLimit: settings.timeLimit,
    });
    show("play");
    renderGame();
  }

  function update(nextState) {
    const phaseChanged = nextState.phase !== game.phase || nextState.index !== game.index;
    game = nextState;
    if (game.phase === "finished") {
      stopTimer();
      renderResults();
      show("results");
      return;
    }
    renderGame(phaseChanged);
  }

  function renderGame(restartTimer) {
    const q = quiz.currentQuestion(game);
    const revealed = game.phase === "reveal";

    el.counter.textContent = "კითხვა " + (game.index + 1) + " / " + game.questions.length;
    el.source.textContent = q.source;
    el.prompt.textContent = q.prompt;

    el.options.replaceChildren();
    el.options.className = "t-options" + (q.kind === "truefalse" ? " t-options--tf" : "");
    q.options.forEach((text, i) => {
      let cls = "t-option opt-" + (i % 4);
      if (revealed) cls += i === q.correct ? " is-correct" : " is-dim";
      const li = createEl("li", cls);
      li.append(q.kind === "truefalse" ? iconEl("t-option__letter", i === 0 ? "tick" : "close") : createEl("span", "t-option__letter", LETTERS[i]));
      li.append(createEl("span", "t-option__text", text));
      el.options.append(li);
    });

    el.explain.hidden = !revealed || !q.explanation;
    el.explain.textContent = q.explanation;

    el.award.hidden = !revealed;
    renderAwards();
    renderScoreboard();

    const last = game.index === game.questions.length - 1;
    if (!revealed) iconText(el.mainBtn, "eye", "პასუხის ჩვენება");
    else if (last) iconText(el.mainBtn, "trophy", "შედეგები");
    else iconText(el.mainBtn, "next", "შემდეგი კითხვა", true);
    el.mainBtn.classList.toggle("btn--secondary", !revealed);

    if (game.phase === "question" && restartTimer !== false) startTimer();
    if (revealed) stopTimer();
  }

  function renderAwards() {
    el.awardList.replaceChildren();
    const awarded = game.awards[game.index];
    game.teams.forEach((team, i) => {
      const on = awarded.indexOf(i) !== -1;
      const btn = createEl("button", "t-award__btn team-" + i + (on ? " is-on" : ""));
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(on));
      btn.append(createEl("span", "t-award__key", String(i + 1)));
      btn.append(createEl("span", "", team.name));
      if (on) btn.append(iconEl("", "tick"));
      btn.addEventListener("click", () => update(quiz.toggleAward(game, i)));
      el.awardList.append(btn);
    });
  }

  function renderScoreboard() {
    team.scoreboard(el.scoreboard, quiz.scores(game));
  }

  function mainAction() {
    if (!game) return;
    if (game.phase === "question") update(quiz.reveal(game));
    else if (game.phase === "reveal") update(quiz.next(game));
  }

  /* ---------- ტაიმერი ---------- */

  function startTimer() {
    stopTimer();
    const limit = game.timeLimit;
    el.timer.hidden = !limit;
    el.timebar.hidden = !limit;
    el.timer.classList.remove("is-low", "is-over");
    if (!limit) return;
    deadline = Date.now() + limit * 1000;
    el.timebar.max = limit * 1000;
    tick();
    timerId = setInterval(tick, 200);
  }

  function tick() {
    const left = Math.max(0, deadline - Date.now());
    const seconds = Math.ceil(left / 1000);
    el.timerValue.textContent = String(seconds);
    el.timebar.value = left;
    el.timer.classList.toggle("is-low", seconds <= 5);
    if (left <= 0) {
      stopTimer();
      el.timer.classList.add("is-over");
      el.timerValue.textContent = "დრო!";
      update(quiz.reveal(game));
    }
  }

  function stopTimer() {
    clearInterval(timerId);
    timerId = null;
  }

  /* ---------- შედეგები ---------- */

  function renderResults() {
    team.podium(el.podium, quiz.ranking(game), (row) => row.correct + " სწორი პასუხი " + game.questions.length + "-დან");
  }

  /* ---------- მოვლენები ---------- */

  el.form.addEventListener("submit", (e) => {
    e.preventDefault();
    startGame();
  });

  el.mainBtn.addEventListener("click", mainAction);

  el.exitBtn.addEventListener("click", () => {
    confirmAction({ title: "დავასრულოთ თამაში?", text: "ქულები არ შეინახება.", ok: "დიახ, დავასრულოთ", cancel: "არა" }).then((ok) => {
      if (!ok) return;
      stopTimer();
      game = null;
      show("setup");
    });
  });

  el.againBtn.addEventListener("click", startGame);
  el.setupBtn.addEventListener("click", () => {
    game = null;
    show("setup");
  });

  el.fullscreenBtn.addEventListener("click", toggleFullscreen);

  // კლავიატურა (პროექტორთან მუშაობისას): Space/Enter/→ - შემდეგი ნაბიჯი, 1–4 - გუნდის ქულა
  document.addEventListener("keydown", (e) => {
    if (el.play.hidden || !game) return;
    const tag = e.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (e.key === "ArrowRight" || ((e.key === " " || e.key === "Enter") && tag !== "BUTTON")) {
      e.preventDefault();
      mainAction();
      return;
    }
    const n = Number(e.key);
    if (n >= 1 && n <= game.teams.length) update(quiz.toggleAward(game, n - 1));
  });

  if (store && store.bindThemeToggle) store.bindThemeToggle($("themeToggle"));

  material.render();
  teams.render();
  renderGameChips();
}, window.IMS_DATA.showLoadError);
