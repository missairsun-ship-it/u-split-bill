// u起分帳 — Service Worker（僅快取前端靜態資源，不快取 API）
const CACHE = "uqsz2-shell-v69";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./favicon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./engine/prefs.js",
  "./engine/routes.js",
  "./engine/store.js",
  "./gateway/stub.js",
  "./model/expense.js",
  "./model/money.js",
  "./model/schedule.js",
  "./model/settle.js",
  "./model/split.js",
  "./screens/companions.js",
  "./screens/expense.js",
  "./screens/home.js",
  "./screens/ledger.js",
  "./screens/prefs.js",
  "./screens/schedule.js",
  "./screens/settle.js",
  "./screens/trip.js",
  "./shared/markup.js",
  "./shared/pretty.js",
  "./start.js",
  "./theme/base.css",
  "./theme/chrome.css",
  "./theme/screens.css",
  "./theme/tokens.css", "./theme/patterns.css",
  "./theme/widgets.css",
  "./widgets/chrome.js",
  "./widgets/glyphs.js",
  "./widgets/modal.js",
  "./widgets/snack.js",
  "./widgets/category-chart.js",
  "./widgets/assistant.js",
  "./widgets/cats/orange.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // HTML：network-first，避免舊版卡死更新；離線時用快取
  if (request.mode === "navigate" || url.pathname.endsWith(".html")) {
    event.respondWith(
      fetch(request, { cache: "no-cache" })
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put("./index.html", copy));
          return res;
        })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  // 靜態資源：network-first，有網路一律拿最新版並更新快取；離線才用快取
  event.respondWith(
    fetch(request, { cache: "no-cache" })
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return res;
      })
      .catch(() => caches.match(request))
  );
});
