const CACHE = "shadow-boxing-shell-v55";
// Shell files are fixed. The audio file list is NOT hardcoded here:
// audio/manifest.json is the single source of truth for audio assets.
// At install time the worker reads the manifest and caches every file
// listed in its "files" map, so adding a clip only requires adding it
// to audio/manifest.json (CI in scripts/check.mjs verifies consistency).
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icon.svg", "./audio/manifest.json"];
self.addEventListener("message", event => { if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting(); });
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(SHELL);
    try {
      const res = await fetch("./audio/manifest.json", { cache: "no-store" });
      if (res.ok) {
        const manifest = await res.json();
        const audioFiles = Object.keys(manifest.files || {}).map(name => "./audio/" + name);
        await cache.addAll(audioFiles);
      }
    } catch (e) { /* Audio will be cached at runtime on first successful play. */ }
    await self.skipWaiting();
  })());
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
