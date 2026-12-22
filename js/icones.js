/* Ícones desenhados em SVG (traço simples, 24x24).
   São textos fixos do app, nunca dados digitados pelo usuário. */
(function () {
  'use strict';

  // Cada ícone é uma lista de formas: ['path', d] ou ['circle', cx, cy, r]
  const FORMAS = {
    hoje: [['circle', 12, 12, 4], ['path', 'M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6']],
    novo: [['circle', 12, 12, 9.5], ['path', 'M12 7.5v9M7.5 12h9']],
    servicos: [['path', 'M4 5.5h16a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1zM4 13.5h16a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1z']],
    perfil: [['circle', 12, 8, 4], ['path', 'M4 20.5c1.2-3.6 4.3-5.5 8-5.5s6.8 1.9 8 5.5']],
    whats: [['path', 'M4.5 19.5l1.2-3.6A8 8 0 1 1 8.6 18.7z'], ['path', 'M9.2 9.3c.3 2.2 2.2 4.4 4.9 5.2l1.3-1.2-1.8-1-.9.7c-.9-.4-1.7-1.2-2.1-2.1l.7-.9-1-1.8z']],
    telefone: [['path', 'M5 4h3.5l1.5 4-2.2 1.4a11 11 0 0 0 4.8 4.8L14 12l4 1.5V17a2 2 0 0 1-2 2A14 14 0 0 1 3 6a2 2 0 0 1 2-2z']],
    calendario: [['path', 'M4.5 6.5h15a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1v-12a1 1 0 0 1 1-1zM3.5 10.5h17M8 4v4M16 4v4']],
    check: [['path', 'M5 12.5l4.5 4.5L19 7.5']],
    lixo: [['path', 'M4.5 6.5h15M9.5 6.5V4.5h5v2M6.5 6.5l1 13h9l1-13M10 10.5v6M14 10.5v6']],
    editar: [['path', 'M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5zM13.5 7l3 3']],
    voltar: [['path', 'M14.5 5.5L8 12l6.5 6.5']],
    seguir: [['path', 'M9.5 5.5L16 12l-6.5 6.5']],
    busca: [['circle', 10.5, 10.5, 6], ['path', 'M15 15l5 5']],
    desfazer: [['path', 'M8.5 8.5H15a5 5 0 0 1 0 10h-4M8.5 8.5l3.5-3.5M8.5 8.5l3.5 3.5']],
    dinheiro: [['path', 'M3.5 7h17v10h-17z'], ['circle', 12, 12, 2.5], ['path', 'M6.5 10v4M17.5 10v4']],
    alerta: [['path', 'M12 3.5l9.5 16.5h-19z'], ['path', 'M12 10v4.5M12 17.2v.1']],
    relogio: [['circle', 12, 12, 9], ['path', 'M12 7v5.5l3.5 2']],
    mais: [['path', 'M12 5v14M5 12h14']],
    menos: [['path', 'M5 12h14']],
    olho: [['path', 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z'], ['circle', 12, 12, 3]],
    baixar: [['path', 'M12 4v11M7 10.5l5 5 5-5M4.5 19.5h15']],
    subir: [['path', 'M12 15.5v-11M7 9l5-5 5 5M4.5 19.5h15']],
    lua: [['path', 'M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z']],
    fechar: [['path', 'M6 6l12 12M18 6L6 18']],
    chave: [['path', 'M14.5 14.5l-2 2-1.5-1.5-1.5 1.5-1.5-1.5L6 17l-2-2 5.5-5.5'], ['circle', 15, 9, 4.5]],
    ferramenta: [['path', 'M14.5 4.5a4.5 4.5 0 0 0-4.2 6.1L4 17v3h3l6.4-6.3a4.5 4.5 0 0 0 6.1-4.2l-2.8 2.8-3-.8-.8-3z']],
    mudanca: [['path', 'M4 7.5h12.5M13 4l3.5 3.5L13 11M20 16.5H7.5M11 13l-3.5 3.5L11 20']],
    marca: [['path', 'M8.6 6.2v11.8M8.6 10.6C9 7.6 11 6.1 13.4 6.1C14.3 6.1 15.1 6.25 15.8 6.6']], // o "r" de Recebo
    enviar: [['path', 'M4 11.5l16-7-6 16-2.5-6.5z']],
    info: [['circle', 12, 12, 9.5], ['path', 'M12 11v6M12 7.5v.1']]
  };

  const NS = 'http://www.w3.org/2000/svg';

  function icone(nome, classe) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('class', 'icone' + (classe ? ' ' + classe : ''));
    (FORMAS[nome] || []).forEach(function (forma) {
      let el;
      if (forma[0] === 'circle') {
        el = document.createElementNS(NS, 'circle');
        el.setAttribute('cx', forma[1]); el.setAttribute('cy', forma[2]); el.setAttribute('r', forma[3]);
      } else {
        el = document.createElementNS(NS, 'path');
        el.setAttribute('d', forma[1]);
      }
      svg.appendChild(el);
    });
    return svg;
  }

  window.icone = icone;
})();
