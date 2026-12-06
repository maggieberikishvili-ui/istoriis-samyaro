/* ==========================================================
   ისტორიის სამყარო — „ჩემი რვეული“ (notebook.html)
   ----------------------------------------------------------
   ყველა გაკვეთილის ჩანაწერი ერთად (profile.notes, js/notebook.js):
   ძებნა, კლასის ფილტრი, შეცვლა, წაშლა, გაკვეთილზე გადასვლა.
   ტექსტი DOM-ში მხოლოდ textContent-ით.
   ========================================================== */

(function () {
  "use strict";

  const { createEl, confirmAction } = window.IMS_UTILS;
  const store = window.IMS_STORE;
  const data = window.IMS_DATA;
  const nb = window.IMS_NOTEBOOK;
  const $ = (id) => document.getElementById(id);

  if (!store.requireAuth()) return;

  let filter = "all";

  function courseTitle(id) {
    const c = data.courses.find((x) => x.id === id);
    return c ? c.title : "";
  }

  function when(at) {
    if (!at) return "";
    const d = new Date(at);
    const today = new Date();
    const days = Math.round((new Date(today.toDateString()) - new Date(d.toDateString())) / 86400000);
    if (days <= 0) return "დღეს";
    if (days === 1) return "გუშინ";
    if (days < 7) return days + " დღის წინ";
    return d.toLocaleDateString("ka-GE");
  }

  function lessonHref(courseId, lessonId) {
    return store.URLS.lesson + "?" + new URLSearchParams({ course: courseId, lesson: lessonId }).toString();
  }

  function render() {
    const profile = store.loadProfile();
    if (!profile) return;
    const notes = profile.notes;
    const ids = Object.keys(notes);
    const total = nb.total(profile);
    $("notesSummary").textContent = total
      ? total + " ჩანაწერი · " + ids.length + " გაკვეთილში"
      : "ჯერ ცარიელია";

    // კლასის ფილტრი — მხოლოდ ის კლასები, სადაც ჩანაწერია
    const courses = data.courses.filter((c) => ids.some((id) => notes[id].course === c.id));
    if (filter !== "all" && !courses.some((c) => c.id === filter)) filter = "all";
    const chips = $("notesChips");
    chips.textContent = "";
    chips.hidden = courses.length < 2;
    [{ id: "all", title: "ყველა" }].concat(courses).forEach((c) => {
      const b = createEl("button", "nbp-chip" + (filter === c.id ? " is-on" : ""), c.title);
      b.type = "button";
      b.setAttribute("aria-pressed", String(filter === c.id));
      b.addEventListener("click", () => {
        filter = c.id;
        render();
      });
      chips.append(b);
    });

    const q = $("notesSearch").value.trim().toLowerCase();
    const list = $("notesList");
    list.textContent = "";
    if (!total) {
      list.append(createEl("p", "nbp__empty", "რვეული ჯერ ცარიელია. გაკვეთილზე დააჭირე 📜-ს და ჩაიწერე, რაც დაგამახსოვრდა — ჩანაწერები აქ შეიკრიბება."));
      return;
    }

    // ახალი ჩანაწერის მქონე გაკვეთილები — ზემოთ
    const latestAt = (id) => Math.max.apply(null, notes[id].items.map((it) => it.at));
    let shown = 0;
    ids.sort((a, b) => latestAt(b) - latestAt(a)).forEach((id) => {
      const n = notes[id];
      if (filter !== "all" && n.course !== filter) return;
      const items = n.items.map((item, index) => ({ item, index }))
        .filter(({ item }) => !q || (item.text + " " + item.card + " " + n.title).toLowerCase().includes(q));
      if (!items.length) return;
      const group = createEl("section", "nbp-group");
      const head = createEl("div", "nbp-group__head");
      head.append(createEl("h2", "nbp-group__title", n.title));
      head.append(createEl("span", "nbp-group__course", courseTitle(n.course)));
      group.append(head);
      items.forEach(({ item, index }, k) => {
        group.append(noteCard(id, n, item, index, k));
        shown += 1;
      });
      // „გაკვეთილზე“ — საერთო მრგვალი ღილაკი-ბმული (.rd-link--go, css/global.css)
      const go = createEl("a", "rd-link rd-link--go nbp-group__go", "გაკვეთილზე");
      const arrow = createEl("span", "rd");
      arrow.setAttribute("aria-hidden", "true");
      arrow.append(IMS_ICONS.el("next"));
      go.append(arrow);
      go.href = lessonHref(n.course, id);
      group.append(go);
      list.append(group);
    });
    if (!shown) list.append(createEl("p", "nbp__empty", "ვერაფერი მოიძებნა."));
  }

  function noteCard(lessonId, n, item, index, k) {
    const card = createEl("article", "nbp-note nbk__item--c" + (k % 4));
    card.append(createEl("span", "nbp-note__card", item.card));
    const text = createEl("p", "nbp-note__text", item.text);
    card.append(text);
    const row = createEl("div", "nbp-note__row");
    row.append(createEl("span", "nbp-note__date", when(item.at)));
    const edit = createEl("button", "nbp-note__btn", "შეცვლა");
    edit.type = "button";
    const del = createEl("button", "nbp-note__btn", "წაშლა");
    del.type = "button";
    row.append(edit, del);
    card.append(row);

    edit.addEventListener("click", () => {
      const area = createEl("textarea", "nbk__input nbp-note__edit");
      area.rows = 3;
      area.maxLength = nb.MAX_TEXT;
      area.value = item.text;
      area.setAttribute("aria-label", "ჩანაწერის შეცვლა");
      const save = createEl("button", "btn nbk__add", "შენახვა");
      save.type = "button";
      text.replaceWith(area);
      row.replaceWith(save);
      area.focus();
      save.addEventListener("click", () => {
        nb.edit(lessonId, index, area.value);
        render();
      });
    });
    del.addEventListener("click", () => {
      confirmAction({
        title: "წავშალოთ ჩანაწერი?",
        text: "„" + item.text.slice(0, 80) + (item.text.length > 80 ? "…" : "") + "“ — წაშლილს ვეღარ აღადგენ.",
        ok: "დიახ, წაშალე",
        cancel: "არა",
      }).then((ok) => {
        if (!ok) return;
        nb.remove(lessonId, index);
        render();
      });
    });
    return card;
  }

  store.bindThemeToggle($("themeToggle"));
  $("notesSearch").addEventListener("input", render);
  render();
})();
