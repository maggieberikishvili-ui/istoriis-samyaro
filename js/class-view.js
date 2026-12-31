/* ==========================================================
   Edubba - კლასებისა და დავალებების საერთო ნახაზი (window.IMS_CLASS_VIEW)
   ----------------------------------------------------------
     dateText("2027-01-05") → „5 იანვარი, 2027“
     statusPill(status) → <span class="ex-pill …">
     taskItem(cls, task, onChange, isOpen) → <li> დავალებით: პირობა, პასუხების შემოწმება, ტესტის შედეგები, ვინ შეასრულა, წაშლა
                                     (onChange - წაშლის შემდეგ; მის გარეშე - მხოლოდ მოკლე ჩანაწერი ბმულით)
     openTasks() → Set გახსნილი დავალებების id-ებით (სიის თავიდან დახატვამდე)
     openDialog, giveDialog, toast - ფანჯარა, „კლასი და ვადა“ და მოკლე შეტყობინება
     repeatPicker(cls, course, list, items, checked, onGiven) → „გაამეორებინე“ ღილაკი; list-ის ხაზებს მოსანიშნს უმატებს
   იყენებს js/teacher-home.js, js/teacher-classes.js, js/teacher-tasks.js, js/teacher-tests.js. სტილი - css/cabinet.css.
   ========================================================== */
