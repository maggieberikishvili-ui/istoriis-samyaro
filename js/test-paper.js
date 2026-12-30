/* ==========================================================
   Edubba - ტესტის ფურცელი (window.IMS_TEST_PAPER)
   ----------------------------------------------------------
   ტესტი = { id, title, course, lessons: [id], items: [{ l, i, q }], variants: 1 | 2, seed, at }
   კითხვა ინახება ბმულად (გაკვეთილი, ნაბიჯი, ანაბეჭდი - როგორც profile.mistakes), ტექსტი მოდის გაკვეთილიდან.
     pool(course, lessonIds)      - ყველა შესაფერისი კითხვა: [{ l, i, q, type, step }]
     pick(pool, counts)           - შემთხვევითი კითხვები, გაკვეთილებზე თანაბრად
     resolve(test)                - შენახული ტესტის კითხვები (გაქრობილი კითხვა გამოტოვდება)
     sheet(test, k, tools)        - ვარიანტი k (0, 1) → <section>; tools(item) - ღილაკები კითხვის ქვეშ (ეკრანზე)
     key(test)                    - პასუხების ფურცელი მასწავლებლისთვის
   ვარიანტებს seed ურევს: ერთი და იგივე ტესტი ყოველთვის ერთნაირად იბეჭდება.
   სტილი - css/cabinet.css (.tc-sheet, .tc-task, .tc-key).
   ========================================================== */
