// საიტის „კვამლის ტესტები“ - ნამდვილ ბრაუზერში ამოწმებს, რომ მთავარი გზები მუშაობს:
// რეგისტრაცია, ყველა გვერდი შეცდომების გარეშე, ყოველი გაკვეთილი ბოლომდე, XP-ის შენახვა,
// ტელეფონის სიგანე. ეშვება GitHub Actions-ში ყოველ push-ზე (npx playwright test).
const { test, expect } = require("@playwright/test");
const { solveLesson } = require("./lesson-solver");

const PAGES = ["dashboard", "lesson", "games", "quiz", "team-race", "team-memory", "decide", "whoami", "architect",
  "detective", "treasury", "progress", "notebook", "my-class", "class-test", "kings", "exam-guide", "exam"];

/** აგროვებს JS შეცდომებს, console.error-ს და CSP-ის დარღვევებს. */
function watchErrors(page) {
  const errors = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push("console: " + m.text());
  });
  page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (e) => {
      console.error("CSP: " + e.violatedDirective + " " + e.blockedURI);
    });
  });
  return errors;
}

let userCount = 0;
/** ახალი მოსწავლის რეგისტრაცია ფორმით → დაფა. */
async function register(page) {
  userCount += 1;
  await page.goto("index.html");
  await page.click("#tabRegister");
  await page.click("#roleStudent");
  await page.fill("#name", "ტესტი");
  await page.fill("#email", "test" + Date.now() + "-" + userCount + "@example.com");
  await page.fill("#password", "test-password-123");
  await page.click("#submitBtn");
  await page.waitForURL(/dashboard\.html/);
}

test("რეგისტრაცია → დაფა, გასვლა და ხელახლა შესვლა", async ({ page }) => {
  const errors = watchErrors(page);
  await register(page);
  const profile = await page.evaluate(() => window.IMS_STORE.loadProfile());
  expect(profile.name).toBe("ტესტი");
  // სესიის დასრულება → შესვლის გვერდზე უნდა დაგვაბრუნოს
  await Promise.all([page.waitForURL(/index\.html/), page.evaluate(() => window.IMS_STORE.logout())]);
  await page.goto("dashboard.html");
  await page.waitForURL(/index\.html/);
  expect(errors).toEqual([]);
});

test("ყველა გვერდი იხსნება შეცდომების გარეშე", async ({ page }) => {
  const errors = watchErrors(page);
  await register(page);
  for (const name of PAGES) {
    await page.goto(name + ".html");
    await page.waitForLoadState("networkidle");
    expect(errors, name + ".html").toEqual([]);
  }
});

/** პროფილის მენიუ → „კლასის შეცვლა“ → კლასი ფანჯრიდან. */
async function pickGrade(page, menuBtn, item, courseId) {
  await page.click(menuBtn);
  await page.click(item);
  await page.click('.grade-pick__item[data-course="' + courseId + '"]');
}

const cardIds = (page) => page.locator("#courseList .course-card").evaluateAll((els) => els.map((e) => e.id.replace("course-tab-", "")));

