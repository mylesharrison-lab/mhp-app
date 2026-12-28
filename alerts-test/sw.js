// Shows an alert on the lock screen, and opens the page when it's tapped.
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('push', function (e) {
  var d = {}; try { d = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.t || 'MH Performance', { body: d.b || 'Open your app to see what\'s new.', icon: '../icon-192.png', tag: 'mhp' }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(function (l) { return l[0] ? l[0].focus() : self.clients.openWindow('./'); }));
});
