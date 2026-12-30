/* ==========================================================
   ისტორიის სამყარო - თავის შემაჯამებელი გამოცდა („კარიბჭე“)
   ----------------------------------------------------------
   - ბილიკზე, თავის ბოლო გაკვეთილის შემდეგ - იშთარის კარიბჭე
     (assets/images/gate-<locked|ready|passed>.svg, ხატავს tools/make-gate.py)
   - იხსნება, როცა თავის ყველა გაკვეთილი გავლილია (ავტორის რეჟიმში - ყოველთვის)
   - კითხვები ავტომატურად: თავის გაკვეთილების კითხვებიდან, თანაბრად
     ყველა გაკვეთილიდან (SIZE ცალი); ახალი მასალა არ სჭირდება
   - ჩაბარება ≥ 50%; ბეჭედი: ბრინჯაო 50+, ვერცხლი 70+, ოქრო 90+
   - შედეგი: profile.chapterTests = { "<თავის id>": საუკეთესო % } - არასოდეს ჩამოდის
   - გამოცდა: lesson.html?mode=test&course=…&chapter=… (js/lesson.js)
   - ერთი წესი ორივე გვერდისთვის (dashboard.js, lesson.js) - მხოლოდ აქ

   ქვეთავის შეჯამება („ლომი“, IMS_CHAPTER_TEST.section):
   - ბილიკზე, ქვეთავის ბოლო გაკვეთილის შემდეგ - საპროცესიო გზის ლომი
     (assets/images/section-lion.svg); მხოლოდ თავებში, სადაც 2+ ქვეთავია
   - SECTION_SIZE კითხვა ქვეთავის გაკვეთილებიდან; ჩაბარება ≥ PASS, ბეჭდები არ აქვს
   - შედეგი: profile.sectionTests = { "<ქვეთავის id>": საუკეთესო % }
   - lesson.html?mode=test&course=…&section=…
   ========================================================== */