test("მოსწავლე მხოლოდ თავის კლასს ხედავს; კლასი იცვლება და პროგრესი რჩება", async ({ page }) => {
  const errors = watchErrors(page);
  await register(page);
  // მე-7 კლასი: ორივე საგანი, სხვა არაფერი - დაფაზე და თამაშებში
  await expect(page.locator("#courseList .course-card")).toHaveCount(2);
  expect(await cardIds(page)).toEqual(["grade-7", "grade-7-world"]);
  // სხვა კლასის მისამართიც თავის კლასს ხსნის
  await page.goto("games.html?course=grade-9");
  // ერთი წესი ყველა კლასში: პირველ გაკვეთილამდე ყველა თამაში დახურულია
  await expect(page.locator("#raceRecord")).toContainText("გაიხსნება 1 გაკვეთილის შემდეგ");
  await expect(page.locator(".pg-game:not(.is-locked)")).toHaveCount(0);
  await expect(page.locator("#courseChips button")).toHaveCount(2);
  await expect(page.locator("#hubCourse")).toContainText("მე-7 კლასი");
  await page.evaluate(() => window.IMS_STORE.updateProfile((p) => { p.completedLessons.push("g7-l1"); }));
  // „კლასის შეცვლა“ → მე-8: ერთი კურსი, თამაშებში არჩევანი აღარ ჩანს
  await page.goto("dashboard.html");
  await pickGrade(page, "[data-profile-btn]:visible", "#gradeBtn", "grade-8");
  await expect(page.locator("#courseList .course-card")).toHaveCount(1);
  expect(await cardIds(page)).toEqual(["grade-8"]);
  await page.goto("games.html");
  await expect(page.locator("#hubCourse")).toContainText("მე-8 კლასი");
  await expect(page.locator("#courseScope")).toBeHidden();
  const profile = await page.evaluate(() => window.IMS_STORE.loadProfile());
  expect(profile.grade).toBe("grade-8");
  expect(profile.completedLessons).toContain("g7-l1");
  // ავტორის რეჟიმშიც მხოლოდ თავისი კლასი ჩანს; ნიშანი „გამორთვით“ თამაშების გვერდზეცაა
  await page.goto("games.html?author=1");
  await expect(page.locator("#courseList .course-card")).toHaveCount(1);
  await expect(page.locator(".author-badge")).toBeVisible();
  await page.goto("dashboard.html");
  await expect(page.locator("#courseList .course-card")).toHaveCount(1);
  await page.click(".author-badge__off");
  await page.waitForLoadState("networkidle");
  await expect(page.locator(".author-badge")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("0 სიცოცხლე: ფანჯარა შუაში, უარი - დაფაზე რჩება, თანხმობა - აღდგენის სავარჯიშო", async ({ page }) => {
  const errors = watchErrors(page);
  await register(page);
  await page.evaluate(() => window.IMS_STORE.updateProfile((p) => { p.hearts = 0; }));
  await page.goto("dashboard.html");
  const dialog = page.locator(".confirm-dialog");
  // „გააგრძელე“ ბარათი → ფანჯარა, გაკვეთილი არ იხსნება
  await page.click("#continueCard");
  await expect(dialog).toContainText("სიცოცხლეები ამოიწურა");
  await page.click(".confirm-dialog button >> text=მოგვიანებით");
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL(/dashboard\.html/);
  // ბილიკის მიმდინარე გაკვეთილი → თანხმობა → სავარჯიშო
  await page.click('#chapterList [aria-current="step"]');
  await page.click(".confirm-dialog button >> text=აღდგენა");
  await page.waitForURL(/lesson\.html\?mode=practice&course=grade-7/);
  await expect(page.locator("#primaryBtn")).toBeVisible();
  // ბოლო სიცოცხლე გაკვეთილში იკარგება → ეკრანი აღდგენის ღილაკით; თავისით არსად გადადის
  await page.evaluate(() => window.IMS_STORE.updateProfile((p) => { p.hearts = 1; }));
  await page.goto("dashboard.html");
  await page.click("#continueCard");
  await page.waitForSelector("#primaryBtn");
  await page.evaluate(() => {
    const id = new URLSearchParams(window.location.search).get("lesson");
    const primary = document.getElementById("primaryBtn");
    for (const step of window.IMS_DATA.getLesson("grade-7", id).steps) {
      if (!["choice", "fill", "truefalse"].includes(step.type)) { primary.click(); continue; }
      const right = step.type === "truefalse" ? (step.answer ? "სწორია" : "მცდარია") : step.options[step.answer];
      Array.from(document.querySelectorAll("#stage .option")).find((o) => !o.textContent.includes(right)).click();
      primary.click(); // „შემოწმება“ - არასწორია
      primary.click(); // „გაგრძელება“
      return;
    }
  });
  await expect(page.locator("#gameOverScreen")).toBeVisible();
  expect(await page.evaluate(() => window.IMS_STORE.loadProfile().hearts)).toBe(0);
  await page.waitForTimeout(4500); // ადრე 4 წამში დაფაზე გადადიოდა
  await expect(page.locator("#gameOverScreen a[data-home]")).toHaveAttribute("href", "dashboard.html");
  await page.click("#gameOverRefill");
  await page.waitForURL(/lesson\.html\?mode=practice&course=grade-7/);
  await expect(page.locator("#primaryBtn")).toBeVisible();
  // ავტორს სიცოცხლე არ სჭირდება
  await page.goto("dashboard.html?author=1");
  await page.click("#continueCard");
  await page.waitForURL(/lesson\.html\?course=/);
  expect(errors).toEqual([]);
});

test("ერთ ბრაუზერში ორი ანგარიში: თითოს თავისი კლასი ეხსნება", async ({ page }) => {
  const errors = watchErrors(page);
  const signIn = async (email) => {
    await page.click("#tabLogin");
    await page.fill("#email", email);
    await page.fill("#password", "test-password-123");
    await page.click("#submitBtn");
    await page.waitForURL(/dashboard\.html/);
  };
  const logout = () => Promise.all([page.waitForURL(/index\.html/), page.evaluate(() => window.IMS_STORE.logout())]);
  await register(page); // მე-7
  const first = await page.evaluate(() => window.IMS_STORE.loadProfile().email);
  await logout();
  // მეორე: მე-9 კლასი
  await page.click("#tabRegister");
  await page.click('.au-grade[data-course="grade-9"]');
  await page.fill("#name", "და");
  await page.fill("#email", "sister" + Date.now() + "@example.com");
  await page.fill("#password", "test-password-123");
  await page.click("#submitBtn");
  await page.waitForURL(/dashboard\.html/);
  await expect(page.locator("#courseList .course-card")).toHaveCount(1);
  expect(await cardIds(page)).toEqual(["grade-9"]);
  await logout();
  await signIn(first);
  await expect(page.locator("#courseList .course-card")).toHaveCount(2);
  expect(await cardIds(page)).toEqual(["grade-7", "grade-7-world"]);
  // ავტორის რეჟიმი შემდეგ შესვლას არ გადაჰყვება: ისევ მხოლოდ თავისი კლასი
  await page.goto("dashboard.html?author=1");
  await expect(page.locator(".author-badge")).toBeVisible();
  await logout();
  await signIn(first);
  await expect(page.locator("#courseList .course-card")).toHaveCount(2);
  await expect(page.locator(".author-badge")).toHaveCount(0);
  await logout();
  // სტუმარი „შესვლის“ ფორმიდან: კლასს ვეკითხებით
  await page.click("#tabLogin");
  await page.click("#guestBtn");
  await page.click('.grade-pick__item[data-course="grade-10"]');
  await page.waitForURL(/dashboard\.html/);
  await expect(page.locator("#courseList .course-card")).toHaveCount(1);
  expect(await cardIds(page)).toEqual(["grade-10"]);
  expect(errors).toEqual([]);
});

test("მეილის შეცდომა: ხშირ შეცდომებზე მინიშნება ჩნდება, სწორ მეილებზე - არა", async ({ page }) => {
  const errors = watchErrors(page);
  await page.clock.install(); // მინიშნების 600 მწმ პაუზას არ ველოდებით
  await page.goto("index.html");
  await page.click("#tabRegister");
  const hint = page.locator("#emailSuggest");
  for (const bad of ["gmial.com", "gmail.ge", "gmal.com", "gmail.con", "gmail,com", "yaho.com", "hotmial.com", "outlok.com", "iclod.com"]) {
    await page.fill("#email", "nino@" + bad);
    await page.clock.runFor(700);
    await expect(hint, bad).toBeVisible();
  }
  for (const good of ["gmail.com", "mail.com", "ymail.com", "mail.ru", "bk.ru", "yahoo.fr", "tsu.ge", "example.com", "school.edu.ge"]) {
    await page.fill("#email", "nino@" + good);
    await page.clock.runFor(700);
    await expect(hint, good).toBeHidden();
  }
  expect(errors).toEqual([]);
});

test("მეილის შეცდომა: დაჭერა ასწორებს; რეგისტრაცია პირველად ჩერდება, მეორედ გადის", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("index.html");
  await page.click("#tabRegister");
  const hint = page.locator("#emailSuggest");
  // დაჭერა ასწორებს
  await page.fill("#email", "nino@gmial.com");
  await hint.click();
  await expect(page.locator("#email")).toHaveValue("nino@gmail.com");
  await expect(hint).toBeHidden();
  // საეჭვო მეილი: პირველად ვეკითხებით, მეორედ ვუშვებთ
  await page.fill("#name", "ნინო");
  await page.fill("#email", "nino@gmai.com");
  await page.fill("#password", "test-password-123");
  await page.click("#submitBtn");
  await expect(page.locator("#emailSuggestNote")).toBeVisible();
  await expect(page).toHaveURL(/index\.html/);
  await page.click("#submitBtn");
  await page.waitForURL(/dashboard\.html/);
  expect(errors).toEqual([]);
});

test("რეგისტრაცია აბიტურიენტად → პირდაპირ კაბინეტში", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("index.html");
  await page.click("#tabRegister");
  await page.click("#roleAbit");
  await expect(page.locator("#gradeBox")).toBeHidden();
  await page.fill("#name", "აბიტურიენტი");
  await page.fill("#email", "abit" + Date.now() + "@example.com");
  await page.fill("#password", "test-password-123");
  await page.click("#submitBtn");
  await page.waitForURL(/exam\.html/);
  await expect(page.locator(".ex-ch").first()).toBeVisible();
  // პროფილის ნიშანი ხსნის მენიუს, ლოგო - კაბინეტის ბმული
  await page.click("#exAvatarBtn");
  await expect(page.locator("#exMenu")).toBeVisible();
  await expect(page.locator("#exMenuName")).toHaveText("აბიტურიენტი");
  await page.keyboard.press("Escape");
  await expect(page.locator("#exMenu")).toBeHidden();
  await expect(page.locator(".ex-brand")).toHaveAttribute("href", "exam.html");
  expect(errors).toEqual([]);
});

test("რეგისტრაცია მასწავლებლად → ანგარიში, შემდეგ მასწავლებლის გვერდი; გასვლა და შესვლა", async ({ page }) => {
  const errors = watchErrors(page);
  const email = "teacher" + Date.now() + "@example.com";
  await page.goto("index.html");
  await page.click("#tabRegister");
  await page.click("#roleTeacher");
  await expect(page.locator("#gradeBox")).toBeHidden();
  await expect(page).toHaveURL(/index\.html/); // ანგარიშის გარეშე აღარ გადადის
  await page.fill("#name", "მასწავლებელი");
  await page.fill("#email", email);
  await page.fill("#password", "test-password-123");
  await page.click("#submitBtn");
  await page.waitForURL(/teacher\.html/);
  expect((await page.evaluate(() => window.IMS_STORE.loadProfile())).role).toBe("teacher");
  // კაბინეტის მენიუ → „გასვლა“ - „ნამდვილად გსურს?“ ფანჯრით
  await expect(page.locator(".ex-link--on")).toHaveText("მთავარი");
  await page.click("#tcLogout");
  await Promise.all([page.waitForURL(/index\.html/), page.click(".confirm-dialog button >> text=დიახ, გავალ")]);
  // ხელახლა შესვლა → ისევ მასწავლებლის გვერდი
  await page.click("#tabLogin");
  await page.fill("#email", email);
  await page.fill("#password", "test-password-123");
  await page.click("#submitBtn");
  await page.waitForURL(/teacher\.html/);
  expect(errors).toEqual([]);
});

/** ახალი ანგარიში როლით; კურსი მხოლოდ მოსწავლეს სჭირდება. აბრუნებს ელფოსტას. */
async function registerAs(page, role, name, course) {
  const email = role + Date.now() + "@example.com";
  await page.goto("index.html");
  await page.click("#tabRegister");
  if (role === "teacher") await page.click("#roleTeacher");
  else {
    await page.click("#roleStudent"); // კლასების სია მხოლოდ ამის შემდეგ ჩანს
    await page.click('#gradeBox [data-course="' + course + '"]');
  }
  await page.fill("#name", name);
  await page.fill("#email", email);
  await page.fill("#password", "test-password-123");
  await page.click("#submitBtn");
  await page.waitForURL(role === "teacher" ? /teacher\.html/ : /dashboard\.html/);
  return email;
}

/** სხვა ანგარიშით შესვლა ფორმიდან; url - სად უნდა გაიხსნას. */
async function loginAs(page, email, url) {
  await page.evaluate(() => window.IMS_STORE.logout());
  await page.waitForURL(/index\.html/);
  await page.click("#tabLogin");
  await page.fill("#email", email);
  await page.fill("#password", "test-password-123");
  await page.click("#submitBtn");
  await page.waitForURL(url);
}

/** ტელეფონის ბურგერ მენიუს გახსნა (js/drawer.js). */
async function openDrawer(page) {
  await page.click(".dr-top__burger");
  await expect(page.locator(".dr")).toBeVisible();
}

const TEACHER_PAGES = ["teacher", "teacher-lessons", "teacher-activities", "teacher-tests", "teacher-classes", "teacher-tasks"];

test("მასწავლებლის კაბინეტი: ყველა გვერდი, კომპიუტერი და ტელეფონი; მოსწავლეს არ ეხსნება", async ({ page }) => {
  const errors = watchErrors(page);
  await registerAs(page, "teacher", "მასწავლებელი");
  await page.goto("teacher-classes.html");
  await page.click("#demoBtn");
  await expect(page.locator("#studentsBody tr")).toHaveCount(10);
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 800 });
    for (const name of TEACHER_PAGES) {
      await page.goto(name + ".html");
      await expect(page.locator(".ex-link--on")).toHaveCount(1);
      await page.waitForLoadState("networkidle");
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(extra, name + " - " + width + "px").toBeLessThanOrEqual(0);
    }
  }
  // მოსწავლის დაფაზე მოხვედრილი მასწავლებელი კაბინეტში ბრუნდება
  await page.goto("dashboard.html");
  await page.waitForURL(/teacher\.html/);
  await page.evaluate(() => window.IMS_STORE.logout());
  await page.waitForURL(/index\.html/);
  await registerAs(page, "student", "მოსწავლე", "grade-8");
  for (const name of TEACHER_PAGES) {
    await page.goto(name + ".html");
    await page.waitForURL(/dashboard\.html/);
  }
  expect(errors).toEqual([]);
});

