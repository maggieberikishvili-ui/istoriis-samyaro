/* ==========================================================
   Edubba - მოსწავლის თამაშების მასალა (window.IMS_GAME_POOL)
   ----------------------------------------------------------
   რომელი კითხვები, წყვილები, მოვლენები და გმირები შედის თამაშში და რამდენია საჭირო.
   საერთოა games.html-ისთვის (js/games.js, js/detective-game.js) და მასწავლებლის
   „აქტივობებისთვის“ (js/teacher-activities.js) - ბარათი და თამაში ერთნაირად ითვლის.
     IMS_GAME_POOL.MIN[id]                      - მინიმუმი, რომლითაც თამაში აეწყობა
     IMS_GAME_POOL.questions(lessons)           - choice / truefalse / fill კითხვები
     IMS_GAME_POOL.pairs(lessons)               - ცნება ↔ განმარტება
     IMS_GAME_POOL.count(id, courseId, lessons) - { n, enough }
   ========================================================== */
(function () {
  "use strict";

  const QUESTION_TYPES = ["choice", "truefalse", "fill"];
  const MAX_LEFT = 34;            // ცნების მაქსიმალური სიგრძე (სიმბოლო)
  const MAX_RIGHT = 70;           // განმარტების მაქსიმალური სიგრძე (ბარათზე რომ დაეტიოს)
  const MIN = Object.freeze({ race: 6, memory: 6, timeline: 5, who: 5, detective: 2, daily: 10 });

  function questions(lessons) {
    const pool = [];
    lessons.forEach((l) => {
      (l.steps || []).forEach((s) => {
        if (QUESTION_TYPES.includes(s.type) && !s.ref) pool.push(s);
      });
    });
    return pool;
  }

  /** ცნება ↔ განმარტება წყვილები; ერთნაირი ცნება/განმარტება ორჯერ არ შედის. */
  function pairs(lessons) {
    const seenLeft = new Set();
    const seenRight = new Set();
    const out = [];
    lessons.forEach((l) => {
      (l.steps || []).forEach((s) => {
        if (s.type !== "match" || !Array.isArray(s.pairs)) return;
        s.pairs.forEach(([left, right]) => {
          if (typeof left !== "string" || typeof right !== "string") return;
          if (left.length > MAX_LEFT || right.length > MAX_RIGHT) return;
          if (seenLeft.has(left) || seenRight.has(right)) return;
          seenLeft.add(left);
          seenRight.add(right);
          out.push({ left: left, right: right });
        });
      });
    });
    return out;
  }

  /** თამაშის მონაცემები (js/*-data.js) მხოლოდ ამ გაკვეთილებიდან. */
  function fromLessons(source, courseId, lessons) {
    const ids = new Set(lessons.map((l) => l.id));
    return source.forCourse(courseId).filter((x) => ids.has(x.lesson));
  }

  const POOL = {
    race: (courseId, lessons) => questions(lessons),
    daily: (courseId, lessons) => questions(lessons),
    memory: (courseId, lessons) => pairs(lessons),
    timeline: (courseId, lessons) => fromLessons(window.IMS_TIMELINE, courseId, lessons),
    who: (courseId, lessons) => fromLessons(window.IMS_WHOAMI, courseId, lessons),
    detective: (courseId, lessons) => fromLessons(window.IMS_DETECTIVE, courseId, lessons),
  };

  function count(id, courseId, lessons) {
    const pool = POOL[id](courseId, lessons);
    // დროის ხაზს ისეთი მოვლენები სჭირდება, რომელთა თარიღები ერთმანეთს არ ფარავს
    const usable = id === "timeline" ? window.IMS_TL_BOARD.maxDisjoint(pool) : pool.length;
    return { n: pool.length, enough: usable >= MIN[id] };
  }

  window.IMS_GAME_POOL = Object.freeze({ MIN: MIN, QUESTION_TYPES: QUESTION_TYPES, questions: questions, pairs: pairs, count: count });
})();
