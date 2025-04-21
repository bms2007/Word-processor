self.addEventListener('install', e => {
  e.waitUntil(
    caches.open('word-processor').then(cache => {
      return cache.addAll([
        './',
        './index.html',
        './css/style.css',
        './js/app.js',
        './js/editor.js',
        './manifest.json'
      ]);
    })
  );
});

self.addEventListener('fetch', e => {
  e.respondWith(
    caches.match(e.request).then(response => response || fetch(e.request))
  );
});
