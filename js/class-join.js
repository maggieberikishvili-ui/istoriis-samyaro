/* ==========================================================
   Edubba - მოსწავლის მხარე: კლასი და დავალებები (window.IMS_CLASS_JOIN)
   ----------------------------------------------------------
     open()        - ფანჯარა „ჩემი კლასი“: მასწავლებლის 6-ნიშნა კოდით შესვლა, კლასიდან გასვლა
     card(box)     - შეუსრულებელი დავალებები დაფაზე / კაბინეტში (box - ცარიელი <section>)
   მონაცემები - js/classroom.js. სტილი - css/global.css (.confirm-dialog, .class-join) და css/side.css (.tasks-card).
   ========================================================== */
(function () {
  "use strict";

  const { createEl, dayLabel, confirmAction } = window.IMS_UTILS;
  const store = window.IMS_STORE;
  const data = window.IMS_DATA;
  const room = window.IMS_CLASSROOM;
  const MAX_CARDS = 3;

  const email = () => (store.loadProfile() || {}).email || "";

  function open() {
    const dialog = createEl("dialog", "confirm-dialog class-join");
    dialog.setAttribute("aria-labelledby", "classJoinTitle");
    const title = createEl("h2", "confirm-dialog__title", "ჩემი კლასი");
    title.id = "classJoinTitle";
    const body = createEl("div", "class-join__body");
    const actions = createEl("div", "confirm-dialog__actions");
    const close = createEl("button", "btn btn--outline", "დახურვა");
    close.type = "button";
    close.addEventListener("click", () => dialog.close());
    actions.append(close);
    dialog.append(title, body, actions);
    dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener("close", () => {
      dialog.remove();
      document.dispatchEvent(new CustomEvent("ims:classes")); // დაფა დავალებებს თავიდან ხატავს
    });

    function render(message, isError) {
      const nodes = [];
      if (!email()) {
        nodes.push(createEl("p", "confirm-dialog__text", "კლასში შესასვლელად ანგარიშია საჭირო. სტუმრის პროგრესს მასწავლებელი ვერ ხედავს."));
        body.replaceChildren(...nodes);
        return;
      }
      const mine = room.mine(email());
      mine.forEach((cls) => {
        const row = createEl("p", "class-join__row");
        const leave = createEl("button", "class-join__leave", "გასვლა");
        leave.type = "button";
        leave.addEventListener("click", () => {
          dialog.close();
          confirmAction({ title: "გახვალ კლასიდან „" + cls.name + "“?", text: "მასწავლებელი შენს პროგრესს ვეღარ ნახავს და დავალებები გაქრება.", ok: "დიახ, გავალ", cancel: "არა" }).then((ok) => {
            if (ok) room.leave(cls.code, email());
            open();
          });
        });
        const text = createEl("span", "class-join__name");
        text.append(createEl("b", "", cls.name), createEl("small", "", (store.accountProfile(cls.teacher) || { name: "მასწავლებელი" }).name));
        row.append(text, leave);
        nodes.push(row);
      });
      nodes.push(createEl("p", "confirm-dialog__text", "ჩაწერე 6-ნიშნა კოდი, რომელიც მასწავლებელმა მოგცა. ის დაინახავს შენს სახელსა და პროგრესს, ელფოსტას - არა."));
      const form = createEl("form", "class-join__form");
      const input = createEl("input", "class-join__input");
      input.inputMode = "numeric";
      input.autocomplete = "off";
      input.maxLength = 7;
      input.placeholder = "123 456";
      input.setAttribute("aria-label", "კლასის კოდი");
      const submit = createEl("button", "btn", "შესვლა");
      submit.type = "submit";
      form.append(input, submit);
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const result = room.join(input.value, email());
        render(result.error || "შეხვედი კლასში „" + result.cls.name + "“.", Boolean(result.error));
        body.querySelector("input").focus();
      });
      nodes.push(form);
      if (message) {
        const note = createEl("p", "class-join__note" + (isError ? " is-error" : ""), message);
        note.setAttribute("role", "status");
        nodes.push(note);
      }
      body.replaceChildren(...nodes);
    }

    render();
    document.body.append(dialog);
    dialog.showModal();
    const input = body.querySelector("input");
    if (input) input.focus();
  }

  /** ბმული: პირველი გაუვლელი გაკვეთილი ან თავის გამოცდა. */
  function taskUrl(cls, task, profile) {
    if (task.kind === "test") return window.IMS_CHAPTER_TEST.url(cls.course, task.chapter);
    const next = task.lessons.find((id) => !profile.completedLessons.includes(id)) || task.lessons[0];
    return "lesson.html?" + new URLSearchParams({ course: cls.course, lesson: next }).toString();
  }

  function card(box) {
    const profile = store.loadProfile();
    const tasks = profile && profile.role !== "teacher" ? room.tasksFor(email()) : [];
    box.hidden = !tasks.length;
    if (!tasks.length) return;
    data.load(Array.from(new Set(tasks.map((x) => x.cls.course)))).then(() => {
      const list = createEl("ul", "tasks-card__list");
      tasks.slice(0, MAX_CARDS).forEach(({ cls, task, status }) => {
        const li = createEl("li");
        const link = createEl("a", "tasks-card__item");
        link.href = taskUrl(cls, task, profile);
        const done = task.lessons.filter((id) => profile.completedLessons.includes(id)).length;
        const due = dayLabel(new Date(task.due + "T00:00:00"));
        link.append(createEl("b", "", room.taskTitle(cls, task)),
          createEl("span", "tasks-card__meta" + (status === "overdue" ? " is-late" : ""),
            (status === "overdue" ? "ვადა გავიდა: " : "ვადა: ") + due + (task.lessons.length > 1 ? " · " + done + " / " + task.lessons.length : "")));
        li.append(link);
        list.append(li);
      });
      const more = tasks.length - MAX_CARDS;
      box.replaceChildren(createEl("h2", "tasks-card__title", "დავალებები"), list);
      if (more > 0) box.append(createEl("p", "tasks-card__meta", "და კიდევ " + more));
    }, () => { box.hidden = true; });
  }

  window.IMS_CLASS_JOIN = Object.freeze({ open, card });
})();
