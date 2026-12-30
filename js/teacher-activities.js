/* ==========================================================
   Edubba - „აქტივობები“ (teacher-activities.html)
   ----------------------------------------------------------
   ზემოთ - კლასი და თემა, ქვემოთ - ხუთი საკლასო თამაში (js/activities.js).
   ბარათზე ჩანს, რამდენი მასალაა ამ თემაზე; თამაში იმავე მასალით იხსნება.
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

  function card(game, course, lesson) {
    const chapter = lesson && course.chapters.find((ch) => ch.id === lesson.chapterId);
    const have = HAVE[game.id](course, lesson ? [lesson] : course.lessons, Boolean(lesson), chapter ? chapter.lessons : course.lessons);
    const ready = have.n >= have.min;

    const box = createEl("article", "ex-panel tc-game-card tc-game-card--" + game.id);
    const head = createEl("div", "tc-item__row");
    head.append(iconEl("tc-ic", game.icon), createEl("h2", "tc-game-card__title", game.title));
    const facts = createEl("ul", "tc-game-card__facts");
    facts.append(...game.facts.map((f) => createEl("li", "ex-pill", f)));
    const status = createEl("p", "tc-game-card__have" + (ready ? "" : " is-none"), ready
      ? have.where + ": " + have.n + " " + have.unit
      : game.id === "decide" ? "ამ კლასისთვის სცენარი ჯერ არ არის."
        : have.where + " მასალა ცოტაა - სხვა თავს თამაშში აირჩევ.");
    box.append(head, createEl("p", "tc-game-card__text", game.text), facts, status);
    if (ready || game.id !== "decide") {
      const go = createEl("a", ready ? "ex-btn" : "ex-btn ex-btn--ghost", ready ? "დაწყება" : "თამაშის გახსნა");
      go.href = games.url(game, course.id, ready && lesson ? lesson.id : "");
      box.append(go);
    }
    return box;
  }

  function render() {
    const course = data.getCourse(courseId);
    const lesson = data.getLesson(courseId, $("actLesson").value);
    $("actCards").replaceChildren(...games.list.map((g) => card(g, course, lesson)));
  }

  function load() {
    data.load([courseId]).then(() => {
      const course = data.getCourse(courseId);
      const lesson = tc.lessonIn(course);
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
