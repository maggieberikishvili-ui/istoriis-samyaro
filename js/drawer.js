/* ==========================================================
   Edubba - ტელეფონის მენიუ „ბურგერი“ (window.IMS_DRAWER, სტილი - css/drawer.css)
   ----------------------------------------------------------
   ერთი ზედა ზოლი (☰, გვერდის სახელი, მოსწავლეს - სიცოცხლე) და მარცხნიდან გამოსული მენიუ სამივე
   პროფილისთვის. ქვედა ჩანართები აღარ არის (ავტორის არჩევანი, brand/ui-drafts/student-phone/, ვარიანტი 1).
   ჩატვირთვა <head>-ში storage.js-ის შემდეგ, defer-ის გარეშე (რომ გვერდი არ „გადახტეს“):
     <script src="js/drawer.js" data-for="student exam" data-max="759"></script>
       data-for - ვის აქვს ბურგერი ამ გვერდზე: student, exam, teacher; data-max - რა სიგანემდე (px)
   <html data-drawer> = ბურგერი ჩართულია; ამ დროს გვერდის ფართო მენიუ და „დაფაზე“ ბმული CSS-ით იმალება.
   ვინ ავსებს: მოსწავლე - js/side.js, აბიტურიენტის კაბინეტი - js/exam.js, მასწავლებელი - js/teacher-frame.js,
   გზამკვლევი - js/exam-guide.js. ტექსტი DOM-ში მხოლოდ textContent-ით.
   ========================================================== */
