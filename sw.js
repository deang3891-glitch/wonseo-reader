// 폰에서 인터넷 없이도 앱 화면이 열리게 앱 파일만 저장해 둔다.
// (책 글·소리는 여기 말고 폰 안 IndexedDB 에 있음)
const C = "wonseo-app-v1";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon-180.png", "icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(C).then((c) => c.addAll(FILES)));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== C).map((k) => caches.delete(k)))));
  self.clients.claim();
});
// 인터넷 되면 새 앱 받고, 안 되면(3초) 저장된 앱으로
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(
    new Promise((resolve) => {
      let done = false;
      const fallback = () =>
        caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match("index.html")).then((r) => {
          if (!done && r) { done = true; resolve(r); }
        });
      const t = setTimeout(fallback, 3000);
      fetch(e.request)
        .then((r) => {
          clearTimeout(t);
          if (r.ok) { const cp = r.clone(); caches.open(C).then((c) => c.put(e.request, cp)); }
          if (!done) { done = true; resolve(r); }
        })
        .catch(() => { clearTimeout(t); fallback().then(() => { if (!done) { done = true; resolve(Response.error()); } }); });
    })
  );
});
