const CACHE = "shadow-boxing-shell-v50";
const ASSETS = ["./", "./index.html", "./manifest.webmanifest", "./icon.svg", "./audio/manifest.json",
  "./audio/jab.mp3", "./audio/double-jab.mp3", "./audio/one-two.mp3", "./audio/double-jab-cross.mp3", "./audio/cross.mp3", "./audio/lead-hook.mp3",
  "./audio/rear-hook.mp3", "./audio/uppercut.mp3", "./audio/body-shot.mp3", "./audio/slip.mp3",
  "./audio/duck.mp3", "./audio/side-step.mp3", "./audio/block.mp3", "./audio/diamond-step.mp3",
  "./audio/gong.mp3", "./audio/rest-start.mp3", "./audio/rest-warning.mp3", "./audio/countdown.mp3",
  "./audio/rest-end.mp3", "./audio/finish.mp3"];
self.addEventListener("message", event => { if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting(); });
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;

  // Always ask the network for app navigations first so installed PWAs do not
  // keep showing an old index.html after a successful Pages deployment.
  if (req.mode === "navigate" || new URL(req.url).pathname.endsWith("/index.html")) {
    event.respondWith(fetch(req, { cache: "no-store" }).then(res => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(cache => cache.put("./index.html", copy));
      }
      return res;
    }).catch(() => caches.match("./index.html").then(hit => hit || caches.match("./"))));
    return;
  }

  event.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match("./index.html"))));
});
