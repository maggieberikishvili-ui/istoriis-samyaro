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

  /** რამდენი მასალაა არჩეულ თემაზე; მინიმუმი - game.min (js/activities.js). */
  const HAVE = {
    quiz: (course, lessons, chapter, one) => ({ n: window.IMS_QUIZ.countQuestions(lessons), unit: "კითხვა", where: one ? "ამ გაკვეთილში" : "ამ კლასში" }),
    race: (course, lessons, chapter) => ({ n: window.IMS_QUIZ.countQuestions(chapter), unit: "კითხვა" }),
    memory: (course, lessons, chapter) => ({ n: window.IMS_PAIRS.fromLessons(chapter).length, unit: "წყვილი" }),
    decide: (course) => ({ n: window.IMS_DECIDE.forCourse(course.id).length, unit: "სცენარი", where: "ამ კლასისთვის" }),
    whoami: (course, lessons, chapter) => ({ n: inLessons(window.IMS_WHOAMI.forCourse(course.id), chapter), unit: "გმირი" }),
    architect: (course, lessons, chapter) => ({ n: inLessons(window.IMS_TIMELINE.forCourse(course.id), chapter), unit: "მოვლენა" }),
    detective: (course, lessons, chapter) => ({ n: inLessons(window.IMS_DETECTIVE.forCourse(course.id), chapter), unit: "საქმე" }),
  };

  function card(game, course, lesson) {
    const chapter = lesson && course.chapters.find((ch) => ch.id === lesson.chapterId);
    const have = HAVE[game.id](course, lesson ? [lesson] : course.lessons, chapter ? chapter.lessons : course.lessons, Boolean(lesson));
    const where = have.where || (lesson ? "ამ თავში" : "ამ კლასში");
    const ready = have.n >= game.min;

    const box = createEl("article", "ex-panel tc-game-card tc-game-card--" + game.id);
    const head = createEl("div", "tc-item__row");
    head.append(iconEl("tc-ic", game.icon), createEl("h3", "tc-game-card__title", game.title));
    const facts = createEl("ul", "tc-game-card__facts");
    facts.append(...game.facts.map((f) => createEl("li", "ex-pill", f)));
    const status = createEl("p", "tc-game-card__have" + (ready ? "" : " is-none"), ready
      ? where + ": " + have.n + " " + have.unit
      : game.id === "decide" ? "ამ კლასისთვის სცენარი ჯერ არ არის."
      : where + " მასალა ცოტაა - სხვა თავს თამაშში აირჩევ.");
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
