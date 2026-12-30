/* ==========================================================
   ისტორიის სამყარო - თამაშები (ერთი მოთამაშისთვის, სერვერის გარეშე)
   ----------------------------------------------------------
   1. „დროსთან რბოლა“ - 60 წამი; choice / truefalse / fill კითხვები;
      ზედიზედ სწორი პასუხები ამრავლებს ქულას (×2 / ×3).
   2. „მეხსიერების ბარათები“ - 6 წყვილი (ცნება ↔ განმარტება)
      გაკვეთილების match-სავარჯიშოებიდან; ვარსკვლავები სვლების მიხედვით.
   3. „დროის ხაზის არქიტექტორი“ - 3 რაუნდი × 5 აგური (js/timeline-data.js,
      კედელი - js/timeline-board.js);
      ერთ რაუნდში მოვლენების თარიღები ერთმანეთს არასოდეს ფარავს.
   4. „ვინ ვარ მე?“ - 5 გმირი (js/whoami-data.js), თითოს 4 მინიშნება;
      ქულა: 4 → 1, ყოველი დამატებითი მინიშნება ან შეცდომა −1.
   5. „დღის გამოწვევა“ - 10 კითხვა, დღის მიხედვით ერთნაირი ყველასთვის.
   - კლასი (კურსი) - ?course=… ან დაფაზე არჩეული; მენიუში იცვლება.
     ყველა თამაში და მისი მასალა/რეკორდები კურსზეა მიბმული, ამიტომ ახალი
     კლასისთვის საკმარისია გაკვეთილები js/data.js-ში (+ მოვლენები და
     გმირები timeline-data.js / whoami-data.js-ში იმავე კურსის გასაღებით).
   - მასალა: მხოლოდ არჩეული კურსის გავლილი გაკვეთილები + მიმდინარე
     (ზუსტად ისე, როგორც „❤️ აღდგენის“ სავარჯიშოში).
   - რეკორდები და დღიური XP - localStorage (IMS_STORE, გასაღები ims_games),
     თითოეული მომხმარებლისთვის ცალ-ცალკე.
   - XP: დღეში მაქსიმუმ GAMES_XP_DAILY_CAP თამაშებიდან.
   - ტექსტი DOM-ში მხოლოდ textContent-ით.
   ========================================================== */

// ახალი მოსწავლის ბარათი - მასალის ჩატვირთვამდე, თორემ თამაშების სია შემდეგ ქვემოთ ჩამოხტება (აზუსტებს renderFirst)
(function () {
  const profile = window.IMS_STORE.loadProfile();
  const isNew = Boolean(profile) && !window.IMS_STORE.isAuthor() && !profile.completedLessons.length;
  document.getElementById("firstCard").hidden = !isNew;
})();

