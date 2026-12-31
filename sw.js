/* ==========================================================
   Edubba (ისტორიის სამყარო) - Service Worker
   ----------------------------------------------------------
   • ყველა ბმული ფარდობითია (./) - მუშაობს GitHub Pages-ის
     ქვესაქაღალდეშიც (მაგ. /istoriis-samyaro/).
   • CORE_FILES - საიტის „ჩონჩხი“ (გვერდები, სტილები, ლოგიკა, შრიფტები):
     დაყენებისას ერთბაშად ჩაიწერება, მერე ქეშიდან მყისიერად იხსნება
     (Cache-First) - ნელ ინტერნეტზეც და ოფლაინშიც.
   • დანარჩენი (კლასების გაკვეთილები js/data/, თამაშების *-data.js) -
     ჩაიწერება პირველი გამოყენებისას და მერე ასევე ქეშიდან მოდის.
     ასე ტელეფონი არ იწერს იმ კლასებს, რომლებსაც მოსწავლე არ სწავლობს.
   • ახალი ვერსია: VERSION-ის შეცვლა → ბრაუზერი ახალ sw.js-ს აყენებს,
     ჩონჩხს თავიდან იწერს და ძველ ქეშს შლის. გახსნილი გვერდი თავისით
     ახლდება ან აჩვენებს „ახალი ვერსია მზადაა“-ს (js/storage.js). GitHub-ზე გამოქვეყნებისას VERSION-ს ავტომატურად ემატება
     ფაილების ჰეში (.github/workflows/check.yml) - ასე ნებისმიერი
     ცვლილება მომხმარებელთან აუცილებლად მივა.
   • localhost-ზე (შემოწმებისას) - Network-First: ცვლილება მაშინვე ჩანს.
   • სურათები (assets/images/): Stale-While-Revalidate ცალკე ქეშში,
     მაქსიმუმ MAX_IMAGES ფაილი. აუდიო ოფლაინისთვის არ ინახება.
   ========================================================== */

const VERSION = "v132";
const STATIC_CACHE = "ims-static-" + VERSION;
const IMAGE_CACHE = "ims-images";
const MAX_IMAGES = 120;

const DEV = ["localhost", "127.0.0.1", "[::1]"].includes(self.location.hostname);

// localhost: თუ სერვერი ამდენ ხანს არ პასუხობს, ძველი ასლის ნაცვლად ჩნდება ახსნა (stuckPage)
const NETWORK_TIMEOUT_MS = 8000;

