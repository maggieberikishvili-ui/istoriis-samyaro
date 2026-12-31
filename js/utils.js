/* ==========================================================
   ისტორიის სამყარო - საერთო დამხმარე ფუნქციები
   ----------------------------------------------------------
   ერთი ადგილი ფუნქციებისთვის, რომლებიც რამდენიმე გვერდს
   სჭირდება (lesson, games, dashboard, teacher, decide). ახალი ასლები
   სხვა ფაილებში ნუ დაემატება - აქ დაამატე.
   ჩატვირთვა: <script src="js/utils.js" defer></script> გვერდის
   სკრიპტამდე.
   ========================================================== */

(function () {
  "use strict";

  /** DOM ელემენტი კლასით და (სურვილისამებრ) ტექსტით. */
  function createEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  /** მასივის არეული ასლი (ორიგინალი არ იცვლება). */
  function shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  /** შერევა seed-ით (mulberry32): ერთი seed ყოველთვის ერთსა და იმავე რიგს იძლევა. აბრუნებს shuffle-ის მსგავს ფუნქციას. */
  function seededShuffle(seed) {
    let a = seed >>> 0;
    const next = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return (list) => {
      const arr = list.slice();
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    };
  }

  /** რიცხვი რომაულად (1–39): 4 → IV. */
  function toRoman(n) {
    const map = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
    let out = "";
    map.forEach(([value, glyph]) => {
      while (n >= value) {
        out += glyph;
        n -= value;
      }
    });
    return out || String(n);
  }

  const MONTHS = ["იანვარი", "თებერვალი", "მარტი", "აპრილი", "მაისი", "ივნისი",
    "ივლისი", "აგვისტო", "სექტემბერი", "ოქტომბერი", "ნოემბერი", "დეკემბერი"];

  /** თარიღი ქართულად: „22 დეკემბერი“ (სხვა წლის - „22 დეკემბერი, 2025“). */
  function dayLabel(date) {
    const text = date.getDate() + " " + MONTHS[date.getMonth()];
    return date.getFullYear() === new Date().getFullYear() ? text : text + ", " + date.getFullYear();
  }

  /** ხატულა ელემენტში (js/icons.js): iconEl("pg-ico", "timer") → <span class="pg-ico"><svg…></span>. */
  function iconEl(className, icon) {
    const node = createEl("span", className);
    node.setAttribute("aria-hidden", "true");
    node.append(window.IMS_ICONS.el(icon));
    return node;
  }

  /**
   * საგნის/კლასის გადამრთველი (თამაშები, რვეული; სტილი - css/pages.css).
   *   options: [{ id, text }], selected: id, onPick(id). ორ-სამ მოკლე წარწერაზე - ერთი ზოლი, მეტზე - ღილაკები.
   */
  function fillSwitch(box, options, selected, onPick) {
    const row = options.length <= 3;
    box.className = row ? "pg-seg" : "pg-chips";
    box.replaceChildren(...options.map((o) => {
      const on = o.id === selected;
      const btn = createEl("button", (row ? "pg-seg__btn" : "pg-chip") + (on ? " is-on" : ""), o.text);
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(on));
      btn.addEventListener("click", () => onPick(o.id));
      return btn;
    }));
  }

  /** მთელ ეკრანზე გადართვა / დაბრუნება (პროექტორი). */
  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
  }

  /**
   * „ნამდვილად გსურს?“ - საიტის სტილის ფანჯარა window.confirm-ის ნაცვლად
   * (გაკვეთილიდან/თამაშიდან გასვლა, ანგარიშიდან გასვლა და სხვა შეუქცევადი ნაბიჯები).
   *   opts: { title, text, ok = "დიახ", cancel = "არა, დავრჩები", danger = true }
   * აბრუნებს Promise<boolean>-ს: true - დაადასტურა. Esc / ფონზე დაჭერა / „არა“ → false.
   * ფოკუსი თავიდან „არა“-ზეა - შემთხვევითი Enter არაფერს წაშლის (focusOk: true → „დიახ“-ზე, უვნებელი ფანჯრისთვის).
   */
  function confirmAction(opts) {
    const o = opts || {};
    return new Promise((resolve) => {
      const dialog = createEl("dialog", "confirm-dialog skin");
      dialog.setAttribute("aria-labelledby", "confirmTitle");
      // icon: "broken" → ხატულა სათაურის ზემოთ (გვერდს სჭირდება js/icons.js)
      if (o.icon && window.IMS_ICONS) {
        const icon = createEl("div", "confirm-dialog__icon");
        icon.append(window.IMS_ICONS.el(o.icon));
        dialog.classList.add("confirm-dialog--icon");
        dialog.append(icon);
      }
      const title = createEl("h2", "confirm-dialog__title", o.title || "ნამდვილად?");
      title.id = "confirmTitle";
      dialog.append(title);
      if (o.text) dialog.append(createEl("p", "confirm-dialog__text", o.text));
      const actions = createEl("div", "confirm-dialog__actions");
      const cancel = createEl("button", "btn btn--outline", o.cancel || "არა, დავრჩები");
      const ok = createEl("button", "btn " + (o.danger === false ? "" : "btn--danger"), o.ok || "დიახ");
      cancel.type = "button";
      ok.type = "button";
      actions.append(cancel, ok);
      dialog.append(actions);

      // პასუხი ერთხელ: ფანჯარა მაშინვე იხურება და იშლება (Esc-ზე ბრაუზერი თვითონ ხურავს → "close")
      let done = false;
      const close = (value) => {
        if (done) return;
        done = true;
        if (dialog.open) dialog.close();
        dialog.remove();
        resolve(value);
      };
      cancel.addEventListener("click", () => close(false));
      ok.addEventListener("click", () => close(true));
      dialog.addEventListener("click", (e) => { if (e.target === dialog) close(false); });
      dialog.addEventListener("close", () => close(false));

      (document.fullscreenElement || document.body).append(dialog);
      if (typeof dialog.showModal === "function") {
        dialog.showModal();
        (o.focusOk ? ok : cancel).focus();
      } else {
        dialog.remove();
        resolve(window.confirm((o.title || "") + (o.text ? "\n" + o.text : "")));
      }
    });
  }

  /** ხატულა და ტექსტი ერთ ელემენტში: iconText(btn, "redo", "კიდევ ერთხელ"); after - ხატულა ბოლოში („შემდეგი →“). */
  function iconText(node, icon, text, after) {
    const svg = window.IMS_ICONS.el(icon);
    node.replaceChildren(...(after ? [text + " ", svg] : [svg, " " + text]));
    return node;
  }

  /** შეფასება ვარსკვლავებით: n სავსე, დანარჩენი (max-მდე) - ცარიელი. */
  function starRow(n, max) {
    const row = createEl("span", "ims-stars");
    row.setAttribute("role", "img");
    row.setAttribute("aria-label", n + " ვარსკვლავი");
    for (let i = 0; i < Math.max(n, max || 0); i += 1) row.append(window.IMS_ICONS.el(i < n ? "star-full" : "star"));
    return row;
  }

  /** კურსის ნიშანი: კლასის ნომერი, აბიტურიენტებს - ხატულა. */
  function courseBadge(className, course) {
    return course.mode === "exam" ? iconEl(className, "exam") : createEl("span", className, course.badge);
  }

  window.IMS_UTILS = Object.freeze({ createEl, shuffle, seededShuffle, toRoman, dayLabel, iconEl, iconText, starRow, courseBadge, fillSwitch, toggleFullscreen, confirmAction });
})();