// ჯერ იტვირთება საჭირო კლასის მასალა (js/data/), შემდეგ - გვერდი
window.IMS_DATA.load([window.IMS_DATA.myCourseId()]).then(function () {
  "use strict";

  const { createEl, iconEl, iconText, starRow, shuffle, toRoman, dayLabel, fillSwitch, confirmAction } = window.IMS_UTILS; // js/utils.js

  const store = window.IMS_STORE;
  const data = window.IMS_DATA;

  /* ---------- პარამეტრები ---------- */

  const GAMES_PRO_ONLY = false;          // true → თამაშები მხოლოდ Pro-სთვის
  const RACE_SECONDS = 60;
  const RACE_TYPES = ["choice", "truefalse", "fill"];
  const RACE_MIN_QUESTIONS = 6;
  const RACE_POINTS = 10;
  const RACE_XP_CAP = 15;                // ერთ რბოლაში მაქსიმუმ
  const FEEDBACK_OK_MS = 380;
  const FEEDBACK_BAD_MS = 1300;

  const MEMORY_PAIRS = 6;
  const MEMORY_MISMATCH_MS = 1000;
  const MEMORY_XP = { 3: 10, 2: 7, 1: 4 };

  const TIMELINE_ROUNDS = 3;
  const TIMELINE_SIZE = 5;
  const TIMELINE_XP_CAP = 15;

  const WHO_ROUNDS = 5;
  const WHO_CLUES = 4;
  const WHO_XP_CAP = 15;

  const DAILY_SIZE = 10;
  const DAILY_XP_PER = 2;                // სწორ პასუხზე, დღეში ერთხელ

  const GAMES_XP_DAILY_CAP = 60;

  /* ---------- ავტორიზაცია და კურსი ---------- */

  if (!store.requireAuth()) return;
  const session = store.checkDaily();
  if (!session) return;

  const course = data.getCourse(data.myCourseId());

  if (GAMES_PRO_ONLY && !session.profile.isPro) {
    store.redirect(store.homeUrl());
    return;
  }

  /** კურსის (საგნის) შეცვლა - გვერდი ახალი მასალით თავიდან იტვირთება. */
  function openCourse(id) {
    if (id === course.id) return;
    data.selectCourse(id);
    window.location.href = store.URLS.games + "?" + new URLSearchParams({ course: id }).toString();
  }

  // კომპიუტერზე - ბილიკის ჩარჩო: კურსები და მენიუ მარცხნივ, „დღეს“ მარჯვნივ (js/side.js)
  const side = window.IMS_SIDE.mount({ active: "games", courses: "toggle", selected: course.id, onCourse: openCourse });

  /* ---------- DOM ---------- */

  const $ = (id) => document.getElementById(id);
  const el = {
    hub: $("hub"),               // მენიუ სვეტებიანად (.layout); თამაშის დროს დამალულია
    gameArea: $("gameArea"),
    hubCourse: $("hubCourse"),
    scopeBtn: $("scopeBtn"),
    scopeName: $("scopeName"),
    scopeMeta: $("scopeMeta"),
    scopeList: $("scopeList"),
    raceCard: $("raceCard"),
    raceRecord: $("raceRecord"),
    raceStart: $("raceStart"),
    memoryCard: $("memoryCard"),
    memoryRecord: $("memoryRecord"),
    memoryStart: $("memoryStart"),
    timelineCard: $("timelineCard"),
    timelineRecord: $("timelineRecord"),
    timelineStart: $("timelineStart"),
    whoCard: $("whoCard"),
    whoRecord: $("whoRecord"),
    whoStart: $("whoStart"),
    courseChips: $("courseChips"),
    dailyCard: $("dailyCard"),
    dailyDate: $("dailyDate"),
    dailyStreak: $("dailyStreak"),
    dailyStatus: $("dailyStatus"),
    dailyStart: $("dailyStart"),
    xpNote: $("xpNote"),
    xpValue: $("xpValue"),
    xpMeta: $("xpMeta"),
    xpBar: $("xpBar"),

    daily: $("daily"),
    dailyProgress: $("dailyProgress"),
    dailyProgressFill: $("dailyProgressFill"),
    dailyCounter: $("dailyCounter"),
    dailyTime: $("dailyTime"),
    dailyStage: $("dailyStage"),
    resultShare: $("resultShare"),
    resultShareNote: $("resultShareNote"),

    who: $("who"),
    whoRound: $("whoRound"),
    whoProgress: $("whoProgress"),
    whoProgressFill: $("whoProgressFill"),
    whoKind: $("whoKind"),
    whoPoints: $("whoPoints"),
    whoClues: $("whoClues"),
    whoMore: $("whoMore"),
    whoHint: $("whoHint"),
    whoOptions: $("whoOptions"),
    whoFooter: $("whoFooter"),
    whoFeedback: $("whoFeedback"),
    whoFeedbackIcon: $("whoFeedbackIcon"),
    whoFeedbackTitle: $("whoFeedbackTitle"),
    whoFeedbackText: $("whoFeedbackText"),
    whoNext: $("whoNext"),

    timeline: $("timeline"),
    timelineRound: $("timelineRound"),
    timelineProgress: $("timelineProgress"),
    timelineProgressFill: $("timelineProgressFill"),
    timelineInstruction: $("timelineInstruction"),
    timelineWall: $("timelineWall"),
    timelinePool: $("timelinePool"),
    timelineAnswer: $("timelineAnswer"),
    timelineAnswerList: $("timelineAnswerList"),
    timelineFooter: $("timelineFooter"),
    timelineFeedback: $("timelineFeedback"),
    timelineFeedbackIcon: $("timelineFeedbackIcon"),
    timelineFeedbackTitle: $("timelineFeedbackTitle"),
    timelineFeedbackText: $("timelineFeedbackText"),
    timelineBtn: $("timelineBtn"),

    race: $("race"),
    raceStage: $("raceStage"),
    raceTimerFill: $("raceTimerFill"),
    raceClock: $("raceClock"),
    raceScore: $("raceScore"),
    raceCombo: $("raceCombo"),

    memory: $("memory"),
    memoryGrid: $("memoryGrid"),
    memoryMoves: $("memoryMoves"),
    memoryPairs: $("memoryPairs"),
    memoryTime: $("memoryTime"),

    result: $("result"),
    resultEmblem: $("resultEmblem"),
    resultTitle: $("resultTitle"),
    resultSubtitle: $("resultSubtitle"),
    resultRecord: $("resultRecord"),
    resultStats: $("resultStats"),
    resultBeads: $("resultBeads"),
    resultReview: $("resultReview"),
    resultMistakes: $("resultMistakes"),
    resultAgain: $("resultAgain"),
    resultMenu: $("resultMenu"),
  };

  function formatTime(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  }

  /* ==========================================================
     მასალა: გავლილი + მიმდინარე გაკვეთილები
     ========================================================== */

  // ავტორის რეჟიმი: მთელი კურსი ღიაა (როგორც გაკვეთილებში), შედეგი, XP და მძივი არ ინახება
  const isPreview = store.isAuthor();

  const passedAny = (profile) => Boolean(profile) && course.lessons.some((l) => profile.completedLessons.includes(l.id));

  /** თამაშების მასალა. პირველ გაკვეთილამდე ცარიელია: ყველა კლასში თამაშები მინიმუმ 1 გაკვეთილის შემდეგ იხსნება. */
  function unlockedLessons(profile = store.loadProfile()) {
    if (isPreview) return course.lessons.slice();
    if (!passedAny(profile)) return [];
    const done = new Set(profile.completedLessons);
    const currentIndex = course.lessons.findIndex((l) => !done.has(l.id));
    return course.lessons.filter((l, i) => done.has(l.id) || i === currentIndex);
  }

  const state = {
    scope: "all",        // "all", თავის id ან ქვეთავის id
    screen: "hub",
    lastGame: null,      // "race" | "memory"
  };

  /** გაკვეთილები, რომლებიც ამ თავს/ქვეთავს ეკუთვნის; "all" - ყველა. */
  function inScope(lessons, id) {
    return id === "all" ? lessons : lessons.filter((l) => l.chapterId === id || l.sectionId === id);
  }

  const scopeLessons = () => inScope(unlockedLessons(), state.scope);

  function questionPool(lessons) {
    const pool = [];
    lessons.forEach((l) => {
      (l.steps || []).forEach((s) => {
        if (RACE_TYPES.includes(s.type) && !s.ref) pool.push(s);
      });
    });
    return pool;
  }

  const pairPool = window.IMS_PAIRS.fromLessons; // ცნება ↔ განმარტება (js/match-pairs.js)

  /** „დროის ხაზის“ მოვლენები ამ კურსისთვის (js/timeline-data.js). */
  function timelineEvents() {
    return window.IMS_TIMELINE ? window.IMS_TIMELINE.forCourse(course.id) : [];
  }

  /** „ვინ ვარ მე?“ გმირები ამ კურსისთვის (js/whoami-data.js). */
  function whoHeroes() {
    return window.IMS_WHOAMI ? window.IMS_WHOAMI.forCourse(course.id) : [];
  }

  /* ==========================================================
     რეკორდები და XP (localStorage → IMS_STORE)
     ========================================================== */

  function readGames() {
    try {
      const raw = JSON.parse(store.readString(store.KEYS.games) || "{}");
      return raw && typeof raw === "object" ? raw : {};
    } catch (e) {
      return {};
    }
  }

  function userKey() {
    const p = store.loadProfile();
    return p && p.email ? p.email : "guest";
  }

  function userGames() {
    const all = readGames();
    const mine = all[userKey()];
    return mine && typeof mine === "object" ? mine : {};
  }

  function saveUserGames(mine) {
    const all = readGames();
    all[userKey()] = mine;
    store.writeString(store.KEYS.games, JSON.stringify(all));
  }

  function recordKey(game) {
    return game + ":" + course.id + ":" + state.scope;
  }

  function getRecord(game) {
    const mine = userGames();
    return mine.records && mine.records[recordKey(game)] ? mine.records[recordKey(game)] : null;
  }

  /** ინახავს რეკორდს, თუ შედეგი უკეთესია. აბრუნებს true-ს ახალ რეკორდზე. */
  function saveRecord(game, result, isBetter) {
    if (isPreview) return false;
    const mine = userGames();
    mine.records = mine.records || {};
    const prev = mine.records[recordKey(game)] || null;
    if (prev && !isBetter(result, prev)) return false;
    mine.records[recordKey(game)] = result;
    saveUserGames(mine);
    // არსებული რეკორდის გაუმჯობესება → ამ თამაშის აქატის მძივი (js/beads.js; ურს თავისი მძივი აქვს)
    const bead = prev && window.IMS_BEADS.recordBead(game);
    if (bead) window.IMS_BEADS.give(bead);
    return true;
  }

  function xpEarnedToday() {
    const mine = userGames();
    return mine.xpDay === store.todayKey() ? store.toCount(mine.xpToday, 0) : 0;
  }

  /** დაამატებს XP-ს დღიური ლიმიტის ფარგლებში; აბრუნებს რეალურად დამატებულს. */
  function awardXp(amount) {
    if (isPreview) return 0;
    const left = Math.max(0, GAMES_XP_DAILY_CAP - xpEarnedToday());
    const gain = Math.min(left, Math.max(0, Math.floor(amount)));
    if (gain <= 0) return 0;
    const mine = userGames();
    mine.xpDay = store.todayKey();
    mine.xpToday = xpEarnedToday() + gain;
    saveUserGames(mine);
    store.updateProfile((p) => { p.xp += gain; });
    return gain;
  }

  /* ==========================================================
     ეკრანების გადართვა
     ========================================================== */

  let activeTimer = null;

  function stopTimer() {
    if (activeTimer) clearInterval(activeTimer);
    activeTimer = null;
  }

  function show(screen) {
    state.screen = screen;
    const playing = screen !== "hub";
    el.hub.hidden = playing;
    el.gameArea.hidden = !playing;
    document.documentElement.toggleAttribute("data-playing", playing);
    el.race.hidden = screen !== "race";
    el.memory.hidden = screen !== "memory";
    el.timeline.hidden = screen !== "timeline";
    el.who.hidden = screen !== "who";
    el.daily.hidden = screen !== "daily";
    el.result.hidden = screen !== "result";
    // ცალკე ფაილებში დაწერილი თამაშების ეკრანები (<section data-game-screen="…">)
    document.querySelectorAll("[data-game-screen]").forEach((section) => {
      section.hidden = section.dataset.gameScreen !== screen;
    });
    window.scrollTo(0, 0);
  }

  function goHub() {
    stopTimer();
    renderHub();
    show("hub");
  }

  /* თამაშიდან გასვლა (✕) - ჯერ „ნამდვილად გსურს?“; დადასტურებისას ღილაკზე იგზავნება
     "games-exit-confirmed" (მაგ. ურის თამაში აჩერებს კომპიუტერის სვლას) */
  document.querySelectorAll(".games-exit").forEach((btn) => btn.addEventListener("click", () => {
    confirmAction({
      title: "შევწყვიტოთ თამაში?",
      text: "ამ თამაშის შედეგი არ შეინახება.",
      ok: "დიახ, შევწყვიტოთ",
      cancel: "არა, ვთამაშობ",
    }).then((ok) => {
      if (!ok) return;
      btn.dispatchEvent(new CustomEvent("games-exit-confirmed", { bubbles: true }));
      goHub();
    });
  }));
  el.resultMenu.addEventListener("click", goHub);
  el.resultAgain.addEventListener("click", () => {
    if (state.lastGame === "race") startRace();
    else if (state.lastGame === "memory") startMemory();
    else if (state.lastGame === "timeline") startTimeline();
    else if (state.lastGame === "who") startWho();
    else if (state.lastGame === "daily") startDaily();
    else {
      const plugin = plugins.find((p) => p.id === state.lastGame);
      if (plugin) plugin.start();
    }
  });

  /* ==========================================================
     მენიუ
     ========================================================== */

  /* ---------- „რომელი თავით ითამაშებ?“: ღილაკი ჩამოშლის თავებს, თავი - ქვეთავებს ----------
     state.scope - "all", თავის id ან ქვეთავის id. სია ყოველთვის ჩანს და ყველა თავი ირჩევა: გაუვლელ თავს
     ბოქლომი აქვს, თამაშის ბარათზე კი წერია, რამდენი გაკვეთილის შემდეგ გაიხსნება. */

  const picker = { open: false, unfolded: "" };   // unfolded - თავი, რომლის ქვეთავებიც ჩანს

  /** არჩეული თავი და ქვეთავი: { chapter, section }; "all"-ზე ორივე ცარიელია. */
  function currentScope() {
    for (const chapter of course.chapters) {
      if (chapter.id === state.scope) return { chapter: chapter, section: null };
      const section = (chapter.sections || []).find((sec) => sec.id === state.scope);
      if (section) return { chapter: chapter, section: section };
    }
    return { chapter: null, section: null };
  }

  function setPickerOpen(open) {
    picker.open = open;
    el.scopeList.hidden = !open;
    el.scopeBtn.setAttribute("aria-expanded", String(open));
  }

  function renderScope() {
    const unlocked = unlockedLessons();
    const done = new Set(store.loadProfile().completedLessons);
    const count = (id) => {
      const lessons = inScope(course.lessons, id);
      const passed = lessons.filter((l) => done.has(l.id)).length;
      return isPreview ? lessons.length + " გაკვეთილი" : "გავლილია " + passed + " / " + lessons.length;
    };
    const allName = "ყველა თავი";

    const now = currentScope();
    const chapterLabel = now.chapter ? "თავი " + toRoman(now.chapter.number) : "";
    el.scopeName.textContent = now.section ? now.section.number + ". " + now.section.title
      : now.chapter ? chapterLabel + ". " + now.chapter.title : allName;
    // ჯერ არაფერია გავლილი: რა სჭირდება თამაშებს (შემდეგ თავებში ერთი გაკვეთილი არ ეყოფა - იქ მხოლოდ რიცხვია)
    const fresh = !unlocked.length && inScope(course.lessons.slice(0, 1), state.scope).length > 0;
    el.scopeMeta.textContent = fresh ? "თამაშების ჩასართავად გაიარე მინიმუმ 1 გაკვეთილი"
      : (now.section ? chapterLabel + " · " : "") + count(state.scope);

    const rows = [];
    const addPick = (id, num, name, sub) => {
      const locked = id !== "all" && !inScope(unlocked, id).length;
      const row = createEl("li", "pg-scope__row" + (sub ? " pg-scope__row--sub" : "") + (id === state.scope ? " is-on" : locked ? " is-off" : ""));
      const badge = createEl("span", "pg-scope__num");
      badge.setAttribute("aria-hidden", "true");
      badge.append(locked ? window.IMS_ICONS.el("lock") : num);
      const btn = createEl("button", "pg-scope__pick");
      const text = createEl("span", "pg-body", name);
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(id === state.scope));
      text.append(createEl("span", "pg-meta", locked ? "ჯერ არ გაგივლია" : count(id)));
      btn.append(badge, text);
      btn.addEventListener("click", () => {
        state.scope = id;
        setPickerOpen(false);
        renderHub();
        el.scopeBtn.focus();
      });
      row.append(btn);
      rows.push(row);
      return row;
    };
    const hasLessons = (item) => inScope(course.lessons, item.id).length > 0;

    addPick("all", window.IMS_ICONS.el("course"), allName, false);
    course.chapters.filter(hasLessons).forEach((ch) => {
      const row = addPick(ch.id, toRoman(ch.number), ch.title, false);
      const sections = (ch.sections || []).filter(hasLessons);
      if (!sections.length) return;
      const unfolded = picker.unfolded === ch.id;
      const more = createEl("button", "pg-scope__more", unfolded ? "დაკეცვა" : "ქვეთავები");
      more.type = "button";
      more.setAttribute("aria-expanded", String(unfolded));
      more.setAttribute("aria-label", (unfolded ? "ქვეთავების დაკეცვა: " : "ქვეთავები: ") + ch.title);
      more.addEventListener("click", () => {
        picker.unfolded = unfolded ? "" : ch.id;
        renderScope();
        el.scopeList.querySelector('[data-more="' + ch.id + '"]').focus();
      });
      more.dataset.more = ch.id;
      row.append(more);
      if (!unfolded) return;
      sections.forEach((sec) => addPick(sec.id, sec.number, sec.title, true));
    });
    el.scopeList.replaceChildren(...rows);
  }

  el.scopeBtn.addEventListener("click", () => setPickerOpen(!picker.open));
  $("scopePick").addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !picker.open) return;
    setPickerOpen(false);
    el.scopeBtn.focus();
  });

  /* ---------- როდის გაიხსნება თამაში ---------- */

  /** რამდენი გაკვეთილი აკლია პირობას ready(გაკვეთილები, პროფილი) არჩეულ თავში; 0 - ამდენი მასალა იქ არ არის. */
  function lessonsUntil(ready) {
    const profile = store.loadProfile();
    const done = profile.completedLessons.slice();
    const left = course.lessons.filter((l) => !done.includes(l.id));
    for (let i = 0; i < left.length; i += 1) {
      done.push(left[i].id);
      const later = Object.assign({}, profile, { completedLessons: done });
      if (ready(inScope(unlockedLessons(later), state.scope), later)) return i + 1;
    }
    return 0;
  }

  const opensAfter = (n) => (n ? "გაიხსნება " + n + " გაკვეთილის შემდეგ" : "მალე");

  /**
   * თამაშის ბარათი: ღია - რეკორდი (record - ტექსტი ან null), დახურული - როდის გაიხსნება.
   * ready(გაკვეთილები, პროფილი) → boolean: ჰყოფნის თუ არა ამ თამაშს მასალა.
   */
  function setCardState(card, button, recordEl, ready, record) {
    const profile = store.loadProfile();
    const enabled = ready(scopeLessons(), profile);
    const wait = enabled ? 0 : lessonsUntil(ready);
    const now = currentScope();
    card.classList.toggle("is-locked", !enabled);
    card.dataset.wait = String(wait);
    button.disabled = !enabled;
    recordEl.classList.toggle("is-none", !enabled || !record);
    if (!enabled) {
      recordEl.replaceChildren(window.IMS_ICONS.el("lock"),
        !wait && now.chapter ? "ამ " + (now.section ? "ქვეთავში" : "თავში") + " მასალა ცოტაა" : opensAfter(wait));
    } else if (record) recordEl.replaceChildren(window.IMS_ICONS.el("trophy"), ...[].concat(record));
    else recordEl.textContent = "ჯერ არ გითამაშია";
  }

  /** ჯერ არც ერთი გაკვეთილი: თავების სიის ქვემოთ - ახსნა და ბმული პირველ გაკვეთილზე. */
  function renderFirst() {
    const first = !isPreview && !passedAny(store.loadProfile());
    $("firstCard").hidden = !first;
    if (!first) return;
    const next = Array.from(document.querySelectorAll('.pg-game[data-wait="1"] .pg-name'), (n) => "„" + n.textContent + "“");
    $("firstNote").textContent = next.length
      ? "გაიარე პირველი გაკვეთილი და გაიხსნება " + next.join(" და ") + "."
      : "კითხვები გავლილი გაკვეთილებიდან მოდის.";
  }

  /* ---------- წესები: თამაშის პირველ გახსნაზე, ერთხელ ----------
     ვისაც ამ თამაშში რეკორდი უკვე აქვს, წესი იცის - აღარ ვაჩვენებთ. */

  const RULES = {
    race: { title: "დროსთან რბოლა", text: "60 წამში უპასუხე რაც შეიძლება მეტ კითხვას. ზედიზედ სწორი პასუხები ქულას ამრავლებს (×2, ×3)." },
    memory: { title: "მეხსიერების ბარათები", text: "გადააბრუნე ბარათები და დააწყვილე ცნება მის განმარტებასთან. რაც ნაკლები სვლით - მით მეტი ვარსკვლავი." },
    timeline: { title: "დროის ხაზის არქიტექტორი", text: "ააშენე დროის კედელი: საძირკველში - ყველაზე ძველი მოვლენა, ზემოთ - უფრო გვიანდელი. 3 რაუნდი, თითოში - 5 აგური." },
    who: { title: "ვინ ვარ მე?", text: "გამოიცანი ისტორიული პიროვნება, ადგილი ან ნივთი მინიშნებებით. რაც ნაკლებ მინიშნებას გამოიყენებ - მით მეტ ქულას მიიღებ." },
    daily: { title: "დღის გამოწვევა", text: "10 კითხვა - დღეს ყველასთვის ერთნაირი (ვინც ამ კლასში ერთსა და იმავე ეტაპზეა). შედეგი დღეში ერთხელ ითვლება, შემდეგ - მხოლოდ ვარჯიში." },
  };

  /** ღილაკზე დაჭერა: პირველად - წესი, შემდეგ start(). */
  function playWithRules(id, rules, start) {
    const mine = userGames();
    const played = (mine.rulesSeen || []).includes(id) ||
      Object.keys(mine.records || {}).some((key) => key.indexOf(id + ":") === 0) ||
      (id === "daily" && Boolean(mine.dailyStreak));
    if (played) {
      start();
      return;
    }
    confirmAction({ title: rules.title, text: rules.text, ok: "დავიწყოთ", cancel: "უკან", danger: false, focusOk: true }).then((ok) => {
      if (!ok) return;
      const fresh = userGames();
      fresh.rulesSeen = (fresh.rulesSeen || []).concat(id);
      saveUserGames(fresh);
      start();
    });
  }

  function renderHub() {
    el.hubCourse.textContent = course.title;
    renderCourseChips();
    renderDaily();
    renderScope();

    /** თამაშის მასალა (დათარიღებული მოვლენა, გმირი) მხოლოდ ამ გაკვეთილებიდან. */
    const fromLessons = (items, lessons) => items.filter((x) => lessons.some((l) => l.id === x.lesson));

    const race = getRecord("race");
    setCardState(
      el.raceCard, el.raceStart, el.raceRecord,
      (lessons) => questionPool(lessons).length >= RACE_MIN_QUESTIONS,
      race ? "რეკორდი: " + race.score + " ქულა" : null
    );

    const mem = getRecord("memory");
    setCardState(
      el.memoryCard, el.memoryStart, el.memoryRecord,
      (lessons) => pairPool(lessons).length >= MEMORY_PAIRS,
      mem ? ["რეკორდი: " + mem.moves + " სვლა ", starRow(mem.stars)] : null
    );

    const tlRec = getRecord("timeline");
    setCardState(
      el.timelineCard, el.timelineStart, el.timelineRecord,
      (lessons) => maxDisjoint(fromLessons(timelineEvents(), lessons)) >= TIMELINE_SIZE,
      tlRec ? ["რეკორდი: " + tlRec.score + " / " + TIMELINE_ROUNDS * TIMELINE_SIZE + " ", starRow(tlRec.stars)] : null
    );

    const whoRec = getRecord("who");
    setCardState(
      el.whoCard, el.whoStart, el.whoRecord,
      (lessons) => fromLessons(whoHeroes(), lessons).length >= WHO_ROUNDS,
      whoRec ? ["რეკორდი: " + whoRec.score + " / " + WHO_ROUNDS * WHO_CLUES + " ", starRow(whoRec.stars)] : null
    );

    plugins.forEach((p) => p.renderCard());
    renderFirst();

    // XP თამაშებიდან: ტელეფონზე - სათაურთან, კომპიუტერზე - მარჯვენა სვეტის ბარათი
    const earned = Math.min(xpEarnedToday(), GAMES_XP_DAILY_CAP);
    const ofCap = earned + " / " + GAMES_XP_DAILY_CAP + " XP";
    const full = earned >= GAMES_XP_DAILY_CAP;
    el.xpNote.replaceChildren(window.IMS_ICONS.el("xp"), " " + (full ? "დღევანდელი ლიმიტი შევსებულია: " : "დღეს მიღებული: ") + ofCap);
    el.xpValue.textContent = ofCap;
    el.xpMeta.textContent = full ? "დღევანდელი ლიმიტი შეივსო - ითამაშე რეკორდისთვის!" : "თამაშებით დღეს მიღებული";
    el.xpBar.style.setProperty("--progress", Math.round(earned / GAMES_XP_DAILY_CAP * 100) + "%");
    side.update({ profile: store.loadProfile() });
  }

  el.raceStart.addEventListener("click", () => playWithRules("race", RULES.race, startRace));
  el.memoryStart.addEventListener("click", () => playWithRules("memory", RULES.memory, startMemory));
  el.timelineStart.addEventListener("click", () => playWithRules("timeline", RULES.timeline, startTimeline));
  el.whoStart.addEventListener("click", () => playWithRules("who", RULES.who, startWho));

  /* ==========================================================
     შედეგის ეკრანი
     ========================================================== */

  function statBox(label, value, modifier) {
    const box = createEl("div", "result-stat " + modifier);
    box.append(createEl("span", "result-stat__label", label), createEl("span", "result-stat__value", value));
    return box;
  }

  function showResult(opts) {
    stopTimer();
    // emblem - ხატულის სახელი ან ელემენტი (ვარსკვლავები)
    el.resultEmblem.replaceChildren(typeof opts.emblem === "string" ? window.IMS_ICONS.el(opts.emblem) : opts.emblem);
    el.resultTitle.textContent = opts.title;
    el.resultSubtitle.textContent = opts.subtitle;
    el.resultRecord.hidden = !opts.newRecord;
    el.resultShare.hidden = !opts.share;
    el.resultShareNote.hidden = true;
    el.resultStats.replaceChildren(...opts.stats);
    if (!isPreview) window.IMS_BEADS.showNew(el.resultBeads);

    el.resultMistakes.replaceChildren();
    const mistakes = opts.mistakes || [];
    el.resultReview.hidden = mistakes.length === 0;
    mistakes.forEach((m) => {
      const li = createEl("li", "game-result__mistake");
      li.append(createEl("p", "game-result__q", m.question), iconText(createEl("p", "game-result__a"), "tick", m.answer));
      el.resultMistakes.append(li);
    });
    show("result");
  }

  /* ==========================================================
     1. დროსთან რბოლა
     ========================================================== */

  const race = {
    queue: [],
    current: null,
    correctBtn: null,
    score: 0,
    correct: 0,
    answered: 0,
    streak: 0,
    bestStreak: 0,
    endsAt: 0,
    locked: false,
    finished: false,
    mistakes: [],
  };

  function multiplier(streak) {
    if (streak >= 7) return 3;
    if (streak >= 4) return 2;
    return 1;
  }

  function startRace() {
    const pool = questionPool(scopeLessons());
    if (pool.length < RACE_MIN_QUESTIONS) return goHub();

    state.lastGame = "race";
    Object.assign(race, {
      pool: pool,
      queue: shuffle(pool),
      current: null,
      score: 0,
      correct: 0,
      answered: 0,
      streak: 0,
      bestStreak: 0,
      endsAt: Date.now() + RACE_SECONDS * 1000,
      locked: false,
      finished: false,
      mistakes: [],
    });
    el.raceScore.textContent = "0";
    el.raceCombo.hidden = true;
    show("race");
    nextQuestion();

    stopTimer();
    tickRace();
    activeTimer = setInterval(tickRace, 100);
  }

  function tickRace() {
    const left = Math.max(0, race.endsAt - Date.now());
    el.raceTimerFill.style.width = (left / (RACE_SECONDS * 1000)) * 100 + "%";
    el.raceTimerFill.classList.toggle("is-low", left <= 10000);
    el.raceClock.textContent = String(Math.ceil(left / 1000));
    // დრო ამოიწურა: თუ უკუკავშირი ჩანს, დასრულება მის შემდეგ მოხდება
    if (left <= 0 && !race.locked) finishRace();
  }

  function nextQuestion() {
    if (race.queue.length === 0) race.queue = shuffle(race.pool);
    race.current = race.queue.pop();
    race.locked = false;
    renderRaceQuestion(race.current);
  }

  function correctText(step) {
    if (step.type === "truefalse") return step.answer ? "სწორია" : "მცდარია";
    return step.options[step.answer];
  }

  function questionText(step) {
    if (step.type === "truefalse") return step.statement;
    if (step.type === "fill") return [step.before, "___", step.after].filter(Boolean).join(" ");
    return step.question;
  }

  /**
   * კითხვის აგება (რბოლა და დღის გამოწვევა): choice / truefalse / fill.
   * shuffleFn - ვარიანტების არევა (რბოლაში შემთხვევითი, დღის გამოწვევაში - დღის მიხედვით).
   * აბრუნებს სწორი პასუხის ღილაკს.
   */
  function buildQuestion(stage, step, shuffleFn, onPick) {
    stage.replaceChildren();
    stage.classList.remove("is-anim");
    void stage.offsetWidth; // ანიმაციის თავიდან ჩართვა
    stage.classList.add("is-anim");

    let options;
    let blank = null;

    if (step.type === "truefalse") {
      stage.append(createEl("p", "exercise__label", "სწორია თუ მცდარია?"));
      stage.append(createEl("h2", "exercise__question race-question", step.statement));
      options = [
        { text: "სწორია", correct: step.answer === true },
        { text: "მცდარია", correct: step.answer === false },
      ];
    } else if (step.type === "fill") {
      stage.append(createEl("p", "exercise__label", "შეავსე გამოტოვებული"));
      const sentence = createEl("p", "fill-sentence race-question");
      blank = createEl("span", "fill-blank", " ");
      const before = (step.before || "").trim();
      const after = (step.after || "").trim();
      const glue = /^[.,;:!?)»“]/.test(after) ? "" : " ";
      const lead = /[„“«(]$/.test(before) ? "" : " ";
      sentence.append(
        document.createTextNode(before ? before + lead : ""),
        blank,
        document.createTextNode(after ? glue + after : "")
      );
      stage.append(sentence);
      options = shuffleFn(step.options.map((t, i) => ({ text: t, correct: i === step.answer })));
    } else {
      stage.append(createEl("p", "exercise__label", "აირჩიე სწორი პასუხი"));
      stage.append(createEl("h2", "exercise__question race-question", step.question));
      options = shuffleFn(step.options.map((t, i) => ({ text: t, correct: i === step.answer })));
    }

    let correctBtn = null;
    const list = createEl("div", "options" + (step.type === "truefalse" ? " options--row" : step.type === "fill" ? " options--chips" : ""));
    options.forEach((opt, i) => {
      const btn = createEl("button", "option");
      btn.type = "button";
      if (step.type === "choice") btn.append(createEl("span", "option__key", String(i + 1)));
      btn.append(createEl("span", "option__text", opt.text));
      btn.addEventListener("click", () => onPick(btn, opt, list, blank));
      if (opt.correct) correctBtn = btn;
      list.append(btn);
    });
    stage.append(list);
    return correctBtn;
  }

  function renderRaceQuestion(step) {
    race.correctBtn = buildQuestion(el.raceStage, step, shuffle, answerRace);
  }

  function answerRace(btn, opt, list, blank) {
    if (race.locked || race.finished) return;
    race.locked = true;
    race.answered += 1;

    const buttons = Array.from(list.querySelectorAll(".option"));
    buttons.forEach((b) => { b.disabled = true; });
    if (blank) {
      blank.textContent = opt.text;
      blank.classList.add("is-filled", opt.correct ? "is-correct" : "is-wrong");
    }

    if (opt.correct) {
      race.correct += 1;
      race.streak += 1;
      race.bestStreak = Math.max(race.bestStreak, race.streak);
      race.score += RACE_POINTS * multiplier(race.streak);
      btn.classList.add("is-correct");
    } else {
      race.streak = 0;
      btn.classList.add("is-wrong", "is-shake");
      // სწორი პასუხის ჩვენება
      if (race.correctBtn) race.correctBtn.classList.add("is-correct");
      race.mistakes.push({ question: questionText(race.current), answer: correctText(race.current) });
    }

    el.raceScore.textContent = String(race.score);
    const mult = multiplier(race.streak);
    el.raceCombo.hidden = mult === 1;
    iconText(el.raceCombo, "streak", "×" + mult);

    setTimeout(() => {
      if (race.finished) return;
      if (Date.now() >= race.endsAt) finishRace();
      else nextQuestion();
    }, opt.correct ? FEEDBACK_OK_MS : FEEDBACK_BAD_MS);
  }

  function finishRace() {
    if (race.finished) return;
    race.finished = true;
    stopTimer();

    const result = { score: race.score, correct: race.correct, answered: race.answered };
    const newRecord = race.score > 0 && saveRecord("race", result, (a, b) => a.score > b.score);
    const xp = awardXp(Math.min(RACE_XP_CAP, race.correct));
    const accuracy = race.answered ? Math.round((race.correct / race.answered) * 100) : 0;

    showResult({
      emblem: race.score > 0 ? "timer" : "sand",
      title: race.score > 0 ? "დრო ამოიწურა!" : "დრო ამოიწურა - სცადე კიდევ!",
      subtitle: "სწორი პასუხი: " + race.correct + " / " + race.answered + " · საუკეთესო სერია: " + race.bestStreak,
      newRecord: newRecord,
      stats: [
        statBox("ქულა", String(race.score), "result-stat--accuracy"),
        statBox("სიზუსტე", accuracy + "%", "result-stat--accuracy"),
        statBox("XP", "+" + xp, "result-stat--xp"),
      ],
      mistakes: race.mistakes.slice(-8),
    });
  }

  /* ==========================================================
     2. მეხსიერების ბარათები
     ========================================================== */

  const mem = {
    cards: [],
    open: [],
    matched: 0,
    moves: 0,
    startedAt: 0,
    busy: false,
    finished: false,
  };

  function starsFor(moves) {
    if (moves <= MEMORY_PAIRS + 3) return 3;
    if (moves <= MEMORY_PAIRS + 7) return 2;
    return 1;
  }

  function startMemory() {
    const pool = pairPool(scopeLessons());
    if (pool.length < MEMORY_PAIRS) return goHub();

    state.lastGame = "memory";
    const chosen = shuffle(pool).slice(0, MEMORY_PAIRS);
    const cards = [];
    chosen.forEach((pair, i) => {
      cards.push({ pair: i, kind: "term", text: pair.left });
      cards.push({ pair: i, kind: "def", text: pair.right });
    });

    Object.assign(mem, {
      cards: shuffle(cards),
      open: [],
      matched: 0,
      moves: 0,
      startedAt: Date.now(),
      busy: false,
      finished: false,
    });

    el.memoryGrid.replaceChildren();
    mem.cards.forEach((card, i) => {
      const btn = createEl("button", "mem-card mem-card--" + card.kind);
      btn.type = "button";
      btn.setAttribute("aria-label", "დახურული ბარათი " + (i + 1));
      const inner = createEl("span", "mem-card__inner");
      const back = createEl("span", "mem-card__face mem-card__back");
      back.append(iconEl("mem-card__emblem", "dingir"));
      const front = createEl("span", "mem-card__face mem-card__front");
      front.append(
        createEl("span", "mem-card__kind", card.kind === "term" ? "ცნება" : "განმარტება"),
        createEl("span", "mem-card__text", card.text)
      );
      inner.append(back, front);
      btn.append(inner);
      btn.addEventListener("click", () => flipCard(i, btn));
      card.btn = btn;
      el.memoryGrid.append(btn);
    });

    renderMemoryHud();
    show("memory");

    stopTimer();
    activeTimer = setInterval(() => {
      el.memoryTime.textContent = formatTime((Date.now() - mem.startedAt) / 1000);
    }, 500);
  }

  function renderMemoryHud() {
    el.memoryMoves.textContent = String(mem.moves);
    el.memoryPairs.textContent = mem.matched + " / " + MEMORY_PAIRS;
    el.memoryTime.textContent = formatTime((Date.now() - mem.startedAt) / 1000);
  }

  function flipCard(index, btn) {
    const card = mem.cards[index];
    if (mem.busy || mem.finished || card.matched || mem.open.includes(index)) return;

    btn.classList.add("is-flipped");
    btn.setAttribute("aria-label", (card.kind === "term" ? "ცნება: " : "განმარტება: ") + card.text);
    mem.open.push(index);
    if (mem.open.length < 2) return;

    mem.moves += 1;
    const [a, b] = mem.open.map((i) => mem.cards[i]);

    if (a.pair === b.pair && a.kind !== b.kind) {
      a.matched = b.matched = true;
      a.btn.classList.add("is-matched");
      b.btn.classList.add("is-matched");
      a.btn.disabled = b.btn.disabled = true;
      mem.open = [];
      mem.matched += 1;
      renderMemoryHud();
      if (mem.matched === MEMORY_PAIRS) setTimeout(finishMemory, 600);
      return;
    }

    mem.busy = true;
    a.btn.classList.add("is-miss");
    b.btn.classList.add("is-miss");
    renderMemoryHud();
    setTimeout(() => {
      [a, b].forEach((c, k) => {
        c.btn.classList.remove("is-flipped", "is-miss");
        c.btn.setAttribute("aria-label", "დახურული ბარათი " + (mem.open[k] + 1));
      });
      mem.open = [];
      mem.busy = false;
    }, MEMORY_MISMATCH_MS);
  }

  function finishMemory() {
    if (mem.finished) return;
    mem.finished = true;
    stopTimer();

    const seconds = Math.round((Date.now() - mem.startedAt) / 1000);
    const stars = starsFor(mem.moves);
    const result = { moves: mem.moves, seconds: seconds, stars: stars };
    const newRecord = saveRecord("memory", result, (x, y) => x.moves < y.moves || (x.moves === y.moves && x.seconds < y.seconds));
    const xp = awardXp(MEMORY_XP[stars]);

    showResult({
      emblem: starRow(stars, 3),
      title: stars === 3 ? "ბრწყინვალე მეხსიერება!" : stars === 2 ? "კარგი შედეგია!" : "ყველა წყვილი იპოვე!",
      subtitle: "იდეალური შედეგი - " + MEMORY_PAIRS + " სვლა. 3 ვარსკვლავისთვის საკმარისია " + (MEMORY_PAIRS + 3) + " სვლა.",
      newRecord: newRecord,
      stats: [
        statBox("სვლა", String(mem.moves), "result-stat--accuracy"),
        statBox("დრო", formatTime(seconds), "result-stat--accuracy"),
        statBox("XP", "+" + xp, "result-stat--xp"),
      ],
    });
  }

  /* ==========================================================
     3. დროის ხაზის არქიტექტორი
     ========================================================== */

  const tl = {
    pool: [],
    used: new Set(),
    round: 0,
    events: [],      // ამ რაუნდის 5 მოვლენა (შემთხვევითი რიგით)
    board: null,     // აგურის კედელი (IMS_TL_BOARD) - მოთამაშის დალაგება აქ ინახება
    checked: false,
    score: 0,
    mistakes: [],
  };

  // რაუნდის შერჩევა და დალაგება - js/timeline-board.js (საერთოა მასწავლებლის „არქიტექტორთან“)
  const { maxDisjoint, pickRound, sortedEvents } = window.IMS_TL_BOARD;

  function startTimeline() {
    const lessons = new Set(scopeLessons().map((l) => l.id));
    const pool = timelineEvents().filter((e) => lessons.has(e.lesson));
    if (maxDisjoint(pool) < TIMELINE_SIZE) return goHub();

    state.lastGame = "timeline";
    Object.assign(tl, { pool: pool, used: new Set(), round: 0, score: 0, mistakes: [] });
    show("timeline");
    nextTimelineRound();
  }

  function nextTimelineRound() {
    const events = pickRound(tl.pool, tl.used, TIMELINE_SIZE);
    if (!events) return goHub();
    events.forEach((e) => tl.used.add(e));
    tl.round += 1;
    tl.events = shuffle(events);
    tl.checked = false;

    el.timelineRound.textContent = tl.round + " / " + TIMELINE_ROUNDS;
    el.timelineProgress.setAttribute("aria-valuenow", String(tl.round - 1));
    el.timelineProgressFill.style.width = ((tl.round - 1) / TIMELINE_ROUNDS) * 100 + "%";
    el.timelineAnswer.hidden = true;
    el.timelineFeedback.hidden = true;
    el.timelineFooter.dataset.state = "idle";
    el.timelineBtn.textContent = "შემოწმება";
    el.timelineInstruction.hidden = false;
    el.timelineBtn.disabled = true;
    // აგურის კედელი - js/timeline-board.js (საერთოა მასწავლებლის „არქიტექტორთან“)
    tl.board = window.IMS_TL_BOARD.create({
      wall: el.timelineWall,
      pool: el.timelinePool,
      events: tl.events,
      onChange: (placed, total) => {
        el.timelineBtn.disabled = placed < total;
      },
    });
    window.scrollTo(0, 0);
  }

  function checkTimeline() {
    tl.checked = true;
    const correct = sortedEvents(tl.events);
    const right = tl.board.reveal(correct);
    tl.score += right;
    el.timelineInstruction.hidden = true;

    const perfect = right === TIMELINE_SIZE;
    if (!perfect) {
      el.timelineAnswerList.replaceChildren();
      correct.forEach((ev) => {
        const li = createEl("li", "tl-answer__item");
        li.append(createEl("span", "tl-answer__date", ev.date), createEl("span", "tl-answer__text", ev.text));
        el.timelineAnswerList.append(li);
      });
      el.timelineAnswer.hidden = false;
      tl.mistakes.push({ question: "რაუნდი " + tl.round, answer: correct.map((e) => e.date + " - " + e.text).join(" → ") });
    }

    el.timelineFooter.dataset.state = perfect ? "correct" : "wrong";
    el.timelineFeedback.hidden = false;
    el.timelineFeedbackIcon.replaceChildren(window.IMS_ICONS.el(perfect ? "tick" : right >= 3 ? "almost" : "close"));
    el.timelineFeedbackTitle.textContent = perfect ? "ყველაფერი სწორად დაალაგე!" : "სწორ ადგილზეა " + right + " / " + TIMELINE_SIZE;
    el.timelineFeedbackText.textContent = perfect ? "თარიღები ახლა თითოეულ მოვლენასთან ჩანს." : "ქვემოთ ნახე სწორი თანმიმდევრობა თარიღებით.";
    el.timelineBtn.textContent = tl.round < TIMELINE_ROUNDS ? "შემდეგი რაუნდი" : "შედეგების ნახვა";
    el.timelineBtn.disabled = false;
    el.timelineProgress.setAttribute("aria-valuenow", String(tl.round));
    el.timelineProgressFill.style.width = (tl.round / TIMELINE_ROUNDS) * 100 + "%";
  }

  function timelineStars(score) {
    const max = TIMELINE_ROUNDS * TIMELINE_SIZE;
    if (score >= max - 2) return 3;
    if (score >= Math.ceil(max * 0.6)) return 2;
    return 1;
  }

  function finishTimeline() {
    const max = TIMELINE_ROUNDS * TIMELINE_SIZE;
    const stars = timelineStars(tl.score);
    const result = { score: tl.score, stars: stars };
    const newRecord = tl.score > 0 && saveRecord("timeline", result, (a, b) => a.score > b.score);
    const xp = awardXp(Math.min(TIMELINE_XP_CAP, tl.score));

    showResult({
      emblem: starRow(stars, 3),
      title: stars === 3 ? "ნამდვილი ისტორიკოსი!" : stars === 2 ? "კარგი შედეგია!" : "სცადე კიდევ ერთხელ!",
      subtitle: "სწორ ადგილზე დასვი " + tl.score + " მოვლენა " + max + "-დან.",
      newRecord: newRecord,
      stats: [
        statBox("ქულა", tl.score + " / " + max, "result-stat--accuracy"),
        statBox("სიზუსტე", Math.round((tl.score / max) * 100) + "%", "result-stat--accuracy"),
        statBox("XP", "+" + xp, "result-stat--xp"),
      ],
    });
  }

  el.timelineBtn.addEventListener("click", () => {
    if (!tl.checked) {
      if (tl.board.placed().length === TIMELINE_SIZE) checkTimeline();
    } else if (tl.round < TIMELINE_ROUNDS) {
      nextTimelineRound();
    } else {
      finishTimeline();
    }
  });

  /* ==========================================================
     4. ვინ ვარ მე?
     ========================================================== */

  const who = {
    rounds: [],
    round: 0,
    hero: null,
    shown: 1,       // რამდენი მინიშნება ჩანს
    wrong: 0,
    done: false,
    score: 0,
    guessed: 0,
    buttons: [],
    review: [],
  };

  function heroesInScope() {
    const ids = new Set(scopeLessons().map((l) => l.id));
    return whoHeroes().filter((h) => ids.has(h.lesson));
  }

  function whoPoints() {
    return Math.max(0, WHO_CLUES + 1 - who.shown);
  }

  function startWho() {
    const pool = heroesInScope();
    if (pool.length < WHO_ROUNDS) return goHub();

    state.lastGame = "who";
    Object.assign(who, { pool: pool, rounds: shuffle(pool).slice(0, WHO_ROUNDS), round: 0, score: 0, guessed: 0, review: [] });
    show("who");
    nextWhoRound();
  }

  function nextWhoRound() {
    who.hero = who.rounds[who.round];
    who.round += 1;
    who.shown = 1;
    who.wrong = 0;
    who.done = false;

    el.whoRound.textContent = who.round + " / " + WHO_ROUNDS;
    el.whoProgress.setAttribute("aria-valuenow", String(who.round - 1));
    el.whoProgressFill.style.width = ((who.round - 1) / WHO_ROUNDS) * 100 + "%";
    window.IMS_WHOAMI.showKind(el.whoKind, who.hero);
    el.whoHint.textContent = "";
    el.whoFeedback.hidden = true;
    el.whoFooter.dataset.state = "idle";
    el.whoNext.disabled = true;
    el.whoNext.textContent = "აირჩიე პასუხი";

    // ვარიანტები - ერთხელ რაუნდზე
    el.whoOptions.replaceChildren();
    const options = shuffle([who.hero].concat(window.IMS_WHOAMI.distractors(who.hero, who.pool, whoHeroes())));
    who.buttons = options.map((h, i) => {
      const btn = createEl("button", "option");
      btn.type = "button";
      btn.append(createEl("span", "option__key", String(i + 1)), createEl("span", "option__text", h.answer));
      btn.addEventListener("click", () => answerWho(btn, h));
      el.whoOptions.append(btn);
      return { btn: btn, hero: h };
    });

    renderWho();
    window.scrollTo(0, 0);
  }

  function renderWho() {
    el.whoClues.replaceChildren();
    who.hero.clues.forEach((text, i) => {
      if (i >= who.shown && !who.done) return;
      const li = createEl("li", "who-clue" + (i >= who.shown ? " is-extra" : "") + (i === who.shown - 1 && !who.done ? " is-new" : ""));
      li.append(createEl("span", "who-clue__num", String(i + 1)), createEl("span", "who-clue__text", text));
      el.whoClues.append(li);
    });
    el.whoPoints.textContent = who.done ? "" : "შესაძლო ქულა: " + whoPoints();
    el.whoMore.hidden = who.done;
    el.whoMore.disabled = who.shown >= WHO_CLUES;
    iconText(el.whoMore, "lens", who.shown >= WHO_CLUES ? "ყველა მინიშნება გახსნილია" : "კიდევ ერთი მინიშნება (−1 ქულა)");
  }

  el.whoMore.addEventListener("click", () => {
    if (who.done || who.shown >= WHO_CLUES) return;
    who.shown += 1;
    el.whoHint.textContent = "";
    renderWho();
  });

  function endWhoRound(gained) {
    who.done = true;
    who.buttons.forEach((b) => {
      b.btn.disabled = true;
      if (b.hero === who.hero) b.btn.classList.add("is-correct");
    });
    if (gained < WHO_CLUES) who.review.push({ question: who.hero.clues[WHO_CLUES - 1], answer: who.hero.answer });

    el.whoHint.textContent = "";
    el.whoFooter.dataset.state = gained > 0 ? "correct" : "wrong";
    el.whoFeedback.hidden = false;
    el.whoFeedbackIcon.replaceChildren(window.IMS_ICONS.el(gained > 0 ? "tick" : "close"));
    el.whoFeedbackTitle.textContent = gained > 0 ? "სწორია! +" + gained + " ქულა" : "ვერ გამოიცანი";
    el.whoFeedbackText.textContent = (gained > 0 ? "" : "სწორი პასუხი: ") + who.hero.answer + (gained > 0 ? " - ქვემოთ ყველა მინიშნება ჩანს." : "");
    el.whoNext.disabled = false;
    el.whoNext.textContent = who.round < WHO_ROUNDS ? "შემდეგი" : "შედეგების ნახვა";
    el.whoProgress.setAttribute("aria-valuenow", String(who.round));
    el.whoProgressFill.style.width = (who.round / WHO_ROUNDS) * 100 + "%";
    renderWho();
  }

  function answerWho(btn, hero) {
    if (who.done || btn.disabled) return;
    if (hero === who.hero) {
      const gained = whoPoints();
      who.score += gained;
      who.guessed += 1;
      btn.classList.add("is-correct");
      endWhoRound(gained);
      return;
    }
    who.wrong += 1;
    btn.disabled = true;
    btn.classList.add("is-wrong", "is-shake");
    if (who.shown < WHO_CLUES) {
      who.shown += 1;
      el.whoHint.textContent = "არასწორია - გაიხსნა ახალი მინიშნება.";
      renderWho();
    } else {
      endWhoRound(0);
    }
  }

  el.whoNext.addEventListener("click", () => {
    if (!who.done) return;
    if (who.round < WHO_ROUNDS) nextWhoRound();
    else finishWho();
  });

  function finishWho() {
    const max = WHO_ROUNDS * WHO_CLUES;
    const stars = who.score >= max - 4 ? 3 : who.score >= Math.ceil(max / 2) ? 2 : 1;
    const result = { score: who.score, stars: stars };
    const newRecord = who.score > 0 && saveRecord("who", result, (a, b) => a.score > b.score);
    const xp = awardXp(Math.min(WHO_XP_CAP, who.score));

    showResult({
      emblem: starRow(stars, 3),
      title: stars === 3 ? "ისტორიის ნამდვილი მცოდნე!" : stars === 2 ? "კარგი შედეგია!" : "სცადე კიდევ ერთხელ!",
      subtitle: "ქულა მით მეტია, რაც ნაკლები მინიშნებით გამოიცნობ.",
      newRecord: newRecord,
      stats: [
        statBox("ქულა", who.score + " / " + max, "result-stat--accuracy"),
        statBox("გამოიცანი", who.guessed + " / " + WHO_ROUNDS, "result-stat--accuracy"),
        statBox("XP", "+" + xp, "result-stat--xp"),
      ],
      mistakes: who.review,
    });
  }

  /* ==========================================================
     5. დღის გამოწვევა
     ----------------------------------------------------------
     კითხვების რიგი და ვარიანტების რიგი გამოითვლება თარიღიდან და
     კურსიდან (seeded PRNG) - სერვერის გარეშე, ყველასთვის ერთნაირად.
     იმავე ეტაპზე მყოფი კლასელები ერთსა და იმავე 10 კითხვას იღებენ.
     ქულა ითვლება დღეში ერთხელ; შემდეგ - მხოლოდ ვარჯიში.
     ========================================================== */

  /** სტრიქონიდან 32-ბიტიანი რიცხვი (FNV-1a). */
  function hashSeed(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /** განმეორებადი შემთხვევითი რიცხვები (mulberry32). */
  function seededRandom(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function seededShuffle(list, rnd) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /** გასაზიარებელი ტექსტისთვის - წლით. */
  function todayLabel() {
    const d = new Date();
    return dayLabel(d) + ", " + d.getFullYear();
  }

  /** დღის 10 კითხვა: მთელი კურსის კითხვები დღის მიხედვით არეულია, შემდეგ - მხოლოდ ღია გაკვეთილებიდან. */
  function dailyQuestions() {
    const all = [];
    course.lessons.forEach((l) => {
      (l.steps || []).forEach((s) => {
        if (RACE_TYPES.includes(s.type) && !s.ref) all.push({ step: s, lesson: l.id, n: all.length });
      });
    });
    const open = new Set(unlockedLessons().map((l) => l.id));
    const rnd = seededRandom(hashSeed(store.todayKey() + "|" + course.id));
    return seededShuffle(all, rnd).filter((q) => open.has(q.lesson)).slice(0, DAILY_SIZE);
  }

  function dailyRecord() {
    const mine = userGames();
    const rec = mine.daily && mine.daily[course.id];
    return rec && rec.date === store.todayKey() ? rec : null;
  }

  function dailyStreak() {
    const mine = userGames();
    const s = mine.dailyStreak;
    if (!s || (s.last !== store.todayKey() && s.last !== store.yesterdayKey())) return 0;
    return store.toCount(s.count, 0);
  }

  function renderDaily() {
    el.dailyDate.textContent = dayLabel(new Date());
    const streak = dailyStreak();
    el.dailyStreak.hidden = streak < 2;
    el.dailyStreak.replaceChildren(window.IMS_ICONS.el("streak"), " " + streak + " დღე");

    const enough = dailyQuestions().length >= DAILY_SIZE;
    const rec = dailyRecord();
    el.dailyStart.disabled = !enough;
    el.dailyStart.classList.toggle("btn--outline", enough && Boolean(rec));
    el.dailyStart.textContent = enough && rec ? "ვარჯიში" : "დაწყება";
    if (!enough) {
      el.dailyStatus.replaceChildren(window.IMS_ICONS.el("lock"), " " + opensAfter(lessonsUntil((lessons) => questionPool(lessons).length >= DAILY_SIZE)));
    } else if (rec) {
      el.dailyStatus.replaceChildren(window.IMS_ICONS.el("check"), " შესრულებულია: " + rec.correct + " / " + DAILY_SIZE + " · " + formatTime(rec.seconds) + ". ახალი - ხვალ!");
    } else {
      el.dailyStatus.textContent = DAILY_SIZE + " კითხვა. შეადარე შედეგი კლასელებს!";
    }
  }

  const daily = {
    questions: [],
    index: 0,
    correct: 0,
    mistakes: [],
    startedAt: 0,
    locked: false,
    practice: false,
    correctBtn: null,
  };

  function startDaily() {
    const questions = dailyQuestions();
    if (questions.length < DAILY_SIZE) return goHub();
    state.lastGame = "daily";
    Object.assign(daily, {
      questions: questions,
      index: 0,
      correct: 0,
      mistakes: [],
      startedAt: Date.now(),
      locked: false,
      practice: isPreview || Boolean(dailyRecord()),
    });
    show("daily");
    renderDailyQuestion();
    stopTimer();
    activeTimer = setInterval(() => {
      el.dailyTime.textContent = formatTime((Date.now() - daily.startedAt) / 1000);
    }, 500);
  }

  function renderDailyQuestion() {
    const q = daily.questions[daily.index];
    el.dailyCounter.textContent = daily.index + 1 + " / " + DAILY_SIZE;
    el.dailyProgress.setAttribute("aria-valuenow", String(daily.index));
    el.dailyProgressFill.style.width = (daily.index / DAILY_SIZE) * 100 + "%";
    el.dailyTime.textContent = formatTime((Date.now() - daily.startedAt) / 1000);
    daily.locked = false;
    const rnd = seededRandom(hashSeed(store.todayKey() + "|" + course.id + "|" + q.n));
    daily.correctBtn = buildQuestion(el.dailyStage, q.step, (list) => seededShuffle(list, rnd), answerDaily);
  }

  function answerDaily(btn, opt, list, blank) {
    if (daily.locked) return;
    daily.locked = true;
    list.querySelectorAll(".option").forEach((b) => { b.disabled = true; });
    if (blank) {
      blank.textContent = opt.text;
      blank.classList.add("is-filled", opt.correct ? "is-correct" : "is-wrong");
    }
    const step = daily.questions[daily.index].step;
    if (opt.correct) {
      daily.correct += 1;
      btn.classList.add("is-correct");
    } else {
      btn.classList.add("is-wrong", "is-shake");
      if (daily.correctBtn) daily.correctBtn.classList.add("is-correct");
      daily.mistakes.push({ question: questionText(step), answer: correctText(step) });
    }
    setTimeout(() => {
      if (state.screen !== "daily") return;
      daily.index += 1;
      if (daily.index >= DAILY_SIZE) finishDaily();
      else renderDailyQuestion();
    }, opt.correct ? FEEDBACK_OK_MS + 220 : FEEDBACK_BAD_MS);
  }

  function finishDaily() {
    stopTimer();
    const seconds = Math.round((Date.now() - daily.startedAt) / 1000);
    let xp = 0;
    let streak = dailyStreak();

    if (!daily.practice) {
      const mine = userGames();
      mine.daily = mine.daily || {};
      mine.daily[course.id] = { date: store.todayKey(), correct: daily.correct, seconds: seconds };
      const s = mine.dailyStreak || {};
      if (s.last !== store.todayKey()) {
        mine.dailyStreak = { last: store.todayKey(), count: s.last === store.yesterdayKey() ? store.toCount(s.count, 0) + 1 : 1 };
      }
      streak = mine.dailyStreak.count;
      saveUserGames(mine);
      // დღის გამოწვევის XP დღიურ ლიმიტში არ ითვლება - დღეში ერთხელ ხდება
      xp = daily.correct * DAILY_XP_PER;
      if (xp > 0) store.updateProfile((p) => { p.xp += xp; });
    }

    const perfect = daily.correct === DAILY_SIZE;
    state.shareText = "📅 Edubba - დღის გამოწვევა\n" + todayLabel() + " · " + course.title + "\n" + // ემოჯი: გასაზიარებელი ტექსტი
      "✅ " + daily.correct + " / " + DAILY_SIZE + " · ⏱ " + formatTime(seconds) + // ემოჯი
      (streak >= 2 ? " · 🔥 " + streak + " დღე ზედიზედ" : ""); // ემოჯი

    showResult({
      emblem: perfect ? "trophy" : "star",
      title: daily.practice ? "ვარჯიში დასრულდა" : perfect ? "იდეალური შედეგი!" : "დღის გამოწვევა შესრულდა!",
      subtitle: isPreview ? "ავტორის რეჟიმი: შედეგი არ შეინახა." : daily.practice
        ? "დღევანდელი ქულა უკვე შენახულია - ეს ვარჯიში იყო. ახალი გამოწვევა ხვალ გელოდება!"
        : "შეადარე შედეგი კლასელებს - დღეს მათაც იგივე კითხვები აქვთ.",
      newRecord: false,
      share: !daily.practice,
      stats: [
        statBox("სწორი", daily.correct + " / " + DAILY_SIZE, "result-stat--accuracy"),
        statBox("დრო", formatTime(seconds), "result-stat--accuracy"),
        statBox("XP", "+" + xp, "result-stat--xp"),
      ],
      mistakes: daily.mistakes,
    });
  }

  el.dailyStart.addEventListener("click", () => playWithRules("daily", RULES.daily, startDaily));

  el.resultShare.addEventListener("click", async () => {
    const text = state.shareText || "";
    let note = "";
    try {
      if (navigator.share) {
        await navigator.share({ text: text });
        note = "გაზიარებულია!";
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        note = "შედეგი დაკოპირდა - ჩასვი Messenger-ში ან WhatsApp-ში.";
      } else {
        note = text;
      }
    } catch (e) {
      if (e && e.name === "AbortError") return;
      note = text;
    }
    el.resultShareNote.textContent = note;
    el.resultShareNote.hidden = false;
  });

  /* ==========================================================
     კლასის (კურსის) არჩევა
     ========================================================== */

  /** ტელეფონზე - გადამრთველი; კომპიუტერზე კურსი მარცხენა სვეტიდან იცვლება. ერთი კურსი - არჩევანი არ სჭირდება. */
  function renderCourseChips() {
    const courses = data.myCourses();
    $("courseScope").hidden = courses.length < 2;
    // ერთი კლასის ორი საგანი - მოკლედ („საქართველო“ / „მსოფლიო“)
    const brief = courses.every((c) => c.short);
    el.hubCourse.classList.toggle("pg-wide", brief && courses.length > 1); // გადამრთველი უკვე ამბობს, რომელი საგანია
    fillSwitch(el.courseChips, courses.map((c) => ({ id: c.id, text: brief ? c.short[1] : c.title })), course.id, openCourse);
  }

  /* ---------- კლავიატურა: 1–4 რბოლაში, „ვინ ვარ მე?“-სა და დღის გამოწვევაში ---------- */

  document.addEventListener("keydown", (e) => {
    const n = Number(e.key);
    if (!Number.isInteger(n) || n < 1) return;
    let buttons = null;
    if (state.screen === "race" && !race.locked) buttons = el.raceStage.querySelectorAll(".option");
    if (state.screen === "who" && !who.done) buttons = el.whoOptions.querySelectorAll(".option");
    if (state.screen === "daily" && !daily.locked) buttons = el.dailyStage.querySelectorAll(".option");
    if (buttons && buttons[n - 1]) buttons[n - 1].click();
  });

  /* ==========================================================
     ცალკე ფაილებში დაწერილი თამაშები (მაგ. js/detective-game.js)
     ----------------------------------------------------------
     ახალი თამაში games.js-ში არ იწერება: ის თავს არეგისტრირებს
     window.IMS_GAME_PLUGINS-ში და აქედან იღებს საერთო ფუნქციებს
     (მასალა, რეკორდი, XP, შედეგის ეკრანი).
       { id, init(host) → { renderCard(), start() } }
     ========================================================== */

  const host = Object.freeze({
    course: course,
    isPreview: isPreview,
    scopeLessons: scopeLessons,
    getRecord: getRecord,
    saveRecord: saveRecord,
    awardXp: awardXp,
    /** ბარათი: setCardState(card, button, recordEl, ready(lessons, profile), record) - როდის გაიხსნება, თვითონ ითვლის. */
    setCardState: setCardState,
    /** პირველ გახსნაზე - წესი: playWithRules(id, { title, text }, start). */
    playWithRules: playWithRules,
    statBox: statBox,
    showResult: showResult,
    goHub: goHub,
    /** თამაშის ეკრანის ჩვენება; „თავიდან“ ღილაკი ამ თამაშს გაუშვებს. */
    open: (id) => {
      state.lastGame = id;
      show(id);
    },
  });

  const plugins = (window.IMS_GAME_PLUGINS || []).map((p) => Object.assign({ id: p.id }, p.init(host)));

  /* ---------- სტარტი ---------- */

  store.bindThemeToggle(document.getElementById("themeToggle"));
  window.IMS_SIDE.linkNextLesson($("firstLink")); // მისამართი და „სიცოცხლე არ გაქვს“ ფანჯარა
  renderHub();
  show("hub");
}, window.IMS_DATA.showLoadError);
