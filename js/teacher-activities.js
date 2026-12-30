/* ==========================================================
   Edubba - „აქტივობები“ (teacher-activities.html)
   ----------------------------------------------------------
   ზემოთ - კლასი და თემა, ქვემოთ - საკლასო თამაშები და მოსწავლის თამაშები (js/activities.js).
   ბარათზე ჩანს, რამდენი მასალაა ამ თემაზე; თამაში იმავე მასალით იხსნება.
   მოსწავლის თამაში games.html-ში იხსნება და მასწავლებელს არაფერი ეწერება (js/games.js).
   ========================================================== */
(function () {
  "use strict";

  const tc = window.IMS_TEACHER;
  if (!tc.isTeacher) return;
  const { createEl, iconEl } = window.IMS_UTILS;
  const data = window.IMS_DATA;
  const games = window.IMS_ACTIVITIES;
  const $ = (id) => document.getElementById(id);

  let courseId = tc.courseId();

  const inLessons = (items, lessons) => {
    const ids = new Set(lessons.map((l) => l.id));
    return items.filter((x) => ids.has(x.lesson)).length;
  };

  /** რამდენი მასალაა: { n, text }. min - ამაზე ნაკლებით თამაში ვერ აეწყობა. */
  const HAVE = {
    quiz: (course, lessons, one) => ({ n: window.IMS_QUIZ.countQuestions(lessons), min: 1, unit: "კითხვა", where: one ? "ამ გაკვეთილში" : "ამ კლასში" }),
    decide: (course) => ({ n: window.IMS_DECIDE.forCourse(course.id).length, min: 1, unit: "სცენარი", where: "ამ კლასისთვის" }),
    whoami: (course, lessons, one, chapter) => ({ n: inLessons(window.IMS_WHOAMI.forCourse(course.id), chapter), min: 4, unit: "გმირი", where: one ? "ამ თავში" : "ამ კლასში" }),
    architect: (course, lessons, one, chapter) => ({ n: inLessons(window.IMS_TIMELINE.forCourse(course.id), chapter), min: 5, unit: "მოვლენა", where: one ? "ამ თავში" : "ამ კლასში" }),
    detective: (course, lessons, one, chapter) => ({ n: inLessons(window.IMS_DETECTIVE.forCourse(course.id), chapter), min: 1, unit: "საქმე", where: one ? "ამ თავში" : "ამ კლასში" }),
  };

  /** ერთი ბარათი; have - { text, none }, href - "" თუ თამაში ვერ აეწყობა. */
  function card(game, have, href) {
    const box = createEl("article", "ex-panel tc-game-card tc-game-card--" + game.id);
    const head = createEl("div", "tc-item__row");
    head.append(iconEl("tc-ic", game.icon), createEl("h3", "tc-game-card__title", game.title));
    const facts = createEl("ul", "tc-game-card__facts");
    facts.append(...game.facts.map((f) => createEl("li", "ex-pill", f)));
    box.append(head, createEl("p", "tc-game-card__text", game.text), facts);
    if (have.text) box.append(createEl("p", "tc-game-card__have" + (have.none ? " is-none" : ""), have.text));
    if (href) {
      const go = createEl("a", have.open ? "ex-btn ex-btn--ghost" : "ex-btn", have.open ? "თამაშის გახსნა" : "დაწყება");
      go.href = href;
      go.setAttribute("aria-label", go.textContent + ": " + game.title);
      box.append(go);
    }
    return box;
  }

  function classCard(game, course, lesson) {
    const chapter = lesson && course.chapters.find((ch) => ch.id === lesson.chapterId);
    const have = HAVE[game.id](course, lesson ? [lesson] : course.lessons, Boolean(lesson), chapter ? chapter.lessons : course.lessons);
    const ready = have.n >= have.min;
    if (ready) return card(game, { text: have.where + ": " + have.n + " " + have.unit }, games.url(game, course.id, lesson ? lesson.id : ""));
    if (game.id === "decide") return card(game, { text: "ამ კლასისთვის სცენარი ჯერ არ არის.", none: true }, "");
    return card(game, { text: have.where + " მასალა ცოტაა - სხვა თავს თამაშში აირჩევ.", none: true, open: true }, games.url(game, course.id, ""));
  }

  /** მოსწავლის თამაში: მასალა - თემის მთელი თავი (დღის გამოწვევას - დასაწყისიდან ამ თემამდე); თუ ცოტაა - მთელი კლასი. */
  function studentCard(game, course, lesson) {
    if (!game.unit) return card(game, {}, games.playUrl(game, course.id, ""));
    const pool = window.IMS_GAME_POOL;
    if (lesson) {
      const upTo = course.lessons.slice(0, course.lessons.findIndex((l) => l.id === lesson.id) + 1);
      const have = pool.count(game.id, course.id, game.id === "daily" ? upTo : course.lessons.filter((l) => l.chapterId === lesson.chapterId));
      if (have.enough) return card(game, { text: (game.id === "daily" ? "ამ თემამდე: " : "ამ თავში: ") + have.n + " " + game.unit }, games.playUrl(game, course.id, lesson.id));
    }
    const all = pool.count(game.id, course.id, course.lessons);
    if (!all.enough) return card(game, { text: "ამ კლასისთვის მასალა ჯერ ცოტაა.", none: true }, "");
    return card(game, { text: (lesson ? "ამ თავში მასალა ცოტაა - იხსნება მთელი კლასით: " : "ამ კლასში: ") + all.n + " " + game.unit }, games.playUrl(game, course.id, ""));
  }

  function render() {
    const course = data.getCourse(courseId);
    const lesson = data.getLesson(courseId, $("actLesson").value);
    $("actCards").replaceChildren(...games.list.map((g) => classCard(g, course, lesson)));
    $("playCards").replaceChildren(...games.student.map((g) => studentCard(g, course, lesson)));
  }

  function load() {
    data.load([courseId]).then(() => {
      const course = data.getCourse(courseId);
      const lesson = tc.lessonIn(course);
      tc.setScope(courseId, lesson ? lesson.id : ""); // ბმულით მოსული თემაც დაგვამახსოვრდეს - თამაშიდან დაბრუნებისას იგივე დახვდება
      tc.fillLessons($("actLesson"), course, lesson ? lesson.id : "", "ყველა გაკვეთილი");
      render();
    }, data.showLoadError);
  }

  tc.fillCourses($("actCourse"), courseId, (id) => {
    courseId = id;
    tc.setScope(id, "");
    window.history.replaceState(null, "", "teacher-activities.html");
    load();
  });
  $("actLesson").addEventListener("change", () => {
    tc.setScope(courseId, $("actLesson").value);
    window.history.replaceState(null, "", "teacher-activities.html");
    render();
  });
  load();
})();
