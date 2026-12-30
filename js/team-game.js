/* ==========================================================
   Edubba - გუნდური საკლასო თამაშების საერთო ნაწილი (window.IMS_TEAM_GAME)
   ----------------------------------------------------------
   გუნდები, ქულების დაფა და ადგილები: ვიქტორინა (quiz.js), „დროსთან რბოლა“ (team-race.js),
   „მეხსიერების ბარათები“ (team-memory.js). ახალი გუნდური თამაში - იმავე ფუნქციებით.
     chips(box, items, value, onPick)        - ღილაკების ჯგუფი, სადაც ერთი არჩეულია
     teams(countBox, namesBox, onChange)     - გუნდების რაოდენობა და სახელები: { render, names }
     material(opts)                          - კლასი და გაკვეთილები: { render, course, lessons }
     scoreboard(list, rows, activeIndex)     - ქულები თამაშის ქვემოთ; rows: [{ index, name, score }]
     rank(rows)                              - ადგილები; თანაბარ ქულას ერთი ადგილი აქვს
     podium(list, ranked, meta)              - შედეგები; meta(row) - პატარა წარწერა სახელის ქვეშ
   სტილი - css/teacher.css (.t-*), გუნდის ფერი - .team-0 … .team-3.
   ========================================================== */
(function () {
  "use strict";

  const { createEl } = window.IMS_UTILS;
  const TEAM_COUNTS = [2, 3, 4];
  const MEDALS = ["🥇", "🥈", "🥉"];

  function chips(box, items, value, onPick) {
    box.replaceChildren();
    items.forEach((item) => {
      const chip = createEl("button", "t-chip", item.label);
      chip.type = "button";
      chip.setAttribute("role", "radio");
      chip.setAttribute("aria-checked", String(item.value === value));
      chip.disabled = Boolean(item.disabled);
      chip.addEventListener("click", () => onPick(item.value));
      box.append(chip);
    });
  }

  function teams(countBox, namesBox, onChange) {
    const defaults = [1, 2, 3, 4].map((n) => "გუნდი " + n);
    const typed = defaults.slice();
    let count = 2;

    function render() {
      chips(countBox, TEAM_COUNTS.map((n) => ({ value: n, label: n + " გუნდი" })), count, (n) => {
        count = n;
        render();
        if (onChange) onChange();
      });
      namesBox.replaceChildren();
      for (let i = 0; i < count; i++) {
        const field = createEl("label", "t-team-field team-" + i);
        const input = createEl("input", "input");
        input.type = "text";
        input.maxLength = 20;
        input.value = typed[i];
        input.setAttribute("aria-label", "გუნდი " + (i + 1) + " - სახელი");
        input.addEventListener("input", () => { typed[i] = input.value; });
        field.append(createEl("span", "t-team-field__dot"), input);
        namesBox.append(field);
      }
    }

    return {
      render: render,
      names: () => typed.slice(0, count).map((name, i) => name.trim() || defaults[i]),
    };
  }

  /**
   * მასალის არჩევა. opts: { courseBox, chapterBox, info, min, unit, count(lessons), onChange }
   * min - რამდენი ერთეულია საჭირო თამაშისთვის; კურსი, სადაც ამდენი არ არის, სიაში არ ჩანს.
   * კაბინეტიდან მოსული ბმული (?course=…&chapterOf=…) თავიდანვე არჩეულია.
   */
  function material(opts) {
    const data = window.IMS_DATA;
    const picker = window.IMS_LESSON_PICKER;
    const courses = data.courses.filter((c) => opts.count(c.lessons) >= opts.min);
    const asked = picker.fromUrl(courses);
    let courseId = asked ? asked.courseId : (courses[0] || {}).id;
    let picked = asked && asked.lessonIds.size ? asked.lessonIds : firstChapter();

    function course() {
      return data.getCourse(courseId);
    }

    /** ნაგულისხმევად - პირველი თავი, რომელშიც მასალა საკმარისია. */
    function firstChapter() {
      const chapter = course().chapters.find((ch) => opts.count(ch.lessons) >= opts.min);
      return new Set((chapter ? chapter.lessons : course().lessons).map((l) => l.id));
    }

    function lessons() {
      return course().lessons.filter((l) => picked.has(l.id));
    }

    function changed() {
      const list = lessons();
      opts.info.textContent = list.length
        ? "არჩეულია " + list.length + " გაკვეთილი · " + opts.count(list) + " " + opts.unit
        : "აირჩიე ერთი გაკვეთილი მაინც.";
      if (opts.onChange) opts.onChange();
    }

    function render() {
      chips(opts.courseBox, courses.map((c) => ({ value: c.id, label: c.title })), courseId, (id) => {
        if (id === courseId) return;
        courseId = id;
        picked = firstChapter();
        render();
      });
      picker.render(opts.chapterBox, course(), picked, changed);
      changed();
    }

    return { render: render, course: course, lessons: lessons };
  }

  function scoreboard(list, rows, activeIndex) {
    list.replaceChildren(...rows.map((row) => {
      const active = row.index === activeIndex;
      const li = createEl("li", "t-score__team team-" + row.index + (active ? " is-active" : ""));
      if (active) li.setAttribute("aria-current", "true");
      li.append(createEl("span", "t-score__dot"), createEl("span", "t-score__name", row.name), createEl("strong", "t-score__value", String(row.score)));
      return li;
    }));
  }

  function rank(rows) {
    const sorted = rows.slice().sort((a, b) => b.score - a.score || a.index - b.index);
    return sorted.map((row) => Object.assign({}, row, { place: sorted.findIndex((r) => r.score === row.score) + 1 }));
  }

  function podium(list, ranked, meta) {
    list.replaceChildren(...ranked.map((row) => {
      const li = createEl("li", "t-podium__row team-" + row.index + " place-" + row.place);
      const text = createEl("span", "t-podium__text");
      text.append(createEl("strong", "t-podium__name", row.name), createEl("span", "t-podium__meta", meta(row)));
      li.append(createEl("span", "t-podium__medal", MEDALS[row.place - 1] || row.place + "."), text, createEl("strong", "t-podium__score", String(row.score)));
      return li;
    }));
  }

  window.IMS_TEAM_GAME = Object.freeze({ chips, teams, material, scoreboard, rank, podium });
})();
