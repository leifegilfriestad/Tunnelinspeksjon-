// Service worker: appen fungerer uten dekning etter første åpning.
// Øk VERSJON når filene endres, så får telefonen tilbud om oppdatering.
const VERSJON = 'tunnelinspeksjon-v2';
const FILER = ['./', 'index.html', 'app.js', 'zip.js', 'kodeverk.js', 'manifest.webmanifest', 'ikon-192.png', 'ikon-512.png', 'ikon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSJON).then(c => c.addAll(FILER)));
});
self.addEventListener('message', e => { if (e.data === 'aktiver') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== VERSJON).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(svar => svar || fetch(e.request)));
});
