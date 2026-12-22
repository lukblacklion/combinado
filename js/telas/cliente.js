/* Tela do cliente: SIMULAÇÃO do que ele veria ao abrir um link.
   Nesta versão não existe link de verdade: tudo acontece neste aparelho. */
(function () {
  'use strict';
  const U = window.Util;
  const h = U.h;
  const D = window.Dados;
  const C = window.Comp;
  const ic = function (n) { return window.icone(n); };

  function voltarAoApp(s) {
    return function () { window.App.ir(s ? '#/servico/' + encodeURIComponent(s.id) : '#/hoje', { substituir: true }); };
  }

  function aprovar(s) {
    if (D.aprovar(s.id, true)) window.App.avisar('Simulação: o cliente aprovou.', { desfazer: true });
  }

  function pedirMudanca(s) {
    const campo = C.campo({ id: 'pedido-mudanca', rotulo: 'O que você quer mudar?', multilinha: true,
      atributos: { maxlength: D.LIMITE.texto, rows: '4', placeholder: 'Ex.: quero mais uma tomada na sala', autofocus: true } });
    const entrada = campo.querySelector('textarea');
    entrada.addEventListener('input', function () { C.mostrarErro(campo, ''); });
    window.App.abrirFolha('Pedir mudança', h('form', { novalidate: true, onsubmit: function (ev) {
      ev.preventDefault();
      if (!entrada.value.trim()) { C.mostrarErro(campo, 'Escreva o que precisa mudar.'); entrada.focus(); return; }
      const texto = entrada.value;
      window.App.fecharFolha();
      if (D.pedirMudanca(s.id, texto)) window.App.avisar('Simulação: pedido de mudança recebido.', { desfazer: true });
    } },
      campo,
      h('button', { class: 'botao botao-principal botao-bloco', type: 'submit' }, ic('enviar'), 'Enviar pedido')));
  }

  window.App.telas.cliente = function (rota) {
    const s = rota.id ? D.buscar(rota.id) : null;
    const perfil = D.estado.perfil;
    const eletricista = perfil.nome || 'Seu eletricista';

    const simulacao = h('div', { class: 'faixa faixa-simulacao' }, ic('olho'),
      h('p', null, h('strong', null, 'Isto é uma simulação. '),
        'O link ainda não existe na internet: o cliente não recebe esta página. Os botões abaixo só mudam o app neste aparelho.'),
      h('button', { class: 'botao botao-pequeno botao-secundario', type: 'button', onclick: voltarAoApp(s) }, 'Voltar ao app'));

    if (!s) {
      return h('section', { class: 'tela tela-cliente' }, simulacao,
        h('h1', { class: 'leitor' }, 'Orçamento não encontrado'),
        C.vazio({ icone: 'info', titulo: 'Orçamento não encontrado',
          texto: 'Ele pode ter sido excluído. Peça um novo ao seu eletricista.' }));
    }

    let rodape;
    if (s.etapa !== 'orcamento') {
      rodape = h('div', { class: 'cliente-estado cliente-estado-ok', role: 'status' },
        h('div', { class: 'vazio-icone' }, ic('check')),
        h('h2', { class: 'vazio-titulo' }, 'Orçamento aprovado'),
        h('p', { class: 'vazio-texto' }, s.dataMarcada
          ? 'Serviço marcado para ' + U.diaEHora(s.dataMarcada) + '.'
          : eletricista + ' vai combinar o dia com você.'));
    } else if (s.mudanca) {
      rodape = h('div', { class: 'cliente-estado', role: 'status' },
        h('div', { class: 'vazio-icone' }, ic('mudanca')),
        h('h2', { class: 'vazio-titulo' }, 'Pedido de mudança enviado'),
        h('p', { class: 'vazio-texto' }, '“' + s.mudanca.texto + '”'),
        h('p', { class: 'vazio-texto' }, eletricista + ' vai revisar e mandar de novo.'));
    } else {
      rodape = h('div', { class: 'acoes-coluna' },
        h('button', { class: 'botao botao-principal botao-bloco', type: 'button', onclick: function () { aprovar(s); } }, ic('check'), 'Aprovar'),
        h('button', { class: 'botao botao-secundario botao-bloco', type: 'button', onclick: function () { pedirMudanca(s); } }, ic('mudanca'), 'Pedir mudança'));
    }

    return h('section', { class: 'tela tela-cliente' },
      simulacao,
      h('div', { class: 'cliente-cartao' },
        h('div', { class: 'cliente-de' },
          h('span', { class: 'cliente-avatar', 'aria-hidden': 'true' }, ic('raio')),
          h('div', null,
            h('p', { class: 'cliente-de-nome' }, eletricista),
            h('p', { class: 'cliente-de-papel' },
              'Eletricista' + (perfil.telefone ? ' · ' + U.formatarTelefone(perfil.telefone) : '')))),
        h('h1', { class: 'cliente-titulo' }, s.titulo),
        h('p', { class: 'cliente-para' }, 'Orçamento para ' + s.cliente.nome + (s.versao > 1 ? ' · atualizado' : '')),
        h('ul', { class: 'itens-tabela' }, s.itens.map(function (i) {
          return h('li', { class: 'itens-linha' },
            h('span', { class: 'itens-desc' }, h('span', { class: 'itens-qtd' }, i.qtd + ' × '), i.descricao,
              i.qtd > 1 ? h('span', { class: 'itens-unit' }, U.dinheiro(i.preco) + ' cada') : null),
            h('span', { class: 'itens-valor' }, U.dinheiro(i.qtd * i.preco)));
        })),
        h('div', { class: 'itens-total' },
          h('span', { class: 'itens-total-rotulo' }, 'Total'),
          h('span', { class: 'itens-total-valor', 'data-teste': 'total' }, U.dinheiro(D.total(s)))),
        s.prazo ? h('p', { class: 'itens-prazo' }, 'Prazo para fazer: ' + s.prazo) : null,
        rodape));
  };
})();
