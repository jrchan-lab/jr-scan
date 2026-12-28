/* Keeps only the page itself: no data, no password, not even the made-up example. The newest page is asked for first; without a net the kept one opens and says so. */
const BOX = "overview-fa4b0e56", FILES = ["./","style.css","bar.css","bar.js","config.js","app.js","manifest.webmanifest","icons/round-192.png"], KEEP = new Set(FILES.map(f=>new URL(f,self.registration.scope).href));
self.addEventListener("install", e => e.waitUntil(caches.open(BOX).then(c=>c.addAll([...KEEP].map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith("overview-") && n!==BOX).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); u.search = ""; u.hash = ""; if (e.request.method!=="GET" || !KEEP.has(u.href)) return;
  e.respondWith(fetch(e.request,{cache:"no-cache"}).then(r=>{ if (r.ok) { const c = r.clone(); caches.open(BOX).then(b=>b.put(u.href,c)); } return r; }).catch(()=>caches.match(u.href).then(m=>m||Response.error())));
});
