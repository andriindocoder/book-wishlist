const CACHE_NAME = "pustaka-pwa-v2";
const PRECACHE_URLS = [
  "/id",
  "/en",
  "/id/books",
  "/en/books",
  "/id/add",
  "/en/add",
  "/manifest.webmanifest",
  "/pwa-192.png",
  "/pwa-512.png",
  "/apple-touch-icon.png",
  "/images/image_1.png",
  "/images/image_2.png",
  "/images/pustakaHQ-logo.jpeg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);

  if (
    req.method !== "GET" ||
    url.origin !== self.location.origin ||
    (url.pathname.startsWith("/api/") && url.pathname !== "/api/cover")
  ) {
    return;
  }

  // Cache-first for proxied book covers so they render instantly without blinking
  if (url.pathname === "/api/cover") {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((networkRes) => {
          if (networkRes.ok) {
            const copy = networkRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return networkRes;
        });
      })
    );
    return;
  }

  // Network-first for HTML navigations so fresh content is served when online,
  // falling back to cached shell when offline (including /books/[id] routes).
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((networkRes) => {
          if (networkRes.ok) {
            const copy = networkRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return networkRes;
        })
        .catch(async () => {
          const cached = await caches.match(req);
          if (cached) return cached;
          if (url.pathname.startsWith("/en/books")) {
            return caches.match("/en/books");
          }
          if (url.pathname.startsWith("/id/books")) {
            return caches.match("/id/books");
          }
          return caches.match("/en");
        })
    );
    return;
  }

  // Stale-while-revalidate for JS/CSS/images/fonts
  event.respondWith(
    caches.match(req).then((cached) => {
      const networkPromise = fetch(req)
        .then((networkRes) => {
          if (networkRes.ok) {
            const copy = networkRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return networkRes;
        })
        .catch(() => cached);

      return cached || networkPromise;
    })
  );
});
