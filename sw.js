/* 鲸词 · Service Worker：应用外壳与词库离线可用 */
const CACHE = 'jingci-v1.1.0';
const CDN = 'https://cdn.jsdelivr.net/gh/jh8tk4r8y6-dotcom/jingci@v1.1.0/';
const LOCAL = self.location.hostname === 'jh8tk4r8y6-dotcom.github.io' ? CDN : './';
const ASSETS = [
  './', './index.html', './manifest.webmanifest', './icons/favicon.svg', './icons/icon-192.png',
  './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png',
  LOCAL + 'src/styles.css', LOCAL + 'src/main.js', LOCAL + 'src/store.js', LOCAL + 'src/speech.js',
  LOCAL + 'src/icons.js', LOCAL + 'src/grammar.js', LOCAL + 'src/speaking.js', LOCAL + 'data/words.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
      .catch((err) => console.warn('precache partial', err))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const ours = url.origin === self.location.origin || req.url.startsWith(CDN);
  if (!ours) return; // 发音音频（endict）走网络，失败时由页面退回系统 TTS
  if (url.pathname.includes('/audio/')) return; // Range 音频不经过 SW 缓存，交给浏览器/CDN，避免移动端回放问题

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then((resp) => {
        const copy = resp.clone(); caches.open(CACHE).then((c) => c.put('./index.html', copy)).catch(() => {});
        return resp;
      }).catch(() => caches.match('./index.html').then((hit) => hit || caches.match('./')))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((resp) => {
        if (resp && resp.ok) { const copy = resp.clone(); caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {}); }
        return resp;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
