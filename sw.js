// يعمل البرنامج دون إنترنت بعد أول فتح. غيّر الرقم مع كل تحديث للبيانات أو الملفات.
const V = "tw-10";
const CORE = ["./", "css/app.css", "js/app.js", "js/engine.js", "js/export.js", "js/book.js", "js/today.js", "js/others.js", "js/reader.js", "js/shakir-index.js", "manifest.webmanifest", "icons/icon-192.png",
  "data/calendar-data.json", "data/historical-events.json", "data/nile-flood-data.json", "data/extraction-review.json", "data/sources.json", "data/annals.json", "data/month-firsts.json", "data/world-events.json",
  "fonts/amiri-arabic-700-normal.woff2", "fonts/amiri-arabic-400-normal.woff2", "fonts/ibm-plex-sans-arabic-arabic-400-normal.woff2", "fonts/ibm-plex-sans-arabic-arabic-600-normal.woff2", "fonts/ibm-plex-sans-arabic-latin-400-normal.woff2", "fonts/ibm-plex-sans-arabic-latin-600-normal.woff2",
  "vendor/pdf.min.js", "vendor/pdf.worker.min.js"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== V).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  // الشبكة أولًا ليصل التحديث، والمخزن عند الانقطاع
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(V).then((s) => s.put(e.request, c))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || (e.request.mode === "navigate" ? caches.match("./") : Response.error()))));
});
