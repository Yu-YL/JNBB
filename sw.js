// Keep live pages and API requests online; cache only an offline notice.
const CACHE = 'jnbb-pwa-offline-v5.2';
const OFFLINE = new URL('./offline.html', self.registration.scope).href;
self.addEventListener('install', event => {
    event.waitUntil(caches.open(CACHE).then(cache => cache.add(new Request(OFFLINE, { cache: 'reload' }))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        const names = await caches.keys();
        await Promise.all(names.filter(n => n.startsWith('jnbb-pwa-offline-') && n !== CACHE).map(n => caches.delete(n)));
        await self.clients.claim();
    })());
});
self.addEventListener('fetch', event => {
    const req = event.request;
    const url = new URL(req.url);
    if (req.method !== 'GET' || req.mode !== 'navigate' || url.origin !== self.location.origin)
        return;
    const scope = new URL(self.registration.scope).pathname;
    if (url.pathname !== scope && url.pathname !== scope + 'index.html')
        return;
    event.respondWith(fetch(req).catch(async () => (await (await caches.open(CACHE)).match(OFFLINE)) || Response.error()));
});
