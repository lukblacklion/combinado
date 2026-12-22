/* Guarda uma cópia do app no aparelho, para abrir sem internet.
   Sempre tenta a versão mais nova primeiro. Não guarda nenhum dado seu.
   (ferramentas/montar.js preenche a versão e a lista de arquivos) */
'use strict';
const COPIA = 'combinado-app-84b300e1dd';
const ARQUIVOS = ["./","index.html","css/estilo.css","js/util.js","js/icones.js","js/dados.js","js/resumo.js","js/contas.js","js/mensagens.js","js/componentes.js","js/app.js","js/telas/hoje.js","js/telas/servicos.js","js/telas/novo.js","js/telas/detalhe.js","js/telas/cliente.js","js/telas/perfil.js","js/telas/entrar.js","instalar.js","manifest.webmanifest","icones/apple-180.png","icones/icone-192.png","icones/icone-512.png","icones/mascara-512.png"];

self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(COPIA).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil(caches.keys()
    .then((nomes) => Promise.all(nomes.filter((n) => n.startsWith('combinado-app-') && n !== COPIA)
      .map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (ev) => {
  const pedido = ev.request;
  if (pedido.method !== 'GET' || new URL(pedido.url).origin !== self.location.origin) return;
  ev.respondWith(fetch(pedido).then((resposta) => {
    if (resposta.ok) {
      const nova = resposta.clone();
      ev.waitUntil(caches.open(COPIA).then((c) => c.put(pedido, nova)));
    }
    return resposta;
  }).catch(() => caches.match(pedido, { ignoreSearch: true }).then((r) => r || caches.match('./'))));
});
