/* Mensagens prontas do WhatsApp.
   O app só MONTA o texto e o link. Quem envia é a pessoa, dentro do WhatsApp. */
(function () {
  'use strict';
  const U = window.Util;

  const TITULOS = {
    orcamento: 'Enviar orçamento',
    chamar: 'Chamar de novo',
    dia: 'Avisar o dia marcado',
    cobrar: 'Cobrar',
    revisao: 'Oferecer revisão'
  };

  function saudacao(s, perfil) {
    const cliente = U.primeiroNome(s.cliente.nome);
    const eu = perfil.nome ? 'Aqui é ' + U.primeiroNome(perfil.nome) + ', o eletricista.' : 'Aqui é o eletricista.';
    return 'Olá' + (cliente ? ', ' + cliente : '') + '! ' + eu;
  }

  function listaItens(s) {
    return s.itens.map(function (i) {
      return '• ' + i.qtd + ' × ' + i.descricao + ': ' + U.dinheiro(i.qtd * i.preco);
    }).join('\n');
  }

  const MONTAR = {
    orcamento: function (s, perfil) {
      const linhas = [saudacao(s, perfil), ''];
      linhas.push(s.versao > 1 ? 'Segue o orçamento atualizado de *' + s.titulo + '*:' : 'Segue o orçamento de *' + s.titulo + '*:');
      linhas.push('', listaItens(s), '', '*Total: ' + U.dinheiro(window.Dados.total(s)) + '*');
      if (s.prazo) linhas.push('Prazo para fazer: ' + s.prazo);
      linhas.push('', 'Se estiver tudo certo, é só responder *aprovado*. Se quiser mudar alguma coisa, me fala.');
      return linhas.join('\n');
    },
    chamar: function (s, perfil) {
      return [saudacao(s, perfil), '',
        'Passando para saber se você viu o orçamento de *' + s.titulo + '* (' + U.dinheiro(window.Dados.total(s)) + ').',
        'Ficou alguma dúvida? Posso ajustar se precisar.'].join('\n');
    },
    dia: function (s, perfil) {
      if (!s.dataMarcada) {
        return [saudacao(s, perfil), '', 'Sobre o serviço de *' + s.titulo + '*: qual dia e horário ficam melhores para você?'].join('\n');
      }
      return [saudacao(s, perfil), '',
        'Combinado: vou fazer o serviço de *' + s.titulo + '* na ' + U.dataLonga(s.dataMarcada) + '.',
        'Se precisar mudar, me avise por aqui.'].join('\n')
        .replace('na domingo', 'no domingo').replace('na sábado', 'no sábado');
    },
    cobrar: function (s, perfil) {
      const linhas = [saudacao(s, perfil), '',
        'O serviço de *' + s.titulo + '* ficou pronto' + (s.feitoEm ? ' em ' + U.dataCurta(s.feitoEm) : '') + '.',
        'O valor combinado é *' + U.dinheiro(window.Dados.total(s)) + '*.'];
      if (perfil.pix) linhas.push('', 'Chave Pix: ' + perfil.pix);
      linhas.push('', 'Obrigado pela confiança!');
      return linhas.join('\n');
    },
    revisao: function (s, perfil) {
      const quando = s.pagoEm ? ' em ' + U.mesEAno(s.pagoEm) : '';
      return [saudacao(s, perfil), '',
        'Fiz o serviço de *' + s.titulo + '* para você' + quando + '.',
        'Já faz um tempo: que tal uma revisão rápida na parte elétrica, para garantir que está tudo seguro?',
        'Se quiser, combinamos um dia.'].join('\n');
    }
  };

  function texto(tipo, servico) {
    const perfil = window.Dados.estado.perfil;
    return MONTAR[tipo] ? MONTAR[tipo](servico, perfil) : '';
  }

  // Link que abre o WhatsApp com o texto pronto. Sem telefone válido,
  // o WhatsApp abre e a pessoa escolhe o contato.
  function link(telefone, mensagem) {
    const numero = U.telefoneWhats(telefone);
    return 'https://wa.me/' + numero + '?text=' + encodeURIComponent(mensagem);
  }

  window.Mensagens = { TITULOS: TITULOS, texto: texto, link: link };
})();
