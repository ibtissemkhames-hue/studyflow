/* StudyFlow AI : fonctionne hors ligne. Les fichiers sont servis depuis le cache puis mis à jour en arrière-plan.
   Quand vous changez les fichiers, augmentez le numéro de VERSION pour forcer la mise à jour.
   Ne supprimer que les caches « sf-… » : les caches « bib-… » appartiennent à l'app Bibliothèque (dossier bibliotheque/, même site). */
var VERSION = 'sf-v34';
var FILES = ['./', './index.html', './app.js', './manifest.webmanifest', './icon-192.png', './icon-512.png',
  './logo.webp', './banniere-livres.webp', './feuille-1.webp', './feuille-2.webp', './fond-banniere.webp',
  './ic-pomodoro.webp', './ic-cours.webp', './ic-qcm.webp', './ic-stats.webp', './ic-tomato.webp', './ic-trophy.webp', './ic-tea.webp', './ic-moon.webp',
  './ic-rev.webp', './ic-set.webp', './ic-plan.webp', './ic-final.webp', './ic-today.webp'];
/* cache: 'reload' / 'no-cache' : toujours redemander les fichiers au serveur, jamais une ancienne copie gardée par le navigateur */
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('sf-') === 0 && k !== VERSION; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var r = e.request; if (r.method !== 'GET') return;
  var u = new URL(r.url); if (u.origin !== location.origin) return;
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(function (hit) {
    var net = fetch(r.mode === 'navigate' ? r.url : r, { cache: 'no-cache' }).then(function (res) { if (res && res.ok) { var cp = res.clone(); caches.open(VERSION).then(function (c) { c.put(r, cp); }); } return res; }).catch(function () { return hit; });
    return hit || net;
  }));
});

self.addEventListener('notificationclick', function (e) { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) { for (var i = 0; i < cs.length; i++) { if ('focus' in cs[i]) return cs[i].focus(); } return self.clients.openWindow('./'); })); });
