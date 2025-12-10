const CACHE_NAME = "app-turismo-static-v1";
const OFFLINE_URLS = [
  "/",
  "/index.html",
  "/leyendas.html",
  "/mitos.html",
  "/styles/main.css",
  "/scripts/main.js",
  "/scripts/stories.js",
  "/scripts/story-pages.js",
  "/scripts/reco-modal.js",
  "/scripts/nav-loader.js",
  "/scripts/spa-nav.js",
  "/assets/images/logo julikio vera.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(OFFLINE_URLS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((key) => (key === CACHE_NAME ? null : caches.delete(key)))
        )
      )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
