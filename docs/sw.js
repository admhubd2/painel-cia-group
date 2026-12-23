// Guarda os arquivos do aplicativo para ele abrir sem internet. Os números NÃO passam por aqui:
// o aplicativo guarda a última leitura no próprio aparelho e apaga ao sair.
// Ao mudar qualquer arquivo do site, aumente a versão abaixo para os aparelhos pegarem a nova.
const VERSAO = 'cia-painel-v4';
const ARQUIVOS = [
  './', 'index.html', 'estilo.css', 'config.js', 'dc.js', 'app.js', 'manifest.webmanifest',
  'telas/resultado.html', 'telas/resultado.js', 'telas/fechamento.html', 'telas/fechamento.js',
  'telas/demonstrativo.html', 'telas/demonstrativo.js',
  'icones/logo-cia-group-branco.png', 'icones/logo-cia-group-preto.png', 'icones/icone-192.png',
  'icones/icone-512.png', 'icones/icone-mascaravel-512.png', 'icones/apple-touch-icon.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k !== VERSAO).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;                       // pedidos ao servidor (POST) seguem direto
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    // Primeiro a internet, sempre conferindo com o GitHub se o arquivo mudou (nada de cópia velha
    // do navegador misturada com arquivo novo); sem internet, a cópia guardada.
    const fresco = req.mode === 'navigate'
      ? new Request(req.url, { cache: 'no-cache', redirect: 'manual', credentials: 'same-origin' })
      : new Request(req, { cache: 'no-cache' });
    e.respondWith(fetch(fresco).then((r) => {
      if (r.ok) { const copia = r.clone(); caches.open(VERSAO).then((c) => c.put(req, copia)); }
      return r;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
  } else if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    // Fonte: a cópia guardada, se houver.
    e.respondWith(caches.match(req).then((r) => r || fetch(req).then((resp) => {
      const copia = resp.clone(); caches.open(VERSAO).then((c) => c.put(req, copia)); return resp;
    })));
  }
});