test("საკლასო თამაშების საწყისი ეკრანი: თემა ერთ ხაზად, წესები, მასალის შემოწმება", async ({ page }) => {
  const errors = watchErrors(page);
  await registerAs(page, "teacher", "მასწავლებელი");
  await page.goto("teacher-activities.html?course=grade-8&lesson=g8-l5");
  await expect(page.locator("#actCards .tc-game-card")).toHaveCount(7);
  const games = await page.evaluate(() => window.IMS_ACTIVITIES.list.map((a) => ({ title: a.title, url: window.IMS_ACTIVITIES.url(a, "grade-8", "g8-l5") })));
  for (const game of games) {
    await page.goto(game.url);
    await expect(page.locator("h1")).toHaveText(game.title);
    await expect(page.locator(".gs-rules li")).toHaveCount(3);
    await expect(page.locator(".gs-start, .gs-item").first()).toBeVisible();
    await expect(page.locator("#topicPanel:visible")).toHaveCount(0); // გაკვეთილების სია დახურულია
  }
  // რბოლას ერთი გაკვეთილი არ ჰყოფნის: შეტყობინება თემის ქვეშ, სია თავისით იხსნება
  await page.goto("team-race.html?course=grade-8&lesson=g8-l5");
  await page.click(".gs-start");
  await expect(page.locator("#setupError")).toBeVisible();
  await expect(page.locator("#topicPanel")).toBeVisible();
  await page.locator("#chapterList .t-check--chapter input").first().check();
  await expect(page.locator("#setupError")).toBeHidden();
  await expect(page.locator(".gs-topic__name")).toContainText("თავი I.");
  await page.click(".gs-start");
  await expect(page.locator("#readyTeam")).toHaveText("გუნდი 1");
  expect(errors).toEqual([]);
});

