/* ==========================================================
   Edubba - ბარათი „დავალებები“ დაფაზე და კაბინეტში (window.IMS_TASKS_CARD)
   ----------------------------------------------------------
     render(box)  - შეუსრულებელი დავალებები (box - ცარიელი <section id="tasksCard">)
     lessonUrl(cls, id), testUrl(cls, chapter) - თეორიის ბმულები, classTestUrl(task) - მასწავლებლის ტესტი
     და გამეორება (js/my-class.js-იც იყენებს)
   სრული გვერდი - my-class.html. მონაცემები - js/classroom.js. სტილი - css/tasks-card.css.
   ========================================================== */
(function () {
  "use strict";

  const { createEl, dayLabel } = window.IMS_UTILS;
  const store = window.IMS_STORE;
  const data = window.IMS_DATA;
  const room = window.IMS_CLASSROOM;
  const MAX_CARDS = 3;

  const lessonUrl = (cls, id) => store.URLS.lesson + "?" + new URLSearchParams({ course: cls.course, lesson: id }).toString();
  const testUrl = (cls, chapter) => window.IMS_CHAPTER_TEST.url(cls.course, chapter);

  const classTestUrl = (task) => "class-test.html?" + new URLSearchParams({ task: task.id }).toString();

  /** პირობიანი დავალება - კლასის გვერდზე; მხოლოდ თეორია - პირდაპირ პირველ გაუვლელ გაკვეთილზე ან გამოცდაზე. */
  function taskUrl(cls, task, profile) {
    if (room.isTest(task)) return classTestUrl(task);
    if (task.text) return "my-class.html?" + new URLSearchParams({ task: task.id }).toString();
    if (task.kind === "test") return testUrl(cls, task.chapter);
    return lessonUrl(cls, task.lessons.find((id) => !profile.completedLessons.includes(id)) || task.lessons[0]);
  }

  /** რა დარჩა: „თეორია 1 / 2“, „დარჩა პასუხი“, „გადასაკეთებელია“. */
  function leftText(x, profile) {
    const { task } = x;
    if (x.status === "redo") return "გადასაკეთებელია";
    if (task.kind === "lessons") {
      const done = task.lessons.filter((id) => profile.completedLessons.includes(id)).length;
      if (done < task.lessons.length) return task.lessons.length > 1 || task.text ? "თეორია\u00a0" + done + "\u00a0/\u00a0" + task.lessons.length : "";
      return task.text && !x.answer ? "დარჩა პასუხი" : "";
    }
    return "";
  }

  function render(box) {
    const profile = store.loadProfile();
    const tasks = profile && profile.role !== "teacher" ? room.tasksFor(profile.email) : [];
    box.hidden = !tasks.length;
    if (!tasks.length) return;
    data.load(Array.from(new Set(tasks.map((x) => x.cls.course)))).then(() => {
      const list = createEl("ul", "tasks-card__list");
      tasks.slice(0, MAX_CARDS).forEach((x) => {
        const { cls, task, status } = x;
        const li = createEl("li");
        const link = createEl("a", "tasks-card__item");
        link.href = taskUrl(cls, task, profile);
        const left = leftText(x, profile);
        link.append(createEl("b", "", room.taskTitle(cls, task)),
          createEl("span", "tasks-card__meta" + (status === "todo" ? "" : " is-late"),
            (status === "overdue" ? "ვადა გავიდა: " : "ვადა: ") + dayLabel(new Date(task.due + "T00:00:00")) + (left ? " · " + left : "")));
        li.append(link);
        list.append(li);
      });
      const more = tasks.length - MAX_CARDS;
      const all = createEl("a", "tasks-card__all", more > 0 ? "და კიდევ " + more + " დავალება" : "ჩემი კლასი");
      all.href = "my-class.html";
      box.replaceChildren(createEl("h2", "tasks-card__title", "დავალებები"), list, all);
    }, () => { box.hidden = true; });
  }

  window.IMS_TASKS_CARD = Object.freeze({ render, lessonUrl, testUrl, classTestUrl });
})();
