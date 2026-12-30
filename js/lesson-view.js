/* ==========================================================
   Edubba - გაკვეთილი წასაკითხად (window.IMS_LESSON_VIEW)
   ----------------------------------------------------------
   მასწავლებლის ხედი: ბარათები და კითხვები პასუხებით, ღილაკების გარეშე.
     isMaterial(step) - ბარათი, დოკუმენტი ან რუკა (დანარჩენი - კითხვა)
     material(step), question(step, number, note, bodyOnly) → <article>; bodyOnly - მხოლოდ პასუხები და განმარტება
     prompt(step) - კითხვის ტექსტი ერთ ხაზად
   იყენებს js/teacher-lessons.js და js/teacher-classes.js. სტილი - css/cabinet.css (.tc-card, .tc-q).
   ========================================================== */
(function () {
  "use strict";

  const { createEl } = window.IMS_UTILS;
  const LETTERS = ["ა", "ბ", "გ", "დ", "ე", "ვ", "ზ", "თ"];
  const KINDS = {
    choice: "აირჩიე სწორი პასუხი",
    fill: "შეავსე გამოტოვებული",
    truefalse: "სწორია თუ მცდარი",
    match: "დააკავშირე წყვილები",
    open: "წერითი პასუხი",
  };

  const isMaterial = (step) => step.type === "theory" || step.type === "source";

  function prompt(step) {
    if (step.type === "fill") return [step.before, "_____", step.after].filter(Boolean).join(" ");
    if (step.type === "match") return step.question || step.prompt || KINDS.match;
    return step.question || step.statement || "";
  }

  function material(step) {
    const card = createEl("article", "tc-card");
    if (step.title) card.append(createEl("h3", "tc-card__title", step.title));
    if (step.intro) card.append(createEl("p", "tc-card__text", step.intro));
    const figure = window.IMS_FIGURE.build(step.image);
    if (figure) card.append(figure);
    const textClass = step.type === "source" ? "tc-card__quote" : "tc-card__text";
    (step.paragraphs || []).forEach((text) => card.append(createEl("p", textClass, text)));
    if (step.citation) card.append(createEl("p", "tc-q__note", step.citation));
    if (step.fact) card.append(createEl("p", "tc-card__fact", step.fact));
    return card;
  }

  function options(list, right) {
    const box = createEl("ul", "tc-q__options");
    list.forEach((text, i) => {
      const li = createEl("li", "tc-q__option" + (right(i) ? " tc-q__option--right" : ""));
      li.append(createEl("span", "tc-q__letter", LETTERS[i] + ")"), createEl("span", "", text));
      if (right(i)) li.append(createEl("span", "visually-hidden", " (სწორი პასუხი)"));
      box.append(li);
    });
    return box;
  }

  function question(step, number, note, bodyOnly) {
    const box = createEl("article", "tc-q");
    if (!bodyOnly) {
      box.append(createEl("p", "tc-q__kind", (note ? note + " · " : "") + KINDS[step.type]),
        createEl("h3", "tc-q__text", (number ? number + ". " : "") + prompt(step)));
    }
    const figure = window.IMS_FIGURE.build(step.image);
    if (figure) box.append(figure);
    if (step.type === "choice" || step.type === "fill") box.append(options(step.options, (i) => i === step.answer));
    if (step.type === "truefalse") box.append(options(["სწორია", "მცდარია"], (i) => (i === 0) === step.answer));
    if (step.type === "match") {
      const list = createEl("dl", "tc-q__pairs");
      step.pairs.forEach(([left, right]) => list.append(createEl("dt", "", left), createEl("dd", "", right)));
      box.append(list);
    }
    if (step.type === "open") {
      if (step.model) box.append(createEl("p", "tc-q__note", "ნიმუში: " + step.model));
      if ((step.criteria || []).length) {
        box.append(createEl("p", "tc-q__note", "შეფასება (თითო 1 ქულა):\n" + step.criteria.map((c, i) => (i + 1) + ") " + c).join("\n")));
      }
    }
    if (step.explanation) box.append(createEl("p", "tc-q__note", step.explanation));
    return box;
  }

  window.IMS_LESSON_VIEW = Object.freeze({ LETTERS, KINDS, isMaterial, prompt, material, question });
})();
