const CACHE_NAME = 'penguin-app-v1';
const ASSETS = [
    '/',
    '/index.html',
    '/style.css',
    '/app.js',
    '/words.js',
    '/auth.js',
    '/manifest.json'
];

// Install event: cache assets
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
        .then(cache => cache.addAll(ASSETS))
        .then(() => self.skipWaiting())
    );
});

// Activate event: clean up old caches
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cache => {
                    if (cache !== CACHE_NAME) {
                        return caches.delete(cache);
                    }
                })
            );
        })
    );
});

// Fetch event: network first, fallback to cache
self.addEventListener('fetch', (event) => {
    // Sadece GET isteklerini cachele (POST/API isteklerini atla - Firebase vb çökmemsi için)
    if (event.request.method !== 'GET') return;
    
    // Uygulamanın Firebase / CDN veya API isteklerini de internetten almasını sağla
    if (!event.request.url.startsWith(self.location.origin)) {
        return;
    }

    event.respondWith(
        fetch(event.request).catch(() => {
            return caches.match(event.request);
        })
    );
});
