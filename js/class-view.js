/* ==========================================================
   Edubba - კლასებისა და დავალებების საერთო ნახაზი (window.IMS_CLASS_VIEW)
   ----------------------------------------------------------
     dateText("2027-01-05") → „5 იანვარი, 2027“
     statusPill(status) → <span class="ex-pill …">
     taskItem(cls, task, onChange) → <li> დავალებით: პირობა, პასუხების შემოწმება, ვინ შეასრულა, წაშლა
                                     (onChange - წაშლის შემდეგ; მის გარეშე - მხოლოდ მოკლე ჩანაწერი ბმულით)
   იყენებს js/teacher-home.js, js/teacher-classes.js, js/teacher-tasks.js. სტილი - css/cabinet.css.
   ========================================================== */
(function () {
  "use strict";

  const { createEl, dayLabel, confirmAction } = window.IMS_UTILS;
  const room = window.IMS_CLASSROOM;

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

  function taskItem(cls, task, onChange, isOpen) {
    const progress = room.taskProgress(cls, task);
    const li = createEl("li", "tc-item");
    const row = createEl("div", "tc-item__row");
    const text = createEl("div", "tc-item__text");
    const title = createEl(onChange ? "span" : "a", "tc-item__title", room.taskTitle(cls, task));
    if (!onChange) title.href = "teacher-tasks.html";
    text.append(title,
      createEl("span", "tc-item__meta", cls.name + " · ვადა: " + dateText(task.due) + (room.isActive(task) ? "" : " (გავიდა)")));
    const side = createEl("div", "tc-item__side");
    side.append(createEl("b", "tc-table__num", progress.finished + " / " + progress.total), createEl("span", "tc-item__meta", "შეასრულა"));
    row.append(text, side);
    li.append(row);
    if (task.text) li.append(createEl("p", "tc-cond", task.text));
    li.append(bar(progress.finished, progress.total));
    if (progress.toCheck) li.append(createEl("span", "ex-pill ex-pill--mid tc-tocheck", "შესამოწმებელია " + progress.toCheck + " პასუხი"));

    if (!onChange) return li;
    const details = createEl("details", "tc-item__more");
    details.open = Boolean(isOpen);
    details.append(createEl("summary", "", task.text ? "პასუხები და მოსწავლეები" : "ვინ შეასრულა"));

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
    if (rest.length) details.append(peopleList(task, rest));
    if (!progress.total) details.append(createEl("p", "tc-muted", "კლასში მოსწავლე ჯერ არ არის."));

    const remove = createEl("button", "tc-link tc-link--bad", "დავალების წაშლა");
    remove.type = "button";
    remove.addEventListener("click", () => {
      confirmAction({
        title: "წავშალოთ დავალება?",
        text: "დავალება მოსწავლეებთანაც გაქრება" + (answers.length ? ", მათ გაგზავნილ პასუხებთან ერთად" : "") + ". გაკვეთილების პროგრესი უცვლელი რჩება.",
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

  window.IMS_CLASS_VIEW = Object.freeze({ dateText, statusPill, bar, taskItem });
})();
