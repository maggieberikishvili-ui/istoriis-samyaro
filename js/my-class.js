/* ==========================================================
   Edubba - „ჩემი კლასი“ (my-class.html)
   ----------------------------------------------------------
   კლასის გარეშე - 6-ნიშნა კოდის ველი. კლასში - მასწავლებლის დავალებები: მიმდინარე, ვადაგასული,
   შესრულებული. დავალებაში ჯერ თეორიის ბმულებია, შემდეგ პირობა და პასუხის ველი; დაწყებული პასუხი
   თავისით ინახება. ტესტი და კითხვების გამეორება ცალკე გვერდზე იხსნება (class-test.html). ?task=<id> - ეს დავალება გახსნილია.
   კომპიუტერზე - ბილიკის ჩარჩო (js/side.js), კლასის ბარათი მარჯვნივ. სტილი - css/my-class.css.
   მონაცემები - js/classroom.js. მასწავლებლის და მოსწავლის ტექსტი DOM-ში მხოლოდ textContent-ით.
   ========================================================== */
(function () {
  "use strict";

  const { createEl, iconEl, dayLabel, confirmAction } = window.IMS_UTILS;
  const store = window.IMS_STORE;
  const data = window.IMS_DATA;
  const room = window.IMS_CLASSROOM;
  const card = window.IMS_TASKS_CARD;
  const $ = (id) => document.getElementById(id);

  if (!store.requireAuth()) return;
  if (!store.checkDaily()) return;
  if (store.loadProfile().role === "teacher") { // მასწავლებელს კლასები კაბინეტში აქვს
    store.redirect("teacher-classes.html");
    return;
  }

  const DRAFT_DELAY = 400;
  const email = store.loadProfile().email || "";

  const side = window.IMS_SIDE.mount({
    active: "class",
    courses: "go",
    selected: null,
    onCourse: (id) => {
      data.selectCourse(id);
      window.location.href = data.homeUrl(id);
    },
  });

  const dateText = (key) => dayLabel(new Date(key + "T00:00:00"));
  const teacherName = (cls) => (store.accountProfile(cls.teacher) || { name: "მასწავლებელი" }).name;

  /* ---------- კლასში შესვლა და გასვლა ---------- */

  function joinForm() {
    const form = createEl("form", "mc-join");
    form.noValidate = true;
    const input = createEl("input", "mc-join__input");
    input.inputMode = "numeric";
    input.autocomplete = "off";
    input.maxLength = 7;
    input.placeholder = "123 456";
    input.setAttribute("aria-label", "კლასის კოდი");
    const submit = createEl("button", "btn", "შესვლა");
    submit.type = "submit";
    const error = createEl("p", "mc-note is-error");
    error.setAttribute("role", "alert");
    error.hidden = true;
    form.append(input, submit, error);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const result = room.join(input.value, email);
      if (result.error) {
        error.textContent = result.error;
        error.hidden = false;
        input.focus();
        return;
      }
      render("შეხვედი კლასში „" + result.cls.name + "“.");
    });
    return form;
  }

  function askLeave(cls) {
    confirmAction({
      title: "გახვალ კლასიდან „" + cls.name + "“?",
      text: "მასწავლებელი შენს პროგრესს ვეღარ ნახავს. ამ კლასის დავალებები და შენი გაგზავნილი პასუხები წაიშლება.",
      ok: "დიახ, გავალ",
      cancel: "არა",
    }).then((ok) => {
      if (!ok) return;
      room.leave(cls.code, email);
      render("გახვედი კლასიდან „" + cls.name + "“.");
    });
  }

  function renderClasses(classes) {
    $("classCard").hidden = !classes.length;
    $("classList").replaceChildren(...classes.map((cls) => {
      const li = createEl("li", "mc-class");
      const text = createEl("span", "mc-class__text");
      text.append(createEl("b", "", cls.name), createEl("span", "pg-meta", teacherName(cls) + " · " + data.getCourse(cls.course).title));
      const leave = createEl("button", "mc-leave", "გასვლა");
      leave.type = "button";
      leave.setAttribute("aria-label", "კლასიდან გასვლა: " + cls.name);
      leave.addEventListener("click", () => askLeave(cls));
      li.append(text, leave);
      return li;
    }));
    $("otherCode").open = false;
    $("otherCodeForm").replaceChildren(joinForm());
  }

  /* ---------- დავალება ---------- */

  const editing = new Set(); // გაგზავნილი პასუხი, რომელსაც მოსწავლე ცვლის
  const pending = new Set(); // ჯერ შეუნახავი მონახაზები (save ფუნქციები) - გვერდიდან გასვლისას ინახება
  window.addEventListener("pagehide", () => pending.forEach((save) => save()));

  function daysLeft(due) {
    const days = Math.round((new Date(due + "T00:00:00") - new Date(store.todayKey() + "T00:00:00")) / 86400000);
    if (days === 0) return "დღეს იწურება";
    if (days === 1) return "ხვალ იწურება";
    return "დარჩა " + days + " დღე";
  }

  /** ნიშანი დავალების სათაურთან: [ტექსტი, ფერი]. */
  function badge({ task, status, result }) {
    if (result) return [result.points + " / " + result.total, "ok"];
    if (status === "todo") {
      const text = daysLeft(task.due);
      return [text, text.indexOf("დარჩა") === 0 ? "" : "warn"];
    }
    return {
      redo: ["გადასაკეთებელია", "bad"],
      overdue: ["ვადა გავიდა", "bad"],
      check: ["მასწავლებელი ამოწმებს", "warn"],
      late: [task.text ? "მიღებულია" : "შესრულებულია", "ok"],
      done: [task.text ? "მიღებულია" : "შესრულებულია", "ok"],
    }[status];
  }

  function theoryRow(done, text, note, href, needsHeart) {
    const li = createEl("li");
    const a = createEl("a", "mc-theory" + (done ? " is-done" : ""));
    a.href = href;
    const body = createEl("span", "mc-theory__text");
    body.append(createEl("b", "", text), createEl("span", "pg-meta", note));
    a.append(iconEl("mc-theory__icon", done ? "check" : "play"), body);
    // 0 სიცოცხლე - ახალ გაკვეთილს ვერ დაიწყებს (იგივე წესი, რაც ბილიკზე)
    if (needsHeart) a.addEventListener("click", (e) => { if (side.stopWithoutHearts()) e.preventDefault(); });
    li.append(a);
    return li;
  }

  function theoryList({ cls, task }) {
    const profile = store.loadProfile();
    const list = createEl("ul", "mc-theories");
    if (task.kind === "test") {
      const chapter = data.getChapter(cls.course, task.chapter);
      const best = (profile.chapterTests || {})[task.chapter];
      const pass = window.IMS_CHAPTER_TEST.PASS;
      const done = typeof best === "number" && best >= pass;
      list.append(theoryRow(done, "თავის გამოცდა" + (chapter ? ": " + chapter.title : ""),
        typeof best === "number" ? "საუკეთესო შედეგი: " + best + "%" + (done ? "" : ", საჭიროა " + pass + "%") : "ჩასაბარებლად საჭიროა " + pass + "%",
        card.testUrl(cls, task.chapter), false));
      return list;
    }
    task.lessons.forEach((id) => {
      const lesson = data.getLesson(cls.course, id);
      if (!lesson) return;
      const done = profile.completedLessons.includes(id);
      list.append(theoryRow(done, lesson.title, done ? "გავლილია, შეგიძლია გაიმეორო" : "გასავლელია", card.lessonUrl(cls, id), !done));
    });
    return list;
  }

  function commentBox(answer) {
    const box = createEl("div", "mc-comment");
    box.append(createEl("b", "", "მასწავლებლის კომენტარი"), createEl("p", "", answer.comment));
    return box;
  }

  function answerForm(x) {
    const { cls, task, answer } = x;
    const form = createEl("form", "mc-answer");
    form.noValidate = true;
    const area = createEl("textarea", "mc-area");
    area.rows = 6;
    area.maxLength = room.ANSWER_MAX;
    area.placeholder = "დაწერე პასუხი";
    area.setAttribute("aria-label", "შენი პასუხი");
    area.value = x.draft || (answer ? answer.text : "");
    const note = createEl("p", "mc-note", x.draft ? "დაწყებული პასუხი შენახულია." : "");
    note.setAttribute("role", "status");

    let timer = 0;
    const save = () => {
      window.clearTimeout(timer);
      if (!pending.delete(save)) return;
      room.saveDraft(cls.code, task.id, email, area.value);
      note.textContent = area.value.trim() ? "დაწყებული პასუხი შენახულია." : "";
    };
    area.addEventListener("input", () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(save, DRAFT_DELAY);
      pending.add(save);
      note.classList.remove("is-error");
    });
    area.addEventListener("blur", save);

    const row = createEl("div", "mc-actions");
    const send = createEl("button", "btn", answer ? "ხელახლა გაგზავნა" : "პასუხის გაგზავნა");
    send.type = "submit";
    row.append(send);
    if (editing.has(task.id)) {
      const cancel = createEl("button", "mc-link", "გაუქმება");
      cancel.type = "button";
      cancel.addEventListener("click", () => {
        pending.delete(save);
        room.saveDraft(cls.code, task.id, email, "");
        editing.delete(task.id);
        render("", task.id);
      });
      row.append(cancel);
    }
    form.append(area, note, row);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      pending.delete(save);
      if (!area.value.trim()) {
        note.textContent = "ჯერ პასუხი დაწერე.";
        note.classList.add("is-error");
        area.focus();
        return;
      }
      room.submitAnswer(cls.code, task.id, email, area.value);
      editing.delete(task.id);
      render("პასუხი გაიგზავნა. მასწავლებლის შეფასებას აქ ნახავ.", task.id);
    });
    return form;
  }

  function answerPart(x) {
    const { task, answer } = x;
    if (!answer) return [answerForm(x)];
    if (answer.state === "redo") return [commentBox(answer), answerForm(x)];
    if (answer.state === "sent" && (editing.has(task.id) || x.draft)) return [answerForm(x)];

    const nodes = [createEl("p", "mc-sent", answer.text)];
    const row = createEl("div", "mc-actions");
    row.append(createEl("span", "pg-meta", "გაგზავნილია: " + dateText(answer.last)));
    if (answer.state === "sent") {
      const change = createEl("button", "mc-link", "პასუხის შეცვლა");
      change.type = "button";
      change.addEventListener("click", () => {
        editing.add(task.id);
        render("", task.id);
      });
      row.append(change);
    }
    nodes.push(row);
    if (answer.state === "accepted" && answer.comment) nodes.push(commentBox(answer));
    return nodes;
  }

  function stepTitle(number, text) {
    const h = createEl("h3", "mc-step");
    const num = createEl("span", "mc-step__num", String(number));
    num.setAttribute("aria-hidden", "true");
    h.append(num, text);
    return h;
  }

  /** ტესტი და გამეორება: „დაწყება“, ჩაბარების შემდეგ - ქულა და პასუხები. */
  function testPart({ task, me, status, result, progress }) {
    const link = (text) => {
      const a = createEl("a", "btn mc-go", text);
      a.href = card.classTestUrl(task);
      return a;
    };
    if (result) {
      const score = createEl("p", "mc-score");
      score.append(createEl("b", "", result.points + " / " + result.total), createEl("span", "pg-meta", room.percentOf(result) + "%"));
      return [score, room.answersOpen(task) ? link("პასუხები") : createEl("p", "pg-meta", "პასუხები გაიხსნება: " + dayLabel(room.opensOn(task)))];
    }
    if (room.FINISHED.includes(status)) return [createEl("p", "pg-meta", "შესრულებულია: " + dateText(task.done[me]))];
    const start = link(progress ? "გაგრძელება" : "დაწყება");
    if (task.kind === "repeat") return [start];
    const count = createEl("p", "mc-count");
    count.append(window.IMS_ICONS.el("test"), createEl("span", "", task.quiz.items.length + " კითხვა"));
    return [count, start];
  }

  function taskCard(x, many, isOpen) {
    const { cls, task } = x;
    const box = createEl("details", "pg-tile mc-task");
    box.dataset.task = task.id;
    box.open = isOpen;
    const head = createEl("summary");
    const text = createEl("span", "mc-task__text");
    text.append(createEl("span", "pg-name", room.taskTitle(cls, task)),
      createEl("span", "pg-meta", (x.result ? "ჩაბარებულია: " + dateText(x.result.at) : "ვადა: " + dateText(task.due)) + (many ? " · " + cls.name : "")));
    const [label, tone] = badge(x);
    head.append(text, createEl("span", "mc-badge" + (tone ? " mc-badge--" + tone : ""), label));

    const body = createEl("div", "mc-task__body");
    if (x.status === "overdue") body.append(createEl("p", "mc-hint", "ვადა გავიდა, მაგრამ დავალების შესრულება ახლაც შეგიძლია."));
    if (room.isTest(task)) {
      body.append(...testPart(x));
    } else if (task.text) {
      body.append(stepTitle(1, "ჯერ თეორია"), theoryList(x), stepTitle(2, "შემდეგ დავალება"),
        createEl("p", "mc-cond", task.text), ...answerPart(x));
    } else {
      body.append(theoryList(x));
    }
    box.append(head, body);
    return box;
  }

  /* ---------- გვერდი ---------- */

  const wanted = new URLSearchParams(window.location.search).get("task");

  /** message - რა მოხდა ახლა; focusTask - დავალება, რომელიც გახსნილი უნდა დარჩეს. */
  function render(message, focusTask) {
    const classes = email ? room.mine(email) : [];
    const first = !document.querySelector(".mc-task");
    const open = new Set(Array.from(document.querySelectorAll(".mc-task[open]"), (n) => n.dataset.task));
    if (focusTask) open.add(focusTask);

    $("classNote").textContent = message || "";
    $("classNote").hidden = !message;
    $("classSub").textContent = classes.length ? classes.map((c) => c.name).join(", ") : "";
    $("classGuest").hidden = Boolean(email);
    $("classJoin").hidden = !email || classes.length > 0;
    if (email && !classes.length) $("classJoinForm").replaceChildren(joinForm());
    renderClasses(classes);

    data.load(Array.from(new Set(classes.map((c) => c.course)))).then(() => {
      const tasks = classes.length ? room.allTasksFor(email) : [];
      const groups = {
        now: tasks.filter((x) => x.status === "todo" || x.status === "redo"),
        overdue: tasks.filter((x) => x.status === "overdue").reverse(),
        done: tasks.filter((x) => room.FINISHED.includes(x.status)).reverse(),
      };
      if (first) {
        const known = tasks.some((x) => x.task.id === wanted);
        if (known) open.add(wanted);
        else if (groups.now.length) open.add(groups.now[0].task.id);
      }
      Object.keys(groups).forEach((key) => {
        $(key + "Sec").hidden = !groups[key].length;
        $(key + "Note").textContent = String(groups[key].length);
        $(key + "List").replaceChildren(...groups[key].map((x) => taskCard(x, classes.length > 1, open.has(x.task.id))));
      });
      $("tasksNone").hidden = !classes.length || tasks.length > 0;
      $("tasksDone").hidden = !tasks.length || groups.now.length + groups.overdue.length > 0;
      side.update({ profile: store.loadProfile() }); // მენიუს რიცხვი
      if (focusTask && editing.has(focusTask)) document.querySelector('[data-task="' + focusTask + '"] .mc-area').focus();
      if (first && wanted) {
        const node = document.querySelector('[data-task="' + CSS.escape(wanted) + '"]');
        if (node) node.scrollIntoView({ block: "start" });
      }
    }, data.showLoadError);
  }

  store.bindThemeToggle($("themeToggle"));
  render();

  // სხვა ჩანართში ცვლილება (გაკვეთილი გაიარა, მასწავლებელმა შეაფასა) - თუ მოსწავლე ამ დროს არ წერს
  window.addEventListener("storage", (e) => {
    if (e.key !== store.KEYS.currentUser && e.key !== store.KEYS.classes) return;
    if (!store.loadProfile()) {
      store.redirect(store.URLS.login);
      return;
    }
    if (document.activeElement && document.activeElement.matches("textarea, input")) return;
    render();
  });
})();
