// Service Worker for Anti-arnaque Belgique (Lobozoro/Anti-arnaque)
// Strategy: Network-first for HTML (so GitHub Pages updates always apply immediately),
// Cache-first for static assets (icons, manifest).

const CACHE_NAME = "anti-arnaque-v1";
const STATIC_ASSETS = [
  "./manifest.json",
  "./1798487811281.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Never intercept external DNS/RDAP or CDN workers harshly; let browser handle them normally
  if (url.origin !== self.location.origin) return;

  // Network-first for HTML navigation / index.html so updates go live immediately
  if (req.mode === "navigate" || url.pathname.endsWith(".html") || url.pathname.endsWith("/")) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Cache-first for local static assets
  event.respondWith(
    caches.match(req).then((cached) => cached || fetch(req))
  );
});
