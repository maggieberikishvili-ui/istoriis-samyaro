/* ==========================================================
   ისტორიის სამყარო - გაკვეთილის ლოგიკა
   ----------------------------------------------------------
   - სავარჯიშოები: theory, choice, truefalse, fill, match
   - გამოცდის ტიპები (აბიტურიენტები): source - დოკუმენტი/რუკა; კითხვა ref: true-ით
     აჩვენებს წინა source-ს გასაშლელად; open - წერითი პასუხი, შემდეგ ნიმუში და
     კრიტერიუმები, მოსწავლე თავად აფასებს (სიცოცხლე არ აკლდება, სიზუსტეში არ ითვლება)
   - არასწორი პასუხი = −1 სიცოცხლე (მაშინვე ინახება პროფილში)
   - 0 სიცოცხლე → „სიცოცხლეები ამოიწურა“: აღდგენის სავარჯიშო ან დაფა (მოსწავლე ირჩევს)
   - დასრულება: პირველად → სრული XP, განმეორებით → +5 XP;
     თუ სიცოცხლე 5-ზე ნაკლებია → +1 ❤️
   - სიცოცხლის აღდგენის სავარჯიშო (lesson.html?mode=practice):
     3 შემთხვევითი კითხვა გავლილი/საბაზისო თემებიდან, შეცდომაზე
     სიცოცხლე არ აკლდება (არასწორი კითხვა ბოლოს მეორდება);
     3-ვე სწორად → +1 ❤️, +5 XP → dashboard.html
   - „ჩემი შეცდომები“ (lesson.html?mode=mistakes&course=…): ბოლო
     შეცდომები ამ კურსიდან (profile.mistakes), სიცოცხლე არ აკლდება;
     სწორი პასუხი კითხვას სიიდან შლის; +2 XP თითო კითხვაზე
   - 🔊 თეორიის ბარათის მოსმენა: აუდიო js/audio-manifest.js-დან
     (ამზადებს tools/make-audio.py; ღილაკი ჩანს მხოლოდ თუ ფაილი არსებობს)
   - ყოველი პასუხი აღირიცხება (store.recordAnswer): დღიური
     სტატისტიკა (progress.html) და შეცდომების სია
   - Pro (isPro: true): ∞ სიცოცხლე, შეცდომაზე არ აკლდება
   - თავის გამოცდა - „კარიბჭე“ (lesson.html?mode=test&course=…&chapter=…):
     SIZE კითხვა მთელი თავიდან, სიცოცხლე არ აკლდება, ბოლოს - % და ბეჭედი
     (წესები - js/chapter-test.js)
   - „← წინა“ (ჩვეულებრივ გაკვეთილში): უკვე გავლილი ბარათის ნახვა -
     მხოლოდ სანახავად (კითხვაზე თავიდან პასუხი არ შეიძლება, XP/სიცოცხლე
     არ იცვლება); „გაგრძელება“ აბრუნებს იქ, სადაც მოსწავლე გაჩერდა
   - საცავი და სინქრონიზაცია - js/storage.js (window.IMS_STORE)
   - ტექსტი DOM-ში მხოლოდ textContent-ით
   ========================================================== */

