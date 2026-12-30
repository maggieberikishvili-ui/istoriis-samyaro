/* ==========================================================
   ისტორიის სამყარო - „ჩემი რვეული“ (notebook.html)
   ----------------------------------------------------------
   ყველა გაკვეთილის ჩანაწერი ერთად (profile.notes, js/notebook.js):
   ძებნა, საგნის ფილტრი, შეცვლა, წაშლა, გაკვეთილზე გადასვლა.
   კომპიუტერზე - ბილიკის ჩარჩო (js/side.js): მარცხნივ კურსზე დაჭერაც ფილტრია,
   მარჯვნივ - „სარჩევი“. სტილი - css/pages.css.
   ჩანართი „ჩემი პასუხები“ - წერითი პასუხები (profile.answers, open ნაბიჯი
   js/lesson.js-ში); ჩანს მხოლოდ მაშინ, თუ ერთი პასუხი მაინც არის.
   ტექსტი DOM-ში მხოლოდ textContent-ით.
   ========================================================== */

(function () {
  "use strict";

  const { createEl, iconEl, fillSwitch, dayLabel, confirmAction } = window.IMS_UTILS;
  const store = window.IMS_STORE;
  const data = window.IMS_DATA;
  const nb = window.IMS_NOTEBOOK;
  const $ = (id) => document.getElementById(id);

  if (!store.requireAuth()) return;
  if (!store.checkDaily()) return;

  const COLORS = 4;     // ჩანაწერის ფერები (--nb-c0…c3)

  let filter = "all";   // "all" ან კურსის id
  let mode = "notes";   // notes | answers

  // მარცხენა სვეტში კურსზე დაჭერა - ფილტრი; იმავეზე მეორედ - ისევ ყველა
  const side = window.IMS_SIDE.mount({
    active: "scroll",
    courses: "toggle",
    selected: null,
    onCourse: (id) => setFilter(filter === id ? "all" : id),
  });

  function setFilter(id) {
    filter = id;
    render();
  }

  /** მოკლე სახელი ბარათზე: „საქართველო“, თუ კლასს ორი საგანი აქვს; სხვა კლასის - სრული. */
  function courseName(id) {
    const c = data.courses.find((x) => x.id === id);
    if (!c) return "";
    return c.short && data.myCourses().includes(c) ? c.short[1] : c.title;
  }

  function when(at) {
    if (!at) return "";
    const d = new Date(at);
    const days = Math.round((new Date(new Date().toDateString()) - new Date(d.toDateString())) / 86400000);
    if (days <= 0) return "დღეს";
    if (days === 1) return "გუშინ";
    if (days < 7) return days + " დღის წინ";
    return dayLabel(d);
  }

  /* ---------- მონაცემები ერთ ფორმატში: [{ id, course, title, items: [{ text, search, … }] }] ---------- */

  function noteGroups(profile) {
    return Object.keys(profile.notes).map((id) => {
      const n = profile.notes[id];
      return {
        id: id, course: n.course, title: n.title,
        items: n.items.map((item, index) => ({ item: item, index: index, at: item.at, search: item.text + " " + item.card })),
      };
    });
  }

  function answerGroups(profile) {
    const answers = profile.answers || {};
    return Object.keys(answers).map((id) => {
      const a = answers[id];
      return {
        id: id, course: a.course, title: a.title,
        items: Object.keys(a.items).sort((x, y) => Number(x) - Number(y))
          .map((k) => ({ item: a.items[k], at: a.items[k].at, search: a.items[k].q + " " + a.items[k].text })),
      };
    });
  }

  const countItems = (groups) => groups.reduce((sum, g) => sum + g.items.length, 0);
  const latestAt = (group) => Math.max.apply(null, group.items.map((x) => x.at));

  /* ---------- გვერდი ---------- */

  function render() {
    const profile = store.loadProfile();
    if (!profile) return;
    const hasAnswers = Object.keys(profile.answers || {}).length > 0;
    if (!hasAnswers) mode = "notes";
    const groups = (mode === "answers" ? answerGroups(profile) : noteGroups(profile)).filter((g) => g.items.length);
    const total = countItems(groups);

    $("notesSummary").textContent = total
      ? total + (mode === "answers" ? " პასუხი · " : " ჩანაწერი · ") + groups.length + " გაკვეთილი"
      : "ჯერ ცარიელია";
    $("notesEmpty").hidden = total > 0;
    $("notesSearch").parentElement.hidden = total === 0;
    $("notesTools").hidden = total === 0 && !hasAnswers;

    renderTabs(hasAnswers);
    renderFilter(groups);

    const q = $("notesSearch").value.trim().toLowerCase();
    const shown = groups
      .filter((g) => filter === "all" || g.course === filter)
      .map((g) => Object.assign({}, g, { items: g.items.filter((x) => !q || (x.search + " " + g.title).toLowerCase().includes(q)) }))
      .filter((g) => g.items.length)
      .sort((a, b) => latestAt(b) - latestAt(a)); // ახალი ჩანაწერის მქონე გაკვეთილები - ზემოთ

    $("notesList").replaceChildren(...shown.map(sheet));
    if (total && !shown.length) {
      $("notesList").append(createEl("p", "pg-none", q ? "ვერაფერი მოიძებნა." : "ამ საგანში ჩანაწერი ჯერ არ გაქვს."));
    }
    renderToc(shown);
    side.update({ profile: profile });
  }

  /** „ჩანაწერები“ / „ჩემი პასუხები“ - მეორე ჩანართი მხოლოდ პასუხების არსებობისას. */
  function renderTabs(hasAnswers) {
    $("notesTabs").hidden = !hasAnswers;
    fillSwitch($("notesTabs"), [{ id: "notes", text: "ჩანაწერები" }, { id: "answers", text: "ჩემი პასუხები" }], mode, (id) => {
      mode = id;
      setFilter("all");
    });
    $("notesSearch").placeholder = mode === "answers" ? "ძებნა პასუხებში" : "ძებნა რვეულში";
  }

  /** საგნის ფილტრი - მხოლოდ ის კურსები, რომლებიც სიაშია (მარცხენა სვეტიდან - ცარიელიც შეიძლება). */
  function renderFilter(groups) {
    const courses = data.courses.filter((c) => groups.some((g) => g.course === c.id));
    if (filter !== "all" && !courses.some((c) => c.id === filter) && !data.myCourses().some((c) => c.id === filter)) filter = "all";
    $("notesCourses").hidden = courses.length < 2;
    fillSwitch($("notesCourses"), [{ id: "all", text: "ყველა" }]
      .concat(courses.map((c) => ({ id: c.id, text: courseName(c.id) }))), filter, setFilter);
    side.select(filter === "all" ? null : filter);
  }

  /** ერთი გაკვეთილი: სათაური (ბმული გაკვეთილზე) და მისი ჩანაწერები / პასუხები. */
  function sheet(group) {
    const box = createEl("section", "pg-tile pg-sheet");
    box.id = "sheet-" + group.id;
    const head = createEl("a", "pg-sheet__head");
    head.href = window.IMS_SIDE.lessonUrl(group.course, group.id);
    head.setAttribute("aria-label", "გაკვეთილზე: " + group.title);
    const body = createEl("span", "pg-body");
    body.append(
      createEl("span", "pg-name", group.title),
      createEl("span", "pg-meta", courseName(group.course) + " · " + group.items.length + (mode === "answers" ? " პასუხი" : " ჩანაწერი"))
    );
    head.append(body, iconEl("pg-go", "next"));
    box.append(head, ...group.items.map((x, k) => (mode === "answers" ? answerCard(x.item, k) : noteCard(group.id, x.item, x.index, k))));
    return box;
  }

  function card(k) {
    return createEl("article", "pg-note pg-note--c" + (k % COLORS));
  }

  function answerCard(item, k) {
    const node = card(k);
    const foot = createEl("div", "pg-note__foot");
    foot.append(createEl("span", "pg-note__src", when(item.at)),
      createEl("span", "pg-note__score", "ქულა: " + item.score + " / " + item.total));
    node.append(createEl("span", "pg-note__question", item.q), createEl("p", "pg-note__text", item.text), foot);
    return node;
  }

  function tool(icon, label) {
    const btn = createEl("button", "pg-tool");
    btn.type = "button";
    btn.title = label;
    btn.setAttribute("aria-label", label);
    btn.append(window.IMS_ICONS.el(icon));
    return btn;
  }

  function noteCard(lessonId, item, index, k) {
    const node = card(k);
    const foot = createEl("div", "pg-note__foot");
    const edit = tool("pencil", "შეცვლა");
    const del = tool("trash", "წაშლა");
    foot.append(createEl("span", "pg-note__src", [when(item.at), item.card].filter(Boolean).join(" · ")), edit, del);
    node.append(createEl("p", "pg-note__text", item.text), foot);

    edit.addEventListener("click", () => {
      const box = createEl("div", "pg-note__edit");
      const area = createEl("textarea", "pg-note__input");
      area.rows = 3;
      area.maxLength = nb.MAX_TEXT;
      area.value = item.text;
      area.setAttribute("aria-label", "ჩანაწერის შეცვლა");
      const save = createEl("button", "btn", "შენახვა");
      save.type = "button";
      save.addEventListener("click", () => {
        nb.edit(lessonId, index, area.value);
        render();
      });
      box.append(area, save);
      node.replaceChildren(box);
      area.focus();
    });
    del.addEventListener("click", () => {
      confirmAction({
        title: "წავშალოთ ჩანაწერი?",
        text: "„" + item.text.slice(0, 80) + (item.text.length > 80 ? "…" : "") + "“ - წაშლილს ვეღარ აღადგენ.",
        ok: "დიახ, წაშალე",
        cancel: "არა",
      }).then((ok) => {
        if (!ok) return;
        nb.remove(lessonId, index);
        render();
      });
    });
    return node;
  }

  /** სარჩევი (მარჯვენა სვეტი): სათაურზე დაჭერა → ამ გაკვეთილის ჩანაწერები. */
  function renderToc(groups) {
    $("notesToc").hidden = groups.length === 0;
    $("tocList").replaceChildren(...groups.map((g) => {
      const li = createEl("li");
      const a = createEl("a", "pg-toc__link", g.title);
      a.href = "#sheet-" + g.id;
      a.append(createEl("span", "pg-toc__count", String(g.items.length)));
      li.append(a);
      return li;
    }));
  }

  store.bindThemeToggle($("themeToggle"));
  $("notesSearch").addEventListener("input", render);
  window.IMS_SIDE.linkNextLesson($("notesEmptyLink"));
  render();
  window.IMS_SIDE.ready();
})();
