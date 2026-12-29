/* ==========================================================
   ისტორიის სამყარო - ავტორიზაციის ლოგიკა
   ----------------------------------------------------------
   საცავი, სესია და თემა - js/storage.js (window.IMS_STORE).
   უკვე შესული მომხმარებლის გადამისამართებას აკეთებს
   storage.js (data-auth="guest-only").

   შენიშვნა: ეს მხოლოდ ბრაუზერის (client-side) ავტორიზაციაა.
   პაროლი არ ინახება ღია სახით - ინახება SHA-256 ჰეში მარილით,
   მაგრამ რეალური დაცვისთვის საჭიროა სერვერი.
   ========================================================== */

(function () {
  "use strict";

  const store = window.IMS_STORE;
  if (store.isLoggedIn()) return; // გადამისამართება უკვე მიმდინარეობს
  const data = window.IMS_DATA;                    // კურსების სია (კლასის არჩევისთვის)
  const { createEl, toRoman } = window.IMS_UTILS;  // js/utils.js

  const REDIRECT_DELAY_MS = 900;
  const NAME_MIN = 2;
  const NAME_MAX = 30;
  const PASSWORD_MIN = 6;
  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  /* ---------- პაროლის ჰეშირება (Web Crypto) ---------- */

  function bufferToHex(buffer) {
    return Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  function generateSalt() {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return bufferToHex(bytes.buffer);
  }

  async function hashPassword(password, salt) {
    if (!window.crypto || !crypto.subtle) {
      throw new Error("NO_CRYPTO");
    }
    const data = new TextEncoder().encode(salt + ":" + password);
    const digest = await crypto.subtle.digest("SHA-256", data);
    return bufferToHex(digest);
  }

  /* ---------- DOM ---------- */

  const form = document.getElementById("authForm");
  const formTitle = document.getElementById("formTitle");
  const formSub = document.getElementById("formSub");
  const roleStep = document.getElementById("roleStep");
  const gradeBox = document.getElementById("gradeBox");
  const roleButtons = document.querySelectorAll('.au-role[role="radio"]');
  const message = document.getElementById("formMessage");
  const nameField = document.getElementById("nameField");
  const nameInput = document.getElementById("name");
  const emailInput = document.getElementById("email");
  const passwordInput = document.getElementById("password");
  const passwordHint = document.getElementById("passwordHint");
  const passwordToggle = document.getElementById("passwordToggle");
  const submitBtn = document.getElementById("submitBtn");
  const guestBtn = document.getElementById("guestBtn");
  const switchBtn = document.getElementById("switchToRegister");
  const tabs = document.querySelectorAll(".tab");

  let mode = "login"; // "login" | "register"
  let busy = false;
  let sessionStarted = false;

  /* ---------- შეტყობინებები (მხოლოდ textContent - XSS დაცვა) ---------- */

  function showMessage(text, type) {
    message.textContent = text;
    message.className = "alert " + (type === "success" ? "alert--success" : "alert--error");
    message.setAttribute("role", type === "success" ? "status" : "alert");
    message.hidden = false;
  }

  function clearMessage() {
    message.textContent = "";
    message.hidden = true;
    switchBtn.hidden = true;
    [nameInput, emailInput, passwordInput].forEach((el) => el.removeAttribute("aria-invalid"));
  }

  function markInvalid(input, text) {
    input.setAttribute("aria-invalid", "true");
    input.focus();
    showMessage(text, "error");
  }

  /* ---------- რეჟიმის გადართვა ---------- */

  function setMode(newMode) {
    mode = newMode;
    const isRegister = mode === "register";

    tabs.forEach((tab) => {
      const active = tab.dataset.mode === mode;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      if (active) form.setAttribute("aria-labelledby", tab.id);
    });

    nameField.hidden = !isRegister;
    roleStep.hidden = !isRegister;
    passwordHint.hidden = !isRegister;
    nameInput.required = isRegister;
    passwordInput.autocomplete = isRegister ? "new-password" : "current-password";

    formTitle.textContent = isRegister ? "ანგარიშის შექმნა" : "კეთილი იყოს შენი დაბრუნება";
    formSub.textContent = isRegister ? "ორი ნაბიჯი - და აპი შენს კურსზე გაიხსნება." : "შედი ელფოსტით და პაროლით.";
    submitBtn.textContent = isRegister ? "ანგარიშის შექმნა" : "შესვლა";

    clearMessage();
  }

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => setMode(tab.dataset.mode));
    tab.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        const next = mode === "login" ? "register" : "login";
        setMode(next);
        document.querySelector('.tab[data-mode="' + next + '"]').focus();
      }
    });
  });

  /* ---------- პაროლის ჩვენება / დამალვა ---------- */

  passwordToggle.addEventListener("click", () => {
    const show = passwordInput.type === "password";
    passwordInput.type = show ? "text" : "password";
    passwordToggle.setAttribute("aria-pressed", String(show));
    passwordToggle.setAttribute("aria-label", show ? "პაროლის დამალვა" : "პაროლის ჩვენება");
    document.getElementById("passwordToggleIcon").setAttribute("href", show ? "#ic-eye-off" : "#ic-eye");
  });

  /* ---------- სესიის დაწყება და გადამისამართება ---------- */

  function setBusy(state) {
    busy = state;
    submitBtn.disabled = state;
    guestBtn.disabled = state;
  }

  function beginSession(profile) {
    if (!store.startSession(profile)) {
      showMessage("მონაცემების შენახვა ვერ მოხერხდა. შეამოწმე ბრაუზერის პარამეტრები.", "error");
      return;
    }
    sessionStarted = true;
    // წინა ანგარიშის ავტორის რეჟიმი ახალს არ გადაჰყვება (index.html?author=1 - შეგნებული ჩართვა, რჩება)
    if (new URLSearchParams(window.location.search).get("author") !== "1") store.setAuthor(false);
    // სახელი გამოდის მხოლოდ textContent-ით
    showMessage("მოგესალმებით, " + profile.name + "!", "success");
    setTimeout(() => store.redirect(store.homeUrl()), REDIRECT_DELAY_MS);
  }

  /* ---------- მეილის ხშირი შეცდომები: gmial.com → „ხომ არ გულისხმობდი …@gmail.com?“ ----------
     მხოლოდ მინიშნებაა: სწორია თუ არა მეილი, ამას სერვერის ეტაპზე წერილი დაადასტურებს. */

  const MAIL_DOMAINS = ["gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "icloud.com", "mail.ru"];
  // ნამდვილი მისამართები, რომლებიც ზემოთ ჩამოთვლილებს ჰგავს - ამაზე არ ვეკითხებით
  const OTHER_DOMAINS = ["mail.com", "ymail.com", "email.com", "googlemail.com", "gmx.com", "live.com", "me.com", "bk.ru"];

  /** რამდენი შეცდომით განსხვავდება ორი სიტყვა (ასოს გამოტოვება, დამატება, შეცვლა, ადგილის გაცვლა). */
  function typoDistance(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
          d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
        }
      }
    }
    return d[a.length][b.length];
  }

  /** შესწორებული მეილი, თუ დომენი ცნობილს ჰგავს, მაგრამ არ ემთხვევა; სხვა შემთხვევაში null. */
  function suggestEmail(email) {
    const at = email.lastIndexOf("@");
    if (at < 1) return null;
    const domain = email.slice(at + 1);
    if (!domain || MAIL_DOMAINS.includes(domain) || OTHER_DOMAINS.includes(domain)) return null;
    // gmail და icloud მხოლოდ .com-ზეა (gmail.ge არ არსებობს)
    const onlyCom = /^(gmail|icloud)\.[a-z.]+$/.exec(domain);
    const match = onlyCom ? onlyCom[1] + ".com"
      : MAIL_DOMAINS.find((known) => typoDistance(domain, known) <= (known.length > 8 ? 2 : 1));
    return match ? email.slice(0, at + 1) + match : null;
  }

  const emailSuggest = document.getElementById("emailSuggest");
  const emailSuggestNote = document.getElementById("emailSuggestNote"); // „კიდევ ერთხელ დააჭირე“ - შეჩერების შემდეგ
  const SUGGEST_DELAY_MS = 600; // წერის დროს არ ვაწყვეტინებთ
  let suggestTimer = null;
  let askedEmail = null; // რომელ მეილზე უკვე ვკითხეთ - მეორე დაჭერაზე ვენდობით

  /** აჩვენებს (ან მალავს) მინიშნებას; აბრუნებს შემოთავაზებულ მეილს ან null-ს. */
  function renderSuggestion() {
    clearTimeout(suggestTimer);
    const email = emailInput.value.trim().toLowerCase();
    const fixed = store.findAccount(email) ? null : suggestEmail(email);
    emailSuggest.hidden = !fixed;
    emailSuggestNote.hidden = true;
    if (fixed) {
      emailSuggest.dataset.email = fixed;
      emailSuggest.replaceChildren("ხომ არ გულისხმობდი ", createEl("b", "", fixed), "?");
    }
    return fixed;
  }

  emailInput.addEventListener("input", () => {
    clearTimeout(suggestTimer);
    emailSuggest.hidden = true;
    emailSuggestNote.hidden = true;
    suggestTimer = setTimeout(renderSuggestion, SUGGEST_DELAY_MS);
  });

  emailSuggest.addEventListener("click", () => {
    emailInput.value = emailSuggest.dataset.email;
    emailSuggest.hidden = true;
    emailSuggestNote.hidden = true;
    clearMessage();
    passwordInput.focus();
  });

  /* ---------- ვალიდაცია ---------- */

  function validate() {
    const name = nameInput.value.trim().replace(/\s+/g, " ");
    const email = emailInput.value.trim().toLowerCase();
    const password = passwordInput.value;

    if (mode === "register" && (name.length < NAME_MIN || name.length > NAME_MAX)) {
      markInvalid(nameInput, "სახელი უნდა შეიცავდეს " + NAME_MIN + "-" + NAME_MAX + " სიმბოლოს.");
      return null;
    }
    const suggested = renderSuggestion();
    if (!EMAIL_PATTERN.test(email)) {
      markInvalid(emailInput, "შეიყვანე სწორი ელ-ფოსტა.");
      return null;
    }
    if (password.length < PASSWORD_MIN) {
      markInvalid(passwordInput, "პაროლი უნდა იყოს მინიმუმ " + PASSWORD_MIN + " სიმბოლო.");
      return null;
    }
    // რეგისტრაცია საეჭვო მეილით: ერთხელ ვაჩერებთ, მეორე დაჭერაზე - ვუშვებთ
    if (mode === "register" && suggested && askedEmail !== email) {
      askedEmail = email;
      emailSuggestNote.hidden = false;
      emailInput.setAttribute("aria-invalid", "true");
      emailInput.focus();
      return null;
    }
    return { name, email, password };
  }

  /* ---------- რეგისტრაცია / შესვლა ---------- */

  async function register({ name, email, password }) {
    if (store.findAccount(email)) {
      markInvalid(emailInput, "ეს ელ-ფოსტა უკვე დარეგისტრირებულია. სცადე შესვლა.");
      return;
    }

    const salt = generateSalt();
    const passwordHash = await hashPassword(password, salt);
    const profile = store.createProfile(name, email, false);
    applyChoice(profile);

    const users = store.getUsers();
    users[email] = {
      salt: salt,
      passwordHash: passwordHash,
      createdAt: new Date().toISOString(),
      profile: profile,
    };

    if (!store.saveUsers(users)) {
      showMessage("ანგარიშის შენახვა ვერ მოხერხდა.", "error");
      return;
    }
    openHome(profile, true);
    beginSession(profile);
  }

  async function login({ email, password }) {
    const account = store.findAccount(email);
    // ერთნაირი შეტყობინება - არ ვამჟღავნებთ, არსებობს თუ არა ელ-ფოსტა
    const failText = "ელ-ფოსტა ან პაროლი არასწორია.";

    if (!account) {
      // სერვერი ჯერ არ გვაქვს: ანგარიში მხოლოდ იმ ბრაუზერშია, სადაც შეიქმნა.
      // ამიტომ პირდაპირ ვეუბნებით, რომ აქ ასეთი ანგარიში არ არის, და რეგისტრაციას ვთავაზობთ.
      showMessage(
        "ამ ბრაუზერში ასეთი ანგარიში არ არის. ანგარიში ინახება მხოლოდ იმ მოწყობილობაზე, სადაც შექმენი - აქ ახალი რეგისტრაცია გჭირდება.",
        "error"
      );
      switchBtn.hidden = false;
      return;
    }

    const hash = await hashPassword(password, account.salt);
    if (hash !== account.passwordHash) {
      passwordInput.setAttribute("aria-invalid", "true");
      showMessage(failText, "error");
      return;
    }

    const profile = Object.assign(store.createProfile("", email, false), account.profile);
    // მასწავლებლის ანგარიში იხსნება teacher.html-ზე, სხვა - არჩეული კურსის დაფაზე/კაბინეტში
    openHome(profile);
    beginSession(profile);
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (busy) return;
    clearMessage();

    const data = validate();
    if (!data) return;

    setBusy(true);
    try {
      if (mode === "register") {
        await register(data);
      } else {
        await login(data);
      }
    } catch (err) {
      showMessage(
        err && err.message === "NO_CRYPTO"
          ? "ბრაუზერი არ უჭერს მხარს დაშიფვრას. გახსენი გვერდი localhost-ით ან HTTPS-ით."
          : "დაფიქსირდა შეცდომა. სცადე თავიდან.",
        "error"
      );
    } finally {
      // წარმატების შემთხვევაში ღილაკები გათიშული რჩება გადამისამართებამდე
      if (!sessionStarted) setBusy(false);
    }
  });

  switchBtn.addEventListener("click", () => {
    setMode("register"); // ელ-ფოსტა და პაროლი ველებში რჩება
    nameInput.focus();
  });

  /* ---------- სტუმარი ---------- */

  guestBtn.addEventListener("click", async () => {
    if (busy) return;
    clearMessage();
    setBusy(true);
    // ადრინდელი სტუმრის პროფილი აღდგება (პროგრესი და სიცოცხლეები არ ნულდება)
    const profile = store.loadGuestProfile() || store.createProfile("სტუმარი", null, true);
    if (mode === "register") applyChoice(profile); // რეგისტრაციის ფორმიდან - არჩეული კურსით
    else if (!profile.grade && profile.role !== "teacher") {
      // „შესვლის“ ფორმაში კლასი არ ირჩევა - ვკითხოთ
      const picked = await window.IMS_GRADE_PICKER.choose(null);
      if (!picked) { setBusy(false); return; }
      profile.grade = picked;
    }
    openHome(profile);
    beginSession(profile);
    if (!sessionStarted) setBusy(false);
  });

  /* ---------- ვინ ხარ? სკოლის მოსწავლე (+ კლასი), აბიტურიენტი ან მასწავლებელი (→ teacher.html) ---------- */

  // კლასის არჩევანში თითო კლასი ერთხელ ჩანს (მეორე საგანი - subject: "world" - დაფაზე ირჩევა)
  const schoolCourses = data.courses.filter((c) => c.mode !== "exam" && !c.subject);
  const examCourse = data.courses.find((c) => c.mode === "exam");
  const saved = data.getCourse(store.readString(store.KEYS.selectedCourse));
  let role = store.homeUrl() === store.URLS.teacher ? "teacher" : saved && saved.mode === "exam" ? "abit" : "school";
  const savedGrade = saved && saved.mode !== "exam" && schoolCourses.find((c) => c.badge === saved.badge);
  let grade = savedGrade ? savedGrade.id : schoolCourses[0].id;

  function renderChoice() {
    roleButtons.forEach((b) => {
      const on = b.dataset.role === role;
      b.setAttribute("aria-checked", String(on));
      b.tabIndex = on ? 0 : -1;
    });
    gradeBox.hidden = role !== "school";
    gradeBox.querySelectorAll(".au-grade").forEach((b) => {
      const on = b.dataset.course === grade;
      b.setAttribute("aria-checked", String(on));
      b.tabIndex = on ? 0 : -1;
    });
  }

  /** ფორმის არჩევანი იწერება პროფილში: როლი და კლასი. */
  function applyChoice(profile) {
    const isTeacher = role === "teacher";
    profile.role = isTeacher ? "teacher" : "student";
    profile.grade = isTeacher ? "" : role === "abit" && examCourse ? examCourse.id : grade;
  }

  /** აპი იხსნება პროფილის „სახლზე“: მასწავლებელი - teacher.html, მოსწავლე - თავისი კლასი.
      ბოლოს არჩეული საგანი რჩება, თუ ამავე კლასისაა (fresh - ახალი ანგარიში: კლასის მთავარი კურსი). */
  function openHome(profile, fresh) {
    if (profile.role === "teacher") { store.setTeacherHome(true); return; }
    const own = data.gradeOf(profile.grade);
    const last = data.getCourse(store.readString(store.KEYS.selectedCourse));
    const keepLast = last && !fresh && (!own || data.gradeOf(last.id) === own);
    data.selectCourse(keepLast ? last.id : own || schoolCourses[0].id);
  }

  schoolCourses.forEach((c) => {
    const b = createEl("button", "au-grade", toRoman(Number(c.badge)) || c.badge);
    b.type = "button";
    b.setAttribute("role", "radio");
    b.setAttribute("aria-label", c.title);
    b.dataset.course = c.id;
    b.addEventListener("click", () => { grade = c.id; renderChoice(); });
    gradeBox.append(b);
  });

  roleButtons.forEach((b) => b.addEventListener("click", () => { role = b.dataset.role; renderChoice(); }));
  renderChoice();

  /* ---------- ინიციალიზაცია ---------- */

  store.bindThemeToggle(document.getElementById("themeToggle"));

  // „📲 დაყენება“ - ჩანს მხოლოდ მაშინ, როცა ბრაუზერი დაყენებას გვთავაზობს
  const installBtn = document.getElementById("installBtn");
  store.onInstallStateChange((state) => {
    installBtn.hidden = state !== "available";
  });
  installBtn.addEventListener("click", () => store.promptInstall());

  // ამ ბრაუზერში ჯერ არავინ დარეგისტრირებულა → ვიწყებთ რეგისტრაციით
  setMode(Object.keys(store.getUsers()).length ? "login" : "register");

  // Messenger / Instagram / Facebook / TikTok-ის შიდა ბრაუზერი
  if (/FBAN|FBAV|FB_IAB|Messenger|Instagram|TikTok|musical_ly/i.test(navigator.userAgent)) {
    document.getElementById("inAppWarning").hidden = false;
  }
})();
