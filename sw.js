// Keep live pages and API requests online; cache only an offline notice.
const CACHE = 'jnbb-pwa-offline-v5.4';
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


// 每天早上澆水提醒：由 Cloudflare 發送 Web Push。
self.addEventListener('push', event => {
    let data = {};
    try { data = event.data?.json() || {}; } catch {}
    const title = data.title || 'JNBB ♡';
    const body = data.body || '不要偷懶沒澆水 ♡';
    event.waitUntil(self.registration.showNotification(title, {
        body,
        icon: new URL('jnbb-192.png', self.registration.scope).href,
        tag: data.tag || 'jnbb-water',
        data: { path: new URL('./#story', self.registration.scope).href }
    }));
});
self.addEventListener('notificationclick', event => {
    event.notification.close();
    event.waitUntil((async () => {
        const target = new URL('./#story', self.registration.scope).href;
        const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        const client = windows.find(c => c.url.startsWith(self.registration.scope));
        if (client) {
            await client.focus();
            client.postMessage({ type: 'JNBB_GARDEN' });
        } else {
            await self.clients.openWindow(target);
        }
    })());
});
