/* Smart Teacher Pro - PWA Service Worker
 * ضع هذا الملف بجانب ملف HTML على نفس الاستضافة (HTTPS).
 */
const CACHE_NAME = 'smart-teacher-pro-shell-v1';
const APP_ROOT = './';

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      await cache.add(new Request(APP_ROOT, { cache: 'reload' }));
    } catch (error) {
      // قد تمنع بعض الاستضافات التخزين أثناء أول تثبيت؛ يبقى العامل فعالاً.
      console.warn('PWA app-shell cache skipped:', error);
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith('smart-teacher-pro-') && name !== CACHE_NAME).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const requestUrl = new URL(request.url);
  if (requestUrl.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
          await cache.put(APP_ROOT, response.clone());
        }
        return response;
      } catch (error) {
        const cachedPage = await caches.match(request, { ignoreSearch: true });
        if (cachedPage) return cachedPage;
        const cachedRoot = await caches.match(APP_ROOT);
        if (cachedRoot) return cachedRoot;
        return new Response('لا يتوفر إصدار محفوظ من البرنامج. اتصل بالإنترنت وافتح البرنامج مرة واحدة.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      return new Response('', { status: 504, statusText: 'Gateway Timeout' });
    }
  })());
});