const CORE_FILES = [
  "./",
  "./index.html",
  "./dashboard.html",
  "./lesson.html",
  "./games.html",
  "./teacher.html",
  "./teacher-lessons.html",
  "./teacher-activities.html",
  "./teacher-tests.html",
  "./teacher-classes.html",
  "./teacher-tasks.html",
  "./quiz.html",
  "./team-race.html",
  "./team-memory.html",
  "./decide.html",
  "./whoami.html",
  "./architect.html",
  "./detective.html",
  "./treasury.html",
  "./progress.html",
  "./manifest.json",
  "./css/fonts.css",
  "./css/variables.css",
  "./css/global.css",
  "./css/auth.css",
  "./css/dashboard.css",
  "./css/gems.css",
  "./css/lesson.css",
  "./css/games.css",
  "./css/timeline-board.css",
  "./css/teacher.css",
  "./css/game-start.css",
  "./css/team-race.css",
  "./css/team-memory.css",
  "./css/decide.css",
  "./css/whoami.css",
  "./css/architect.css",
  "./css/detective.css",
  "./css/detective-board.css",
  "./css/ur.css",
  "./css/treasure.css",
  "./css/treasury.css",
  "./css/beads.css",
  "./css/icons.css",
  "./css/side.css",
  "./css/drawer.css",
  "./css/pages.css",
  "./js/storage.js",
  "./js/side.js",
  "./js/drawer.js",
  "./js/progress.js",
  "./js/utils.js",
  "./js/grade-picker.js",
  "./js/activities.js",
  "./js/data.js",
  "./js/audio-manifest.js",
  "./js/timeline-board.js",
  "./js/illustrations.js",
  "./js/exhibits.js",
  "./js/gems.js",
  "./js/chapter-test.js",
  "./js/notebook.js",
  "./js/notebook-page.js",
  "./css/notebook.css",
  "./notebook.html",
  "./my-class.html",
  "./class-test.html",
  "./exam-guide.html",
  "./js/exam-guide.js",
  "./css/exam-guide.css",
  "./exam.html",
  "./js/exam.js",
  "./css/exam.css",
  "./css/cabinet.css",
  "./css/tasks-card.css",
  "./css/my-class.css",
  "./css/class-test.css",
  "./css/test-review.css",
  "./kings.html",
  "./js/kings.js",
  "./css/kings.css",
  "./js/auth.js",
  "./js/dashboard.js",
  "./js/lesson.js",
  "./js/games.js",
  "./js/quiz-engine.js",
  "./js/quiz.js",
  "./js/game-start.js",
  "./js/team-game.js",
  "./js/team-race.js",
  "./js/team-memory.js",
  "./js/match-pairs.js",
  "./js/teacher-frame.js",
  "./js/teacher-home.js",
  "./js/teacher-lessons.js",
  "./js/teacher-activities.js",
  "./js/teacher-tests.js",
  "./js/teacher-classes.js",
  "./js/teacher-tasks.js",
  "./js/lesson-view.js",
  "./js/figure.js",
  "./js/test-paper.js",
  "./js/class-view.js",
  "./js/test-review.js",
  "./js/class-test.js",
  "./js/classroom.js",
  "./js/tasks-card.js",
  "./js/my-class.js",
  "./js/decide.js",
  "./js/whoami.js",
  "./js/architect.js",
  "./js/detective.js",
  "./js/detective-board.js",
  "./js/detective-game.js",
  "./js/ur-game.js",
  "./js/treasure.js",
  "./js/treasury.js",
  "./js/beads.js",
  "./js/icons.js",
  "./js/lesson-picker.js",
  // შრიფტები (ქართული + ლათინური; დანარჩენი ნაწილები - საჭიროებისას)
  "./assets/fonts/noto-sans-georgian.woff2",
  "./assets/fonts/noto-sans-latin.woff2",
  "./assets/fonts/noto-serif-georgian.woff2",
  "./assets/fonts/gelasio-logo.woff2",
  "./icons/icon.svg",
  "./icons/logo-mark.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
  // დაფის შუმერული ფონი (ფრიზი + ლურსმნული ჩანაწერი)
  "./assets/images/frieze-top.svg",
  "./assets/images/frieze-bottom.svg",
  "./assets/images/cuneiform-tile.svg",
];