(function () {
  "use strict";

  const SIZE = 20;          // კითხვების რაოდენობა
  const SIZE_DEFAULT = SIZE;
  const MIN_LESSONS = 4;    // ნაკლებგაკვეთილიან თავს კარიბჭე არ აქვს
  const PASS = 50;          // ჩაბარების ზღვარი (%)
  const XP_FIRST = 50;      // პირველი ჩაბარება
  const XP_UPGRADE = 15;    // ბეჭდის გაუმჯობესება
  const XP_REPEAT = 5;      // განმეორებითი გავლა
  const SECTION_SIZE = 8;        // ქვეთავის შეჯამების კითხვები
  const SECTION_MIN_LESSONS = 2;
  const SECTION_XP_FIRST = 15;   // პირველი ჩაბარება
  const SECTION_XP_REPEAT = 3;   // განმეორებითი ჩაბარება
  const TYPES = ["choice", "truefalse", "fill", "match"];

  const SEALS = [
    { id: "gold", min: 90, label: "ოქროს ბეჭედი", until: "ოქრომდე" },
    { id: "silver", min: 70, label: "ვერცხლის ბეჭედი", until: "ვერცხლამდე" },
    { id: "bronze", min: PASS, label: "ბრინჯაოს ბეჭედი", until: "ბრინჯაომდე" },
  ];

  /** ბეჭედი პროცენტით ({ id, label }) ან null (ვერ ჩააბარა). */
  function seal(pct) {
    return SEALS.find((s) => pct >= s.min) || null;
  }

  /** შემდეგი ბეჭედი (უფრო მაღალი) ან null - ოქროზე. */
  function nextSeal(pct) {
    return SEALS.slice().reverse().find((s) => pct < s.min) || null;
  }

  /**
   * წარწერა კარიბჭის ქვეშ - ყოველთვის შემდეგი მიზანი:
   * ჯერ არ უცდია → კითხვები, დრო, XP; ვერ ჩააბარა → რამდენია საჭირო;
   * ბრინჯაო/ვერცხლი → რამდენია შემდეგ ბეჭედამდე; ოქრო → მხოლოდ შედეგი
   */
  function goal(pct) {
    if (pct === null) return SIZE + " კითხვა · ~10 წთ · +" + XP_FIRST + " XP";
    const got = seal(pct);
    if (!got) return "ბოლო ცდა: " + pct + "% · ჩასაბარებლად საჭიროა " + PASS + "%";
    const next = nextSeal(pct);
    return got.label + " · " + pct + "%" + (next ? " · " + next.until + " " + next.min + "%" : "");
  }

  function questionsOf(lesson) {
    return (lesson.steps || []).map((step, index) => ({ step, index }))
      .filter((item) => TYPES.includes(item.step.type) && !item.step.ref); // ref - დოკუმენტის/რუკის გარეშე აზრი არ აქვს
  }

  /** აქვს თუ არა თავს კარიბჭე. */
  function hasTest(chapter) {
    return Boolean(chapter) && chapter.lessons.length >= MIN_LESSONS &&
      chapter.lessons.some((l) => questionsOf(l).length > 0);
  }

  /** საუკეთესო შედეგი (%) ან null. */
  function best(profile, chapterId) {
    const v = profile && profile.chapterTests ? profile.chapterTests[chapterId] : undefined;
    return typeof v === "number" ? v : null;
  }

  /** "locked" | "ready" | "passed" */
  function status(profile, chapter, author) {
    const pct = best(profile, chapter.id);
    if (pct !== null && pct >= PASS) return "passed";
    const done = new Set(profile.completedLessons);
    return author || chapter.lessons.every((l) => done.has(l.id)) ? "ready" : "locked";
  }

  /**
   * გამოცდის კითხვები: თითო გაკვეთილიდან რიგრიგობით (შემთხვევითი წესრიგით),
   * სანამ size არ შეივსება - ასე მთელი თავი (ან ქვეთავი) თანაბრად ფარდება.
   * group - თავი ან ქვეთავი (ორივეს აქვს lessons). აბრუნებს [{ step, lessonId, index }].
   */
  function buildSteps(group, shuffle, size) {
    const SIZE = size || SIZE_DEFAULT;
    const pools = group.lessons.map((l) => shuffle(questionsOf(l)).map((q) => ({ step: q.step, lessonId: l.id, index: q.index })));
    const picked = [];
    let round = 0;
    while (picked.length < SIZE && pools.some((p) => p.length > round)) {
      shuffle(pools.filter((p) => p.length > round)).forEach((p) => {
        if (picked.length < SIZE) picked.push(p[round]);
      });
      round += 1;
    }
    return shuffle(picked);
  }

  function gateSrc(state) {
    return "assets/images/gate-" + state + ".svg";
  }

  function url(courseId, chapterId) {
    return "lesson.html?" + new URLSearchParams({ mode: "test", course: courseId, chapter: chapterId }).toString();
  }

  /* ---------- ქვეთავის შეჯამება („ლომი“) ---------- */

  /** აქვს თუ არა ქვეთავს შეჯამება (თავში 2+ ქვეთავი, ქვეთავში 2+ გაკვეთილი კითხვებით). */
  function hasSectionTest(chapter, section) {
    return Boolean(chapter && section) && (chapter.sections || []).length >= 2 &&
      section.lessons.length >= SECTION_MIN_LESSONS &&
      section.lessons.some((l) => questionsOf(l).length > 0);
  }

  function sectionBest(profile, sectionId) {
    const v = profile && profile.sectionTests ? profile.sectionTests[sectionId] : undefined;
    return typeof v === "number" ? v : null;
  }

  /** "locked" | "ready" | "passed" */
  function sectionStatus(profile, section, author) {
    const pct = sectionBest(profile, section.id);
    if (pct !== null && pct >= PASS) return "passed";
    const done = new Set(profile.completedLessons);
    return author || section.lessons.every((l) => done.has(l.id)) ? "ready" : "locked";
  }

  /** წარწერა ლომის ქვეშ: ჯერ არ უცდია / ვერ ჩააბარა / გავლილია. */
  function sectionGoal(pct) {
    if (pct === null) return SECTION_SIZE + " კითხვა · +" + SECTION_XP_FIRST + " XP";
    if (pct < PASS) return "ბოლო ცდა: " + pct + "% · საჭიროა " + PASS + "%";
    return "გავლილია";
  }

  /** ქვეთავი და მისი თავი id-ით (კურსის ფარგლებში) ან null. */
  function findSection(course, sectionId) {
    for (const chapter of course ? course.chapters : []) {
      const section = (chapter.sections || []).find((s) => s.id === sectionId);
      if (section) return { chapter, section };
    }
    return null;
  }

  function sectionUrl(courseId, sectionId) {
    return "lesson.html?" + new URLSearchParams({ mode: "test", course: courseId, section: sectionId }).toString();
  }

  window.IMS_CHAPTER_TEST = {
    SIZE, PASS, XP_FIRST, XP_UPGRADE, XP_REPEAT,
    seal, nextSeal, goal, hasTest, best, status, buildSteps, gateSrc, url,
    section: {
      SIZE: SECTION_SIZE, XP_FIRST: SECTION_XP_FIRST, XP_REPEAT: SECTION_XP_REPEAT,
      IMAGE: "assets/images/section-lion.svg",
      has: hasSectionTest, best: sectionBest, status: sectionStatus, goal: sectionGoal,
      find: findSection, url: sectionUrl,
    },
  };
})();
