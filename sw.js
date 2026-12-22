/* Gestionnaire de caisse - Service Worker (stale-while-revalidate) */
var CACHE_NAME = 'gestionnaire-caisse-v1';
var ASSETS = ['./', './index.html', './sw.js'];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(ASSETS).catch(function () {
        return null;
      });
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (key) {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
          return null;
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') {
    return;
  }

  var url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }

  /* Ne jamais intercepter les requetes vers un autre domaine (ex: api.github.com) */
  if (url.origin !== self.location.origin) {
    return;
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return;
  }

  event.respondWith(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.match(req).then(function (cached) {
        var fetchPromise = fetch(req).then(function (networkRes) {
          if (networkRes && networkRes.status === 200 && networkRes.type === 'basic') {
            cache.put(req, networkRes.clone());
          }
          return networkRes;
        }).catch(function () {
          return cached;
        });

        return cached || fetchPromise;
      });
    })
  );
});
