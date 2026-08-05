/**
 * Service Worker - 清一色 何待ち練習アプリ
 * オフラインでも動作するようにキャッシュを管理する
 */

const CACHE_NAME = 'mahjong-nanimachi-v1';

const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './mahjong.js',
  './tiles.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './tiles/Man1.svg',
  './tiles/Man2.svg',
  './tiles/Man3.svg',
  './tiles/Man4.svg',
  './tiles/Man5.svg',
  './tiles/Man6.svg',
  './tiles/Man7.svg',
  './tiles/Man8.svg',
  './tiles/Man9.svg',
  './tiles/Pin1.svg',
  './tiles/Pin2.svg',
  './tiles/Pin3.svg',
  './tiles/Pin4.svg',
  './tiles/Pin5.svg',
  './tiles/Pin6.svg',
  './tiles/Pin7.svg',
  './tiles/Pin8.svg',
  './tiles/Pin9.svg',
  './tiles/Sou1.svg',
  './tiles/Sou2.svg',
  './tiles/Sou3.svg',
  './tiles/Sou4.svg',
  './tiles/Sou5.svg',
  './tiles/Sou6.svg',
  './tiles/Sou7.svg',
  './tiles/Sou8.svg',
  './tiles/Sou9.svg'
];

// インストール時に全アセットをキャッシュ
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

// 古いキャッシュを削除
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

// ネットワーク優先、失敗時にキャッシュから返す
self.addEventListener('fetch', (event) => {
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // 成功したらキャッシュも更新
        const clone = response.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, clone);
        });
        return response;
      })
      .catch(() => {
        return caches.match(event.request);
      })
  );
});
