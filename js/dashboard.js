/* ==========================================================
   ისტორიის სამყარო - სასწავლო დაფის ლოგიკა
   ----------------------------------------------------------
   საცავი, სინქრონიზაცია, თემა და ავტორიზაცია - js/storage.js
   DOM-ში ტექსტი გამოდის მხოლოდ textContent-ით.
   ========================================================== */

// ჯერ იტვირთება საჭირო კლასის მასალა (js/data/), შემდეგ - გვერდი
window.IMS_DATA.load([window.IMS_DATA.myCourseId()]).then(function () {
  "use strict";

  const { createEl, toRoman, confirmAction } = window.IMS_UTILS; // js/utils.js

  const store = window.IMS_STORE;
  const data = window.IMS_DATA;

  // კლაკნილი ბილიკი (ჰორიზონტალური წანაცვლება × --path-step): ტალღა მარცხნივ და მარჯვნივ.
  // ილუსტრაცია ყოველთვის ბილიკის საპირისპირო მხარესაა (იხ. buildDecor).
  const PATH_OFFSETS = [0, -1.2, -2, -1.2, 0, 1.2, 2, 1.2];
  // ილუსტრაცია ყოველი მეორე გაკვეთილის შემდეგ
  const DECOR_EVERY = 2;

  if (!store.requireAuth()) return;

  const state = {
    profile: store.loadProfile(),
    courseId: null,
  };

  /* ---------- DOM ---------- */

  const el = {
    profileName: document.getElementById("profileName"),
    profileMeta: document.getElementById("profileMeta"),
    profileMenu: document.getElementById("profileMenu"),
    heartsStat: document.getElementById("heartsStat"),
    refillItem: document.getElementById("refillItem"),
    refillBtn: document.getElementById("refillBtn"),
    gamesLink: document.getElementById("gamesLink"),
    treasureNav: document.getElementById("treasureNav"),
    treasureNew: document.getElementById("treasureNew"),
    treasureCard: document.getElementById("treasureCard"),
    treasureArt: document.getElementById("treasureArt"),
    treasureKicker: document.getElementById("treasureKicker"),
    treasureTitle: document.getElementById("treasureTitle"),
    treasureMeta: document.getElementById("treasureMeta"),
    gamesTab: document.getElementById("gamesTab"),
    mistakesLink: document.getElementById("mistakesLink"),
    notebookCard: document.getElementById("notebookCard"),
    notebookText: document.getElementById("notebookText"),
    notebookMeta: document.getElementById("notebookMeta"),
    notebookCount: document.getElementById("notebookCount"),
    mistakesText: document.getElementById("mistakesText"),
    mistakesNav: document.getElementById("mistakesNav"),
    mistakesCount: document.getElementById("mistakesCount"),
    meDot: document.getElementById("meDot"),
    continueCard: document.getElementById("continueCard"),
    continueGem: document.getElementById("continueGem"),
    continueTitle: document.getElementById("continueTitle"),
    continueMeta: document.getElementById("continueMeta"),
    courseBtn: document.getElementById("courseBtn"),
    courseBtnText: document.getElementById("courseBtnText"),
    courseBtnSubject: document.getElementById("courseBtnSubject"),
    meTab: document.getElementById("meTab"),
    menuClose: document.getElementById("menuClose"),
    menuScrim: document.getElementById("menuScrim"),
    logoutBtn: document.getElementById("logoutBtn"),
    courseList: document.getElementById("courseList"),
    pathSection: document.getElementById("pathSection"),
    chapterList: document.getElementById("chapterList"),
    toast: document.getElementById("toast"),
  };

  /* ---------- Toast ---------- */

  let toastTimer = null;

  function showToast(text) {
    el.toast.textContent = text;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.hidden = true;
    }, 2800);
  }

  /* ---------- სტატისტიკა / მომხმარებელი ---------- */

  function renderStats() {
    const p = state.profile;
    const initial = Array.from(p.name.trim())[0] || "?";
    document.querySelectorAll("[data-avatar]").forEach((node) => { node.textContent = initial; });
    el.profileName.textContent = p.name;
    el.profileMeta.textContent = p.isGuest ? "სტუმარი" : p.email || "";

    // Pro → ∞ სიცოცხლე; სხვებს - „+ ❤️ აღდგენა“, როცა სიცოცხლე < 5
    const unlimited = store.hasUnlimitedHearts(p);
    // ერთი და იგივე რიცხვი ორ ადგილასაა: მარჯვენა სვეტი და ტელეფონის ზედა ზოლი
    const values = { streak: String(p.streak), xp: String(p.xp), hearts: unlimited ? "∞" : String(p.hearts) };
    document.querySelectorAll("[data-stat]").forEach((node) => {
      node.textContent = values[node.dataset.stat];
    });
    el.heartsStat.title = unlimited ? "Pro - ულიმიტო სიცოცხლე" : "სიცოცხლეები";
    el.refillItem.hidden = unlimited || p.hearts >= store.MAX_HEARTS;
  }

  /** 0 ❤️ (და არა Pro) - ახალ გაკვეთილს ვერ დაიწყებს. */
  function isOutOfHearts() {
    return !store.hasUnlimitedHearts(state.profile) && state.profile.hearts <= 0;
  }

  /** 0 სიცოცხლე → ფანჯარა შუაში: აღდგენის სავარჯიშოს შეთავაზება. true - გაკვეთილი არ უნდა გაიხსნას. */
  function stopWithoutHearts() {
    if (!isOutOfHearts() || store.isAuthor()) return false;
    window.IMS_UTILS.confirmAction({
      icon: "broken",
      title: "სიცოცხლეები ამოიწურა",
      text: "გაიარე 3 კითხვა და 1 სიცოცხლეს დაიბრუნებ. ხვალ კი ხუთივე სიცოცხლე თავისით შეივსება.",
      ok: "აღდგენა",
      cancel: "მოგვიანებით",
      danger: false,
    }).then((ok) => { if (ok) window.location.href = el.refillBtn.href; });
    return true;
  }

  /* ---------- დღიური შემოწმება და სიცოცხლეები ---------- */

  function runDailyCheck() {
    // ავტომატური შევსება მხოლოდ ახალ კალენდარულ დღეს (streak-თან ერთად).
    // იმავე დღეს 0 ❤️ → მხოლოდ „+ ❤️ აღდგენის“ სავარჯიშოთი.
    const result = store.checkDaily();
    if (!result) return;
    state.profile = result.profile;

    // მტვრის ათვლა: ადრე გავლილ გაკვეთილებს თარიღი ეწერება (ერთხელ)
    const p = state.profile;
    if (typeof store.stampGems === "function" && p.completedLessons.some((id) => !p.gemSeen[id])) {
      state.profile = store.updateProfile((x) => store.stampGems(x)) || p;
    }

    if (result.heartsRefilled) {
      showToast("☀️ ახალი დღე - სიცოცხლეები 5-მდე შეივსო!");
    }
  }

  /* ---------- კურსის პროგრესი ---------- */

  function courseProgress(course) {
    const done = new Set(state.profile.completedLessons);
    if (!course.loaded) {
      // კურსის ფაილი ჯერ არ ჩატვირთულა - ვითვლით id-ის პრეფიქსით (g8-l…)
      const completed = Array.from(done).filter((id) => id.indexOf(course.lessonPrefix) === 0).length;
      return { completed: Math.min(completed, course.lessonCount), total: course.lessonCount };
    }
    const completed = course.lessons.filter((l) => done.has(l.id)).length;
    return { completed: completed, total: course.lessons.length };
  }

  /* ---------- კურსის ბარათები ---------- */

  function renderCourses() {
    el.courseList.replaceChildren();

    data.myCourses().forEach((course) => {
      const selected = course.id === state.courseId;
      const progress = courseProgress(course);

      const card = createEl("button", "course-card");
      card.type = "button";
      card.id = "course-tab-" + course.id;
      card.dataset.color = course.color;
      card.setAttribute("role", "tab");
      card.setAttribute("aria-selected", String(selected));
      card.setAttribute("aria-controls", "pathSection");
      card.tabIndex = selected ? 0 : -1;

      const bar = createEl("span", "course-card__bar");
      bar.setAttribute("aria-hidden", "true");
      const fill = createEl("span");
      fill.style.setProperty("--progress", Math.round(progress.completed / Math.max(progress.total, 1) * 100) + "%");
      bar.append(fill);
      card.title = course.title;
      card.append(
        createEl("span", "course-card__badge", course.badge),
        createEl("span", "course-card__title", course.title),
        createEl("span", "course-card__meta", progress.completed + " / " + progress.total + " გაკვეთილი"),
        bar
      );

      card.addEventListener("click", () => selectCourse(course.id));
      card.addEventListener("keydown", onCourseKeydown);
      el.courseList.append(card);
    });
  }

  function onCourseKeydown(e) {
    const keys = ["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "Home", "End"];
    if (!keys.includes(e.key)) return;
    e.preventDefault();

    const ids = data.myCourses().map((c) => c.id);
    let i = ids.indexOf(state.courseId);
    if (e.key === "ArrowRight" || e.key === "ArrowDown") i = (i + 1) % ids.length;
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") i = (i - 1 + ids.length) % ids.length;
    if (e.key === "Home") i = 0;
    if (e.key === "End") i = ids.length - 1;

    selectCourse(ids[i]);
    document.getElementById("course-tab-" + ids[i]).focus();
  }

  function selectCourse(courseId) {
    data.selectCourse(courseId);
    // აბიტურიენტების კურსს ბილიკი არ აქვს - მისი დაფაა „მოსამზადებელი კაბინეტი“ (exam.html)
    if (data.homeUrl(courseId) !== store.URLS.dashboard) {
      store.redirect(data.homeUrl(courseId));
      return;
    }
    state.courseId = courseId;
    // „+ ❤️ აღდგენა“ - სავარჯიშო მხოლოდ არჩეული კურსის კითხვებით
    el.refillBtn.href = store.URLS.lesson + "?" +
      new URLSearchParams({ mode: "practice", course: courseId }).toString();
    // თამაშები - არჩეული კურსის მასალით
    el.gamesLink.href = store.URLS.games + "?" + new URLSearchParams({ course: courseId }).toString();
    el.gamesTab.href = el.gamesLink.href;
    // ტელეფონის ღილაკი: კლასი და მის ქვეშ საგანი; ეკრანის წამკითხველი სრულ სახელს კითხულობს
    const course = data.getCourse(courseId);
    const [grade, subject] = course.short || [course.title];
    el.courseBtnText.textContent = grade;
    el.courseBtnSubject.textContent = subject || "";
    el.courseBtnSubject.hidden = !subject;
    el.courseBtn.setAttribute("aria-label", "კურსი: " + course.title);
    el.courseBtn.disabled = data.myCourses().length < 2; // ერთი კურსი - ღილაკი მხოლოდ წარწერაა
    renderCourses();
    // არჩეული კლასის მასალა იტვირთება მხოლოდ საჭიროებისას (js/data/<id>.js)
    el.pathSection.setAttribute("aria-busy", "true");
    data.load([courseId]).then(() => {
      if (state.courseId !== courseId) return; // სანამ იტვირთებოდა, სხვა კლასი აირჩიეს
      el.pathSection.removeAttribute("aria-busy");
      renderCourses();
      renderPath();
      renderMistakes();
      renderNotebook();
      renderContinue();
      renderTreasure();
    }, data.showLoadError);
  }

  /* ---------- საგანძური (არჩეული კლასი): რამდენი განძი, შემდეგი მიზანი ---------- */

  function renderTreasure() {
    const T = window.IMS_TREASURE;
    const course = data.getCourse(state.courseId);
    if (!T || !course || !course.loaded) return;
    const list = T.blocks(course).map((b) => ({ block: b, st: T.blockState(b, state.profile) }));
    const href = store.URLS.treasury + "?" + new URLSearchParams({ course: course.id }).toString();
    el.treasureCard.href = href;
    el.treasureNav.href = href;
    el.treasureCard.hidden = list.length === 0;
    if (!list.length) return;

    const metals = list.filter((x) => T.isMetal(x.st.tier));
    const fresh = T.unseen(course, state.profile).map((x) => ({ block: x.block, st: x.state }));
    const next = list.find((x) => x.st.tier === "progress") || list.find((x) => x.st.tier === "locked");
    const shown = fresh.length ? fresh[fresh.length - 1] : metals.length ? metals[metals.length - 1] : next;
    const metal = shown && T.isMetal(shown.st.tier);
    el.treasureArt.replaceChildren(T.art(shown.block.item.id, metal ? shown.st.tier : "bronze", { locked: !metal }));

    el.treasureKicker.textContent = fresh.length ? "✦ ახალი განძი!" : "საგანძური";
    el.treasureTitle.textContent = metals.length + " / " + list.length + " განძი";
    el.treasureMeta.textContent = fresh.length
      ? "ნახე, რა შექმნეს შენმა ქვებმა"
      : next
        ? "შემდეგამდე " + (next.st.total - next.st.done) + " გაკვეთილი"
        : "ყველა განძი შეგროვებულია";
    el.treasureCard.classList.toggle("is-new", fresh.length > 0);
    el.treasureNew.hidden = fresh.length === 0;
  }

  /* ---------- ჩემი შეცდომები (არჩეული კურსი) ---------- */

  function renderMistakes() {
    const courseId = state.courseId;
    const count = state.profile.mistakes.filter((m) =>
      m.c === courseId && data.findStep(m.c, m.l, m.i, m.q)).length;
    el.mistakesLink.hidden = count === 0;
    el.mistakesLink.href = store.URLS.lesson + "?" +
      new URLSearchParams({ mode: "mistakes", course: courseId }).toString();
    el.mistakesText.textContent = count + " კითხვა · სიცოცხლე არ აკლდება";
    // იგივე - მარცხენა მენიუში (რაოდენობით) და ტელეფონის „მე“ ჩანართზე (წერტილით)
    el.mistakesNav.hidden = count === 0;
    el.mistakesNav.href = el.mistakesLink.href;
    el.mistakesCount.textContent = String(count);
    el.meDot.hidden = count === 0;
  }

  /* ---------- რვეული: ბოლო ჩანაწერი + რაოდენობა მენიუში (js/notebook.js) ---------- */

  function renderNotebook() {
    const nb = window.IMS_NOTEBOOK;
    const count = nb ? nb.total(state.profile) : 0;
    el.notebookCount.hidden = count === 0;
    el.notebookCount.textContent = String(count);
    const last = count ? nb.latest(state.profile) : null;
    el.notebookCard.hidden = !last;
    if (!last) return;
    el.notebookText.textContent = last.item.text;
    el.notebookMeta.textContent = last.title + " · " + count + " ჩანაწერი";
    el.notebookCard.setAttribute("aria-label", "ჩემი რვეული - ბოლო ჩანაწერი: " + last.item.text);
  }

  /* ---------- „გააგრძელე“ - არჩეული კურსის შემდეგი გაკვეთილი ---------- */

  function renderContinue() {
    const course = data.getCourse(state.courseId);
    const done = new Set(state.profile.completedLessons);
    const index = course.lessons.findIndex((l) => !done.has(l.id));
    el.continueCard.hidden = index === -1;
    if (index === -1) return;

    const lesson = course.lessons[index];
    const chapterIndex = course.chapters.findIndex((ch) => ch.lessons.includes(lesson));
    const chapter = course.chapters[chapterIndex];
    const inChapter = chapter.lessons.indexOf(lesson);
    let place = "თავი " + toRoman(chapterIndex + 1);
    if (chapter.sections && chapter.sections.length) {
      const starts = chapter.sections.map((s) => chapter.lessons.findIndex((l) => l.id === s.start));
      let k = 0;
      starts.forEach((start, j) => { if (start !== -1 && start <= inChapter) k = j; });
      place = "ქვეთავი " + (chapterIndex + 1) + "." + (k + 1);
    }

    el.continueTitle.textContent = lesson.title;
    el.continueMeta.textContent = place + " · გაკვეთილი " + (inChapter + 1);
    el.continueGem.replaceChildren(window.IMS_GEMS.icon(window.IMS_GEMS.kindFor(index), "polished"));
    el.continueCard.href = lessonUrl(course.id, lesson.id);
    el.continueCard.setAttribute("aria-label", "გააგრძელე: " + lesson.title);
  }

  // 0 ❤️ - ახალ გაკვეთილს ვერ დაიწყებს (იგივე წესი, რაც ბილიკზე)
  el.continueCard.addEventListener("click", (e) => {
    if (stopWithoutHearts()) e.preventDefault();
  });

  /* ---------- ტელეფონი: მენიუ ქვემოდან (კლასის ღილაკი / „მე“) ---------- */

  const sideMenu = document.getElementById("sideMenu");

  /** where: "top" - კლასების სია (კლასის ღილაკი), "bottom" - მენიუ და პროფილი („მე“). */
  function setMenu(open, where) {
    document.body.classList.toggle("menu-open", open);
    el.menuScrim.hidden = !open;
    el.courseBtn.setAttribute("aria-expanded", String(open));
    el.meTab.setAttribute("aria-expanded", String(open));
    if (!open) return;
    sideMenu.scrollTop = where === "bottom" ? sideMenu.scrollHeight : 0;
    el.menuClose.focus({ preventScroll: true });
  }

  el.courseBtn.addEventListener("click", () => setMenu(true, "top"));
  el.meTab.addEventListener("click", () => setMenu(true, "bottom"));
  el.menuClose.addEventListener("click", () => setMenu(false));
  el.menuScrim.addEventListener("click", () => setMenu(false));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.body.classList.contains("menu-open")) setMenu(false);
  });
  // კლასის არჩევის შემდეგ ფანჯარა იხურება
  el.courseList.addEventListener("click", (e) => {
    if (e.target.closest(".course-card") && document.body.classList.contains("menu-open")) setMenu(false);
  });

  /* ---------- გაკვეთილების ბილიკი ---------- */

  function lessonUrl(courseId, lessonId) {
    const params = new URLSearchParams({ course: courseId, lesson: lessonId });
    return store.URLS.lesson + "?" + params.toString();
  }

  const SVG_NS = "http://www.w3.org/2000/svg";

  /** ბილიკის რენდერი: კურსის ყოველ თავს - ბანერი + მედალიონების ბილიკი. */
  function renderPath() {
    const course = data.getCourse(state.courseId);
    const done = new Set(state.profile.completedLessons);
    // მიმდინარე = კურსის პირველი დაუსრულებელი გაკვეთილი (თავების რიგით)
    const currentIndex = course.lessons.findIndex((l) => !done.has(l.id));

    el.pathSection.dataset.color = course.color;
    el.pathSection.setAttribute("aria-labelledby", "course-tab-" + course.id);
    el.chapterList.replaceChildren();

    course.chapters.forEach((chapter) => {
      el.chapterList.append(buildChapter(course, chapter, done, currentIndex));
    });

    scheduleRoutes();
  }

  function lessonStatus(course, lesson, done, currentIndex) {
    if (done.has(lesson.id)) return "completed";
    return course.lessons.indexOf(lesson) === currentIndex ? "current" : "locked";
  }

  function buildChapter(course, chapter, done, currentIndex) {
    const total = chapter.lessons.length;
    const completed = chapter.lessons.filter((l) => done.has(l.id)).length;
    const firstIndex = course.lessons.indexOf(chapter.lessons[0]);

    let chapterState = "active";
    if (total === 0) chapterState = "locked"; // გაკვეთილები ჯერ არ დამატებულა
    else if (completed === total) chapterState = "completed";
    // ავტორის რეჟიმში ყველა გაკვეთილი ღიაა - თავიც არ ილუქება (ცარიელი თავი კი „მალე“ რჩება)
    else if (!store.isAuthor() && currentIndex !== -1 && firstIndex > currentIndex) chapterState = "locked";

    const section = createEl("section", "chapter chapter--" + chapterState);
    section.dataset.color = course.color;
    // მუზეუმის ვიტრინა (js/exhibits.js): თითო თავს თავისი ექსპონატი და ფერი
    const exhibits = window.IMS_EXHIBITS;
    const exhibit = exhibits ? exhibits.info(chapter.id) : null;
    if (exhibit) section.dataset.acc = exhibit.acc;
    const titleId = "chapter-title-" + chapter.id;
    section.setAttribute("aria-labelledby", titleId);

    // --- ბანერი: ვიტრინა (ექსპონატი) + მუზეუმის ეტიკეტი ---
    const banner = createEl("header", "chapter-banner");
    const vitrine = exhibits ? exhibits.vitrine(chapter.id, chapterState === "locked") : null;
    if (vitrine) banner.append(vitrine);

    const body = createEl("div", "chapter-banner__body");
    body.append(createEl("p", "chapter-banner__eyebrow", "თავი " + toRoman(chapter.number)));
    const title = createEl("h2", "chapter-banner__title", chapter.title);
    title.id = titleId;
    body.append(title);
    let status = "ახალი თავი - დაიწყე";
    if (chapterState === "completed") status = "✓ დასრულებულია";
    else if (chapterState === "locked") status = total ? "🔒 დალუქულია" : "⏳ მალე გამოიფინება";
    else if (completed) status = "მიმდინარე · " + Math.round((completed / total) * 100) + "%";
    body.append(createEl("span", "chapter-banner__status", status));
    if (exhibit && exhibit.period) body.append(createEl("p", "chapter-banner__period", "პერიოდი: " + exhibit.period));
    if (chapter.description) body.append(createEl("p", "chapter-banner__desc", chapter.description));

    // პროგრესი: თითო ნიშანი = ერთი გაკვეთილი
    const progressBox = createEl("div", "chapter-banner__progress");
    const bar = createEl("div", "chapter-progress");
    bar.setAttribute("role", "progressbar");
    bar.setAttribute("aria-label", chapter.title + " - პროგრესი");
    bar.setAttribute("aria-valuemin", "0");
    bar.setAttribute("aria-valuemax", String(total));
    bar.setAttribute("aria-valuenow", String(completed));
    bar.append(progressTicks(total, completed));
    progressBox.append(bar, createEl("span", "chapter-progress__count", completed + " / " + total));

    // --- დაკეცვა: ბანერზე დაჭერა თავის ბილიკს მალავს/აჩენს (ყველა კლასში) ---
    // დასრულებული თავი თავიდან დაკეცილია; მოსწავლის არჩევანი ინახება.
    const savedFold = readFolds()[chapter.id];
    let open = typeof savedFold === "boolean" ? savedFold : chapterState !== "completed";
    section.dataset.open = String(open);

    const pathId = "chapter-path-" + chapter.id;
    const toggle = createEl("button", "chapter-banner__toggle");
    toggle.type = "button";
    toggle.setAttribute("aria-controls", pathId);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", "თავი " + toRoman(chapter.number) + ": " + chapter.title + " - გაკვეთილების ჩვენება");
    toggle.append(foldChevron());

    banner.append(body, progressBox, toggle);
    section.append(banner);

    // --- მედალიონების ბილიკი + რუკის მარშრუტი ---
    const path = createEl("ol", "path");
    path.id = pathId;
    path.hidden = !open;
    path.setAttribute("aria-label", "თავი " + chapter.number + " - გაკვეთილები");

    function setOpen(next) {
      open = next;
      section.dataset.open = String(next);
      toggle.setAttribute("aria-expanded", String(next));
      path.hidden = !next;
      if (next && vitrine) exhibits.reveal(vitrine);
      saveFold(chapter.id, next);
      scheduleRoutes();
    }
    toggle.addEventListener("click", (e) => {
      e.stopPropagation();
      setOpen(!open);
    });
    banner.addEventListener("click", () => setOpen(!open));

    const route = document.createElementNS(SVG_NS, "svg");
    route.setAttribute("class", "path__route");
    route.setAttribute("aria-hidden", "true");
    route.setAttribute("focusable", "false");
    path.append(route);

    // თემატური ილუსტრაციები: თითო ფირფიტა = ერთი არტეფაქტი საკუთარი tooltip-ით.
    // ერთ თავში ბარათი არასოდეს მეორდება (იხ. planDecor), მხარეები მონაცვლეობს.
    const decor = window.IMS_ILLUSTRATIONS ? window.IMS_ILLUSTRATIONS.forChapter(chapter.id) : [];
    const plan = anchoredDecor(chapter.lessons, decor) || planDecor(chapter.lessons.length, decor.length);
    let decorIndex = 0;
    // ქვეთავები (თუ აქვს): ზოლი პირველი გაკვეთილის წინ; ქვეთავის გაკვეთილები
    // და ილუსტრაციები data-section-ით ინიშნება, რომ ზოლიდან დაიკეცოს.
    const sections = chapter.sections || [];
    const sectionByStart = new Map(sections.map((sec, k) => [sec.start, { sec: sec, k: k }]));
    let group = null; // { sec, k, open }
    const exam = window.IMS_CHAPTER_TEST;
    chapter.lessons.forEach((lesson, i) => {
      if (sectionByStart.has(lesson.id)) {
        const { sec, k } = sectionByStart.get(lesson.id);
        const banner = buildSectionBanner(course, sec, k, done, currentIndex);
        group = { sec: sec, k: k, open: banner.dataset.open === "true" };
        path.append(banner);
      }
      const node = buildLessonNode(course, lesson, i, lessonStatus(course, lesson, done, currentIndex));
      if (group) markSectionItem(node, group);
      path.append(node);
      if (plan.has(i)) {
        const card = buildDecor(decor[plan.get(i)], decorIndex, i);
        if (group) markSectionItem(card, group);
        path.append(card);
        decorIndex += 1;
      }
      // ქვეთავის შეჯამება - ლომი ქვეთავის ბოლო გაკვეთილის შემდეგ (js/chapter-test.js)
      const lessons = group ? group.sec.lessons : [];
      if (exam && lessons[lessons.length - 1] === lesson && exam.section.has(chapter, group.sec)) {
        const lion = buildSummaryNode(course, group.sec, exam.section);
        markSectionItem(lion, group);
        path.append(lion);
      }
    });

    // თავის გამოცდა - იშთარის კარიბჭე ბილიკის ბოლოს (js/chapter-test.js)
    if (exam && exam.hasTest(chapter)) path.append(buildGateNode(course, chapter, exam));

    section.append(path);
    return section;
  }

  /** კარიბჭე: ჩაკეტილი (გაკვეთილები დარჩა) → მზადაა (ანათებს) → გავლილი (ბეჭედი). */
  function buildGateNode(course, chapter, exam) {
    const author = store.isAuthor();
    const gate = exam.status(state.profile, chapter, author);
    const pct = exam.best(state.profile, chapter.id);
    const routeStatus = { locked: "locked", ready: "current", passed: "completed" }[gate];

    const item = createEl("li", "path__item path__item--gate");
    item.dataset.status = routeStatus;
    if (gate === "ready") item.append(createEl("span", "path__start", "გამოცდა!"));

    const btn = createEl("button", "path__gate-btn");
    btn.type = "button";
    const img = document.createElement("img");
    img.className = "path__gate-img";
    img.src = exam.gateSrc(gate);
    img.alt = "";
    img.decoding = "async";
    btn.append(img);

    const name = "თავი " + toRoman(chapter.number) + " - შემაჯამებელი გამოცდა";
    const doneCount = chapter.lessons.filter((l) => state.profile.completedLessons.includes(l.id)).length;
    // ქვეწარწერა - შემდეგი მიზანი (js/chapter-test.js → goal)
    const note = gate === "locked"
      ? "გაიხსნება " + chapter.lessons.length + "/" + chapter.lessons.length + "-ზე · ახლა " + doneCount
      : exam.goal(pct);
    btn.setAttribute("aria-label", name + " - " + note);
    if (gate === "locked" && !author) btn.setAttribute("aria-disabled", "true");

    btn.addEventListener("click", () => {
      if (gate === "locked" && !author) {
        showToast("🔒 კარიბჭე გაიხსნება, როცა თავის ყველა გაკვეთილს გაივლი");
        return;
      }
      window.location.href = exam.url(course.id, chapter.id);
    });

    const label = createEl("span", "path__label" + (gate === "locked" ? " path__label--locked" : ""), name);
    label.setAttribute("aria-hidden", "true");
    const sub = createEl("span", "path__gate-note", note);
    sub.setAttribute("aria-hidden", "true");
    item.append(btn, label, sub);
    return item;
  }

  /** ქვეთავის შეჯამება: დახურული (ნაცრისფერი) → გახსნილი (ნათელი, ფეთქავს) → გავლილი (ოქროსფრად ანათებს). */
  function buildSummaryNode(course, sec, summary) {
    const author = store.isAuthor();
    const status = summary.status(state.profile, sec, author);
    const total = sec.lessons.length;

    const item = createEl("li", "path__item path__item--summary");
    item.dataset.status = { locked: "locked", ready: "current", passed: "completed" }[status];
    if (status === "ready") item.append(createEl("span", "path__start", "დაიწყე!"));

    const btn = createEl("button", "path__gate-btn path__summary-btn");
    btn.type = "button";
    const img = document.createElement("img");
    img.className = "path__summary-img";
    img.src = summary.IMAGE;
    img.alt = "";
    img.decoding = "async";
    btn.append(img);

    const note = status === "locked"
      ? "გაიხსნება " + total + "/" + total + "-ზე"
      : summary.goal(summary.best(state.profile, sec.id));
    btn.setAttribute("aria-label", "ქვეთავი " + sec.number + " - შეჯამება - " + note);
    if (status === "locked" && !author) btn.setAttribute("aria-disabled", "true");
    btn.addEventListener("click", () => {
      if (status === "locked" && !author) {
        showToast("🔒 შეჯამება გაიხსნება, როცა ქვეთავის ყველა გაკვეთილს გაივლი");
        return;
      }
      window.location.href = summary.url(course.id, sec.id);
    });

    const label = createEl("span", "path__label" + (status === "locked" ? " path__label--locked" : ""), "შეჯამება");
    label.setAttribute("aria-hidden", "true");
    const sub = createEl("span", "path__gate-note", note);
    sub.setAttribute("aria-hidden", "true");
    item.append(btn, label, sub);
    return item;
  }

  // თავის პროგრესის ნიშნები (SVG): შესრულებული - მაღალი, დარჩენილი - დაბალი
  function progressTicks(total, completed) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", "chapter-ticks");
    svg.setAttribute("viewBox", "0 0 200 12");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    const n = Math.max(total, 1);
    const step = 200 / n;
    for (let k = 0; k < n; k++) {
      const on = k < completed;
      const r = document.createElementNS(SVG_NS, "rect");
      r.setAttribute("class", on ? "chapter-ticks__on" : "chapter-ticks__off");
      r.setAttribute("x", (k * step).toFixed(2));
      r.setAttribute("y", on ? "1" : "4");
      r.setAttribute("width", Math.max(1, step - (n > 40 ? 0.8 : 1.6)).toFixed(2));
      r.setAttribute("height", on ? "10" : "4");
      svg.append(r);
    }
    return svg;
  }

  /* ---------- ქვეთავები: ფერადი ზოლი, დაკეცვა, „თემები“ ---------- */

  // ქვეთავების ფერები რიგრიგობით (css/dashboard.css → .sec-0 … .sec-4)
  const SECTION_COLORS = 5;

  function readFolds() {
    try {
      const value = JSON.parse(store.readString(store.KEYS.sectionFold) || "{}");
      return value && typeof value === "object" ? value : {};
    } catch (e) {
      return {};
    }
  }

  function saveFold(sectionId, open) {
    const folds = readFolds();
    folds[sectionId] = open;
    store.writeString(store.KEYS.sectionFold, JSON.stringify(folds));
  }

  function markSectionItem(item, group) {
    item.dataset.section = group.sec.id;
    item.classList.add("sec-" + (group.k % SECTION_COLORS));
    item.hidden = !group.open;
  }

  /**
   * ქვეთავის ზოლი: ნომერი რგოლში (თავის ფერით), სათაური, სტატუსი, პროგრესის ნიშნები.
   * დასრულებული ქვეთავი თავიდან დაკეცილია; მოსწავლის არჩევანი ინახება.
   */
  function buildSectionBanner(course, section, k, done, currentIndex) {
    const total = section.lessons.length;
    const completed = section.lessons.filter((l) => done.has(l.id)).length;
    const firstIndex = total ? course.lessons.indexOf(section.lessons[0]) : -1;
    let state = "active";
    if (total && completed === total) state = "completed";
    else if (!total || (!store.isAuthor() && currentIndex !== -1 && firstIndex > currentIndex)) state = "locked";

    const saved = readFolds()[section.id];
    const open = typeof saved === "boolean" ? saved : state !== "completed";

    // ფერი - თავისი (--acc, .chapter-იდან), როგორც თავის ბარათზე
    const item = createEl("li", "path__section path__section--" + state);
    item.dataset.open = String(open);
    pinInfo.set(item, { number: section.number, title: section.title, k: k, completed: completed, total: total });

    const head = createEl("button", "path__section-head");
    head.type = "button";
    head.setAttribute("aria-expanded", String(open));

    const badge = createEl("span", "path__section-badge", section.number);
    badge.setAttribute("aria-hidden", "true");

    // სტატუსი ნომრის გვერდით; ტელეფონზე მოკლე ფორმა (data-short, css)
    const percent = total ? Math.round((completed / total) * 100) : 0;
    let status = "დაიწყე";
    let short = "დაიწყე";
    if (state === "completed") { status = "✓ დასრულებულია"; short = "✓"; }
    else if (state === "locked") { status = "🔒 დალუქულია"; short = "🔒"; }
    else if (completed) { status = "მიმდინარე · " + percent + "%"; short = percent + "%"; }
    const statusEl = createEl("span", "path__section-status", status);
    statusEl.dataset.short = short;
    const eyebrow = createEl("span", "path__section-eyebrow", "ქვეთავი " + section.number);
    eyebrow.append(statusEl);

    const text = createEl("span", "path__section-text");
    text.append(eyebrow);
    text.append(createEl("span", "path__section-title", section.title));

    const side = createEl("span", "path__section-side");
    side.append(foldChevron());

    head.append(badge, text, side);
    head.setAttribute("aria-label", "ქვეთავი " + section.number + ": " + section.title + " - " +
      completed + " / " + total + " გაკვეთილი" + (state === "completed" ? ", დასრულებული" : ""));
    head.addEventListener("click", () => {
      const next = item.dataset.open !== "true";
      item.dataset.open = String(next);
      head.setAttribute("aria-expanded", String(next));
      item.parentElement.querySelectorAll('[data-section="' + section.id + '"]').forEach((node) => {
        node.hidden = !next;
      });
      saveFold(section.id, next);
      scheduleRoutes();
    });
    item.append(head);

    const meta = createEl("div", "path__section-meta");
    const bar = createEl("div", "chapter-progress path__section-progress");
    bar.setAttribute("role", "progressbar");
    bar.setAttribute("aria-label", "ქვეთავი " + section.number + " - პროგრესი");
    bar.setAttribute("aria-valuemin", "0");
    bar.setAttribute("aria-valuemax", String(total));
    bar.setAttribute("aria-valuenow", String(completed));
    // თითო ნიშანი = ერთი გაკვეთილი (როგორც თავის ბარათზე)
    bar.append(progressTicks(total, completed));
    meta.append(bar, createEl("span", "path__section-count", completed + " / " + total));
    item.append(meta);

    if (section.description) {
      const topics = createEl("details", "path__section-topics");
      topics.append(createEl("summary", "", "თემები"));
      topics.append(createEl("p", "", section.description));
      topics.addEventListener("toggle", scheduleRoutes);
      item.append(topics);
    }
    return item;
  }

  function buildLessonNode(course, lesson, indexInChapter, status) {
    const item = createEl("li", "path__item");
    item.dataset.status = status;
    item.style.setProperty("--offset", String(PATH_OFFSETS[indexInChapter % PATH_OFFSETS.length]));

    if (status === "current") {
      item.append(createEl("span", "path__start", "დაწყება"));
    }

    const wrap = createEl("div", "medallion-wrap");

    const node = createEl("button", "medallion medallion--gem medallion--" + status);
    node.type = "button";

    // ერთი გაკვეთილი = ერთი ქვა (js/gems.js): გავლილზე - ქვა, დანარჩენზე - ცარიელი ბუდე
    const gems = window.IMS_GEMS;
    const kind = gems.kindFor(course.lessons.indexOf(lesson));
    const symbol = createEl("span", "medallion__symbol");
    symbol.setAttribute("aria-hidden", "true");
    // (typeof - თუ ბრაუზერს ჯერ ძველი storage.js აქვს, ბილიკი მაინც გამოჩნდეს)
    const quality = status !== "completed" ? "socket"
      : typeof store.gemState === "function" ? store.gemState(state.profile, lesson.id) : "polished";
    const dusty = status === "completed" && typeof store.gemDusty === "function" &&
      store.gemDusty(state.profile, lesson.id);
    symbol.append(gems.icon(kind, quality, dusty));
    if (status === "locked") {
      const lock = createEl("span", "medallion__lock");
      lock.append(lockIcon());
      symbol.append(lock);
    }
    node.append(symbol);

    const statusText = { completed: "დასრულებული", current: "მიმდინარე", locked: "დაბლოკილი" }[status] +
      (dusty ? ", ქვა მტვრიანია" : quality === "rough" ? ", ქვა ნატეხია - გაიარე უშეცდომოდ და გაპრიალდება" : "");
    node.setAttribute("aria-label", (indexInChapter + 1) + ". " + lesson.title + " - " + statusText);
    if (status === "locked" && !store.isAuthor()) node.setAttribute("aria-disabled", "true");
    if (status === "current") node.setAttribute("aria-current", "step");

    node.addEventListener("click", () => {
      // ავტორის რეჟიმში ნებისმიერი გაკვეთილი იხსნება (სიცოცხლის გარეშეც)
      const author = store.isAuthor();
      if (status === "locked" && !author) {
        showToast("🔒 ჯერ დაასრულე წინა გაკვეთილი");
        return;
      }
      if (stopWithoutHearts()) return;
      window.location.href = lessonUrl(course.id, lesson.id);
    });

    wrap.append(node);

    const label = createEl(
      "span",
      "path__label" + (status === "locked" ? " path__label--locked" : ""),
      (indexInChapter + 1) + ". " + lesson.title
    );
    label.setAttribute("aria-hidden", "true");

    item.append(wrap, label);
    // მტვრიანი ქვა: ღილაკი - 5 სწრაფი კითხვა ამ გაკვეთილიდან (lesson.html?mode=clean)
    if (dusty) {
      const clean = createEl("a", "path__polish path__polish--dust", "🧹 გაწმინდე · 5 კითხვა");
      clean.href = store.URLS.lesson + "?" +
        new URLSearchParams({ mode: "clean", course: course.id, lesson: lesson.id }).toString();
      clean.setAttribute("aria-label", lesson.title + " - მტვრის გაწმენდა, 5 კითხვა");
      item.append(clean);
    } else if (quality === "rough") {
    // ნატეხი ქვა: მინიშნება, რომ განმეორებით უშეცდომოდ გავლა ქვას გააპრიალებს
      const tag = createEl("span", "path__polish", "✦ გააპრიალე");
      tag.setAttribute("aria-hidden", "true");
      item.append(tag);
    }
    return item;
  }

  /* ---------- თემატური ილუსტრაციები + ფაქტის tooltip ---------- */

  /**
   * სად და რომელი ბარათი ჩავსვათ: Map(გაკვეთილის ინდექსი → ბარათის ინდექსი).
   * ადგილები - ყოველი DECOR_EVERY გაკვეთილის შემდეგ (ერთგაკვეთილიან თავში - ერთი).
   * ბარათები თანაბრად ნაწილდება და არასოდეს მეორდება: თუ ადგილი ბარათებზე
   * მეტია, ზედმეტი ადგილები გამოიტოვება (ფირფიტები უფრო იშვიათად ჩნდება).
   */
  function planDecor(lessonCount, cardCount) {
    const plan = new Map();
    if (!lessonCount || !cardCount) return plan;
    const slots = [];
    for (let i = DECOR_EVERY - 1; i < lessonCount; i += DECOR_EVERY) slots.push(i);
    if (!slots.length) slots.push(lessonCount - 1);
    const used = Math.min(slots.length, cardCount);
    const pick = (k, from) => (used === 1 ? 0 : Math.round((k * (from - 1)) / (used - 1)));
    for (let k = 0; k < used; k++) plan.set(slots[pick(k, slots.length)], pick(k, cardCount));
    return plan;
  }

  /**
   * თუ ბარათებს აქვთ `after` (გაკვეთილის id), ბარათი ზუსტად იმ გაკვეთილის
   * შემდეგ ჯდება - თემატური დამთხვევისთვის. უცნობი id-ის ბარათი გამოიტოვება.
   * თუ არცერთ ბარათს არ აქვს `after`, გამოიყენება planDecor (თანაბარი განაწილება).
   */
  function anchoredDecor(lessons, cards) {
    if (!cards.some((card) => card.after)) return null;
    const plan = new Map();
    cards.forEach((card, k) => {
      const i = lessons.findIndex((lesson) => lesson.id === card.after);
      if (i !== -1 && !plan.has(i)) plan.set(i, k);
    });
    return plan;
  }

  let decorSeq = 0;

  /** afterIndex - რომელი გაკვეთილის შემდეგ ჯდება; ბარათი ბილიკის საპირისპირო მხარეს იდგება. */
  function buildDecor(illustration, k, afterIndex) {
    // ბილიკის მიმართულება ამ ორ გაკვეთილს შორის (წინა + შემდეგი)
    const n = PATH_OFFSETS.length;
    const offset = PATH_OFFSETS[afterIndex % n] + PATH_OFFSETS[(afterIndex + 1) % n];
    const side = offset > 0 ? "left" : offset < 0 ? "right" : (k % 2 === 0 ? "right" : "left");
    const item = createEl("li", "path__decor path__decor--" + side);
    // სხვადასხვა ფაზა, რომ ილუსტრაციები სინქრონულად არ „ცეკვავდნენ“
    item.style.setProperty("--delay", (-(k * 1.3)).toFixed(1) + "s");

    const tipId = "decor-tip-" + (++decorSeq);
    const btn = createEl("button", "path__decor-btn");
    btn.type = "button";
    btn.setAttribute("aria-label", illustration.title + " - საინტერესო ფაქტი");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-describedby", tipId);
    btn.append(window.IMS_ILLUSTRATIONS.createSvg(illustration));

    const tip = createEl("span", "path__decor-tip");
    tip.id = tipId;
    tip.setAttribute("role", "tooltip");
    tip.append(
      createEl("strong", "path__decor-title", illustration.title),
      createEl("span", "path__decor-fact", illustration.fact)
    );

    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleDecor(item);
    });

    item.append(btn, tip);
    return item;
  }

  function closeDecors(except) {
    el.chapterList.querySelectorAll(".path__decor.is-open").forEach((d) => {
      if (d === except) return;
      d.classList.remove("is-open");
      d.querySelector(".path__decor-btn").setAttribute("aria-expanded", "false");
    });
  }

  function toggleDecor(item) {
    const open = !item.classList.contains("is-open");
    closeDecors(item);
    item.classList.toggle("is-open", open);
    item.querySelector(".path__decor-btn").setAttribute("aria-expanded", String(open));
  }

  // შეხება სხვაგან ან Escape - tooltip იხურება
  document.addEventListener("click", () => closeDecors(null));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeDecors(null);
  });

  /** ბრტყელი ბოქლომის ხატულა (SVG) დაბლოკილი ნიშნისთვის. */
  /** დაკეცვის ისარი - ერთნაირი თავისა და ქვეთავის ზოლზე (css: .fold-chevron). */
  function foldChevron() {
    const wrap = createEl("span", "fold-chevron");
    wrap.setAttribute("aria-hidden", "true");
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("focusable", "false");
    const line = document.createElementNS(SVG_NS, "path");
    line.setAttribute("d", "M6 9l6 6 6-6");
    line.setAttribute("fill", "none");
    line.setAttribute("stroke", "currentColor");
    line.setAttribute("stroke-width", "2.6");
    line.setAttribute("stroke-linecap", "round");
    line.setAttribute("stroke-linejoin", "round");
    svg.append(line);
    wrap.append(svg);
    return wrap;
  }

  function lockIcon() {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("focusable", "false");
    const shackle = document.createElementNS(SVG_NS, "path");
    shackle.setAttribute("d", "M8 11V8a4 4 0 0 1 8 0v3");
    shackle.setAttribute("fill", "none");
    shackle.setAttribute("stroke", "currentColor");
    shackle.setAttribute("stroke-width", "2.2");
    shackle.setAttribute("stroke-linecap", "round");
    const body = document.createElementNS(SVG_NS, "rect");
    body.setAttribute("x", "5.5");
    body.setAttribute("y", "11");
    body.setAttribute("width", "13");
    body.setAttribute("height", "9.5");
    body.setAttribute("rx", "2");
    body.setAttribute("fill", "currentColor");
    svg.append(shackle, body);
    return svg;
  }

  /* ---------- რუკის მარშრუტი (SVG) ---------- */

  /** ქვების ცენტრებს აერთებს დაკლაკნილი გზით - ლურსმნული სოლების რიგით. */
  function drawRoute(path) {
    const svg = path.querySelector(".path__route");
    if (!svg) return;
    svg.replaceChildren();

    const items = Array.from(path.querySelectorAll(".path__item")).filter((item) => !item.hidden);
    if (items.length < 2) return;

    const box = path.getBoundingClientRect();
    if (box.width === 0) return;
    svg.setAttribute("viewBox", "0 0 " + box.width + " " + box.height);

    // ქვა + სათაური: აქ სოლები არ ჯდება (გზა სათაურის ქვემოდან იწყება)
    const PAD = 6;
    const zones = items.map((item) => {
      const r = item.getBoundingClientRect();
      return {
        left: r.left - box.left - PAD, right: r.right - box.left + PAD,
        top: r.top - box.top - PAD, bottom: r.bottom - box.top + PAD,
      };
    });
    const free = (p) => !zones.some((z) => p.x > z.left && p.x < z.right && p.y > z.top && p.y < z.bottom);

    const points = items.map((item) => {
      const r = item.querySelector(".medallion, .path__gate-btn").getBoundingClientRect();
      return {
        x: r.left + r.width / 2 - box.left,
        y: r.top + r.height / 2 - box.top,
        reached: item.dataset.status !== "locked",
      };
    });

    // ლურსმნული სოლები მრუდის გასწვრივ: გავლილი გზა - მუქი, წინ - ღია
    const STEP = 19;   // მანძილი სოლებს შორის
    const probe = document.createElementNS(SVG_NS, "path");
    svg.append(probe);
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const dy = b.y - a.y;
      // მონაცვლე მოხვევა - ძველი რუკის კლაკნილი გზა
      const bend = (i % 2 === 0 ? -1 : 1) * Math.min(48, box.width / 8);
      probe.setAttribute("d",
        "M " + a.x + " " + a.y +
        " C " + (a.x + bend) + " " + (a.y + dy * 0.45) +
        ", " + (b.x - bend) + " " + (b.y - dy * 0.45) +
        ", " + b.x + " " + b.y);
      const length = probe.getTotalLength();
      const cls = "path__wedge" + (b.reached ? " path__wedge--done" : "");
      // პირველი თავისუფალი წერტილიდან ვიწყებთ, რომ ყოველ მონაკვეთზე სოლები თანაბრად დალაგდეს
      let t = 0;
      while (t < length && !free(probe.getPointAtLength(t))) t += 2;
      for (t += STEP / 2; t < length; t += STEP) {
        const p = probe.getPointAtLength(t);
        if (!free(p)) continue;
        const q = probe.getPointAtLength(Math.min(length, t + 1));
        const angle = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI;
        svg.append(window.IMS_GEMS.wedge(p.x, p.y, angle, cls));
      }
    }
    probe.remove();
  }

  let routeFrame = 0;

  function scheduleRoutes() {
    cancelAnimationFrame(routeFrame);
    routeFrame = requestAnimationFrame(() => {
      el.chapterList.querySelectorAll(".path").forEach(drawRoute);
      updatePin();
    });
  }

  /* ---------- ჩარჩენილი ქვეთავი: სქროლვისას გახსნილი ქვეთავის თხელი ზოლი ზემოთ ---------- */

  // ქვეთავის ზოლი (li) → { number, title, k, completed, total } (buildSectionBanner ავსებს)
  const pinInfo = new WeakMap();
  const pin = createEl("div", "section-pin");
  const pinBar = createEl("button", "section-pin__bar");
  pinBar.type = "button";
  pinBar.tabIndex = -1; // ეკრანის წამკითხველისთვის ქვეთავის ზოლი ისედაც ბილიკშია
  pinBar.setAttribute("aria-hidden", "true");
  const pinBadge = createEl("span", "section-pin__badge");
  const pinTitle = createEl("span", "section-pin__title");
  const pinCount = createEl("span", "section-pin__count");
  pinBar.append(pinBadge, pinTitle, pinCount);
  pin.append(pinBar);
  el.chapterList.before(pin);
  let pinned = null; // რომელი ქვეთავის ზოლი ჩანს ახლა

  // ზოლზე დაჭერა - ქვეთავის დასაწყისთან დაბრუნება
  pinBar.addEventListener("click", () => {
    if (pinned) pinned.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  function updatePin() {
    // pin თავად sticky-ა: მისი ზედა კიდე = ხაზი, რომლის ზემოთაც ქვეთავის ზოლი „წავიდა“
    const line = pin.getBoundingClientRect().top;
    let found = null;
    el.chapterList.querySelectorAll('.path__section[data-open="true"]').forEach((head) => {
      if (found || head.closest("[hidden]")) return;
      const info = pinInfo.get(head);
      if (!info || head.getBoundingClientRect().bottom > line) return;
      // ქვეთავის ბოლო ხილული ელემენტი (გაკვეთილი ან ილუსტრაცია) - შემდეგ ქვეთავამდე
      let last = null;
      for (let node = head.nextElementSibling; node && !node.classList.contains("path__section"); node = node.nextElementSibling) {
        if (node.dataset.section && !node.hidden) last = node;
      }
      if (!last) return;
      if (last.getBoundingClientRect().bottom > line + pinBar.offsetHeight + 16) found = head;
    });
    if (found !== pinned) {
      pinned = found;
      if (found) {
        const info = pinInfo.get(found);
        pinBar.className = "section-pin__bar sec-" + (info.k % SECTION_COLORS);
        // ზოლის ფერი - თავისი, როგორც ქვეთავის ბარათზე
        const chapterEl = found.closest(".chapter");
        if (chapterEl && chapterEl.dataset.acc) pinBar.dataset.acc = chapterEl.dataset.acc;
        else delete pinBar.dataset.acc;
        pinBadge.textContent = info.number;
        pinTitle.textContent = info.title;
        pinCount.textContent = info.completed + " / " + info.total;
        pinBar.style.setProperty("--p", String(info.total ? info.completed / info.total : 0));
      }
      pin.classList.toggle("is-shown", Boolean(found));
    }
  }

  let pinFrame = 0;
  window.addEventListener("scroll", () => {
    if (pinFrame) return;
    pinFrame = requestAnimationFrame(() => {
      pinFrame = 0;
      updatePin();
    });
  }, { passive: true });

  // ზომის/შრიფტის ცვლილებისას მარშრუტის თავიდან დახატვა
  if ("ResizeObserver" in window) {
    new ResizeObserver(scheduleRoutes).observe(el.chapterList);
  } else {
    window.addEventListener("resize", scheduleRoutes);
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(scheduleRoutes);
  }

  /* ---------- აპლიკაციის დაყენება (PWA) ---------- */

  function setupInstallBanner() {
    const banner = document.getElementById("installBanner");
    const text = document.getElementById("installText");
    const installBtn = document.getElementById("installBtn");
    const dismissBtn = document.getElementById("installDismiss");

    const dismissed = () => store.readString(store.KEYS.installDismissed) === "1";

    store.onInstallStateChange((installState) => {
      const show = !dismissed() && (installState === "available" || installState === "ios");
      banner.hidden = !show;
      if (!show) return;

      installBtn.hidden = installState !== "available";
      text.textContent =
        installState === "ios"
          ? "Safari-ში დააჭირე „გაზიარებას“ (⬆️) და აირჩიე „მთავარ ეკრანზე დამატება“."
          : "გახსენი ერთი შეხებით, მთელ ეკრანზე - ინტერნეტის გარეშეც.";
    });

    installBtn.addEventListener("click", () => store.promptInstall());
    dismissBtn.addEventListener("click", () => {
      store.writeString(store.KEYS.installDismissed, "1");
      banner.hidden = true;
    });
  }

  /* ---------- პროფილის მენიუ ---------- */

  // ერთი მენიუ, ორი ნიშანი (კუთხეში და ტელეფონის ზოლში) - მენიუ იმ ნიშნის ქვეშ იხსნება, რომელსაც დააჭირე
  const profileBtns = Array.from(document.querySelectorAll("[data-profile-btn]"));
  let menuOwner = null;

  function menuItems() {
    return Array.from(el.profileMenu.querySelectorAll('[role="menuitem"]:not([aria-disabled="true"]):not([hidden])'));
  }

  function closeProfileMenu(returnFocus) {
    if (!menuOwner) return;
    const owner = menuOwner;
    menuOwner = null;
    el.profileMenu.hidden = true;
    owner.setAttribute("aria-expanded", "false");
    if (returnFocus) owner.focus();
  }

  function openProfileMenu(button) {
    const rect = button.getBoundingClientRect();
    el.profileMenu.style.setProperty("--menu-top", Math.round(rect.bottom + 8) + "px");
    el.profileMenu.style.setProperty("--menu-right", Math.round(document.documentElement.clientWidth - rect.right) + "px");
    el.profileMenu.hidden = false;
    button.setAttribute("aria-expanded", "true");
    menuOwner = button;
    const first = menuItems()[0];
    if (first) first.focus({ preventScroll: true });
  }

  profileBtns.forEach((button) => {
    button.addEventListener("click", () => {
      const reopen = menuOwner !== button;
      closeProfileMenu(false);
      if (reopen) openProfileMenu(button);
    });
  });

  document.addEventListener("click", (e) => {
    if (!menuOwner) return;
    if (el.profileMenu.contains(e.target) || menuOwner.contains(e.target)) return;
    closeProfileMenu(false);
  });

  el.profileMenu.addEventListener("keydown", (e) => {
    const items = menuItems();
    const i = items.indexOf(document.activeElement);
    if (e.key === "Escape") {
      e.preventDefault();
      closeProfileMenu(true);
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      items[(i + step + items.length) % items.length].focus();
    }
  });

  el.profileMenu.addEventListener("focusout", (e) => {
    if (menuOwner && e.relatedTarget && !el.profileMenu.contains(e.relatedTarget) && e.relatedTarget !== menuOwner) {
      closeProfileMenu(false);
    }
  });

  window.addEventListener("resize", () => closeProfileMenu(false));

  /* ---------- გასვლა ---------- */

  const gradeBtn = document.getElementById("gradeBtn");
  gradeBtn.hidden = state.profile.role === "teacher"; // მასწავლებელი ყველა კლასს ხედავს
  gradeBtn.addEventListener("click", () => {
    closeProfileMenu(true);
    window.IMS_GRADE_PICKER.change();
  });

  el.logoutBtn.addEventListener("click", () => {
    closeProfileMenu(false);
    const guest = state.profile && state.profile.isGuest;
    confirmAction({
      title: "გახვალ ანგარიშიდან?",
      text: guest
        ? "სტუმრის პროგრესი ამ ბრაუზერში დარჩება - დაბრუნდები „სტუმრად შესვლით“."
        : "პროგრესი შენახულია - დაბრუნებისას ისევ შეხვალ შენი ელფოსტით.",
      ok: "დიახ, გავალ",
      cancel: "არა",
    }).then((ok) => { if (ok) store.logout(); });
  });

  /* ---------- სხვა ჩანართში ცვლილება (გასვლა / გაკვეთილის დასრულება) ---------- */

  window.addEventListener("storage", (e) => {
    if (e.key !== store.KEYS.currentUser) return;
    const profile = store.loadProfile();
    if (!profile) {
      store.redirect(store.URLS.login);
      return;
    }
    state.profile = profile;
    renderStats();
    renderCourses();
    renderPath();
    renderMistakes();
    renderNotebook();
    renderContinue();
    renderTreasure();
  });

  /* ---------- ინიციალიზაცია ---------- */

  runDailyCheck();
  renderStats();
  store.renderAuthorBadge();
  store.bindThemeToggle(document.getElementById("themeToggle"));
  store.bindThemeToggle(document.getElementById("themeToggleMenu"));
  data.rememberGrade();
  selectCourse(data.myCourseId());
  setupInstallBanner();
}, window.IMS_DATA.showLoadError);
