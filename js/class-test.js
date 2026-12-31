/* ==========================================================
   Edubba - ტესტი და გამეორება კლასისთვის (class-test.html?task=<დავალების id>)
   ----------------------------------------------------------
   ტესტი (kind: "quiz"): კითხვები და ვარიანტები თითო მოსწავლეს თავისი რიგით; პასუხები თავისით ინახება, სწორ პასუხს
   ტესტი არ აჩვენებს. ბარდება ერთხელ → შედეგი; პასუხები იხსნება ვადის გასვლის შემდეგ.
   გამეორება (kind: "repeat"): პასუხი მაშინვე მოწმდება, მცდარი კითხვა ბოლოს ბრუნდება, სანამ სწორი პასუხი არ ექნება.
   სიცოცხლე და XP აქ არ არის. მონაცემები - js/classroom.js; სტილი - css/lesson.css, css/class-test.css.
   ========================================================== */
(function () {
  "use strict";

  const { createEl, dayLabel, seededShuffle, confirmAction } = window.IMS_UTILS;
  const store = window.IMS_STORE;
  const data = window.IMS_DATA;
  const room = window.IMS_CLASSROOM;
  const review = window.IMS_TEST_REVIEW;
  const $ = (id) => document.getElementById(id);
  const HOME = "my-class.html";
  const LABELS = {
    choice: "აირჩიე სწორი პასუხი", fill: "შეავსე გამოტოვებული ადგილი",
    truefalse: "სწორია თუ მცდარი?", match: "დააკავშირე წყვილები",
  };

  if (!store.requireAuth()) return;
  if (!store.checkDaily()) return;
  const email = store.loadProfile().email || "";
  const wanted = new URLSearchParams(window.location.search).get("task");
  const found = email && room.allTasksFor(email).find((x) => x.task.id === wanted && room.isTest(x.task));
  if (!found) {
    store.redirect(HOME);
    return;
  }

  const { cls, task } = found;
  const repeat = task.kind === "repeat";
  // თითო მოსწავლეს თავისი რიგი, მაგრამ გვერდის ხელახლა გახსნისას - იგივე
  const seed = Array.from(found.me + task.id).reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, task.quiz.seed);
  document.title = room.taskTitle(cls, task) + " - Edubba";

  let steps = [];     // resolveItems-ის ჩანაწერები მოსწავლის რიგით
  let picks = {};     // { "<n>": პასუხი }
  let index = 0;
  let queue = [];     // გამეორება: steps-ის ინდექსები, რომლებსაც სწორი პასუხი ჯერ არ აქვს
  let checked = false;

  /* ---------- კითხვა ---------- */

  function isAnswered(x) {
    const pick = picks[x.n];
    if (x.type === "match") return Array.isArray(pick) && x.step.pairs.every((_, i) => Number.isInteger(pick[i]));
    return pick !== undefined;
  }

  const isRight = (x) => data.stepScore(x.step, picks[x.n]) === data.stepPoints(x.step);

  function setPick(x, pick) {
    picks[x.n] = pick;
    if (!repeat) room.saveProgress(cls.code, task.id, email, picks);
    update();
  }

  /** ვარიანტები მოსწავლის რიგით: [{ value, text }]; value - პასუხის მნიშვნელობა. */
  function optionsOf(x) {
    if (x.type === "truefalse") return review.TRUE_FALSE.map((text, i) => ({ value: i === 0, text: text }));
    return seededShuffle(seed + x.n + 1)(x.step.options.map((text, i) => ({ value: i, text: text })));
  }

  function optionList(x) {
    const box = createEl("div", "options" + (x.type === "truefalse" ? " options--row" : ""));
    optionsOf(x).forEach((o, i) => {
      const b = createEl("button", "option");
      b.type = "button";
      b.dataset.right = String(o.value === x.step.answer);
      if (x.type !== "truefalse") b.append(createEl("span", "option__key", String(i + 1)));
      b.append(createEl("span", "option__text", o.text));
      const mark = (on) => {
        b.classList.toggle("is-selected", on);
        b.setAttribute("aria-pressed", String(on));
      };
      mark(picks[x.n] === o.value);
      b.addEventListener("click", () => {
        Array.from(box.children).forEach((node) => { node.classList.remove("is-selected"); node.setAttribute("aria-pressed", "false"); });
        mark(true);
        setPick(x, o.value);
      });
      box.append(b);
    });
    return box;
  }

  function pairList(x) {
    const right = seededShuffle(seed + x.n + 1)(x.step.pairs.map((p, i) => ({ value: i, text: p[1] })));
    const box = createEl("div", "ct-pairs");
    x.step.pairs.forEach(([left], i) => {
      const row = createEl("label", "ct-pair");
      const select = createEl("select", "ct-select");
      select.append(...[{ value: "", text: "აირჩიე" }].concat(right).map((o) => {
        const option = createEl("option", "", o.text);
        option.value = String(o.value);
        return option;
      }));
      const mine = Array.isArray(picks[x.n]) ? picks[x.n][i] : undefined;
      select.value = Number.isInteger(mine) ? String(mine) : "";
      select.addEventListener("change", () => {
        const next = x.step.pairs.map((_, k) => (Array.isArray(picks[x.n]) && Number.isInteger(picks[x.n][k]) ? picks[x.n][k] : null));
        next[i] = select.value === "" ? null : Number(select.value);
        setPick(x, next);
      });
      row.append(createEl("b", "", left), select);
      box.append(row);
    });
    return box;
  }

  function draw() {
    const x = steps[index];
    const title = createEl("h1", "exercise__question", review.prompt(x.step));
    title.tabIndex = -1;
    $("stage").replaceChildren(createEl("p", "exercise__label", (repeat ? "გამეორება · " : "ტესტი · ") + LABELS[x.type]), title,
      x.type === "match" ? pairList(x) : optionList(x));
    update();
  }

  /** შემდეგ კითხვაზე გადასვლა: კითხვა ზემოდან იწყება და ეკრანის წამკითხველიც იქ გადადის. */
  function go(to) {
    index = to;
    draw();
    window.scrollTo(0, 0);
    $("stage").querySelector("h1").focus({ preventScroll: true });
  }

  function update() {
    const x = steps[index];
    const total = steps.length;
    const done = repeat ? total - queue.length : steps.filter(isAnswered).length;
    const percent = Math.round((done / total) * 100);
    $("progressFill").style.width = percent + "%";
    $("progressBar").setAttribute("aria-valuenow", String(percent));
    $("testCount").textContent = repeat ? "დარჩა " + queue.length : (index + 1) + " / " + total;
    const main = $("primaryBtn");
    if (repeat) {
      main.disabled = !isAnswered(x);
      main.textContent = checked ? "გაგრძელება" : "შემოწმება";
      return;
    }
    main.disabled = false;
    main.textContent = index === total - 1 ? "გაგზავნა" : isAnswered(x) ? "შემდეგი" : "გამოტოვება";
    $("backBtn").hidden = index === 0;
  }

  /* ---------- გამეორება ---------- */

  function check() {
    const x = steps[index];
    const good = isRight(x);
    checked = true;
    $("stage").querySelectorAll(".option").forEach((b) => {
      const mine = b.classList.contains("is-selected");
      b.classList.remove("is-selected");
      b.disabled = true;
      if (b.dataset.right === "true") b.classList.add("is-correct");
      else if (mine) b.classList.add("is-wrong");
    });
    $("stage").querySelectorAll(".ct-pair").forEach((row, i) => {
      const pair = x.step.pairs[i][1];
      const ok = x.step.pairs[picks[x.n][i]][1] === pair;
      row.querySelector("select").disabled = true;
      row.classList.add(ok ? "is-correct" : "is-wrong");
      if (!ok) row.append(createEl("span", "ct-pair__right", "სწორია: " + pair));
    });
    // გაკვეთილის კითხვა „ჩემს შეცდომებშიც“ აისახება: სწორი პასუხი სიიდან შლის
    if (!x.own) store.recordAnswer({ c: task.quiz.course, l: x.l, i: x.i, q: x.q }, good);
    queue.shift();
    if (good) room.saveProgress(cls.code, task.id, email, steps.filter((_, i) => !queue.includes(i)).map((s) => s.n));
    else queue.push(index);
    $("footer").dataset.state = good ? "correct" : "wrong";
    $("feedbackIcon").replaceChildren(window.IMS_ICONS.el(good ? "tick" : "close"));
    $("feedbackTitle").textContent = good ? "სწორია" : "მცდარია";
    $("feedbackText").textContent = review.explain(x.step);
    $("feedback").hidden = false;
    update();
  }

  function next() {
    checked = false;
    $("footer").dataset.state = "idle";
    $("feedback").hidden = true;
    if (!queue.length) {
      room.finishRepeat(cls.code, task.id, email);
      showRepeated();
      return;
    }
    delete picks[steps[queue[0]].n];
    go(queue[0]);
  }

  /* ---------- ტესტის გაგზავნა ---------- */

  function send() {
    const left = steps.filter((x) => !isAnswered(x)).length;
    confirmAction({
      title: "გავგზავნოთ ტესტი?",
      text: left ? "უპასუხოდ დარჩა " + left + " კითხვა." : "შემდეგ ვეღარ შეცვლი.",
      ok: "გაგზავნა",
      cancel: "არა",
      danger: false,
    }).then((ok) => {
      if (!ok) return;
      const result = room.submitQuiz(cls.code, task.id, email, picks);
      if (result) showResult(result);
      else store.redirect(HOME); // მასწავლებელმა დავალება ამასობაში წაშალა
    });
  }

  /* ---------- შედეგი და პასუხები ---------- */

  function homeButton() {
    const a = createEl("a", "btn", "ჩემი კლასი");
    a.href = HOME;
    return a;
  }

  function showEnd(...nodes) {
    $("stage").hidden = true;
    $("footer").hidden = true;
    $("progressBar").hidden = true;
    $("testCount").hidden = true;
    const box = createEl("main", "ct-end");
    box.append(...nodes);
    document.querySelector(".lesson-app").append(box);
    window.scrollTo(0, 0);
    const title = box.querySelector("h1");
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }

  function endHead(title, ...nodes) {
    const head = createEl("div", "ct-end__head");
    head.append(createEl("h1", "ct-end__title", title), ...nodes);
    return head;
  }

  function showResult(result) {
    const score = createEl("p", "ct-end__score", result.points + " / " + result.total);
    const percent = createEl("p", "ct-end__note", room.percentOf(result) + "%");
    if (!room.answersOpen(task)) {
      showEnd(endHead("შედეგი", score, percent, createEl("p", "ct-end__open", "პასუხები გაიხსნება: " + dayLabel(room.opensOn(task))), homeButton()));
      return;
    }
    const foot = createEl("div", "ct-end__foot");
    foot.append(homeButton());
    const items = data.resolveItems(task.quiz.course, task.quiz.items);
    showEnd(endHead(room.taskTitle(cls, task), score, percent), createEl("h2", "ct-end__sub", "პასუხები"),
      review.list(items, result.picks || {}, "შენი პასუხი"), foot);
  }

  function showRepeated() {
    showEnd(endHead("გამეორება დასრულდა", homeButton()));
  }

  /* ---------- გვერდი ---------- */

  $("backBtn").addEventListener("click", () => go(index - 1));
  $("primaryBtn").addEventListener("click", () => {
    if (repeat) (checked ? next : check)();
    else if (index === steps.length - 1) send();
    else go(index + 1);
  });

  // კლავიატურა, როგორც გაკვეთილში: 1-9 - ვარიანტი, Enter - მთავარი ღილაკი
  document.addEventListener("keydown", (e) => {
    if ($("footer").hidden || e.altKey || e.ctrlKey || e.metaKey || document.querySelector("dialog[open], [role='dialog'], [role='alertdialog']")) return;
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === "SELECT") return;
    if (e.key === "Enter" && tag !== "BUTTON" && tag !== "A") {
      e.preventDefault();
      $("primaryBtn").click();
      return;
    }
    const option = /^[1-9]$/.test(e.key) && $("stage").querySelectorAll(".option:not(:disabled)")[Number(e.key) - 1];
    if (option) option.click();
  });

  data.load([task.quiz.course]).then(() => {
    if (found.result) { showResult(found.result); return; }
    if (repeat && task.done[found.me]) { showRepeated(); return; }
    steps = seededShuffle(seed)(data.resolveItems(task.quiz.course, task.quiz.items));
    if (repeat) {
      const learned = Array.isArray(found.progress) ? found.progress : [];
      queue = steps.map((_, i) => i).filter((i) => !learned.includes(steps[i].n));
      if (!queue.length) { room.finishRepeat(cls.code, task.id, email); showRepeated(); return; }
      index = queue[0];
    } else {
      picks = Object.assign({}, found.progress);
      index = Math.max(0, steps.findIndex((x) => !isAnswered(x)));
    }
    draw();
  }, data.showLoadError);
})();