(function () {
  "use strict";

  const store = window.IMS_STORE;
  const root = document.documentElement;
  const script = document.currentScript;
  const narrow = window.matchMedia("(max-width: " + Number(script.dataset.max) + "px)");
  const home = store.homeUrl();
  const kind = !store.loadProfile() ? "" : home === store.URLS.teacher ? "teacher" : home === store.URLS.exam ? "exam" : "student";
  const allowed = script.dataset.for.split(" ").includes(kind);

  const apply = () => root.toggleAttribute("data-drawer", allowed && narrow.matches);
  apply();

  /** აბიტურიენტის მენიუ - იგივე პუნქტები, რაც exam.html-ის მარცხენა სვეტშია (ამას ტესტი ამოწმებს). */
  function examMenu(active, courseId, counts) {
    const c = counts || {};
    return [
      { icon: "path", text: "პროგრამის თემები", href: store.URLS.exam },
      { icon: "redo", text: "შეცდომები", href: store.URLS.lesson + "?" + new URLSearchParams({ mode: "mistakes", course: courseId }).toString(),
        count: c.mistakes, hidden: !c.mistakes },
      { icon: "class", text: "ჩემი კლასი", href: "my-class.html", count: c.tasks, alert: true },
      { icon: "scroll", text: "რვეული და პასუხები", href: "notebook.html" },
      { icon: "guide", text: "გამოცდის გზამკვლევი", href: "exam-guide.html" },
      { icon: "chart", text: "ჩემი პროგრესი", href: "progress.html" },
    ].map((m) => Object.assign(m, { on: m.icon === active }));
  }

  /** „გახვალ ანგარიშიდან?“ - ერთი ფანჯარა ყველა მენიუსთვის. */
  function askLogout(text) {
    const guest = (store.loadProfile() || {}).isGuest;
    window.IMS_UTILS.confirmAction({
      title: "გახვალ ანგარიშიდან?",
      text: text || (guest
        ? "სტუმრის პროგრესი ამ ბრაუზერში დარჩება - დაბრუნდები „სტუმრად შესვლით“."
        : "პროგრესი შენახულია - დაბრუნებისას ისევ შეხვალ შენი ელფოსტით."),
      ok: "დიახ, გავალ",
      cancel: "არა",
    }).then((ok) => { if (ok) store.logout(); });
  }

  /* ==========================================================
     mount(view) - ზოლი და მენიუ; აბრუნებს { update(ნაწილი) }
     ----------------------------------------------------------
       title, sub  - ზოლის წარწერა (sub - პატარა მეორე ხაზი, მაგ. საგანი)
       back        - წარწერა დასაბრუნებელი ბმულია (საკლასო თამაშიდან - „აქტივობები“)
       meta        - სახელის ქვეშ მენიუში: „მე-8 კლასი · 6 / 78 გაკვეთილი“
       menu        - [{ icon, text, href, on, count, badge, alert, hidden }]; alert - რიცხვი წითლად და წერტილი ☰-ზე
       hearts      - მოსწავლეს: „4“ (ზოლში) ან null; stats - [{ icon, text }]; refill - აღდგენის მისამართი ან null
       courses     - [{ course, title, meta, percent, on }] მხოლოდ თუ 2+ საგანია; onCourse(id)
       onGrade     - „კლასის შეცვლა“ (ან null); logoutText - გასვლის ფანჯრის ტექსტი
     ========================================================== */
  function mount(view) {
    if (!allowed) return { update() {} };
    const { createEl, iconEl } = window.IMS_UTILS;
    const icons = window.IMS_ICONS;
    const state = Object.assign({}, view);

    const button = (cls, icon, label) => {
      const node = createEl("button", cls);
      node.type = "button";
      node.setAttribute("aria-label", label);
      node.append(icons.el(icon));
      return node;
    };

    /* ---------- ზედა ზოლი ---------- */
    const bar = createEl("header", "dr-top skin");
    const burger = button("dr-btn dr-top__burger", "menu", "მენიუ");
    burger.setAttribute("aria-haspopup", "dialog");
    const dot = createEl("span", "dr-top__dot");
    burger.append(dot);
    const title = createEl("p", "dr-top__title");
    const hearts = button("dr-top__hearts", "heart", "სიცოცხლე");
    const heartsText = createEl("b");
    hearts.append(heartsText);
    bar.append(burger, title, hearts);

    /* ---------- მენიუ: <dialog> თვითონ იჭერს ფოკუსს, Esc-სა და ფონს ---------- */
    const panel = createEl("dialog", "dr skin");
    panel.setAttribute("aria-label", "მენიუ");
    const head = createEl("div", "dr__head");
    const stats = createEl("div", "dr__stats");
    const courses = createEl("div", "dr__courses");
    courses.setAttribute("role", "group");
    courses.setAttribute("aria-label", "საგანი");
    const nav = createEl("nav", "dr__nav");
    nav.setAttribute("aria-label", "მენიუ");
    const foot = createEl("div", "dr__foot");
    panel.append(head, stats, courses, nav, foot);

    const close = () => { if (panel.open) panel.close(); };
    const open = () => {
      if (panel.open) return;
      panel.showModal();
      panel.scrollTop = 0;
    };
    burger.addEventListener("click", open);
    hearts.addEventListener("click", open);
    panel.addEventListener("click", (e) => {
      const link = e.target.closest("a");
      if (e.target !== panel && !link) return;
      // გახსნილი გვერდის პუნქტი - უბრალოდ დაიხუროს და თავში ავიდეს
      if (link && link.getAttribute("aria-current") === "page") {
        e.preventDefault();
        window.scrollTo({ top: 0 });
      }
      close();
    });
    narrow.addEventListener("change", () => { apply(); close(); });

    /* ---------- თავი და ბოლო: ერთხელ ---------- */
    const avatar = createEl("span", "dr__avatar");
    avatar.setAttribute("aria-hidden", "true");
    const who = createEl("span", "dr__who");
    const name = createEl("b");
    const meta = createEl("small");
    who.append(name, meta);
    const x = button("dr-btn", "close", "მენიუს დახურვა");
    x.addEventListener("click", close);
    head.append(avatar, who, x);

    const row = (cls, icon, text) => {
      const node = createEl("button", "dr__row" + cls);
      node.type = "button";
      node.append(icons.el(icon), text);
      return node;
    };
    const night = createEl("div", "dr__row");
    const nightText = createEl("span", "", "ღამის რეჟიმი");
    nightText.id = "drawerNight";
    const theme = createEl("button", "theme-switch");
    theme.type = "button";
    theme.setAttribute("role", "switch");
    theme.setAttribute("aria-labelledby", "drawerNight");
    theme.append(icons.el("day", "theme-switch__day"), icons.el("night", "theme-switch__night"));
    night.append(icons.el("night"), nightText, theme);
    foot.append(night);
    if (state.onGrade) {
      const grade = row(" dr__row--grade", "student", "კლასის შეცვლა");
      grade.addEventListener("click", () => { close(); state.onGrade(); });
      foot.append(grade);
    }
    const install = row(" dr__row--install", "install", "აპის დაყენება");
    install.hidden = true;
    let installState = "";
    store.onInstallStateChange((next) => {
      installState = next;
      install.hidden = next !== "available" && next !== "ios";
    });
    install.addEventListener("click", () => {
      close();
      if (installState === "available") { store.promptInstall(); return; }
      window.IMS_UTILS.confirmAction({
        title: "აპის დაყენება",
        text: "Safari-ში დააჭირე „გაზიარებას“ და აირჩიე „მთავარ ეკრანზე დამატება“.",
        ok: "გასაგებია",
        cancel: "დახურვა",
        danger: false,
      });
    });
    const logout = row(" dr__row--out", "logout", "გასვლა");
    logout.addEventListener("click", () => { close(); askLogout(state.logoutText); });
    foot.append(install, logout);

    /* ---------- შიგთავსი: ყოველ განახლებაზე თავიდან ---------- */

    function navLink(m) {
      const a = createEl("a", "dr-link dr-link--" + m.icon + (m.on ? " is-on" : ""));
      a.href = m.href;
      if (m.on) {
        // „გახსნილია“ მხოლოდ მაშინ, თუ ზუსტად ეს გვერდია (საკლასო თამაშიდან „აქტივობებზე“ გადასვლა უნდა შეიძლებოდეს)
        a.setAttribute("aria-current", new URL(a.href).pathname === window.location.pathname ? "page" : "true");
      }
      a.append(iconEl("dr-link__icon", m.icon), createEl("span", "dr-link__text", m.text));
      if (m.badge) a.append(createEl("span", "dr-link__badge", m.badge));
      else if (m.count) a.append(createEl("span", "dr-link__count" + (m.alert ? " is-alert" : ""), String(m.count)));
      return a;
    }

    function courseButton(c) {
      const node = createEl("button", "dr-course");
      node.type = "button";
      node.setAttribute("aria-pressed", String(c.on));
      const text = createEl("span", "dr-course__text");
      text.append(createEl("b", "", c.title), createEl("small", "", c.meta));
      node.append(window.IMS_UTILS.courseBadge("dr-course__badge", c.course), text);
      node.addEventListener("click", () => { close(); state.onCourse(c.course.id); });
      return node;
    }

    function render() {
      const profile = store.loadProfile();
      if (!profile) return;
      const items = state.menu.filter((m) => !m.hidden);

      title.replaceChildren(createEl("b", "", state.title));
      if (state.back) {
        const back = createEl("a");
        back.href = state.back;
        back.append(icons.el("back"), ...title.childNodes);
        title.append(back);
      }
      if (state.sub) title.append(createEl("small", "", state.sub));
      hearts.hidden = !state.hearts;
      heartsText.textContent = state.hearts || "";
      dot.hidden = !items.some((m) => m.badge || (m.alert && m.count));

      name.textContent = profile.name;
      avatar.textContent = Array.from(profile.name.trim())[0] || "?";
      meta.textContent = state.meta || "";

      stats.hidden = !(state.stats && state.stats.length);
      stats.replaceChildren(...(state.stats || []).map((s) => {
        const node = createEl("span", "dr__stat");
        node.append(icons.el(s.icon), s.text);
        return node;
      }));
      if (state.refill) {
        const refill = createEl("a", "dr__refill", "აღდგენა");
        refill.href = state.refill;
        refill.title = "გაიარე 3 კითხვა და აღიდგინე 1 სიცოცხლე";
        stats.append(refill);
      }

      const list = state.courses || [];
      courses.hidden = list.length < 2;
      courses.replaceChildren(...(list.length < 2 ? [] : list.map(courseButton)));
      nav.replaceChildren(...items.map(navLink));
    }

    render();
    document.body.prepend(bar);
    document.body.append(panel);
    store.bindThemeToggle(theme);

    return {
      update(part) {
        Object.assign(state, part);
        render();
      },
    };
  }

  window.IMS_DRAWER = Object.freeze({ kind, allowed, mount, examMenu, askLogout });
})();
