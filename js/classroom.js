/* ==========================================================
   Edubba - კლასები და დავალებები (window.IMS_CLASSROOM)
   ----------------------------------------------------------
   მხოლოდ მონაცემები და წესები, DOM-ის გარეშე. სერვერამდე ყველაფერი ამ ბრაუზერშია:
     ims_classes = { "<კოდი>": { code, name, course, teacher, at, demo,
       students: [{ id, email, at }]  (სანიმუშო კლასში: { id, name, profile }),
       tasks: [{ id, kind: "lessons" | "test", lessons: [id], chapter,   - თეორია (test - თავის გამოცდა)
                 text,                                                  - პირობა მასწავლებლის სიტყვებით („“ - წერა არ სჭირდება)
                 due, at,
                 done:    { "<მოსწავლის id>": "YYYY-MM-DD" },            - როდის გაიარა თეორია
                 early:   { "<მოსწავლის id>": true },                    - თეორია დავალებამდე ჰქონდა გავლილი
                 answers: { "<მოსწავლის id>": { text, at, last, state: "sent" | "accepted" | "redo", comment } },
                 drafts:  { "<მოსწავლის id>": "დაწყებული, ჯერ გაუგზავნელი პასუხი" } }] } }
     ტესტი (kind: "quiz") და კითხვების გამეორება (kind: "repeat") თეორიისა და პირობის გარეშეა:
                 quiz:     { title, course, seed, items }                - კითხვები (იხ. IMS_DATA.resolveItems), ტესტის ასლი
                 results:  { "<მოსწავლის id>": { at, points, total, picks: { "<n>": პასუხი } } }  - ჩაბარებული ტესტი
                 progress: { "<მოსწავლის id>": პასუხები ჩაბარებამდე, ან გამეორებისას - უკვე ნასწავლი კითხვების ნომრები }
     ტესტი ერთხელ ბარდება; სწორ პასუხებს მოსწავლე ვადის გასვლის შემდეგ ხედავს (answersOpen).
   დავალება შესრულებულია, როცა თეორია გავლილია და (თუ პირობა აქვს) პასუხი გაგზავნილია.
   მოსწავლე კლასში შედის 6-ნიშნა კოდით იმავე ბრაუზერის სხვა ანგარიშიდან (my-class.html).
   სერვერის ეტაპზე იცვლება მხოლოდ ეს ფაილი: read/write → ბაზა; გვერდები იგივე რჩება.
   მასწავლებელი ხედავს სახელს, პროგრესსა და გაგზავნილ პასუხს; ელფოსტას (students() მას არ აბრუნებს) და მონახაზს - არასოდეს.
   ========================================================== */
