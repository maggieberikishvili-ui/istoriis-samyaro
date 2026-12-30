/* ==========================================================
   Edubba - „დროსთან რბოლა“ გუნდებით (team-race.html, საკლასო აქტივობა)
   ----------------------------------------------------------
   გუნდები რიგრიგობით თამაშობენ: თითოს თავისი დრო აქვს, კითხვა კითხვას მოსდევს.
   ქულა ითვლება ისე, როგორც მოსწავლის თამაშში (games.js): 10 × სერიის მამრავლი.
   კითხვა გუნდებს შორის არ მეორდება, სანამ არჩეული მასალა არ ამოიწურება.
   კითხვები - IMS_QUIZ.collectQuestions (quiz-engine.js), გუნდები და ქულები - team-game.js.
   კლავიატურა: Enter / ჰარი - გუნდის დროის დაწყება, 1-4 - პასუხი.
   ========================================================== */

window.IMS_DATA.loadAll().then(function () {
  "use strict";

  const { createEl, iconEl, shuffle, toggleFullscreen, confirmAction } = window.IMS_UTILS;
  const quiz = window.IMS_QUIZ;
  const team = window.IMS_TEAM_GAME;
  const start = window.IMS_GAME_START; // თემა და პარამეტრები - js/game-start.js
  const store = window.IMS_STORE;

  const MIN = window.IMS_ACTIVITIES.get("race").min;
  const TIMES = [30, 60, 90];
  const ROUNDS = [{ value: 1, label: "ერთხელ" }, { value: 2, label: "ორჯერ" }];
  const POINTS = 10;
  const FEEDBACK_OK_MS = 500;
  const FEEDBACK_BAD_MS = 1600;      // კლასმა სწორი პასუხის წაკითხვა უნდა მოასწროს
  const LOW_MS = 10000;

  const $ = (id) => document.getElementById(id);
  const settings = { seconds: 60, rounds: 1 };

  /* ---------- პარამეტრები ---------- */

  const material = start.material({
    unit: "კითხვა", count: quiz.countQuestions, enough: (lessons) => quiz.countQuestions(lessons) >= MIN,
  });
  const teams = team.teams($("teamCountChips"), $("teamNames"));

  function renderGameChips() {
    start.chips($("timeChips"), TIMES.map((s) => ({ value: s, label: s + " წამი" })), settings.seconds, (s) => {
      settings.seconds = s;
      renderGameChips();
    });
    start.chips($("roundChips"), ROUNDS, settings.rounds, (n) => {
      settings.rounds = n;
      renderGameChips();
    });
  }

  function show(screen) {
    ["setup", "play", "results"].forEach((id) => { $(id).hidden = id !== screen; });
    window.scrollTo(0, 0);
  }

  /* ---------- თამაში ---------- */

  let game = null;   // { pool, queue, teams: [{ index, name, score, correct, answered }], turn, mistakes }
  let run = null;    // მიმდინარე გუნდის დრო: { endsAt, streak, question, locked }
  let ticker = null;
  let feedback = null;

  function multiplier(streak) {
    return streak >= 7 ? 3 : streak >= 4 ? 2 : 1;
  }

  function current() {
    return game.teams[game.turn % game.teams.length];
  }

  function startGame() {
    const pool = quiz.collectQuestions(material.lessons());
    const few = pool.length < MIN;
    material.error(few ? "არჩეულ მასალაში ცოტა კითხვაა (საჭიროა " + MIN + " მაინც). დაამატე გაკვეთილები." : "");
    if (few) return;
    game = {
      pool: pool, queue: [], turn: 0, mistakes: new Map(),
      teams: teams.names().map((name, i) => ({ index: i, name: name, score: 0, correct: 0, answered: 0 })),
    };
    show("play");
    showReady();
  }

  function renderScores() {
    team.scoreboard($("scoreboard"), game.teams, current().index);
  }

  /** გუნდის რიგი: დრო მხოლოდ ღილაკზე დაჭერით იწყება. last - წინა გუნდის შედეგი. */
  function showReady(last) {
    const now = current();
    $("ready").className = "r-ready team-" + now.index;
    $("readyTeam").textContent = now.name;
    $("readyLast").hidden = !last;
    $("readyLast").textContent = last || "";
    $("readyHint").textContent = settings.seconds + " წამი. პასუხი თქვით ხმამაღლა.";
    $("turnTeam").textContent = "";
    $("turnTeam").className = "t-play__counter t-turn";
    $("turnInfo").textContent = settings.rounds > 1 ? "წრე " + (Math.floor(game.turn / game.teams.length) + 1) + " / " + settings.rounds : "";
    ["timerBox", "timebar", "combo", "run"].forEach((id) => { $(id).hidden = true; });
    $("ready").hidden = false;
    renderScores();
    $("goBtn").focus({ preventScroll: true });
  }

  function startRun() {
    if (!game || run) return;
    const now = current();
    run = { endsAt: Date.now() + settings.seconds * 1000, streak: 0, question: null, locked: false, correct: 0, score: 0 };
    $("turnTeam").textContent = now.name;
    $("turnTeam").className = "t-play__counter t-turn is-on team-" + now.index;
    $("ready").hidden = true;
    ["timerBox", "timebar", "run"].forEach((id) => { $(id).hidden = false; });
    $("timebar").max = settings.seconds * 1000;
    nextQuestion();
    tick();
    ticker = setInterval(tick, 100);
  }

  function tick() {
    const left = Math.max(0, run.endsAt - Date.now());
    $("timer").textContent = String(Math.ceil(left / 1000));
    $("timerBox").classList.toggle("is-low", left <= LOW_MS);
    $("timebar").value = left;
    if (left <= 0 && !run.locked) endRun(); // თუ პასუხი უკვე ჩანს - დასრულება მის შემდეგ (answer)
  }

  function nextQuestion() {
    if (!game.queue.length) game.queue = shuffle(game.pool);
    const q = game.queue.pop();
    run.question = q;
    run.locked = false;
    $("qPrompt").textContent = q.prompt;
    $("qOptions").className = "t-options" + (q.kind === "truefalse" ? " t-options--tf" : "");
    $("qOptions").replaceChildren(...q.options.map((text, i) => {
      const btn = createEl("button", "t-option r-option opt-" + (i % 4));
      btn.type = "button";
      btn.append(q.kind === "truefalse" ? iconEl("t-option__letter", i === 0 ? "tick" : "close") : createEl("span", "t-option__letter", String(i + 1)), createEl("span", "t-option__text", text));
      btn.addEventListener("click", () => answer(i));
      return btn;
    }));
    // დიდი ტექსტი; თუ გრძელი კითხვა ეკრანზე ვერ ეტევა - პატარა (css/team-race.css)
    $("run").classList.remove("is-tight");
    if (document.documentElement.scrollHeight > window.innerHeight) $("run").classList.add("is-tight");
    window.scrollTo(0, 0); // ტელეფონზე კითხვა ზემოდან იწყება
    renderCombo();
  }

  function renderCombo() {
    const times = multiplier(run.streak + 1); // რამდენჯერ მეტი იქნება შემდეგი სწორი პასუხი
    $("combo").hidden = times === 1;
    $("combo").textContent = "ქულა ×" + times;
  }

  function answer(i) {
    if (!run || run.locked || !$("qOptions").children[i]) return;
    const q = run.question;
    const now = current();
    const right = i === q.correct;
    run.locked = true;
    now.answered += 1;
    if (right) {
      run.streak += 1;
      run.correct += 1;
      const gain = POINTS * multiplier(run.streak);
      run.score += gain;
      now.correct += 1;
      now.score += gain;
    } else {
      run.streak = 0;
      game.mistakes.set(q.id, q);
    }
    Array.from($("qOptions").children).forEach((btn, k) => {
      btn.disabled = true;
      btn.classList.add(k === q.correct ? "is-correct" : k === i ? "is-wrong" : "is-dim");
    });
    renderCombo();
    renderScores();
    feedback = setTimeout(() => {
      if (run.endsAt <= Date.now()) endRun();
      else nextQuestion();
    }, right ? FEEDBACK_OK_MS : FEEDBACK_BAD_MS);
  }

  function stopClock() {
    clearInterval(ticker);
    clearTimeout(feedback);
    ticker = feedback = null;
  }

  function endRun() {
    stopClock();
    const last = current().name + " - " + run.score + " ქულა, " + run.correct + " სწორი პასუხი";
    run = null;
    game.turn += 1;
    if (game.turn < game.teams.length * settings.rounds) showReady(last);
    else finish();
  }

  function finish() {
    team.podium($("podium"), team.rank(game.teams), (row) => row.correct + " სწორი პასუხი " + row.answered + "-დან");
    const mistakes = Array.from(game.mistakes.values());
    $("review").hidden = !mistakes.length;
    $("reviewList").replaceChildren(...mistakes.map((q) => {
      const li = createEl("li", "r-review__item");
      li.append(createEl("span", "r-review__question", q.prompt), createEl("strong", "r-review__answer", q.options[q.correct]));
      return li;
    }));
    game = null;
    show("results");
  }

  /* ---------- მოვლენები ---------- */

  $("setupForm").addEventListener("submit", (e) => {
    e.preventDefault();
    startGame();
  });
  $("goBtn").addEventListener("click", startRun);
  $("againBtn").addEventListener("click", startGame);
  $("setupBtn").addEventListener("click", () => show("setup"));
  $("fullscreenBtn").addEventListener("click", toggleFullscreen);

  // სანამ კითხვა „დავასრულოთ?“ ღიაა, დრო ჩერდება; უარზე იმავე წამიდან გრძელდება
  $("exitBtn").addEventListener("click", () => {
    const left = run ? run.endsAt - Date.now() : 0;
    const answered = Boolean(run && run.locked);
    stopClock();
    confirmAction({ title: "დავასრულოთ თამაში?", text: "გუნდების ქულები არ შეინახება.", ok: "დიახ, დავასრულოთ", cancel: "არა" }).then((ok) => {
      if (ok) {
        game = run = null;
        show("setup");
      } else if (run) {
        run.endsAt = Date.now() + left;
        if (answered) nextQuestion();
        ticker = setInterval(tick, 100);
      }
    });
  });

  document.addEventListener("keydown", (e) => {
    if ($("play").hidden || !game || document.querySelector("dialog[open]")) return;
    if (run) {
      const n = Number(e.key);
      if (n >= 1 && n <= 6) answer(n - 1);
    } else if ((e.key === "Enter" || e.key === " ") && e.target.tagName !== "BUTTON") {
      e.preventDefault();
      startRun();
    }
  });

  store.bindThemeToggle($("themeToggle"));
  material.render();
  teams.render();
  renderGameChips();
}, window.IMS_DATA.showLoadError);
