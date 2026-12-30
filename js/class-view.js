/* ==========================================================
   Edubba - კლასებისა და დავალებების საერთო ნახაზი (window.IMS_CLASS_VIEW)
   ----------------------------------------------------------
     dateText("2027-01-05") → „5 იანვარი, 2027“
     statusPill(status) → <span class="ex-pill …">
     taskItem(cls, task, onChange) → <li> დავალებით (onChange - წაშლის შემდეგ; მის გარეშე „წაშლა“ არ ჩანს)
   იყენებს js/teacher-home.js, js/teacher-classes.js, js/teacher-tasks.js. სტილი - css/cabinet.css.
   ========================================================== */
(function () {
  "use strict";

  const { createEl, dayLabel, confirmAction } = window.IMS_UTILS;
  const room = window.IMS_CLASSROOM;

  const STATUS = {
    done: { text: "შეასრულა", css: " ex-pill--ok" },
    late: { text: "დაგვიანებით", css: " ex-pill--mid" },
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

  function taskItem(cls, task, onChange) {
    const progress = room.taskProgress(cls, task);
    const li = createEl("li", "tc-item");
    const row = createEl("div", "tc-item__row");
    const text = createEl("div", "tc-item__text");
    text.append(
      createEl("span", "tc-item__title", room.taskTitle(cls, task)),
      createEl("span", "tc-item__meta", cls.name + " · ვადა: " + dateText(task.due) + (room.isActive(task) ? "" : " (გავიდა)")));
    const side = createEl("div", "tc-item__side");
    side.append(createEl("b", "tc-table__num", progress.finished + " / " + progress.total), createEl("span", "tc-item__meta", "შეასრულა"));
    row.append(text, side);
    li.append(row, bar(progress.finished, progress.total));

    if (!onChange) return li;
    const details = createEl("details");
    details.append(createEl("summary", "", "ვინ შეასრულა"));
    const people = createEl("ul", "tc-people");
    progress.rows.forEach((r) => {
      const item = createEl("li");
      item.append(statusPill(r.status, r.student.name));
      people.append(item);
    });
    if (!progress.total) people.append(createEl("li", "tc-muted", "კლასში მოსწავლე ჯერ არ არის."));
    const remove = createEl("button", "tc-link tc-link--bad", "დავალების წაშლა");
    remove.type = "button";
    remove.addEventListener("click", () => {
      confirmAction({
        title: "წავშალოთ დავალება?",
        text: "დავალება მოსწავლეებთანაც გაქრება. მათი პროგრესი უცვლელი რჩება.",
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
    details.append(people, foot);
    li.append(details);
    return li;
  }

  window.IMS_CLASS_VIEW = Object.freeze({ dateText, statusPill, bar, taskItem });
})();
