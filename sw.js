/* Service worker: pré-cache do app shell (cache-first). NUNCA intercepta o Apps Script:
   só trata GET de mesma origem; todo o resto (inclusive script.google.com) vai direto à rede. */
const VERSAO = 'painel-mobile-v1';
const SHELL = ['./', 'index.html', 'manifest.json', 'css/base.css', 'css/mobile.css',
  'js/config.js', 'js/cache.js', 'js/utils.js', 'js/api.js', 'js/state.js', 'js/bloqueio.js',
  'js/cartoes.js', 'js/formulario.js', 'js/main.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req)));
});