test("საკლასო თამაშები გუნდებით: ერთ ბლოკშია, რბოლა და მეხსიერების ბარათები ბოლომდე", async ({ page }) => {
  const errors = watchErrors(page);
  await registerAs(page, "teacher", "მასწავლებელი");
  await page.goto("teacher-activities.html?course=grade-8&lesson=g8-l12");
  await expect(page.locator("#actCards .tc-game-card")).toHaveCount(7);

  // მეხსიერების ბარათები: სამი გუნდი; შეცდომა → რიგი გადადის, წყვილი → იგივე გუნდი აგრძელებს
  await page.click(".tc-game-card--memory .ex-btn");
  await page.waitForURL(/team-memory\.html/);
  await expect(page.locator(".ex-nav .ex-link--on")).toHaveText("აქტივობები");
  await page.click("#teamCountChips .gs-chip >> nth=1");
  await page.fill("#teamNames input >> nth=0", "ვეფხვები");
  await page.click("#pairChips .gs-chip >> nth=0");
  await page.click(".gs-start");
  await expect(page.locator(".mem-card")).toHaveCount(12);
  const pairs = await page.evaluate(() => {
    const all = window.IMS_PAIRS.fromLessons(window.IMS_DATA.getCourse("grade-8").lessons);
    const found = {};
    document.querySelectorAll(".mem-card__text").forEach((x, i) => {
      const k = all.findIndex((p) => (x.closest(".mem-card--term") ? p.left : p.right) === x.textContent);
      (found[k] = found[k] || []).push(i);
    });
    return Object.values(found);
  });
  const flip = (i) => page.click(".mem-card >> nth=" + i);
  await flip(pairs[0][0]);
  await flip(pairs[1][0]);
  await expect(page.locator("#turnTeam")).toHaveText("ვეფხვები");
  await page.click("#mainBtn");
  await expect(page.locator("#turnTeam")).toHaveText("გუნდი 2");
  for (const [a, b] of pairs) {
    await flip(a);
    await flip(b);
  }
  await expect(page.locator("#turnTeam")).toHaveText("გუნდი 2");
  await page.click("#mainBtn");
  await expect(page.locator("#podium .t-podium__row")).toHaveCount(3);
  await expect(page.locator("#podium .place-1")).toContainText("გუნდი 26 წყვილი");

  // დროსთან რბოლა: ორი გუნდი, თითოს თავისი დრო
  await page.goto("teacher-activities.html");
  await expect(page.locator("#actLesson")).toHaveValue("g8-l12"); // თემა რჩება
  await page.click(".tc-game-card--race .ex-btn");
  await page.waitForURL(/team-race\.html/);
  await page.click(".gs-start");
  await page.evaluate(() => { const now = Date.now.bind(Date); window.skip = 0; Date.now = () => now() + window.skip; });
  const answer = (right) => page.evaluate((ok) => {
    const prompt = document.getElementById("qPrompt").textContent;
    const same = window.IMS_QUIZ.collectQuestions(window.IMS_DATA.getCourse("grade-8").lessons).filter((q) => q.prompt === prompt);
    const buttons = Array.from(document.querySelectorAll("#qOptions .t-option"));
    const isRight = (b) => same.some((q) => q.options[q.correct] === b.querySelector(".t-option__text").textContent);
    buttons.find((b) => isRight(b) === ok).click();
  }, right);
  const timeOver = () => page.evaluate(() => { window.skip += 70000; });
  await expect(page.locator("#readyTeam")).toHaveText("გუნდი 1");
  await page.click("#goBtn");
  await answer(true);
  await expect(page.locator("#scoreboard .team-0 .t-score__value")).toHaveText("10");
  await timeOver();
  await expect(page.locator("#readyTeam")).toHaveText("გუნდი 2");
  await page.click("#goBtn");
  await answer(false);
  await timeOver();
  await expect(page.locator("#podium .place-1")).toContainText("გუნდი 1");
  await expect(page.locator("#reviewList li")).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("მასწავლებელი: გაკვეთილი პასუხებით, თამაში იმავე თემით, მოსწავლის ხედი არაფერს ინახავს", async ({ page }) => {
  const errors = watchErrors(page);
  await registerAs(page, "teacher", "მასწავლებელი");
  await page.goto("teacher-lessons.html?course=grade-8");
  await page.waitForSelector(".tc-card");
  await page.click('.tc-toc__lesson >> nth=5');
  const id = new URL(page.url()).searchParams.get("lesson");
  const lesson = await page.evaluate((l) => { const x = window.IMS_DATA.getLesson("grade-8", l); return { title: x.title, questions: x.steps.filter((s) => window.IMS_DATA.isQuestion(s)).length }; }, id);
  await expect(page.locator("#lessonTitle")).toHaveText(lesson.title);
  await page.click("#tabQuestions");
  await expect(page.locator("#lessonBody .tc-q")).toHaveCount(lesson.questions);
  // აქტივობები → ვიქტორინა მხოლოდ ამ გაკვეთილით
  await page.click("#goGame");
  await page.click(".tc-game-card--quiz .ex-btn");
  await page.waitForURL(/quiz\.html/);
  await expect(page.locator(".gs-topic__name")).toContainText(lesson.title);
  await expect(page.locator(".ex-nav .ex-link--on")).toHaveText("აქტივობები");
  // მოსწავლის ხედი
  await page.goto("lesson.html?course=grade-8&lesson=" + id);
  await page.waitForSelector("#primaryBtn");
  const result = await page.evaluate(solveLesson, { course: "grade-8", lesson: id });
  expect(result.error, JSON.stringify(result)).toBeUndefined();
  const profile = await page.evaluate(() => window.IMS_STORE.loadProfile());
  expect([profile.xp, profile.completedLessons.length]).toEqual([0, 0]);
  expect(errors).toEqual([]);
});

test("ტესტის შედგენა: ორი ვარიანტი, პასუხების ფურცელი ემთხვევა, ბეჭდვა და შენახვა", async ({ page }) => {
  const errors = watchErrors(page);
  await page.addInitScript(() => { window.print = () => { window.printed = true; }; });
  await registerAs(page, "teacher", "მასწავლებელი");
  await page.goto("teacher-tests.html?course=grade-9");
  await page.locator("#testLessons .t-check--chapter input").first().check();
  await page.click("#testBuild");
  await expect(page.locator("#testSheet .tc-task")).toHaveCount(12);
  await page.locator(".tc-task__tools button >> text=ამოღება").first().click();
  await expect(page.locator("#testSheet .tc-task")).toHaveCount(11);
  await page.click("#testPrintBtn");
  expect(await page.evaluate(() => window.printed)).toBe(true);
  await expect(page.locator("#testPrint .tc-sheet")).toHaveCount(3);
  await expect(page.locator("#savedList .tc-item")).toHaveCount(1);
  // ორივე ვარიანტში ფურცლის ასო გაკვეთილის სწორ პასუხზე მიუთითებს
  const wrong = await page.evaluate(() => {
    const test = window.IMS_TEACHER.load().tests[0];
    const letters = window.IMS_LESSON_VIEW.LETTERS;
    return [0, 1].flatMap((k) => window.IMS_TEST_PAPER.layout(test, k)).flatMap((g) => g.tasks).filter(({ item, options, right }) => {
      const s = item.step;
      if (s.type === "truefalse") return (right === "ა") !== s.answer;
      if (s.type === "match") return right.split(", ").some((r) => { const [i, l] = r.split("-"); return options[letters.indexOf(l)] !== s.pairs[i - 1][1]; });
      return options[letters.indexOf(right)] !== s.options[s.answer];
    }).length;
  });
  expect(wrong).toBe(0);
  expect(errors).toEqual([]);
});

test("კლასი და დავალება: კოდი → თეორია და პასუხი → მასწავლებელი აფასებს → მოსწავლე ხედავს", async ({ page }) => {
  const errors = watchErrors(page);
  const login = (email, url) => loginAs(page, email, url);
  const teacher = await registerAs(page, "teacher", "მასწავლებელი");
  await page.goto("teacher-classes.html");
  await page.fill("#newName", "8ბ");
  await page.selectOption("#newCourse", "grade-8");
  await page.click("#newClass button");
  await page.waitForURL(/class=\d{6}/);
  const code = new URL(page.url()).searchParams.get("class");
  // დავალება - მე-3 გაკვეთილი (ბილიკზე ჯერ ჩაკეტილია) + პირობა
  const condition = "დაწერე ორი წინადადება: <b>რატომ</b>?"; // ტეგი ტექსტად უნდა დარჩეს
  await page.goto("teacher-tasks.html?class=" + code);
  await page.locator("#taskLessons details summary").first().click();
  await page.locator("#taskLessons .t-chapter__list").first().locator("input").nth(2).check();
  await page.fill("#taskText", condition);
  await page.click("#taskAdd");
  await expect(page.locator("#activeTasks .tc-item")).toHaveCount(1);
  await expect(page.locator("#activeTasks .tc-cond")).toHaveText(condition);
  const id = await page.evaluate(() => window.IMS_DATA.getCourse("grade-8").lessons[2].id);
  await page.evaluate(() => window.IMS_STORE.logout());
  await page.waitForURL(/index\.html/);

  // მოსწავლე: მენიუ → „ჩემი კლასი“ → კოდი
  const student = await registerAs(page, "student", "ლუკა", "grade-8");
  await expect(page.locator("#tasksCard")).toBeHidden();
  await page.locator("[data-profile-btn]:visible").first().click();
  await page.click("#classBtn");
  await page.waitForURL(/my-class\.html/);
  await page.fill("#classJoin input", "000000");
  await page.click("#classJoin button");
  await expect(page.locator("#classJoin .is-error")).toBeVisible();
  await page.fill("#classJoin input", code);
  await page.click("#classJoin button");
  await expect(page.locator("#classSub")).toHaveText("8ბ");
  await expect(page.locator("#nowList .mc-cond")).toHaveText(condition);

  // დაწყებული პასუხი გაკვეთილზე გადასვლისას ინახება
  await page.fill(".mc-area", "ჩემი პასუხი");
  await page.click("#nowList .mc-theory");
  await page.waitForURL(new RegExp("lesson=" + id));
  await page.waitForSelector("#primaryBtn");
  const result = await page.evaluate(solveLesson, { course: "grade-8", lesson: id });
  expect(result.error, JSON.stringify(result)).toBeUndefined();
  await page.goto("dashboard.html");
  await expect(page.locator("#tasksCard")).toContainText("დარჩა პასუხი");
  await page.click("#tasksCard .tasks-card__item");
  await page.waitForURL(/my-class\.html\?task=/);
  await expect(page.locator(".mc-area")).toHaveValue("ჩემი პასუხი");
  await page.click(".mc-answer .btn");
  await expect(page.locator("#doneList .mc-badge")).toHaveText("მასწავლებელი ამოწმებს");

  // მასწავლებელი აბრუნებს (კომენტარის გარეშე არ შეიძლება)
  await login(teacher, /teacher\.html/);
  await expect(page.locator("#homeTasks")).toContainText("შესამოწმებელია 1 პასუხი");
  await page.goto("teacher-classes.html?class=" + code);
  await expect(page.locator("#studentsBody tr")).toContainText("ლუკა");
  await page.click("#classTasks .tc-item__more > summary");
  await expect(page.locator(".tc-answer__text")).toHaveText("ჩემი პასუხი");
  expect(await page.content()).not.toContain(student);
  const redo = page.locator(".tc-answer button", { hasText: "გადასაკეთებელია" });
  await redo.click();
  await expect(page.locator(".tc-answer .tc-error")).toBeVisible();
  await page.fill(".tc-answer textarea", "დაამატე მიზეზი");
  await redo.click();
  await expect(page.locator(".tc-answer .ex-pill")).toHaveText("გადასაკეთებელია");

  await login(student, /dashboard\.html/);
  await page.goto("my-class.html");
  await expect(page.locator("#nowList .mc-comment")).toContainText("დაამატე მიზეზი");
  await page.fill(".mc-area", "ჩემი პასუხი და მიზეზი");
  await page.click(".mc-answer .btn");
  await expect(page.locator("#doneList .mc-task")).toHaveCount(1);

  await login(teacher, /teacher\.html/);
  await page.goto("teacher-tasks.html");
  await page.click("#activeTasks .tc-item__more > summary");
  await page.locator(".tc-answer button", { hasText: "მიღებულია" }).click();
  await expect(page.locator(".tc-answer .ex-pill")).toHaveText("შეასრულა");
  await expect(page.locator(".tc-tocheck")).toHaveCount(0);
  await login(student, /dashboard\.html/);
  await page.waitForSelector(".chapter-list > *");
  await expect(page.locator("#tasksCard")).toBeHidden();
  await page.goto("my-class.html");
  await expect(page.locator("#doneList .mc-badge")).toHaveText("მიღებულია");
  expect(errors).toEqual([]);
});

test("აბიტურიენტის კაბინეტი: ბილიკის გარეშე, ყველა გაკვეთილი ღიაა, სიცოცხლე არ ჩანს", async ({ page }) => {
  const errors = watchErrors(page);
  await register(page);
  const exam = await page.evaluate(() => window.IMS_DATA.courses.find((c) => c.mode === "exam"));
  // პროფილის მენიუ → „კლასის შეცვლა“ → აბიტურიენტი → exam.html
  await pickGrade(page, "[data-profile-btn]:visible", "#gradeBtn", exam.id);
  await page.waitForURL(/exam\.html/);
  await expect(page.locator(".ex-ch").first()).toBeVisible();
  // გამოცდის ტიპის ტესტები (practice: true) - თავის ბოლოს ცალკე ბლოკად, გაკვეთილების სიაში აღარ მეორდება
  const practice = await page.evaluate((id) => window.IMS_DATA.getCourse(id).lessons.filter((l) => l.practice).length, exam.id);
  expect(practice).toBeGreaterThan(0);
  await expect(page.locator(".ex-exam .ex-btn")).toHaveCount(practice);
  await expect(page.locator(".ex-lessons .ex-lesson", { hasText: "ვარჯიში:" })).toHaveCount(0);
  // ბოლო გაკვეთილიც იხსნება (ჩვეულებრივ კურსში დაბლოკილი იქნებოდა)
  const last = await page.evaluate(async (id) => {
    await window.IMS_DATA.load([id]);
    const c = window.IMS_DATA.getCourse(id);
    return c.lessons[c.lessons.length - 1].id;
  }, exam.id);
  await page.goto("lesson.html?course=" + exam.id + "&lesson=" + last);
  await page.waitForSelector("#primaryBtn");
  await expect(page.locator("html")).toHaveAttribute("data-mode", "exam");
  await expect(page.locator("#heartsBox")).toBeHidden();
  await expect(page.locator(".lesson-top__close")).toHaveAttribute("href", "exam.html");
  // სხვა გვერდების „დაბრუნება“ - კაბინეტში, სწორი წარწერით
  await page.goto("notebook.html");
  await expect(page.locator("a[data-home]")).toHaveAttribute("href", "exam.html");
  await expect(page.locator("a[data-home]")).toContainText("კაბინეტში");
  // სხვა კურსის არჩევა → ისევ ბილიკიანი დაფა
  await page.goto("exam.html");
  await pickGrade(page, "#exAvatarBtn", "#exGrade", "grade-7");
  await page.waitForURL(/dashboard\.html/);
  await page.goto("notebook.html");
  await expect(page.locator("a[data-home]")).toHaveAttribute("href", "dashboard.html");
  expect(errors).toEqual([]);
});

test("ჩვეულებრივი გაკვეთილი: ბოლომდე გავლა, XP და პროგრესი ინახება", async ({ page }) => {
  const errors = watchErrors(page);
  await register(page);
  const first = await page.evaluate(async () => {
    const data = window.IMS_DATA;
    const course = data.courses.find((c) => c.id === data.currentCourseId());
    await data.load([course.id]);
    return { course: course.id, lesson: course.lessons[0].id };
  });
  await page.goto("lesson.html?course=" + first.course + "&lesson=" + first.lesson);
  await page.waitForSelector("#primaryBtn");
  const result = await page.evaluate(solveLesson, first);
  expect(result.error, JSON.stringify(result)).toBeUndefined();
  await expect(page.locator("#victoryScreen")).toBeVisible();
  const profile = await page.evaluate(() => window.IMS_STORE.loadProfile());
  expect(profile.xp).toBeGreaterThan(0);
  expect(profile.completedLessons).toContain(first.lesson);
  expect(errors).toEqual([]);
});

test("„← წინა“: გავლილი ბარათი მხოლოდ სანახავად, დაბრუნება იქვე", async ({ page }) => {
  const errors = watchErrors(page);
  await register(page);
  const first = await page.evaluate(async () => {
    const data = window.IMS_DATA;
    const course = data.courses.find((c) => c.id === data.currentCourseId());
    await data.load([course.id]);
    return { course: course.id, lesson: course.lessons[0].id };
  });
  await page.goto("lesson.html?course=" + first.course + "&lesson=" + first.lesson);
  await page.waitForSelector("#primaryBtn");
  await expect(page.locator("#backBtn")).toBeHidden(); // პირველ ბარათზე უკან არაფერია
  await page.click("#primaryBtn");
  const liveText = await page.locator("#stage").innerText();
  await page.click("#backBtn");
  await expect(page.locator("#footer")).toHaveAttribute("data-state", "review");
  await page.click("#primaryBtn"); // „გაგრძელება“ → იქ, სადაც გავჩერდით
  await expect(page.locator("#footer")).not.toHaveAttribute("data-state", "review");
  expect(await page.locator("#stage").innerText()).toBe(liveText);
  // სიცოცხლე და XP არ შეცვლილა
  const profile = await page.evaluate(() => window.IMS_STORE.loadProfile());
  expect(profile.xp).toBe(0);
  expect(errors).toEqual([]);
});

/** გამოცდის/შეჯამების ბოლომდე გავლა: ყოველ კითხვას პირველი ვარიანტით ვპასუხობთ. */
async function answerAll(page) {
  return page.evaluate(async () => {
    const p = document.getElementById("primaryBtn");
    for (let k = 0; k < 60 && document.getElementById("victoryScreen").hidden; k++) {
      const cols = document.querySelectorAll("#stage .match-col");
      if (cols.length === 2) {
        for (const l of cols[0].querySelectorAll(".option")) {
          l.click();
          cols[1].querySelector('[data-pair="' + l.dataset.pair + '"]').click();
        }
      } else {
        const o = document.querySelector("#stage .options .option");
        if (o) o.click();
        p.click();
      }
      p.click();
    }
    return !document.getElementById("victoryScreen").hidden;
  });
}

test("თავის გამოცდა (კარიბჭე): ჩაკეტილია, ავტორს ეხსნება, ბოლომდე გადის", async ({ page }) => {
  const errors = watchErrors(page);
  await register(page);
  const target = await page.evaluate(async () => {
    const data = window.IMS_DATA;
    await data.loadAll();
    for (const c of data.courses) {
      const ch = c.chapters.find((x) => window.IMS_CHAPTER_TEST.hasTest(x));
      if (ch) return { course: c.id, chapter: ch.id };
    }
    return null;
  });
  expect(target).not.toBeNull();
  const url = "lesson.html?mode=test&course=" + target.course + "&chapter=" + target.chapter;
  // ახალ მოსწავლეს კარიბჭე დაკეტილი აქვს → დაფაზე ბრუნდება
  await page.goto(url);
  await page.waitForURL(/dashboard\.html/);
  // ავტორის რეჟიმში იხსნება
  await page.goto("dashboard.html?author=1");
  await page.goto(url);
  await page.waitForSelector("#primaryBtn");
  expect(await answerAll(page)).toBe(true);
  await expect(page.locator("#victoryGate")).toBeVisible();
  expect(errors).toEqual([]);
});

test("ქვეთავის შეჯამება (ლომი): ბილიკზეა, ჩაკეტილია, ავტორს ეხსნება, ბოლომდე გადის", async ({ page }) => {
  const errors = watchErrors(page);
  await register(page);
  const target = await page.evaluate(async () => {
    const data = window.IMS_DATA;
    await data.loadAll();
    const t = window.IMS_CHAPTER_TEST;
    for (const c of data.courses) {
      for (const ch of c.chapters) {
        const sec = (ch.sections || []).find((s) => t.section.has(ch, s));
        if (sec) return { course: c.id, section: sec.id };
      }
    }
    return null;
  });
  expect(target).not.toBeNull();
  const url = "lesson.html?mode=test&course=" + target.course + "&section=" + target.section;
  await page.goto(url);
  await page.waitForURL(/dashboard\.html/);
  // დაფაზე ლომი ჩანს იმ კურსში
  await page.evaluate((c) => window.IMS_DATA.setGrade(c), target.course);
  await page.goto("dashboard.html?author=1");
  await expect(page.locator(".path__item--summary").first()).toBeAttached();
  await page.goto(url);
  await page.waitForSelector("#primaryBtn");
  await expect(page.locator(".exercise__label").first()).toContainText("შეჯამება · 1 / 8");
  expect(await answerAll(page)).toBe(true);
  await expect(page.locator("#victoryGate")).toBeVisible();
  expect(errors).toEqual([]);
});

test("რვეული: ჩანაწერი ბარათზე, ორივე ჯოხი, 📜 ტელეფონზე, ჩანს დაფაზე და „ჩემ რვეულში“", async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await register(page);
  const first = await page.evaluate(async () => {
    const data = window.IMS_DATA;
    await data.loadAll();
    const c = data.courses.find((x) => x.lessons.length);
    return { course: c.id, lesson: c.lessons[0].id };
  });
  await page.goto("lesson.html?author=1&course=" + first.course + "&lesson=" + first.lesson);
  await page.waitForSelector("#primaryBtn");
  // ფართო ეკრანი: გრაგნილი მარცხნივ - ორივე ჯოხი ხსნის/ხურავს
  await page.click(".nbk__rod--end");
  await expect(page.locator(".nbk")).toHaveClass(/is-open/);
  await page.click(".nbk__rod--start");
  await expect(page.locator(".nbk")).not.toHaveClass(/is-open/);
  // დახვეულზე ჯოხები ერთმანეთზეა - ზედა (მარჯვენა) ჯოხი ხსნის
  await page.click(".nbk__rod--end");
  await page.fill(".nbk__input", "ტესტის ჩანაწერი");
  await page.click(".nbk__add");
  await expect(page.locator(".nbk__item")).toHaveCount(1);
  const saved = await page.evaluate((id) => window.IMS_STORE.loadProfile().notes[id].items.length, first.lesson);
  expect(saved).toBe(1);
  // ტელეფონი: 📜 ღილაკი სიცოცხლეების გვერდით
  await page.setViewportSize({ width: 375, height: 800 });
  await page.reload();
  await page.waitForSelector("#primaryBtn");
  await expect(page.locator(".nbk-icon__badge")).toHaveText("1");
  await page.click(".nbk-icon");
  await expect(page.locator(".nbk")).toHaveClass(/is-open/);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("dashboard.html");
  await expect(page.locator("#notebookText")).toHaveText("ტესტის ჩანაწერი");
  await page.goto("notebook.html");
  await expect(page.locator(".pg-note__text")).toHaveText("ტესტის ჩანაწერი");
  expect(errors).toEqual([]);
});

test("თამაშები, საგანძური, რვეული, პროგრესი: კომპიუტერზე ბილიკის ჩარჩო, ვიწროზე და აბიტურიენტთან - ერთი სვეტი", async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 1300, height: 900 });
  await register(page);
  for (const [name, icon] of [["games", "games"], ["notebook", "scroll"], ["progress", "chart"], ["treasury", "jar"]]) {
    await page.goto(name + ".html");
    await expect(page.locator("#continueCard")).toBeVisible();
    await expect(page.locator(".side--left .side-link.is-active")).toHaveClass(new RegExp("side-link--" + icon));
    await expect(page.locator("#courseList .course-card")).toHaveCount(2); // მხოლოდ თავისი კლასი
    await expect(page.locator("a[data-home]")).toBeHidden();
  }
  // საგანძური: საგანი მარცხენა სვეტიდან გვერდის გადატვირთვის გარეშე იცვლება
  await expect(page.locator(".side--right #progressCard")).toBeVisible();
  await page.click("#courseList .course-card >> nth=1");
  await expect(page).toHaveURL(/course=grade-\d+-world/);
  await expect(page.locator("#pctText")).toHaveText(/^0 \/ \d+ ქვა$/);
  // მარჯვენა სვეტის ბარათი ვიწრო ეკრანზე შუა სვეტში ბრუნდება
  await page.goto("games.html");
  await expect(page.locator(".side--right #dailyCard")).toBeVisible();
  await page.setViewportSize({ width: 800, height: 900 });
  await expect(page.locator("main #dailyCard")).toBeVisible();
  await expect(page.locator("#sideMenu")).toBeHidden();
  await expect(page.locator("a[data-home]")).toBeVisible();
  // აბიტურიენტს ბილიკი არ აქვს - ჩარჩოც არ უჩანს
  await page.setViewportSize({ width: 1300, height: 900 });
  await page.evaluate(() => window.IMS_DATA.setGrade("national-exams"));
  await page.goto("progress.html");
  await expect(page.locator("#sideMenu")).toBeHidden();
  await expect(page.locator("a[data-home]")).toHaveAttribute("href", /exam\.html$/);
  expect(errors).toEqual([]);
});

