/* Tela Hoje: quanto falta receber e quem precisa de atenção agora. */
(function () {
  'use strict';
  const U = window.Util;
  const h = U.h;
  const D = window.Dados;
  const C = window.Comp;
  const ic = function (n) { return window.icone(n); };

  function saudacao() {
    const hora = U.agora().getHours();
    const nome = U.primeiroNome(D.estado.perfil.nome);
    const s = hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';
    return s + (nome ? ', ' + nome : '');
  }

  function irParaFiltro(filtro) {
    return function () { window.App.filtroServicos = filtro; };
  }

  function resumo() {
    const servicos = D.estado.servicos;
    const feitos = servicos.filter(function (s) { return s.etapa === 'feito'; });
    const aFazer = servicos.filter(function (s) { return s.etapa === 'aprovado'; });
    const aguardando = servicos.filter(function (s) { return s.etapa === 'orcamento'; });
    const falta = D.faltaReceber();

    return h('section', { class: 'resumo', 'aria-labelledby': 'resumo-rotulo' },
      h('p', { class: 'resumo-rotulo', id: 'resumo-rotulo' }, 'Falta receber'),
      h('p', { class: 'resumo-valor', 'data-teste': 'falta-receber' }, U.dinheiro(falta)),
      h('p', { class: 'resumo-detalhe' }, feitos.length
        ? (feitos.length === 1 ? 'De 1 serviço já feito' : 'De ' + feitos.length + ' serviços já feitos')
        : 'Ninguém está devendo. Quando terminar um serviço, ele aparece aqui.'),
      h('div', { class: 'resumo-numeros' },
        h('a', { class: 'numero-link', href: '#/servicos', onclick: irParaFiltro('afazer') },
          h('strong', null, String(aFazer.length)), h('span', null, 'a fazer')),
        h('a', { class: 'numero-link', href: '#/servicos', onclick: irParaFiltro('aguardando') },
          h('strong', null, String(aguardando.length)), h('span', null, 'aguardando'))),
      h('p', { class: 'resumo-mes' }, 'Recebido em ' + U.mesEAno(U.agoraISO()).split(' de ')[0] + ': ',
        h('strong', null, U.dinheiro(recebidoNoMes()))));
  }

  function recebidoNoMes() {
    const a = U.agora();
    return D.estado.servicos.filter(function (s) {
      if (s.etapa !== 'pago' || !s.pagoEm) return false;
      const d = new Date(s.pagoEm);
      return d.getMonth() === a.getMonth() && d.getFullYear() === a.getFullYear();
    }).reduce(function (soma, s) { return soma + D.total(s); }, 0);
  }

  function itemAtencao(a, selecionadoId, maisUrgente) {
    const s = a.servico;
    const acao = function () {
      if (a.tipo === 'revisar') { window.App.ir('#/editar/' + encodeURIComponent(s.id)); return; }
      C.folhaMensagem(s, a.mensagem);
    };
    return h('li', { class: 'atencao-item atencao-' + a.tipo + (selecionadoId === s.id ? ' cartao-selecionado' : ''), 'data-tipo': a.tipo },
      h('span', { class: 'atencao-icone', 'aria-hidden': 'true' }, ic(a.icone)),
      h('a', { class: 'atencao-link', href: '#/servico/' + encodeURIComponent(s.id) },
        h('span', { class: 'atencao-topo' },
          h('span', { class: 'atencao-cliente' }, s.cliente.nome),
          h('span', { class: 'atencao-valor' }, U.dinheiro(D.total(s)))),
        h('span', { class: 'atencao-texto' }, a.texto)),
      h('button', { class: 'botao botao-pequeno atencao-acao ' + (maisUrgente ? 'botao-principal' : 'botao-apoio'), type: 'button', onclick: acao,
        'aria-label': a.botao + ': ' + s.cliente.nome }, a.botao));
  }

  function itemAgenda(s, selecionadoId) {
    const quando = s.dataMarcada
      ? h('span', { class: 'agenda-quando' }, h('strong', null, U.diaRelativo(s.dataMarcada)), h('span', null, U.hora(s.dataMarcada)))
      : h('span', { class: 'agenda-quando agenda-sem-dia' }, h('strong', null, 'Sem dia'), h('span', null, '—'));
    return h('li', null,
      h('a', { class: 'agenda-item' + (selecionadoId === s.id ? ' cartao-selecionado' : ''), href: '#/servico/' + encodeURIComponent(s.id) },
        quando,
        h('span', null,
          h('span', { class: 'agenda-cliente' }, s.cliente.nome),
          h('span', { class: 'agenda-titulo' }, s.titulo + (s.dataMarcada ? '' : ' · falta marcar o dia')))));
  }

  window.App.telas.hoje = function (rota) {
    const selecionadoId = rota && rota.nome === 'servico' ? rota.id : null;
    const lista = D.listaAtencao();
    const agenda = D.aFazer();
    const perfil = D.estado.perfil;

    // Conta nova: nada cadastrado ainda.
    if (!D.estado.servicos.length && !D.rascunhoTemConteudo(D.estado.rascunho)) {
      return h('section', { class: 'tela tela-hoje' },
        C.cabecalho('Hoje', { antes: saudacao() + ' · ' + U.dataLonga(U.agoraISO(), false) }),
        C.vazio({ classe: 'vazio-pequeno', icone: 'novo', titulo: 'Nada cadastrado ainda',
          texto: 'Faça seu primeiro orçamento. Depois, aqui aparece quem chamar, o que fazer e quem está devendo.',
          acao: { href: '#/novo', rotulo: 'Novo orçamento', icone: 'novo', classe: 'botao-principal' } }),
        h('div', { class: 'acoes-coluna' },
          h('a', { class: 'botao botao-secundario botao-bloco', href: '#/perfil' }, ic('perfil'), 'Colocar meus preços e Pix'),
          h('button', { class: 'botao botao-texto botao-bloco', type: 'button', onclick: function () {
            if (D.carregarExemplos()) window.App.avisar('Exemplos colocados para você conhecer o app.', { desfazer: true });
          } }, ic('olho'), 'Ver com clientes de exemplo')));
    }

    const secaoAtencao = h('section', { 'aria-labelledby': 'titulo-atencao' },
      h('h2', { class: 'secao-titulo', id: 'titulo-atencao' }, 'Precisa de você',
        lista.length ? h('span', { class: 'contagem' }, String(lista.length)) : null),
      lista.length
        ? h('ul', { class: 'atencao-lista' }, lista.map(function (a, i) {
          // Com um serviço aberto ao lado, o botão principal é o dele.
          return itemAtencao(a, selecionadoId, i === 0 && !selecionadoId);
        }))
        : C.vazio({ classe: 'vazio-pequeno', icone: 'check', titulo: 'Tudo em dia',
          texto: 'Ninguém para chamar ou cobrar agora. Que tal mandar um orçamento novo?',
          acao: { href: '#/novo', rotulo: 'Novo orçamento', icone: 'novo', classe: 'botao-principal' } }));

    const secaoAgenda = h('section', { 'aria-labelledby': 'titulo-agenda' },
      h('h2', { class: 'secao-titulo', id: 'titulo-agenda' }, 'Próximos serviços',
        agenda.length ? h('span', { class: 'contagem' }, String(agenda.length)) : null),
      agenda.length
        ? h('ul', { class: 'agenda-lista' }, agenda.map(function (s) { return itemAgenda(s, selecionadoId); }))
        : h('p', { class: 'texto-explica' }, 'Nenhum serviço aprovado esperando. Quando um cliente aprovar, ele aparece aqui para você marcar o dia.'));

    const faltaPerfil = !perfil.nome || !perfil.pix;

    return h('section', { class: 'tela tela-hoje' },
      C.cabecalho('Hoje', { antes: saudacao() + ' · ' + U.dataLonga(U.agoraISO(), false) }),
      C.avisoExemplos(),
      D.rascunhoTemConteudo(D.estado.rascunho) ? h('div', { class: 'faixa faixa-alerta' }, ic('editar'),
        h('p', null, h('strong', null, 'Orçamento pela metade'),
          D.estado.rascunho.cliente.nome ? ' para ' + D.estado.rascunho.cliente.nome : ''),
        h('a', { class: 'botao botao-pequeno botao-secundario', href: '#/novo' }, 'Continuar')) : null,
      resumo(),
      secaoAtencao,
      secaoAgenda,
      faltaPerfil ? h('div', { class: 'faixa faixa-info dica-perfil' }, ic('perfil'),
        h('p', null, h('strong', null, 'Complete seu perfil. '),
          'Com seu nome e sua chave Pix, as mensagens do WhatsApp saem completas.'),
        h('a', { class: 'botao botao-pequeno botao-secundario', href: '#/perfil' }, 'Ir para o Perfil')) : null);
  };
})();
