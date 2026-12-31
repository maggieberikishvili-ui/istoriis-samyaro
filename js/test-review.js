/* ==========================================================
   Edubba - ჩაბარებული ტესტის პასუხები (window.IMS_TEST_REVIEW)
   ----------------------------------------------------------
   list(items, picks, label) → <ul>: ჯერ შეცდომები (არჩეული და სწორი პასუხი, განმარტება), შემდეგ სწორი პასუხები.
     items - IMS_DATA.resolveItems, picks - { "<n>": პასუხი }, label - „შენი პასუხი“ ან „პასუხი“
   prompt(step) - კითხვის ტექსტი ერთ ხაზად, explain(step) - განმარტება.
   იყენებს მოსწავლე (js/class-test.js) და მასწავლებელი (js/class-view.js). სტილი - css/test-review.css.
   ========================================================== */
(function () {
  "use strict";

  const { createEl } = window.IMS_UTILS;
  const data = window.IMS_DATA;
  const TRUE_FALSE = ["სწორია", "მცდარია"];

  function prompt(step) {
    if (step.type === "fill") return [step.before, "_____", step.after].filter(Boolean).join(" ");
    return step.question || step.statement || step.prompt || "დააკავშირე წყვილები";
  }

  /** განმარტება „სწორია - “ / „მცდარია - “ დასაწყისის გარეშე: გვერდით ისედაც წერია, სწორია თუ მცდარი. */
  const explain = (step) => (step.explanation || "").replace(/^(სწორია|მცდარია)\s*[-–]\s*/, "");

  /** პასუხი სიტყვებით; ცარიელი - „უპასუხოდ“. */
  function pickText(step, pick) {
    if (step.type === "truefalse") return typeof pick === "boolean" ? TRUE_FALSE[pick ? 0 : 1] : "უპასუხოდ";
    return step.options[pick] === undefined ? "უპასუხოდ" : step.options[pick];
  }

  function line(tone, text) {
    const p = createEl("p", "tr-line tr-line--" + tone);
    p.append(window.IMS_ICONS.el(tone === "ok" ? "tick" : "close"), createEl("span", "", text));
    return p;
  }

  function answerLines(step, pick, label) {
    if (step.type === "match") {
      return step.pairs.flatMap(([left, right], i) => {
        const mine = Array.isArray(pick) ? pick[i] : undefined;
        const lines = [line("ok", left + " - " + right)];
        if (!step.pairs[mine] || step.pairs[mine][1] !== right) lines.unshift(line("bad", left + " - " + (step.pairs[mine] ? step.pairs[mine][1] : "უპასუხოდ")));
        return lines;
      });
    }
    if (pick === step.answer) return [line("ok", pickText(step, pick))];
    return [line("bad", label + ": " + pickText(step, pick)), line("ok", "სწორი პასუხი: " + pickText(step, step.answer))];
  }

  function list(items, picks, label) {
    const isRight = (x) => data.stepScore(x.step, picks[x.n]) === data.stepPoints(x.step);
    const box = createEl("ul", "tr-list");
    items.filter((x) => !isRight(x)).concat(items.filter(isRight)).forEach((x) => {
      const li = createEl("li", "tr-item");
      li.append(createEl("p", "tr-item__q", prompt(x.step)), ...answerLines(x.step, picks[x.n], label));
      if (!isRight(x) && x.step.explanation) li.append(createEl("p", "tr-item__why", explain(x.step)));
      box.append(li);
    });
    return box;
  }

  window.IMS_TEST_REVIEW = Object.freeze({ TRUE_FALSE, prompt, explain, list });
})();
