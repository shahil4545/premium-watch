/* Admin app service worker: lets the admin panel install as a phone app and
   open even without internet (shows the last saved copy). Shop pages and
   database calls are never cached here. */
const CACHE = "admin-app-v3";
const SHELL = ["admin.html", "admin-style.css", "shop.js", "admin.webmanifest", "img/admin-192.png", "img/admin-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(async f => { const r = await fetch(f, { cache: "reload" }); if (!r.ok) throw new Error(f); await c.put(f, new Response(await r.blob(), { headers: r.headers })); }))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  let file = u.pathname.replace(/^\//, "") || "index.html";
  if (file === "admin") file = "admin.html"; /* Cloudflare shows admin.html as /admin */
  if (!SHELL.includes(file)) return;
  /* network first, so the app always gets the newest version; cache only when offline */
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(file, copy)); }
      return r;
    }).catch(() => caches.match(file))
  );
});

/* New order notification */
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: "New order", body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "🛍️ New Order", {
    body: d.body || "", icon: "img/admin-192.png", badge: "img/admin-192.png",
    tag: "order-" + (d.id || Date.now()), renotify: true, data: { url: d.url || "/admin.html" }
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "/admin.html", self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(ws => {
    const w = ws.find(c => /\/admin(\.html)?([?#]|$)/.test(c.url));
    if (w) { w.navigate(url).catch(() => {}); return w.focus(); }
    return self.clients.openWindow(url);
  }));
});
