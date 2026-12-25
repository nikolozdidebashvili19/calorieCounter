// Only shows reminders and opens the app when one is tapped. Nothing personal is cached.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = e.notification.data?.url ?? '/home';
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((c) => (c[0] ? c[0].focus().then((w) => w.navigate(url)) : self.clients.openWindow(url))));
});
