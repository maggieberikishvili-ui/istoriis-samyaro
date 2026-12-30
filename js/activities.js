/* ==========================================================
   ისტორიის სამყარო - მასწავლებლის აქტივობების სია
   ----------------------------------------------------------
   ერთი ადგილი ყველა საკლასო აქტივობისთვის. ჩანართები ყველა
   მასწავლებლის გვერდზე აქედან იწყობა:
     <nav class="t-activities" data-activities="<მიმდინარე id>"></nav>
   ბარათები - teacher-activities.html (js/teacher-activities.js).
   ახალი აქტივობა = ერთი ჩანაწერი ACTIVITIES-ში (+ მისი გვერდი).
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

  window.IMS_ACTIVITIES = Object.freeze({ list: ACTIVITIES, url: url });
})();
