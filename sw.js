// Works offline. The internet goes first but gets 4 seconds; then the copy is shown while the fetch goes on and fills the
// copy for next time. tools/bundle.py fills in the version. Other games share this address: only mud-town- copies are removed.
var CACHE = 'mud-town-2efcda675b';
var FILES = ['./', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(FILES.map(function (f) { return fetch(new Request(f, {cache: 'no-cache'})).then(function (r) { if (!r.ok) throw new Error(f); return c.put(f, r); }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('mud-town-') === 0 && k !== CACHE; }).map(function (k) { return caches['delete'](k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var q = e.request, url = q.url.split('#')[0].split('?')[0], net;
  if (q.method !== 'GET' || q.url.indexOf(self.registration.scope) !== 0) return;   // the Family Hub's Sheet is never touched
  function copy() {
    return caches.open(CACHE).then(function (c) { return c.match(q, {ignoreSearch: true}).then(function (r) { return r || (q.mode === 'navigate' ? c.match('./') : undefined); }); });
  }
  net = fetch(q).then(function (r) {
    var keep; if (!r.ok || r.redirected || r.type === 'opaque') return r;
    keep = r.clone(); return caches.open(CACHE).then(function (c) { return c.put(url, keep); }).then(function () { return r; }, function () { return r; });
  });
  e.waitUntil(net.then(null, function () { }));
  e.respondWith(new Promise(function (ok, no) {
    var t = setTimeout(function () { copy().then(function (r) { if (r) ok(r); }, function () { }); }, 4000);
    net.then(function (r) { clearTimeout(t); if (r.ok) return ok(r); copy().then(function (c) { ok(c || r); }, function () { ok(r); }); },
      function (x) { clearTimeout(t); copy().then(function (c) { if (c) ok(c); else no(x); }, no); });
  }));
});
