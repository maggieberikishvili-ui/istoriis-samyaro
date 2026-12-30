/* ==========================================================
   Edubba - კლასები და დავალებები (window.IMS_CLASSROOM)
   ----------------------------------------------------------
   მხოლოდ მონაცემები და წესები, DOM-ის გარეშე. სერვერამდე ყველაფერი ამ ბრაუზერშია:
     ims_classes = { "<კოდი>": { code, name, course, teacher, at, demo,
       students: [{ id, email, at }]  (სანიმუშო კლასში: { id, name, profile }),
       tasks: [{ id, kind: "lessons" | "test", lessons: [id], chapter, due, at, done: { "<მოსწავლის id>": "YYYY-MM-DD" } }] } }
   მოსწავლე კლასში შედის 6-ნიშნა კოდით იმავე ბრაუზერის სხვა ანგარიშიდან (js/class-join.js).
   სერვერის ეტაპზე იცვლება მხოლოდ ეს ფაილი: read/write → ბაზა; გვერდები იგივე რჩება.
   მასწავლებელი ხედავს სახელსა და პროგრესს, ელფოსტას - არასოდეს (students() მას არ აბრუნებს).
   ========================================================== */
(function () {
  "use strict";

  const store = window.IMS_STORE;
  const data = window.IMS_DATA;
  const KEY = store.KEYS.classes;
  const NAME_MAX = 40;

  /* ---------- საცავი ---------- */

  function clean(raw) {
    if (!raw || typeof raw !== "object" || typeof raw.code !== "string" || !data.getCourse(raw.course)) return null;
    return Object.assign({}, raw, {
      name: String(raw.name || "კლასი").slice(0, NAME_MAX),
      students: (Array.isArray(raw.students) ? raw.students : []).filter((s) => s && typeof s.id === "string"),
      tasks: (Array.isArray(raw.tasks) ? raw.tasks : []).filter((t) => t && typeof t.id === "string" && typeof t.due === "string")
        .map((t) => Object.assign({ lessons: [], chapter: "", at: t.due }, t, { done: t.done && typeof t.done === "object" ? t.done : {} })),
    });
  }

  function readAll() {
    const raw = store.readJSON(KEY, {});
    const out = {};
    Object.keys(raw && typeof raw === "object" ? raw : {}).forEach((code) => {
      const cls = clean(raw[code]);
      if (cls && cls.code === code) out[code] = cls;
    });
    return out;
  }

  /** ცვლილება ერთი გზით: change(ყველა კლასი) → შენახვა. */
  function update(change) {
    const all = readAll();
    const result = change(all);
    store.writeJSON(KEY, all);
    return result;
  }

  function randomDigits(n) {
    const values = new Uint32Array(n);
    window.crypto.getRandomValues(values);
    return Array.from(values, (v) => String(v % 10)).join("");
  }

  const newId = () => Date.now().toString(36) + randomDigits(4);

  /* ---------- კლასი (მასწავლებელი) ---------- */

  function list(teacher) {
    const all = readAll();
    return Object.keys(all).map((code) => all[code]).filter((c) => c.teacher === teacher)
      .sort((a, b) => a.name.localeCompare(b.name, "ka"));
  }

  /** მასწავლებლის კლასი კოდით; სხვისი კლასი - null. */
  function get(code, teacher) {
    const cls = readAll()[code];
    return cls && cls.teacher === teacher ? cls : null;
  }

  function create(info) {
    return update((all) => {
      let code;
      do { code = randomDigits(6); } while (all[code]);
      all[code] = Object.assign({ students: [], tasks: [], at: store.todayKey(), demo: false }, info,
        { code: code, name: info.name.trim().slice(0, NAME_MAX) });
      return all[code];
    });
  }

  function rename(code, name) {
    update((all) => { if (all[code] && name.trim()) all[code].name = name.trim().slice(0, NAME_MAX); });
  }

  function remove(code) {
    update((all) => { delete all[code]; });
  }

  function removeStudent(code, id) {
    update((all) => { if (all[code]) all[code].students = all[code].students.filter((s) => s.id !== id); });
  }

  /** მოსწავლეები სახელითა და პროგრესით (ელფოსტის გარეშე), ანბანის რიგით. */
  function students(cls) {
    return cls.students.map((s) => {
      const profile = cls.demo ? s.profile : store.accountProfile(s.email);
      return profile ? { id: s.id, name: cls.demo ? s.name : profile.name, profile: profile } : null;
    }).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name, "ka"));
  }

  /* ---------- შედეგები ---------- */

  const average = (list) => (list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : null);

  /** ერთი მოსწავლის შეჯამება ამ კურსში. test - თავის გამოცდებისა და ქვეთავის შეჯამებების საშუალო, accuracy - ბოლო კვირების სიზუსტე (%), ან null. */
  function summary(profile, course) {
    const done = new Set(profile.completedLessons);
    let right = 0;
    let all = 0;
    Object.keys(profile.activity || {}).forEach((day) => {
      right += profile.activity[day].correct || 0;
      all += (profile.activity[day].correct || 0) + (profile.activity[day].wrong || 0);
    });
    return {
      done: course.lessons.filter((l) => done.has(l.id)).length,
      total: course.lessons.length,
      test: average(course.chapters.flatMap((ch) => [(profile.chapterTests || {})[ch.id]]
        .concat((ch.sections || []).map((s) => (profile.sectionTests || {})[s.id]))).filter((v) => typeof v === "number")),
      accuracy: all ? Math.round((right / all) * 100) : null,
      mistakes: profile.mistakes.filter((m) => m.c === course.id).length,
      last: profile.lastActive,
    };
  }

  /** კითხვები, რომლებზეც ყველაზე ბევრი მოსწავლე ცდება: [{ lesson, step, count }]. */
  function weakQuestions(cls, course) {
    const map = new Map();
    students(cls).forEach((s) => {
      const seen = new Set();
      s.profile.mistakes.forEach((m) => {
        const key = m.l + "|" + m.q;
        if (m.c !== course.id || seen.has(key)) return;
        seen.add(key);
        if (!map.has(key)) {
          const lesson = data.getLesson(course.id, m.l);
          const step = lesson && data.findStep(m.c, m.l, m.i, m.q);
          if (!step) return;
          map.set(key, { lesson: lesson, step: step, count: 0 });
        }
        map.get(key).count += 1;
      });
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }

  /* ---------- დავალებები ---------- */

  function addTask(code, task) {
    return update((all) => {
      if (!all[code]) return null;
      const item = Object.assign({ id: newId(), at: store.todayKey(), lessons: [], chapter: "", done: {} }, task);
      all[code].tasks.push(item);
      return item;
    });
  }

  function removeTask(code, id) {
    update((all) => { if (all[code]) all[code].tasks = all[code].tasks.filter((t) => t.id !== id); });
  }

  function isComplete(profile, task) {
    if (task.kind === "test") return ((profile.chapterTests || {})[task.chapter] || 0) >= window.IMS_CHAPTER_TEST.PASS;
    return task.lessons.length > 0 && task.lessons.every((id) => profile.completedLessons.includes(id));
  }

  /** როდის შესრულდა: გაკვეთილებს ბოლო გავლის თარიღი აქვს, გამოცდას - არა (ვწერთ პირველივე შემოწმების დღეს). */
  function completedOn(profile, task) {
    const dates = task.kind === "test" ? [] : task.lessons.map((id) => (profile.gemSeen || {})[id]).filter(Boolean);
    return dates.length ? dates.sort()[dates.length - 1] : store.todayKey();
  }

  /** შესრულებული დავალებების თარიღის ჩაწერა - ერთხელ (შემდეგ გამეორება თარიღს აღარ ცვლის). */
  function sync() {
    const all = readAll();
    let changed = false;
    Object.keys(all).forEach((code) => {
      const people = students(all[code]);
      all[code].tasks.forEach((task) => people.forEach((s) => {
        if (task.done[s.id] || !isComplete(s.profile, task)) return;
        task.done[s.id] = completedOn(s.profile, task);
        changed = true;
      }));
    });
    if (changed) store.writeJSON(KEY, all);
  }

  /** "done" | "late" | "todo" | "overdue" */
  function statusOf(task, studentId) {
    const on = task.done[studentId];
    if (on) return on <= task.due ? "done" : "late";
    return store.todayKey() <= task.due ? "todo" : "overdue";
  }

  /** { rows: [{ student, status }], finished, total } */
  function taskProgress(cls, task) {
    const rows = students(cls).map((s) => ({ student: s, status: statusOf(task, s.id) }));
    return { rows: rows, finished: rows.filter((r) => r.status === "done" || r.status === "late").length, total: rows.length };
  }

  const isActive = (task) => task.due >= store.todayKey();

  /** დავალების სახელი (კურსი ჩატვირთული უნდა იყოს). */
  function taskTitle(cls, task) {
    const course = data.getCourse(cls.course);
    if (task.kind === "test") {
      const chapter = data.getChapter(course.id, task.chapter);
      return "თავის გამოცდა" + (chapter ? " · " + chapter.title : "");
    }
    const titles = task.lessons.map((id) => data.getLesson(course.id, id)).filter(Boolean).map((l) => l.title);
    return titles.length > 1 ? titles[0] + " და კიდევ " + (titles.length - 1) + " გაკვეთილი" : titles[0] || "გაკვეთილი";
  }

  /* ---------- მოსწავლე ---------- */

  const mine = (email) => {
    if (!email) return [];
    const all = readAll();
    return Object.keys(all).map((code) => all[code]).filter((c) => c.students.some((s) => s.email === email));
  };

  /** კოდით შესვლა. აბრუნებს { cls } ან { error }. */
  function join(code, email) {
    const digits = String(code).replace(/\D/g, "");
    return update((all) => {
      const cls = all[digits];
      if (!cls || cls.demo) return { error: "ასეთი კოდი ვერ მოიძებნა. გადაამოწმე მასწავლებელთან." };
      if (cls.students.some((s) => s.email === email)) return { error: "ამ კლასში უკვე ხარ." };
      cls.students.push({ id: newId(), email: email, at: store.todayKey() });
      return { cls: cls };
    });
  }

  function leave(code, email) {
    update((all) => { if (all[code]) all[code].students = all[code].students.filter((s) => s.email !== email); });
  }

  /** მოსწავლის შეუსრულებელი დავალებები, უახლოესი ვადით: [{ cls, task, status }]. */
  function tasksFor(email) {
    sync();
    const out = [];
    mine(email).forEach((cls) => {
      const me = cls.students.find((s) => s.email === email);
      cls.tasks.forEach((task) => {
        const status = statusOf(task, me.id);
        if (status === "todo" || status === "overdue") out.push({ cls: cls, task: task, status: status });
      });
    });
    return out.sort((a, b) => (a.task.due < b.task.due ? -1 : 1));
  }

  /** მასწავლებლის მიცემული გაკვეთილი ან თავის გამოცდა ბილიკზე ჩაკეტილიც იხსნება (js/lesson.js). */
  function isAssigned(email, id) {
    return mine(email).some((cls) => cls.tasks.some((t) => (t.kind === "test" ? t.chapter === id : t.lessons.includes(id))));
  }

  /* ---------- სანიმუშო კლასი: გამოგონილი მოსწავლეები, რომ დაფა შევსებული ჩანდეს ---------- */

  const DEMO = [
    // სახელი, გავლილი გაკვეთილები, სიზუსტე %, თავის გამოცდა %, რამდენი დღის წინ შევიდა
    ["ანა მ.", 14, 94, 95, 0], ["გიორგი კ.", 13, 88, 85, 0], ["დავით ჯ.", 9, 71, 60, 2], ["ელენე ბ.", 14, 91, 90, 1],
    ["ლუკა გ.", 12, 79, 70, 0], ["მარიამ ხ.", 13, 86, 80, 1], ["ნიკა წ.", 6, 58, null, 9], ["სალომე ა.", 11, 82, 75, 1],
    ["საბა თ.", 3, 49, null, 16], ["ქეთი დ.", 12, 84, 80, 0],
  ];

  function dayKey(offset) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return store.toDateKey(d);
  }

  function createDemo(teacher, course) {
    const lessons = course.lessons;
    const firstQuestion = (l) => l.steps.findIndex((s) => data.isQuestion(s) && !s.ref);
    const hard = lessons.slice(0, 10).filter((l, i) => [2, 4, 7].includes(i) && firstQuestion(l) !== -1);
    const people = DEMO.map(([name, passed, accuracy, test, ago], k) => {
      const count = Math.min(passed, lessons.length);
      const profile = { completedLessons: [], gemSeen: {}, chapterTests: {}, sectionTests: {}, mistakes: [], activity: {}, lastActive: dayKey(-ago) };
      lessons.slice(0, count).forEach((l, i) => {
        profile.completedLessons.push(l.id);
        profile.gemSeen[l.id] = dayKey(-Math.max(ago, (count - 1 - i) * 2 + ago));
      });
      if (test !== null) {
        const passedAll = (unit) => unit.lessons.length > 0 && unit.lessons.every((l) => profile.completedLessons.includes(l.id));
        course.chapters.forEach((ch) => {
          if (window.IMS_CHAPTER_TEST.hasTest(ch) && passedAll(ch)) profile.chapterTests[ch.id] = test;
          (ch.sections || []).filter(passedAll).forEach((s) => { profile.sectionTests[s.id] = test; });
        });
      }
      hard.forEach((l, i) => {
        if (accuracy > 90 - i * 8 || !profile.completedLessons.includes(l.id)) return;
        const index = firstQuestion(l);
        profile.mistakes.push({ c: course.id, l: l.id, i: index, q: data.stepFingerprint(l.steps[index]), d: dayKey(-ago) });
      });
      profile.activity[dayKey(-ago)] = { xp: 0, lessons: 1, correct: accuracy, wrong: 100 - accuracy };
      return { id: "demo" + k, name: name, profile: profile };
    });
    const pick = (from, to) => lessons.slice(from, to).map((l) => l.id);
    const tasks = [
      { id: "demo-t1", kind: "lessons", lessons: pick(10, 12), due: dayKey(-3), at: dayKey(-10) },
      { id: "demo-t2", kind: "lessons", lessons: pick(12, 14), due: dayKey(4), at: dayKey(-2) },
    ].filter((t) => t.lessons.length).map((t) => Object.assign({ chapter: "", done: {} }, t));
    const cls = create({ name: "სანიმუშო კლასი", course: course.id, teacher: teacher, demo: true, students: people, tasks: tasks });
    sync();
    return cls;
  }

  window.IMS_CLASSROOM = Object.freeze({
    NAME_MAX, list, get, create, rename, remove, students, removeStudent, summary, weakQuestions, average,
    addTask, removeTask, sync, taskProgress, taskTitle, isActive, statusOf,
    mine, join, leave, tasksFor, isAssigned, createDemo,
  });
})();
