/* ==========================================================
   Edubba - „ჩემი კლასები“ (teacher-classes.html)
   ----------------------------------------------------------
   სია: კლასის შექმნა, სანიმუშო კლასი. ერთი კლასი (?class=<კოდი>): შესასვლელი კოდი, მოსწავლეების
   ცხრილი, კითხვები, რომლებზეც კლასი ცდება, დავალებები. მოსწავლის სახელზე დაჭერით - მისი ფანჯარა.
   მონაცემები - js/classroom.js (სერვერამდე ამ ბრაუზერში).
   ========================================================== */
(function () {
  "use strict";

  const tc = window.IMS_TEACHER;
  if (!tc.isTeacher) return;
  const { createEl, confirmAction, toRoman } = window.IMS_UTILS;
  const data = window.IMS_DATA;
  const room = window.IMS_CLASSROOM;
  const view = window.IMS_CLASS_VIEW;
  const me = tc.profile.email;
  const $ = (id) => document.getElementById(id);
  const WEAK_SHOWN = 5;
  const WEAK_CHECKED = 3; // რამდენია თავიდანვე მონიშნული გასამეორებლად
  const MISTAKES_SHOWN = 8;

  const percent = (n) => (n === null ? "-" : n + "%");
  const codeText = (code) => code.slice(0, 3) + " " + code.slice(3);
  const classUrl = (code) => tc.url("teacher-classes.html", { class: code });

  /* ---------- სია ---------- */

  function classCard(cls) {
    const people = room.students(cls);
    const active = cls.tasks.filter(room.isActive).length;
    const card = createEl("a", "ex-panel tc-class");
    card.href = classUrl(cls.code);
    card.append(createEl("span", "tc-class__name", cls.name),
      createEl("span", "tc-class__meta", data.getCourse(cls.course).title),
      createEl("span", "tc-class__meta", people.length + " მოსწავლე · " + active + " მიმდინარე დავალება"));
    return card;
  }

  function renderList() {
    const classes = room.list(me);
    $("classesHave").hidden = !classes.length;
    $("classesEmpty").hidden = classes.length > 0;
    $("classCards").replaceChildren(...classes.map(classCard));
    $("demoBox").hidden = classes.some((c) => c.demo);
  }

  tc.fillCourses($("newCourse"), tc.courseId(), () => {});
  $("newClass").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("newName").value.trim();
    $("newError").hidden = Boolean(name);
    if (!name) { $("newName").focus(); return; }
    const cls = room.create({ name: name, course: $("newCourse").value, teacher: me });
    window.location.href = classUrl(cls.code);
  });
  $("demoBtn").addEventListener("click", () => {
    const id = $("newCourse").value;
    data.load([id]).then(() => {
      window.location.href = classUrl(room.createDemo(me, data.getCourse(id)).code);
    }, data.showLoadError);
  });

  /* ---------- ერთი კლასი ---------- */

  function studentRow(cls, course, student) {
    const sum = room.summary(student.profile, course);
    const tr = createEl("tr");
    const cell = (className, ...content) => {
      const td = createEl("td", className);
      td.append(...content);
      tr.append(td);
    };
    const name = createEl("button", "tc-item__title", student.name);
    name.type = "button";
    name.addEventListener("click", () => openStudent(cls, course, student));
    cell("", name);
    cell("tc-table__bar", createEl("span", "tc-table__num", sum.done + " / " + sum.total), view.bar(sum.done, sum.total));
    cell("tc-table__num", percent(sum.test));
    cell("tc-table__num", percent(sum.accuracy));
    cell("tc-table__num", view.dateText(sum.last));
    return tr;
  }

  function renderClass(code) {
    const cls = room.get(code, me);
    if (!cls) { window.location.replace("teacher-classes.html"); return; }
    const course = data.getCourse(cls.course);
    const people = room.students(cls);

    document.title = cls.name + " - Edubba";
    $("classTitle").textContent = cls.name;
    $("classSub").textContent = course.title + " · " + people.length + " მოსწავლე";
    $("classDemo").hidden = !cls.demo;
    $("codePanel").hidden = cls.demo;
    $("classCode").textContent = codeText(cls.code);

    $("studentsNone").hidden = people.length > 0;
    $("studentsTable").hidden = !people.length;
    $("studentsBody").replaceChildren(...people.map((s) => studentRow(cls, course, s)));

    const weak = room.weakQuestions(cls, course).slice(0, WEAK_SHOWN);
    $("weakNone").hidden = weak.length > 0;
    $("weakList").replaceChildren(...weak.map((w) => {
      const li = createEl("li", "tc-item");
      const box = createEl("details", "tc-weak");
      const head = createEl("summary");
      const text = createEl("span", "tc-item__text");
      text.append(createEl("span", "tc-item__title", window.IMS_LESSON_VIEW.prompt(w.step)), createEl("span", "tc-item__meta", w.lesson.title));
      const side = createEl("span", "tc-item__side");
      side.append(createEl("b", "tc-table__num", w.count + " / " + people.length), createEl("span", "tc-item__meta", "შეცდა"));
      head.append(text, side);
      const link = createEl("a", "tc-link", "გაკვეთილის ნახვა");
      link.href = tc.url("teacher-lessons.html", { course: course.id, lesson: w.lesson.id });
      const answer = window.IMS_LESSON_VIEW.question(w.step, 0, "", true);
      box.append(head, answer, link);
      li.append(box);
      return li;
    }));
    $("weakFoot").hidden = !weak.length;
    if (weak.length) {
      $("weakFoot").replaceChildren(view.repeatPicker(cls, course.id, $("weakList"), weak.map((w) => w.item), (i) => i < WEAK_CHECKED,
        (target) => { view.given(target); renderClass(code); }));
    }

    const tasks = cls.tasks.slice().sort((a, b) => (a.due < b.due ? 1 : -1));
    $("tasksNone").hidden = tasks.length > 0;
    const open = view.openTasks();
    $("classTasks").replaceChildren(...tasks.map((t) => view.taskItem(cls, t, () => renderClass(code), open.has(t.id))));
    $("classNewTask").href = tc.url("teacher-tasks.html", { class: code });

    $("copyCode").onclick = () => {
      const say = (text) => {
        $("copyCode").textContent = text;
        window.setTimeout(() => { $("copyCode").textContent = "კოდის კოპირება"; }, 2000);
      };
      navigator.clipboard.writeText(cls.code).then(() => say("დაკოპირდა"), () => say("ვერ დაკოპირდა"));
    };
    $("renameForm").onsubmit = (e) => {
      e.preventDefault();
      room.rename(code, $("renameInput").value);
      $("renameBox").open = false;
      renderClass(code);
    };
    $("renameInput").value = cls.name;
    $("deleteClass").onclick = () => {
      confirmAction({
        title: "წავშალოთ „" + cls.name + "“?",
        text: "წაიშლება კლასი, მისი დავალებები და გაგზავნილი პასუხები. მოსწავლეების ანგარიშები და პროგრესი უცვლელი რჩება.",
        ok: "დიახ, წავშალოთ",
        cancel: "არა",
      }).then((ok) => {
        if (!ok) return;
        room.remove(code);
        window.location.replace("teacher-classes.html");
      });
    };
  }

  /* ---------- მოსწავლის ფანჯარა ---------- */

  function openStudent(shown, course, student) {
    const cls = room.get(shown.code, me); // პასუხის შეფასება სიის გახსნის შემდეგაც შეიძლებოდა
    const p = student.profile;
    const sum = room.summary(p, course);
    const dialog = createEl("dialog", "tc-dialog");
    dialog.setAttribute("aria-labelledby", "studentTitle");
    const close = () => { dialog.close(); };
    dialog.addEventListener("close", () => dialog.remove());
    dialog.addEventListener("click", (e) => { if (e.target === dialog) close(); });

    const head = createEl("div", "tc-dialog__head");
    const title = createEl("h2", "", student.name);
    title.id = "studentTitle";
    const x = createEl("button", "ex-btn ex-btn--ghost ex-btn--sm", "დახურვა");
    x.type = "button";
    x.addEventListener("click", close);
    head.append(title, x);

    const body = createEl("div", "tc-body");
    const facts = createEl("dl", "tc-facts");
    [["გაკვეთილები", sum.done + " / " + sum.total], ["გამოცდები", percent(sum.test)],
      ["სწორი პასუხები", percent(sum.accuracy)], ["ბოლოს შემოვიდა", view.dateText(sum.last)]].forEach(([label, value]) => {
      const box = createEl("div");
      box.append(createEl("dt", "", label), createEl("dd", "", value));
      facts.append(box);
    });
    body.append(facts);

    const section = (text) => body.append(createEl("h3", "tc-dialog__title", text));
    const list = (rows) => {
      const ul = createEl("ul", "tc-list");
      ul.append(...rows);
      body.append(ul);
    };
    const row = (text, side) => {
      const li = createEl("li", "tc-item");
      const line = createEl("div", "tc-item__row");
      line.append(createEl("span", "tc-item__text", text), side);
      li.append(line);
      return li;
    };

    section("თავები");
    const done = new Set(p.completedLessons);
    list(course.chapters.filter((ch) => ch.lessons.length).map((ch) => {
      const n = ch.lessons.filter((l) => done.has(l.id)).length;
      const test = (p.chapterTests || {})[ch.id];
      const item = row(toRoman(ch.number) + ". " + ch.title, createEl("span", "tc-item__meta tc-table__num",
        n + " / " + ch.lessons.length + (typeof test === "number" ? " · გამოცდა " + test + "%" : "")));
      item.append(view.bar(n, ch.lessons.length));
      return item;
    }));

    const tasks = cls.tasks.filter((t) => room.applies(student, t));
    if (tasks.length) {
      section("დავალებები");
      list(tasks.map((t) => row(room.taskTitle(cls, t), view.statusPill(room.statusOf(t, student.id)))));
    }

    section("ბოლო შეცდომები");
    const mistakes = p.mistakes.filter((m) => m.c === course.id).slice(-MISTAKES_SHOWN).reverse()
      .map((m) => ({ lesson: data.getLesson(m.c, m.l), step: data.findStep(m.c, m.l, m.i, m.q) })).filter((m) => m.lesson && m.step);
    if (mistakes.length) {
      list(mistakes.map((m) => {
        const li = createEl("li", "tc-item");
        li.append(createEl("span", "", window.IMS_LESSON_VIEW.prompt(m.step)), createEl("span", "tc-item__meta", m.lesson.title));
        return li;
      }));
    } else {
      body.append(createEl("p", "tc-muted", "გასამეორებელი შეცდომა არ აქვს."));
    }

    if (!cls.demo) {
      const remove = createEl("button", "tc-link tc-link--bad", "კლასიდან ამოშლა");
      remove.type = "button";
      remove.addEventListener("click", () => {
        close();
        confirmAction({
          title: "ამოვშალოთ " + student.name + "?",
          text: "მოსწავლე ამ კლასში აღარ იქნება და მისი გაგზავნილი პასუხები წაიშლება. ანგარიში და პროგრესი უცვლელი რჩება.",
          ok: "დიახ, ამოვშალოთ",
          cancel: "არა",
        }).then((ok) => {
          if (!ok) return;
          room.removeStudent(cls.code, student.id);
          renderClass(cls.code);
        });
      });
      const foot = createEl("p", "tc-dialog__title");
      foot.append(remove);
      body.append(foot);
    }

    dialog.append(head, body);
    document.body.append(dialog);
    dialog.showModal();
  }

  /* ---------- გვერდის არჩევა ---------- */

  window.IMS_STORE.bindThemeToggle($("themeToggleClass"));

  const code = new URLSearchParams(window.location.search).get("class");
  const cls = code ? room.get(code, me) : null;
  $("listView").hidden = Boolean(cls);
  $("classView").hidden = !cls;
  if (!cls) {
    renderList();
    return;
  }
  data.load(room.coursesOf([cls])).then(() => { room.sync(); renderClass(cls.code); }, data.showLoadError);
})();
