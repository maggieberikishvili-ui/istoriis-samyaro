/* ==========================================================
   Edubba - „ჩემი საგანძური“ (treasury.html)
   ----------------------------------------------------------
   „თარო“: თითო ბლოკს (ქვეთავს ან თავს) თითო განძი, ქვემოთ - ყელსაბამი.
   ლოგიკა და ნახატები - js/treasure.js. კომპიუტერზე - ბილიკის ჩარჩო (js/side.js):
   მარცხნივ კურსზე დაჭერა თაროს ცვლის, ქვები და გახსნები მარჯვენა სვეტშია.
   ახალი ლითონი (ბრინჯაო/ვერცხლი/ოქრო) ერთხელ „გამოჩნდება“ ანიმაციით;
   ნანახი ლითონები ინახება profile.treasury-ში. ტექსტი - მხოლოდ textContent-ით.
   ========================================================== */
(function () {
  "use strict";

  const { createEl, iconEl, fillSwitch } = window.IMS_UTILS;
  const store = window.IMS_STORE;
  const data = window.IMS_DATA;
  const T = window.IMS_TREASURE;
  const gems = window.IMS_GEMS;

  if (!store.requireAuth()) return;
  const daily = store.checkDaily();
  if (!daily) return;
  let profile = daily.profile;

  const $ = (id) => document.getElementById(id);
  const el = {
    tabs: $("courseTabs"),
    pct: $("pct"),
    pctText: $("pctText"),
    bar: $("bar"),
    unlocks: $("unlocks"),
    shelfNote: $("shelfNote"),
    shelf: $("shelf"),
    reveal: $("reveal"),
    revealStage: $("revealStage"),
    revealKicker: $("revealKicker"),
    revealArt: $("revealArt"),
    revealGems: $("revealGems"),
    revealTitle: $("revealTitle"),
    revealText: $("revealText"),
    revealClose: $("revealClose"),
  };

  store.bindThemeToggle($("themeToggle"));

  let courseId = data.myCourseId();
  const side = window.IMS_SIDE.mount({ active: "jar", courses: "toggle", selected: courseId, onCourse: openCourse });

  /* ---------- საგნის გადამრთველი (ერთ სვეტად; კომპიუტერზე - მარცხენა სვეტი) ---------- */

  /** მოსწავლეს - თავისი კლასის საგნები; ვინც ყველა კლასს ხედავს (მასწავლებელი, ავტორი) - სადაც რამე გავლილია + მიმდინარე. */
  function tabCourses() {
    const courses = data.myCourses();
    if (!data.seesAllCourses()) return courses;
    return courses.filter((c) => c.id === courseId || profile.completedLessons.some((id) => id.startsWith(c.lessonPrefix)));
  }

  function renderTabs() {
    const courses = tabCourses();
    const brief = courses.length < 4 && courses.every((c) => c.short);
    const focused = el.tabs.contains(document.activeElement);
    el.tabs.hidden = courses.length < 2;
    fillSwitch(el.tabs, courses.map((c) => ({ id: c.id, text: brief ? c.short[1] : c.title })), courseId, openCourse);
    if (focused) el.tabs.querySelector(".is-on").focus();
  }

  /* ---------- პროგრესი და გახსნები ---------- */

  function renderProgress(course) {
    const p = T.progress(course, profile);
    el.pct.textContent = p.pct + "%";
    el.pctText.textContent = p.done + " / " + p.total + " ქვა";
    el.bar.style.setProperty("--progress", p.pct + "%");
    el.bar.setAttribute("aria-valuenow", String(p.pct));
    el.bar.setAttribute("aria-label", "კლასის პროგრესი: " + p.pct + "%");
    el.bar.querySelectorAll("[data-pct]").forEach((mark) => {
      mark.classList.toggle("is-on", p.pct >= Number(mark.dataset.pct));
    });

    const need = (pct) => Math.max(0, Math.ceil((p.total * pct) / 100) - p.done);
    const unit = course.chapters.some((ch) => (ch.sections || []).length) ? "ქვეთავი" : "თავი";
    const items = [
      { icon: "ur", title: "ურის სამეფო თამაში", on: T.firstBlockDone(course, profile), lockText: "პირველი დასრულებული " + unit, href: "games.html?course=" + course.id },
      { icon: "star", title: "ურის დაფაზე ლაჟვარდის ჩასმები", on: p.pct >= T.UNLOCK_INLAY, lockText: T.UNLOCK_INLAY + "% · კიდევ " + need(T.UNLOCK_INLAY) + " გაკვეთილი" },
      { icon: "tune", title: "ფრიზის ფერის არჩევა", on: T.friezeUnlocked(profile), lockText: T.UNLOCK_FRIEZE + "% · კიდევ " + need(T.UNLOCK_FRIEZE) + " გაკვეთილი", picker: true },
      { icon: "dingir", title: "ურის დაფა სრულად მოჭედილი", on: p.pct >= T.UNLOCK_FULL, lockText: T.UNLOCK_FULL + "% · კიდევ " + need(T.UNLOCK_FULL) + " გაკვეთილი" },
    ];
    el.unlocks.replaceChildren(...items.map((u) => {
      const li = createEl("li", "tsy-unlock" + (u.on ? " is-on" : "") + (u.picker && u.on ? " tsy-unlock--wide" : ""));
      li.append(iconEl("pg-ico tsy-unlock__icon", u.on ? u.icon : "lock"));
      const body = createEl("span", "tsy-unlock__body");
      const status = createEl("span", "tsy-unlock__state", u.on ? "გახსნილია" : u.lockText);
      if (u.on && u.href) {
        const link = createEl("a", "tsy-unlock__link", "თამაში");
        link.href = u.href;
        status.append(" · ", link);
      }
      body.append(createEl("b", "tsy-unlock__title", u.title), status);
      if (u.picker && u.on) body.append(friezePicker());
      li.append(body);
      return li;
    }));
  }

  /* ---------- ფრიზის ფერი (დაფის ზედა და ქვედა ორნამენტი) ---------- */

  const FRIEZE_NAMES = { lapis: "ლაჟვარდი", carnelian: "სარდიონი", gold: "ოქრო", clay: "თიხა" };

  function friezePicker() {
    const box = createEl("span", "tsy-frieze");
    box.append(createEl("span", "tsy-frieze__preview"));
    const group = createEl("span", "tsy-frieze__swatches");
    group.setAttribute("role", "radiogroup");
    group.setAttribute("aria-label", "ფრიზის ფერი");
    store.FRIEZE_COLORS.forEach((color) => {
      const btn = createEl("button", "tsy-swatch tsy-swatch--" + color);
      btn.type = "button";
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", String(profile.friezeColor === color));
      btn.setAttribute("aria-label", FRIEZE_NAMES[color]);
      btn.title = FRIEZE_NAMES[color];
      btn.addEventListener("click", () => {
        profile = store.updateProfile((p) => { p.friezeColor = color; }) || profile;
        store.applyFrieze(profile.friezeColor);
        group.querySelectorAll(".tsy-swatch").forEach((b) => {
          b.setAttribute("aria-checked", String(b === btn));
        });
      });
      group.append(btn);
    });
    box.append(group);
    return box;
  }

  /* ---------- თარო ---------- */

  function gemRow(course, block) {
    const row = createEl("span", "tsy-gems");
    block.lessons.forEach((lesson) => {
      const quality = store.gemState(profile, lesson.id);
      const kind = gems.kindFor(course.lessons.indexOf(lesson));
      row.append(quality
        ? gems.icon(kind, quality, store.gemDusty(profile, lesson.id))
        : gems.icon(null, "socket"));
    });
    return row;
  }

  function nextText(st, unit) {
    if (st.tier === "locked") return "დაიწყე ეს " + unit + " - გაიგებ, რა განძი იმალება.";
    if (st.tier === "progress") return (st.total - st.done) + " გაკვეთილი დარჩა ბრინჯაომდე.";
    if (st.tier === "bronze") return "ვერცხლამდე: გააპრიალე " + st.rough + " ნატეხი ქვა (გაიარე უშეცდომოდ).";
    if (st.tier === "silver") return "ოქრომდე: გაიმეორე კიდევ " + (st.total - st.reviewed) + " გაკვეთილი.";
    return "სრულად ბრწყინავს! ✦";
  }

  function itemCard(course, block) {
    const st = T.blockState(block, profile);
    const metal = T.isMetal(st.tier);
    const card = createEl("article", "pg-tile tsy-item tsy-item--" + st.tier);

    const art = createEl("div", "tsy-item__art");
    art.append(T.art(block.item.id, st.tier, { locked: !metal, question: st.tier === "locked" }));
    if (st.tier === "gold") {
      for (let k = 0; k < 3; k++) art.append(createEl("span", "tsy-sparkle tsy-sparkle--" + (k + 1), "✦"));
    }
    art.append(createEl("span", "tr-badge tsy-item__badge" + (metal ? " tr-badge--" + st.tier : ""), T.TIER_NAMES[st.tier]));
    card.append(art);

    card.append(
      createEl("h3", "tsy-item__name", st.tier === "locked" ? "დაფარული განძი" : block.item.name),
      createEl("p", "tsy-item__block", block.unit + " " + block.number + " · " + block.title)
    );
    const row = gemRow(course, block);
    row.setAttribute("role", "img");
    row.setAttribute("aria-label", st.done + " / " + st.total + " ქვა");
    card.append(row, createEl("p", "tsy-item__next", nextText(st, block.unit)));
    return card;
  }

  function renderShelf(course) {
    const list = T.blocks(course);
    const got = list.filter((b) => T.isMetal(T.blockState(b, profile).tier)).length;
    el.shelfNote.textContent = got + " / " + list.length + " განძი";
    el.shelf.replaceChildren(...list.map((b) => itemCard(course, b)));
  }

  /* ---------- ახალი განძის გამოჩენა ---------- */

  const REVEAL_TEXT = {
    bronze: "ქვებმა ბრინჯაოს განძი შექმნა. გააპრიალე ნატეხი ქვები - და ის ვერცხლად იქცევა.",
    silver: "ყველა ქვა გაპრიალებულია - განძი ვერცხლად იქცა! გაიმეორე გაკვეთილები და ოქროდ იქცევა.",
    gold: "ყველა გაკვეთილი გაიმეორე - განძი ოქროდ იქცა! ის უკან აღარ ჩამოდის.",
  };
  const KICKER = { bronze: "ბლოკი დასრულდა!", silver: "განძი გაბრწყინდა!", gold: "ოქროს განძი!" };

  let lastFocus = null;

  /** ერთ ვიზიტზე ერთი გამოჩენა - ბოლო ახალი; დახურვისას ყველა ახალი ნანახად ითვლება. */
  function maybeReveal(course) {
    const fresh = T.unseen(course, profile);
    if (!fresh.length) return;
    const { block, state } = fresh[fresh.length - 1];
    el.revealKicker.textContent = KICKER[state.tier];
    el.revealArt.replaceChildren(T.art(block.item.id, state.tier));
    el.revealGems.replaceChildren(...block.lessons.map((l, j) => {
      const icon = gems.icon(gems.kindFor(course.lessons.indexOf(l)), store.gemState(profile, l.id) || "polished");
      icon.classList.add("tsy-fly", "tsy-fly--" + (j % 8));
      return icon;
    }));
    el.revealTitle.textContent = block.item.name + " · " + T.TIER_NAMES[state.tier];
    el.revealText.textContent = block.unit + " " + block.number + ": " + REVEAL_TEXT[state.tier];
    el.revealStage.className = "tsy-reveal__stage tsy-reveal__stage--" + state.tier;

    lastFocus = document.activeElement;
    el.reveal.hidden = false;
    el.revealStage.classList.remove("is-go");
    void el.revealStage.offsetWidth; // ანიმაციის თავიდან გაშვება
    el.revealStage.classList.add("is-go");
    el.revealClose.focus();

    el.reveal.dataset.course = course.id;
  }

  function closeReveal() {
    if (el.reveal.hidden) return;
    el.reveal.hidden = true;
    const course = data.getCourse(el.reveal.dataset.course);
    const fresh = T.unseen(course, profile);
    profile = store.updateProfile((p) => {
      fresh.forEach((x) => { p.treasury[x.block.id] = x.state.tier; });
    }) || profile;
    side.update({ profile: profile }); // მენიუში „ახალი“ ქრება
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  el.revealClose.addEventListener("click", closeReveal);
  el.reveal.addEventListener("click", (e) => { if (e.target === el.reveal) closeReveal(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeReveal(); });

  /* ---------- ლეგენდა ---------- */

  [["legendBronze", "bronze"], ["legendSilver", "silver"], ["legendGold", "gold"]].forEach(([id, tier]) => {
    $(id).append(T.art("lyre", tier));
  });

  /* ---------- ყელსაბამი (იშვიათი მძივები, js/beads.js) ---------- */

  const B = window.IMS_BEADS;
  const NS = "http://www.w3.org/2000/svg";
  let beadSel = null;

  /* ძაფი - კვადრატული მრუდი; ფართოზე ფართო რკალი, ვიწროზე ღრმა „U“ (მძივები რომ არ დაპატარავდეს).
     მძივები ძაფზე თანაბარ მანძილზეა (სიგრძით, არა t-ით) - ასე „U“-ს ძირში აღარ იჭედება. */
  function neckGeom() {
    const narrow = $("neck").getBoundingClientRect().width < 600;
    return narrow
      ? { p0: [20, 14], p1: [260, 560], p2: [500, 14], box: "0 -10 520 330" }
      : { p0: [30, 18], p1: [450, 330], p2: [870, 18], box: "0 -10 900 228" };
  }

  function curve(g) {
    const at = (t) => [0, 1].map((i) => (1 - t) ** 2 * g.p0[i] + 2 * (1 - t) * t * g.p1[i] + t * t * g.p2[i]);
    const angle = (t) => {
      const d = [0, 1].map((i) => 2 * (1 - t) * (g.p1[i] - g.p0[i]) + 2 * t * (g.p2[i] - g.p1[i]));
      return (Math.atan2(d[1], d[0]) * 180) / Math.PI;
    };
    // სიგრძის ცხრილი: t → გავლილი მანძილი
    const N = 200;
    const len = [0];
    let prev = at(0);
    for (let i = 1; i <= N; i++) {
      const pt = at(i / N);
      len.push(len[i - 1] + Math.hypot(pt[0] - prev[0], pt[1] - prev[1]));
      prev = pt;
    }
    const total = len[N];
    const tAt = (frac) => {
      const want = frac * total;
      let i = 1;
      while (i < N && len[i] < want) i++;
      const seg = len[i] - len[i - 1] || 1;
      return (i - 1 + (want - len[i - 1]) / seg) / N;
    };
    return { at: at, angle: angle, tAt: tAt };
  }

  function beadTip(st) {
    const tip = $("neckTip");
    tip.replaceChildren();
    if (!st) return;
    const name = createEl("b", "", st.bead.name);
    const rest = st.got
      ? "მიღებულია ✓"
      : st.need && st.have >= st.need ? st.bead.cond + " ✓ - მძივი შემდეგი გაკვეთილის ან თამაშის ბოლოს დაემატება"
      : st.need ? st.bead.cond + " · ახლა " + st.have + " / " + st.need : st.bead.cond;
    tip.append(name, " - " + rest);
  }

  function renderNeck() {
    const states = B.state(profile);
    const byId = {};
    states.forEach((st) => { byId[st.bead.id] = st; });
    const svg = $("neck");
    const g = neckGeom();
    svg.setAttribute("viewBox", g.box);
    const c = curve(g);
    const n = B.ORDER.length;
    const fr0 = 0.06;
    const fr1 = 0.94;
    const ts = B.ORDER.map((_, i) => c.tAt(fr0 + ((fr1 - fr0) * i) / (n - 1)));

    let html = '<path class="bead-cord" d="M' + g.p0 + " Q" + g.p1 + " " + g.p2 + '"/>';
    ts.slice(0, -1).forEach((t, i) => {
      const pt = c.at((t + ts[i + 1]) / 2);
      html += '<circle class="bead-spacer" cx="' + pt[0] + '" cy="' + pt[1] + '" r="4"/>';
    });
    svg.innerHTML = html;

    B.ORDER.forEach((id, i) => {
      const st = byId[id];
      const pt = c.at(ts[i]);
      const slot = document.createElementNS(NS, "g");
      slot.setAttribute("class", "bead-slot" + (beadSel === id ? " is-sel" : ""));
      slot.setAttribute("tabindex", "0");
      slot.setAttribute("role", "button");
      slot.setAttribute("aria-pressed", String(beadSel === id));
      slot.setAttribute("aria-label", st.bead.name + (st.got ? " - მიღებულია" : " - ჯერ არა: " + st.bead.cond));
      slot.setAttribute("transform", "translate(" + pt[0] + " " + pt[1] + ") rotate(" + c.angle(ts[i]) + ") scale(" + (B.BIG[id] || 1.7) + ") translate(-20 -20)");
      slot.innerHTML = '<circle class="bead-ring" cx="20" cy="20" r="17"/>' + B.inner(st.bead, !st.got);
      slot.addEventListener("click", () => pickBead(id));
      slot.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          pickBead(id);
        }
      });
      svg.append(slot);
    });
    $("neckCount").textContent = states.filter((st) => st.got).length + " / " + states.length;
    beadTip(beadSel ? byId[beadSel] : null);
  }

  function renderBeadGroups() {
    const states = B.state(profile);
    const byId = {};
    states.forEach((st) => { byId[st.bead.id] = st; });
    $("beadGroups").replaceChildren(...B.GROUPS.map((G) => {
      const sec = createEl("section", "bead-grp");
      const title = createEl("h3", "bead-grp__title");
      title.append(window.IMS_ICONS.el(G.icon), G.title);
      sec.append(title, createEl("p", "bead-grp__lead", G.lead));
      G.beads.forEach((b) => {
        const st = byId[b.id];
        const row = createEl("div", "bead-row" + (beadSel === b.id ? " is-sel" : ""));
        const text = createEl("div", "bead-row__text");
        text.append(createEl("b", "bead-row__name", b.name), createEl("span", "bead-row__cond", b.cond));
        if (st.need && !st.got) {
          const bar = createEl("div", "bead-bar");
          const fill = createEl("span", "bead-bar__fill");
          fill.style.setProperty("--bead-pct", Math.round((st.have / st.need) * 100) + "%");
          bar.append(fill);
          text.append(bar);
        }
        if (b.fact) text.append(createEl("p", "bead-row__fact", b.fact));
        const ready = st.need && !st.got && st.have >= st.need;
        const status = st.got ? "მიღებულია" : ready ? "შემდეგ გაკვეთილზე" : st.need ? st.have + " / " + st.need : "ჯერ არა";
        row.append(B.svg(b, !st.got, "bead-row__art"), text,
          createEl("span", "bead-status " + (st.got ? "bead-status--got" : "bead-status--no"), status));
        sec.append(row);
      });
      return sec;
    }));
  }

  function pickBead(id) {
    beadSel = beadSel === id ? null : id;
    renderNeck();
    renderBeadGroups();
    const slot = $("neck").querySelector(".bead-slot.is-sel");
    if (slot) slot.focus();
  }

  // სერიის მძივს აქ არ ვაძლევთ (მხოლოდ შესვლა არ ითვლება) - ის შედეგის ეკრანზე ემატება
  renderNeck();
  renderBeadGroups();
  let neckResize = null;
  window.addEventListener("resize", () => {
    clearTimeout(neckResize);
    neckResize = setTimeout(renderNeck, 120);
  });

  /* ---------- სტარტი ---------- */

  /** საგნის შეცვლა (მარცხენა სვეტიდან ან გადამრთველიდან): თარო ადგილზე იცვლება, მისამართიც მიჰყვება. */
  function openCourse(id) {
    if (id === courseId) return;
    data.selectCourse(id);
    window.history.replaceState(null, "", store.URLS.treasury + "?" + new URLSearchParams({ course: id }).toString());
    select(id);
  }

  function select(id) {
    courseId = id;
    renderTabs();
    return data.load([id]).then(([course]) => {
      if (courseId !== id) return;
      renderProgress(course);
      renderShelf(course);
      side.update({ profile: profile, courseId: id });
      maybeReveal(course);
    }, data.showLoadError);
  }

  // „ახალი მძივი“ შედეგის ეკრანიდან (treasury.html#beads): თარო ყელსაბამს ქვემოთ სწევს - ჩვენებაც მის შემდეგ
  select(courseId).then(() => {
    if (window.location.hash === "#beads") $("beads").scrollIntoView();
  });
})();
