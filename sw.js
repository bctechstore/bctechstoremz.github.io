/* BC TECH DICAS · service worker simples
   Guarda o site no telemóvel para abrir mais rápido e funcionar com a rede fraca.
   Para forçar uma atualização, muda o número da versão abaixo. */
const V = 'bctd-v10';
const BASE = ['./', 'index.html', 'produtos.js', 'logos.js', 'manifest.webmanifest', 'icon-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(V)
      .then(c => Promise.all(BASE.map(u => c.add(u).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (new URL(r.url).pathname === '/versao.json') return; // verificação de versão: sempre da rede
  if (r.mode === 'navigate') {
    // páginas: tenta a rede primeiro; sem rede, mostra a última versão guardada
    e.respondWith(
      fetch(r).then(res => {
        const cp = res.clone();
        caches.open(V).then(c => c.put('index.html', cp));
        return res;
      }).catch(() => caches.match('index.html').then(m => m || caches.match('./')))
    );
    return;
  }
  // ficheiros: mostra o guardado e atualiza por trás
  e.respondWith(
    caches.match(r).then(m => {
      const net = fetch(r).then(res => {
        if (res && res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); }
        return res;
      }).catch(() => m);
      return m || net;
    })
  );
});

/* Notificações do site (só o dono as ativa, no admin). */
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) {}
  e.waitUntil(self.registration.showNotification(d.t || 'BC TECH DICAS', {
    body: d.b || '',
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    tag: d.c || 'pedido',
    data: { u: d.u || '/' }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const u = (e.notification.data && e.notification.data.u) || '/';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    for (const c of l) { if ('focus' in c) return c.focus(); }
    return clients.openWindow(u);
  }));
});
