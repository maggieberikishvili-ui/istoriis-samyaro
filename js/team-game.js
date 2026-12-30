/* ==========================================================
   Edubba - გუნდური საკლასო თამაშების საერთო ნაწილი (window.IMS_TEAM_GAME)
   ----------------------------------------------------------
   გუნდები, ქულების დაფა და ადგილები: ვიქტორინა (quiz.js), „დროსთან რბოლა“ (team-race.js),
   „მეხსიერების ბარათები“ (team-memory.js). ახალი გუნდური თამაში - იმავე ფუნქციებით.
     teams(countBox, namesBox, onChange)     - გუნდების რაოდენობა და სახელები: { render, names }
     scoreboard(list, rows, activeIndex)     - ქულები თამაშის ქვემოთ; rows: [{ index, name, score }]
     rank(rows)                              - ადგილები; თანაბარ ქულას ერთი ადგილი აქვს
     podium(list, ranked, meta)              - შედეგები; meta(row) - პატარა წარწერა სახელის ქვეშ
   პარამეტრების ღილაკები და თემა - js/game-start.js.
   სტილი - css/teacher.css (.t-*), გუნდის ფერი - .team-0 … .team-3.
   ========================================================== */
(function () {
  "use strict";

  const { createEl } = window.IMS_UTILS;
  const { chips } = window.IMS_GAME_START;
  const TEAM_COUNTS = [2, 3, 4];
  const MEDALS = ["🥇", "🥈", "🥉"];

  function teams(countBox, namesBox, onChange) {
    const defaults = [1, 2, 3, 4].map((n) => "გუნდი " + n);
    const typed = defaults.slice();
    let count = 2;

    function render() {
      chips(countBox, TEAM_COUNTS.map((n) => ({ value: n, label: n + " გუნდი" })), count, (n) => {
        count = n;
        render();
        if (onChange) onChange();
      });
      namesBox.replaceChildren();
      for (let i = 0; i < count; i++) {
        const field = createEl("label", "gs-team team-" + i);
        const input = createEl("input", "tc-input");
        input.type = "text";
        input.maxLength = 20;
        input.value = typed[i];
        input.setAttribute("aria-label", "გუნდი " + (i + 1) + " - სახელი");
        input.addEventListener("input", () => { typed[i] = input.value; });
        field.append(input);
        namesBox.append(field);
      }
    }

    return {
      render: render,
      names: () => typed.slice(0, count).map((name, i) => name.trim() || defaults[i]),
    };
  }

  function scoreboard(list, rows, activeIndex) {
    list.replaceChildren(...rows.map((row) => {
      const active = row.index === activeIndex;
      const li = createEl("li", "t-score__team team-" + row.index + (active ? " is-active" : ""));
      if (active) li.setAttribute("aria-current", "true");
      li.append(createEl("span", "t-score__dot"), createEl("span", "t-score__name", row.name), createEl("strong", "t-score__value", String(row.score)));
      return li;
    }));
  }

  function rank(rows) {
    const sorted = rows.slice().sort((a, b) => b.score - a.score || a.index - b.index);
    return sorted.map((row) => Object.assign({}, row, { place: sorted.findIndex((r) => r.score === row.score) + 1 }));
  }

  function podium(list, ranked, meta) {
    list.replaceChildren(...ranked.map((row) => {
      const li = createEl("li", "t-podium__row team-" + row.index + " place-" + row.place);
      const text = createEl("span", "t-podium__text");
      text.append(createEl("strong", "t-podium__name", row.name), createEl("span", "t-podium__meta", meta(row)));
      li.append(createEl("span", "t-podium__medal", MEDALS[row.place - 1] || row.place + "."), text, createEl("strong", "t-podium__score", String(row.score)));
      return li;
    }));
  }

  window.IMS_TEAM_GAME = Object.freeze({ teams, scoreboard, rank, podium });
})();