test("თამაშები: ახალ მოსწავლეს უხსნის, როდის გაიხსნება; თავი და ქვეთავი ჩამოსაშლელი ღილაკიდან", async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await registerAs(page, "student", "ლუკა", "grade-8");
  await page.goto("games.html");
  await expect(page.locator("#firstNote")).toContainText("დროსთან რბოლა");
  // თავების სია ახალ მოსწავლესაც უჩანს და ირჩევა; რა სჭირდება თამაშებს - ღილაკზევე წერია
  await expect(page.locator("#scopeMeta")).toHaveText("თამაშების ჩასართავად გაიარე მინიმუმ 1 გაკვეთილი");
  await page.click("#scopeBtn");
  await expect(page.locator("#scopeList button.pg-scope__pick")).toHaveCount(3);
  await page.locator("#scopeList button.pg-scope__pick").last().click();
  await expect(page.locator("#scopeName")).toContainText("თავი II");
  await expect(page.locator("#scopeMeta")).toContainText("გავლილია 0 / ");
  await expect(page.locator("#raceRecord")).toContainText("გაკვეთილის შემდეგ");
  await page.click("#scopeBtn");
  await page.locator("#scopeList button.pg-scope__pick").first().click();
  const wait = Number(await page.locator("#memoryCard").getAttribute("data-wait"));
  await expect(page.locator("#memoryRecord")).toContainText("გაიხსნება " + wait + " გაკვეთილის შემდეგ");
  const pass = (n) => page.evaluate(async (k) => {
    await window.IMS_DATA.load(["grade-8"]);
    const ids = window.IMS_DATA.getCourse("grade-8").lessons.slice(0, k).map((l) => l.id);
    window.IMS_STORE.updateProfile((p) => { p.completedLessons = ids; });
  }, n);
  await pass(wait - 1);
  await page.reload();
  await expect(page.locator("#memoryCard")).toHaveAttribute("data-wait", "1");
  await pass(wait);
  await page.reload();
  await expect(page.locator("#memoryStart")).toBeEnabled();
  // 12 გაკვეთილი: სია იშლება, ქვეთავი ირჩევა და სია იხურება
  await pass(12);
  await page.reload();
  await expect(page.locator("#firstCard")).toBeHidden();
  await expect(page.locator("#scopeMeta")).toContainText("გავლილია 12 / ");
  await expect(page.locator("#scopeList")).toBeHidden();
  await page.click("#scopeBtn");
  await expect(page.locator("#scopeList button.pg-scope__pick")).toHaveCount(3); // ყველა, I და II თავი
  await expect(page.locator("#scopeList .is-off")).toHaveCount(1);
  await page.click(".pg-scope__more");
  await page.locator(".pg-scope__row--sub button").first().click();
  await expect(page.locator("#scopeList")).toBeHidden();
  await expect(page.locator("#scopeName")).toContainText("1.1.");
  await expect(page.locator("#scopeBtn")).toBeFocused();
  await page.click("#raceCard");
  await page.click(".confirm-dialog .btn >> nth=1");
  await expect(page.locator("#race")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test("თამაშები ავტორის რეჟიმში: ახალ ანგარიშსაც ყველა ეხსნება, შედეგი არ ინახება", async ({ page }) => {
  const errors = watchErrors(page);
  // პაუზები პასუხებს შორის - მოკლედ, თორემ ათი კითხვა დიდხანს გრძელდება
  await page.addInitScript(() => { const wait = window.setTimeout; window.setTimeout = (fn, ms, ...rest) => wait(fn, Math.min(ms || 0, 60), ...rest); });
  await register(page);
  await page.goto("games.html");
  await expect(page.locator("#memoryCard")).toHaveClass(/is-locked/); // ჩვეულებრივ მოსწავლეს ჯერ დახურული
  const before = await page.evaluate(() => window.IMS_STORE.loadProfile());
  await page.goto("games.html?author=1");
  await expect(page.locator(".pg-game")).toHaveCount(6);
  await expect(page.locator(".pg-game.is-locked")).toHaveCount(0);
  // დღის გამოწვევა ბოლომდე: XP და რეკორდი არ ემატება
  await page.evaluate(() => document.querySelector("#dailyStart").click());
  await page.click(".confirm-dialog .btn >> nth=1");
  for (let i = 1; i <= 10; i += 1) {
    await expect(page.locator("#dailyCounter")).toHaveText(i + " / 10");
    await page.locator("#dailyStage .option:enabled").first().click();
  }
  await expect(page.locator("#resultSubtitle")).toContainText("არ შეინახა");
  const after = await page.evaluate(() => window.IMS_STORE.loadProfile());
  expect(after.xp).toBe(before.xp);
  const saved = await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem(window.IMS_STORE.KEYS.games) || "{}"))[0] || {});
  expect(saved.daily).toBeUndefined();
  expect(saved.records).toBeUndefined();
  expect(errors).toEqual([]);
});