(function () {
  "use strict";

  const { createEl, shuffle, toRoman } = window.IMS_UTILS;
  const data = window.IMS_DATA;
  const { LETTERS, prompt } = window.IMS_LESSON_VIEW;

  // რიგი ფურცელზეც ესაა; max - რამდენი ვარიანტი/წყვილი ეტევა ასოებში
  const TYPES = [
    { id: "choice", label: "ოთხი ვარიანტით", title: "აირჩიე სწორი პასუხი და შემოხაზე ასო." },
    { id: "fill", label: "გამოტოვებული სიტყვა", title: "აირჩიე, რომელი სიტყვა აკლია წინადადებას." },
    { id: "truefalse", label: "სწორია თუ მცდარი", title: "შემოხაზე, სწორია დებულება თუ მცდარი." },
    { id: "match", label: "წყვილების დაკავშირება", title: "დააკავშირე: რიცხვის გასწვრივ ჩაწერე შესაბამისი ასო." },
    { id: "open", label: "წერითი პასუხი", title: "უპასუხე კითხვას წერილობით." },
  ];

  /** ფსევდო-შემთხვევითი რიგი seed-ით (mulberry32): shuffle, რომელიც ყოველთვის ერთსა და იმავეს აბრუნებს. */
  function seeded(seed) {
    let a = seed >>> 0;
    const next = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return (list) => {
      const arr = list.slice();
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    };
  }

  function pool(course, lessonIds) {
    const out = [];
    course.lessons.filter((l) => lessonIds.has(l.id)).forEach((l) => (l.steps || []).forEach((step, i) => {
      if (step.ref || step.image || !TYPES.some((t) => t.id === step.type)) return; // დოკუმენტზე და სურათზე მიბმული ცალკე არ იკითხება
      if (step.type === "open" && /^\d/.test(step.question)) return; // „37.2. …“ - გამოცდის დავალების ნაწილი, დოკუმენტის გარეშე აზრი არ აქვს
      if (step.type === "match" && step.pairs.length > LETTERS.length) return;
      out.push({ l: l.id, i: i, q: data.stepFingerprint(step), type: step.type, step: step });
    }));
    return out;
  }

  const sameItem = (a, b) => a.l === b.l && a.q === b.q;

  /** counts = { choice: 6, … }: ყოველი ტიპიდან რიგრიგობით თითო გაკვეთილიდან, რომ ტესტმა ყველა თემა მოიცვას. */
  function pick(items, counts) {
    const used = new Map(); // გაკვეთილი → უკვე აღებული კითხვები
    return TYPES.flatMap((type) => {
      let rest = shuffle(items.filter((x) => x.type === type.id));
      const out = [];
      while (out.length < (counts[type.id] || 0) && rest.length) {
        rest = rest.slice().sort((a, b) => (used.get(a.l) || 0) - (used.get(b.l) || 0));
        const item = rest.shift();
        used.set(item.l, (used.get(item.l) || 0) + 1);
        out.push(item);
      }
      return out;
    });
  }

  function resolve(test) {
    return test.items.map((x) => {
      const lesson = data.getLesson(test.course, x.l);
      const steps = lesson ? lesson.steps : [];
      const step = [steps[x.i]].concat(steps).find((s) => s && data.stepFingerprint(s) === x.q);
      return step ? { l: x.l, i: x.i, q: x.q, type: step.type, step: step } : null;
    }).filter(Boolean);
  }

  const points = (step) => (step.type === "match" ? step.pairs.length : step.type === "open" ? Math.max(1, (step.criteria || []).length) : 1);
  const total = (items) => items.reduce((sum, x) => sum + points(x.step), 0);

  /**
   * ერთი ვარიანტის რიგი: [{ type, tasks: [{ item, number, options, right }] }].
   * right - სწორი ასო ("ბ") ან წყვილები ("1-გ, 2-ა"); წერითზე - "".
   */
  function layout(test, k) {
    const mix = seeded(test.seed + k * 7919);
    let number = 0;
    const items = resolve(test);
    return TYPES.map((type) => {
      const own = items.filter((x) => x.type === type.id);
      const tasks = (k === 0 ? own : mix(own)).map((item) => {
        const step = item.step;
        number += 1;
        const task = { item: item, number: number, options: [], right: "" };
        if (step.type === "choice" || step.type === "fill") {
          const order = mix(step.options.map((_, i) => i));
          task.options = order.map((i) => step.options[i]);
          task.right = LETTERS[order.indexOf(step.answer)];
        } else if (step.type === "truefalse") {
          task.options = ["სწორია", "მცდარია"];
          task.right = step.answer ? LETTERS[0] : LETTERS[1];
        } else if (step.type === "match") {
          const order = mix(step.pairs.map((_, i) => i));
          task.options = order.map((i) => step.pairs[i][1]);
          task.right = step.pairs.map((_, i) => (i + 1) + "-" + LETTERS[order.indexOf(i)]).join(", ");
        }
        return task;
      });
      return { type: type, tasks: tasks };
    }).filter((group) => group.tasks.length);
  }

  /* ---------- ფურცელი ---------- */

  const WRITING_LINES = 6;

  const pointsText = (n) => n + " ქულა";

  function taskEl(task, tools) {
    const step = task.item.step;
    const li = createEl("li", "tc-task");
    const head = createEl("p", "tc-task__head");
    const text = step.type === "match" && !(step.question || step.prompt) ? "" : prompt(step);
    head.append(createEl("span", "tc-task__num", task.number + "."), createEl("span", "", text),
      createEl("span", "tc-task__points", pointsText(points(step))));
    li.append(head);

    if (step.type === "match") {
      const grid = createEl("div", "tc-task__pairs");
      step.pairs.forEach(([left], i) => grid.append(
        createEl("p", "", (i + 1) + ". " + left), createEl("p", "", LETTERS[i] + ") " + task.options[i])));
      const cells = createEl("div", "tc-task__cells");
      step.pairs.forEach((_, i) => cells.append(createEl("span", "tc-task__cell", (i + 1) + " -")));
      li.append(grid, cells);
    } else if (step.type === "open") {
      const lines = createEl("div", "tc-task__lines");
      lines.append(...Array.from({ length: WRITING_LINES }, () => createEl("i")));
      li.append(lines);
    } else {
      const long = task.options.some((o) => o.length > 38);
      const list = createEl("ul", "tc-task__options" + (long ? " tc-task__options--long" : ""));
      task.options.forEach((o, i) => list.append(createEl("li", "", LETTERS[i] + ") " + o)));
      li.append(list);
    }
    if (tools) li.append(tools(task.item));
    return li;
  }

  function blank(label) {
    return createEl("span", "tc-sheet__blank", label);
  }

  function sheet(test, k, tools) {
    const groups = layout(test, k);
    const box = createEl("section", "tc-sheet");
    const top = createEl("div", "tc-sheet__top");
    top.append(createEl("span", "", "ისტორია"), createEl("b", "", test.variants > 1 ? toRoman(k + 1) + " ვარიანტი" : ""));
    const line = createEl("div", "tc-sheet__line");
    line.append(blank("სახელი, გვარი"), blank("კლასი"), blank("თარიღი"));
    box.append(top, createEl("h2", "tc-sheet__title", test.title),
      createEl("p", "tc-sheet__sub", "მაქსიმუმ " + pointsText(total(resolve(test))) + " · მიღებული ქულა: ______"), line);
    groups.forEach((group, i) => {
      box.append(createEl("h3", "tc-sheet__group", toRoman(i + 1) + ". " + group.type.title));
      const list = createEl("ol", "tc-sheet__list");
      list.append(...group.tasks.map((t) => taskEl(t, tools)));
      box.append(list);
    });
    return box;
  }

  function key(test) {
    const variants = Array.from({ length: test.variants }, (_, k) => layout(test, k).flatMap((g) => g.tasks));
    const box = createEl("section", "tc-sheet");
    const top = createEl("div", "tc-sheet__top");
    top.append(createEl("span", "", "მასწავლებლისთვის"), createEl("b", "", "პასუხები"));
    box.append(top, createEl("h2", "tc-sheet__title", test.title),
      createEl("p", "tc-sheet__sub", "მაქსიმუმ " + pointsText(total(resolve(test)))));

    const table = createEl("table", "tc-key");
    const head = createEl("tr");
    ["№"].concat(variants.map((_, k) => (test.variants > 1 ? toRoman(k + 1) + " ვარიანტი" : "პასუხი")), "ქულა")
      .forEach((text) => head.append(createEl("th", "", text)));
    const thead = createEl("thead");
    thead.append(head);
    const body = createEl("tbody");
    variants[0].forEach((task, i) => {
      const row = createEl("tr");
      row.append(createEl("td", "", String(task.number)),
        ...variants.map((tasks) => createEl("td", "", tasks[i].right || "წერითი - იხ. ქვემოთ")),
        createEl("td", "", String(points(task.item.step))));
      body.append(row);
    });
    table.append(thead, body);
    box.append(table);

    const open = variants[0].filter((t) => t.item.type === "open");
    if (open.length) box.append(createEl("h3", "tc-sheet__group", "წერითი კითხვების შეფასება"));
    open.forEach((t) => {
      const step = t.item.step;
      box.append(createEl("p", "tc-task__head", prompt(step)));
      if (step.model) box.append(createEl("p", "tc-sheet__note", "ნიმუში: " + step.model));
      if ((step.criteria || []).length) {
        box.append(createEl("p", "tc-sheet__note", step.criteria.map((c, i) => (i + 1) + ") " + c + " - 1 ქულა").join("\n")));
      }
    });
    return box;
  }

  window.IMS_TEST_PAPER = Object.freeze({ TYPES, pool, pick, resolve, sameItem, sheet, key, layout });
})();
