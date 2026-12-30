/* ==========================================================
   ისტორიის სამყარო - მასწავლებლის აქტივობების სია
   ----------------------------------------------------------
   ერთი ადგილი ყველა საკლასო აქტივობისთვის. ჩანართები ყველა
   მასწავლებლის გვერდზე აქედან იწყობა:
     <nav class="t-activities" data-activities="<მიმდინარე id>"></nav>
   ბარათები - teacher-activities.html (js/teacher-activities.js).
   ახალი აქტივობა = ერთი ჩანაწერი ACTIVITIES-ში (+ მისი გვერდი).
   მოსწავლის თამაშები (games.html) - STUDENT_GAMES: მასწავლებელს იგივე თამაშები ეხსნება
   ბარათებით, ჩანართებში არ ჩანს. მოსწავლის ახალი თამაში → ჩანაწერი აქაც.
   ჩატვირთვა: <script src="js/activities.js" defer></script>
   ========================================================== */

(function () {
  "use strict";

  // icon - js/icons.js; needs: "chapter" = კაბინეტიდან გახსნისას ირჩევს მთელ თავს (ერთ გაკვეთილში მასალა ცოტაა)
  const ACTIVITIES = [
    { id: "quiz", icon: "exam", title: "გუნდური ვიქტორინა", href: "quiz.html",
      text: "კითხვა ეკრანზე ჩანს, გუნდები პასუხობენ, ქულას ერთი დაჭერით უწერ.",
      facts: ["2-4 გუნდი", "10-30 კითხვა", "დროის ლიმიტით ან მის გარეშე"] },
    { id: "decide", icon: "map", title: "ისტორიული არჩევანი", href: "decide.html",
      text: "კლასი სახელმწიფოს მართავს და გადაწყვეტილებებს კენჭისყრით იღებს. ბოლოს ადარებთ, რა მოხდა სინამდვილეში.",
      facts: ["მთელი კლასი", "მსჯელობა და კენჭისყრა"] },
    { id: "whoami", icon: "mask", title: "ვინ ვარ მე?", href: "whoami.html",
      text: "გმირს, ადგილს ან ნივთს მინიშნებებით გამოიცნობთ: რაც უფრო ადრე, მით მეტი ქულაა.",
      facts: ["გუნდებად", "4 მინიშნება თითო გმირზე"], needs: "chapter" },
    { id: "architect", icon: "bricks", title: "დროის ხაზის არქიტექტორი", href: "architect.html",
      text: "კლასი მოვლენებს დროის მიხედვით ალაგებს და აგურის კედელს აშენებს.",
      facts: ["გუნდებად", "თარიღები და ქრონოლოგია"], needs: "chapter" },
    { id: "detective", icon: "lens", title: "დროში მოგზაურის დეტექტივი", href: "detective.html",
      text: "დოკუმენტში ყალბი ფაქტები და ანაქრონიზმებია დამალული - კლასი მათ ერთად პოულობს.",
      facts: ["მთელი კლასი", "ყურადღებით კითხვა"], needs: "chapter" },
  ];

  // id - games.html-ის ?play=…; მასალა და მინიმუმები - js/game-pool.js (ურს მასალა არ სჭირდება)
  const STUDENT_GAMES = [
    { id: "race", icon: "timer", title: "დროსთან რბოლა", unit: "კითხვა",
      text: "60 წამში რაც შეიძლება მეტი სწორი პასუხი.", facts: ["60 წამი", "ქულა მრავლდება"] },
    { id: "memory", icon: "cards", title: "მეხსიერების ბარათები", unit: "წყვილი",
      text: "ცნება და მისი განმარტება უნდა დააწყვილო.", facts: ["6 წყვილი", "ცნებების გამეორება"] },
    { id: "timeline", icon: "bricks", title: "დროის ხაზის არქიტექტორი", unit: "მოვლენა",
      text: "მოვლენები ძველიდან ახლისკენ უნდა დაალაგო.", facts: ["3 რაუნდი", "5 აგური თითოში"] },
    { id: "who", icon: "mask", title: "ვინ ვარ მე?", unit: "გმირი",
      text: "პიროვნება, ადგილი ან ნივთი მინიშნებებით უნდა გამოიცნო.", facts: ["5 გმირი", "4 მინიშნება თითოზე"] },
    { id: "detective", icon: "doc", title: "დროში მოგზაურის დეტექტივი", unit: "საქმე",
      text: "ძველ დოკუმენტში ყალბი დეტალები უნდა იპოვო.", facts: ["3 საქმე"] },
    { id: "daily", icon: "star", title: "დღის გამოწვევა", unit: "კითხვა",
      text: "დღეს ყველა მოსწავლეს, ვინც ამ თემაზეა, ერთი და იგივე 10 კითხვა აქვს.", facts: ["10 კითხვა", "ყოველდღე ახალი"] },
    { id: "ur", icon: "ur", title: "ურის სამეფო თამაში",
      text: "4500 წლის სამაგიდო თამაში შუმერიდან: კომპიუტერთან ან ორ მოთამაშედ.", facts: ["1-2 მოთამაშე", "თემა არ სჭირდება"] },
  ];

  const cabinet = window.IMS_TEACHER; // js/teacher-frame.js
  const scope = cabinet && cabinet.isTeacher ? cabinet.load().scope : {};

  /** ჩანართების აწყობა ყველა <nav data-activities>-ში. */
  function renderTabs() {
    document.querySelectorAll("nav[data-activities]").forEach((nav) => {
      const current = nav.dataset.activities;
      nav.replaceChildren();
      ACTIVITIES.forEach((a) => {
        const link = document.createElement("a");
        link.className = "t-activity";
        // მასწავლებელს არჩეული თემა ერთი თამაშიდან მეორეში გადაჰყვება
        link.href = scope.course ? url(a, scope.course, scope.lesson) : a.href;
        link.append(window.IMS_ICONS.el(a.icon), a.title);
        if (a.id === current) link.setAttribute("aria-current", "page");
        nav.append(link);
      });
    });
  }

  renderTabs();

  /** ბმული თამაშზე არჩეული გაკვეთილით (იხ. IMS_LESSON_PICKER.fromUrl). */
  function url(activity, courseId, lessonId) {
    const params = { course: courseId };
    if (lessonId) params[activity.needs === "chapter" ? "chapterOf" : "lesson"] = lessonId;
    return activity.href + "?" + new URLSearchParams(params).toString();
  }

  /** ბმული მოსწავლის თამაშზე: მასალა - გაკვეთილის მთელი თავი, გაკვეთილის გარეშე - მთელი კლასი (js/games.js). */
  function playUrl(game, courseId, lessonId) {
    const params = { course: courseId, play: game.id };
    if (lessonId) params.chapterOf = lessonId;
    return "games.html?" + new URLSearchParams(params).toString();
  }

  window.IMS_ACTIVITIES = Object.freeze({ list: ACTIVITIES, student: STUDENT_GAMES, url: url, playUrl: playUrl });
})();
