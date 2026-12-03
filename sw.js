/* JalNHS Teachers' Space — Offline-Ready Service Worker */
const CACHE_NAME = 'jalnhs-teachers-space-v25';

const APP_SHELL_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './teacherToolkit.js',
  './sampleData.js',
  './depedExport.js',
  './omrScanner.js',
  './qr.js',
  './syncEngine.js',
  './jszip.min.js',
  './xlsx.full.min.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './templates/ECR_JHS_Official_Template.xlsx',
  './templates/ECR_SHS_Official_Template.xlsx',
  './templates/SF1_JHS_Official_Template.xlsx',
  './templates/SF1_Official_Template.xlsx',
  './templates/SF2_Official_Template.xlsx'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return Promise.allSettled(
        APP_SHELL_ASSETS.map(asset =>
          cache.add(asset).catch(() => null)
        )
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

function fetchWithTimeout(req, timeoutMs) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(new Error('Network timeout'));
      }
    }, timeoutMs);

    fetch(req).then(res => {
      clearTimeout(timer);
      if (!settled) {
        settled = true;
        resolve(res);
      }
    }).catch(err => {
      clearTimeout(timer);
      if (!settled) {
        settled = true;
        reject(err);
      }
    });
  });
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }

  // Bypass API sync calls and external hosts (Google Fonts, etc.)
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  // Network-first with fast 2.2s timeout + immediate cache fallback so offline & spotty school Wi-Fi never hang!
  event.respondWith(
    fetchWithTimeout(req, 2200)
      .then(networkRes => {
        if (networkRes && networkRes.ok && networkRes.type === 'basic') {
          const clone = networkRes.clone();
          const cleanUrl = url.origin + url.pathname;
          caches.open(CACHE_NAME).then(cache => {
            cache.put(req, clone.clone()).catch(() => {});
            cache.put(cleanUrl, clone).catch(() => {});
          }).catch(() => {});
        }
        return networkRes;
      })
      .catch(() => {
        return caches.match(req, { ignoreSearch: true }).then(cached => {
          if (cached) return cached;
          if (req.mode === 'navigate') {
            return caches.match('./index.html').then(idx => idx || caches.match('./'));
          }
          return new Response('Offline — asset not cached', {
            status: 503,
            statusText: 'Service Unavailable'
          });
        });
      })
  );
});
