/* ==========================================================
   ისტორიის სამყარო - რვეული (გაკვეთილის ჩანაწერები)
   ----------------------------------------------------------
   - ერთი რვეული თითო გაკვეთილზე; ყველა ბარათზე თან მიჰყვება.
     ყოველ ჩანაწერს ახსოვს, რომელ ბარათზე დაიწერა.
   - მონაცემები: profile.notes (js/storage.js → normalizeNotes)
   - ფართო ეკრანზე (≥ 1100px) - გრაგნილი მარჯვენა კიდესთან, მარცხნივ იშლება;
     ვიწროზე - 📜 ღილაკი სიცოცხლეების გვერდით, გრაგნილი ზემოდან ქვემოთ იშლება.
     გრაგნილი ორივე ჯოხზე დაჭერით იხსნება და იხურება.
   - კითხვის ბარათზე ჩანაწერები ჩანს მხოლოდ პასუხის შემოწმების შემდეგ
     (ჯერ თავად სცადოს) - ახლის ჩაწერა ყოველთვის შეიძლება.
   - გვერდები: lesson.html (mount), dashboard.html (ბარათი + მენიუ), notebook.html (სია)
   - ფერები - css/variables.css (--nb-*), ორივე რეჟიმში ერთი (ქაღალდია)
   ========================================================== */

