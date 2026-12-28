/* Keeps only the page itself (no data, no password), so that the app opens without a net. The newest page is asked for first. */
const BOX = "overview-fd057fc8", FILES = ["./","style.css","config.js","app.js","manifest.webmanifest","demo.json","icons/round-192.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(BOX).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith("overview-") && n!==BOX).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); if (e.request.method!=="GET" || u.origin!==location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(e.request,{cache:"no-cache"}).then(r=>{ if (r.ok) { const c = r.clone(); caches.open(BOX).then(b=>b.put(e.request,c)); } return r; }).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(m=>m||Response.error())));
});
