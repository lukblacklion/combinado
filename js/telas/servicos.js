/* Tela Serviços: todos os cartões, com busca e filtros. */
(function () {
  'use strict';
  const U = window.Util;
  const h = U.h;
  const D = window.Dados;
  const C = window.Comp;
  const ic = function (n) { return window.icone(n); };

  const FILTROS = [
    { id: 'todos', rotulo: 'Todos', etapa: null },
    { id: 'aguardando', rotulo: 'Aguardando', etapa: 'orcamento',
      vazio: 'Nenhum orçamento esperando resposta. Faça um novo e envie pelo WhatsApp.' },
    { id: 'afazer', rotulo: 'A fazer', etapa: 'aprovado',
      vazio: 'Nada para fazer agora. Quando um cliente aprovar um orçamento, ele aparece aqui.' },
    { id: 'areceber', rotulo: 'A receber', etapa: 'feito',
      vazio: 'Ninguém está devendo. Quando marcar um serviço como feito, ele aparece aqui.' },
    { id: 'pagos', rotulo: 'Pagos', etapa: 'pago',
      vazio: 'Nenhum pagamento ainda. Quando receber, marque no serviço e ele vem para cá.' }
  ];

  let busca = '';

  function combina(s, termo) {
    if (!termo) return true;
    const t = U.normalizar(termo);
    const digitos = U.soDigitos(termo);
    const campos = [s.cliente.nome, s.titulo].concat(s.itens.map(function (i) { return i.descricao; }));
    if (campos.some(function (c) { return U.normalizar(c).indexOf(t) >= 0; })) return true;
    return digitos.length >= 3 && U.soDigitos(s.cliente.telefone).indexOf(digitos) >= 0;
  }

  // Mais urgente ou mais recente primeiro, conforme o filtro.
  function ordenar(lista, filtro) {
    const por = function (campo, crescente) {
      return function (a, b) {
        const x = new Date(a[campo] || a.criadoEm), y = new Date(b[campo] || b.criadoEm);
        return crescente ? x - y : y - x;
      };
    };
    if (filtro === 'afazer') {
      const ordem = D.aFazer().map(function (s) { return s.id; });
      return lista.sort(function (a, b) { return ordem.indexOf(a.id) - ordem.indexOf(b.id); });
    }
    if (filtro === 'areceber') return lista.sort(por('feitoEm', true));
    if (filtro === 'pagos') return lista.sort(por('pagoEm', false));
    if (filtro === 'aguardando') return lista.sort(por('criadoEm', false));
    const peso = { orcamento: 0, aprovado: 1, feito: 2, pago: 3 };
    return lista.sort(function (a, b) {
      return peso[a.etapa] - peso[b.etapa] || new Date(b.criadoEm) - new Date(a.criadoEm);
    });
  }

  window.App.telas.servicos = function (rota) {
    const selecionadoId = rota && rota.nome === 'servico' ? rota.id : null;
    let filtro = window.App.filtroServicos || 'todos';
    if (!FILTROS.some(function (f) { return f.id === filtro; })) filtro = 'todos';

    const resultado = h('div', { 'data-teste': 'lista-servicos' });
    const resumoLista = h('p', { class: 'lista-resumo', 'aria-live': 'polite' });

    const botoesFiltro = FILTROS.map(function (f) {
      const quantos = f.etapa ? D.estado.servicos.filter(function (s) { return s.etapa === f.etapa; }).length : D.estado.servicos.length;
      return h('button', { class: 'chip', type: 'button', 'data-filtro': f.id, 'aria-pressed': String(f.id === filtro),
        onclick: function () {
          filtro = f.id;
          window.App.filtroServicos = f.id;
          botoesFiltro.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-filtro') === filtro)); });
          desenhar();
        } }, f.rotulo, h('span', { class: 'chip-contagem' }, String(quantos)));
    });

    const campoBusca = h('input', { class: 'entrada', type: 'search', id: 'busca', value: busca, autocomplete: 'off',
      placeholder: 'Buscar cliente ou serviço', enterkeyhint: 'search' });
    const limpar = h('button', { class: 'botao-icone busca-limpar', type: 'button', 'aria-label': 'Limpar busca', hidden: !busca,
      onclick: function () { busca = ''; campoBusca.value = ''; desenhar(); campoBusca.focus(); } }, ic('fechar'));
    campoBusca.addEventListener('input', function () { busca = campoBusca.value; desenhar(); });

    function desenhar() {
      U.limpar(resultado);
      limpar.hidden = !busca;
      const info = FILTROS.find(function (f) { return f.id === filtro; });
      const daEtapa = D.estado.servicos.filter(function (s) { return !info.etapa || s.etapa === info.etapa; });
      const lista = ordenar(daEtapa.filter(function (s) { return combina(s, busca.trim()); }), filtro);

      const soma = lista.reduce(function (t, s) { return t + D.total(s); }, 0);
      resumoLista.textContent = lista.length
        ? U.plural(lista.length, 'serviço', 'serviços') + (filtro === 'todos' ? '' : ' · ' + U.dinheiro(soma))
        : '';

      if (lista.length) {
        resultado.appendChild(h('ul', { class: 'lista-cartoes' }, lista.map(function (s) {
          return h('li', null, C.cartaoServico(s, s.id === selecionadoId));
        })));
        return;
      }
      if (!D.estado.servicos.length) {
        resultado.appendChild(C.vazio({ classe: 'vazio-pequeno', icone: 'servicos', titulo: 'Nenhum serviço ainda',
          texto: 'Crie o primeiro orçamento. Leva menos de 1 minuto.',
          acao: { href: '#/novo', rotulo: 'Novo orçamento', icone: 'novo', classe: 'botao-principal' } }));
      } else if (busca.trim()) {
        const emOutros = filtro !== 'todos' && D.estado.servicos.some(function (s) { return combina(s, busca.trim()); });
        resultado.appendChild(C.vazio({ classe: 'vazio-pequeno', icone: 'busca', titulo: 'Nada encontrado',
          texto: emOutros ? 'Não há nada com esse texto neste filtro, mas há em outros.'
            : 'Confira se o nome está certo ou busque por outra palavra.',
          acao: emOutros
            ? { rotulo: 'Buscar em todos', onclick: function () { botoesFiltro[0].click(); } }
            : { rotulo: 'Limpar busca', onclick: function () { limpar.click(); } } }));
      } else {
        resultado.appendChild(C.vazio({ classe: 'vazio-pequeno', icone: 'servicos', titulo: 'Nada em “' + info.rotulo + '”',
          texto: info.vazio,
          acao: filtro === 'aguardando' ? { href: '#/novo', rotulo: 'Novo orçamento', icone: 'novo' }
            : { rotulo: 'Ver todos', onclick: function () { botoesFiltro[0].click(); } } }));
      }
    }

    desenhar();

    return h('section', { class: 'tela tela-servicos' },
      C.cabecalho('Serviços'),
      C.avisoExemplos(),
      h('div', { class: 'busca', role: 'search' },
        h('label', { class: 'leitor', for: 'busca' }, 'Buscar serviço'),
        ic('busca'), campoBusca, limpar),
      h('div', { class: 'filtros', role: 'group', 'aria-label': 'Filtrar por situação' }, botoesFiltro),
      resumoLista,
      resultado);
  };
})();