(function () {
  "use strict";

  const store = window.IMS_STORE;
  const data = window.IMS_DATA;
  const KEY = store.KEYS.classes;
  const NAME_MAX = 40;
  const TEXT_MAX = 1000;    // დავალების პირობა
  const ANSWER_MAX = 4000;  // მოსწავლის პასუხი
  const COMMENT_MAX = 600;  // მასწავლებლის კომენტარი
  const DEMO_VERSION = 3;   // გაიზარდა → ძველი სანიმუშო კლასი თავისით განახლდება
  const STATES = ["sent", "accepted", "redo"];

  /* ---------- საცავი ---------- */

  const map = (value) => (value && typeof value === "object" && !Array.isArray(value) ? value : {});

  const isTest = (task) => task.kind === "quiz" || task.kind === "repeat";

  function cleanQuiz(raw, course) {
    const q = map(raw);
    return {
      title: String(q.title || "ტესტი"), course: data.getCourse(q.course) ? q.course : course, seed: Number(q.seed) || 1,
      items: (Array.isArray(q.items) ? q.items : []).filter((x) => x && typeof x === "object"),
    };
  }

  function cleanTask(t, course) {
    const answers = {};
    Object.keys(map(t.answers)).forEach((id) => {
      const a = t.answers[id];
      if (!a || typeof a.text !== "string" || typeof a.at !== "string") return;
      answers[id] = { text: a.text, at: a.at, last: String(a.last || a.at), state: STATES.includes(a.state) ? a.state : "sent", comment: String(a.comment || "") };
    });
    return Object.assign({ lessons: [], chapter: "", at: t.due }, t,
      { text: String(t.text || "").slice(0, TEXT_MAX), done: map(t.done), early: map(t.early), answers: answers, drafts: map(t.drafts) },
      isTest(t) ? { lessons: [], text: "", quiz: cleanQuiz(t.quiz, course), results: map(t.results), progress: map(t.progress) } : {});
  }

  function clean(raw) {
    if (!raw || typeof raw !== "object" || typeof raw.code !== "string" || !data.getCourse(raw.course)) return null;
    return Object.assign({}, raw, {
      name: String(raw.name || "კლასი").slice(0, NAME_MAX),
      students: (Array.isArray(raw.students) ? raw.students : []).filter((s) => s && typeof s.id === "string"),
      tasks: (Array.isArray(raw.tasks) ? raw.tasks : []).filter((t) => t && typeof t.id === "string" && typeof t.due === "string").map((t) => cleanTask(t, raw.course)),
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
    update((all) => { if (all[code]) dropStudent(all[code], id); });
  }

  /** მოსწავლე კლასიდან მიდის - მისი პასუხები და თარიღებიც იშლება. */
  function dropStudent(cls, id) {
    cls.students = cls.students.filter((s) => s.id !== id);
    cls.tasks.forEach((t) => ["done", "early", "answers", "drafts", "results", "progress"].forEach((field) => { if (t[field]) delete t[field][id]; }));
  }

  /** მოსწავლეები სახელითა და პროგრესით (ელფოსტის გარეშე), ანბანის რიგით. */
  function students(cls) {
    return cls.students.map((s) => {
      const profile = cls.demo ? s.profile : store.accountProfile(s.email);
      return profile ? { id: s.id, name: cls.demo ? s.name : profile.name, at: s.at || "", profile: profile } : null;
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

  /** კითხვები, რომლებზეც ყველაზე ბევრი მოსწავლე ცდება: [{ lesson, step, item: { l, i, q }, count }]. */
  function weakQuestions(cls, course) {
    const found = new Map();
    students(cls).forEach((s) => {
      const seen = new Set();
      s.profile.mistakes.forEach((m) => {
        const key = m.l + "|" + m.q;
        if (m.c !== course.id || seen.has(key)) return;
        seen.add(key);
        if (!found.has(key)) {
          const lesson = data.getLesson(course.id, m.l);
          const step = lesson && data.findStep(m.c, m.l, m.i, m.q);
          if (!step) return;
          found.set(key, { lesson: lesson, step: step, item: { l: m.l, i: m.i, q: m.q }, count: 0 });
        }
        found.get(key).count += 1;
      });
    });
    return Array.from(found.values()).sort((a, b) => b.count - a.count);
  }

  /* ---------- დავალებები ---------- */

  function addTask(code, task) {
    return update((all) => {
      const cls = all[code];
      if (!cls) return null;
      const item = Object.assign({ id: newId(), at: store.todayKey(), lessons: [], chapter: "" }, task,
        { text: String(task.text || "").trim().slice(0, TEXT_MAX), done: {}, early: {}, answers: {}, drafts: {}, results: {}, progress: {} });
      // ვინც თეორია უკვე გაიარა - „ადრე გაიარა“ (მასწავლებელი ხედავს, რომ ამ დავალების გამო არ უმუშავია)
      students(cls).filter((s) => theoryDone(s.profile, item)).forEach((s) => {
        item.done[s.id] = item.at;
        item.early[s.id] = true;
      });
      cls.tasks.push(item);
      return item;
    });
  }

  function removeTask(code, id) {
    update((all) => { if (all[code]) all[code].tasks = all[code].tasks.filter((t) => t.id !== id); });
  }

  /** თეორია: ყველა გაკვეთილი გავლილია / თავის გამოცდა ჩაბარებულია. */
  function theoryDone(profile, task) {
    if (task.kind === "test") return ((profile.chapterTests || {})[task.chapter] || 0) >= window.IMS_CHAPTER_TEST.PASS;
    return task.lessons.length > 0 && task.lessons.every((id) => profile.completedLessons.includes(id));
  }

  /** როდის გაიარა: გაკვეთილებს ბოლო გავლის თარიღი აქვს, გამოცდას - არა (ვწერთ პირველივე შემოწმების დღეს). */
  function theoryDate(profile, task) {
    const dates = task.kind === "test" ? [] : task.lessons.map((id) => (profile.gemSeen || {})[id]).filter(Boolean);
    return dates.length ? dates.sort()[dates.length - 1] : store.todayKey();
  }

  /** გავლილი თეორიის თარიღის ჩაწერა - ერთხელ (შემდეგ გამეორება თარიღს აღარ ცვლის). */
  function sync() {
    const all = readAll();
    let changed = false;
    Object.keys(all).forEach((code) => {
      const cls = all[code];
      if (cls.demo && cls.version !== DEMO_VERSION && data.getCourse(cls.course).loaded) {
        const own = cls.tasks.filter((t) => t.id.indexOf("demo-") !== 0);
        Object.assign(cls, demoContent(data.getCourse(cls.course)));
        cls.tasks = cls.tasks.map((t) => cleanTask(t, cls.course)).concat(own);
        changed = true;
      }
      const people = students(cls);
      cls.tasks.forEach((task) => people.forEach((s) => {
        if (task.done[s.id] || !theoryDone(s.profile, task)) return;
        const on = theoryDate(s.profile, task);
        task.done[s.id] = on;
        if (on < task.at) task.early[s.id] = true;
        changed = true;
      }));
    });
    if (changed) store.writeJSON(KEY, all);
  }

  /** როდის შეასრულა მთლიანად: თეორია + (თუ პირობა აქვს) პირველად გაგზავნილი პასუხი. null - ჯერ არა. */
  function finishedOn(task, id) {
    if (task.kind === "quiz") return task.results[id] ? task.results[id].at : null;
    const theory = task.done[id];
    const answer = task.answers[id];
    if (!theory || (task.text && !answer)) return null;
    return task.text && answer.at > theory ? answer.at : theory;
  }

  const isLate = (task, id) => (finishedOn(task, id) || "") > task.due;

  /** "done" | "late" | "check" (პასუხი შესამოწმებელია) | "redo" (გადასაკეთებელია) | "todo" | "overdue" */
  function statusOf(task, id) {
    const answer = task.text ? task.answers[id] : null;
    if (answer && answer.state === "redo") return "redo";
    if (finishedOn(task, id)) {
      if (answer && answer.state === "sent") return "check";
      return isLate(task, id) ? "late" : "done";
    }
    return store.todayKey() <= task.due ? "todo" : "overdue";
  }

  const FINISHED = ["done", "late", "check"];

  /** დავალება ეხება მოსწავლეს, თუ კლასში ვადის გასვლამდე შემოვიდა. */
  const applies = (student, task) => !student.at || student.at <= task.due;

  /** { rows: [{ student, status, answer, theory, early }], finished, total, toCheck } - toCheck: რამდენი პასუხი ელოდება შემოწმებას. */
  function taskProgress(cls, task) {
    const rows = students(cls).filter((s) => applies(s, task)).map((s) => ({
      student: s,
      status: statusOf(task, s.id),
      answer: (task.text && task.answers[s.id]) || null,
      theory: Boolean(task.done[s.id]),
      early: Boolean(task.early[s.id]),
      result: (task.kind === "quiz" && task.results[s.id]) || null,
    }));
    return {
      rows: rows,
      finished: rows.filter((r) => FINISHED.includes(r.status)).length,
      total: rows.length,
      toCheck: rows.filter((r) => r.answer && r.answer.state === "sent").length,
    };
  }

  /** ტესტის კითხვები, რომლებიც ყველაზე ბევრს შეეშალა: [{ item, count }] (item - resolveItems-იდან). */
  function missedQuestions(task, rows) {
    const results = rows.map((r) => r.result).filter(Boolean);
    return data.resolveItems(task.quiz.course, task.quiz.items).map((item) => ({
      item: item,
      count: results.filter((r) => data.stepScore(item.step, map(r.picks)[item.n]) < data.stepPoints(item.step)).length,
    })).filter((x) => x.count).sort((a, b) => b.count - a.count);
  }

  /** შედგენილი ტესტის ასლი დავალებისთვის; წერითი კითხვა არ შედის (აპი ვერ შეაფასებს). კურსი ჩატვირთული უნდა იყოს. */
  function quizFrom(test) {
    const items = data.resolveItems(test.course, test.items).filter((x) => x.type !== "open").map((x) => test.items[x.n]);
    return { title: test.title, course: test.course, seed: test.seed, items: items };
  }

  /** ეს კითხვა კლასს გასამეორებლად უკვე აქვს მიცემული. */
  const isRepeating = (cls, item) => cls.tasks.some((t) => t.kind === "repeat" && isActive(t) && t.quiz.items.some((x) => data.sameItem(x, item)));

  /** კურსები, რომელთა მასალა ამ კლასებს სჭირდება (ტესტი იმავე კლასის სხვა საგნიდანაც შეიძლება იყოს). */
  const coursesOf = (classes) => Array.from(new Set(classes.flatMap((c) => [c.course].concat(c.tasks.filter(isTest).map((t) => t.quiz.course)))));

  /** მასწავლებლის შეფასება: state - "accepted" ან "redo". */
  function review(code, taskId, studentId, state, comment) {
    return update((all) => {
      const task = all[code] && all[code].tasks.find((t) => t.id === taskId);
      const answer = task && task.answers[studentId];
      if (!answer || !STATES.includes(state)) return false;
      answer.state = state;
      answer.comment = String(comment || "").trim().slice(0, COMMENT_MAX);
      return true;
    });
  }

  const isActive = (task) => task.due >= store.todayKey();
  const answersOpen = (task) => !isActive(task);
  /** დღე, როცა ტესტის პასუხები იხსნება - ვადის მომდევნო. */
  function opensOn(task) {
    const day = new Date(task.due + "T00:00:00");
    day.setDate(day.getDate() + 1);
    return day;
  }
  const percentOf = (result) => (result.total ? Math.round((result.points / result.total) * 100) : 0);

  /** დავალების სახელი (კურსი ჩატვირთული უნდა იყოს). */
  function taskTitle(cls, task) {
    if (task.kind === "quiz") return "ტესტი: " + task.quiz.title;
    if (task.kind === "repeat") return "გამეორება: " + task.quiz.items.length + " კითხვა";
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
    update((all) => {
      const me = all[code] && all[code].students.find((s) => s.email === email);
      if (me) dropStudent(all[code], me.id);
    });
  }

  /** მოსწავლის ყველა დავალება, უახლოესი ვადით: [{ cls, task, me, status, early, answer, draft, result, progress }]. */
  function allTasksFor(email) {
    sync();
    const out = [];
    mine(email).forEach((cls) => {
      const me = cls.students.find((s) => s.email === email);
      cls.tasks.filter((task) => applies(me, task)).forEach((task) => out.push({
        cls: cls,
        task: task,
        me: me.id,
        status: statusOf(task, me.id),
        early: Boolean(task.early[me.id]),
        answer: (task.text && task.answers[me.id]) || null,
        draft: String(task.drafts[me.id] || ""),
        result: (task.kind === "quiz" && task.results[me.id]) || null,
        progress: (isTest(task) && task.progress[me.id]) || null,
      }));
    });
    return out.sort((a, b) => (a.task.due < b.task.due ? -1 : 1));
  }

  /** მხოლოდ შეუსრულებელი (გადასაკეთებელიც) - დაფის ბარათისა და მენიუს რიცხვისთვის. */
  const tasksFor = (email) => allTasksFor(email).filter((x) => !FINISHED.includes(x.status));

  /** მოსწავლის ჩანაწერის შეცვლა ერთ დავალებაში: change(task, id). */
  function updateMine(code, taskId, email, change) {
    return update((all) => {
      const cls = all[code];
      const me = cls && cls.students.find((s) => s.email === email);
      const task = me && cls.tasks.find((t) => t.id === taskId);
      return task ? change(task, me.id) : false;
    });
  }

  /** დაწყებული პასუხი - რომ გაკვეთილზე გადასვლისას არ დაიკარგოს. */
  function saveDraft(code, taskId, email, text) {
    return updateMine(code, taskId, email, (task, id) => {
      if (!task.text) return false;
      if (text.trim()) task.drafts[id] = text.slice(0, ANSWER_MAX);
      else delete task.drafts[id];
      return true;
    });
  }

  /** პასუხის გაგზავნა (ან ხელახლა გაგზავნა). მიღებული პასუხი აღარ იცვლება. */
  function submitAnswer(code, taskId, email, text) {
    return updateMine(code, taskId, email, (task, id) => {
      const old = task.answers[id];
      const value = text.trim().slice(0, ANSWER_MAX);
      if (!task.text || !value || (old && old.state === "accepted")) return false;
      const today = store.todayKey();
      // at - პირველი გაგზავნა: „გადასაკეთებლის“ გასწორება ვადის შემდეგ დაგვიანებად არ ითვლება
      task.answers[id] = { text: value, at: old ? old.at : today, last: today, state: "sent", comment: old ? old.comment : "" };
      delete task.drafts[id];
      return true;
    });
  }

  /** დაწყებული ტესტი ან გამეორება: value ინახება, სანამ მოსწავლე არ დაასრულებს. */
  function saveProgress(code, taskId, email, value) {
    return updateMine(code, taskId, email, (task, id) => {
      if (!isTest(task) || finishedOn(task, id)) return false;
      task.progress[id] = value;
      return true;
    });
  }

  /** ტესტის ჩაბარება - ერთხელ. აბრუნებს შედეგს (კურსი ჩატვირთული უნდა იყოს). */
  function submitQuiz(code, taskId, email, picks) {
    return updateMine(code, taskId, email, (task, id) => {
      if (task.kind !== "quiz") return null;
      if (task.results[id]) return task.results[id];
      const items = data.resolveItems(task.quiz.course, task.quiz.items);
      const sum = (value) => items.reduce((n, x) => n + value(x), 0);
      task.results[id] = {
        at: store.todayKey(), picks: picks,
        points: sum((x) => data.stepScore(x.step, picks[x.n])), total: sum((x) => data.stepPoints(x.step)),
      };
      delete task.progress[id];
      return task.results[id];
    });
  }

  /** გამეორება დასრულდა: ყველა კითხვას სწორი პასუხი აქვს. */
  function finishRepeat(code, taskId, email) {
    return updateMine(code, taskId, email, (task, id) => {
      if (task.kind !== "repeat") return false;
      if (!task.done[id]) task.done[id] = store.todayKey();
      delete task.progress[id];
      return true;
    });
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

  /** გამოგონილი მოსწავლის პასუხი: გაკვეთილის ერთი აბზაცი ან სიის პუნქტი (ფაქტი ყოველთვის გაკვეთილიდანაა). */
  function demoAnswer(list, index) {
    const texts = list.flatMap((l) => l.steps).filter((s) => s.type === "theory").flatMap((s) => s.paragraphs || [])
      .filter((p) => typeof p === "string").flatMap((p) => p.split("\n")).map((p) => p.replace(/^•\s*/, "").replace(/\*\*/g, "").trim())
      .filter((p) => p.length > 60 && p.length < 400 && !/:$/.test(p));
    return "ჩემი აზრით, ყველაზე მნიშვნელოვანი ეს იყო: " + (texts[index] || list.map((l) => l.title).join(", ") + ".");
  }

  /** გამოგონილი ტესტი და შედეგები: კითხვები გაკვეთილებიდან, ზოგი კითხვა უფრო ბევრს ეშლება. */
  function demoQuiz(course, from) {
    const plain = (s) => (s.type === "choice" || s.type === "truefalse") && !s.ref && !s.image;
    const items = from.flatMap((l) => l.steps.map((s, i) => ({ s: s, l: l.id, i: i })).filter((x) => plain(x.s)).slice(0, 4))
      .map((x) => ({ l: x.l, i: x.i, q: data.stepFingerprint(x.s) }));
    if (!items.length) return null;
    const list = data.resolveItems(course.id, items);
    const hard = (n) => (n === 5 ? 90 : n % 4 === 1 ? 87 : n % 4 === 3 ? 80 : 0); // ვისი სიზუსტეც ნაკლებია, შეეშალა
    const results = {};
    DEMO.forEach(([, passed, accuracy], k) => {
      if (passed < 7 || k === DEMO.length - 1) return; // ზოგს ჯერ არ ჩაუბარებია
      const picks = {};
      list.forEach(({ n, step }) => {
        const right = accuracy >= hard(n);
        picks[n] = right ? step.answer : step.type === "truefalse" ? !step.answer : (step.answer + 1) % step.options.length;
      });
      results["demo" + k] = { at: dayKey(-1), picks: picks, points: list.filter((x) => data.stepScore(x.step, picks[x.n])).length, total: list.length };
    });
    const chapter = data.getChapter(course.id, from[0].chapterId);
    return { id: "demo-t3", kind: "quiz", due: dayKey(2), at: dayKey(-3), results: results,
      quiz: { title: chapter ? chapter.title : from[0].title, course: course.id, seed: 1, items: items } };
  }

  /** { version, students, tasks } - სანიმუშო კლასის შიგთავსი ამ კურსის გაკვეთილებით. */
  function demoContent(course) {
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
    const answer = (k, ago, state, comment) => ({ text: demoAnswer(lessons.slice(11, 13), k), at: dayKey(-ago), last: dayKey(-ago), state: state, comment: comment || "" });
    const tasks = [
      { id: "demo-t1", lessons: pick(9, 11), due: dayKey(-3), at: dayKey(-10) },
      {
        id: "demo-t2", lessons: pick(11, 13), due: dayKey(4), at: dayKey(-2),
        text: "გაიარე გაკვეთილები და დაწერე 2-3 წინადადებით: რა იყო ყველაზე მნიშვნელოვანი და რატომ?",
        answers: {
          demo0: answer(0, 1, "accepted", "კარგია: მთავარი სწორად გამოყავი."),
          demo1: answer(1, 0, "redo", "ფაქტი სწორია, მაგრამ დაამატე, რატომ არის ეს მნიშვნელოვანი."),
          demo3: answer(2, 0, "sent"),
          demo5: answer(3, 0, "sent"),
        },
      },
    ].filter((t) => t.lessons.length).map((t) => Object.assign({ kind: "lessons" }, t))
      .concat((lessons.length > 2 && demoQuiz(course, lessons.slice(2, 5))) || []);
    return { version: DEMO_VERSION, students: people, tasks: tasks };
  }

  function createDemo(teacher, course) {
    const cls = create(Object.assign({ name: "სანიმუშო კლასი", course: course.id, teacher: teacher, demo: true }, demoContent(course)));
    sync();
    return cls;
  }

  window.IMS_CLASSROOM = Object.freeze({
    NAME_MAX, TEXT_MAX, ANSWER_MAX, COMMENT_MAX, FINISHED, list, get, create, rename, remove, students, removeStudent, summary, weakQuestions, average,
    addTask, removeTask, sync, taskProgress, taskTitle, isActive, isLate, applies, statusOf, review,
    isTest, quizFrom, missedQuestions, isRepeating, coursesOf, answersOpen, opensOn, percentOf,
    mine, join, leave, allTasksFor, tasksFor, saveDraft, submitAnswer, saveProgress, submitQuiz, finishRepeat, isAssigned, createDemo,
  });
})();