test("დაფა: „შეცდომები“ კომპიუტერზე მხოლოდ მარცხენა მენიუშია, ტელეფონზე - ბურგერში", async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 1366, height: 768 });
  await registerAs(page, "student", "ლუკა", "grade-8");
  await page.evaluate(async () => {
    const data = window.IMS_DATA;
    const lesson = (await data.load(["grade-8"]))[0].lessons[0];
    const i = lesson.steps.findIndex((s) => data.isQuestion(s));
    window.IMS_STORE.updateProfile((p) => {
      p.completedLessons = [lesson.id];
      p.mistakes = [{ c: "grade-8", l: lesson.id, i: i, q: data.stepFingerprint(lesson.steps[i]), d: window.IMS_STORE.todayKey() }];
    });
  });
  const links = page.locator('a[href*="mode=mistakes"]:visible');
  for (const url of ["dashboard.html", "progress.html"]) {
    await page.goto(url);
    await expect(page.locator("#mistakesNav")).toBeVisible();
    await expect(links).toHaveCount(1);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("dashboard.html");
  await expect(links).toHaveCount(0); // დაფაზე ბარათი აღარ არის
  await openDrawer(page);
  await expect(page.locator(".dr a[href*='mode=mistakes'] .dr-link__count")).toHaveText("1");
  await page.goto("progress.html");
  await expect(page.locator("#fixCard")).toBeVisible();
  expect(errors).toEqual([]);
});

test("დაფა კაბინეტის იერით: ბანერი სახელით, ოთხი ციფრი, აღდგენის ბმული; ტელეფონზე ბანერი არ არის", async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 1366, height: 768 });
  await registerAs(page, "student", "ლუკა", "grade-8");
  await expect(page.locator("#homeTitle")).toHaveText("გამარჯობა, ლუკა");
  await expect(page.locator("#homeSub")).toHaveText("მე-8 კლასი");
  await expect(page.locator(".home-kpi:visible")).toHaveCount(4);
  await expect(page.locator("#homeStreakNote")).toHaveText("დღეს ჯერ არ გისწავლია");
  await expect(page.locator("#homeHeartsNote")).toHaveText("სავსეა");
  await expect(page.locator(".today-card--continue .today-card__go")).toBeVisible();

  await page.evaluate(() => window.IMS_STORE.updateProfile((p) => { p.hearts = 2; }));
  await page.reload();
  await expect(page.locator("#homeHearts")).toHaveText("2 / 5");
  await expect(page.locator(".dr-top")).toBeHidden(); // ბურგერი მხოლოდ ტელეფონზეა
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".home-top")).toBeHidden();
  await expect(page.locator(".dr-top__hearts")).toHaveText("2");
  // „გააგრძელე“ ბილიკის ზემოთაა
  const [card, path] = await Promise.all(["#continueCard", "#chapterList"].map((id) => page.locator(id).boundingBox()));
  expect(card.y).toBeLessThan(path.y);
  await page.click(".dr-top__hearts");
  await expect(page.locator(".dr__refill")).toHaveAttribute("href", /mode=practice/);
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.locator("#homeHeartsNote a").click();
  await expect(page).toHaveURL(/mode=practice/);
  expect(errors).toEqual([]);
});

test("ურის თამაში: ჯერი მხოლოდ მიზეზით რჩება ან გადადის, 0 და დამატებითი აგდება გასაგებად წერია", async ({ page }) => {
  const errors = watchErrors(page);
  // პაუზები 100-ჯერ აჩქარებულია - მთელი პარტია რამდენიმე წამში მთავრდება
  await page.addInitScript(() => {
    const real = window.setTimeout.bind(window);
    window.setTimeout = (fn, ms, ...rest) => real(fn, (ms || 0) / 100, ...rest);
  });
  await registerAs(page, "student", "ლუკა", "grade-8");
  await page.goto("games.html?author=1"); // ავტორს თამაში გაკვეთილების გარეშეც ეხსნება
  await expect(page.locator("#urStart")).toBeEnabled();
  const throws = await page.evaluate(async () => {
    const $ = (id) => document.getElementById(id);
    $("urStart").click();
    $("urHowtoGo").click();
    const list = [];
    let now = null;
    // ვხედავთ მხოლოდ იმას, რასაც მოთამაშე: ვისი ჯერია, რამდენი გამოვიდა და რა წერია
    const look = () => {
      const turn = $("urWhoMe").classList.contains("is-turn") ? "me" : $("urWhoAi").classList.contains("is-turn") ? "ai" : "";
      if (!turn) return;
      if (!$("urDsum").textContent) { now = null; return; }
      if (!now) list.push(now = { turn, roll: Number($("urDsum").textContent.replace("=", "")), pop: "", hint: "" });
      if ($("urPop").classList.contains("is-show")) now.pop += $("urPop").textContent + " ";
      now.hint += $("urHintBig").textContent + " " + $("urHintSmall").textContent + " ";
    };
    new MutationObserver(look).observe($("ur"), { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["class"] });
    while ($("result").hidden) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const stone = document.querySelector("#urBoard .is-can");
      if (stone) stone.click();
      else $("urRoll").click(); // კომპიუტერის ჯერზე ღილაკი გამორთულია - დაჭერა არაფერს ცვლის
    }
    return list;
  });
  expect(throws.length).toBeGreaterThan(20);
  throws.slice(0, -1).forEach((t, i) => {
    const next = throws[i + 1];
    const again = t.pop.includes("ვარდული");
    expect(next.turn === t.turn, JSON.stringify([t, next])).toBe(again);
    if (again && next.turn === "ai") expect(next.hint).toContain("დამატებითი აგდებაა");
    if (t.turn === "me" && t.roll === 0) expect(t.pop).toContain("ახლა კომპიუტერის ჯერია");
  });
  expect(errors).toEqual([]);
});