(function () {
  "use strict";

  const store = window.IMS_STORE;
  const MAX_TEXT = 300;
  const MAX_ITEMS = 50;

  /* ---------- მონაცემები ---------- */

  function notesOf(profile) {
    return (profile && profile.notes) || {};
  }

  function forLesson(profile, lessonId) {
    const n = notesOf(profile)[lessonId];
    return n ? n.items : [];
  }

  function total(profile) {
    return Object.values(notesOf(profile)).reduce((sum, n) => sum + n.items.length, 0);
  }

  /** ბოლოს დაწერილი ჩანაწერი: { lessonId, course, title, item } ან null. */
  function latest(profile) {
    let best = null;
    Object.keys(notesOf(profile)).forEach((id) => {
      const n = notesOf(profile)[id];
      n.items.forEach((item) => {
        if (!best || item.at >= best.item.at) best = { lessonId: id, course: n.course, title: n.title, item: item };
      });
    });
    return best;
  }

  /** lesson: { id, course, title } */
  function add(lesson, card, text) {
    const clean = String(text || "").trim().slice(0, MAX_TEXT);
    if (!clean) return null;
    return store.updateProfile((p) => {
      const n = p.notes[lesson.id] || (p.notes[lesson.id] = { course: lesson.course, title: lesson.title, items: [] });
      n.course = lesson.course;
      n.title = lesson.title;
      n.items.push({ card: String(card || "").slice(0, 200), text: clean, at: Date.now() });
      if (n.items.length > MAX_ITEMS) n.items.splice(0, n.items.length - MAX_ITEMS);
    });
  }

  function remove(lessonId, index) {
    return store.updateProfile((p) => {
      const n = p.notes[lessonId];
      if (!n || !n.items[index]) return;
      n.items.splice(index, 1);
      if (!n.items.length) delete p.notes[lessonId];
    });
  }

  function edit(lessonId, index, text) {
    const clean = String(text || "").trim().slice(0, MAX_TEXT);
    if (!clean) return remove(lessonId, index);
    return store.updateProfile((p) => {
      const n = p.notes[lessonId];
      if (n && n.items[index]) n.items[index].text = clean;
    });
  }

  /* ---------- გაკვეთილზე: გრაგნილი ---------- */

  let ui = null;

  /**
   * ctx: { lesson: { id, course, title }, cardLabel(): string, stage, footer, anchor (სიცოცხლეები) }
   */
  function mount(ctx) {
    const { createEl } = window.IMS_UTILS;
    const root = createEl("section", "nbk");
    root.setAttribute("aria-label", "რვეული");

    // ჯოხები - დიდი, გამჭვირვალე სამიზნე; ხილული ჯოხი შიგნითაა
    function rod(cls) {
      const b = createEl("button", "nbk__rod " + cls);
      b.type = "button";
      b.append(createEl("span", "nbk__rod-wood"));
      return b;
    }
    const rodStart = rod("nbk__rod--start");
    const rodEnd = rod("nbk__rod--end");
    const label = createEl("span", "nbk__label");
    rodEnd.append(label);

    const paper = createEl("div", "nbk__paper");
    const inner = createEl("div", "nbk__inner");
    const head = createEl("div", "nbk__head");
    const title = createEl("h2", "nbk__title");
    const close = createEl("button", "nbk__close");
    close.type = "button";
    close.setAttribute("aria-label", "რვეულის დახვევა");
    close.append(window.IMS_ICONS.el("close"));
    head.append(title, close);

    const list = createEl("ol", "nbk__list");
    const empty = createEl("p", "nbk__empty", "ჯერ ცარიელია. ჩაიწერე, რაც დაგამახსოვრდა - რვეული ყველა ბარათზე თან გახლავს.");
    const wait = createEl("p", "nbk__wait", "ჩანაწერები გამოჩნდება პასუხის შემოწმების შემდეგ - ჯერ თავად სცადე!");
    const where = createEl("p", "nbk__where");
    const input = createEl("textarea", "nbk__input");
    input.rows = 2;
    input.maxLength = MAX_TEXT;
    input.placeholder = "ახალი ჩანაწერი…";
    input.setAttribute("aria-label", "ახალი ჩანაწერი");
    const addBtn = createEl("button", "btn nbk__add", "დამატება");
    addBtn.type = "button";
    const form = createEl("div", "nbk__form");
    form.append(where, input, addBtn);

    inner.append(head, list, empty, wait, form);
    paper.append(inner);
    root.append(rodStart, paper, rodEnd);

    // ვიწრო ეკრანი: გრაგნილის ღილაკი სიცოცხლეების გვერდით
    const icon = createEl("button", "nbk-icon");
    icon.type = "button";
    const badge = createEl("span", "nbk-icon__badge");
    icon.append(window.IMS_UTILS.iconEl("nbk-icon__glyph", "scroll"), badge);
    icon.setAttribute("aria-controls", "notebook");
    root.id = "notebook";
    const scrim = createEl("div", "nbk-scrim");

    ctx.anchor.before(icon);
    document.body.append(scrim, root);

    function isOpen() {
      return root.classList.contains("is-open");
    }
    function toggle(open) {
      root.classList.toggle("is-open", open);
      scrim.classList.toggle("is-open", open);
      [rodStart, rodEnd, icon].forEach((b) => b.setAttribute("aria-expanded", String(open)));
      if (open) refresh();
    }
    [rodStart, rodEnd, icon].forEach((b) => b.addEventListener("click", () => toggle(!isOpen())));
    close.addEventListener("click", () => toggle(false));
    scrim.addEventListener("click", () => toggle(false));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && isOpen()) toggle(false);
    });

    addBtn.addEventListener("click", () => {
      if (!add(ctx.lesson, ctx.cardLabel(), input.value)) return;
      input.value = "";
      refresh();
      if (list.lastElementChild) list.lastElementChild.scrollIntoView({ block: "nearest" });
    });
    // ბარათის კლავიშები (1–9, Enter) რვეულში წერისას არ უნდა ამუშავდეს
    input.addEventListener("keydown", (e) => e.stopPropagation());

    /** კითხვის ბარათი, რომელზეც ჯერ არ უპასუხია → ჩანაწერები დამალულია. */
    function hiddenForQuestion() {
      if (ctx.stage.hidden) return false;
      const theory = ctx.stage.querySelector(":scope > .theory, :scope > .source"); // თეორია ან დოკუმენტი (არა გასაშლელი)
      const state = ctx.footer.dataset.state;
      return !theory && !["correct", "wrong", "review"].includes(state);
    }

    function refresh() {
      const items = forLesson(store.loadProfile(), ctx.lesson.id);
      const here = ctx.cardLabel();
      const hide = hiddenForQuestion();
      window.IMS_UTILS.iconText(title, "scroll", "რვეული · " + ctx.lesson.title);
      label.textContent = "რვეული · " + items.length;
      badge.textContent = String(items.length);
      badge.hidden = items.length === 0;
      icon.setAttribute("aria-label", "რვეული - " + items.length + " ჩანაწერი");
      rodEnd.setAttribute("aria-label", "რვეული - " + items.length + " ჩანაწერი");
      rodStart.setAttribute("aria-label", "რვეული");
      where.textContent = "ჩაიწერება ბარათზე: " + here;

      list.textContent = "";
      list.hidden = hide;
      wait.hidden = !hide || items.length === 0;
      empty.hidden = hide || items.length > 0;
      if (hide) return;
      items.forEach((item, i) => {
        const li = createEl("li", "nbk__item nbk__item--c" + (i % 4) + (item.card === here ? " is-here" : ""));
        li.append(createEl("span", "nbk__card", item.card === here ? "ამ ბარათზე" : item.card));
        li.append(createEl("p", "nbk__text", item.text));
        const del = createEl("button", "nbk__del");
        del.type = "button";
        del.setAttribute("aria-label", "ჩანაწერის წაშლა");
        del.append(window.IMS_ICONS.el("close"));
        del.addEventListener("click", () => {
          remove(ctx.lesson.id, i);
          refresh();
        });
        li.append(del);
        list.append(li);
      });
    }

    new MutationObserver(refresh).observe(ctx.stage, { childList: true, attributes: true, attributeFilter: ["hidden"] });
    new MutationObserver(refresh).observe(ctx.footer, { attributes: true, attributeFilter: ["data-state"] });
    refresh();
    ui = { open: () => toggle(true), lesson: ctx.lesson };
    return ui;
  }

  /** შედეგის ეკრანი: ბმული რვეულზე (თუ ამ გაკვეთილზე ჩანაწერი აქვს). */
  function resultLink(button) {
    if (!ui || !button) return;
    const n = forLesson(store.loadProfile(), ui.lesson.id).length;
    button.hidden = n === 0;
    if (!n) return;
    const { createEl, iconEl, iconText } = window.IMS_UTILS;
    const body = createEl("span", "result-notes__body");
    body.append(createEl("span", "result-notes__title", "ამ გაკვეთილზე " + n + " ჩანაწერი გაქვს"),
      iconText(createEl("span", "result-notes__text"), "next", "ნახე და შეავსე რვეულში", true));
    button.replaceChildren(iconEl("result-notes__icon", "scroll"), body);
    button.onclick = () => ui.open();
  }

  window.IMS_NOTEBOOK = Object.freeze({
    MAX_TEXT, forLesson, total, latest, add, remove, edit, mount, resultLink,
    URL: "notebook.html",
  });
})();