(function () {
  "use strict";

  const { createEl, iconText, dayLabel, confirmAction } = window.IMS_UTILS;
  const store = window.IMS_STORE;
  const data = window.IMS_DATA;
  const room = window.IMS_CLASSROOM;
  const REPEAT_DAYS = 3;
  const MISSED_SHOWN = 5;
  const TOAST_MS = 8000;

  const STATUS = {
    done: { text: "შეასრულა", css: " ex-pill--ok" },
    late: { text: "დაგვიანებით", css: " ex-pill--mid" },
    check: { text: "შესამოწმებელია", css: " ex-pill--mid" },
    redo: { text: "გადასაკეთებელია", css: " ex-pill--bad" },
    todo: { text: "ჯერ არა", css: "" },
    overdue: { text: "არ შეასრულა", css: " ex-pill--bad" },
  };

  const dateText = (key) => dayLabel(new Date(key + "T00:00:00"));

  function statusPill(status, prefix) {
    return createEl("span", "ex-pill" + STATUS[status].css, (prefix ? prefix + " - " : "") + STATUS[status].text);
  }

  /** პროგრესის ზოლი 0-100%. */
  function bar(value, total) {
    const box = createEl("span", "ex-bar");
    box.setAttribute("aria-hidden", "true");
    const fill = createEl("i", "ex-bar__fill");
    fill.style.setProperty("--p", (total ? Math.round((value / total) * 100) : 0) + "%");
    box.append(fill);
    return box;
  }

  /* ---------- ფანჯარა, მიცემა, შეტყობინება ---------- */

  function button(css, text, onClick) {
    const b = createEl("button", css, text);
    b.type = "button";
    if (onClick) b.addEventListener("click", onClick);
    return b;
  }

  function field(label, control) {
    const box = createEl("label", "tc-field");
    box.append(createEl("span", "tc-field__label", label), control);
    return box;
  }

  /** ფანჯარა ფორმით: body - კვანძები, action - მთავარი ღილაკი (ან undefined). onSubmit() აბრუნებს false-ს, თუ დახურვა ადრეა. */
  function openDialog(title, body, action, onSubmit) {
    const dialog = createEl("dialog", "tc-dialog" + (action ? " tc-dialog--form" : ""));
    dialog.setAttribute("aria-label", title);
    const head = createEl("div", "tc-dialog__head");
    head.append(createEl("h2", "", title), button("ex-btn ex-btn--ghost ex-btn--sm", "დახურვა", () => dialog.close()));
    const form = createEl("form", "tc-body tc-stack");
    form.noValidate = true;
    form.append(...body);
    if (action) {
      const foot = createEl("div", "tc-dialog__foot");
      const submit = createEl("button", "ex-btn", action);
      submit.type = "submit";
      foot.append(submit);
      form.append(foot);
    }
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!onSubmit || onSubmit() !== false) dialog.close();
    });
    dialog.append(head, form);
    dialog.addEventListener("close", () => dialog.remove());
    // ფორმა გარეთ დაჭერით არ იხურება - დაწერილი ტექსტი რომ არ დაიკარგოს
    if (!action) dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
    document.body.append(dialog);
    dialog.showModal();
    return dialog;
  }

  /** კლასი და ვადა: giveDialog({ title, classes, days, action, onGive(cls, due) }). */
  function giveDialog(o) {
    const select = createEl("select", "tc-select");
    o.classes.forEach((c) => {
      const option = createEl("option", "", c.name + " - " + room.students(c).length + " მოსწავლე");
      option.value = c.code;
      select.append(option);
    });
    const due = createEl("input", "tc-input");
    const day = new Date();
    day.setDate(day.getDate() + o.days);
    due.type = "date";
    due.min = store.todayKey();
    due.value = store.toDateKey(day);
    const error = createEl("p", "tc-error", "მიუთითე დღევანდელი ან მომავალი თარიღი.");
    error.setAttribute("role", "alert");
    error.hidden = true;
    return openDialog(o.title, [field("კლასი", select), field("ვადა", due), error], o.action, () => {
      error.hidden = /^\d{4}-\d{2}-\d{2}$/.test(due.value) && due.value >= store.todayKey();
      if (!error.hidden) { due.focus(); return false; }
      o.onGive(o.classes.find((c) => c.code === select.value), due.value);
      return true;
    });
  }

  /** მოკლე შეტყობინება ქვემოთ; href - ბმული „დავალებები“. */
  function toast(text, href) {
    document.querySelectorAll(".tc-toast").forEach((n) => n.remove());
    const box = createEl("div", "tc-toast");
    box.setAttribute("role", "status");
    box.append(createEl("span", "", text));
    if (href) {
      const a = createEl("a", "tc-link", "დავალებები");
      a.href = href;
      box.append(a);
    }
    document.body.append(box);
    window.setTimeout(() => box.remove(), TOAST_MS);
  }

  const given = (cls, page) => toast("მიეცა: " + cls.name, page === "tasks" ? "" : "teacher-tasks.html?" + new URLSearchParams({ class: cls.code }).toString());

  function repeatPicker(cls, course, list, items, checked, onGiven) {
    const boxes = items.map((item, i) => {
      const li = list.children[i];
      const done = room.isRepeating(cls, item);
      const box = createEl("input", "tc-check-box");
      box.type = "checkbox";
      box.checked = done || checked(i);
      box.disabled = done;
      box.setAttribute("aria-label", "გასამეორებელი კითხვა " + (i + 1));
      li.classList.add("tc-pick");
      li.prepend(box);
      if (done) li.querySelector(".tc-item__text").append(createEl("span", "ex-pill ex-pill--ok", "მიცემულია"));
      return box;
    });
    const picked = () => items.filter((_, i) => boxes[i].checked && !boxes[i].disabled);
    const go = button("ex-btn ex-btn--sm tc-repeat", "", () => {
      const chosen = picked();
      giveDialog({
        title: "გამეორება", classes: [cls], days: REPEAT_DAYS, action: "მიცემა: " + chosen.length + " კითხვა",
        onGive: (target, due) => {
          const links = chosen.map((x) => (x.own ? { own: x.own } : { l: x.l, i: x.i, q: x.q }));
          room.addTask(target.code, { kind: "repeat", due: due, quiz: { title: "გამეორება", course: course, seed: 1, items: links } });
          onGiven(target);
        },
      });
    });
    const update = () => {
      const n = picked().length;
      iconText(go, "redo", n ? "გაამეორებინე " + n + " კითხვა" : "გაამეორებინე");
      go.disabled = !n;
    };
    boxes.forEach((b) => b.addEventListener("change", update));
    update();
    return go;
  }

  /* ---------- ტესტის შედეგები ---------- */

  function studentDialog(task, row) {
    const items = data.resolveItems(task.quiz.course, task.quiz.items);
    const { result } = row;
    openDialog(row.student.name, [
      createEl("p", "tc-average", result.points + " / " + result.total + " · " + dateText(result.at)),
      window.IMS_TEST_REVIEW.list(items, result.picks || {}, "პასუხი"),
    ]);
  }

  /** საშუალო, ქულები, ვის არ ჩაუბარებია, რა შეეშალა კლასს. */
  function quizResults(cls, task, progress, onChange) {
    const nodes = [];
    const done = progress.rows.filter((r) => r.result).sort((a, b) => room.percentOf(b.result) - room.percentOf(a.result));
    const rest = progress.rows.filter((r) => !r.result);
    if (done.length) {
      nodes.push(createEl("p", "tc-average", "საშუალო: " + room.average(done.map((r) => room.percentOf(r.result))) + "%"));
      const list = createEl("ul", "tc-scores");
      done.forEach((r) => {
        const li = createEl("li", "tc-score");
        const name = button("tc-score__name", r.student.name, () => studentDialog(task, r));
        if (r.status === "late") name.append(" ", statusPill("late"));
        li.append(name, bar(r.result.points, r.result.total), createEl("b", "tc-table__num", r.result.points + " / " + r.result.total));
        list.append(li);
      });
      nodes.push(list);
    }
    if (rest.length) nodes.push(peopleList(task, rest));
    const missed = room.missedQuestions(task, progress.rows).slice(0, MISSED_SHOWN);
    if (missed.length) {
      const list = createEl("ul", "tc-list tc-missed");
      list.append(...missed.map((m) => {
        const li = createEl("li", "tc-item");
        const line = createEl("div", "tc-item__row");
        const text = createEl("div", "tc-item__text");
        text.append(createEl("span", "tc-item__title", window.IMS_TEST_REVIEW.prompt(m.item.step)));
        const side = createEl("div", "tc-item__side");
        side.append(createEl("b", "tc-table__num", m.count + " / " + done.length), createEl("span", "tc-item__meta", "შეცდა"));
        line.append(text, side);
        li.append(line);
        return li;
      }));
      const foot = createEl("div", "tc-list__foot");
      foot.append(repeatPicker(cls, task.quiz.course, list, missed.map((m) => m.item), () => true, (target) => { given(target, "tasks"); onChange(); }));
      nodes.push(createEl("h3", "tc-dialog__title", "რა შეეშალა კლასს ყველაზე ხშირად"), list, foot);
    }
    return nodes;
  }

  /** ერთი მოსწავლის პასუხი: ტექსტი, კომენტარი, „მიღებულია“ / „გადასაკეთებელია“. onReview() - შეფასების შემდეგ. */
  function answerItem(cls, task, row, open, onReview) {
    const { answer, student } = row;
    const li = createEl("li");
    const box = createEl("details", "tc-answer");
    box.open = open;
    const head = createEl("summary");
    head.append(createEl("span", "tc-answer__name", student.name), statusPill(row.status));

    const facts = ["გაგზავნა: " + dateText(answer.last) + (room.isLate(task, student.id) ? " (ვადის შემდეგ)" : "")];
    if (!row.theory) facts.push("თეორია ჯერ არ გაუვლია");
    else if (row.early) facts.push("თეორია დავალებამდე ჰქონდა გავლილი");

    if (answer.state === "sent" && answer.comment) facts.push("შენი წინა კომენტარი: " + answer.comment);

    const label = createEl("label", "tc-field");
    const comment = createEl("textarea", "tc-input tc-area tc-area--sm");
    comment.rows = 2;
    comment.maxLength = room.COMMENT_MAX;
    comment.value = answer.state === "sent" ? "" : answer.comment;
    label.append(createEl("span", "tc-field__label", "კომენტარი მოსწავლისთვის"), comment);
    const error = createEl("p", "tc-error", "დაწერე, რა უნდა გადააკეთოს.");
    error.setAttribute("role", "alert");
    error.hidden = true;

    const buttons = createEl("div", "tc-row");
    [["accepted", "მიღებულია", ""], ["redo", "გადასაკეთებელია", " ex-btn--ghost"]].forEach(([state, text, css]) => {
      const button = createEl("button", "ex-btn ex-btn--sm" + css, text);
      button.type = "button";
      button.addEventListener("click", () => {
        if (state === "redo" && !comment.value.trim()) {
          error.hidden = false;
          comment.focus();
          return;
        }
        room.review(cls.code, task.id, student.id, state, comment.value);
        onReview();
      });
      buttons.append(button);
    });

    box.append(head, createEl("p", "tc-item__meta", facts.join(" · ")), createEl("p", "tc-answer__text", answer.text), label, error, buttons);
    li.append(box);
    return li;
  }

  /** მოსწავლეები, რომლებსაც პასუხი არ გამოუგზავნიათ (ან დავალებას პირობა არ აქვს). */
  function peopleList(task, rows) {
    const people = createEl("ul", "tc-people");
    rows.forEach((r) => {
      const waiting = r.status === "todo" || r.status === "overdue";
      let pill = statusPill(r.status, r.student.name);
      if (waiting && r.theory) pill = createEl("span", "ex-pill ex-pill--mid", r.student.name + " - მხოლოდ თეორია");
      else if (!waiting && r.early) pill = createEl("span", "ex-pill", r.student.name + " - ადრე გაიარა");
      const item = createEl("li");
      item.append(pill);
      people.append(item);
    });
    return people;
  }

  const openTasks = () => new Set(Array.from(document.querySelectorAll(".tc-item__more[open]"), (n) => n.parentNode.dataset.task));

  function taskItem(cls, task, onChange, isOpen) {
    const progress = room.taskProgress(cls, task);
    const isQuiz = task.kind === "quiz";
    const li = createEl("li", "tc-item");
    li.dataset.task = task.id;
    const row = createEl("div", "tc-item__row");
    const text = createEl("div", "tc-item__text");
    const title = createEl(onChange ? "span" : "a", "tc-item__title", room.taskTitle(cls, task));
    if (!onChange) title.href = "teacher-tasks.html";
    text.append(title,
      createEl("span", "tc-item__meta", cls.name + " · ვადა: " + dateText(task.due) + (room.isActive(task) ? "" : " (გავიდა)")));
    const side = createEl("div", "tc-item__side");
    side.append(createEl("b", "tc-table__num", progress.finished + " / " + progress.total), createEl("span", "tc-item__meta", isQuiz ? "ჩააბარა" : "შეასრულა"));
    row.append(text, side);
    li.append(row);
    if (task.text) li.append(createEl("p", "tc-cond", task.text));
    li.append(bar(progress.finished, progress.total));
    if (progress.toCheck) li.append(createEl("span", "ex-pill ex-pill--mid tc-tocheck", "შესამოწმებელია " + progress.toCheck + " პასუხი"));

    if (!onChange) return li;
    const details = createEl("details", "tc-item__more");
    details.open = Boolean(isOpen);
    details.append(createEl("summary", "", isQuiz ? "შედეგები" : task.text ? "პასუხები და მოსწავლეები" : "ვინ შეასრულა"));

    const answers = progress.rows.filter((r) => r.answer)
      .sort((a, b) => (a.answer.state === "sent" ? 0 : 1) - (b.answer.state === "sent" ? 0 : 1)); // ჯერ შესამოწმებელი
    const rest = progress.rows.filter((r) => !r.answer);
    if (answers.length) {
      const list = createEl("ul", "tc-answers");
      // შეფასების შემდეგ მხოლოდ ეს დავალება იხატება თავიდან, გახსნილი რჩება და შემდეგი შესამოწმებელი პასუხი იშლება
      const refresh = () => {
        const fresh = room.get(cls.code, cls.teacher);
        const next = taskItem(fresh, fresh.tasks.find((t) => t.id === task.id), onChange, true);
        li.replaceWith(next);
        const focus = next.querySelector(".tc-answer[open] > summary") || next.querySelector(".tc-item__more > summary");
        focus.focus({ preventScroll: true });
      };
      list.append(...answers.map((r, i) => answerItem(cls, task, r, i === 0 && r.answer.state === "sent", refresh)));
      details.append(list);
      if (rest.length) details.append(createEl("p", "tc-item__meta tc-answers__rest", "პასუხი ჯერ არ გამოუგზავნია:"));
    }
    if (isQuiz) details.append(...quizResults(cls, task, progress, onChange));
    else if (rest.length) details.append(peopleList(task, rest));
    if (!progress.total) details.append(createEl("p", "tc-muted", "კლასში მოსწავლე ჯერ არ არის."));

    const remove = createEl("button", "tc-link tc-link--bad", "დავალების წაშლა");
    remove.type = "button";
    remove.addEventListener("click", () => {
      confirmAction({
        title: "წავშალოთ დავალება?",
        text: "დავალება მოსწავლეებთანაც გაქრება" + (isQuiz ? ", შედეგებთან ერთად" : answers.length ? ", მათ გაგზავნილ პასუხებთან ერთად" : "") + ". გაკვეთილების პროგრესი უცვლელი რჩება.",
        ok: "დიახ, წავშალოთ",
        cancel: "არა",
      }).then((ok) => {
        if (!ok) return;
        room.removeTask(cls.code, task.id);
        onChange();
      });
    });
    const foot = createEl("p", "tc-muted");
    foot.append(remove);
    details.append(foot);
    li.append(details);
    return li;
  }

  window.IMS_CLASS_VIEW = Object.freeze({ dateText, statusPill, bar, taskItem, openTasks, button, field, openDialog, giveDialog, given, repeatPicker });
})();
