/* ==========================================================
   Edubba - გვერდის ჩარჩო (window.IMS_SIDE, სტილი - css/side.css)
   ----------------------------------------------------------
   მარცხენა სვეტი (კურსები + მენიუ), „დღეს“-ის თავი (დღე/ღამე, პროფილი, სტატისტიკა),
   „გააგრძელე“ ბარათი, პროფილის მენიუ და ტელეფონის ბურგერის შიგთავსი (js/drawer.js) - ერთ ადგილას ექვსი გვერდისთვის:
     dashboard.html                              - ჩარჩო ყოველთვის (<script … defer>)
     games.html, treasury.html, my-class.html, notebook.html, progress.html - მხოლოდ კომპიუტერზე (≥ 1100px) და მხოლოდ
        მათთვის, ვისი „სახლიც“ ბილიკია: <script src="js/side.js" data-frame></script> <head>-ში,
        defer-ის გარეშე → <html data-frame>; ვიწრო ეკრანზე და აბიტურიენტთან - ერთი სვეტი.
   მენიუს ახალი პუნქტი → ერთი ჩანაწერი MENU-ში (+ ფერი .side-link--<ხატულა> css/side.css-ში და .dr-link--<ხატულა> css/drawer.css-ში).
   HTML-ში:
     <aside class="side side--left" id="sideMenu">     - ცარიელია, აქედან ივსება
     <div data-side-part="home">                       - დაფა: კუთხე, ბანერი „გამარჯობა“ და ოთხი ციფრი (css/dashboard.css)
     <div data-side-part="today"> / "continue">        - სხვა გვერდები: კუთხე და სამი ციფრი / „გააგრძელე“ ბარათი
     <div data-side-slot="<id>">                       - კომპიუტერზე აქ გადმოდის <id> ელემენტი (კლასით pg-moves)
                                                         შუა სვეტიდან, ვიწროზე - თავის ადგილას ბრუნდება
   ტექსტი DOM-ში მხოლოდ textContent-ით.
   ========================================================== */
