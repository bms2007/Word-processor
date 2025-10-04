const CACHE_NAME = 'business-card-generator-v1';
const PRECACHE = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './editor.js',
  './manifest.json',
  './app-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.map((key) => key !== CACHE_NAME ? caches.delete(key) : null))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  event.respondWith(
    caches.match(request).then((cached) => (
      cached || fetch(request).then((response) => {
        // Stale-while-revalidate for GET requests
        if (request.method === 'GET' && response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      }).catch(() => cached)
    ))
  );
});
