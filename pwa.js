// Optional PWA registration, independent of site features.
if ('serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', {scope: './'})
      .catch(error => console.warn('JNBB PWA registration:', error));
  }, {once: true});
}