/* ---------- install: ჩონჩხის წინასწარი ქეშირება ---------- */

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      // cache: "reload" - HTTP ქეშის გვერდის ავლით, ყოველთვის ახალი ფაილები
      .then((cache) => cache.addAll(CORE_FILES.map((url) => new Request(url, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

/* ---------- activate: ძველი ვერსიების ქეშის წაშლა ---------- */

self.addEventListener("activate", (event) => {
  const keep = [STATIC_CACHE, IMAGE_CACHE];
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("ims-") && !keep.includes(key))
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

/* ---------- fetch ---------- */

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  // Chrome-ის ცნობილი ხარვეზის თავიდან აცილება
  if (request.cache === "only-if-cached" && request.mode !== "same-origin") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // გარე წყაროები ჩვენ არ გვაქვს

  // აუდიო (assets/audio/) - ბრაუზერი პირდაპირ ტვირთავს (ნაწილ-ნაწილ, Range მოთხოვნებით);
  // ოფლაინისთვის წინასწარ არ ინახება - ფაილები დიდია
  if (url.pathname.includes("/assets/audio/")) return;

  if (url.pathname.includes("/assets/images/")) {
    event.respondWith(staleWhileRevalidate(request, IMAGE_CACHE, MAX_IMAGES));
  } else if (DEV) {
    event.respondWith(networkFirst(request));
  } else {
    event.respondWith(cacheFirst(request));
  }
});

/** ქეშის გასაღები query-ს გარეშე: lesson.html?course=… → lesson.html */
function cacheKey(request) {
  const url = new URL(request.url);
  url.search = "";
  url.hash = "";
  return url.href;
}

/** ქსელიდან ახალი ასლი (HTTP ქეშის გადამოწმებით) და ჩაწერა ჩვენს ქეშში. */
async function fetchAndStore(request, cache, key) {
  const fresh =
    request.mode === "navigate"
      ? new Request(request.url, { cache: "no-cache", credentials: "same-origin" })
      : new Request(request, { cache: "no-cache" });
  const response = await fetch(fresh);
  if (response && response.ok && response.type === "basic") {
    await cache.put(key, response.clone());
  }
  return response;
}

/** ოფლაინში უცნობი გვერდი → შესვლის გვერდი (ის ქეშშია). */
async function offlineFallback(request, cache) {
  if (request.mode === "navigate") {
    const fallback = await cache.match(cacheKey(new Request("./index.html")));
    if (fallback) return fallback;
  }
  return Response.error();
}

/** Cache-First: ქეშიდან მყისიერად; თუ არ არის - ქსელიდან და ქეშში. */
async function cacheFirst(request) {
  const cache = await caches.open(STATIC_CACHE);
  const key = cacheKey(request);
  const cached = await cache.match(key);
  if (cached) return cached;
  try {
    return await fetchAndStore(request, cache, key);
  } catch (err) {
    return offlineFallback(request, cache);
  }
}

function timeout(ms) {
  return new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms));
}

/** სერვერი „გაიჭედა“: ბრაუზერი უკავშირდება, პასუხი კი არ მოდის (მაგ. Chrome-ს ძველი კავშირები შერჩა). */
function stuckPage() {
  const text = "<!DOCTYPE html><html lang=\"ka\"><meta charset=\"utf-8\"><title>სერვერი არ პასუხობს</title>" +
    "<h1>სერვერი არ პასუხობს</h1><p>ახალი ვერსია ვერ ჩაიტვირთა, ძველს კი განზრახ არ გაჩვენებთ.</p>" +
    "<p>დახურე ბრაუზერი მთლიანად (Mac: Cmd+Q), გახსენი თავიდან და VS Code-ში ისევ ჩართე Live Server.</p></html>";
  return new Response(text, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } });
}

/** Network-First (localhost): ყოველთვის ახალი ფაილი; ქეში - მხოლოდ თუ სერვერი გამორთულია.
    ნელი პასუხის გამო ქეშს არ ვიყენებთ: ასე ძველი ვერსია ჩუმად გამოჩნდებოდა და განახლებაც ვერ უშველიდა. */
async function networkFirst(request) {
  const cache = await caches.open(STATIC_CACHE);
  const key = cacheKey(request);
  const network = fetchAndStore(request, cache, key).catch(async () =>
    (await cache.match(key)) || offlineFallback(request, cache));
  if (request.mode !== "navigate") return network;
  return Promise.race([network, timeout(NETWORK_TIMEOUT_MS).catch(stuckPage)]);
}

/** Stale-While-Revalidate: ქეშიდან მაშინვე, ფონურად - განახლება. */
async function staleWhileRevalidate(request, cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  const network = fetch(request)
    .then(async (response) => {
      if (response && response.ok) {
        await cache.put(request, response.clone());
        if (maxEntries) await trimCache(cache, maxEntries);
      }
      return response;
    })
    .catch(() => cached || Response.error());

  return cached || network;
}

/** ქეშში მაქსიმუმ maxEntries ჩანაწერი - ყველაზე ძველი იშლება. */
async function trimCache(cache, maxEntries) {
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - maxEntries; i++) {
    await cache.delete(keys[i]);
  }
}
