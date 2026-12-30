/* ==========================================================
   ისტორიის სამყარო - „მოსამზადებელი კაბინეტი“ (exam.html)
   ----------------------------------------------------------
   გამოცდის რეჟიმის კურსის (COURSES-ში mode: "exam" - აბიტურიენტები)
   დაფა: ბილიკის, სიცოცხლისა და ქვების გარეშე. ყველა თავი და გაკვეთილი
   ღიაა; ჩანს პროგრესი, თავის ტესტები, წერითი პასუხები და შეცდომები.
   სხვა კურსის არჩევისას - dashboard.html. ტექსტი - მხოლოდ textContent-ით.
   ========================================================== */

window.IMS_DATA.load([window.IMS_DATA.myCourseId()]).then(function () {
  "use strict";

  const { createEl, toRoman, confirmAction } = window.IMS_UTILS; // js/utils.js
  const store = window.IMS_STORE;
  const data = window.IMS_DATA;
  const tests = window.IMS_CHAPTER_TEST; // js/chapter-test.js

  // გამოცდის სავარაუდო თვე (ზუსტ თარიღს შეფასებისა და გამოცდების ეროვნული ცენტრი აცხადებს)
  const EXAM_MONTH = new Date(2027, 6, 1);
  const WEAK_COUNT = 3;

  if (!store.requireAuth() || store.sendTeacherHome()) return;
  const daily = store.checkDaily(); // ახალი დღე → სერიის განახლება
  if (!daily) return;
  let profile = daily.profile;

  data.rememberGrade();
  const courseId = data.myCourseId();
  if (data.homeUrl(courseId) !== "exam.html") {
    store.redirect(data.homeUrl(courseId)); // ჩვეულებრივი კურსი - ბილიკიანი დაფა
    return;
  }
  const course = data.getCourse(courseId);
  data.selectCourse(courseId);

  const $ = (id) => document.getElementById(id);

  function lessonUrl(lesson) {
    return store.URLS.lesson + "?" + new URLSearchParams({ course: course.id, lesson: lesson.id }).toString();
  }

  function mistakesUrl() {
    return store.URLS.lesson + "?" + new URLSearchParams({ mode: "mistakes", course: course.id }).toString();
  }

  function setBar(node, ratio) {
    node.style.setProperty("--p", Math.round(Math.min(1, Math.max(0, ratio)) * 100) + "%");
  }

  /* ---------- კურსის არჩევა ---------- */

  function renderCourseSelect() {
    const select = $("exCourse");
    const courses = data.myCourses();
    $("exCourseBox").hidden = courses.length < 2; // აბიტურიენტი მხოლოდ თავის კურსს ხედავს
    select.replaceChildren();
    courses.forEach((c) => {
      const option = createEl("option", "", c.title);
      option.value = c.id;
      option.selected = c.id === course.id;
      select.append(option);
    });
    select.addEventListener("change", () => {
      data.selectCourse(select.value);
      window.location.href = data.homeUrl(select.value);
    });
  }

  /* ---------- ბანერი და ციფრები ---------- */

  function renderHead() {
    const done = new Set(profile.completedLessons);
    const total = course.lessons.length;
    const completed = course.lessons.filter((l) => done.has(l.id)).length;
    const name = Array.from((profile.name || "").trim())[0] || "?";
    $("exAvatar").textContent = name;
    $("exMenuAvatar").textContent = name;
    $("exMenuName").textContent = profile.name || "სტუმარი";
    $("exMenuMeta").textContent = profile.isGuest ? "სტუმარი · აბიტურიენტი" : (profile.email || "აბიტურიენტი");

    $("exSub").textContent = "ისტორია · " + course.chapters.length + " თავი · " + total + " თემა";
    const now = new Date();
    const months = (EXAM_MONTH.getFullYear() - now.getFullYear()) * 12 + EXAM_MONTH.getMonth() - now.getMonth();
    $("exCountdown").textContent = months > 1 ? "≈ " + months + " თვე" : months === 1 ? "≈ 1 თვე" : "ცოტა დარჩა";

    $("kpiDone").textContent = completed + " / " + total;
    setBar($("kpiDoneBar"), total ? completed / total : 0);

    // თავის ტესტები: საუკეთესო შედეგების საშუალო
    const withTest = course.chapters.filter((ch) => tests.hasTest(ch));
    const results = withTest.map((ch) => tests.best(profile, ch.id)).filter((v) => v !== null);
    const passed = results.filter((v) => v >= tests.PASS).length;
    $("kpiTests").textContent = results.length ? Math.round(results.reduce((a, b) => a + b, 0) / results.length) + "%" : "-";
    $("kpiTestsSub").textContent = withTest.length
      ? passed + " / " + withTest.length + " თავი ჩაბარებული"
      : "ჯერ არცერთ თავს არ აქვს";

    // წერითი პასუხები (თვითშეფასება): ქულების ჯამი / მაქსიმუმი
    let score = 0;
    let max = 0;
    let count = 0;
    Object.keys(profile.answers || {}).forEach((id) => {
      const entry = profile.answers[id];
      if (entry.course !== course.id) return;
      Object.keys(entry.items).forEach((k) => {
        const it = entry.items[k];
        if (!it.total) return;
        score += it.score;
        max += it.total;
        count += 1;
      });
    });
    $("kpiOpen").textContent = max ? Math.round((score / max) * 100) + "%" : "-";
    $("kpiOpenSub").textContent = count ? "თვითშეფასება · " + count + " პასუხი" : "ჯერ არ დაგიწერია";

    // ბოლო 7 დღე (მთელი ანგარიში)
    let days = 0;
    let right = 0;
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const a = profile.activity[store.toDateKey(d)];
      if (!a) continue;
      if (a.xp || a.lessons || a.correct || a.wrong) days += 1;
      right += a.correct || 0;
    }
    $("kpiWeek").textContent = days + " დღე";
    $("kpiWeekSub").textContent = right + " სწორი პასუხი";
  }

  /* ---------- პროგრამის თემები ---------- */

  function lessonTags(lesson) {
    const tags = [];
    const steps = lesson.steps || [];
    if (steps.some((s) => s.type === "source" && !s.image)) tags.push("დოკ.");
    if (steps.some((s) => s.type === "source" && s.image)) tags.push("რუკა");
    if (steps.some((s) => s.type === "open")) tags.push("წერითი");
    return tags;
  }

  function buildLessonRow(lesson, k, done) {
    const li = createEl("li", "ex-lesson" + (done.has(lesson.id) ? " is-done" : ""));
    const dot = createEl("span", "ex-dot");
    dot.setAttribute("aria-hidden", "true");
    const title = createEl("span", "ex-lesson__title", (k + 1) + ". " + lesson.title);
    lessonTags(lesson).forEach((t) => title.append(" ", createEl("span", "ex-tag", t)));
    const link = createEl("a", "ex-lesson__go", done.has(lesson.id) ? "გამეორება" : "გახსნა");
    link.href = lessonUrl(lesson);
    link.setAttribute("aria-label", link.textContent + ": " + lesson.title + (done.has(lesson.id) ? " (გავლილია)" : ""));
    li.append(dot, title, link);
    return li;
  }

  /** თავის ბოლოს, ცალკე ბლოკად - გამოცდის ტიპის ტესტები (გაკვეთილები practice: true). */
  function buildPractice(lessons, done) {
    const box = createEl("div", "ex-exam");
    box.append(
      createEl("h3", "ex-exam__title", "ეროვნული გამოცდის ტიპის ტესტები"),
      createEl("p", "ex-exam__note", "35 ტესტი, რუკა, 37-ე და 38-ე დავალებები")
    );
    const list = createEl("ul", "ex-exam__list");
    lessons.forEach((lesson) => {
      const passed = done.has(lesson.id);
      const li = createEl("li", "ex-lesson" + (passed ? " is-done" : ""));
      const dot = createEl("span", "ex-dot");
      dot.setAttribute("aria-hidden", "true");
      const go = createEl("a", "ex-btn", passed ? "თავიდან" : "დაწყება");
      go.href = lessonUrl(lesson);
      go.setAttribute("aria-label", go.textContent + ": " + lesson.title + (passed ? " (გავლილია)" : ""));
      li.append(dot, createEl("span", "ex-lesson__title", lesson.title), go);
      list.append(li);
    });
    box.append(list);
    return box;
  }

  function buildChapter(chapter, done, openId) {
    const total = chapter.lessons.length;
    const completed = chapter.lessons.filter((l) => done.has(l.id)).length;
    const box = createEl("div", "ex-ch");
    const listId = "ex-ch-" + chapter.id;

    const head = createEl("button", "ex-ch__head");
    head.type = "button";
    head.setAttribute("aria-controls", listId);
    const num = createEl("span", "ex-ch__num", toRoman(chapter.number));
    const info = createEl("span", "ex-ch__info");
    info.append(createEl("span", "ex-ch__title", chapter.title));
    if (chapter.description) info.append(createEl("span", "ex-ch__desc", chapter.description));

    const prog = createEl("span", "ex-ch__prog");
    const bar = createEl("span", "ex-bar");
    const fill = createEl("i", "ex-bar__fill");
    setBar(fill, total ? completed / total : 0);
    bar.append(fill);
    prog.append(bar, createEl("small", "", total ? completed + " / " + total : "მალე"));

    const best = tests.best(profile, chapter.id);
    const pill = createEl("span", "ex-pill" + (best === null ? "" : best >= tests.PASS ? " ex-pill--ok" : " ex-pill--mid"),
      best === null ? "-" : best + "%");
    pill.title = "თავის ტესტის საუკეთესო შედეგი";
    const score = createEl("span", "ex-ch__score");
    score.append(pill);

    const chevron = createEl("span", "ex-ch__chev");
    chevron.setAttribute("aria-hidden", "true");
    head.append(num, info, prog, score, chevron);

    const body = createEl("div", "ex-ch__body");
    body.id = listId;
    const list = createEl("ol", "ex-lessons");
    const sections = chapter.sections || [];
    chapter.lessons.filter((l) => !l.practice).forEach((lesson, k) => {
      const section = sections.find((s) => s.start === lesson.id);
      if (section) list.append(createEl("li", "ex-section", section.number + ". " + section.title));
      list.append(buildLessonRow(lesson, k, done));
    });
    body.append(list);
    const practice = chapter.lessons.filter((l) => l.practice);
    if (practice.length) body.append(buildPractice(practice, done));
    if (tests.hasTest(chapter)) {
      const foot = createEl("div", "ex-ch__test");
      foot.append(createEl("span", "", "თავის ტესტი - " + tests.SIZE + " კითხვა მთელი თავიდან"));
      const go = createEl("a", "ex-btn ex-btn--ghost", best === null ? "დაწყება" : "თავიდან");
      go.href = tests.url(course.id, chapter.id);
      foot.append(go);
      body.append(foot);
    }

    function setOpen(open) {
      head.setAttribute("aria-expanded", String(open));
      box.classList.toggle("is-open", open);
      body.hidden = !open;
    }
    setOpen(chapter.id === openId);
    head.addEventListener("click", () => setOpen(head.getAttribute("aria-expanded") !== "true"));
    if (!total) head.disabled = true;

    box.append(head, body);
    return box;
  }

  function renderChapters() {
    const done = new Set(profile.completedLessons);
    const next = course.lessons.find((l) => !done.has(l.id));
    const openChapter = next ? course.chapters.find((ch) => ch.lessons.includes(next)) : null;
    const box = $("exChapters");
    box.replaceChildren(...course.chapters.map((ch) => buildChapter(ch, done, openChapter ? openChapter.id : null)));
    box.removeAttribute("aria-busy");
  }

  /* ---------- გააგრძელე ---------- */

  function renderContinue() {
    const done = new Set(profile.completedLessons);
    const next = course.lessons.find((l) => !done.has(l.id));
    $("exContinue").hidden = !next;
    if (!next) return;
    const chapter = course.chapters.find((ch) => ch.lessons.includes(next));
    $("exContinueTitle").textContent = next.title;
    $("exContinueMeta").textContent = "თავი " + toRoman(chapter.number) + " · " + chapter.title;
    $("exContinue").href = lessonUrl(next);
  }

  /* ---------- სუსტი თემები: სადაც ყველაზე მეტი შეცდომაა ---------- */

  function renderWeak() {
    const mine = profile.mistakes.filter((m) => m.c === course.id);
    const byLesson = new Map();
    mine.forEach((m) => byLesson.set(m.l, (byLesson.get(m.l) || 0) + 1));
    const top = Array.from(byLesson.entries())
      .map(([id, n]) => ({ lesson: data.getLesson(course.id, id), n: n }))
      .filter((x) => x.lesson)
      .sort((a, b) => b.n - a.n)
      .slice(0, WEAK_COUNT);

    const list = $("exWeak");
    list.replaceChildren(...top.map((x) => {
      const li = createEl("li", "ex-weak__item");
      const a = createEl("a", "", x.lesson.title);
      a.href = lessonUrl(x.lesson);
      li.append(a, createEl("b", "", x.n + " შეცდ."));
      return li;
    }));
    list.hidden = !top.length;
    $("exWeakEmpty").hidden = Boolean(top.length);

    $("exMistakesFoot").hidden = !mine.length;
    $("exMistakes").textContent = "შეცდომების გამეორება (" + mine.length + ")";
    $("exMistakes").href = mistakesUrl();
    $("exMistakesNav").href = mine.length ? mistakesUrl() : "#exWeakTitle";
    $("exMistakesNavCount").textContent = mine.length ? String(mine.length) : "";
  }

  function renderAll() {
    renderHead();
    renderChapters();
    renderContinue();
    renderWeak();
  }

  /* ---------- პროფილის მენიუ (ნიშანი ზედა კუთხეში) ---------- */

  const menu = $("exMenu");
  const menuBtn = $("exAvatarBtn");
  const menuItems = () => Array.from(menu.querySelectorAll('[role="menuitem"]:not([aria-disabled="true"])'));

  function setMenu(open, returnFocus) {
    menu.hidden = !open;
    menuBtn.setAttribute("aria-expanded", String(open));
    if (open) menuItems()[0].focus({ preventScroll: true });
    else if (returnFocus) menuBtn.focus();
  }

  menuBtn.addEventListener("click", () => setMenu(menu.hidden));
  document.addEventListener("click", (e) => {
    if (!menu.hidden && !menu.contains(e.target) && !menuBtn.contains(e.target)) setMenu(false);
  });
  menu.addEventListener("keydown", (e) => {
    const items = menuItems();
    const i = items.indexOf(document.activeElement);
    if (e.key === "Escape") { e.preventDefault(); setMenu(false, true); }
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length].focus();
    }
  });
  menu.addEventListener("focusout", (e) => {
    if (e.relatedTarget && !menu.contains(e.relatedTarget) && e.relatedTarget !== menuBtn) setMenu(false);
  });

  /* ---------- გასვლა ---------- */

  function askLogout() {
    setMenu(false);
    confirmAction({
      title: "გახვალ ანგარიშიდან?",
      text: profile.isGuest
        ? "სტუმრის პროგრესი ამ ბრაუზერში დარჩება - დაბრუნდები „სტუმრად შესვლით“."
        : "პროგრესი შენახულია - დაბრუნებისას ისევ შეხვალ შენი ელფოსტით.",
      ok: "დიახ, გავალ",
      cancel: "არა",
    }).then((ok) => { if (ok) store.logout(); });
  }

  $("exGrade").addEventListener("click", () => {
    setMenu(false, true);
    window.IMS_GRADE_PICKER.change();
  });
  $("exClass").addEventListener("click", () => {
    setMenu(false, true);
    window.IMS_CLASS_JOIN.open(); // js/class-join.js
  });
  $("exLogout").addEventListener("click", askLogout);
  $("exMenuLogout").addEventListener("click", askLogout);

  // მასწავლებლის დავალებები (კლასში შესვლის/გასვლის შემდეგ - თავიდან)
  const renderTasks = () => window.IMS_CLASS_JOIN.card($("tasksCard"));
  document.addEventListener("ims:classes", renderTasks);
  renderTasks();

  // სხვა ჩანართში ცვლილება (გაკვეთილის დასრულება / გასვლა)
  window.addEventListener("storage", (e) => {
    if (e.key !== store.KEYS.currentUser) return;
    const fresh = store.loadProfile();
    if (!fresh) {
      store.redirect(store.URLS.login);
      return;
    }
    profile = fresh;
    renderAll();
  });

  renderCourseSelect();
  renderAll();
  store.renderAuthorBadge();
  store.bindThemeToggle($("themeToggle"));
}, window.IMS_DATA.showLoadError);
