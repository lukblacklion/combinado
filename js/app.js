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
    editar: 'Editar orçamento', cliente: 'Visão do cliente', perfil: 'Perfil', entrar: 'Entrar'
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
    nav.appendChild(h('div', { class: 'marca', 'aria-hidden': 'true' },
      h('span', { class: 'marca-simbolo' }, window.icone('raio')),
      h('span', { class: 'marca-nome' }, 'Combinado')));
    const lista = h('ul', { class: 'menu-lista' });
    MENU.forEach(function (m) {
      lista.appendChild(h('li', null,
        h('a', { class: 'menu-item menu-' + m.rota, href: '#/' + m.rota, 'data-rota': m.rota },
          h('span', { class: 'menu-icone' }, window.icone(m.icone)),
          h('span', { class: 'menu-rotulo' }, m.rotulo))));
    });
    nav.appendChild(lista);
  }

  function marcarMenu(nomeRota) {
    let ativo = nomeRota;
    if (nomeRota === 'servico') ativo = App.ultimaLista;
    if (nomeRota === 'editar') ativo = 'servicos';
    document.querySelectorAll('.menu-item').forEach(function (a) {
      if (a.getAttribute('data-rota') === ativo) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }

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
    // A tela do cliente não deve mostrar avisos antigos do eletricista.
    if (mudouDeTela && rota.nome === 'cliente') App.fecharAviso();
    App.rotaAtual = rota;
    if (rota.nome === 'hoje' || rota.nome === 'servicos') App.ultimaLista = rota.nome;

    aplicarTema();
    marcarMenu(rota.nome);
    document.body.setAttribute('data-tela', rota.nome);
    document.title = TITULOS[rota.nome] + ' · Combinado';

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
      App.render();
    });
    window.addEventListener('hashchange', function () { App.fecharFolha(); App.render(); });
    const aoMudarTamanho = function () { App.render(); };
    if (telaLarga.addEventListener) telaLarga.addEventListener('change', aoMudarTamanho);
    if (temaEscuroDoAparelho.addEventListener) temaEscuroDoAparelho.addEventListener('change', aplicarTema);
    App.render({ inicio: true });
  };

  window.App = App;
})();
