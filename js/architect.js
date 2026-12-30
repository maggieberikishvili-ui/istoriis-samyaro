/* ==========================================================
   ისტორიის სამყარო - „დროის ხაზის არქიტექტორი“ (მასწავლებლის რეჟიმი)
   ----------------------------------------------------------
   მოვლენები - js/timeline-data.js (IMS_TIMELINE), აგურის კედელი -
   js/timeline-board.js (IMS_TL_BOARD); ორივე საერთოა მოსწავლის
   თამაშთან (games.js). ეკრანი ერთია, პროექტორზე / ინტერაქტიულ დაფაზე.
   ანგარიში და XP არ არის - მხოლოდ კლასის საერთო შედეგი.
   კლავიატურა: Enter - შემოწმება / შემდეგი რაუნდი.
   ========================================================== */

window.IMS_DATA.loadAll().then(function () {
  "use strict";

  const { createEl, iconText, shuffle, toggleFullscreen, confirmAction } = window.IMS_UTILS;
  const timeline = window.IMS_TIMELINE;
  const board = window.IMS_TL_BOARD;
  const start = window.IMS_GAME_START; // თემა და პარამეტრები - js/game-start.js
  const store = window.IMS_STORE;

  const ROUNDS = [3, 5, 7];
  const SIZES = [4, 5, 6];

  const $ = (id) => document.getElementById(id);
  const el = {
    setup: $("setup"),
    form: $("setupForm"),
    roundChips: $("roundChips"),
    sizeChips: $("sizeChips"),
    play: $("play"),
    counter: $("aCounter"),
    score: $("aScore"),
    wall: $("aWall"),
    pool: $("aPool"),
    yardLabel: $("aYardLabel"),
    verdict: $("aVerdict"),
    verdictTitle: $("aVerdictTitle"),
    verdictList: $("aVerdictList"),
    hint: $("aHint"),
    mainBtn: $("mainBtn"),
    fullscreenBtn: $("fullscreenBtn"),
    exitBtn: $("exitBtn"),
    results: $("results"),
    endTitle: $("resultsTitle"),
    endText: $("endText"),
    againBtn: $("againBtn"),
    setupBtn: $("setupBtn"),
  };

  /* ---------- პარამეტრები ---------- */

  const settings = { rounds: 3, size: 5 };
  const minSize = Math.min.apply(null, SIZES);

  function eventsIn(lessons, course) {
    const ids = new Set(lessons.map((l) => l.id));
    return timeline.forCourse(course.id).filter((e) => ids.has(e.lesson));
  }

  const material = start.material({
    unit: "მოვლენა",
    count: (lessons, course) => eventsIn(lessons, course).length,
    enough: (lessons, course) => board.maxDisjoint(eventsIn(lessons, course)) >= minSize,
  });

  function renderGameChips() {
    start.chips(el.roundChips, ROUNDS.map((n) => ({ value: n, label: String(n) })), settings.rounds, (n) => {
      settings.rounds = n;
      renderGameChips();
    });
    start.chips(el.sizeChips, SIZES.map((n) => ({ value: n, label: String(n) })), settings.size, (n) => {
      settings.size = n;
      renderGameChips();
    });
  }

  /* ---------- ეკრანები ---------- */

  function show(screen) {
    el.setup.hidden = screen !== "setup";
    el.play.hidden = screen !== "play";
    el.results.hidden = screen !== "results";
    window.scrollTo(0, 0);
  }

  /* ---------- თამაში ---------- */

  let game = null;
  // game = { pool, used, round, rounds, size, events, board, checked, score }

  function startGame() {
    const pool = eventsIn(material.lessons(), material.course());
    const few = board.maxDisjoint(pool) < settings.size;
    material.error(few ? "არჩეულ მასალაში ცოტა დათარიღებული მოვლენაა " + settings.size +
      " აგურისთვის. დაამატე გაკვეთილები ან აირჩიე ნაკლები აგური." : "");
    if (few) return;
    game = { pool: pool, used: new Set(), round: 0, rounds: settings.rounds, size: settings.size, score: 0 };
    show("play");
    nextRound();
  }

  function nextRound() {
    const events = board.pickRound(game.pool, game.used, game.size);
    if (!events) {
      finish();
      return;
    }
    events.forEach((e) => game.used.add(e));
    game.round += 1;
    game.checked = false;
    game.events = shuffle(events);

    el.counter.textContent = "რაუნდი " + game.round + " / " + game.rounds;
    el.verdict.hidden = true;
    el.yardLabel.hidden = false;
    el.hint.textContent = "საძირკველში - ყველაზე ძველი. აგური გადაათრიე ან შეეხე მას და შემდეგ „＋ აქ“ ადგილს.";
    iconText(el.mainBtn, "check", "შემოწმება");
    el.mainBtn.disabled = true;
    renderScore();

    game.board = board.create({
      wall: el.wall,
      pool: el.pool,
      events: game.events,
      onChange: (placed, total) => {
        el.mainBtn.disabled = placed < total;
        el.yardLabel.hidden = placed === total;
      },
    });
    window.scrollTo(0, 0);
  }

  function renderScore() {
    el.score.textContent = game.round > 1 || game.checked
      ? "სწორ ადგილზე: " + game.score + " / " + (game.checked ? game.round : game.round - 1) * game.size
      : "";
  }

  function check() {
    game.checked = true;
    const correct = board.sortedEvents(game.events);
    const right = game.board.reveal(correct);
    game.score += right;
    renderScore();

    const perfect = right === game.size;
    el.verdict.hidden = false;
    el.verdict.classList.toggle("is-perfect", perfect);
    if (perfect) iconText(el.verdictTitle, "trophy", "კედელი მყარია - ყველა აგური თავის ადგილზეა!");
    else el.verdictTitle.textContent = "სწორ ადგილზეა " + right + " / " + game.size + ". სწორი რიგი - ძველიდან ახლისკენ:";
    el.verdictList.replaceChildren();
    el.verdictList.hidden = perfect;
    if (!perfect) {
      correct.forEach((ev) => {
        const li = createEl("li", "a-verdict__item");
        li.append(createEl("span", "a-verdict__date", ev.date), createEl("span", "", ev.text));
        el.verdictList.append(li);
      });
    }

    const last = game.round >= game.rounds;
    el.hint.textContent = perfect ? "" : "განიხილეთ: რომელმა აგურმა „დაბზარა“ კედელი და რატომ?";
    if (last) iconText(el.mainBtn, "flag", "დასრულება");
    else iconText(el.mainBtn, "next", "შემდეგი რაუნდი", true);
    el.mainBtn.disabled = false;
  }

  function mainAction() {
    if (!game) return;
    if (!game.checked) {
      if (!el.mainBtn.disabled) check();
    } else if (game.round < game.rounds) {
      nextRound();
    } else {
      finish();
    }
  }

  function finish() {
    const max = game.round * game.size;
    const pct = max ? Math.round((game.score / max) * 100) : 0;
    el.endTitle.textContent = pct >= 80 ? "კედელი მყარია!" : pct >= 50 ? "კედელი დგას - ცოტა ბზარით" : "კედელს გამაგრება სჭირდება";
    el.endText.textContent = "კლასმა სწორ ადგილზე დადო " + game.score + " აგური " + max + "-დან (" + pct + "%).";
    game = null;
    show("results");
  }

  /* ---------- მოვლენები ---------- */

  el.form.addEventListener("submit", (e) => {
    e.preventDefault();
    startGame();
  });

  el.mainBtn.addEventListener("click", mainAction);
  el.fullscreenBtn.addEventListener("click", toggleFullscreen);

  el.exitBtn.addEventListener("click", () => {
    confirmAction({ title: "დავასრულოთ მშენებლობა?", text: "მიმდინარე რაუნდი შეწყდება.", ok: "დიახ, დავასრულოთ", cancel: "არა" }).then((ok) => {
      if (!ok) return;
      game = null;
      show("setup");
    });
  });

  el.againBtn.addEventListener("click", startGame);
  el.setupBtn.addEventListener("click", () => show("setup"));

  // კლავიატურა (პროექტორთან): Enter - შემოწმება / შემდეგი რაუნდი
  document.addEventListener("keydown", (e) => {
    if (el.play.hidden || !game || e.key !== "Enter" || e.target.tagName === "BUTTON") return;
    e.preventDefault();
    mainAction();
  });

  if (store && store.bindThemeToggle) store.bindThemeToggle($("themeToggle"));

  material.render();
  renderGameChips();
}, window.IMS_DATA.showLoadError);
