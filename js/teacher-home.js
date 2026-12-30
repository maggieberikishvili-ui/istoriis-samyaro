/* ==========================================================
   Edubba - მასწავლებლის კაბინეტის მთავარი (teacher.html)
   ----------------------------------------------------------
   ზემოთ - დღევანდელი თემა (კლასი + გაკვეთილი) და ოთხი მოქმედება ამ თემაზე;
   ქვემოთ - კლასები, მიმდინარე დავალებები, შენახული ტესტები.
   არჩეული თემა ინახება (IMS_TEACHER.setScope) და ყველა გვერდზე გადაჰყვება.
   ========================================================== */
(function () {
  "use strict";

  const tc = window.IMS_TEACHER;
  if (!tc.isTeacher) return;
  const { createEl, iconEl, dayLabel } = window.IMS_UTILS;
  const data = window.IMS_DATA;
  const room = window.IMS_CLASSROOM;
  const view = window.IMS_CLASS_VIEW;
  const $ = (id) => document.getElementById(id);
  const WEEKDAYS = ["კვირა", "ორშაბათი", "სამშაბათი", "ოთხშაბათი", "ხუთშაბათი", "პარასკევი", "შაბათი"];
  const MAX_ROWS = 4;

  const ACTIONS = [
    { css: "lesson", icon: "course", title: "გაკვეთილის ნახვა", text: "მასალა, რუკები, კითხვები პასუხებით", page: "teacher-lessons.html" },
    { css: "game", icon: "games", title: "აქტივობა კლასში", text: "შვიდი თამაში ეკრანისთვის", page: "teacher-activities.html" },
    { css: "test", icon: "test", title: "ტესტის შედგენა", text: "ორი ვარიანტი დასაბეჭდად", page: "teacher-tests.html" },
    { css: "task", icon: "days", title: "დავალების მიცემა", text: "თეორია, პირობა და ვადა", page: "teacher-tasks.html" },
  ];

  const now = new Date();
  $("homeTitle").textContent = "გამარჯობა, " + tc.profile.name;
  $("homeDate").textContent = WEEKDAYS[now.getDay()] + ", " + dayLabel(now);

  /* ---------- დღევანდელი თემა ---------- */

  let courseId = tc.courseId();

  function renderActions() {
    const lessonId = $("scopeLesson").value;
    $("homeActions").replaceChildren(...ACTIONS.map((a) => {
      const link = createEl("a", "tc-action tc-action--" + a.css);
      link.href = tc.url(a.page, { course: courseId, lesson: lessonId });
      link.append(iconEl("tc-ic", a.icon), createEl("b", "", a.title), createEl("small", "", a.text));
      return link;
    }));
  }

  function renderScope() {
    data.load([courseId]).then(() => {
      const course = data.getCourse(courseId);
      const lesson = tc.lessonIn(course) || course.lessons[0];
      tc.fillLessons($("scopeLesson"), course, lesson.id);
      renderActions();
    }, data.showLoadError);
  }

  tc.fillCourses($("scopeCourse"), courseId, (id) => {
    courseId = id;
    tc.setScope(id, "");
    renderScope();
  });
  $("scopeLesson").addEventListener("change", () => {
    tc.setScope(courseId, $("scopeLesson").value);
    renderActions();
  });
  renderScope();

  /* ---------- კლასები, დავალებები, ტესტები ---------- */

  function empty(box, text, label, href) {
    const node = createEl("div", "tc-empty");
    const link = createEl("a", "ex-btn ex-btn--ghost", label);
    link.href = href;
    node.append(createEl("p", "", text), link);
    box.replaceChildren(node);
  }

  function row(title, href, meta, side) {
    const li = createEl("li", "tc-item");
    const line = createEl("div", "tc-item__row");
    const text = createEl("div", "tc-item__text");
    const link = createEl("a", "tc-item__title", title);
    link.href = href;
    text.append(link, createEl("span", "tc-item__meta", meta));
    line.append(text);
    if (side) line.append(createEl("span", "tc-item__side tc-item__meta", side));
    li.append(line);
    return li;
  }

  function fill(box, items) {
    const list = createEl("ul", "tc-list");
    list.append(...items.slice(0, MAX_ROWS));
    box.replaceChildren(list);
  }

  const classes = room.list(tc.profile.email);

  if (!classes.length) {
    empty($("homeClasses"), "კლასი ჯერ არ გაქვს. შექმენი კლასი და მოსწავლეებს 6-ნიშნა კოდი მიეცი.", "კლასის შექმნა", "teacher-classes.html");
  } else {
    fill($("homeClasses"), classes.map((c) => row(c.name, tc.url("teacher-classes.html", { class: c.code }),
      data.getCourse(c.course).title, room.students(c).length + " მოსწავლე")));
  }

  const tests = tc.load().tests.slice().reverse();
  if (!tests.length) {
    empty($("homeTests"), "შედგენილი ტესტი აქ შეინახება და ნებისმიერ დროს დაბეჭდავ.", "ტესტის შედგენა", "teacher-tests.html");
  } else {
    fill($("homeTests"), tests.map((t) => row(t.title, tc.url("teacher-tests.html", { test: t.id }),
      data.getCourse(t.course).title, t.items.length + " კითხვა")));
  }

  // დავალების სახელს გაკვეთილის სათაური სჭირდება - კლასების კურსები უნდა ჩაიტვირთოს
  data.load(Array.from(new Set(classes.map((c) => c.course)))).then(() => {
    room.sync();
    const active = [];
    room.list(tc.profile.email).forEach((c) => c.tasks.filter((t) => room.isActive(t) || room.taskProgress(c, t).toCheck).forEach((t) => active.push({ c: c, t: t })));
    active.sort((a, b) => (a.t.due < b.t.due ? -1 : 1));
    if (!active.length) empty($("homeTasks"), "მიმდინარე დავალება არ არის.", "დავალების მიცემა", "teacher-tasks.html");
    else fill($("homeTasks"), active.map((x) => view.taskItem(x.c, x.t)));
  }, data.showLoadError);
})();
