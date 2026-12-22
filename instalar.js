/* Só existe na versão da internet: permite instalar e abrir sem internet. */
(function () {
  'use strict';
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () { /* segue sem */ });
  // Instalado na tela do celular: pede para o navegador não apagar os dados.
  if (window.matchMedia('(display-mode: standalone)').matches && navigator.storage && navigator.storage.persist) {
    navigator.storage.persist().catch(function () { /* sem problema */ });
  }
})();
