/* ==========================================================
   Edubba - საკლასო თამაშის საწყისი ეკრანი (window.IMS_GAME_START)
   ----------------------------------------------------------
   საერთოა შვიდივე თამაშისთვის: მარცხნივ თამაშის აღწერა და წესები (HTML-ში),
   მარჯვნივ - თემა და პარამეტრები. სტილი - css/game-start.css (gs-*).
     chips(box, items, value, onPick)             - ღილაკების ჯგუფი, სადაც ერთი არჩეულია
     courseSelect(select, all, enough, value, onPick) - კლასის სია; სადაც მასალა არ არის - „მალე“
     items(box, list, empty)                      - სია, საიდანაც თამაში იწყება: [{ title, meta, onPick }]
     material(opts)                               - თემა: ერთი ხაზი + „შეცვლა“ (კლასი და გაკვეთილები)
   ========================================================== */
(function () {
  "use strict";

  const { createEl, iconEl, toRoman } = window.IMS_UTILS;

  function chips(box, items, value, onPick) {
    box.replaceChildren(...items.map((item) => {
      const chip = createEl("button", "gs-chip", item.label);
      chip.type = "button";
      chip.setAttribute("role", "radio");
      chip.setAttribute("aria-checked", String(item.value === value));
      chip.disabled = Boolean(item.disabled);
      chip.addEventListener("click", () => {
        onPick(item.value);
        // სია თავიდან დაიხატა - კლავიატურის ფოკუსი არჩეულზე რჩება
        const now = box.querySelector('[aria-checked="true"]');
        if (now) now.focus();
      });
      return chip;
    }));
  }

  function courseSelect(select, all, enough, value, onPick) {
    select.replaceChildren(...all.map((course) => {
      const ready = enough(course);
      const option = createEl("option", "", ready ? course.title : course.title + " · მალე");
      option.value = course.id;
      option.disabled = !ready;
      option.selected = course.id === value;
      return option;
    }));
    select.onchange = () => onPick(select.value);
  }

  function items(box, list, empty) {
    if (!list.length) {
      box.replaceChildren(createEl("p", "gs-empty", empty));
      return;
    }
    box.replaceChildren(...list.map((item) => {
      const button = createEl("button", "gs-item");
      button.type = "button";
      const text = createEl("span", "gs-item__text");
      text.append(createEl("b", "", item.title), createEl("small", "", item.meta));
      button.append(text, iconEl("gs-item__go", "play"));
      button.addEventListener("click", item.onPick);
      return button;
    }));
  }

  /** არჩეული მასალა ერთი ხაზით: „ყველა გაკვეთილი“, „თავი I. …“, „5. …“ ან „არჩეულია 4 გაკვეთილი“. */
  function topicName(course, picked) {
    const chapters = course.chapters.filter((ch) => ch.lessons.length);
    const whole = chapters.filter((ch) => ch.lessons.every((l) => picked.has(l.id)));
    const inWhole = whole.reduce((n, ch) => n + ch.lessons.length, 0);
    if (!picked.size) return "აირჩიე ერთი გაკვეთილი მაინც";
    if (whole.length === chapters.length) return "ყველა გაკვეთილი";
    if (picked.size === 1) {
      const chapter = chapters.find((ch) => ch.lessons.some((l) => picked.has(l.id)));
      const i = chapter.lessons.findIndex((l) => picked.has(l.id));
      return (i + 1) + ". " + chapter.lessons[i].title;
    }
    if (picked.size === inWhole) {
      return whole.length === 1
        ? "თავი " + toRoman(whole[0].number) + ". " + whole[0].title
        : "თავები " + whole.map((ch) => toRoman(ch.number)).join(", ");
    }
    return "არჩეულია " + picked.size + " გაკვეთილი";
  }

  /**
   * თემის არჩევა #topic-ში. opts:
   *   count(lessons, course) - რამდენი კითხვა/წყვილი/გმირია ამ გაკვეთილებში; unit - მისი სახელი
   *   enough(lessons, course) - ეყოფა თუ არა მასალა თამაშს (კლასს, სადაც არ ეყოფა, „მალე“ აწერია)
   *   wholeCourse - ნაგულისხმევად ყველა გაკვეთილი (თორემ პირველი თავი, სადაც მასალა საკმარისია)
   *   onChange() - ყოველი ცვლილების შემდეგ
   * კაბინეტიდან მოსული ბმული (?course=…&lesson=… ან &chapterOf=…) თავიდანვე არჩეულია.
   * აბრუნებს: render(), course(), lessons() და error(ტექსტი) - შეტყობინება თემის ქვეშ, სია თავისით იხსნება; error("") - ქრება.
   */
  function material(opts) {
    const data = window.IMS_DATA;
    const picker = window.IMS_LESSON_PICKER;
    const ready = (c) => opts.enough(c.lessons, c);
    const all = data.courses.filter((c) => /^grade-/.test(c.id) || ready(c));
    const asked = picker.fromUrl(all.filter(ready));
    let courseId = asked ? asked.courseId : (all.find(ready) || all[0]).id;
    let picked = asked && asked.lessonIds.size ? asked.lessonIds : byDefault();

    const box = document.getElementById("topic");
    const button = createEl("button", "gs-topic");
    button.type = "button";
    button.setAttribute("aria-controls", "topicPanel");
    const name = createEl("b", "gs-topic__name");
    const meta = createEl("small", "gs-topic__meta");
    const action = createEl("span", "gs-topic__edit");
    const text = createEl("span", "gs-topic__text");
    text.append(name, meta);
    button.append(text, action);

    const panel = createEl("div", "gs-picker");
    panel.id = "topicPanel";
    const select = createEl("select", "tc-select");
    select.id = "courseSelect";
    select.setAttribute("aria-label", "კლასი");
    const list = createEl("div", "t-chapters gs-picker__list");
    list.id = "chapterList";
    panel.append(select, list);
    const alert = createEl("div", "alert alert--error");
    alert.id = "setupError";
    alert.setAttribute("role", "alert");
    alert.hidden = true;
    button.addEventListener("click", () => open(panel.hidden));

    function open(on) {
      panel.hidden = !on;
      button.setAttribute("aria-expanded", String(on));
      action.textContent = on ? "მზადაა" : "შეცვლა";
      if (!on) return;
      // გრძელ სიაში არჩეული გაკვეთილი მაშინვე უნდა ჩანდეს
      const first = list.querySelector(".t-chapter__lessons[open] input:checked");
      list.scrollTop = first ? first.closest(".t-check").offsetTop - list.clientHeight / 3 : 0;
    }

    function error(message) {
      alert.hidden = !message;
      alert.textContent = message;
      if (!message) return;
      open(true);
      box.scrollIntoView({ block: "nearest" });
    }

    function course() {
      return data.getCourse(courseId);
    }

    function byDefault() {
      const chapter = !opts.wholeCourse && course().chapters.find((ch) => opts.enough(ch.lessons, course()));
      return new Set((chapter ? chapter.lessons : course().lessons).map((l) => l.id));
    }

    function lessons() {
      return course().lessons.filter((l) => picked.has(l.id));
    }

    function changed() {
      const now = lessons();
      name.textContent = topicName(course(), picked);
      meta.textContent = [course().title, now.length > 1 ? now.length + " გაკვეთილი" : "", now.length ? opts.count(now, course()) + " " + opts.unit : ""]
        .filter(Boolean).join(" · ");
      alert.hidden = true;
      if (opts.onChange) opts.onChange();
    }

    function render() {
      courseSelect(select, all, ready, courseId, (id) => {
        courseId = id;
        picked = byDefault();
        render();
      });
      picker.render(list, course(), picked, changed);
      changed();
    }

    box.append(button, alert, panel);
    open(false);
    return { render, course, lessons, error };
  }

  window.IMS_GAME_START = Object.freeze({ chips, courseSelect, items, material });
})();
