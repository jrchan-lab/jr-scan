/* Keeps only the page itself: no data, no password, not even the made-up example. The newest page is asked for first; without a net the kept one opens and says so. */
const BOX = "zhi-56c5eac9", FILES = ["./","style.css","bar.css","bar.js","zhi.js","config.js","app.js","manifest.webmanifest","icons/round2-192.png","days.html","scan.html","student.html","call.html","days.css","scan.css","student.css","call.css","places.js","fake-class.js"], KEEP = new Set(FILES.map(f=>new URL(f,self.registration.scope).href));
self.addEventListener("install", e => e.waitUntil(caches.open(BOX).then(c=>c.addAll([...KEEP].map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith("zhi-") && n!==BOX).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); u.search = ""; u.hash = ""; if (e.request.method!=="GET" || !KEEP.has(u.href)) return;
  e.respondWith(fetch(e.request,{cache:"no-cache"}).then(r=>{ if (r.ok) { const c = r.clone(); caches.open(BOX).then(b=>b.put(u.href,c)); } return r; }).catch(()=>caches.match(u.href).then(m=>m||Response.error())));
});
/* a signal from outside: always empty, so the words are here and say nothing about a class or a pupil. Whatever may come with it is not read */
self.addEventListener("push", e => e.waitUntil(self.registration.showNotification("小知", {body:"有新的课，打开看。", icon:"icons/round2-192.png", badge:"icons/round2-96.png", tag:"lesson", renotify:true, data:"#today/lessons"})));
/* a notice pressed: 小知 comes to the front, on what it was about. Only a place inside this page is opened */
self.addEventListener("notificationclick", e => { e.notification.close(); const at = /^#[a-z/-]+$/.test(e.notification.data||"") ? e.notification.data : "#today";
  e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(L=>{ const w = L.find(c=>c.url.startsWith(self.registration.scope)); return w ? w.focus().then(()=>w.navigate("./"+at)).catch(()=>{}) : self.clients.openWindow("./"+at); })); });
