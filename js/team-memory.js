/* ==========================================================
   Edubba - „მეხსიერების ბარათები“ გუნდებით (team-memory.html, საკლასო აქტივობა)
   ----------------------------------------------------------
   დანომრილი ბარათები ეკრანზე: გუნდი ორ ნომერს ასახელებს, მასწავლებელი ხსნის.
   წყვილი → 1 ქულა და იგივე გუნდი აგრძელებს; არა → ბარათები ღია რჩება, სანამ მასწავლებელი
   არ დახურავს (კლასი წაკითხვას ასწრებს), და რიგი შემდეგ გუნდზე გადადის.
   წყვილები - js/match-pairs.js (იგივე, რაც მოსწავლის თამაშში), გუნდები და ქულები - team-game.js,
   ბარათის იერი - css/games.css (.mem-card).
   კლავიატურა: Enter / → / ჰარი - ბარათების დახურვა.
   ========================================================== */

window.IMS_DATA.loadAll().then(function () {
  "use strict";

  const { createEl, iconText, shuffle, toggleFullscreen, confirmAction } = window.IMS_UTILS;
  const pairs = window.IMS_PAIRS;
  const team = window.IMS_TEAM_GAME;
  const start = window.IMS_GAME_START; // თემა და პარამეტრები - js/game-start.js
  const store = window.IMS_STORE;

  const SIZES = [6, 8, 10];
  const MIN = window.IMS_ACTIVITIES.get("memory").min;
  const KIND = { term: "ცნება", def: "განმარტება" };

  const $ = (id) => document.getElementById(id);
  let size = 8;

  /* ---------- პარამეტრები ---------- */

  const countPairs = (lessons) => pairs.fromLessons(lessons).length;
  const material = start.material({
    unit: "წყვილი", count: countPairs, enough: (lessons) => countPairs(lessons) >= MIN, onChange: renderSizes,
  });
  const teams = team.teams($("teamCountChips"), $("teamNames"));

  /** რამდენი წყვილიც არჩეულ მასალაშია, იმაზე დიდი თამაში არ აირჩევა. */
  function fitSize(have) {
    return SIZES.filter((n) => n <= Math.max(have, MIN) && n <= size).pop();
  }

  function renderSizes() {
    const have = countPairs(material.lessons());
    start.chips($("pairChips"), SIZES.map((n) => ({ value: n, label: String(n), disabled: n > have })), fitSize(have), (n) => {
      size = n;
      renderSizes();
    });
  }

  function show(screen) {
    ["setup", "play", "results"].forEach((id) => { $(id).hidden = id !== screen; });
    window.scrollTo(0, 0);
  }

  /* ---------- თამაში ---------- */

  let game = null; // { cards: [{ pair, kind, text, btn, matched }], open: [ინდექსები], teams, turn, found, pairs, tries }

  function current() {
    return game.teams[game.turn];
  }

  function startGame() {
    const pool = pairs.fromLessons(material.lessons());
    const few = pool.length < MIN;
    material.error(few ? "არჩეულ მასალაში ცოტა წყვილია (საჭიროა " + MIN + " მაინც). დაამატე გაკვეთილები." : "");
    if (few) return;
    const chosen = shuffle(pool).slice(0, fitSize(pool.length));
    const cards = shuffle(chosen.flatMap((p, i) => [
      { pair: i, kind: "term", text: p.left },
      { pair: i, kind: "def", text: p.right },
    ]));
    game = {
      cards: cards, open: [], turn: 0, found: 0, pairs: chosen.length,
      teams: teams.names().map((name, i) => ({ index: i, name: name, score: 0, tries: 0 })),
    };
    $("grid").dataset.cards = String(cards.length);
    $("grid").replaceChildren(...cards.map(cardButton));
    show("play");
    render("აირჩიეთ ორი ბარათი.");
  }

  function cardButton(card, i) {
    const btn = createEl("button", "mem-card mem-card--" + card.kind);
    btn.type = "button";
    btn.setAttribute("aria-label", "დახურული ბარათი " + (i + 1));
    const inner = createEl("span", "mem-card__inner");
    const back = createEl("span", "mem-card__face mem-card__back");
    back.append(createEl("span", "m-num", String(i + 1)));
    const front = createEl("span", "mem-card__face mem-card__front");
    card.label = createEl("span", "mem-card__kind", (i + 1) + " · " + KIND[card.kind]);
    front.append(card.label, createEl("span", "mem-card__text", card.text));
    inner.append(back, front);
    btn.append(inner);
    btn.addEventListener("click", () => flip(i));
    card.btn = btn;
    return btn;
  }

  function render(status) {
    const done = game.found === game.pairs;
    const wait = game.open.length === 2;
    $("turnTeam").textContent = current().name;
    $("turnTeam").className = "t-play__counter t-turn is-on team-" + current().index;
    $("status").textContent = status;
    $("found").textContent = "ნაპოვნია " + game.found + " / " + game.pairs;
    $("mainBtn").disabled = !wait && !done;
    if (done) iconText($("mainBtn"), "trophy", "შედეგები");
    else $("mainBtn").replaceChildren("დახურვა ", window.IMS_ICONS.el("next"), " " + game.teams[(game.turn + 1) % game.teams.length].name);
    team.scoreboard($("scoreboard"), game.teams, done ? -1 : current().index);
  }

  function flip(i) {
    if (!game) return;
    const card = game.cards[i];
    if (card.matched || game.open.length === 2 || game.open.includes(i)) return;
    card.btn.classList.add("is-flipped");
    card.btn.setAttribute("aria-label", "ბარათი " + (i + 1) + ", " + KIND[card.kind] + ": " + card.text);
    game.open.push(i);
    if (game.open.length === 1) {
      render("კიდევ ერთი ბარათი.");
      return;
    }

    const now = current();
    const [a, b] = game.open.map((k) => game.cards[k]);
    now.tries += 1;
    if (a.pair !== b.pair) {
      a.btn.classList.add("is-miss");
      b.btn.classList.add("is-miss");
      render("არ ემთხვევა. დაიმახსოვრეთ და დახურეთ.");
      return;
    }
    [a, b].forEach((c) => {
      c.matched = true;
      c.btn.disabled = true;
      c.btn.classList.add("is-matched", "team-" + now.index);
      c.label.textContent = now.name;
    });
    now.score += 1;
    game.found += 1;
    game.open = [];
    render(game.found === game.pairs ? "ყველა წყვილი ნაპოვნია." : "სწორია! იგივე გუნდი აგრძელებს.");
  }

  /** მთავარი ღილაკი: შეუთავსებელი ბარათების დახურვა ან, ბოლოს, შედეგები. */
  function mainAction() {
    if (!game || $("mainBtn").disabled) return;
    if (game.found === game.pairs) {
      finish();
      return;
    }
    game.open.forEach((i) => {
      const btn = game.cards[i].btn;
      btn.classList.remove("is-flipped", "is-miss");
      btn.setAttribute("aria-label", "დახურული ბარათი " + (i + 1));
    });
    game.open = [];
    game.turn = (game.turn + 1) % game.teams.length;
    render("აირჩიეთ ორი ბარათი.");
  }

  function finish() {
    team.podium($("podium"), team.rank(game.teams), (row) => row.score + " წყვილი " + row.tries + " ცდაში");
    game = null;
    show("results");
  }

  /* ---------- მოვლენები ---------- */

  $("setupForm").addEventListener("submit", (e) => {
    e.preventDefault();
    startGame();
  });
  $("mainBtn").addEventListener("click", mainAction);
  $("againBtn").addEventListener("click", startGame);
  $("setupBtn").addEventListener("click", () => show("setup"));
  $("fullscreenBtn").addEventListener("click", toggleFullscreen);
  $("exitBtn").addEventListener("click", () => {
    confirmAction({ title: "დავასრულოთ თამაში?", text: "გუნდების ქულები არ შეინახება.", ok: "დიახ, დავასრულოთ", cancel: "არა" }).then((ok) => {
      if (!ok) return;
      game = null;
      show("setup");
    });
  });

  document.addEventListener("keydown", (e) => {
    if ($("play").hidden || !game || document.querySelector("dialog[open]")) return;
    if (e.key === "ArrowRight" || ((e.key === "Enter" || e.key === " ") && e.target.tagName !== "BUTTON")) {
      e.preventDefault();
      mainAction();
    }
  });

  store.bindThemeToggle($("themeToggle"));
  material.render();
  teams.render();
}, window.IMS_DATA.showLoadError);
