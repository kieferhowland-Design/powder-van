// Offline support. Everything is network-first, so a new version shows up as soon as you have signal.
// With no signal, the last saved copy of the app, forecast and daily report is used.
const VERSION = "pv-v3";
const SHELL = ["./", "index.html", "styles.css", "data.js", "app.js", "manifest.webmanifest", "icons/icon.svg", "icons/icon-192.png", "icons/apple-touch-icon.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  const mine = url.origin === location.origin;
  const keep = mine || url.hostname === "api.open-meteo.com" || url.hostname.endsWith("gstatic.com") || url.hostname.endsWith("googleapis.com");
  if (!keep) return;
  e.respondWith(
    fetch(mine ? new Request(e.request, { cache: "no-cache" }) : e.request).then(r => {
      if (r.ok) { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: mine || url.hostname === "api.open-meteo.com" }))
  );
});