test("ბურგერი: სამივე პროფილს ერთნაირად აქვს და ფართო მენიუს პუნქტებს იმეორებს", async ({ page }) => {
  const errors = watchErrors(page);
  const texts = (selector) => page.locator(selector).evaluateAll((nodes) => nodes.map((n) => n.textContent.trim()));
  /** ფართო მენიუ კომპიუტერზე = ბურგერი ტელეფონზე, პროფილის ყველა გვერდზე. */
  const same = async (home, wide, pages) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto(home + ".html");
    await expect(page.locator(".dr-top")).toBeHidden();
    const expected = await texts(wide);
    expect(expected.length).toBeGreaterThan(4);
    await page.setViewportSize({ width: 390, height: 844 });
    for (const name of pages) {
      await page.goto(name + ".html");
      await openDrawer(page);
      expect(await texts(".dr-link__text"), name).toEqual(expected);
      await expect(page.locator(".dr-link.is-on"), name).toHaveCount(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), name).toBeLessThanOrEqual(0);
    }
  };

  await registerAs(page, "student", "ლუკა", "grade-7");
  await same("dashboard", "#sideMenu .side-link:not([hidden]) .side-link__text", ["dashboard", "games", "treasury", "my-class", "notebook", "progress", "kings"]);

  // იხურება: ✕, Esc, ფონი; გახსნილი გვერდის პუნქტი იქვე ტოვებს
  await page.goto("dashboard.html");
  const panel = page.locator(".dr");
  for (const close of [() => page.click(".dr__head .dr-btn"), () => page.keyboard.press("Escape"), () => page.mouse.click(380, 400), () => page.click(".dr-link.is-on")]) {
    await openDrawer(page);
    await close();
    await expect(panel).toBeHidden();
  }
  await expect(page).toHaveURL(/dashboard\.html/);
  // მეორე საგანი ბურგერიდან იცვლება - დაფაზეც და სხვა გვერდზეც
  await openDrawer(page);
  await page.locator(".dr-course").nth(1).click();
  await expect(page.locator(".dr-top__title small")).toHaveText("მსოფლიო");
  await openDrawer(page);
  await page.click(".dr-link--games");
  await page.waitForURL(/games\.html\?course=grade-7-world/);
  // „კლასის შეცვლა“ და „გასვლა“ - მენიუ იხურება და ფანჯარა ჩნდება
  await openDrawer(page);
  await page.click(".dr__row--grade");
  await expect(panel).toBeHidden();
  await expect(page.locator("dialog[open]")).toBeVisible();
  await page.keyboard.press("Escape");
  await openDrawer(page);
  await page.click(".dr__row--out");
  await expect(panel).toBeHidden();
  await Promise.all([page.waitForURL(/index\.html/), page.click(".confirm-dialog button >> text=დიახ, გავალ")]);

  await registerAs(page, "student", "ლუკა", "grade-8");
  await page.evaluate(() => window.IMS_DATA.setGrade("national-exams"));
  // შეცდომები ახალ აბიტურიენტს ჯერ არ აქვს - ფართო მენიუში ბმული რჩება, ბურგერში რიცხვთან ერთად ჩნდება
  await same("exam", ".ex-nav a.ex-link:not(#exMistakesNav)", ["exam", "my-class", "notebook", "progress", "exam-guide"]);
  await page.evaluate(() => window.IMS_STORE.logout());
  await page.waitForURL(/index\.html/);

  await registerAs(page, "teacher", "მასწავლებელი");
  await same("teacher", ".ex-nav a.ex-link", TEACHER_PAGES);
  // საკლასო თამაში: ზოლიდან აქტივობებზე ვბრუნდებით, თამაშისას ზოლი არ ჩანს
  await page.goto("quiz.html?course=grade-8&lesson=g8-l12");
  await expect(page.locator(".dr-top")).toBeVisible();
  await page.click(".gs-start");
  await expect(page.locator(".dr-top")).toBeHidden();
  await page.goto("quiz.html");
  await page.click(".dr-top__title a");
  await page.waitForURL(/teacher-activities\.html/);
  expect(errors).toEqual([]);
});

test("თამაშები, როცა ბრაუზერში კლასი არსებობს: თავების სია იშლება და კლასი თამაშების გვერდიდანაც იცვლება", async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 1366, height: 768 });
  await registerAs(page, "student", "ლუკა", "grade-8");
  await page.goto("my-class.html");
  await page.evaluate(() => {
    const room = window.IMS_CLASSROOM;
    const cls = room.create({ name: "8ბ", course: "grade-8", teacher: "t@example.com", teacherName: "მასწავლებელი" });
    room.join(cls.code, window.IMS_STORE.loadProfile().email);
  });
  await page.goto("games.html");
  await expect(page.locator("#raceRecord")).toContainText("გაკვეთილის შემდეგ");
  await page.click("#scopeBtn");
  await expect(page.locator("#scopeList button.pg-scope__pick").first()).toBeVisible();
  await page.click("[data-profile-btn]:visible");
  await page.click("#gradeBtn");
  await page.click('.grade-pick__item[data-course="grade-9"]');
  await page.waitForURL(/dashboard\.html/);
  expect(await cardIds(page)).toEqual(["grade-9"]);
  expect(errors).toEqual([]);
});

