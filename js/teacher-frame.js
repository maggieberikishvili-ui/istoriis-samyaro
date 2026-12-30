/* ==========================================================
   Edubba - მასწავლებლის კაბინეტის ჩარჩო (window.IMS_TEACHER)
   ----------------------------------------------------------
   ერთი მენიუ კაბინეტის ყველა გვერდისთვის და ყველა საკლასო თამაშისთვის.
   ჩატვირთვა <head>-ში storage.js-ის შემდეგ, defer-ის გარეშე (რომ განლაგება არ „გადახტეს“):
     <script src="js/teacher-frame.js" data-required></script>  - კაბინეტის გვერდი: მხოლოდ მასწავლებელს
     <script src="js/teacher-frame.js"></script>                - თამაში: ანგარიშის გარეშეც იხსნება, მენიუს გარეშე
   HTML: <nav class="ex-nav" id="tcNav" data-active="lessons" aria-label="მენიუ"></nav>
   <html data-cabinet> = შესულია მასწავლებელი. სტილი - css/exam.css (.ex-*) და css/cabinet.css (.tc-*).
   js/drawer.js (ტელეფონის ბურგერი) - ამ ფაილამდე. ახალი გვერდი → ერთი ჩანაწერი MENU-ში + ფერი .ex-link--t-<id> (css/cabinet.css)
   და .dr-link--<ხატულა> (css/drawer.css).
   ========================================================== */
