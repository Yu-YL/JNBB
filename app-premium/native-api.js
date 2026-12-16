/* Android-only HTTP adapter. Only the existing JNBB API uses the native bridge. */
(() => {
  'use strict';
  const c = window.Capacitor;
  if (!c?.isNativePlatform?.()) return;
  const originalFetch = window.fetch.bind(window);
  const apiOrigin = 'https://jnbb-api.yu-yl-19970805.workers.dev';
  window.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url, location.href);
    if (url.origin !== apiOrigin) return originalFetch(input, init);
    const method = (init.method || 'GET').toUpperCase();
    if (!['GET', 'POST'].includes(method)) throw new TypeError('Unsupported JNBB request');
    const signal = init.signal;
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const headers = {};
    new Headers(init.headers || {}).forEach((v, k) => {
      if (['authorization','content-type','accept'].includes(k.toLowerCase())) headers[k] = v;
    });
    const options = { url: url.href, method, headers, connectTimeout: 12000, readTimeout: 12000, disableRedirects: true, responseType: 'json' };
    if (init.body !== undefined) options.data = typeof init.body === 'string' ? JSON.parse(init.body) : init.body;
    const http = c.Plugins?.CapacitorHttp;
    const r = http?.request ? await http.request(options) : await c.nativePromise('CapacitorHttp', 'request', options);
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const noBody = [204,205,304].includes(r.status);
    const body = noBody ? null : typeof r.data === 'string' ? r.data : JSON.stringify(r.data ?? null);
    return new Response(body, {status:r.status, headers: {'Content-Type':'application/json'}});
  };
})();
