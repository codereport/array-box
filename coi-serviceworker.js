// COOP/COEP for static hosting. Disk identities derive from their contents so
// an unrelated deployment cannot change the ETag halfway through a VM session.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
    const request = event.request;
    const url = new URL(request.url);
    if (url.origin !== self.location.origin || (request.cache === 'only-if-cached' && request.mode !== 'same-origin')) return;
    event.respondWith((async () => {
        const response = await fetch(request);
        if (response.status === 0) return response;
        const headers = new Headers(response.headers);
        headers.set('Cross-Origin-Opener-Policy', 'same-origin');
        headers.set('Cross-Origin-Embedder-Policy', 'require-corp');
        const image = /\/wasm\/apl\/disk\/([a-f0-9]{16})\//.exec(url.pathname);
        if (image) { headers.set('ETag', `"${image[1]}"`); headers.delete('Last-Modified'); }
        return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
    })());
});
