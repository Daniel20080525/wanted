// 有網路就拿最新版，沒網路就用存下來的
const N = "wanted-v3", F = ["./", "index.html", "manifest.json", "icon192.png", "icon512.png", ...["game", "fighter", "world", "shape", "audio", "net", "menu", "three.module.min"].map((n) => `js/${n}.js`)];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(N).then((c) => c.addAll(F))); self.skipWaiting(); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith("wanted-") && n !== N).map((n) => caches.delete(n))))); self.clients.claim(); });
self.addEventListener("fetch", (e) => { if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return; e.respondWith(fetch(e.request, { cache: "no-cache" }).then((r) => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(N).then((k) => k.put(e.request, c))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }))); });
