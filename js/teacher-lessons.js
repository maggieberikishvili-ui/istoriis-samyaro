/* ==========================================================
   Edubba - „გაკვეთილები“ მასწავლებლისთვის (teacher-lessons.html)
   ----------------------------------------------------------
   მარცხნივ - კლასის თავები და გაკვეთილები (ძებნით), მარჯვნივ - გაკვეთილი:
   „მასალა“ (ბარათები, რუკები, დოკუმენტები) და „კითხვები“ (პასუხებით, რომლებიც იმალება).
   მისამართი: ?course=…&lesson=… - ბრაუზერის „უკან“ წინა გაკვეთილს აბრუნებს.
   ========================================================== */
(function () {
  "use strict";

  const tc = window.IMS_TEACHER;
  if (!tc.isTeacher) return;
  const { createEl, toRoman } = window.IMS_UTILS;
  const data = window.IMS_DATA;
  const view = window.IMS_LESSON_VIEW;
  const $ = (id) => document.getElementById(id);

  let course = null;
  let lesson = null;
  let tab = "material";
  let answersOn = true;

  const chapterOf = (l) => course.chapters.find((ch) => ch.id === l.chapterId);

  /* ---------- სია ---------- */

  function lessonButton(l, number) {
    const button = createEl("button", "tc-toc__lesson", number + ". " + l.title);
    button.type = "button";
    if (l === lesson) button.setAttribute("aria-current", "true");
    button.addEventListener("click", () => open(l, true));
    return button;
  }

  function renderToc() {
    const query = $("lessonSearch").value.trim().toLowerCase();
    const list = [];
    course.chapters.forEach((chapter) => {
      const found = chapter.lessons.filter((l) => l.title.toLowerCase().includes(query));
      if (!found.length) return;
      const box = createEl("details", "tc-toc__chapter");
      box.open = Boolean(query) || (lesson && chapter.lessons.includes(lesson));
      const head = createEl("summary");
      head.append(createEl("span", "tc-toc__num", toRoman(chapter.number)), createEl("span", "", chapter.title));
      box.append(head);
      const sectionAt = new Map((chapter.sections || []).filter((s) => s.lessons.length).map((s) => [s.lessons[0].id || s.lessons[0], s]));
      chapter.lessons.forEach((l, i) => {
        if (!query && sectionAt.has(l.id)) box.append(createEl("p", "tc-toc__section", sectionAt.get(l.id).title));
        if (found.includes(l)) box.append(lessonButton(l, i + 1));
      });
      list.push(box);
    });
    if (!list.length) list.push(createEl("p", "tc-muted tc-toc__none", "ასეთი გაკვეთილი ვერ მოიძებნა."));
    $("lessonList").replaceChildren(...list);
  }

  /* ---------- გაკვეთილი ---------- */

  function renderBody() {
    const steps = lesson.steps || [];
    const cards = steps.filter(view.isMaterial);
    const questions = steps.filter((s) => !view.isMaterial(s));
    $("tabMaterial").textContent = "მასალა · " + cards.length;
    $("tabQuestions").textContent = "კითხვები · " + questions.length;
    $("tabMaterial").setAttribute("aria-pressed", String(tab === "material"));
    $("tabQuestions").setAttribute("aria-pressed", String(tab === "questions"));
    $("answersBox").hidden = tab !== "questions";

    const body = $("lessonBody");
    body.classList.toggle("is-answers-off", !answersOn);
    if (tab === "material") {
      body.replaceChildren(...cards.map(view.material));
      return;
    }
    // ref: true - კითხვა წინა დოკუმენტზე ან რუკაზეა მიბმული
    let source = null;
    let number = 0;
    body.replaceChildren(...steps.map((step) => {
      if (step.type === "source") source = step;
      if (view.isMaterial(step)) return null;
      number += 1;
      return view.question(step, number, step.ref && source ? "„" + source.title + "“" : "");
    }).filter(Boolean));
  }

  function renderLesson() {
    const chapter = chapterOf(lesson);
    $("lessonKicker").textContent = course.title + " · თავი " + toRoman(chapter.number) + ". " + chapter.title;
    $("lessonTitle").textContent = lesson.title;
    const params = { course: course.id, lesson: lesson.id };
    $("goGame").href = tc.url("teacher-activities.html", params);
    $("goTest").href = tc.url("teacher-tests.html", params);
    $("goTask").href = tc.url("teacher-tasks.html", params);
    $("goStudent").href = tc.url("lesson.html", params);
    const at = course.lessons.indexOf(lesson);
    [["prevLesson", course.lessons[at - 1]], ["nextLesson", course.lessons[at + 1]]].forEach(([id, l]) => {
      $(id).hidden = !l;
      $(id).onclick = l ? () => open(l, true) : null;
    });
    renderBody();
  }

  /** push - ახალი ჩანაწერი ბრაუზერის ისტორიაში (მომხმარებლის არჩევანი). */
  function open(l, push) {
    lesson = l;
    tab = "material";
    $("reader").classList.add("is-open");
    if (push) {
      window.history.pushState(null, "", tc.url("teacher-lessons.html", { course: course.id, lesson: l.id }));
      window.scrollTo(0, 0);
    }
    tc.setScope(course.id, l.id);
    renderToc();
    renderLesson();
  }

  /** მისამართიდან: გაკვეთილი მითითებულია → იხსნება; არა → კომპიუტერზე ბოლო ნანახი, ტელეფონზე სია. */
  function fromAddress() {
    const id = tc.courseId();
    $("courseSelect").value = id;
    return data.load([id]).then(() => {
      course = data.getCourse(id);
      const asked = data.getLesson(id, new URLSearchParams(window.location.search).get("lesson"));
      open(asked || tc.lessonIn(course) || course.lessons[0], false);
      $("reader").classList.toggle("is-open", Boolean(asked));
    }, data.showLoadError);
  }

  tc.fillCourses($("courseSelect"), tc.courseId(), (id) => {
    $("lessonSearch").value = "";
    tc.setScope(id, "");
    window.history.pushState(null, "", tc.url("teacher-lessons.html", { course: id }));
    fromAddress();
  });
  $("lessonSearch").addEventListener("input", renderToc);
  $("tabMaterial").addEventListener("click", () => { tab = "material"; renderBody(); });
  $("tabQuestions").addEventListener("click", () => { tab = "questions"; renderBody(); });
  $("answersToggle").addEventListener("change", (e) => { answersOn = e.target.checked; renderBody(); });
  $("backToList").addEventListener("click", () => {
    $("reader").classList.remove("is-open");
    const current = $("lessonList").querySelector('[aria-current="true"]');
    if (current) current.scrollIntoView({ block: "center" });
  });
  window.addEventListener("popstate", fromAddress);
  fromAddress();
})();
