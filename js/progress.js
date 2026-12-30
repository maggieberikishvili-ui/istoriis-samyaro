/* ==========================================================
   ისტორიის სამყარო - ჩემი პროგრესი (progress.html)
   ----------------------------------------------------------
   ბოლო 7 დღის შეჯამება profile.activity-დან (იწერს storage.js:
   updateProfile - XP და გაკვეთილები, recordAnswer - პასუხები),
   კურსების პროგრესი და გასამეორებელი თემები profile.mistakes-დან.
   კომპიუტერზე - ბილიკის ჩარჩო (js/side.js): „გაასწორე შეცდომები“ და „გაუზიარე
   მშობელს“ მარჯვენა სვეტშია. სტილი - css/pages.css.
   ტექსტი DOM-ში მხოლოდ textContent-ით.
   ========================================================== */

(function () {
  "use strict";

  const { createEl, iconEl, iconText, courseBadge, dayLabel } = window.IMS_UTILS; // js/utils.js
  const store = window.IMS_STORE;
  const data = window.IMS_DATA;

  const WEEK = 7;
  const WEAK_TOP = 3;
  const WEEKDAYS = ["კვ", "ორ", "სამ", "ოთხ", "ხუთ", "პარ", "შაბ"];

  if (!store.requireAuth()) return;
  const daily = store.checkDaily();
  if (!daily) return;
  const profile = daily.profile;

  const $ = (id) => document.getElementById(id);

  // მარცხენა სვეტში კურსზე დაჭერა - ამ კურსის ბილიკზე
  window.IMS_SIDE.mount({
    active: "chart",
    courses: "go",
    selected: null,
    onCourse: (id) => {
      data.selectCourse(id);
      window.location.href = data.homeUrl(id);
    },
  });

  /* ---------- თარიღები ---------- */

  /** 7 დღე (ძველიდან ახლისკენ), რომელიც back დღის წინ მთავრდება: [{ date, xp, lessons, correct, wrong }] */
  function weekEnding(back) {
    const days = [];
    for (let i = WEEK - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - back - i);
      const a = profile.activity[store.toDateKey(d)] || { xp: 0, lessons: 0, correct: 0, wrong: 0 };
      days.push({ date: d, xp: a.xp, lessons: a.lessons, correct: a.correct, wrong: a.wrong });
    }
    return days;
  }

  /** „24 - 30 დეკემბერი“; თვეების გასაყარზე - „28 დეკემბერი - 3 იანვარი“. */
  function periodLabel(from, to) {
    return (from.getMonth() === to.getMonth() ? String(from.getDate()) : dayLabel(from)) + " - " + dayLabel(to);
  }

  /* ---------- კვირის შეჯამება ---------- */

  const week = weekEnding(0);
  const period = periodLabel(week[0].date, week[WEEK - 1].date);

  const sum = (field, days) => (days || week).reduce((n, d) => n + d[field], 0);
  const totals = {
    xp: sum("xp"),
    lessons: sum("lessons"),
    correct: sum("correct"),
    wrong: sum("wrong"),
    active: week.filter((d) => d.xp > 0 || d.correct + d.wrong > 0).length,
  };
  const answered = totals.correct + totals.wrong;
  const accuracy = answered ? Math.round((totals.correct / answered) * 100) : null;

  function renderHeader() {
    const grade = data.myCourses().length ? data.getCourse(data.myCourseId()) : null;
    $("reportWho").textContent = profile.name + (grade ? " · " + (grade.short ? grade.short[0] : grade.title) : "");
    $("reportName").textContent = profile.name;
    $("reportStreak").replaceChildren(window.IMS_ICONS.el("streak"), " " + profile.streak + " დღე ზედიზედ");
    $("reportXp").replaceChildren(window.IMS_ICONS.el("xp"), " სულ " + profile.xp + " XP");
    $("reportPeriod").textContent = period;
  }

  function statItem(icon, value, label, mod) {
    const li = createEl("li", "pg-stat pg-stat--" + mod);
    const body = createEl("span");
    body.append(createEl("span", "pg-stat__value", value), createEl("span", "pg-stat__label", label));
    li.append(iconEl("pg-ico", icon), body);
    return li;
  }

  function renderWeek() {
    $("weekStats").replaceChildren(
      statItem("days", totals.active + " / " + WEEK, "აქტიური დღე", "days"),
      statItem("course", String(totals.lessons), "ახალი გაკვეთილი", "lessons"),
      statItem("xp", "+" + totals.xp, "XP", "xp"),
      statItem("check", accuracy === null ? "-" : accuracy + "%", "სწორი პასუხი", "accuracy")
    );

    // შედარება - მხოლოდ სასიხარულო: როცა ეს კვირა წინაზე უკეთესია
    const before = sum("xp", weekEnding(WEEK));
    $("weekBetter").hidden = !(before > 0 && totals.xp > before);
    $("weekBetterXp").textContent = "+" + (totals.xp - before) + " XP";

    const max = Math.max(1, ...week.map((d) => d.xp));
    $("weekChart").setAttribute("aria-label", "XP დღეების მიხედვით: " +
      week.map((d) => WEEKDAYS[d.date.getDay()] + " " + d.xp).join(", "));
    $("weekChart").replaceChildren(...week.map((d, i) => {
      const today = i === WEEK - 1;
      const day = createEl("div", "pg-day" + (today ? " is-today" : ""));
      const col = createEl("div", "pg-day__col");
      const bar = createEl("div", "pg-day__bar");
      bar.style.setProperty("--h", Math.round(d.xp / max * 100) + "%");
      col.append(bar);
      day.append(
        createEl("span", "", d.xp ? String(d.xp) : ""),
        col,
        createEl("span", "pg-day__name", today ? "დღეს" : WEEKDAYS[d.date.getDay()])
      );
      return day;
    }));
  }

  /* ---------- კურსები ---------- */

  const mine = data.myCourses();

  /** ჩემი კლასის საგანი - კლასის გარეშე („საქართველოს ისტორია“), სხვა კლასის კურსი - სრულად. */
  function courseName(course) {
    return course.short && mine.includes(course) ? course.title.split(" · ").pop() : course.title;
  }

  function renderCourses() {
    const done = profile.completedLessons;
    const rows = data.courses
      .map((course) => ({
        course: course,
        completed: Math.min(done.filter((id) => id.indexOf(course.lessonPrefix) === 0).length, course.lessonCount),
      }))
      .filter((r) => r.completed > 0);

    // კომპიუტერზე ჩემი კურსების რიცხვები მარცხენა სვეტშია - სექცია რჩება, თუ სხვა კლასშიც არის პროგრესი
    $("coursesSection").hidden = rows.length === 0;
    $("coursesSection").classList.toggle("pg-narrow", rows.every((r) => mine.includes(r.course)));
    $("courseRows").replaceChildren(...rows.map((r) => {
      const li = createEl("li", "pg-course");
      li.dataset.color = r.course.color;
      const row = createEl("div", "pg-course__row");
      row.append(
        createEl("span", "", courseName(r.course)),
        createEl("span", "pg-course__count", r.completed + " / " + r.course.lessonCount)
      );
      const bar = createEl("div", "pg-bar");
      const fill = createEl("span");
      fill.style.setProperty("--progress", Math.round(r.completed / Math.max(r.course.lessonCount, 1) * 100) + "%");
      bar.setAttribute("aria-hidden", "true");
      bar.append(fill);
      const body = createEl("div", "pg-body");
      body.append(row, bar);
      li.append(courseBadge("pg-course__badge", r.course), body);
      return li;
    }));
  }

  /* ---------- გასამეორებელი თემები ---------- */

  let weakTopics = [];

  function renderWeak() {
    const counts = new Map();    // "კურსი|გაკვეთილი" → შეცდომები
    const byCourse = new Map();  // კურსი → შეცდომები
    profile.mistakes.forEach((m) => {
      if (!data.findStep(m.c, m.l, m.i, m.q)) return;
      const key = m.c + "|" + m.l;
      counts.set(key, (counts.get(key) || 0) + 1);
      byCourse.set(m.c, (byCourse.get(m.c) || 0) + 1);
    });

    weakTopics = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, WEAK_TOP)
      .map(([key, n]) => {
        const [courseId, lessonId] = key.split("|");
        const course = data.getCourse(courseId);
        const lesson = data.getLesson(courseId, lessonId);
        return { course: course, lesson: lesson, count: n };
      });

    renderFix(byCourse);
    const list = $("weakList");
    if (weakTopics.length === 0) {
      list.replaceChildren(createEl("li", "pg-ok", "გასამეორებელი შეცდომები არ არის - ყოჩაღ!"));
      return;
    }
    list.replaceChildren(...weakTopics.map((t) => {
      const li = createEl("li");
      const a = createEl("a", "pg-weak");
      a.href = window.IMS_SIDE.lessonUrl(t.course.id, t.lesson.id);
      const meta = createEl("span", "pg-meta");
      meta.append(createEl("strong", "pg-weak__count", t.count + " შეცდომა"));
      if (mine.length > 1 || !mine.includes(t.course)) meta.append(" · " + courseName(t.course));
      const body = createEl("span", "pg-body");
      body.append(createEl("span", "pg-name", t.lesson.title), meta);
      a.append(body, iconEl("pg-go", "next"));
      li.append(a);
      return li;
    }));
  }

  /** „გაასწორე შეცდომები“: მიმდინარე კურსის; თუ იქ არ არის - სადაც ყველაზე მეტია. */
  function renderFix(byCourse) {
    const current = data.myCourseId();
    const id = byCourse.has(current) ? current
      : Array.from(byCourse.keys()).sort((a, b) => byCourse.get(b) - byCourse.get(a))[0];
    $("fixCard").hidden = !id;
    if (!id) return;
    $("fixCard").href = window.IMS_SIDE.modeUrl("mistakes", id);
    $("fixMeta").textContent = byCourse.get(id) + " კითხვა · " +
      (byCourse.size > 1 ? courseName(data.getCourse(id)) : "სიცოცხლე არ აკლდება");
  }

  /* ---------- გაზიარება (ტელეფონზე - Messenger, Viber…; კომპიუტერზე - კოპირება) ---------- */

  function shareText() {
    const lines = [
      "📊 " + profile.name + " - Edubba", // ემოჯი: გასაზიარებელი ტექსტი
      period + ":",
      "• აქტიური დღე: " + totals.active + " / " + WEEK,
      "• ახალი გაკვეთილი: " + totals.lessons,
      "• XP: +" + totals.xp + (accuracy === null ? "" : " · სწორი პასუხი: " + accuracy + "%"),
      "• 🔥 " + profile.streak + " დღე ზედიზედ", // ემოჯი
    ];
    if (weakTopics.length) {
      lines.push("გასამეორებელი: " + weakTopics.map((t) => t.lesson.title).join("; "));
    }
    return lines.join("\n");
  }

  function bindShare() {
    const btn = $("shareBtn");
    const status = $("shareStatus");
    btn.addEventListener("click", async () => {
      const text = shareText();
      status.textContent = "";
      try {
        if (navigator.share) {
          await navigator.share({ title: "სწავლის შეჯამება", text: text });
          return;
        }
        await navigator.clipboard.writeText(text);
        iconText(status, "tick", "ტექსტი დაკოპირდა - ჩასვი მესიჯში.");
      } catch (e) {
        if (e && e.name === "AbortError") return; // მომხმარებელმა გააუქმა
        // ბრაუზერმა კოპირება არ დაუშვა - ტექსტს ვაჩენთ მონიშნულს, ხელით დასაკოპირებლად
        const box = $("shareText");
        box.value = text;
        box.hidden = false;
        box.focus();
        box.select();
        status.textContent = "დააკოპირე ქვემოთ მონიშნული ტექსტი და ჩასვი მესიჯში.";
      }
    });
  }

  /* ---------- ინიციალიზაცია ---------- */

  store.bindThemeToggle($("themeToggle"));
  renderHeader();

  // ახალი მოსწავლე: ციფრების ნაცვლად - პირველი გაკვეთილი
  const isNew = profile.completedLessons.length === 0 && Object.keys(profile.activity).length === 0;
  $("report").hidden = isNew;
  $("reportEmpty").hidden = !isNew;
  $("shareCard").hidden = isNew; // კომპიუტერზე ეს ბარათი მარჯვენა სვეტშია, #report-ის გარეთ
  $("reportStreak").hidden = isNew;
  $("reportXp").hidden = isNew;
  if (isNew) {
    window.IMS_SIDE.linkNextLesson($("reportEmptyLink"));
    window.IMS_SIDE.ready();
    return;
  }

  renderWeek();
  renderCourses();
  bindShare();

  // სუსტი თემებისთვის საჭიროა იმ კლასების მასალა, სადაც შეცდომებია
  const courseIds = Array.from(new Set(profile.mistakes.map((m) => m.c))).filter((id) => data.getCourse(id));
  data.load(courseIds).then(renderWeak, data.showLoadError).then(window.IMS_SIDE.ready);
})();