(function () {
  "use strict";

  const store = window.IMS_STORE;
  const root = document.documentElement;
  const required = document.currentScript.hasAttribute("data-required");
  const profile = store.loadProfile();
  const isTeacher = Boolean(profile && profile.role === "teacher");
  const MAX_TESTS = 40;
  const LOGOUT_TEXT = "კლასები, დავალებები და ტესტები შენახულია - დაბრუნებისას ისევ შეხვალ შენი ელფოსტით.";

  root.toggleAttribute("data-cabinet", isTeacher);
  if (required && !isTeacher) store.redirect(profile ? store.homeUrl() : store.URLS.login);

  const MENU = [
    { id: "home", icon: "teacher", text: "მთავარი", href: "teacher.html" },
    { id: "lessons", icon: "course", text: "გაკვეთილები", href: "teacher-lessons.html" },
    { id: "activities", icon: "games", text: "აქტივობები", href: "teacher-activities.html" },
    { id: "tests", icon: "test", text: "ტესტის შედგენა", href: "teacher-tests.html" },
    { id: "classes", icon: "class", text: "ჩემი კლასები", href: "teacher-classes.html" },
    { id: "tasks", icon: "days", text: "დავალებები", href: "teacher-tasks.html" },
  ];

  /* ---------- მასწავლებლის ჩანაწერები: ბოლო თემა და შენახული ტესტები ---------- */

  function load() {
    const all = store.readJSON(store.KEYS.teacher, {});
    const mine = (all && all[profile.email]) || {};
    return {
      scope: mine.scope && typeof mine.scope === "object" ? mine.scope : {},
      tests: Array.isArray(mine.tests) ? mine.tests.filter((t) => t && typeof t.id === "string" && Array.isArray(t.items)) : [],
    };
  }

  function save(change) {
    const all = store.readJSON(store.KEYS.teacher, {}) || {};
    const mine = load();
    change(mine);
    mine.tests = mine.tests.slice(-MAX_TESTS);
    all[profile.email] = mine;
    return store.writeJSON(store.KEYS.teacher, all);
  }

  /* ---------- კურსები და არჩეული თემა ---------- */

  /** კურსები, სადაც მასალა უკვე არის (XI და XII კლასს ჯერ თითო საცდელი გაკვეთილი აქვს). */
  const courses = () => window.IMS_DATA.courses.filter((c) => c.lessonCount > 1);

  /** კურსი: ?course=… → ბოლოს არჩეული → პირველი. */
  function courseId() {
    const ids = courses().map((c) => c.id);
    const asked = new URLSearchParams(window.location.search).get("course");
    return [asked, load().scope.course].find((id) => ids.includes(id)) || ids[0];
  }

  /** გაკვეთილი ამ კურსში: ?lesson=… → ბოლოს არჩეული → null (კურსი ჩატვირთული უნდა იყოს). */
  function lessonIn(course) {
    const asked = new URLSearchParams(window.location.search).get("lesson");
    return window.IMS_DATA.getLesson(course.id, asked) || window.IMS_DATA.getLesson(course.id, load().scope.lesson);
  }

  function setScope(course, lesson) {
    save((mine) => { mine.scope = { course: course, lesson: lesson || "" }; });
  }

  /** ბმული კაბინეტის გვერდზე პარამეტრებით: url("quiz.html", { course, lesson }). */
  const url = (page, params) => page + "?" + new URLSearchParams(params).toString();

  /** <select> კურსებით; onChange(id). */
  function fillCourses(select, value, onChange) {
    fillSelect(select, courses().map((c) => ({ value: c.id, text: c.title })), value);
    select.addEventListener("change", () => onChange(select.value));
  }

  function fillSelect(select, options, value) {
    select.replaceChildren(...options.map((o) => {
      const node = window.IMS_UTILS.createEl("option", "", o.text);
      node.value = o.value;
      node.selected = o.value === value;
      return node;
    }));
  }

  /** <select> გაკვეთილებით, თავებად დაჯგუფებული. first - პირველი პუნქტი („მთელი კურსი“) ან undefined. */
  function fillLessons(select, course, value, first) {
    const { createEl, toRoman } = window.IMS_UTILS;
    const option = (id, text) => {
      const node = createEl("option", "", text);
      node.value = id;
      node.selected = id === value;
      return node;
    };
    select.replaceChildren(...(first ? [option("", first)] : []), ...course.chapters.map((chapter) => {
      const group = createEl("optgroup");
      group.label = "თავი " + toRoman(chapter.number) + ". " + chapter.title;
      group.append(...chapter.lessons.map((l, i) => option(l.id, (i + 1) + ". " + l.title)));
      return group;
    }));
  }

  /* ---------- მენიუ ---------- */

  function buildNav(nav) {
    const { createEl, iconEl } = window.IMS_UTILS;
    const brand = createEl("a", "ex-brand");
    brand.href = store.URLS.teacher;
    const mark = createEl("img", "ex-brand__mark");
    mark.src = "icons/icon.svg";
    mark.alt = "";
    brand.append(mark, "Edubba");

    const links = createEl("div", "ex-links");
    MENU.forEach((m) => {
      const a = createEl("a", "ex-link ex-link--t-" + m.id);
      a.href = m.href;
      a.append(iconEl("ex-link__ic", m.icon), m.text);
      if (m.id === nav.dataset.active) {
        a.classList.add("ex-link--on");
        a.setAttribute("aria-current", "page");
      }
      links.append(a);
    });
    const logout = createEl("button", "ex-link ex-link--logout");
    logout.type = "button";
    logout.id = "tcLogout";
    logout.append(iconEl("ex-link__ic", "logout"), "გასვლა");
    logout.addEventListener("click", () => window.IMS_DRAWER.askLogout(LOGOUT_TEXT));
    links.append(logout);

    const who = createEl("div", "tc-who");
    const avatar = createEl("span", "ex-avatar", Array.from(profile.name.trim())[0] || "?");
    avatar.setAttribute("aria-hidden", "true");
    const text = createEl("span", "tc-who__text");
    text.append(createEl("b", "", profile.name), createEl("small", "", "მასწავლებელი"));
    who.append(avatar, text);

    nav.append(brand, who, links);
  }

  /** ტელეფონი: იგივე მენიუ ბურგერში (js/drawer.js). */
  function mountDrawer(active) {
    window.IMS_DRAWER.mount({
      title: MENU.find((m) => m.id === active).text,
      back: required ? "" : "teacher-activities.html", // საკლასო თამაშიდან
      meta: "მასწავლებელი",
      menu: MENU.map((m) => ({ icon: m.icon, text: m.text, href: m.href, on: m.id === active })),
      logoutText: LOGOUT_TEXT,
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    const nav = document.getElementById("tcNav");
    if (!isTeacher || !nav) return;
    buildNav(nav);
    mountDrawer(nav.dataset.active);
    if (required) store.bindThemeToggle(document.getElementById("themeToggle"));
    // თამაშის გვერდზე „მთავარი“ → აქტივობების სია
    const back = document.querySelector(".t-top__back");
    if (back) {
      back.href = "teacher-activities.html";
      back.lastChild.textContent = "აქტივობები";
    }
  });

  window.IMS_TEACHER = Object.freeze({
    profile, isTeacher, load, save, courses, courseId, lessonIn, setScope, url, fillCourses, fillSelect, fillLessons,
  });
})();