test("თამაშები: მთელი ბარათი იხსნება, წესი - მხოლოდ პირველად, გასვლა მენიუში", async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 1300, height: 900 });
  await register(page);
  await page.evaluate(async () => {
    await window.IMS_DATA.loadAll();
    const ids = window.IMS_DATA.getCourse(window.IMS_DATA.myCourseId()).lessons.map((l) => l.id);
    window.IMS_STORE.updateProfile((p) => { p.completedLessons = ids; });
  });
  await page.goto("games.html");
  for (const id of ["race", "memory", "timeline", "who", "detective"]) {
    await page.click("#" + id + "Card");
    await page.click(".confirm-dialog .btn >> nth=1");
    await expect(page.locator("#" + id)).toBeVisible();
    await expect(page.locator("#hub")).toBeHidden();
    await page.click("#" + id + " .games-exit");
    await page.click(".confirm-dialog .btn--danger");
    await expect(page.locator("#hub")).toBeVisible();
  }
  await page.click("#raceCard");
  await expect(page.locator("#race")).toBeVisible();
  await expect(page.locator(".confirm-dialog")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("მეფეების ხე: მეფე იხსნება, ნათესავები ჩანს, ბმული გაკვეთილზე ან ბილიკზე", async ({ page }) => {
  const errors = watchErrors(page);
  await register(page);
  await page.goto("kings.html");
  await expect(page.locator(".kt-node")).toHaveCount(13);
  await expect(page.locator(".kt-line")).toHaveCount(12);
  await page.click('.kt-node[data-id="tamar"]');
  await expect(page.locator("#infoName")).toHaveAttribute("aria-label", /თამარ მეფე/);
  await expect(page.locator("#infoKin .kt-chip")).toHaveCount(3);
  // მე-7 კლასელს მე-8 კლასის ბმული არ უჩანს; მერვეკლასელს გაკვეთილი დახურული აქვს → ბილიკზე
  await expect(page.locator("#infoGo")).toBeHidden();
  await page.evaluate(() => window.IMS_DATA.setGrade("grade-8"));
  await page.goto("kings.html");
  await page.click('.kt-node[data-id="tamar"]');
  await expect(page.locator("#infoGo")).toHaveAttribute("href", /dashboard\.html\?course=grade-8/);
  await page.click('#infoKin .kt-chip >> text=გიორგი III');
  await expect(page.locator("#infoName")).toHaveAttribute("aria-label", /გიორგი III/);
  // ავტორს გაკვეთილი ეხსნება
  await page.goto("kings.html?author=1");
  await page.click('.kt-node[data-id="bagrat3"]');
  await expect(page.locator("#infoGo")).toHaveAttribute("href", /lesson\.html\?course=grade-8&lesson=g8-l21/);
  await page.goto("kings.html?author=0");
  expect(errors).toEqual([]);
});

test("ყველა გაკვეთილი ბოლომდე გადის (ავტორის რეჟიმი, სწორი პასუხებით)", async ({ page }) => {
  test.setTimeout(15 * 60 * 1000);
  const errors = watchErrors(page);
  await register(page);
  await page.goto("dashboard.html?author=1");
  const lessons = await page.evaluate(async () => {
    const data = window.IMS_DATA;
    await data.loadAll();
    return data.courses.flatMap((c) => c.lessons.map((l) => ({ course: c.id, lesson: l.id })));
  });
  expect(lessons.length).toBeGreaterThan(0);
  const failed = [];
  for (const item of lessons) {
    await page.goto("lesson.html?course=" + item.course + "&lesson=" + item.lesson);
    await page.waitForSelector("#primaryBtn");
    const result = await page.evaluate(solveLesson, item);
    const done = await page.locator("#victoryScreen").isVisible();
    if (result.error || !done) failed.push(item.lesson + ": " + (result.error || "დასრულების ეკრანი არ გამოჩნდა"));
    if (errors.length) failed.push(item.lesson + ": " + errors.splice(0).join(" | "));
  }
  expect(failed, "გაკვეთილები შეცდომით").toEqual([]);
});

/** ტესტის ან გამეორების კითხვა ეკრანზე: საკუთარი მონაცემებიდან პოულობს პასუხს; right = false - განზრახ მცდარი. */
async function answerClassTest(page, right) {
  await page.evaluate((good) => {
    const { IMS_DATA: data, IMS_TEST_REVIEW: review, IMS_CLASSROOM: room, IMS_STORE: store } = window;
    const id = new URLSearchParams(location.search).get("task");
    const { quiz } = room.allTasksFor(store.loadProfile().email).find((x) => x.task.id === id).task;
    const shown = document.querySelector(".exercise__question").textContent;
    const pairs = Array.from(document.querySelectorAll(".ct-pair"));
    const { step } = data.resolveItems(quiz.course, quiz.items).find((x) => review.prompt(x.step) === shown &&
      (x.step.type !== "match" || x.step.pairs[0][0] === pairs[0].querySelector("b").textContent));
    if (step.type === "match") {
      pairs.forEach((row, i) => {
        const select = row.querySelector("select");
        select.value = String(good ? i : (i + 1) % step.pairs.length);
        select.dispatchEvent(new Event("change"));
      });
      return;
    }
    const text = step.type === "truefalse" ? review.TRUE_FALSE[step.answer ? 0 : 1] : step.options[step.answer];
    Array.from(document.querySelectorAll(".option")).find((b) => (b.querySelector(".option__text").textContent === text) === good).click();
  }, right);
}

test("ტესტი აპში: საკუთარი კითხვა → კლასს → მოსწავლე აბარებს → შედეგები → გამეორება → პასუხები", async ({ page }) => {
  const errors = watchErrors(page);
  const student = await registerAs(page, "student", "ნინო", "grade-9");
  await page.evaluate(() => window.IMS_STORE.logout());
  await page.waitForURL(/index\.html/);
  const teacher = await registerAs(page, "teacher", "მასწავლებელი");
  const code = await page.evaluate(([t, s]) => {
    const cls = window.IMS_CLASSROOM.create({ name: "9ა", course: "grade-9", teacher: t });
    window.IMS_CLASSROOM.join(cls.code, s);
    return cls.code;
  }, [teacher, student]);

  // ტესტის შედგენა და საკუთარი კითხვა
  await page.goto("teacher-tests.html?course=grade-9");
  await page.locator("#testLessons .t-check--chapter input").first().check();
  await page.click("#testBuild");
  await expect(page.locator("#testSheet .tc-task")).toHaveCount(12);
  await page.click("#testOwn");
  await page.click(".tc-dialog__foot .ex-btn");
  await expect(page.locator(".tc-dialog .tc-error")).toBeVisible();
  await page.fill(".tc-dialog textarea", "ჩემი <b>კითხვა</b>?");
  for (const [i, text] of ["ა1", "ბ2", "გ3", "დ4"].entries()) await page.locator(".tc-own-answer .tc-input").nth(i).fill(text);
  await page.locator(".tc-own-answer input[type=radio]").nth(2).check();
  await page.click(".tc-dialog__foot .ex-btn");
  await expect(page.locator("#testSheet .tc-task--own")).toHaveCount(1);
  await expect(page.locator("#testSheet .tc-task--own")).toContainText("ჩემი <b>კითხვა</b>?");
  await page.click("#testGive");
  await page.click(".tc-dialog__foot .ex-btn");
  await expect(page.locator(".tc-toast")).toContainText("9ა");
  const id = await page.evaluate((c) => window.IMS_CLASSROOM.get(c, window.IMS_TEACHER.profile.email).tasks[0].id, code);

  // მოსწავლე: პირველი კითხვა მცდარი, გვერდის განახლების შემდეგ პასუხი შენახულია, დანარჩენი სწორი
  await loginAs(page, student, /dashboard\.html/);
  await expect(page.locator("#tasksCard")).toContainText("ტესტი:");
  await page.goto("my-class.html");
  await page.locator("#nowList .mc-task a.btn", { hasText: "დაწყება" }).click();
  await page.waitForURL(/class-test\.html/);
  await expect(page.locator("#testCount")).toHaveText("1 / 13");
  await answerClassTest(page, false);
  await expect(page.locator(".is-correct, .is-wrong")).toHaveCount(0);
  await page.reload();
  await expect(page.locator("#testCount")).toHaveText("2 / 13");
  for (let i = 0; i < 12; i += 1) {
    await answerClassTest(page, true);
    await page.click("#primaryBtn");
  }
  await page.locator(".btn", { hasText: "გაგზავნა" }).last().click();
  await expect(page.locator(".ct-end__score")).toBeVisible();
  await expect(page.locator(".ct-end__open")).toBeVisible();
  await expect(page.locator(".tr-list")).toHaveCount(0);
  const score = await page.locator(".ct-end__score").textContent();
  await page.goto("my-class.html");
  await expect(page.locator("#doneList .mc-badge")).toHaveText(score);

  // მასწავლებელი: შედეგი და „გაამეორებინე“
  await loginAs(page, teacher, /teacher\.html/);
  await page.goto("teacher-tasks.html");
  await page.click("#activeTasks .tc-item__more > summary");
  await expect(page.locator(".tc-score")).toContainText("ნინო");
  await expect(page.locator(".tc-score")).toContainText(score);
  expect(await page.content()).not.toContain(student);
  await expect(page.locator(".tc-missed .tc-item")).toHaveCount(1);
  await page.click(".tc-repeat");
  await page.click(".tc-dialog__foot .ex-btn");
  await expect(page.locator("#activeTasks .tc-item__title").filter({ hasText: "გამეორება: 1 კითხვა" })).toHaveCount(1);
  await expect(page.locator(".tc-missed input")).toBeDisabled();

  // მოსწავლე: მცდარი პასუხი → კითხვა ბრუნდება → სწორი → დასრულდა
  await loginAs(page, student, /dashboard\.html/);
  await page.goto("my-class.html");
  await page.locator("#nowList .mc-task a.btn").click();
  await answerClassTest(page, false);
  await page.click("#primaryBtn");
  await expect(page.locator("#feedbackTitle")).toHaveText("მცდარია");
  await page.click("#primaryBtn");
  await answerClassTest(page, true);
  await page.click("#primaryBtn");
  await expect(page.locator("#feedbackTitle")).toHaveText("სწორია");
  await page.click("#primaryBtn");
  await expect(page.locator(".ct-end__title")).toHaveText("გამეორება დასრულდა");

  // ვადის გასვლის შემდეგ პასუხები იხსნება
  await page.evaluate((c) => {
    const all = JSON.parse(localStorage.getItem("ims_classes"));
    all[c].students.forEach((x) => { x.at = "2020-01-01"; }); // ვადის შემდეგ შემოსულს დავალება არ ეხება
    all[c].tasks.forEach((t) => { t.due = "2020-01-02"; });
    localStorage.setItem("ims_classes", JSON.stringify(all));
  }, code);
  await page.goto("class-test.html?task=" + id);
  await expect(page.locator(".tr-item")).toHaveCount(13);
  await expect(page.locator(".tr-item").first().locator(".tr-line--bad").first()).toBeVisible();
  await page.goto("class-test.html?task=სხვა");
  await page.waitForURL(/my-class\.html/);
  expect(errors).toEqual([]);
});

test("ტელეფონი: გვერდები ეკრანზე ეტევა (გვერდითი სქროლის გარეშე) @phone", async ({ page }) => {
  const errors = watchErrors(page);
  await register(page);
  for (const name of ["dashboard", "games", "notebook", "treasury", "progress", "lesson"]) {
    await page.goto(name + ".html");
    await page.waitForLoadState("networkidle");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, name + ".html - გვერდითი სქროლი (px)").toBeLessThanOrEqual(1);
  }
  expect(errors).toEqual([]);
});

/** ჩარჩენილი ქვეთავი: ზოლი ჩნდება, სწორ სათაურს აჩვენებს და დაჭერით უკან აბრუნებს. */
async function checkSectionPin({ page }) {
  const errors = watchErrors(page);
  await register(page);
  // მე-9 კლასს ქვეთავები აქვს; ავტორის რეჟიმში ყველა თავი გახსნილია
  await page.evaluate(() => window.IMS_DATA.setGrade("grade-9"));
  await page.goto("dashboard.html?author=1");
  await page.waitForLoadState("networkidle");
  const pin = page.locator(".section-pin");
  await expect(pin).not.toHaveClass(/is-shown/);
  // პირველი ხილული გახსნილი ქვეთავის ზოლი ეკრანის ზემოთ გავიდეს
  const title = await page.evaluate(() => {
    const head = [...document.querySelectorAll('#chapterList .path__section[data-open="true"]')]
      .find((h) => !h.closest("[hidden]"));
    window.scrollTo(0, head.getBoundingClientRect().bottom + window.scrollY + 40);
    return head.querySelector(".path__section-title").textContent;
  });
  await expect(pin).toHaveClass(/is-shown/);
  await expect(page.locator(".section-pin__title")).toHaveText(title);
  // ზოლზე დაჭერა ქვეთავის დასაწყისთან აბრუნებს
  await page.click(".section-pin__bar");
  await expect(pin).not.toHaveClass(/is-shown/);
  expect(errors).toEqual([]);
}

test("დაფა: სქროლვისას გახსნილი ქვეთავის თხელი ზოლი ზემოთ რჩება", checkSectionPin);
test("ტელეფონი: ჩარჩენილი ქვეთავის ზოლი @phone", checkSectionPin);

test("ახალი ვერსია მზადაა: შეტყობინება ჩანს დაფაზე და თამაშების სიაში, თამაშსა და გაკვეთილში - არა", async ({ page }) => {
  const errors = watchErrors(page);
  await register(page);
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  // ახალი sw.js-ის გააქტიურება: ბრაუზერი გვერდს ზუსტად ამ მოვლენას უგზავნის
  const release = () => page.evaluate(() => navigator.serviceWorker.dispatchEvent(new Event("controllerchange")));
  const note = page.locator(".update-note");

  await page.goto("games.html");
  await page.mouse.click(5, 5); // უკვე შეეხო → თავისით აღარ ახლდება
  await release();
  await release();
  await expect(note).toHaveCount(1);
  await expect(note).toBeVisible();
  await page.evaluate(() => document.documentElement.setAttribute("data-playing", "")); // games.js → show()
  await expect(note).toBeHidden();
  await page.evaluate(() => document.documentElement.removeAttribute("data-playing"));
  await note.getByRole("button", { name: "დახურვა" }).click();
  await expect(note).toHaveCount(0);

  await page.goto("dashboard.html");
  await page.mouse.click(5, 5);
  await release();
  await Promise.all([page.waitForEvent("load"), note.getByRole("button", { name: "განაახლე" }).click()]);
  await expect(note).toHaveCount(0);

  const first = await page.evaluate(async () => {
    const data = window.IMS_DATA;
    const id = data.myCourseId();
    await data.load([id]);
    return "lesson.html?" + new URLSearchParams({ course: id, lesson: data.getCourse(id).lessons[0].id });
  });
  await page.goto(first);
  await page.waitForSelector("#primaryBtn");
  await page.mouse.click(5, 5);
  await release();
  await expect(note).toHaveCount(0);
  expect(errors).toEqual([]);
});
