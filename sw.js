// Lock screen alerts (28 Dec 2026). Shows the alert, and opens the app when it's tapped. Nothing else: no saved pages, no client details.
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('push', function (e) {
  var d = {}; try { d = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.t || 'MH Performance', { body: d.b || 'Open your app to see what\'s new.', icon: 'icon-192.png', tag: 'mhp' }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var home = new URL('./', self.location).pathname;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (l) {
    var c = l.filter(function (x) { return new URL(x.url).pathname.replace(/index\.html$/, '') === home; })[0];
    return c ? c.focus() : self.clients.openWindow('./');   // the page remembers this phone's link
  }));
});