// ჯერ იტვირთება საჭირო კლასის მასალა (js/data/), შემდეგ - გვერდი
window.IMS_DATA.load([window.IMS_DATA.currentCourseId()]).then(function () {
  "use strict";

  const { createEl, shuffle, toRoman, confirmAction } = window.IMS_UTILS; // js/utils.js

  const store = window.IMS_STORE;

  const REPEAT_XP = 5;
  const HEART_REWARD = 1;

  const PRACTICE_SIZE = 3;
  const PRACTICE_XP = 5;
  const PRACTICE_REDIRECT_MS = 3500;
  const PRACTICE_TYPES = ["choice", "truefalse", "fill"];
  const MISTAKES_SIZE = 10;  // „ჩემი შეცდომები“ - ერთ ჯერზე მაქსიმუმ 10 კითხვა
  const MISTAKES_XP = 2;     // თითო გამეორებულ კითხვაზე
  const CLEAN_SIZE = 5;      // მტვრის გაწმენდა - 5 სწრაფი კითხვა ერთი გაკვეთილიდან
  const CLEAN_XP = 10;

  /* ==========================================================
     გაკვეთილის ჩატვირთვა და შემოწმება
     ========================================================== */

  if (!store.requireAuth()) return;

  // ახალი დღე → streak განახლება და სიცოცხლეების შევსება
  const daily = store.checkDaily();
  if (!daily) return;
  const initialProfile = daily.profile;
  const unlimited = store.hasUnlimitedHearts(initialProfile);

  let DASHBOARD_URL = store.homeUrl(); // კურსის გარკვევის შემდეგ - მისი „სახლი“ (იხ. ქვემოთ)

  const params = new URLSearchParams(window.location.search);
  const isPractice = params.get("mode") === "practice";
  const isMistakes = params.get("mode") === "mistakes";
  const isClean = params.get("mode") === "clean"; // მტვრიანი ქვის გაწმენდა
  const isTest = params.get("mode") === "test";   // თავის გამოცდა („კარიბჭე“)
  const exam = window.IMS_CHAPTER_TEST;           // js/chapter-test.js
  let testChapter = null;
  let testSection = null;                         // ქვეთავის შეჯამება („ლომი“): &section=…
  // გამეორების რეჟიმი: სიცოცხლე არ აკლდება, არასწორი კითხვა ბოლოს მეორდება
  const isReview = isPractice || isMistakes || isClean;
  // ავტორის რეჟიმი: ჩვეულებრივი გაკვეთილი ნებისმიერ დროს, პროფილში არაფერი ინახება
  const isPreview = store.isAuthor() && !isReview;
  // გამოცდის რეჟიმის კურსი (აბიტურიენტები): ყველაფერი ღიაა, როგორც ავტორს - მაგრამ პროგრესი ინახება
  const isExamCourse = (c) => Boolean(c && c.mode === "exam");

  let lesson = null;
  let lessonCourse = null; // ჩვეულებრივი გაკვეთილის კურსი (ქვის სახეობისთვის)
  let steps;
  let practiceCourse = null;
  let practiceTarget = PRACTICE_SIZE; // რამდენი სწორი პასუხი სჭირდება სავარჯიშოს
  // კითხვა → { c, l, i, q }: რომელი გაკვეთილის რომელი კითხვაა (შეცდომების აღრიცხვისთვის)
  const stepInfo = new Map();

  function rememberStep(courseId, lessonId, step, index) {
    if (!window.IMS_DATA.isQuestion(step)) return;
    stepInfo.set(step, { c: courseId, l: lessonId, i: index, q: window.IMS_DATA.stepFingerprint(step) });
  }

  if (isClean) {
    // მხოლოდ გავლილი გაკვეთილი; კითხვა თუ არ აქვს - ჩვეულებრივ გაკვეთილზე გადავა
    practiceCourse = window.IMS_DATA.getCourse(params.get("course"));
    lesson = practiceCourse ? window.IMS_DATA.getLesson(practiceCourse.id, params.get("lesson")) : null;
    lessonCourse = practiceCourse;
    if (!lesson || !initialProfile.completedLessons.includes(lesson.id)) {
      store.redirect(DASHBOARD_URL);
      return;
    }
    steps = buildCleanSteps(practiceCourse, lesson);
    if (steps.length === 0) {
      store.redirect(store.URLS.lesson + "?" +
        new URLSearchParams({ course: practiceCourse.id, lesson: lesson.id }).toString());
      return;
    }
    practiceTarget = steps.length;
    document.title = "მტვრის გაწმენდა - Edubba";
  } else if (isMistakes) {
    practiceCourse =
      window.IMS_DATA.getCourse(params.get("course")) ||
      window.IMS_DATA.getCourse(store.readString(store.KEYS.selectedCourse)) ||
      window.IMS_DATA.courses[0];
    steps = buildMistakeSteps(initialProfile, practiceCourse);
    if (steps.length === 0) {
      store.redirect(DASHBOARD_URL);
      return;
    }
    practiceTarget = steps.length;
    document.title = "ჩემი შეცდომები - Edubba";
  } else if (isPractice) {
    // სავარჯიშო საჭიროა მხოლოდ მაშინ, როცა სიცოცხლე 5-ზე ნაკლებია (და არა Pro)
    if (unlimited || initialProfile.hearts >= store.MAX_HEARTS) {
      store.redirect(DASHBOARD_URL);
      return;
    }
    // კურსი: ?course=… → დაფაზე ბოლოს არჩეული → პირველი კურსი
    practiceCourse =
      window.IMS_DATA.getCourse(params.get("course")) ||
      window.IMS_DATA.getCourse(store.readString(store.KEYS.selectedCourse)) ||
      window.IMS_DATA.courses[0];

    steps = buildPracticeSteps(initialProfile, practiceCourse);
    if (steps.length === 0) {
      store.redirect(DASHBOARD_URL);
      return;
    }
    practiceTarget = steps.length; // ჩვეულებრივ ზუსტად 3
    document.title = "სიცოცხლის აღდგენა - Edubba";
  } else if (isTest) {
    // თავი - მხოლოდ ამ კურსის თავებიდან; ჩაკეტილ კარიბჭეზე პირდაპირი ბმულით შესვლა არ შეიძლება
    practiceCourse = window.IMS_DATA.getCourse(params.get("course"));
    lessonCourse = practiceCourse;
    if (params.has("section")) {
      const found = exam.section.find(practiceCourse, params.get("section"));
      testSection = found && exam.section.has(found.chapter, found.section) ? found.section : null;
      if (!testSection || exam.section.status(initialProfile, testSection, store.isAuthor() || isExamCourse(practiceCourse)) === "locked") {
        store.redirect(DASHBOARD_URL);
        return;
      }
    } else {
      testChapter = practiceCourse ? practiceCourse.chapters.find((c) => c.id === params.get("chapter")) || null : null;
      if (!testChapter || !exam.hasTest(testChapter) ||
          exam.status(initialProfile, testChapter, store.isAuthor() || isExamCourse(practiceCourse)) === "locked") {
        store.redirect(DASHBOARD_URL);
        return;
      }
    }
    const picked = testSection ? exam.buildSteps(testSection, shuffle, exam.section.SIZE) : exam.buildSteps(testChapter, shuffle);
    steps = picked.map((item) => {
      rememberStep(practiceCourse.id, item.lessonId, item.step, item.index);
      return item.step;
    });
    document.title = (testSection ? "ქვეთავის შეჯამება" : "თავის გამოცდა") + " - Edubba";
  } else {
    const course = window.IMS_DATA.getCourse(params.get("course"));
    lesson = course ? window.IMS_DATA.getLesson(course.id, params.get("lesson")) : null;
    lessonCourse = course;

    if (!lesson || !Array.isArray(lesson.steps) || lesson.steps.length === 0) {
      store.redirect(DASHBOARD_URL);
      return;
    }

    // დაბლოკილ გაკვეთილზე პირდაპირი ბმულით შესვლის აკრძალვა.
    // უკვე გავლილი გაკვეთილი ყოველთვის იხსნება - მაშინაც, თუ მის წინ
    // მოგვიანებით ახალი გაკვეთილი ჩაემატა (მაგ. g7-l3 → g7-l2-მდე).
    const doneSet = new Set(initialProfile.completedLessons);
    const lessonIndex = course.lessons.indexOf(lesson);
    const firstOpenIndex = course.lessons.findIndex((l) => !doneSet.has(l.id));
    if (!isPreview && !isExamCourse(course) && !doneSet.has(lesson.id) && firstOpenIndex !== -1 && lessonIndex > firstOpenIndex) {
      store.redirect(DASHBOARD_URL);
      return;
    }

    steps = lesson.steps.slice();
    steps.forEach((s, i) => rememberStep(course.id, lesson.id, s, i));
    document.title = lesson.title + " - Edubba";
  }

  // გამოცდის რეჟიმი („მოსამზადებელი კაბინეტი“): სიცოცხლე, ქვა და XP-ის ჯილდოები არ ჩანს,
  // დაბრუნება - exam.html-ზე. იერი - css/lesson.css, :root[data-mode="exam"].
  const isExamMode = isExamCourse(lessonCourse || practiceCourse);
  if (isExamMode) document.documentElement.dataset.mode = "exam";
  // „სახლი“ - ამ გაკვეთილის კურსისა (შეიძლება არჩეულისგან განსხვავდებოდეს)
  if (lessonCourse || practiceCourse) {
    DASHBOARD_URL = window.IMS_DATA.homeUrl((lessonCourse || practiceCourse).id);
    store.bindHomeLinks(DASHBOARD_URL);
  }

  /** მტვრის გაწმენდა: ერთი გაკვეთილის CLEAN_SIZE შემთხვევითი კითხვა. */
  function buildCleanSteps(course, l) {
    const pool = [];
    (l.steps || []).forEach((s, k) => {
      if (PRACTICE_TYPES.includes(s.type) && !s.ref) pool.push({ step: s, index: k });
    });
    return shuffle(pool).slice(0, CLEAN_SIZE).map((item) => {
      rememberStep(course.id, l.id, item.step, item.index);
      return item.step;
    });
  }

  /** „ჩემი შეცდომები“: ამ კურსის ბოლო შეცდომები (უახლესი - პირველი), არეული. */
  function buildMistakeSteps(profile, course) {
    const list = [];
    profile.mistakes.slice().reverse().forEach((m) => {
      if (m.c !== course.id || list.length >= MISTAKES_SIZE) return;
      const step = window.IMS_DATA.findStep(m.c, m.l, m.i, m.q);
      if (!step || stepInfo.has(step)) return;
      rememberStep(m.c, m.l, step, m.i);
      list.push(step);
    });
    return shuffle(list);
  }

  /**
   * სავარჯიშოს კითხვები - მხოლოდ ერთი კურსიდან:
   * მისი გავლილი გაკვეთილები + მიმდინარე (პირველი დაუსრულებელი).
   * დაბლოკილი გაკვეთილები და სხვა კლასები არ შედის.
   */
  function buildPracticeSteps(profile, course) {
    const done = new Set(profile.completedLessons);
    const currentIndex = course.lessons.findIndex((l) => !done.has(l.id));

    const pool = [];
    course.lessons.forEach((l, i) => {
      const unlocked = done.has(l.id) || i === currentIndex;
      if (!unlocked) return;
      (l.steps || []).forEach((s, k) => {
        if (PRACTICE_TYPES.includes(s.type) && !s.ref) pool.push({ step: s, lessonId: l.id, index: k });
      });
    });

    return shuffle(pool).slice(0, PRACTICE_SIZE).map((item) => {
      rememberStep(course.id, item.lessonId, item.step, item.index);
      return item.step;
    });
  }

  /* ==========================================================
     მდგომარეობა და DOM
     ========================================================== */

  // სიზუსტეში ითვლება მხოლოდ ავტომატურად შესამოწმებელი კითხვები
  const UNSCORED = ["theory", "source", "open"];
  const questionTotal = steps.filter((s) => !UNSCORED.includes(s.type)).length;

  const state = {
    index: 0,
    hearts: initialProfile.hearts,
    correct: 0,
    attempts: 0,
    onPrimary: null,
    finished: false,
    // „← წინა“: view - რომელ გავლილ ბარათს ვუყურებთ (null = მიმდინარე ნაბიჯი)
    view: null,
    answers: [],        // index → { correct, picked } - გაცემული პასუხები
    liveResult: null,   // მიმდინარე ნაბიჯის შედეგი (ქვედა პანელის აღსადგენად)
    lastPick: null,     // არჩეული ვარიანტის ტექსტი (showResult-მდე)
    matchDirty: false,  // წყვილები დაწყებულია, მაგრამ დაუსრულებელი
  };

  /** სიცოცხლეები ამოიწურა? (Pro-სა და სავარჯიშოში - არასდროს) */
  function isOutOfHearts() {
    return !unlimited && !isReview && !isTest && !isPreview && !isExamMode && state.hearts <= 0;
  }

  const el = {
    stage: document.getElementById("stage"),
    footer: document.getElementById("footer"),
    feedback: document.getElementById("feedback"),
    feedbackIcon: document.getElementById("feedbackIcon"),
    feedbackTitle: document.getElementById("feedbackTitle"),
    feedbackText: document.getElementById("feedbackText"),
    primaryBtn: document.getElementById("primaryBtn"),
    backBtn: document.getElementById("backBtn"),
    progressBar: document.getElementById("progressBar"),
    progressFill: document.getElementById("progressFill"),
    heartsBox: document.getElementById("heartsBox"),
    heartsCount: document.getElementById("heartsCount"),
    victory: document.getElementById("victoryScreen"),
    victoryEmblem: document.getElementById("victoryEmblem"),
    victoryTitle: document.getElementById("victoryTitle"),
    victorySubtitle: document.getElementById("victorySubtitle"),
    victoryXp: document.getElementById("victoryXp"),
    victoryAccuracy: document.getElementById("victoryAccuracy"),
    victoryHeartsStat: document.getElementById("victoryHeartsStat"),
    victoryHearts: document.getElementById("victoryHearts"),
    victoryGate: document.getElementById("victoryGate"),
    victorySealStat: document.getElementById("victorySealStat"),
    victorySeal: document.getElementById("victorySeal"),
    victoryGem: document.getElementById("victoryGem"),
    victoryBeads: document.getElementById("victoryBeads"),
    victoryNotes: document.getElementById("victoryNotes"),
    gameOver: document.getElementById("gameOverScreen"),
  };

  /* ==========================================================
     ზედა პანელი: პროგრესი და სიცოცხლეები
     ========================================================== */

  function renderProgress() {
    const ratio = isReview ? state.correct / practiceTarget : state.index / steps.length;
    const pct = Math.min(100, Math.round(ratio * 100));
    el.progressFill.style.width = pct + "%";
    el.progressBar.setAttribute("aria-valuenow", String(pct));
  }

  function renderHearts(animate) {
    el.heartsCount.textContent = unlimited ? "∞" : String(state.hearts);
    el.heartsBox.title = unlimited ? "Pro - ულიმიტო სიცოცხლე" : "დარჩენილი სიცოცხლეები";
    if (animate) {
      el.heartsBox.classList.remove("is-hit");
      void el.heartsBox.offsetWidth; // ანიმაციის თავიდან გაშვება
      el.heartsBox.classList.add("is-hit");
    }
  }

  function loseHeart() {
    if (unlimited || isReview || isTest || isPreview || isExamMode) return; // Pro, გამეორება, გამოცდა, ავტორი, აბიტურიენტი - სიცოცხლე არ აკლდება
    const profile = store.updateProfile((p) => {
      p.hearts = Math.max(0, p.hearts - 1);
    });
    if (!profile) return;
    state.hearts = profile.hearts;
    renderHearts(true);
  }

  /* ==========================================================
     ქვედა პანელი
     ========================================================== */

  function setFooter(options) {
    el.footer.dataset.state = options.state || "idle";
    el.feedback.hidden = true;
    el.primaryBtn.textContent = options.label;
    el.primaryBtn.disabled = !options.enabled;
    el.primaryBtn.classList.toggle("btn--danger", options.state === "wrong");
    state.onPrimary = options.onPrimary || null;
    updateBackBtn();
  }

  function enablePrimary(enabled) {
    el.primaryBtn.disabled = !enabled;
  }

  el.primaryBtn.addEventListener("click", () => {
    if (!el.primaryBtn.disabled && typeof state.onPrimary === "function") {
      state.onPrimary();
    }
  });

  /**
   * პასუხის შედეგის ჩვენება.
   * heartAlreadyLost - წყვილების სავარჯიშოში სიცოცხლე შეცდომისთანავე აკლდება.
   */
  function showResult(isCorrect, explanation, heartAlreadyLost) {
    state.attempts += 1;
    let text = explanation || "";
    // სტატისტიკა + „ჩემი შეცდომები“ (სწორი პასუხი კითხვას სიიდან შლის)
    if (!isPreview) store.recordAnswer(stepInfo.get(steps[state.index]) || null, isCorrect);
    state.answers[state.index] = { correct: isCorrect, picked: state.lastPick };
    state.lastPick = null;

    if (isCorrect) {
      state.correct += 1;
      renderProgress();
    } else {
      if (!heartAlreadyLost) loseHeart();
      if (isReview) {
        // სავარჯიშოში არასწორი კითხვა ბოლოს კიდევ ერთხელ შეგხვდება
        steps.push(steps[state.index]);
        text += " სიცოცხლე არ დაგაკლდა - ეს კითხვა ბოლოს კიდევ ერთხელ შეგხვდება.";
      }
    }

    const practiceDone = isReview && state.correct >= practiceTarget;

    state.liveResult = {
      isCorrect: isCorrect,
      title: isCorrect ? pickPraise() : "არასწორია",
      text: text.trim(),
      label: practiceDone ? "დასრულება" : "გაგრძელება",
    };
    paintResult(state.liveResult);
  }

  /** შედეგის ბანერი ქვედა პანელში (showResult-იდან და „წინა“-დან დაბრუნებისას). */
  function paintResult(result) {
    setFooter({
      state: result.isCorrect ? "correct" : "wrong",
      label: result.label,
      enabled: true,
      onPrimary: isOutOfHearts() ? showGameOver : nextStep,
    });
    el.feedbackIcon.textContent = result.isCorrect ? "✓" : "✕";
    el.feedbackTitle.textContent = result.title;
    el.feedbackText.textContent = result.text;
    el.feedback.hidden = false;
    el.primaryBtn.focus();
  }

  function pickPraise() {
    const list = ["შესანიშნავია!", "სწორია!", "ყოჩაღ!", "ზუსტად ასეა!"];
    return list[Math.floor(Math.random() * list.length)];
  }

  /* ==========================================================
     ნაბიჯების ნავიგაცია
     ========================================================== */

  function nextStep() {
    state.index += 1;
    renderProgress();
    // სავარჯიშო მთავრდება ზუსტად 3 სწორ პასუხზე - ზედმეტი კითხვა აღარ გამოდის
    const practiceDone = isReview && state.correct >= practiceTarget;
    if (practiceDone || state.index >= steps.length) {
      finishLesson();
    } else {
      renderStep();
    }
  }

  /** სცენის გასუფთავება + შემოსვლის ანიმაცია */
  function clearStage() {
    stopAudio();
    el.stage.replaceChildren();
    el.stage.style.animation = "none";
    void el.stage.offsetWidth;
    el.stage.style.animation = "";
  }

  function renderStep() {
    const step = steps[state.index];
    state.view = null;
    state.liveResult = null;
    state.matchDirty = false;
    clearStage();

    const renderers = {
      theory: renderTheory,
      choice: renderChoice,
      truefalse: renderTrueFalse,
      fill: renderFill,
      match: renderMatch,
      source: renderSource,
      open: renderOpen,
    };
    (renderers[step.type] || renderTheory)(step);
  }

  /* ==========================================================
     სავარჯიშოების ტიპები
     ========================================================== */

  /* ---------- სურათი / არტეფაქტი (არასავალდებულო) ---------- */

  // მხოლოდ პროექტის assets/images/ საქაღალდიდან და მხოლოდ სურათის ფორმატები
  const IMAGE_PATH = /^assets\/images\/(?!.*\.\.)[^\s"'<>\\?#]+\.(jpe?g|png|webp|gif|svg|avif)$/i;

  /** მხოლოდ https:// ბმულები (ავტორობისა და ლიცენზიისთვის) */
  function safeUrl(url) {
    return typeof url === "string" && /^https:\/\/[^\s"'<>]+$/.test(url.trim()) ? url.trim() : "";
  }

  function externalLink(text, href) {
    const a = createEl("a", "lesson-figure__link", text);
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    return a;
  }

  /** step.image: "assets/images/x.jpg" ან { src, caption, alt, credit, licenseName, licenseUrl, sourceUrl } */
  function normalizeImage(image) {
    if (!image) return null;
    const data = typeof image === "string" ? { src: image } : image;
    if (!data || typeof data.src !== "string" || !IMAGE_PATH.test(data.src.trim())) return null;
    return {
      src: data.src.trim(),
      caption: typeof data.caption === "string" ? data.caption.trim() : "",
      credit: typeof data.credit === "string" ? data.credit.trim() : "",
      licenseName: typeof data.licenseName === "string" ? data.licenseName.trim() : "",
      licenseUrl: safeUrl(data.licenseUrl),
      sourceUrl: safeUrl(data.sourceUrl),
      alt: typeof data.alt === "string" && data.alt.trim() ? data.alt.trim() : "",
    };
  }

  /** <figure> სურათითა და წარწერით; ჩატვირთვის შეცდომისას იმალება. */
  function buildFigure(image) {
    const data = normalizeImage(image);
    if (!data) return null;

    // რუკა და სქემა (assets/images/map-… / scheme-….svg) - უფრო მაღალი; შეხებით სრული ზომით იხსნება
    const isMap = /^assets\/images\/(?:map|scheme)-/.test(data.src);
    const figure = createEl("figure", isMap ? "lesson-figure lesson-figure--map" : "lesson-figure");
    const img = document.createElement("img");
    img.className = "lesson-figure__img";
    img.src = data.src;
    img.alt = data.alt || data.caption || "ილუსტრაცია";
    img.decoding = "async";
    img.addEventListener("error", () => {
      figure.hidden = true;
    });
    if (isMap) {
      const zoom = createEl("a", "lesson-figure__zoom");
      zoom.href = data.src;
      zoom.target = "_blank";
      zoom.rel = "noopener";
      zoom.setAttribute("aria-label", /\/scheme-/.test(data.src) ? "სქემის გადიდება" : "რუკის გადიდება");
      zoom.append(img);
      figure.append(zoom);
    } else {
      figure.append(img);
    }

    if (data.caption || data.credit || data.licenseName) {
      const caption = createEl("figcaption", "lesson-figure__caption");
      if (data.caption) caption.append(createEl("span", "lesson-figure__text", data.caption));

      // ავტორობა: „ფოტო: … · CC BY-SA 2.0 · წყარო“ (CC ლიცენზიების მოთხოვნა)
      if (data.credit || data.licenseName) {
        const credit = createEl("span", "lesson-figure__credit");
        if (data.credit) credit.append(document.createTextNode(data.credit));
        if (data.licenseName) {
          if (credit.childNodes.length) credit.append(document.createTextNode(" · "));
          credit.append(data.licenseUrl ? externalLink(data.licenseName, data.licenseUrl) : document.createTextNode(data.licenseName));
        }
        if (data.sourceUrl) {
          credit.append(document.createTextNode(" · "), externalLink("წყარო", data.sourceUrl));
        }
        caption.append(credit);
      }
      figure.append(caption);
    }
    return figure;
  }

  /** გაკვეთილის ყველა სურათის წინასწარ ჩატვირთვა - სწრაფი ჩვენება და ოფლაინ ქეში. */
  function preloadImages() {
    steps.forEach((step) => {
      const data = normalizeImage(step.image);
      if (data) {
        const img = new Image();
        img.src = data.src;
      }
    });
  }

  // --- თეორიული ბარათი ---
  function renderTheory(step) {
    el.stage.append(buildTheory(step));
    setFooter({ label: "გასაგებია, გავაგრძელოთ", enabled: true, onPrimary: nextStep });
  }

  function buildTheory(step) {
    const wrap = createEl("article", "theory");
    wrap.append(createEl("div", "theory__icon", step.icon || "📖"));
    wrap.firstChild.setAttribute("aria-hidden", "true");
    wrap.append(createEl("h1", "theory__title", step.title || ""));

    const listen = buildListenButton(step);
    if (listen) wrap.append(listen);

    const figure = buildFigure(step.image);
    if (figure) wrap.append(figure);

    (step.paragraphs || []).forEach((text) => {
      wrap.append(createEl("p", "theory__text", text));
    });

    if (step.fact) {
      const fact = createEl("aside", "theory__fact");
      const icon = createEl("span", "theory__fact-icon", "💡");
      icon.setAttribute("aria-hidden", "true");
      fact.append(icon, createEl("p", "theory__fact-text", step.fact));
      wrap.append(fact);
    }
    return wrap;
  }

  /* ---------- 🔊 მოსმენა (ხელოვნური ხმა) ---------- */

  let audio = null;

  function stopAudio() {
    if (!audio) return;
    audio.pause();
    audio = null;
  }

  /** ღილაკი მხოლოდ მაშინ, თუ ამ ბარათს აუდიო აქვს (js/audio-manifest.js). */
  function buildListenButton(step) {
    const files = lesson && window.IMS_AUDIO ? window.IMS_AUDIO[lesson.id] : null;
    const src = files ? files[String(lesson.steps.indexOf(step))] : null;
    if (!src) return null;

    const btn = createEl("button", "theory__listen");
    btn.type = "button";
    const icon = createEl("span", "theory__listen-icon", "🔊");
    icon.setAttribute("aria-hidden", "true");
    const label = createEl("span", "theory__listen-label", "მოუსმინე");
    btn.append(icon, label, createEl("span", "theory__listen-note", "ხელოვნური ხმა"));
    btn.setAttribute("aria-pressed", "false");

    function render(playing) {
      icon.textContent = playing ? "⏸️" : "🔊";
      label.textContent = playing ? "პაუზა" : "მოუსმინე";
      btn.setAttribute("aria-pressed", String(playing));
      btn.classList.toggle("is-playing", playing);
    }

    btn.addEventListener("click", () => {
      if (audio && !audio.paused) {
        audio.pause();
        return;
      }
      if (!audio) {
        audio = new Audio(src);
        const current = audio;
        current.addEventListener("play", () => { if (audio === current) render(true); });
        current.addEventListener("pause", () => { if (audio === current) render(false); });
        current.addEventListener("ended", () => { if (audio === current) { audio = null; render(false); } });
        current.addEventListener("error", () => { btn.disabled = true; label.textContent = "ვერ ჩაიტვირთა"; });
      }
      audio.play().catch(() => render(false));
    });
    return btn;
  }

  /**
   * ზოგადი „აირჩიე ერთი“ სავარჯიშო (choice / truefalse / fill).
   * options: [{ text, correct }], onSelect: არჩევისას დამატებითი მოქმედება
   */
  function renderOptionExercise(config) {
    let selected = null;

    const list = createEl("div", "options " + (config.layout || ""));
    list.setAttribute("role", "group");
    list.setAttribute("aria-label", "პასუხის ვარიანტები");

    const buttons = config.options.map((opt, i) => {
      const btn = createEl("button", "option");
      btn.type = "button";
      btn.setAttribute("aria-pressed", "false");
      if (config.showKeys) {
        const key = createEl("span", "option__key", String(i + 1));
        key.setAttribute("aria-hidden", "true");
        btn.append(key);
      }
      btn.append(createEl("span", "option__text", opt.text));

      btn.addEventListener("click", () => {
        selected = i;
        buttons.forEach((b, j) => {
          b.classList.toggle("is-selected", j === i);
          b.setAttribute("aria-pressed", String(j === i));
        });
        if (config.onSelect) config.onSelect(opt);
        enablePrimary(true);
      });

      list.append(btn);
      return btn;
    });

    el.stage.append(list);

    setFooter({
      label: "შემოწმება",
      enabled: false,
      onPrimary: () => {
        if (selected === null) return;
        const isCorrect = config.options[selected].correct;
        state.lastPick = config.options[selected].text;

        buttons.forEach((b, j) => {
          b.disabled = true;
          b.classList.remove("is-selected");
          if (config.options[j].correct) b.classList.add("is-correct");
          else if (j === selected) b.classList.add("is-wrong");
        });
        if (config.onCheck) config.onCheck(isCorrect);

        let text = config.explanation || "";
        if (!isCorrect && config.correctText) {
          text = "სწორი პასუხი: " + config.correctText + ". " + text;
        }
        showResult(isCorrect, text, false);
      },
    });
  }

  function exerciseHeader(label, question, image, step) {
    el.stage.append(createEl("p", "exercise__label", (isPractice ? "სიცოცხლის აღდგენა · " + practiceCourse.title + " · " : isMistakes ? "🔁 ჩემი შეცდომები · " + practiceCourse.title + " · " : isClean ? "🧹 მტვრის გაწმენდა · " + lesson.title + " · " : isTest ? (testSection ? "შეჯამება · " : "თავის გამოცდა · ") + (state.index + 1) + " / " + steps.length + " · " : "") + label));
    if (question) el.stage.append(createEl("h1", "exercise__question", question));
    const figure = buildFigure(image);
    if (figure) el.stage.append(figure);
    if (step && step.ref) {
      const peek = buildSourcePeek(step);
      if (peek) el.stage.append(peek);
    }
  }

  // --- ტესტი 4 ვარიანტით ---
  function renderChoice(step) {
    exerciseHeader("აირჩიე სწორი პასუხი", step.question, step.image, step);
    const options = shuffle(step.options.map((text, i) => ({ text, correct: i === step.answer })));
    renderOptionExercise({
      options: options,
      showKeys: true,
      explanation: step.explanation,
      correctText: step.options[step.answer],
    });
  }

  // --- სწორია / მცდარია ---
  function renderTrueFalse(step) {
    exerciseHeader("სწორია თუ მცდარი?", step.statement, step.image, step);
    renderOptionExercise({
      layout: "options--row",
      options: [
        { text: "✓ სწორია", correct: step.answer === true },
        { text: "✕ მცდარია", correct: step.answer === false },
      ],
      showKeys: false,
      explanation: step.explanation,
    });
  }

  // --- წინადადების შევსება ---
  function renderFill(step) {
    exerciseHeader("შეავსე გამოტოვებული სიტყვა", "", step.image, step);
    const { sentence, blank } = buildFillSentence(step);
    el.stage.append(sentence);

    const options = shuffle(step.options.map((text, i) => ({ text, correct: i === step.answer })));
    renderOptionExercise({
      layout: "options--chips",
      options: options,
      showKeys: false,
      explanation: step.explanation,
      correctText: step.options[step.answer],
      onSelect: (opt) => {
        blank.textContent = opt.text;
        blank.classList.add("is-filled");
      },
      onCheck: (isCorrect) => {
        blank.classList.add(isCorrect ? "is-correct" : "is-wrong");
      },
    });
  }

  /** წინადადება გამოტოვებული ადგილით: { sentence, blank } */
  function buildFillSentence(step) {
    const sentence = createEl("p", "fill-sentence");
    const blank = createEl("span", "fill-blank", " ");
    blank.setAttribute("aria-label", "გამოტოვებული სიტყვა");
    // პუნქტუაციის (. , ; : ! ?) წინ და გამხსნელი ბრჭყალის/ფრჩხილის შემდეგ ჰარი არ ჩაჯდეს:
    // „მონები, რომლებიც…“, „„ღმერთის კარიბჭე“
    const before = (step.before || "").trim();
    const after = (step.after || "").trim();
    const glue = /^[.,;:!?)»“]/.test(after) ? "" : " ";
    const lead = /[„“«(]$/.test(before) ? "" : " ";
    sentence.append(
      document.createTextNode(before ? before + lead : ""),
      blank,
      document.createTextNode(after ? glue + after : "")
    );
    return { sentence, blank };
  }

  // --- წყვილების დაკავშირება ---
  function renderMatch(step) {
    exerciseHeader("დააკავშირე წყვილები", step.prompt, step.image, step);

    const grid = createEl("div", "match-grid");
    const leftCol = createEl("div", "match-col");
    const rightCol = createEl("div", "match-col");
    grid.append(leftCol, rightCol);
    el.stage.append(grid);

    let pickLeft = null;
    let pickRight = null;
    let matched = 0;
    let mistakes = 0;
    let locked = false;

    function makeTile(text, pairIndex, side) {
      const btn = createEl("button", "option", text);
      btn.type = "button";
      btn.dataset.pair = String(pairIndex);
      btn.setAttribute("aria-pressed", "false");
      btn.addEventListener("click", () => onPick(btn, side));
      return btn;
    }

    const leftTiles = step.pairs.map((pair, i) => makeTile(pair[0], i, "left"));
    const rightTiles = shuffle(step.pairs.map((pair, i) => makeTile(pair[1], i, "right")));
    leftCol.append(...leftTiles);
    rightCol.append(...rightTiles);

    function select(btn, on) {
      btn.classList.toggle("is-selected", on);
      btn.setAttribute("aria-pressed", String(on));
    }

    function onPick(btn, side) {
      if (locked || btn.disabled) return;
      if (!state.matchDirty) {
        state.matchDirty = true; // დაწყებული წყვილებიდან უკან გასვლა არ შეიძლება
        updateBackBtn();
      }

      if (side === "left") {
        if (pickLeft) select(pickLeft, false);
        pickLeft = pickLeft === btn ? null : btn;
        if (pickLeft) select(pickLeft, true);
      } else {
        if (pickRight) select(pickRight, false);
        pickRight = pickRight === btn ? null : btn;
        if (pickRight) select(pickRight, true);
      }

      if (pickLeft && pickRight) evaluatePair();
    }

    function evaluatePair() {
      const a = pickLeft;
      const b = pickRight;
      pickLeft = null;
      pickRight = null;
      select(a, false);
      select(b, false);

      if (a.dataset.pair === b.dataset.pair) {
        [a, b].forEach((t) => {
          t.classList.add("is-matched");
          t.disabled = true;
        });
        matched += 1;
        if (matched === step.pairs.length) {
          const perfect = mistakes === 0;
          showResult(
            perfect,
            perfect
              ? step.explanation || ""
              : "ყველა წყვილი დაკავშირებულია, მაგრამ " + mistakes + " შეცდომით. " + (step.explanation || ""),
            true
          );
        }
        return;
      }

      // არასწორი წყვილი
      mistakes += 1;
      locked = true;
      [a, b].forEach((t) => t.classList.add("is-wrong", "is-shake"));
      loseHeart();

      setTimeout(() => {
        [a, b].forEach((t) => t.classList.remove("is-wrong", "is-shake"));
        locked = false;
        if (isOutOfHearts()) {
          showResult(false, "წყვილის დაკავშირებისას დაშვებულია შეცდომა.", true);
        }
      }, 600);
    }

    setFooter({ label: "შემოწმება", enabled: false });
  }

  /* ---------- ისტორიული დოკუმენტი / რუკა (source) ---------- */

  /** დოკუმენტის ბარათი: სათაური, ინსტრუქცია, ტექსტი, წყარო; რუკისთვის - სურათი. */
  function buildSource(step, inPeek) {
    const wrap = createEl(inPeek ? "div" : "article", "source");
    const isMap = !(step.paragraphs || []).length;
    wrap.append(createEl("p", "exercise__label", isMap ? "რუკა" : "ისტორიული დოკუმენტი"));
    wrap.append(createEl(inPeek ? "h2" : "h1", "theory__title", step.title || ""));
    if (step.intro) wrap.append(createEl("p", "source__intro", step.intro));
    const figure = buildFigure(step.image);
    if (figure) wrap.append(figure);
    if ((step.paragraphs || []).length) {
      const doc = createEl("div", "source__doc");
      step.paragraphs.forEach((text) => doc.append(createEl("p", "source__text", text)));
      if (step.citation) doc.append(createEl("p", "source__citation", step.citation));
      wrap.append(doc);
    }
    return wrap;
  }

  function renderSource(step) {
    el.stage.append(buildSource(step));
    setFooter({ label: "კითხვებზე გადასვლა", enabled: true, onPrimary: nextStep });
  }

  /** კითხვა ref: true - მის წინ ბოლო source გასაშლელად („📄 დოკუმენტი“ / „🗺 რუკა“). */
  function buildSourcePeek(step) {
    const at = steps.indexOf(step);
    let source = null;
    for (let i = at - 1; i >= 0; i--) {
      if (steps[i].type === "source") { source = steps[i]; break; }
    }
    if (!source) return null;
    const isMap = !(source.paragraphs || []).length;
    const box = createEl("details", "source-peek");
    box.append(createEl("summary", "source-peek__toggle", isMap ? "🗺 რუკის ნახვა" : "📄 დოკუმენტის ნახვა"));
    box.append(buildSource(source, true));
    return box;
  }

  /* ---------- წერითი პასუხი (open) ---------- */

  const OPEN_MIN = 10;     // „შემოწმება“ - მინიმუმ 10 სიმბოლო
  const OPEN_MAX = 1500;

  /** ნიმუშის ყუთი - ჩანს მხოლოდ თვითშეფასების შემდეგ (რომ შეფასებაზე გავლენა არ მოახდინოს). */
  function buildOpenModel(step) {
    const box = createEl("div", "open-model");
    box.append(createEl("p", "open-model__label", "ნიმუში"));
    box.append(createEl("p", "open-model__text", step.model || ""));
    return box;
  }

  /** კრიტერიუმები ჩამრთველებით; checked - უკვე მონიშნულები (ნახვის რეჟიმი, ჩამრთველები გათიშულია). */
  function buildOpenCriteria(step, checked) {
    const box = createEl("div", "open-model");
    box.append(createEl("p", "open-model__label", "შეაფასე შენი პასუხი - მონიშნე, რაც მასშია (თითო - 1 ქულა)"));
    const list = createEl("ul", "open-criteria");
    const boxes = (step.criteria || []).map((text, i) => {
      const li = createEl("li", "open-criteria__item");
      const label = createEl("label", "open-criteria__label");
      const input = document.createElement("input");
      input.type = "checkbox";
      input.className = "open-criteria__check";
      if (checked) {
        input.checked = checked.includes(i);
        input.disabled = true;
      }
      label.append(input, createEl("span", "", text));
      li.append(label);
      list.append(li);
      return input;
    });
    box.append(list);
    return { box, boxes };
  }

  /** შენახული წინა პასუხი (profile.answers) - თუ კითხვა იგივეა. */
  function savedAnswer(step) {
    if (!lesson || isPreview) return null;
    const a = (store.loadProfile() || {}).answers || {};
    const item = a[lesson.id] && a[lesson.id].items[String(lesson.steps.indexOf(step))];
    return item && item.q === String(step.question).slice(0, 200) ? item : null;
  }

  function saveAnswer(step, text, score, total) {
    if (!lesson || isPreview || !lessonCourse) return;
    const index = lesson.steps.indexOf(step);
    if (index < 0) return;
    store.updateProfile((p) => {
      const a = p.answers[lesson.id] || (p.answers[lesson.id] = { course: lessonCourse.id, title: lesson.title, items: {} });
      a.title = lesson.title;
      a.items[String(index)] = { q: String(step.question).slice(0, 200), text: text, score: score, total: total, at: Date.now() };
    });
  }

  /** „შენი წინა პასუხი“ - გასაშლელი, კითხვის ქვეშ. */
  function buildPreviousAnswer(item) {
    const box = createEl("details", "source-peek open-previous");
    const date = item.at ? new Date(item.at).toLocaleDateString("ka-GE") : ""; // რიცხვებით - ქართული თვის სახელები ბრაუზერში არ არის
    box.append(createEl("summary", "source-peek__toggle",
      "📝 შენი წინა პასუხი · " + item.score + " / " + item.total + (date ? " · " + date : "")));
    box.append(createEl("p", "open-answer open-answer--done open-previous__text", item.text));
    return box;
  }

  function renderOpen(step) {
    exerciseHeader("დაწერე პასუხი", step.question, step.image, step);
    const previous = savedAnswer(step);
    if (previous) el.stage.append(buildPreviousAnswer(previous));
    const area = document.createElement("textarea");
    area.className = "open-answer";
    area.maxLength = OPEN_MAX;
    area.rows = 6;
    area.placeholder = "შენი პასუხი…";
    area.setAttribute("aria-label", "შენი პასუხი");
    el.stage.append(area);
    area.addEventListener("input", () => enablePrimary(area.value.trim().length >= OPEN_MIN));

    setFooter({
      label: "შემოწმება",
      enabled: false,
      onPrimary: () => {
        area.readOnly = true;
        // ჯერ კრიტერიუმები - ნიმუში მხოლოდ შეფასების შემდეგ
        const criteria = buildOpenCriteria(step, null);
        el.stage.append(criteria.box);
        criteria.box.scrollIntoView({ behavior: "smooth", block: "start" });
        setFooter({ label: "შეფასება", enabled: true, onPrimary: () => scoreOpen(step, area.value.trim(), criteria.boxes) });
      },
    });
  }

  /** თვითშეფასება: სიცოცხლე არ აკლდება, სიზუსტესა და ქვაზე გავლენა არ აქვს; პასუხი ინახება. */
  function scoreOpen(step, text, boxes) {
    const checked = [];
    boxes.forEach((b, i) => {
      b.disabled = true;
      if (b.checked) checked.push(i);
    });
    const total = boxes.length;
    saveAnswer(step, text, checked.length, total);
    const model = buildOpenModel(step);
    el.stage.append(model);
    model.scrollIntoView({ behavior: "smooth", block: "start" });
    state.answers[state.index] = { text: text, checked: checked };
    state.liveResult = {
      isCorrect: checked.length * 2 >= total,
      title: "შენი ქულა: " + checked.length + " / " + total,
      text: ("შეადარე შენი პასუხი ნიმუშს. " + (step.explanation || "")).trim(),
      label: "გაგრძელება",
    };
    paintResult(state.liveResult);
  }

  /* ==========================================================
     „← წინა“: გავლილი ბარათების ნახვა (მხოლოდ სანახავად)
     ----------------------------------------------------------
     მხოლოდ ჩვეულებრივ გაკვეთილში (სავარჯიშოებში კითხვები შემთხვევითია).
     გაცემულ კითხვაზე ჩანს სწორი პასუხი და მოსწავლის არასწორი არჩევანი -
     თავიდან პასუხი არ შეიძლება, ამიტომ XP / სიცოცხლე / სტატისტიკა არ იცვლება.
     დაწყებული წყვილებიდან უკან გასვლა არ შეიძლება (თორემ თავიდან დაიწყებოდა).
     ========================================================== */

  const canGoBack = !isReview && !isTest;

  function updateBackBtn() {
    const pos = state.view === null ? state.index : state.view;
    const midMatch = state.view === null && state.matchDirty && !state.liveResult;
    el.backBtn.hidden = !canGoBack || state.finished || pos <= 0 || isOutOfHearts() || midMatch;
  }

  el.backBtn.addEventListener("click", () => {
    if (el.backBtn.hidden) return;
    const pos = state.view === null ? state.index : state.view;
    if (pos > 0) showPast(pos - 1);
  });

  function showPast(index) {
    state.view = index;
    clearStage();
    window.scrollTo(0, 0);
    const step = steps[index];
    if (step.type === "theory") el.stage.append(buildTheory(step));
    else if (step.type === "source") el.stage.append(buildSource(step));
    else renderAnswered(step, state.answers[index]);

    const nextIsLive = index + 1 >= state.index;
    setFooter({
      state: "review",
      label: nextIsLive ? "გაგრძელება" : "შემდეგი →",
      enabled: true,
      onPrimary: () => (nextIsLive ? returnToLive() : showPast(index + 1)),
    });
  }

  /** დაბრუნება იქ, სადაც მოსწავლე გაჩერდა (პასუხგაცემული ნაბიჯი - შედეგითურთ). */
  function returnToLive() {
    window.scrollTo(0, 0);
    if (!state.liveResult) {
      renderStep();
      return;
    }
    state.view = null;
    clearStage();
    renderAnswered(steps[state.index], state.answers[state.index]);
    paintResult(state.liveResult);
  }

  /** გაცემული კითხვა: სწორი პასუხი მწვანედ, მოსწავლის არასწორი არჩევანი - წითლად. */
  function renderAnswered(step, answer) {
    const picked = answer ? answer.picked : null;
    const fromList = (list) => list.map((text, i) => ({ text, correct: i === step.answer }));

    if (step.type === "choice") {
      exerciseHeader("აირჩიე სწორი პასუხი", step.question, step.image, step);
      answeredOptions(fromList(step.options), "", picked);
    } else if (step.type === "truefalse") {
      exerciseHeader("სწორია თუ მცდარი?", step.statement, step.image, step);
      answeredOptions([
        { text: "✓ სწორია", correct: step.answer === true },
        { text: "✕ მცდარია", correct: step.answer === false },
      ], "options--row", picked);
    } else if (step.type === "fill") {
      exerciseHeader("შეავსე გამოტოვებული სიტყვა", "", step.image, step);
      const { sentence, blank } = buildFillSentence(step);
      blank.textContent = step.options[step.answer];
      blank.classList.add("is-filled", "is-correct");
      el.stage.append(sentence);
      answeredOptions(fromList(step.options), "options--chips", picked);
    } else if (step.type === "match") {
      exerciseHeader("დააკავშირე წყვილები", step.prompt, step.image, step);
      const grid = createEl("div", "match-grid");
      const leftCol = createEl("div", "match-col");
      const rightCol = createEl("div", "match-col");
      step.pairs.forEach((pair) => {
        [[leftCol, pair[0]], [rightCol, pair[1]]].forEach(([col, text]) => {
          const tile = createEl("button", "option is-matched", text);
          tile.type = "button";
          tile.disabled = true;
          col.append(tile);
        });
      });
      grid.append(leftCol, rightCol);
      el.stage.append(grid);
    } else if (step.type === "open") {
      exerciseHeader("დაწერე პასუხი", step.question, step.image, step);
      const own = createEl("p", "open-answer open-answer--done", answer && answer.text ? answer.text : "-");
      el.stage.append(own, buildOpenCriteria(step, answer ? answer.checked : []).box, buildOpenModel(step));
    }

    if (step.explanation) {
      const note = createEl("aside", "theory__fact lesson-review__note");
      const icon = createEl("span", "theory__fact-icon", "✓");
      icon.setAttribute("aria-hidden", "true");
      note.append(icon, createEl("p", "theory__fact-text", step.explanation));
      el.stage.append(note);
    }
  }

  function answeredOptions(options, layout, picked) {
    const list = createEl("div", "options " + layout);
    options.forEach((opt) => {
      const btn = createEl("button", "option");
      btn.type = "button";
      btn.disabled = true;
      btn.append(createEl("span", "option__text", opt.text));
      if (opt.correct) btn.classList.add("is-correct");
      else if (picked !== null && opt.text === picked) btn.classList.add("is-wrong");
      list.append(btn);
    });
    el.stage.append(list);
  }

  /* ==========================================================
     დასრულება / სიცოცხლეების ამოწურვა
     ========================================================== */

  function hideLesson() {
    stopAudio();
    el.stage.hidden = true;
    el.footer.hidden = true;
  }

  function finishLesson() {
    if (state.finished) return;
    state.finished = true;
    if (isPractice) {
      finishPractice();
      return;
    }
    if (isMistakes) {
      finishMistakes();
      return;
    }
    if (isClean) {
      finishClean();
      return;
    }
    if (isTest) {
      finishTest();
      return;
    }
    if (isPreview) {
      finishPreview();
      return;
    }

    let xpGain = 0;
    let heartGain = 0;
    let firstTime = false;
    let gem = null;
    // უშეცდომო გავლა → გაპრიალებული ქვა; შეცდომით → ნატეხი
    const flawless = state.correct === state.attempts;

    const profile = store.updateProfile((p) => {
      if (!isExamMode) gem = store.recordGem(p, lesson.id, flawless); // აბიტურიენტს ქვები არ აქვს
      firstTime = !p.completedLessons.includes(lesson.id);
      xpGain = firstTime ? store.toCount(lesson.xp, 10) : REPEAT_XP;
      if (firstTime) p.completedLessons.push(lesson.id);
      p.xp += xpGain;

      // წარმატებით დასრულება → +1 ❤️ (მაქსიმუმ 5-მდე; Pro-ს არ სჭირდება)
      if (!unlimited && !isExamMode && p.hearts < store.MAX_HEARTS) {
        heartGain = Math.min(HEART_REWARD, store.MAX_HEARTS - p.hearts);
        p.hearts += heartGain;
      }
    });
    if (!profile) return;

    state.hearts = profile.hearts;
    renderHearts(heartGain > 0);

    const accuracy = questionTotal ? Math.round((state.correct / questionTotal) * 100) : 100;

    hideLesson();
    el.victoryXp.textContent = "+" + xpGain;
    el.victoryAccuracy.textContent = accuracy + "%";
    el.victoryHeartsStat.hidden = heartGain === 0;
    el.victoryHearts.replaceChildren("+" + heartGain + " ", window.IMS_ICONS.el("heart"));
    el.victorySubtitle.textContent = isExamMode
      ? "„" + lesson.title + "“ - " + (firstTime ? "გავლილია." : "გამეორებულია.")
      : firstTime
        ? "„" + lesson.title + "“ - გავლილია!"
        : "განმეორებითი გავლა - სიმბოლური +" + REPEAT_XP + " XP.";
    renderVictoryGem(gem);
    showNotesLink();
    el.victory.hidden = false;
    window.IMS_BEADS.showNew(el.victoryBeads);
    el.victory.querySelector(".result__btn").focus();
  }

  /** ქვა გამარჯვების ეკრანზე: მიღებული/გაპრიალებული ქვა ან მინიშნება, როგორ გაპრიალდეს. */
  function renderVictoryGem(gem) {
    const gems = window.IMS_GEMS;
    if (!gem || !gems || !lessonCourse) return;
    const kind = gems.kindFor(lessonCourse.lessons.indexOf(lesson));
    const name = gems.NAMES[kind];
    let text;
    if (gem.cleaned) {
      text = "მტვერი გაიწმინდა." + (gem.after === "rough"
        ? " ქვა ჯერ ნატეხია - გაიარე გაკვეთილი უშეცდომოდ და გაპრიალდება."
        : " ქვა გაპრიალებულია.");
    } else if (gem.after === "rough") {
      text = (gem.before ? name + " ჯერ ისევ ნატეხია." : "ახალი ქვა - " + name + ", ჯერ ნატეხი.") +
        " გაიარე გაკვეთილი უშეცდომოდ და გაპრიალდება.";
    } else if (gem.before === "rough") {
      text = name + " გაპრიალდა! ✦";
    } else if (gem.before === "polished") {
      text = name + " ისევ ბრწყინავს.";
    } else {
      text = "ახალი ქვა - " + name + ", უშეცდომოდ და უკვე გაპრიალებული! ✦";
    }
    const box = el.victoryGem;
    const art = box.querySelector(".result__gem-art");
    art.replaceChildren(gems.icon(kind, gem.after));
    box.querySelector(".result__gem-text").textContent = text;
    box.hidden = false;
  }

  /** ავტორის რეჟიმი: გაკვეთილი ბოლომდე გაიარე, მაგრამ პროფილში არაფერი ჩაიწერა. */
  /** შედეგის ეკრანზე - ბმული რვეულზე, თუ ამ გაკვეთილზე ჩანაწერი აქვს (js/notebook.js). */
  let notebookReady = false;
  function showNotesLink() {
    if (notebookReady) window.IMS_NOTEBOOK.resultLink(el.victoryNotes);
  }

  function finishPreview() {
    const accuracy = questionTotal ? Math.round((state.correct / questionTotal) * 100) : 100;
    hideLesson();
    el.victoryEmblem.textContent = "✎";
    el.victoryTitle.textContent = "გადახედვა დასრულდა";
    el.victorySubtitle.textContent = "„" + lesson.title + "“ - ავტორის რეჟიმი: XP, ქვა და სიცოცხლე არ შეიცვალა.";
    el.victoryXp.textContent = "0";
    el.victoryAccuracy.textContent = accuracy + "%";
    el.victoryHeartsStat.hidden = true;
    showNotesLink();
    el.victory.hidden = false;
    el.victory.querySelector(".result__btn").focus();
  }

  /**
   * თავის გამოცდის დასრულება: % → ბეჭედი; საუკეთესო შედეგი ინახება (არ ჩამოდის).
   * XP: პირველი ჩაბარება - XP_FIRST, ბეჭდის გაუმჯობესება - XP_UPGRADE, სხვა - XP_REPEAT.
   */
  function finishTest() {
    if (testSection) {
      finishSummary();
      return;
    }
    const pct = steps.length ? Math.round((state.correct / steps.length) * 100) : 0;
    const got = exam.seal(pct);
    let xpGain = 0;
    let prevBest = exam.best(initialProfile, testChapter.id);
    if (!isPreview) {
      const profile = store.updateProfile((p) => {
        prevBest = exam.best(p, testChapter.id);
        const before = prevBest === null ? null : exam.seal(prevBest);
        if (got) {
          if (!before) xpGain = exam.XP_FIRST;
          else if (pct > prevBest && got.id !== before.id) xpGain = exam.XP_UPGRADE;
          else xpGain = exam.XP_REPEAT;
        }
        if (prevBest === null || pct > prevBest) p.chapterTests[testChapter.id] = pct;
        p.xp += xpGain;
      });
      if (!profile) return;
    }

    hideLesson();
    el.victoryEmblem.hidden = true;
    el.victoryGate.src = exam.gateSrc(got ? "passed" : "locked");
    el.victoryGate.hidden = false;
    el.victoryTitle.textContent = isExamMode
      ? (got ? "თავის ტესტი ჩაბარებულია" : "თავის ტესტი ჯერ ვერ ჩაბარდა")
      : got ? "კარიბჭე გავლილია!" : "კარიბჭე ჯერ დაკეტილია";
    const chapterName = "თავი " + toRoman(testChapter.number) + " · " + testChapter.title;
    el.victorySubtitle.textContent = isPreview
      ? chapterName + " - ავტორის რეჟიმი: შედეგი არ შეინახა."
      : got
        ? chapterName + (prevBest !== null && pct <= prevBest ? " - საუკეთესო შედეგი: " + prevBest + "%." : "")
        : chapterName + " - საჭიროა " + exam.PASS + "% მაინც. გაიმეორე გაკვეთილები და სცადე თავიდან!";
    el.victoryXp.textContent = "+" + xpGain;
    el.victoryAccuracy.textContent = pct + "%";
    el.victoryHeartsStat.hidden = true;
    el.victorySealStat.hidden = !got || isExamMode;
    el.victorySeal.textContent = got ? got.label.replace(" ბეჭედი", "") : "";
    el.victory.hidden = false;
    if (!isPreview) window.IMS_BEADS.showNew(el.victoryBeads);
    el.victory.querySelector(".result__btn").focus();
  }

  /**
   * ქვეთავის შეჯამების დასრულება: ≥ PASS - გავლილია (ბეჭდები არ აქვს); საუკეთესო % ინახება.
   * XP: პირველი ჩაბარება - section.XP_FIRST, შემდეგი ჩაბარებები - section.XP_REPEAT.
   */
  function finishSummary() {
    const summary = exam.section;
    const pct = steps.length ? Math.round((state.correct / steps.length) * 100) : 0;
    const passed = pct >= exam.PASS;
    let xpGain = 0;
    if (!isPreview) {
      const profile = store.updateProfile((p) => {
        const prev = summary.best(p, testSection.id);
        if (passed) xpGain = prev !== null && prev >= exam.PASS ? summary.XP_REPEAT : summary.XP_FIRST;
        if (prev === null || pct > prev) p.sectionTests[testSection.id] = pct;
        p.xp += xpGain;
      });
      if (!profile) return;
    }

    hideLesson();
    el.victoryEmblem.hidden = true;
    el.victoryGate.src = summary.IMAGE;
    el.victoryGate.classList.add("result__gate--summary");
    el.victoryGate.classList.toggle("is-dim", !passed);
    el.victoryGate.hidden = false;
    el.victoryTitle.textContent = passed ? "შეჯამება გავლილია" + (isExamMode ? "" : "!") : "შეჯამება ჯერ არ ჩაითვალა";
    const name = "ქვეთავი " + testSection.number + " · " + testSection.title;
    el.victorySubtitle.textContent = isPreview
      ? name + " - ავტორის რეჟიმი: შედეგი არ შეინახა."
      : passed
        ? name
        : name + " - საჭიროა " + exam.PASS + "% მაინც. გაიმეორე გაკვეთილები და სცადე თავიდან!";
    el.victoryXp.textContent = "+" + xpGain;
    el.victoryAccuracy.textContent = pct + "%";
    el.victoryHeartsStat.hidden = true;
    el.victorySealStat.hidden = true;
    el.victory.hidden = false;
    if (!isPreview) window.IMS_BEADS.showNew(el.victoryBeads);
    el.victory.querySelector(".result__btn").focus();
  }

  /** მტვრის გაწმენდის დასრულება: ქვა ისევ ბრწყინავს (ხარისხი არ იცვლება), +CLEAN_XP. */
  function finishClean() {
    const profile = store.updateProfile((p) => {
      store.touchGem(p, lesson.id);
      store.reviewGem(p, lesson.id); // გაწმენდაც გამეორებად ითვლება (საგანძურის ოქრო)
      p.xp += CLEAN_XP;
    });
    if (!profile) return;
    renderProgress();

    const gems = window.IMS_GEMS;
    const kind = gems.kindFor(lessonCourse.lessons.indexOf(lesson));
    const quality = store.gemState(profile, lesson.id) || "polished";
    const accuracy = state.attempts ? Math.round((state.correct / state.attempts) * 100) : 100;

    hideLesson();
    el.victoryEmblem.textContent = "✨";
    el.victoryTitle.textContent = gems.NAMES[kind] + (quality === "rough" ? " მტვრისგან გაიწმინდა!" : " ისევ ბრწყინავს!");
    el.victorySubtitle.textContent = "„" + lesson.title + "“ - " + practiceTarget + " კითხვა გაიმეორე.";
    el.victoryXp.textContent = "+" + CLEAN_XP;
    el.victoryAccuracy.textContent = accuracy + "%";
    el.victoryHeartsStat.hidden = true;
    renderVictoryGem({ before: quality, after: quality, cleaned: true });
    el.victory.hidden = false;
    window.IMS_BEADS.showNew(el.victoryBeads);
    el.victory.querySelector(".result__btn").focus();
  }

  /** სავარჯიშოს დასრულება: +1 ❤️ (მაქს. 5) და +5 XP, შემდეგ დაფაზე დაბრუნება. */
  function finishPractice() {
    let heartGain = 0;

    const profile = store.updateProfile((p) => {
      heartGain = Math.min(HEART_REWARD, Math.max(0, store.MAX_HEARTS - p.hearts));
      p.hearts += heartGain;
      p.xp += PRACTICE_XP;
    });
    if (!profile) return;

    state.hearts = profile.hearts;
    renderHearts(heartGain > 0);
    renderProgress();

    const accuracy = state.attempts ? Math.round((state.correct / state.attempts) * 100) : 100;

    hideLesson();
    el.victoryEmblem.replaceChildren(window.IMS_ICONS.el("heart"));
    el.victoryTitle.textContent = "სიცოცხლე აღდგა!";
    el.victorySubtitle.textContent =
      (practiceTarget === 3 ? "3-ვე" : "ყველა") + " კითხვას სწორად უპასუხე. ახლა გაქვს " + profile.hearts + " სიცოცხლე - ბრუნდები დაფაზე…";
    el.victoryXp.textContent = "+" + PRACTICE_XP;
    el.victoryAccuracy.textContent = accuracy + "%";
    el.victoryHeartsStat.hidden = heartGain === 0;
    el.victoryHearts.replaceChildren("+" + heartGain + " ", window.IMS_ICONS.el("heart"));
    el.victory.hidden = false;
    window.IMS_BEADS.showNew(el.victoryBeads);
    el.victory.querySelector(".result__btn").focus();

    setTimeout(() => store.redirect(DASHBOARD_URL), PRACTICE_REDIRECT_MS);
  }

  /** „ჩემი შეცდომების“ დასრულება: +2 XP თითო კითხვაზე, სიცოცხლე არ იცვლება. */
  function finishMistakes() {
    const xpGain = practiceTarget * MISTAKES_XP;
    const profile = store.updateProfile((p) => {
      p.xp += xpGain;
    });
    if (!profile) return;
    renderProgress();

    const left = profile.mistakes.filter((m) => m.c === practiceCourse.id).length;
    const accuracy = state.attempts ? Math.round((state.correct / state.attempts) * 100) : 100;

    hideLesson();
    el.victoryEmblem.textContent = "🔁";
    el.victoryTitle.textContent = "შეცდომები გამოსწორებულია!";
    el.victorySubtitle.textContent = practiceTarget + " კითხვა გაიმეორე. " +
      (left ? "სიაში კიდევ " + left + " კითხვა დარჩა." : "სია ცარიელია - ყოჩაღ!");
    el.victoryXp.textContent = "+" + xpGain;
    el.victoryAccuracy.textContent = accuracy + "%";
    el.victoryHeartsStat.hidden = true;
    el.victory.hidden = false;
    window.IMS_BEADS.showNew(el.victoryBeads);
    el.victory.querySelector(".result__btn").focus();
  }

  function showGameOver() {
    if (state.finished) return;
    state.finished = true;
    hideLesson();
    // აღდგენის სავარჯიშო - იმავე კურსის კითხვებით; გადასვლა მხოლოდ მოსწავლის არჩევანით
    const refill = document.getElementById("gameOverRefill");
    if (lessonCourse) refill.href = store.URLS.lesson + "?" + new URLSearchParams({ mode: "practice", course: lessonCourse.id }).toString();
    el.gameOver.hidden = false;
    refill.focus();
  }

  /* ==========================================================
     კლავიატურა: Enter → მთავარი ღილაკი, 1–4 → ვარიანტის არჩევა
     ========================================================== */

  /* ==========================================================
     გასვლა (✕): დაწყებულ გაკვეთილზე - „ნამდვილად გსურს?“
     ========================================================== */

  // გამოცდაზე („კარიბჭე“) ვეკითხებით პირველივე კითხვიდან; სხვაგან - პირველი ნაბიჯის შემდეგ
  const started = () => !state.finished && (isTest || state.index > 0 || state.attempts > 0);

  document.querySelector(".lesson-top__close").addEventListener("click", (e) => {
    if (!started()) return;
    e.preventDefault();
    const href = e.currentTarget.href;
    confirmAction({
      title: testSection ? "შევწყვიტოთ შეჯამება?" : isTest ? "შევწყვიტოთ გამოცდა?" : isReview ? "შევწყვიტოთ ვარჯიში?" : "გახვალ გაკვეთილიდან?",
      text: testSection
        ? "შეჯამება შეწყდება და ამ ცდის შედეგი არ შეინახება."
        : isTest
        ? "გამოცდა შეწყდება და ამ ცდის შედეგი არ შეინახება. კარიბჭე ისევ დაგელოდება."
        : isReview
        ? "ვარჯიში შეწყდება და ამ ჯერზე XP არ დაემატება."
        : "ამ გაკვეთილის პროგრესი არ შეინახება - შემდეგ ჯერზე თავიდან დაიწყება. დაკარგული სიცოცხლეები არ დაბრუნდება.",
      ok: "დიახ, გავალ",
      cancel: "არა, გავაგრძელებ",
    }).then((ok) => {
      if (!ok) return;
      state.finished = true; // beforeunload-მა მეორედ აღარ იკითხოს
      window.location.href = href;
    });
  });

  // ჩანართის დახურვა / ბრაუზერის „უკან“ დაწყებულ გაკვეთილზე - ბრაუზერის საკუთარი შეკითხვა
  window.addEventListener("beforeunload", (e) => {
    if (!started()) return;
    e.preventDefault();
    e.returnValue = "";
  });

  document.addEventListener("keydown", (e) => {
    if (state.finished || e.altKey || e.ctrlKey || e.metaKey) return;
    const tag = document.activeElement && document.activeElement.tagName;
    // წერითი პასუხის ველში Enter ახალი ხაზია, ციფრები - ტექსტი
    if (tag === "TEXTAREA" || tag === "INPUT") return;

    if (e.key === "Enter" && tag !== "BUTTON" && tag !== "A" && tag !== "SUMMARY") {
      e.preventDefault();
      el.primaryBtn.click();
      return;
    }

    if (/^[1-9]$/.test(e.key) && el.footer.dataset.state === "idle") {
      const options = el.stage.querySelectorAll(".options .option:not(:disabled)");
      const target = options[Number(e.key) - 1];
      if (target) target.click();
    }
  });

  /* ==========================================================
     ინიციალიზაცია
     ========================================================== */

  renderHearts(false);
  store.renderAuthorBadge();
  preloadImages();
  renderProgress();

  // რვეული (js/notebook.js) - მხოლოდ ერთი გაკვეთილის რეჟიმებში (არა გამოცდაზე / შერეულ ვარჯიშზე)
  const notebook = lesson && !isTest && window.IMS_NOTEBOOK
    ? window.IMS_NOTEBOOK.mount({
      lesson: { id: lesson.id, course: lessonCourse.id, title: lesson.title },
      cardLabel: () => {
        const pos = state.view === null ? state.index : state.view;
        const step = steps[pos];
        return step && (step.type === "theory" || step.type === "source") ? step.title || "თეორია" : "კითხვა · ბარათი " + (pos + 1);
      },
      stage: el.stage,
      footer: el.footer,
      anchor: el.heartsBox,
    })
    : null;
  notebookReady = Boolean(notebook);

  if (isOutOfHearts()) {
    showGameOver();
  } else {
    renderStep();
  }
}, window.IMS_DATA.showLoadError);
