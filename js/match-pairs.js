/* ==========================================================
   Edubba - ცნება ↔ განმარტება წყვილები გაკვეთილებიდან (window.IMS_PAIRS)
   ----------------------------------------------------------
   „მეხსიერების ბარათების“ მასალა: გაკვეთილების match ნაბიჯები. საერთოა მოსწავლის
   თამაშისთვის (js/games.js) და საკლასოსთვის (js/team-memory.js, js/teacher-activities.js).
     IMS_PAIRS.fromLessons(lessons) → [{ left, right }]
   ========================================================== */
(function () {
  "use strict";

  const MAX_LEFT = 34;            // ცნების მაქსიმალური სიგრძე (სიმბოლო)
  const MAX_RIGHT = 70;           // განმარტების მაქსიმალური სიგრძე (ბარათზე რომ დაეტიოს)

  /** ერთნაირი ცნება/განმარტება ორჯერ არ შედის. */
  function fromLessons(lessons) {
    const seenLeft = new Set();
    const seenRight = new Set();
    const pairs = [];
    lessons.forEach((l) => {
      (l.steps || []).forEach((s) => {
        if (s.type !== "match" || !Array.isArray(s.pairs)) return;
        s.pairs.forEach(([left, right]) => {
          if (typeof left !== "string" || typeof right !== "string") return;
          if (left.length > MAX_LEFT || right.length > MAX_RIGHT) return;
          if (seenLeft.has(left) || seenRight.has(right)) return;
          seenLeft.add(left);
          seenRight.add(right);
          pairs.push({ left: left, right: right });
        });
      });
    });
    return pairs;
  }

  window.IMS_PAIRS = Object.freeze({ fromLessons: fromLessons });
})();
