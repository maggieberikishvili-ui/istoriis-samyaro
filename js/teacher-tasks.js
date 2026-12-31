/* ==========================================================
   Edubba - „დავალებები“ (teacher-tasks.html)
   ----------------------------------------------------------
   ახალი დავალება სამ ნაბიჯად: თეორია (გაკვეთილები ან თავის გამოცდა), პირობა საკუთარი სიტყვებით
   (არასავალდებულო), ვადა; ან შედგენილი ტესტი და ვადა. სია: მიმდინარე და ვადაგასული, პასუხების შემოწმება (js/class-view.js).
   მოსწავლე დავალებას დაფაზე და my-class.html-ზე ხედავს.
   მისამართი: ?course=…&lesson=… (თემა უკვე არჩეულია) ან ?class=<კოდი>.
   ========================================================== */
(function () {
  "use strict";

  const tc = window.IMS_TEACHER;
  if (!tc.isTeacher) return;
  const { toRoman } = window.IMS_UTILS;
  const store = window.IMS_STORE;
  const data = window.IMS_DATA;
  const room = window.IMS_CLASSROOM;
  const view = window.IMS_CLASS_VIEW;
  const me = tc.profile.email;
  const $ = (id) => document.getElementById(id);
  const DEFAULT_DAYS = 7;

  const params = new URLSearchParams(window.location.search);
  const classes = room.list(me);
  const saved = tc.load().tests.slice().reverse();
  let cls = null;
  let kind = "lessons";
  let lessonIds = new Set();

  /* ---------- ახალი დავალება ---------- */

  /** შენახული ტესტები ამ კლასისთვის (მე-7-ს ორივე საგანი აქვს). */
  const testsFor = () => saved.filter((t) => data.getCourse(t.course) && data.gradeOf(t.course) === data.gradeOf(cls.course));
  const pickedTest = () => testsFor().find((t) => t.id === $("taskQuiz").value);

  function renderKind() {
    const course = data.getCourse(cls.course);
    const chapters = course.chapters.filter(window.IMS_CHAPTER_TEST.hasTest);
    $("kindTest").disabled = !chapters.length;
    if (!chapters.length) kind = "lessons";
    $("kindLessons").setAttribute("aria-pressed", String(kind === "lessons"));
    $("kindTest").setAttribute("aria-pressed", String(kind === "test"));
    $("kindQuiz").setAttribute("aria-pressed", String(kind === "quiz"));
    $("taskQuizBox").hidden = kind !== "quiz";
    $("taskTextStep").hidden = kind === "quiz";
    $("taskPicked").hidden = kind === "quiz";
    $("stepTheoryText").textContent = kind === "quiz" ? "ტესტი" : "თეორია";
    $("stepDueNum").textContent = kind === "quiz" ? "2" : "3";
    const tests = testsFor();
    $("taskQuiz").hidden = !tests.length;
    tc.fillSelect($("taskQuiz"), tests.map((t) => ({ value: t.id, text: t.title + " - " + t.items.length + " კითხვა" })), $("taskQuiz").value);
    $("taskQuizNew").href = tc.url("teacher-tests.html", { course: cls.course });
    $("taskLessonsBox").hidden = kind !== "lessons";
    $("taskChapterBox").hidden = kind !== "test";
    tc.fillSelect($("taskChapter"), chapters.map((ch) => ({ value: ch.id, text: toRoman(ch.number) + ". " + ch.title })), $("taskChapter").value);
    window.IMS_LESSON_PICKER.render($("taskLessons"), course, lessonIds, renderReady);
    renderReady();
  }

  function renderReady() {
    const ready = kind === "quiz" ? Boolean(pickedTest()) : kind === "test" || lessonIds.size > 0;
    $("taskAdd").disabled = !ready;
    $("taskPicked").textContent = kind === "test" ? "მოსწავლემ გამოცდა მინიმუმ " + window.IMS_CHAPTER_TEST.PASS + "%-ით უნდა ჩააბაროს."
      : lessonIds.size ? "არჩეულია " + lessonIds.size + " გაკვეთილი." : "აირჩიე ერთი გაკვეთილი მაინც.";
  }

  function pickClass(code) {
    cls = room.get(code, me);
    return data.load(Array.from(new Set([cls.course].concat(testsFor().map((t) => t.course))))).then(() => {
      const course = data.getCourse(cls.course);
      const lesson = tc.lessonIn(course);
      lessonIds = new Set(lesson ? [lesson.id] : []);
      renderKind();
    }, data.showLoadError);
  }

  $("kindLessons").addEventListener("click", () => { kind = "lessons"; renderKind(); });
  $("kindTest").addEventListener("click", () => { kind = "test"; renderKind(); });
  $("kindQuiz").addEventListener("click", () => { kind = "quiz"; renderKind(); });
  $("taskForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const due = $("taskDue").value;
    const valid = /^\d{4}-\d{2}-\d{2}$/.test(due) && due >= store.todayKey();
    $("taskError").hidden = valid;
    if (!valid) { $("taskDue").focus(); return; }
    const order = data.getCourse(cls.course).lessons.map((l) => l.id).filter((id) => lessonIds.has(id));
    const text = $("taskText").value;
    const quiz = kind === "quiz" ? room.quizFrom(pickedTest()) : null;
    if (quiz && !quiz.items.length) return; // მხოლოდ წერითი კითხვებისგან შედგენილი ტესტი აპში ვერ ბარდება
    room.addTask(cls.code, quiz ? { kind: "quiz", quiz: quiz, due: due } : kind === "test"
      ? { kind: "test", chapter: $("taskChapter").value, text: text, due: due }
      : { kind: "lessons", lessons: order, text: text, due: due });
    lessonIds = new Set();
    $("taskText").value = "";
    renderKind();
    renderTasks();
    $("activeTitle").scrollIntoView({ behavior: "smooth", block: "center" });
  });

  /* ---------- სია ---------- */

  function renderTasks() {
    room.sync();
    const all = room.list(me).flatMap((c) => c.tasks.map((t) => ({ c: c, t: t })));
    const active = all.filter((x) => room.isActive(x.t)).sort((a, b) => (a.t.due < b.t.due ? -1 : 1));
    const past = all.filter((x) => !room.isActive(x.t)).sort((a, b) => (a.t.due < b.t.due ? 1 : -1));
    const open = view.openTasks();
    const items = (list) => list.map((x) => view.taskItem(x.c, x.t, renderTasks, open.has(x.t.id)));
    $("activeTasks").replaceChildren(...items(active));
    $("activeNone").hidden = active.length > 0;
    $("pastPanel").hidden = !past.length;
    $("pastTasks").replaceChildren(...items(past));
  }

  $("noClasses").hidden = classes.length > 0;
  $("tasksView").hidden = !classes.length;
  if (!classes.length) return;

  // კლასი: ?class=… → არჩეული თემის კურსის კლასი → პირველი
  const start = classes.find((c) => c.code === params.get("class")) ||
    classes.find((c) => c.course === tc.courseId()) || classes[0];
  tc.fillSelect($("taskClass"), classes.map((c) => ({ value: c.code, text: c.name + " - " + data.getCourse(c.course).title })), start.code);
  $("taskClass").addEventListener("change", (e) => pickClass(e.target.value));

  const due = new Date();
  due.setDate(due.getDate() + DEFAULT_DAYS);
  $("taskDue").value = store.toDateKey(due);
  $("taskDue").min = store.todayKey();
  $("taskText").maxLength = room.TEXT_MAX;

  data.load(room.coursesOf(classes)).then(() => pickClass(start.code)).then(renderTasks, data.showLoadError);
})();
