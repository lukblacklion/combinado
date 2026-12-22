/* O "maestro" do app: rotas, menu, avisos (com Desfazer) e janelas. */
(function () {
  'use strict';
  const U = window.Util;
  const h = U.h;
  const D = window.Dados;

  const MENU = [
    { rota: 'hoje', rotulo: 'Hoje', icone: 'hoje' },
    { rota: 'novo', rotulo: 'Novo', icone: 'novo' },
    { rota: 'servicos', rotulo: 'Serviços', icone: 'servicos' },
    { rota: 'perfil', rotulo: 'Perfil', icone: 'perfil' }
  ];

  const TITULOS = {
    hoje: 'Hoje', novo: 'Novo orçamento', servicos: 'Serviços', servico: 'Serviço',
    editar: 'Editar orçamento', perfil: 'Perfil', entrar: 'Entrar'
  };

  const telaLarga = window.matchMedia('(min-width: 1024px)');
  const temaEscuroDoAparelho = window.matchMedia('(prefers-color-scheme: dark)');

  const App = {
    telas: {},          // cada arquivo em js/telas/ registra a sua aqui
    ultimaLista: 'hoje',
    rotaAtual: null,
    veioDaLista: false
  };

  /* ---------- Rotas ---------- */

  function lerRota() {
    const partes = (location.hash || '').replace(/^#\/?/, '').split('/');
    const nome = partes[0] || 'hoje';
    let id = null;
    try { id = partes[1] ? decodeURIComponent(partes[1]) : null; } catch (e) { id = partes[1]; }
    if (!TITULOS[nome]) return { nome: 'hoje', id: null, extra: null };
    return { nome: nome, id: id, extra: partes[2] || null };
  }

  App.ir = function (hash, opcoes) {
    if (opcoes && opcoes.substituir) location.replace(hash);
    else if (location.hash === hash) App.render();
    else location.hash = hash;
  };

  App.voltar = function () {
    if (App.veioDaLista && history.length > 1) { App.veioDaLista = false; history.back(); return; }
    location.replace('#/' + App.ultimaLista);
  };

  App.ehLarga = function () { return telaLarga.matches; };

  /* ---------- Tema ---------- */

  function aplicarTema() {
    const escolha = D.estado.tema;
    const escuro = escolha === 'escuro' || (escolha === 'auto' && temaEscuroDoAparelho.matches);
    document.documentElement.setAttribute('data-tema', escuro ? 'escuro' : 'claro');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', escuro ? '#0F1216' : '#F5F6F8');
  }

  /* ---------- Menu ---------- */

  function montarMenu() {
    const nav = document.getElementById('menu');
    U.limpar(nav);
    indiceBolha = -1;
    nav.appendChild(h('div', { class: 'marca', 'aria-hidden': 'true' },
      h('span', { class: 'marca-simbolo' }, window.icone('marca')),
      h('span', { class: 'marca-nome' }, 'Revo')));
    const lista = h('ul', { class: 'menu-lista' },
      h('li', { class: 'menu-bolha', 'aria-hidden': 'true' }));
    MENU.forEach(function (m) {
      lista.appendChild(h('li', null,
        h('a', { class: 'menu-item menu-' + m.rota, href: '#/' + m.rota, 'data-rota': m.rota, draggable: 'false' },
          h('span', { class: 'menu-icone' }, window.icone(m.icone)),
          h('span', { class: 'menu-rotulo' }, m.rotulo))));
    });
    nav.appendChild(lista);
    prepararArraste(lista);
  }

  function marcarMenu(nomeRota) {
    let ativo = nomeRota;
    if (nomeRota === 'servico') ativo = App.ultimaLista;
    if (nomeRota === 'editar') ativo = 'servicos';
    document.querySelectorAll('.menu-item').forEach(function (a) {
      if (a.getAttribute('data-rota') === ativo) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    moverBolha(MENU.findIndex(function (m) { return m.rota === ativo; }));
  }

  /* ---------- Bolha de vidro do menu (celular) ---------- */

  const movimentoReduzido = window.matchMedia('(prefers-reduced-motion: reduce)');
  let indiceBolha = -1;

  function moverBolha(indice) {
    const bolha = document.querySelector('.menu-bolha');
    if (!bolha || indice < 0) return;
    const antes = indiceBolha;
    indiceBolha = indice;
    bolha.style.left = (indice * 25) + '%';
    if (antes >= 0 && antes !== indice) animarBolha(bolha, antes * 25, indice * 25);
  }

  // Estica na direção do destino, passa um pouco e volta, como uma gota.
  function animarBolha(bolha, de, ate) {
    if (movimentoReduzido.matches || !bolha.animate) return;
    const distancia = Math.abs(ate - de);
    const sentido = ate > de ? 1 : -1;
    bolha.animate([
      { left: de + '%', width: '25%', transform: 'scale(1)' },
      { left: (Math.min(de, ate) + distancia * 0.12) + '%', width: (25 + distancia * 0.76) + '%', transform: 'scale(1.03, .84)', offset: 0.4 },
      { left: (ate + sentido * 1.6) + '%', width: '25%', transform: 'scale(.93, 1.1)', offset: 0.72 },
      { left: ate + '%', width: '25%', transform: 'scale(1)' }
    ], { duration: 480, easing: 'cubic-bezier(.3, .7, .3, 1)' });
  }

  // Segurar e arrastar: a bolha segue o dedo e solta na aba mais próxima.
  function prepararArraste(lista) {
    let arraste = null;
    let ignorarClique = false;
    const bolha = lista.querySelector('.menu-bolha');
    const destacar = function (indice) {
      lista.querySelectorAll('.menu-item').forEach(function (a, i) { a.classList.toggle('sob-a-bolha', i === indice); });
    };

    lista.addEventListener('pointerdown', function (ev) {
      if (App.ehLarga() || ev.button > 0) return;
      arraste = { id: ev.pointerId, x: ev.clientX, movendo: false, indice: indiceBolha };
      bolha.classList.add('pressionada');
    });
    window.addEventListener('pointermove', function (ev) {
      if (!arraste || ev.pointerId !== arraste.id) return;
      if (!arraste.movendo) {
        if (Math.abs(ev.clientX - arraste.x) < 8) return;
        arraste.movendo = true;
        try { lista.setPointerCapture(ev.pointerId); } catch (e) { /* segue sem */ }
      }
      const r = lista.getBoundingClientRect();
      const largura = r.width / MENU.length;
      const esquerda = Math.max(0, Math.min(r.width - largura, ev.clientX - r.left - largura / 2));
      arraste.indice = Math.round(esquerda / largura);
      bolha.style.left = (esquerda / r.width * 100) + '%';
      destacar(arraste.indice);
    });
    const soltar = function (ev) {
      if (!arraste || ev.pointerId !== arraste.id) return;
      const a = arraste;
      arraste = null;
      bolha.classList.remove('pressionada');
      destacar(-1);
      if (!a.movendo) return; // toque simples: o próprio link cuida
      ignorarClique = true;
      setTimeout(function () { ignorarClique = false; }, 350);
      const destino = ev.type === 'pointercancel' ? indiceBolha : a.indice;
      if (destino < 0) return;
      const de = parseFloat(bolha.style.left) || 0;
      indiceBolha = destino;
      bolha.style.left = (destino * 25) + '%';
      animarBolha(bolha, de, destino * 25);
      if (ev.type !== 'pointercancel') App.ir('#/' + MENU[destino].rota);
    };
    window.addEventListener('pointerup', soltar);
    window.addEventListener('pointercancel', soltar);
    lista.addEventListener('click', function (ev) {
      if (ignorarClique) { ev.preventDefault(); ev.stopPropagation(); }
    }, true);
  }

  /* ---------- Tremida (senha errada) ---------- */

  // Treme na tela e, onde o aparelho deixa (o iPhone não deixa), vibra.
  App.tremer = function (el) {
    el.classList.remove('tremer');
    void el.offsetWidth; // recomeça a animação
    el.classList.add('tremer');
    el.addEventListener('animationend', function fim(ev) {
      if (ev.target !== el) return;
      el.classList.remove('tremer');
      el.removeEventListener('animationend', fim);
    });
    if (window.navigator.vibrate) window.navigator.vibrate([50, 40, 50]);
  };

  /* ---------- Botão que vira check (pagou, agendou) ---------- */

  let segurando = false;      // a tela espera o check terminar
  let faltaDesenhar = false;

  function liberar() {
    segurando = false;
    if (faltaDesenhar) { faltaDesenhar = false; App.render(); }
  }

  // A mudança é salva na hora; só o desenho da tela espera a animação.
  App.comCheck = function (botao, acao, depois) {
    if (segurando) return;
    segurando = true;
    let deuCerto = false;
    try { deuCerto = acao(); } finally { if (!deuCerto) liberar(); }
    if (!deuCerto) return;
    botao.style.width = botao.getBoundingClientRect().width + 'px';
    botao.style.flex = 'none';
    U.limpar(botao);
    botao.appendChild(window.icone('check'));
    botao.appendChild(h('span', { class: 'leitor', role: 'status' }, 'Confirmado'));
    botao.setAttribute('aria-disabled', 'true');
    void botao.offsetWidth;
    botao.classList.add('virou-check');
    if (window.navigator.vibrate) window.navigator.vibrate(30);
    setTimeout(function () { liberar(); if (depois) depois(); }, 1000);
  };

  /* ---------- Desenhar a tela atual ---------- */

  const rolagens = {};

  function chaveDaRota(r) { return [r.nome, r.id || '', r.extra || ''].join('/'); }

  // Sem entrar, só existem as telas de acesso.
  function rotaPermitida() {
    const rota = lerRota();
    const dentro = !!App.conta;
    if (dentro !== (rota.nome === 'entrar')) return rota;
    const nova = { nome: dentro ? 'hoje' : 'entrar', id: null, extra: null };
    try { history.replaceState(history.state, '', '#/' + nova.nome); } catch (e) { /* sem problema */ }
    return nova;
  }

  App.render = function (opcoes) {
    const rota = rotaPermitida();
    const chave = chaveDaRota(rota);
    const chaveAnterior = App.rotaAtual ? chaveDaRota(App.rotaAtual) : null;
    const mudouDeTela = chave !== chaveAnterior;
    if (chaveAnterior && mudouDeTela) rolagens[chaveAnterior] = window.scrollY;
    const rolagemAntes = window.scrollY;
    const painelAntes = document.querySelector('.painel-lista');
    const rolagemPainel = painelAntes ? painelAntes.scrollTop : 0;

    // "Voltar" no detalhe usa o histórico só se a pessoa veio de uma lista.
    if (mudouDeTela) {
      const anterior = App.rotaAtual && App.rotaAtual.nome;
      App.veioDaLista = rota.nome === 'servico' && (anterior === 'hoje' || anterior === 'servicos');
    }
    App.rotaAtual = rota;
    if (rota.nome === 'hoje' || rota.nome === 'servicos') App.ultimaLista = rota.nome;

    aplicarTema();
    marcarMenu(rota.nome);
    document.body.setAttribute('data-tela', rota.nome);
    document.title = TITULOS[rota.nome] + ' · Revo';

    const main = document.getElementById('conteudo');
    U.limpar(main);
    main.appendChild(avisosGerais());
    main.appendChild(montarTela(rota));

    if (mudouDeTela) {
      const voltarPara = (rota.nome === 'hoje' || rota.nome === 'servicos') ? (rolagens[chave] || 0) : 0;
      window.scrollTo(0, voltarPara);
      if (!(opcoes && opcoes.inicio)) {
        const campo = main.querySelector('[data-foco]');
        const titulo = main.querySelector('h1');
        if (campo) campo.focus({ preventScroll: true });
        else if (titulo) { titulo.setAttribute('tabindex', '-1'); titulo.focus({ preventScroll: true }); }
      }
    } else {
      window.scrollTo(0, rolagemAntes);
      const painel = document.querySelector('.painel-lista');
      if (painel) painel.scrollTop = rolagemPainel;
    }
  };

  function montarTela(rota) {
    const T = App.telas;
    const ehLista = rota.nome === 'hoje' || rota.nome === 'servicos' || rota.nome === 'servico';
    if (!ehLista) return (T[rota.nome] || T.hoje)(rota);

    if (App.ehLarga()) {
      const lista = T[rota.nome === 'servico' ? App.ultimaLista : rota.nome]({ nome: rota.nome, id: rota.id });
      const detalhe = rota.nome === 'servico' ? T.servico(rota) : painelVazio();
      return h('div', { class: 'dividido' },
        h('div', { class: 'painel-lista' }, lista),
        h('div', { class: 'painel-detalhe' }, detalhe));
    }
    return T[rota.nome](rota);
  }

  function painelVazio() {
    const tem = D.estado.servicos.length > 0;
    return window.Comp.vazio({
      icone: 'servicos',
      titulo: tem ? 'Escolha um serviço' : 'Os detalhes aparecem aqui',
      texto: tem ? 'Toque em um cartão da lista para ver os detalhes aqui.'
        : 'Depois do primeiro orçamento, toque nele para abrir deste lado.'
    });
  }

  // Avisos que valem para todas as telas (problema ao salvar etc.)
  function avisosGerais() {
    const caixa = h('div', { class: 'avisos-gerais' });
    if (D.erroAoSalvar) {
      caixa.appendChild(h('div', { class: 'faixa faixa-erro', role: 'alert' },
        window.icone('alerta'),
        h('p', null, h('strong', null, 'Não estou conseguindo salvar neste navegador. '),
          'Suas mudanças podem se perder ao fechar. Abra o Perfil e baixe uma cópia, ou libere espaço no navegador.')));
    }
    if (D.avisoDadosQuebrados) {
      caixa.appendChild(h('div', { class: 'faixa faixa-erro', role: 'alert' },
        window.icone('alerta'),
        h('p', null, h('strong', null, 'Não consegui ler os dados salvos. '),
          'Comecei do zero, sem apagar nada. Se você tem uma cópia, restaure pelo Perfil.'),
        h('button', { class: 'botao botao-texto', type: 'button', onclick: function () {
          D.fecharAvisoDadosQuebrados(); App.render();
        } }, 'Entendi')));
    }
    return caixa;
  }

  /* ---------- Aviso rápido no rodapé (com Desfazer) ---------- */

  let timerAviso = null;
  let marcaDoAviso = null; // a qual mudança o "Desfazer" da tela se refere
  const caixaAviso = document.getElementById('aviso');

  // Com uma janela aberta, o resto da página fica "travado". Por isso o aviso
  // vai para dentro dela, para o botão Desfazer continuar funcionando.
  function posicionarAviso() {
    const dialog = document.getElementById('folha');
    const destino = dialog.open ? dialog : document.body;
    if (caixaAviso.parentNode !== destino) destino.appendChild(caixaAviso);
    if (caixaAviso.classList.contains('visivel')) mostrarPorCima(caixaAviso);
  }

  // App.avisar('Serviço excluído', { desfazer: true })
  App.avisar = function (texto, opcoes) {
    opcoes = opcoes || {};
    const el = caixaAviso;
    U.limpar(el);
    el.appendChild(h('p', { class: 'aviso-texto' }, texto));
    marcaDoAviso = opcoes.desfazer ? D.marcaDesfazer() : null;
    if (opcoes.desfazer && D.podeDesfazer()) {
      el.appendChild(h('button', { class: 'aviso-botao', type: 'button', onclick: function () {
        if (D.desfazer()) {
          if (opcoes.aoDesfazer) opcoes.aoDesfazer();
          App.avisar('Pronto, desfeito.');
        }
      } }, window.icone('desfazer'), opcoes.rotuloDesfazer || 'Desfazer'));
    } else if (opcoes.acao) {
      el.appendChild(h('button', { class: 'aviso-botao', type: 'button', onclick: function () {
        App.fecharAviso();
        opcoes.acao();
      } }, window.icone('desfazer'), opcoes.rotuloDesfazer || 'Desfazer'));
    }
    el.classList.add('visivel');
    posicionarAviso();
    clearTimeout(timerAviso);
    timerAviso = setTimeout(App.fecharAviso, opcoes.desfazer || opcoes.acao ? 9000 : 4500);
  };

  App.fecharAviso = function () {
    const el = caixaAviso;
    el.classList.remove('visivel');
    clearTimeout(timerAviso);
    setTimeout(function () {
      if (!el.classList.contains('visivel') && el.hidePopover && el.matches(':popover-open')) el.hidePopover();
    }, 250);
  };

  // O aviso precisa aparecer até por cima de uma janela aberta.
  function mostrarPorCima(el) {
    if (!el.showPopover) return;
    try {
      if (el.matches(':popover-open')) el.hidePopover();
      el.showPopover();
    } catch (e) { /* navegador antigo: fica por baixo, sem problema */ }
  }

  /* ---------- Janela (folha que sobe de baixo no celular) ---------- */

  App.abrirFolha = function (titulo, conteudo, opcoes) {
    opcoes = opcoes || {};
    const dialog = document.getElementById('folha');
    if (caixaAviso.parentNode === dialog) document.body.appendChild(caixaAviso);
    U.limpar(dialog);
    dialog.className = 'folha' + (opcoes.classe ? ' ' + opcoes.classe : '');
    const idTitulo = 'folha-titulo';
    dialog.setAttribute('aria-labelledby', idTitulo);
    dialog.appendChild(h('div', { class: 'folha-topo' },
      h('h2', { id: idTitulo, class: 'folha-titulo' }, titulo),
      h('button', { class: 'botao-icone', type: 'button', 'aria-label': 'Fechar', onclick: App.fecharFolha },
        window.icone('fechar'))));
    dialog.appendChild(h('div', { class: 'folha-corpo' }, conteudo));
    dialog._aoFechar = opcoes.aoFechar || null;
    if (!dialog.open) {
      if (dialog.showModal) dialog.showModal(); else dialog.setAttribute('open', '');
    }
    posicionarAviso();
    const foco = dialog.querySelector('[autofocus]');
    if (foco) foco.focus();
  };

  App.fecharFolha = function () {
    const dialog = document.getElementById('folha');
    if (dialog.open) { if (dialog.close) dialog.close(); else dialog.removeAttribute('open'); }
  };

  App.confirmar = function (opcoes) {
    return new Promise(function (resolver) {
      let respondeu = false;
      const responder = function (sim) { respondeu = true; App.fecharFolha(); resolver(sim); };
      App.abrirFolha(opcoes.titulo, h('div', null,
        h('p', { class: 'folha-texto' }, opcoes.texto),
        h('div', { class: 'acoes-coluna' },
          h('button', { class: 'botao botao-bloco ' + (opcoes.perigo ? 'botao-perigo-cheio' : 'botao-principal'), type: 'button',
            onclick: function () { responder(true); } }, opcoes.botao || 'Confirmar'),
          h('button', { class: 'botao botao-bloco botao-secundario', type: 'button', autofocus: true,
            onclick: function () { responder(false); } }, opcoes.cancelar || 'Cancelar'))
      ), { aoFechar: function () { if (!respondeu) resolver(false); } });
    });
  };

  function prepararFolha() {
    const dialog = document.getElementById('folha');
    dialog.addEventListener('close', function () {
      posicionarAviso();
      if (dialog.open) return; // outra janela já abriu no lugar
      const f = dialog._aoFechar; dialog._aoFechar = null;
      if (f) f();
    });
    // Tocar fora da janela fecha.
    dialog.addEventListener('click', function (ev) {
      if (ev.target === dialog) App.fecharFolha();
    });
  }

  /* ---------- Início ---------- */

  App.iniciar = function () {
    App.conta = window.Contas.atual();
    if (App.conta) D.carregar(App.conta.id); else D.semConta();
    montarMenu();
    prepararFolha();
    D.aoMudar(function () {
      if (marcaDoAviso && marcaDoAviso !== D.marcaDesfazer()) { marcaDoAviso = null; App.fecharAviso(); }
      if (segurando) faltaDesenhar = true;
      else App.render();
    });
    window.addEventListener('hashchange', function () { App.fecharFolha(); App.render(); });
    const aoMudarTamanho = function () { App.render(); };
    if (telaLarga.addEventListener) telaLarga.addEventListener('change', aoMudarTamanho);
    if (temaEscuroDoAparelho.addEventListener) temaEscuroDoAparelho.addEventListener('change', aplicarTema);
    // No iPhone, ao girar a tela a barra de baixo pode ficar fora do lugar até a página
    // ser mexida. Mexer a rolagem um pixel e voltar faz ela se acertar.
    const acertarBarra = function () {
      window.requestAnimationFrame(function () {
        const y = window.scrollY;
        window.scrollTo(window.scrollX, y + 1);
        window.scrollTo(window.scrollX, y);
      });
    };
    window.addEventListener('orientationchange', acertarBarra);
    window.addEventListener('pageshow', acertarBarra);
    window.addEventListener('resize', acertarBarra);
    App.render({ inicio: true });
  };

  window.App = App;
})();
