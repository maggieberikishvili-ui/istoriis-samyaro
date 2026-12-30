/* ==========================================================
   ისტორიის სამყარო - მასწავლებლის აქტივობების სია
   ----------------------------------------------------------
   ერთი ადგილი ყველა საკლასო აქტივობისთვის: ბარათები - teacher-activities.html
   (js/teacher-activities.js). თამაშის საწყისი ეკრანი - js/game-start.js.
   ახალი აქტივობა = ერთი ჩანაწერი ACTIVITIES-ში (+ მისი გვერდი).
   ჩატვირთვა: <script src="js/activities.js" defer></script>
   ========================================================== */

(function () {
  "use strict";

  // icon - js/icons.js; min - ამაზე ნაკლები მასალით თამაში ვერ აეწყობა; needs: "chapter" = კაბინეტიდან გახსნისას ირჩევს მთელ თავს (ერთ გაკვეთილში მასალა ცოტაა)
  const ACTIVITIES = [
    { id: "quiz", icon: "exam", title: "გუნდური ვიქტორინა", href: "quiz.html",
      text: "კითხვა ეკრანზე ჩანს, გუნდები პასუხობენ, ქულას ერთი დაჭერით უწერ.",
      facts: ["2-4 გუნდი", "10-30 კითხვა", "დროის ლიმიტით ან მის გარეშე"], min: 1 },
    { id: "race", icon: "timer", title: "დროსთან რბოლა", href: "team-race.html",
      text: "გუნდები რიგრიგობით თამაშობენ: ვინ უპასუხებს მეტ კითხვას, სანამ დრო ამოიწურება.",
      facts: ["2-4 გუნდი", "30-90 წამი გუნდზე"], needs: "chapter", min: 12 },
    { id: "memory", icon: "cards", title: "მეხსიერების ბარათები", href: "team-memory.html",
      text: "გუნდები დახურულ ბარათებში ცნებას და მის განმარტებას ეძებენ. წყვილი - ერთი ქულა.",
      facts: ["2-4 გუნდი", "6-10 წყვილი"], needs: "chapter", min: 6 },
    { id: "decide", icon: "map", title: "ისტორიული არჩევანი", href: "decide.html",
      text: "კლასი სახელმწიფოს მართავს და გადაწყვეტილებებს კენჭისყრით იღებს. ბოლოს ადარებთ, რა მოხდა სინამდვილეში.",
      facts: ["მთელი კლასი", "მსჯელობა და კენჭისყრა"], min: 1 },
    { id: "whoami", icon: "mask", title: "ვინ ვარ მე?", href: "whoami.html",
      text: "გმირს, ადგილს ან ნივთს მინიშნებებით გამოიცნობთ: პირველი რთულია, ბოლო - ადვილი.",
      facts: ["მთელი კლასი", "4 მინიშნება თითო გმირზე"], needs: "chapter", min: 4 },
    { id: "architect", icon: "bricks", title: "დროის ხაზის არქიტექტორი", href: "architect.html",
      text: "კლასი მოვლენებს დროის მიხედვით ალაგებს და აგურის კედელს აშენებს.",
      facts: ["მთელი კლასი", "თარიღები და ქრონოლოგია"], needs: "chapter", min: 5 },
    { id: "detective", icon: "lens", title: "დროში მოგზაურის დეტექტივი", href: "detective.html",
      text: "დოკუმენტში ყალბი ფაქტები და ანაქრონიზმებია დამალული - კლასი მათ ერთად პოულობს.",
      facts: ["მთელი კლასი", "ყურადღებით კითხვა"], needs: "chapter", min: 1 },
  ];

  /** ბმული თამაშზე არჩეული გაკვეთილით (იხ. IMS_LESSON_PICKER.fromUrl). */
  function url(activity, courseId, lessonId) {
    const params = { course: courseId };
    if (lessonId) params[activity.needs === "chapter" ? "chapterOf" : "lesson"] = lessonId;
    return activity.href + "?" + new URLSearchParams(params).toString();
  }

  window.IMS_ACTIVITIES = Object.freeze({ list: ACTIVITIES, get: (id) => ACTIVITIES.find((a) => a.id === id), url: url });
})();
