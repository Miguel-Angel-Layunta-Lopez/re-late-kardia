/* Re-Late Kardia · Service Worker
   SPDX-License-Identifier: AGPL-3.0-or-later
   © 2026 Miguel Ángel Layunta López y Re-Late · revisión del código: SW v4
   (Ojo: el contador de este comentario NO es el de la caché.
    La caché se llama con la constante VERSION de más abajo.)

   Cambios v4: precache explícito + inclusión de kardia-plus.js
   Caché v10: se retira la copia antigua tras aplicar D1, D2, D3 y D4
              en index.html y kardia-clinica.js
*/

const VERSION = 'kardia-v12';       // ← sube este número en cada publicación
const CACHE = VERSION;

/* Ficheros del "app shell". Si alguno no existe NO rompe la instalación
   (cada uno se cachea por separado y los fallos se ignoran). */
const FICHEROS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './kardia-plus.js',
  './kardia-clinica.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon-180.png'
];

/* ---------- INSTALACIÓN ---------- */
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(FICHEROS.map((f) => cache.add(f).catch(() => null)));
    await self.skipWaiting();
  })());
});

/* ---------- ACTIVACIÓN: borra cachés antiguas ---------- */
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const claves = await caches.keys();
    await Promise.all(claves.map((k) => (k === CACHE ? null : caches.delete(k))));
    await self.clients.claim();
  })());
});

/* ---------- FETCH ---------- */
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // No interceptar otros dominios (re-late.es, wa.me, GitHub Pages…)
  if (url.origin !== self.location.origin) return;
  // No cachear datos clínicos ni llamadas a API
  if (url.pathname.includes('/api/')) return;

  // Navegación: red primero, caché como respaldo (offline)
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const red = await fetch(req);
        const cache = await caches.open(CACHE);
        cache.put(req, red.clone());
        return red;
      } catch (err) {
        const cache = await caches.open(CACHE);
        return (await cache.match(req)) ||
               (await cache.match('./index.html')) ||
               (await cache.match('./')) ||
               Response.error();
      }
    })());
    return;
  }

  // Estáticos: caché primero, red después
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const guardado = await cache.match(req, { ignoreSearch: true });
    if (guardado) return guardado;
    try {
      const red = await fetch(req);
      if (red && red.status === 200 && red.type === 'basic') {
        cache.put(req, red.clone());
      }
      return red;
    } catch (err) {
      return Response.error();
    }
  })());
});