(function () {
  "use strict";

  const store = window.IMS_STORE;
  const root = document.documentElement;
  const wide = window.matchMedia("(min-width: 1100px)");
  const optional = Boolean(document.currentScript && document.currentScript.hasAttribute("data-frame"));

  // ადრე ვსვამთ, რომ გვერდი თავიდანვე სწორი განლაგებით გამოჩნდეს (არ „გადახტეს“)
  function setFrame() {
    const on = !optional || (wide.matches && store.homeUrl() === store.URLS.dashboard);
    if (optional) root.toggleAttribute("data-frame", on);
    return on;
  }
  setFrame();

  const MENU = [
    { icon: "path", text: "ბილიკი", href: store.URLS.dashboard },
    { icon: "games", text: "თამაშები", href: store.URLS.games, id: "gamesLink" },
    { icon: "jar", text: "საგანძური", href: store.URLS.treasury, id: "treasureNav", count: { id: "treasureNew", mod: "new", text: "ახალი" } },
    { icon: "redo", text: "შეცდომები", href: store.URLS.lesson + "?mode=mistakes", id: "mistakesNav", hidden: true, count: { id: "mistakesCount" } },
    { icon: "class", text: "ჩემი კლასი", href: "my-class.html", count: { id: "classCount", mod: "tasks" } },
    { icon: "scroll", text: "ჩემი რვეული", href: "notebook.html", id: "notebookNav", count: { id: "notebookCount", mod: "notes" } },
    { icon: "crown", text: "მეფეების ხე", href: "kings.html" },
    { icon: "chart", text: "პროგრესი", href: "progress.html" },
  ];

  const $ = (id) => document.getElementById(id);

  function lessonUrl(courseId, lessonId) {
    return store.URLS.lesson + "?" + new URLSearchParams({ course: courseId, lesson: lessonId }).toString();
  }

  function modeUrl(mode, courseId) {
    return store.URLS.lesson + "?" + new URLSearchParams({ mode: mode, course: courseId }).toString();
  }

  /** კურსის პირველი გაუვლელი გაკვეთილი: { lesson, index } ან null. */
  function nextLesson(course, profile) {
    const done = new Set(profile.completedLessons);
    const index = course.lessons.findIndex((l) => !done.has(l.id));
    return index === -1 ? null : { lesson: course.lessons[index], index: index };
  }

  /** ცარიელი რვეულის / პროგრესის ღილაკი → მიმდინარე კურსის შემდეგ გაკვეთილზე (სანამ იტვირთება - „სახლში“). */
  function linkNextLesson(a) {
    const data = window.IMS_DATA;
    const id = data.myCourseId();
    a.href = store.homeUrl();
    a.addEventListener("click", (e) => {
      if (stopWithoutHearts(store.loadProfile(), id)) e.preventDefault();
    });
    data.load([id]).then(() => {
      const next = nextLesson(data.getCourse(id), store.loadProfile());
      if (next) a.href = lessonUrl(id, next.lesson.id);
    }, () => {}); // ვერ ჩაიტვირთა - ბმული „სახლში“ რჩება
  }

  /** 0 სიცოცხლე (და არა Pro/ავტორი) → ფანჯარა შუაში აღდგენის შეთავაზებით. true - გაკვეთილი არ უნდა გაიხსნას. */
  function stopWithoutHearts(profile, courseId) {
    if (store.hasUnlimitedHearts(profile) || profile.hearts > 0 || store.isAuthor()) return false;
    if (window.IMS_DATA.homeUrl(courseId) !== store.URLS.dashboard) return false; // აბიტურიენტს სიცოცხლე არ სჭირდება
    window.IMS_UTILS.confirmAction({
      icon: "broken",
      title: "სიცოცხლეები ამოიწურა",
      text: "გაიარე 3 კითხვა და 1 სიცოცხლეს დაიბრუნებ. ხვალ კი ხუთივე სიცოცხლე თავისით შეივსება.",
      ok: "აღდგენა",
      cancel: "მოგვიანებით",
      danger: false,
    }).then((ok) => { if (ok) window.location.href = modeUrl("practice", courseId); });
    return true;
  }

  /* ==========================================================
     აწყობა
     ========================================================== */

  function hiddenEl(tag, className, text) {
    const node = window.IMS_UTILS.createEl(tag, className, text);
    node.setAttribute("aria-hidden", "true");
    return node;
  }

  function themeSwitch(id) {
    const { createEl } = window.IMS_UTILS;
    const button = createEl("button", "theme-switch");
    button.type = "button";
    button.id = id;
    button.setAttribute("role", "switch");
    button.setAttribute("aria-checked", "false");
    button.append(window.IMS_ICONS.el("day", "theme-switch__day"), window.IMS_ICONS.el("night", "theme-switch__night"));
    return button;
  }

  /** მარცხენა სვეტი: ლოგო, კურსები, მენიუ (ტელეფონზე მის ნაცვლად ბურგერია - bindDrawer). */
  function buildMenu(aside, active, tabs) {
    const { createEl } = window.IMS_UTILS;
    const logo = createEl("a", "side__logo");
    logo.href = store.URLS.dashboard;
    const mark = createEl("img", "side__logo-icon");
    mark.src = "icons/logo-mark.svg";
    mark.alt = "";
    mark.width = 64;
    mark.height = 64;
    logo.append(mark, createEl("span", "side__logo-text", "Edubba"));

    const courses = createEl("section", "side__block");
    courses.setAttribute("aria-labelledby", "coursesTitle");
    const coursesTitle = createEl("h2", "side__label", "კურსი");
    coursesTitle.id = "coursesTitle";
    const list = createEl("div", "course-list");
    list.id = "courseList";
    list.setAttribute("role", tabs ? "tablist" : "group");
    if (tabs) list.setAttribute("aria-orientation", "vertical");
    list.setAttribute("aria-label", "კურსის არჩევა");
    courses.append(coursesTitle, list);

    const nav = createEl("nav", "side__block");
    nav.setAttribute("aria-labelledby", "menuTitle");
    const navTitle = createEl("h2", "side__label", "მენიუ");
    navTitle.id = "menuTitle";
    nav.append(navTitle);
    MENU.forEach((item) => {
      const on = item.icon === active;
      const a = createEl("a", "side-link side-link--" + item.icon + (on ? " is-active" : ""));
      if (item.id) a.id = item.id;
      a.href = item.href;
      a.hidden = Boolean(item.hidden);
      if (on) a.setAttribute("aria-current", "page");
      a.append(window.IMS_UTILS.iconEl("side-link__icon", item.icon), createEl("span", "side-link__text", item.text));
      if (item.count) {
        const count = createEl("span", "side-link__count" + (item.count.mod ? " side-link__count--" + item.count.mod : ""), item.count.text);
        count.id = item.count.id;
        count.hidden = Boolean(item.count.mod);
        a.append(count);
      }
      nav.append(a);
    });
    aside.append(logo, courses, nav);
  }

  /** ზედა მარჯვენა კუთხე: დღე/ღამე და პროფილის ნიშანი. */
  function buildCorner() {
    const { createEl } = window.IMS_UTILS;
    const corner = createEl("div", "today__corner");
    const theme = themeSwitch($("themeToggle") ? "themeToggleSide" : "themeToggle");
    theme.setAttribute("aria-label", "ღამის რეჟიმი");
    const profile = createEl("button", "profile-btn");
    profile.type = "button";
    profile.setAttribute("data-profile-btn", "");
    profile.setAttribute("aria-haspopup", "menu");
    profile.setAttribute("aria-expanded", "false");
    profile.setAttribute("aria-controls", "profileMenu");
    profile.setAttribute("aria-label", "პროფილის მენიუ");
    const avatar = hiddenEl("span", "profile-avatar");
    avatar.setAttribute("data-avatar", "");
    profile.append(avatar, window.IMS_UTILS.iconEl("profile-btn__caret", "caret"));
    corner.append(theme, profile);
    return corner;
  }

  /** დაფის თავი: კუთხე, ბანერი და ოთხი ციფრი (ავსებს renderHome). */
  function buildHome() {
    const { createEl } = window.IMS_UTILS;
    const banner = createEl("section", "home-banner");
    const title = createEl("p", "home-banner__title");
    title.id = "homeTitle";
    const sub = createEl("p", "home-banner__sub");
    sub.id = "homeSub";
    banner.append(hiddenEl("span", "home-banner__frieze"), title, sub);

    const list = createEl("ul", "home-kpis");
    list.setAttribute("aria-label", "შენი სტატისტიკა");
    [
      { id: "Done", mod: "done", label: "გავლილი გაკვეთილები" },
      { id: "Streak", mod: "streak", label: "ზედიზედ", icon: "streak" },
      { id: "Xp", mod: "xp", label: "ქულები", icon: "xp" },
      { id: "Hearts", mod: "hearts", label: "სიცოცხლე", icon: "heart" },
    ].forEach((k) => {
      const li = createEl("li", "home-kpi home-kpi--" + k.mod);
      const value = createEl("span", "home-kpi__value");
      const number = createEl("span");
      number.id = "home" + k.id;
      if (k.icon) value.append(window.IMS_ICONS.el(k.icon));
      value.append(number);
      const note = createEl("span", "home-kpi__note");
      note.id = "home" + k.id + "Note";
      li.append(createEl("span", "home-kpi__label", k.label), value, note);
      list.append(li);
    });
    return [buildCorner(), banner, list];
  }

  /** „დღეს“-ის თავი: კუთხე და სამი ციფრი. */
  function buildToday() {
    const { createEl } = window.IMS_UTILS;
    const head = createEl("div", "today__head");
    head.append(buildCorner());

    const stats = createEl("ul", "today__stats");
    stats.setAttribute("aria-label", "შენი სტატისტიკა");
    [
      { stat: "streak", icon: "streak", label: "დღე", title: "უწყვეტი დღეები", id: "statStreak" },
      { stat: "xp", icon: "xp", label: "XP", title: "XP ქულები", id: "statXp" },
      { stat: "hearts", icon: "heart", label: "სიცოცხლე", title: "სიცოცხლეები", id: "statHearts", itemId: "heartsStat" },
    ].forEach((s) => {
      const li = createEl("li", "today-stat today-stat--" + s.stat);
      if (s.itemId) li.id = s.itemId;
      li.title = s.title;
      const value = createEl("span", "today-stat__value");
      const number = createEl("span", "", "0");
      number.id = s.id;
      number.dataset.stat = s.stat;
      value.append(window.IMS_ICONS.el(s.icon), " ", number);
      li.append(value, createEl("span", "today-stat__label", s.label));
      stats.append(li);
    });
    return [head, stats];
  }

  /** შემდეგი გაკვეთილი. */
  function buildContinue() {
    const { createEl } = window.IMS_UTILS;
    const card = createEl("a", "today-card today-card--continue");
    card.id = "continueCard";
    card.href = store.URLS.lesson;
    card.hidden = true;
    const gem = hiddenEl("span", "today-card__icon");
    gem.id = "continueGem";
    const body = createEl("span", "today-card__body");
    const title = createEl("span", "today-card__title");
    title.id = "continueTitle";
    const meta = createEl("span", "today-card__meta");
    meta.id = "continueMeta";
    body.append(createEl("span", "today-card__kicker", "გააგრძელე"), title, meta);
    // ტელეფონზე ბარათი ლურჯი ზოლია და ღილაკი - მრგვალი ხატულა (css/dashboard.css)
    const go = hiddenEl("span", "today-card__go");
    go.append(window.IMS_ICONS.el("play"), createEl("span", "", "გაგრძელება"));
    card.append(gem, body, go);
    return [card];
  }

  /** პროფილის მენიუ - იხსნება კუთხეში, პროფილის ნიშნიდან. */
  function buildProfileMenu() {
    const { createEl } = window.IMS_UTILS;
    const menu = createEl("div", "profile-menu skin");
    menu.id = "profileMenu";
    menu.setAttribute("role", "menu");
    menu.setAttribute("aria-label", "პროფილი");
    menu.hidden = true;

    const head = createEl("div", "profile-menu__head");
    const avatar = hiddenEl("span", "profile-avatar profile-avatar--lg");
    avatar.setAttribute("data-avatar", "");
    const who = createEl("span", "profile-menu__who");
    const name = createEl("span", "profile-menu__name");
    name.id = "profileName";
    const meta = createEl("span", "profile-menu__meta");
    meta.id = "profileMeta";
    who.append(name, meta);
    head.append(avatar, who);

    const item = (tag, icon, text, id, danger) => {
      const node = createEl(tag, "profile-menu__item" + (danger ? " profile-menu__item--danger" : ""));
      if (tag === "button") node.type = "button";
      if (id) node.id = id;
      node.setAttribute("role", "menuitem");
      node.append(window.IMS_ICONS.el(icon), text);
      return node;
    };
    const mine = item("button", "user", "ჩემი პროფილი");
    mine.setAttribute("aria-disabled", "true");
    mine.append(createEl("span", "profile-menu__soon", "მალე"));
    const progress = item("a", "chart", "ჩემი პროგრესი");
    progress.href = "progress.html";

    const room = item("a", "class", "ჩემი კლასი", "classBtn");
    room.href = "my-class.html";

    menu.append(head, mine, progress, room, item("button", "student", "კლასის შეცვლა", "gradeBtn"),
      createEl("hr", "profile-menu__sep"), item("button", "logout", "გასვლა", "logoutBtn", true));
    return menu;
  }

  /** მენიუს ქცევა: გახსნა ნიშნის ქვეშ, კლავიატურა, კლასის შეცვლა, გასვლა. */
  function bindProfileMenu(menu, getProfile) {
    let owner = null; // რომელი ნიშნიდან გაიხსნა
    const items = () => Array.from(menu.querySelectorAll('[role="menuitem"]:not([aria-disabled="true"]):not([hidden])'));

    function close(returnFocus) {
      if (!owner) return;
      const button = owner;
      owner = null;
      menu.hidden = true;
      button.setAttribute("aria-expanded", "false");
      if (returnFocus) button.focus();
    }

    function open(button) {
      const rect = button.getBoundingClientRect();
      menu.style.setProperty("--menu-top", Math.round(rect.bottom + 8) + "px");
      menu.style.setProperty("--menu-right", Math.round(root.clientWidth - rect.right) + "px");
      menu.hidden = false;
      button.setAttribute("aria-expanded", "true");
      owner = button;
      const first = items()[0];
      if (first) first.focus({ preventScroll: true });
    }

    document.querySelectorAll("[data-profile-btn]").forEach((button) => {
      button.addEventListener("click", () => {
        const reopen = owner !== button;
        close(false);
        if (reopen) open(button);
      });
    });
    document.addEventListener("click", (e) => {
      if (!owner || menu.contains(e.target) || owner.contains(e.target)) return;
      close(false);
    });
    menu.addEventListener("keydown", (e) => {
      const list = items();
      const i = list.indexOf(document.activeElement);
      if (e.key === "Escape") {
        e.preventDefault();
        close(true);
      } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        list[(i + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length].focus();
      }
    });
    menu.addEventListener("focusout", (e) => {
      if (owner && e.relatedTarget && !menu.contains(e.relatedTarget) && e.relatedTarget !== owner) close(false);
    });
    window.addEventListener("resize", () => close(false));

    $("gradeBtn").hidden = getProfile().role === "teacher" && !store.isAuthor(); // მასწავლებელს კლასი კაბინეტში აქვს
    $("gradeBtn").addEventListener("click", () => {
      close(true);
      window.IMS_GRADE_PICKER.change();
    });
    $("classBtn").hidden = getProfile().role === "teacher"; // მასწავლებელს კლასები კაბინეტში აქვს
    $("logoutBtn").addEventListener("click", () => {
      close(false);
      window.IMS_DRAWER.askLogout();
    });
  }

  /* ==========================================================
     მენიუს მდგომარეობა - ფართო სვეტიც და ტელეფონის ბურგერიც აქედან ივსება
     ========================================================== */

  function courseProgress(course, profile) {
    const done = new Set(profile.completedLessons);
    if (!course.loaded) {
      // კურსის ფაილი ჯერ არ ჩატვირთულა - ვითვლით id-ის პრეფიქსით (g8-l…)
      const completed = Array.from(done).filter((id) => id.indexOf(course.lessonPrefix) === 0).length;
      return { completed: Math.min(completed, course.lessonCount), total: course.lessonCount };
    }
    return { completed: course.lessons.filter((l) => done.has(l.id)).length, total: course.lessons.length };
  }

  function mistakesIn(profile, courseId) {
    const data = window.IMS_DATA;
    return profile.mistakes.filter((m) => m.c === courseId && data.findStep(m.c, m.l, m.i, m.q)).length;
  }

  /** რიცხვები მენიუში: შეცდომები, ჩანაწერები, შეუსრულებელი დავალებები, ახალი განძი. */
  function menuCounts(profile, courseId) {
    const course = window.IMS_DATA.getCourse(courseId);
    const T = window.IMS_TREASURE;
    const loaded = Boolean(course && course.loaded);
    return {
      loaded: loaded,
      mistakes: loaded ? mistakesIn(profile, courseId) : 0,
      notes: window.IMS_NOTEBOOK ? window.IMS_NOTEBOOK.total(profile) : 0,
      tasks: window.IMS_CLASSROOM.tasksFor(profile.email).length,
      fresh: Boolean(loaded && T && T.blocks(course).length && T.unseen(course, profile).length),
    };
  }

  /** პუნქტის მისამართი: თამაშები, საგანძური და შეცდომები - მიმდინარე კურსით. */
  function menuHref(item, courseId) {
    if (item.icon === "redo") return modeUrl("mistakes", courseId);
    if (item.icon === "games" || item.icon === "jar") return item.href + "?" + new URLSearchParams({ course: courseId }).toString();
    return item.href;
  }

  /** ტელეფონის ბურგერი (js/drawer.js): opts.active, opts.onCourse; state - { profile, courseId, selected }. */
  function bindDrawer(opts, state) {
    const data = window.IMS_DATA;
    const D = window.IMS_DRAWER;
    if (!D.allowed) return { render() {} };
    const exam = D.kind === "exam";

    function view() {
      const p = state.profile;
      const course = data.getCourse(state.courseId);
      const [grade, subject] = course.short || [course.title];
      const counts = menuCounts(p, course.id);
      const mine = data.myCourses();
      const place = (c) => { const g = courseProgress(c, p); return g.completed + " / " + g.total + " გაკვეთილი"; };
      const menu = exam ? D.examMenu(opts.active, course.id, counts) : MENU.map((m) => ({
        icon: m.icon,
        text: m.text,
        href: menuHref(m, course.id),
        on: m.icon === opts.active,
        hidden: m.icon === "redo" && !counts.mistakes,
        count: { redo: counts.mistakes, scroll: counts.notes, class: counts.tasks }[m.icon],
        alert: m.icon === "class",
        badge: m.icon === "jar" && counts.fresh ? "ახალი" : "",
      }));
      const onPath = opts.active === "path";
      const unlimited = store.hasUnlimitedHearts(p);
      return {
        title: onPath ? grade : menu.find((m) => m.on).text,
        sub: onPath ? subject : "",
        meta: mine.length > 1 ? grade : grade + " · " + place(course),
        menu: menu,
        hearts: exam ? "" : unlimited ? "∞" : String(p.hearts),
        stats: exam ? [] : [
          { icon: "streak", text: p.streak + " დღე" },
          { icon: "xp", text: p.xp + " XP" },
          { icon: "heart", text: unlimited ? "∞" : p.hearts + " / " + store.MAX_HEARTS },
        ],
        refill: exam || unlimited || p.hearts >= store.MAX_HEARTS ? "" : modeUrl("practice", course.id),
        courses: mine.map((c) => ({ course: c, title: (c.short || [c.title]).slice(-1)[0], meta: place(c), on: c.id === state.selected })),
        onCourse: opts.onCourse,
        onGrade: () => window.IMS_GRADE_PICKER.change(),
      };
    }

    const drawer = D.mount(view());
    return { render: () => drawer.update(view()) };
  }

  /** ბურგერი გვერდზე, რომელსაც სვეტები არ აქვს (kings.html). */
  function mountDrawer(active) {
    const data = window.IMS_DATA;
    const state = { profile: store.loadProfile(), courseId: data.myCourseId(), selected: data.myCourseId() };
    const drawer = bindDrawer({
      active: active,
      onCourse: (id) => { data.selectCourse(id); window.location.href = data.homeUrl(id); },
    }, state);
    if (window.IMS_DRAWER.allowed) data.load([state.courseId]).then(drawer.render, () => {});
  }

  /* ==========================================================
     mount(opts) - გვერდის სკრიპტი იძახებს ერთხელ
     ----------------------------------------------------------
       active   - მენიუს გახსნილი პუნქტი (MENU-ს icon)
       courses  - "tabs" (დაფა), "toggle" (თამაშები, საგანძური, რვეული: არჩეული მონიშნულია), "go" (პროგრესი: უბრალო ღილაკი)
       selected - მონიშნული კურსი ("toggle"-ისთვის; null - არცერთი)
       onCourse(id) - კურსზე დაჭერა
     აბრუნებს: { update({ profile, courseId }), select(courseId|null), stopWithoutHearts() }
     ========================================================== */
  function mount(opts) {
    const { createEl, toRoman } = window.IMS_UTILS;
    const data = window.IMS_DATA;
    const state = {
      profile: store.loadProfile(),
      courseId: data.myCourseId(),
      selected: opts.selected,
      built: false,
    };
    if (opts.selected === undefined) state.selected = state.courseId;
    const drawer = state.profile ? bindDrawer(opts, state) : null;

    /* ---------- ციფრები და ნიშანი ---------- */

    function renderStats() {
      const p = state.profile;
      const initial = Array.from(p.name.trim())[0] || "?";
      document.querySelectorAll("[data-avatar]").forEach((node) => { node.textContent = initial; });
      $("profileName").textContent = p.name;
      $("profileMeta").textContent = p.isGuest ? "სტუმარი" : p.email || "";
      // Pro → ∞ სიცოცხლე
      const unlimited = store.hasUnlimitedHearts(p);
      const values = { streak: String(p.streak), xp: String(p.xp), hearts: unlimited ? "∞" : String(p.hearts) };
      document.querySelectorAll("[data-stat]").forEach((node) => { node.textContent = values[node.dataset.stat]; });
      if ($("heartsStat")) $("heartsStat").title = unlimited ? "Pro - ულიმიტო სიცოცხლე" : "სიცოცხლეები";
    }

    /** დაფის ბანერი და ოთხი ციფრი (მხოლოდ dashboard.html-ზე). */
    function renderHome() {
      const course = data.getCourse(state.courseId);
      if (!$("homeTitle") || !course) return;
      const p = state.profile;
      const today = p.activity[store.todayKey()] || { xp: 0, lessons: 0, correct: 0, wrong: 0 };
      const progress = courseProgress(course, p);
      $("homeTitle").textContent = "გამარჯობა, " + p.name;
      $("homeSub").textContent = course.title;

      $("homeDone").textContent = progress.completed + " / " + progress.total;
      const bar = hiddenEl("span", "home-kpi__bar");
      const fill = createEl("span");
      fill.style.setProperty("--progress", Math.round(progress.completed / Math.max(progress.total, 1) * 100) + "%");
      bar.append(fill);
      $("homeDoneNote").replaceChildren(bar);

      $("homeStreak").textContent = p.streak + " დღე";
      $("homeStreakNote").textContent = today.lessons || today.correct || today.wrong ? "დღეს უკვე ისწავლე" : "დღეს ჯერ არ გისწავლია";
      $("homeXp").textContent = p.xp + " XP";
      $("homeXpNote").textContent = "დღეს +" + today.xp;

      const unlimited = store.hasUnlimitedHearts(p);
      $("homeHearts").textContent = unlimited ? "∞" : p.hearts + " / " + store.MAX_HEARTS;
      if (unlimited || p.hearts >= store.MAX_HEARTS) {
        $("homeHeartsNote").textContent = unlimited ? "Pro - ულიმიტო" : "სავსეა";
      } else {
        const refill = createEl("a", "home-kpi__link", "აღდგენა");
        refill.href = modeUrl("practice", course.id);
        refill.title = "გაიარე 3 კითხვა და აღიდგინე 1 სიცოცხლე";
        $("homeHeartsNote").replaceChildren(refill);
      }
    }

    /* ---------- კურსების ბარათები ---------- */

    function renderCourses() {
      const list = $("courseList");
      list.replaceChildren();
      data.myCourses().forEach((course) => {
        const on = course.id === state.selected;
        const progress = courseProgress(course, state.profile);

        const card = createEl("button", "course-card");
        card.type = "button";
        card.id = "course-tab-" + course.id;
        card.dataset.color = course.color;
        if (opts.courses === "tabs") {
          card.setAttribute("role", "tab");
          card.setAttribute("aria-selected", String(on));
          card.setAttribute("aria-controls", "pathSection");
          card.tabIndex = on ? 0 : -1;
          card.addEventListener("keydown", onCourseKeydown);
        } else if (opts.courses === "toggle") {
          card.setAttribute("aria-pressed", String(on));
        }

        const bar = hiddenEl("span", "course-card__bar");
        const fill = createEl("span");
        fill.style.setProperty("--progress", Math.round(progress.completed / Math.max(progress.total, 1) * 100) + "%");
        bar.append(fill);
        card.title = course.title;
        card.append(
          window.IMS_UTILS.courseBadge("course-card__badge", course),
          createEl("span", "course-card__title", course.title),
          createEl("span", "course-card__meta", progress.completed + " / " + progress.total + " გაკვეთილი"),
          bar
        );
        card.addEventListener("click", () => opts.onCourse(course.id));
        list.append(card);
      });
    }

    function onCourseKeydown(e) {
      const keys = ["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "Home", "End"];
      if (!keys.includes(e.key)) return;
      e.preventDefault();
      const ids = data.myCourses().map((c) => c.id);
      let i = ids.indexOf(state.selected);
      if (e.key === "ArrowRight" || e.key === "ArrowDown") i = (i + 1) % ids.length;
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") i = (i - 1 + ids.length) % ids.length;
      if (e.key === "Home") i = 0;
      if (e.key === "End") i = ids.length - 1;
      opts.onCourse(ids[i]);
      $("course-tab-" + ids[i]).focus();
    }

    /* ---------- მენიუს ბმულები და რაოდენობები (მიმდინარე კურსი) ---------- */

    function renderMenu() {
      const id = state.courseId;
      ["gamesLink", "treasureNav", "mistakesNav"].forEach((link) => { $(link).href = menuHref(MENU.find((m) => m.id === link), id); });
      const counts = menuCounts(state.profile, id);
      $("notebookCount").hidden = counts.notes === 0;
      $("notebookCount").textContent = String(counts.notes);
      $("classCount").hidden = counts.tasks === 0; // შეუსრულებელი დავალებები
      $("classCount").textContent = String(counts.tasks);
      if (!counts.loaded) return;
      $("mistakesNav").hidden = counts.mistakes === 0;
      $("mistakesCount").textContent = String(counts.mistakes);
      $("treasureNew").hidden = !counts.fresh;
    }

    /* ---------- „გააგრძელე“ - მიმდინარე კურსის შემდეგი გაკვეთილი ---------- */

    function renderContinue() {
      const card = $("continueCard");
      const course = data.getCourse(state.courseId);
      if (!card || !course || !course.loaded) return;
      const next = nextLesson(course, state.profile);
      card.hidden = !next;
      if (!next) return;

      const { lesson, index } = next;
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

      $("continueTitle").textContent = lesson.title;
      $("continueMeta").textContent = place + " · გაკვეთილი " + (inChapter + 1);
      $("continueGem").replaceChildren(window.IMS_GEMS.icon(window.IMS_GEMS.kindFor(index), "polished"));
      card.href = lessonUrl(course.id, lesson.id);
      card.setAttribute("aria-label", "გააგრძელე: " + lesson.title);
    }

    /* ---------- აწყობა და განახლება ---------- */

    function render() {
      if (!state.profile) return;
      drawer.render();
      if (!state.built) return;
      renderStats();
      renderHome();
      renderCourses();
      renderMenu();
      renderContinue();
    }

    function build() {
      if (state.built || !state.profile) return;
      state.built = true;
      buildMenu($("sideMenu"), opts.active, opts.courses === "tabs");
      const parts = { home: buildHome, today: buildToday, continue: buildContinue };
      document.querySelectorAll("[data-side-part]").forEach((spot) => {
        spot.replaceWith(...parts[spot.dataset.sidePart]());
      });
      const menu = buildProfileMenu();
      document.body.append(menu);
      bindProfileMenu(menu, () => state.profile);
      ["themeToggleSide"].concat(optional ? [] : ["themeToggle"])
        .forEach((id) => { if ($(id)) store.bindThemeToggle($(id)); });
      // 0 სიცოცხლე - ახალ გაკვეთილს ვერ დაიწყებს (იგივე წესი, რაც ბილიკზე)
      $("continueCard").addEventListener("click", (e) => {
        if (stopWithoutHearts(state.profile, state.courseId)) e.preventDefault();
      });
      render();
    }

    /* კომპიუტერზე შუა სვეტის ბარათი მარჯვნივ გადადის, ვიწროზე - თავის ადგილას ბრუნდება */
    const moves = Array.from(document.querySelectorAll("[data-side-slot]")).map((slot) => {
      const node = $(slot.dataset.sideSlot);
      const mark = document.createComment("side: " + slot.dataset.sideSlot);
      node.before(mark);
      return { slot: slot, node: node, mark: mark };
    });

    function apply() {
      const on = setFrame();
      moves.forEach((m) => { if (on) m.slot.append(m.node); else m.mark.after(m.node); });
      if (on) build();
    }
    apply();

    if (optional) {
      if (state.built || window.IMS_DRAWER.allowed) data.load([state.courseId]).then(render, data.showLoadError);
      wide.addEventListener("change", apply);
      window.addEventListener("storage", (e) => {
        if (e.key !== store.KEYS.currentUser) return;
        const profile = store.loadProfile();
        if (!profile) return;
        state.profile = profile;
        render();
      });
    }

    return {
      update: (next) => {
        if (next && next.profile) state.profile = next.profile;
        if (next && next.courseId) state.courseId = state.selected = next.courseId;
        render();
      },
      select: (id) => {
        state.selected = id;
        if (state.profile) drawer.render();
        if (state.built) renderCourses();
      },
      stopWithoutHearts: () => stopWithoutHearts(state.profile, state.courseId),
    };
  }

  window.IMS_SIDE = Object.freeze({ mount, mountDrawer, lessonUrl, modeUrl, linkNextLesson });
})();
