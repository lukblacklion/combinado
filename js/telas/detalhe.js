/* Detalhe de um serviço: etapas, itens, dia marcado e um botão principal
   que muda conforme a situação. */
(function () {
  'use strict';
  const U = window.Util;
  const h = U.h;
  const D = window.Dados;
  const C = window.Comp;
  const M = window.Mensagens;
  const ic = function (n) { return window.icone(n); };

  function caminho(rota, s) { return '#/' + rota + '/' + encodeURIComponent(s.id); }

  /* ---------- Mudanças de etapa (todas com Desfazer) ---------- */

  // Um toque duplo sem querer não pode pular duas etapas.
  let trava = null;
  function travar(id) { trava = { id: id, etapa: D.buscar(id).etapa, ate: Date.now() + 700 }; }
  function travado(id) {
    const s = D.buscar(id);
    return !!(trava && s && trava.id === id && trava.etapa === s.etapa && Date.now() < trava.ate);
  }

  function aprovar(s) {
    if (D.aprovar(s.id)) { travar(s.id); window.App.avisar('Aprovado! Agora é marcar o dia.', { desfazer: true }); }
  }

  function marcarFeito(s) {
    if (D.marcarFeito(s.id)) {
      travar(s.id);
      window.App.avisar('Marcado como feito. Falta receber ' + U.dinheiro(D.total(s)) + '.', { desfazer: true });
    }
  }

  function marcarPago(s, botaoTocado) {
    const valor = D.total(s);
    window.App.comCheck(botaoTocado, function () { return D.marcarPago(s.id); }, function () {
      travar(s.id);
      window.App.avisar('Pagamento de ' + U.dinheiro(valor) + ' recebido.', { desfazer: true });
    });
  }

  // O cliente respondeu pedindo outra coisa: anota para revisar o orçamento.
  function anotarMudanca(s) {
    const campo = C.campo({ id: 'pedido-mudanca', rotulo: 'O que o cliente pediu?', multilinha: true,
      atributos: { maxlength: D.LIMITE.texto, rows: '4', placeholder: 'Ex.: quer mais uma tomada na sala', autofocus: true } });
    const entrada = campo.querySelector('textarea');
    entrada.addEventListener('input', function () { C.mostrarErro(campo, ''); });
    window.App.abrirFolha('Cliente pediu mudança', h('form', { novalidate: true, onsubmit: function (ev) {
      ev.preventDefault();
      if (!entrada.value.trim()) { C.mostrarErro(campo, 'Escreva o que precisa mudar.'); entrada.focus(); return; }
      const texto = entrada.value;
      window.App.fecharFolha();
      if (D.pedirMudanca(s.id, texto)) window.App.avisar('Anotado. Agora é revisar o orçamento.', { desfazer: true });
    } },
      campo,
      h('button', { class: 'botao botao-principal botao-bloco', type: 'submit' }, ic('check'), 'Anotar pedido')));
  }

  function voltarEtapa(s) {
    if (D.voltarEtapa(s.id)) {
      window.App.avisar('Voltou para “' + D.NOME_ETAPA[D.buscar(s.id).etapa] + '”.', { desfazer: true });
    }
  }

  function excluir(s) {
    const id = s.id;
    const nome = s.cliente.nome;
    window.App.confirmar({
      titulo: 'Excluir este serviço?',
      texto: '“' + s.titulo + '” de ' + nome + ' (' + U.dinheiro(D.total(s)) + ') sai da sua lista.',
      botao: 'Excluir', perigo: true
    }).then(function (sim) {
      if (!sim) return;
      const lista = window.App.ultimaLista;
      window.App.ir('#/' + lista, { substituir: true });
      if (D.excluir(id)) {
        window.App.avisar('Serviço de ' + U.primeiroNome(nome) + ' excluído.', { desfazer: true,
          aoDesfazer: function () { window.App.ir('#/servico/' + encodeURIComponent(id)); } });
      }
    });
  }

  function mensagem(s, tipo) {
    return function () { C.folhaMensagem(D.buscar(s.id), tipo); };
  }

  /* ---------- Qual é o botão principal agora? ---------- */

  function acoes(s) {
    const botao = function (rotulo, icone, onclick) { return { rotulo: rotulo, icone: icone, onclick: onclick }; };

    if (s.etapa === 'orcamento') {
      const aprovou = botao('Cliente aprovou', 'check', function () { aprovar(s); });
      const pediu = botao('Cliente pediu mudança', 'mudanca', function () { anotarMudanca(s); });
      if (s.mudanca) {
        return { principal: botao('Revisar orçamento', 'editar', function () { window.App.ir(caminho('editar', s)); }),
          outras: [aprovou] };
      }
      if (!s.enviadoEm) {
        return { principal: botao('Enviar orçamento', 'whats', mensagem(s, 'orcamento')), outras: [aprovou, pediu] };
      }
      return { principal: aprovou, outras: [botao('Chamar de novo', 'whats', mensagem(s, 'chamar')), pediu] };
    }

    if (s.etapa === 'aprovado') {
      const feito = botao('Marcar como feito', 'check', function () { marcarFeito(s); });
      const marcar = botao('Marcar o dia', 'calendario', function () { C.folhaMarcarDia(D.buscar(s.id)); });
      if (!s.dataMarcada) return { principal: marcar, outras: [feito, botao('Perguntar o melhor dia', 'whats', mensagem(s, 'dia'))] };
      return { principal: feito, outras: [botao('Avisar o dia no WhatsApp', 'whats', mensagem(s, 'dia'))] };
    }

    if (s.etapa === 'feito') {
      return { principal: botao('Recebi o pagamento', 'dinheiro', function (el) { marcarPago(s, el); }),
        outras: [botao('Cobrar no WhatsApp', 'whats', mensagem(s, 'cobrar'))] };
    }

    return {
      principal: botao('Oferecer revisão', 'whats', mensagem(s, 'revisao')),
      outras: [botao('Novo orçamento para este cliente', 'novo', function () { novoPara(s); })]
    };
  }

  function novoPara(s) {
    const comecar = function () {
      const r = D.rascunhoVazio();
      r.cliente = { nome: s.cliente.nome, telefone: s.cliente.telefone };
      r.passo = 2;
      D.estado.rascunho = r;
      D.guardarRascunho();
      window.App.ir('#/novo/2');
    };
    if (!D.rascunhoTemConteudo(D.estado.rascunho)) { comecar(); return; }
    window.App.confirmar({
      titulo: 'Trocar o rascunho?',
      texto: 'Você já tem um orçamento pela metade. Começar outro apaga esse rascunho.',
      botao: 'Começar outro', cancelar: 'Manter o rascunho'
    }).then(function (sim) { if (sim) comecar(); else window.App.ir('#/novo'); });
  }

  /* ---------- Tela ---------- */

  window.App.telas.servico = function (rota) {
    const s = rota.id ? D.buscar(rota.id) : null;
    const voltar = h('button', { class: 'botao botao-texto botao-voltar', type: 'button', onclick: function () { window.App.voltar(); } },
      ic('voltar'), 'Voltar');

    if (!s) {
      return h('section', { class: 'tela' },
        h('div', { class: 'detalhe-topo' }, voltar),
        h('h1', { class: 'leitor' }, 'Serviço não encontrado'),
        C.vazio({ icone: 'servicos', titulo: 'Este serviço não existe mais',
          texto: 'Ele pode ter sido excluído. Veja os outros na lista de serviços.',
          acao: { href: '#/servicos', rotulo: 'Ver serviços' } }));
    }

    const a = acoes(s);
    const telefoneOk = U.telefoneValido(s.cliente.telefone);

    let alerta = null;
    if (s.etapa === 'orcamento' && s.mudanca) {
      alerta = h('div', { class: 'faixa faixa-info' }, ic('mudanca'),
        h('p', null, h('strong', null, U.primeiroNome(s.cliente.nome) + ' pediu mudança: '), '“' + s.mudanca.texto + '”'));
    } else if (s.etapa === 'orcamento' && s.novaAprovacao) {
      alerta = h('div', { class: 'faixa faixa-alerta' }, ic('alerta'),
        h('p', null, h('strong', null, 'Precisa de nova aprovação. '), 'O orçamento mudou depois de aprovado.'));
    }

    const blocoDia = s.etapa === 'aprovado' ? h('section', { class: 'bloco', 'aria-label': 'Data marcada' },
      h('div', { class: 'bloco-linha' }, ic('calendario'),
        h('div', { class: 'bloco-linha-texto' },
          h('p', { class: 'bloco-destaque', 'data-teste': 'dia-marcado' },
            s.dataMarcada ? maiuscula(U.diaEHora(s.dataMarcada)) : 'Dia ainda não marcado'),
          h('p', { class: 'detalhe-titulo' }, s.dataMarcada ? U.dataLonga(s.dataMarcada, false) : 'Combine com o cliente')),
        s.dataMarcada ? h('button', { class: 'botao botao-texto', type: 'button', onclick: function () { C.folhaMarcarDia(D.buscar(s.id)); } }, 'Mudar dia') : null))
      : null;

    const blocoItens = h('section', { class: 'bloco', 'aria-labelledby': 'titulo-itens' },
      h('h2', { class: 'bloco-titulo', id: 'titulo-itens' }, 'Itens'),
      h('ul', { class: 'itens-tabela' }, s.itens.map(function (i) {
        return h('li', { class: 'itens-linha' },
          h('span', { class: 'itens-desc' },
            h('span', { class: 'itens-qtd' }, i.qtd + ' × '), i.descricao,
            i.qtd > 1 ? h('span', { class: 'itens-unit' }, U.dinheiro(i.preco) + ' cada') : null),
          h('span', { class: 'itens-valor' }, U.dinheiro(i.qtd * i.preco)));
      })),
      h('div', { class: 'itens-total' },
        h('span', { class: 'itens-total-rotulo' }, 'Total'),
        h('span', { class: 'itens-total-valor', 'data-teste': 'total' }, U.dinheiro(D.total(s)))),
      s.prazo ? h('p', { class: 'itens-prazo' }, 'Prazo para fazer: ' + s.prazo) : null);

    const indice = D.ETAPAS.indexOf(s.etapa);
    const historico = s.historico.length ? h('details', { class: 'bloco historico-bloco' },
      h('summary', { class: 'bloco-resumo' }, 'O que já aconteceu'),
      h('ul', { class: 'historico' }, s.historico.slice().reverse().map(function (e) {
        return h('li', null,
          h('span', { class: 'historico-quando' }, U.dataCurta(e.em) + ' ' + U.hora(e.em)),
          h('span', null, e.texto));
      }))) : null;

    return h('article', { class: 'tela tela-com-barra' },
      h('div', { class: 'detalhe-topo' },
        voltar,
        h('div', { class: 'detalhe-topo-acoes' },
          h('a', { class: 'botao botao-texto', href: caminho('editar', s) }, ic('editar'), 'Editar'))),
      h('header', { class: 'detalhe-cliente' },
        h('h1', { class: 'titulo-tela' }, s.cliente.nome),
        h('p', { class: 'detalhe-titulo' }, s.titulo),
        h('div', { class: 'detalhe-contato' },
          C.seloEtapa(s.etapa),
          telefoneOk
            ? h('a', { class: 'link-telefone', href: 'tel:+' + U.telefoneWhats(s.cliente.telefone), 'aria-label': 'Ligar para ' + s.cliente.nome },
              ic('telefone'), U.formatarTelefone(s.cliente.telefone))
            : h('a', { class: 'link-telefone', href: caminho('editar', s) }, ic('telefone'), 'Adicionar telefone'),
          s.exemplo ? h('span', { class: 'etiqueta-exemplo' }, 'Exemplo') : null)),
      C.fioEtapas(s),
      // Só mostra a frase quando ela não repete o que já está logo abaixo.
      alerta || s.etapa === 'aprovado' ? null : h('p', { class: 'situacao', 'data-teste': 'situacao' }, D.situacao(s)),
      alerta,
      blocoDia,
      blocoItens,
      h('div', { class: 'mais-acoes' }, a.outras.map(function (o) {
        return h('button', { class: 'botao botao-secundario botao-bloco', type: 'button', onclick: o.onclick }, ic(o.icone), o.rotulo);
      })),
      historico,
      h('div', { class: 'zona-perigo' },
        indice > 0 ? h('button', { class: 'botao botao-texto', type: 'button', onclick: function () { voltarEtapa(s); } },
          ic('desfazer'), 'Voltar para “' + D.NOME_ETAPA[D.ETAPAS[indice - 1]] + '”') : null,
        h('button', { class: 'botao botao-texto botao-excluir', type: 'button', onclick: function () { excluir(s); } }, ic('lixo'), 'Excluir serviço')),
      h('div', { class: 'empurra' }),
      h('div', { class: 'barra-acao' },
        h('button', { class: 'botao botao-principal', type: 'button', 'data-teste': 'acao-principal',
          onclick: function (ev) { if (!travado(s.id)) a.principal.onclick(ev.currentTarget); } },
          ic(a.principal.icone), a.principal.rotulo)));
  };

  function maiuscula(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
})();
