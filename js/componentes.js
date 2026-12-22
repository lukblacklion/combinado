/* Peças de tela usadas em vários lugares. */
(function () {
  'use strict';
  const U = window.Util;
  const h = U.h;
  const D = window.Dados;
  const ic = function (n, c) { return window.icone(n, c); };

  const Comp = {};

  // Tela vazia ou de erro: sempre diz o que fazer em seguida.
  Comp.vazio = function (o) {
    return h('div', { class: 'vazio' + (o.classe ? ' ' + o.classe : '') },
      h('div', { class: 'vazio-icone' }, ic(o.icone || 'info')),
      h('h2', { class: 'vazio-titulo' }, o.titulo),
      o.texto ? h('p', { class: 'vazio-texto' }, o.texto) : null,
      o.acao ? (o.acao.href
        ? h('a', { class: 'botao ' + (o.acao.classe || 'botao-secundario'), href: o.acao.href }, o.acao.icone ? ic(o.acao.icone) : null, o.acao.rotulo)
        : h('button', { class: 'botao ' + (o.acao.classe || 'botao-secundario'), type: 'button', onclick: o.acao.onclick }, o.acao.icone ? ic(o.acao.icone) : null, o.acao.rotulo))
        : null);
  };

  Comp.cabecalho = function (titulo, extra) {
    return h('header', { class: 'cabecalho' },
      h('div', { class: 'cabecalho-texto' },
        extra && extra.antes ? h('p', { class: 'cabecalho-antes' }, extra.antes) : null,
        h('h1', { class: 'titulo-tela' }, titulo)),
      extra && extra.direita ? extra.direita : null);
  };

  Comp.seloEtapa = function (etapa) {
    return h('span', { class: 'selo selo-' + etapa }, h('span', { class: 'selo-ponto', 'aria-hidden': 'true' }), D.NOME_ETAPA[etapa]);
  };

  // Cartão de um serviço nas listas.
  Comp.cartaoServico = function (s, selecionado) {
    return h('a', { class: 'cartao' + (selecionado ? ' cartao-selecionado' : ''), href: '#/servico/' + encodeURIComponent(s.id),
      'aria-current': selecionado ? 'true' : null },
      h('div', { class: 'cartao-linha' },
        h('span', { class: 'cartao-cliente' }, s.cliente.nome),
        h('span', { class: 'cartao-valor' }, U.dinheiro(D.total(s)))),
      h('div', { class: 'cartao-titulo' }, s.titulo),
      h('div', { class: 'cartao-rodape' },
        Comp.seloEtapa(s.etapa),
        h('span', { class: 'cartao-situacao' }, D.situacao(s)),
        s.exemplo ? h('span', { class: 'etiqueta-exemplo' }, 'Exemplo') : null));
  };

  // O "fio" com as 4 etapas.
  Comp.fioEtapas = function (s) {
    const atual = D.ETAPAS.indexOf(s.etapa);
    const datas = { orcamento: s.enviadoEm || s.criadoEm, aprovado: s.aprovadoEm, feito: s.feitoEm, pago: s.pagoEm };
    return h('ol', { class: 'fio', 'aria-label': 'Etapas do serviço' },
      D.ETAPAS.map(function (etapa, i) {
        const estadoEtapa = i < atual ? 'feita' : (i === atual ? 'atual' : 'futura');
        const quando = i <= atual && datas[etapa] ? U.dataCurta(datas[etapa]) : '';
        // "Pago" é o fim da linha: já aparece concluído.
        const fim = etapa === 'pago' && i === atual;
        return h('li', { class: 'fio-etapa fio-' + estadoEtapa + (fim ? ' fio-fim' : ''), 'aria-current': i === atual ? 'step' : null },
          h('span', { class: 'fio-bolinha', 'aria-hidden': 'true' }, i < atual || fim ? ic('check') : String(i + 1)),
          h('span', { class: 'fio-nome' }, D.NOME_ETAPA[etapa]),
          h('span', { class: 'fio-data' }, quando || '\u00a0'),
          h('span', { class: 'leitor' }, estadoEtapa === 'feita' ? ' (concluída)' : estadoEtapa === 'atual' ? ' (etapa atual)' : ' (ainda não)'));
      }));
  };

  // Faixa de demonstração com botão para apagar os exemplos.
  Comp.avisoExemplos = function () {
    if (!D.temExemplos()) return null;
    return h('div', { class: 'faixa faixa-demo' },
      h('p', null, h('strong', null, 'Demonstração: '), 'os clientes de exemplo são de mentira.'),
      h('button', { class: 'botao botao-pequeno botao-secundario', type: 'button', onclick: Comp.apagarExemplos }, 'Apagar exemplos'));
  };

  Comp.apagarExemplos = function () {
    const rota = window.App.rotaAtual;
    const abertoEraExemplo = rota && rota.nome === 'servico' && D.buscar(rota.id) && D.buscar(rota.id).exemplo;
    if (D.apagarExemplos()) {
      if (abertoEraExemplo) window.App.ir('#/' + window.App.ultimaLista, { substituir: true });
      window.App.avisar('Exemplos apagados. Agora é com você: toque em Novo para criar o primeiro orçamento.', { desfazer: true });
    }
  };

  // Campo com rótulo, dica e espaço para erro.
  Comp.campo = function (o) {
    const id = o.id || ('campo-' + U.novoId());
    const idErro = id + '-erro';
    const idDica = id + '-dica';
    const atributos = Object.assign({ id: id, class: 'entrada', type: o.tipo || 'text', value: o.valor || '',
      'aria-describedby': [o.dica ? idDica : null, idErro].filter(Boolean).join(' ') }, o.atributos || {});
    let entrada;
    if (o.opcoes) {
      entrada = h('select', Object.assign({}, atributos, { type: null, value: null }), o.opcoes.map(function (op) {
        return h('option', { value: op.id }, op.nome);
      }));
    } else {
      entrada = o.multilinha ? h('textarea', Object.assign({}, atributos, { type: null })) : h('input', atributos);
    }
    if (o.multilinha || o.opcoes) entrada.value = o.valor || '';
    return h('div', { class: 'campo' + (o.classe ? ' ' + o.classe : '') },
      h('label', { class: 'rotulo', for: id }, o.rotulo, o.opcional ? h('span', { class: 'opcional' }, ' (opcional)') : null),
      o.dica ? h('p', { class: 'dica', id: idDica }, o.dica) : null,
      entrada,
      h('p', { class: 'erro', id: idErro, 'aria-live': 'polite' }));
  };

  Comp.mostrarErro = function (campoEl, texto) {
    const entrada = campoEl.querySelector('.entrada');
    const erro = campoEl.querySelector('.erro');
    if (erro) erro.textContent = texto || '';
    if (entrada) {
      if (texto) entrada.setAttribute('aria-invalid', 'true'); else entrada.removeAttribute('aria-invalid');
    }
  };

  /* ---------- Janela com a mensagem do WhatsApp ---------- */

  // Mostra a mensagem pronta; a pessoa pode mudar o texto e abre o WhatsApp.
  Comp.folhaMensagem = function (servico, tipo, opcoes) {
    opcoes = opcoes || {};
    const M = window.Mensagens;
    const area = h('textarea', { class: 'entrada mensagem-texto', id: 'mensagem-texto', rows: '9',
      'aria-describedby': 'mensagem-dica' });
    area.value = M.texto(tipo, servico);
    const telefoneOk = U.telefoneValido(servico.cliente.telefone);
    // Cliente de exemplo nunca vai com número: o WhatsApp pede para escolher o contato.
    const numero = servico.exemplo ? '' : servico.cliente.telefone;

    const abrir = h('a', { class: 'botao botao-principal botao-bloco', href: M.link(numero, area.value),
      target: '_blank', rel: 'noopener noreferrer', onclick: function () {
        const id = servico.id;
        window.App.fecharFolha();
        D.registrarMensagem(id, tipo);
        window.App.avisar('WhatsApp aberto. Agora é só enviar por lá.', { desfazer: true, rotuloDesfazer: 'Não enviei' });
        if (opcoes.depois) opcoes.depois();
      } }, ic('whats'), 'Abrir no WhatsApp');

    area.addEventListener('input', function () { abrir.href = M.link(numero, area.value); });

    const copiar = h('button', { class: 'botao botao-secundario botao-bloco', type: 'button', onclick: function () {
      const ok = function () { window.App.avisar('Mensagem copiada. Cole no WhatsApp do cliente.'); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(area.value).then(ok, function () { copiarAntigo(area); ok(); });
      } else { copiarAntigo(area); ok(); }
    } }, 'Copiar mensagem');

    const conteudo = h('div', { class: 'folha-mensagem' },
      opcoes.introducao ? h('p', { class: 'folha-destaque' }, ic('check'), opcoes.introducao) : null,
      servico.exemplo ? h('p', { class: 'nota nota-alerta' }, ic('info'),
        'Cliente de exemplo: o WhatsApp vai pedir para você escolher um contato. Para testar, mande para você mesmo.') : null,
      !telefoneOk && !servico.exemplo ? h('p', { class: 'nota nota-alerta' }, ic('alerta'),
        'Este cliente está sem um telefone válido. O WhatsApp vai abrir e você escolhe o contato lá. ',
        h('a', { href: '#/editar/' + encodeURIComponent(servico.id) }, 'Adicionar telefone')) : null,
      h('label', { class: 'rotulo', for: 'mensagem-texto' }, 'Mensagem'),
      h('p', { class: 'dica', id: 'mensagem-dica' }, 'Pode mudar o texto antes de abrir o WhatsApp.'),
      area,
      h('div', { class: 'acoes-coluna' }, abrir, copiar),
      h('p', { class: 'nota' }, ic('info'), 'Nada é enviado sozinho: você confere e envia no WhatsApp.'));

    window.App.abrirFolha(opcoes.titulo || (M.titulo(tipo) + ' · ' + U.primeiroNome(servico.cliente.nome)), conteudo);
  };

  function copiarAntigo(area) {
    area.focus(); area.select();
    try { document.execCommand('copy'); } catch (e) { /* sem suporte */ }
  }

  /* ---------- Janela para marcar o dia ---------- */

  Comp.folhaMarcarDia = function (servico) {
    const hoje = U.agora();
    const atual = servico.dataMarcada ? new Date(servico.dataMarcada) : null;
    const campoData = h('input', { class: 'entrada', type: 'date', id: 'dia-data', min: U.paraCampoData(hoje),
      value: atual ? U.paraCampoData(atual) : '' });
    const campoHora = h('input', { class: 'entrada', type: 'time', id: 'dia-hora', step: '900',
      value: atual ? U.hora(atual.toISOString()) : '08:00' });
    const erro = h('p', { class: 'erro', id: 'dia-erro', 'aria-live': 'polite' });

    const chipsDia = h('div', { class: 'chips', role: 'group', 'aria-label': 'Dias próximos' });
    for (let i = 0; i < 4; i++) {
      const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + i);
      const valor = U.paraCampoData(d);
      const rotulo = i === 0 ? 'Hoje' : i === 1 ? 'Amanhã' : U.diaRelativo(d.toISOString()).replace(/^./, function (c) { return c.toUpperCase(); });
      chipsDia.appendChild(h('button', { class: 'chip', type: 'button', 'data-valor': valor, 'aria-pressed': String(campoData.value === valor),
        onclick: function () { campoData.value = valor; atualizarChips(); } }, rotulo));
    }
    const chipsHora = h('div', { class: 'chips', role: 'group', 'aria-label': 'Horários comuns' });
    ['08:00', '10:00', '13:00', '15:00'].forEach(function (valor) {
      chipsHora.appendChild(h('button', { class: 'chip', type: 'button', 'data-valor': valor, 'aria-pressed': String(campoHora.value === valor),
        onclick: function () { campoHora.value = valor; atualizarChips(); } }, valor.replace(':00', 'h')));
    });
    function atualizarChips() {
      chipsDia.querySelectorAll('.chip').forEach(function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('data-valor') === campoData.value)); });
      chipsHora.querySelectorAll('.chip').forEach(function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('data-valor') === campoHora.value)); });
      erro.textContent = '';
    }
    campoData.addEventListener('input', atualizarChips);
    campoHora.addEventListener('input', atualizarChips);

    const salvar = h('button', { class: 'botao botao-principal botao-bloco', type: 'button', onclick: function () {
      if (!campoData.value) { erro.textContent = 'Escolha o dia: toque em um dos botões ou use o calendário.'; campoData.focus(); return; }
      if (!campoHora.value) { erro.textContent = 'Escolha o horário.'; campoHora.focus(); return; }
      const p = campoData.value.split('-').map(Number);
      const hm = campoHora.value.split(':').map(Number);
      const quando = new Date(p[0], p[1] - 1, p[2], hm[0], hm[1] || 0, 0, 0);
      if (isNaN(quando)) { erro.textContent = 'Não entendi a data. Escolha de novo no calendário.'; return; }
      const id = servico.id;
      window.App.comCheck(salvar, function () {
        const ok = D.marcarDia(id, quando.toISOString());
        if (!ok) erro.textContent = 'Não deu para marcar. Feche e tente de novo.';
        return ok;
      }, function () {
        const atualizado = D.buscar(id);
        if (!atualizado || !atualizado.dataMarcada) return;
        // Se a pessoa fechou a janela durante o check, não abre outra.
        if (salvar.isConnected && document.getElementById('folha').open) {
          window.App.fecharFolha();
          Comp.folhaMensagem(atualizado, 'dia', {
            titulo: 'Avisar ' + U.primeiroNome(atualizado.cliente.nome) + '?',
            introducao: 'Dia marcado: ' + U.diaEHora(atualizado.dataMarcada) + '.'
          });
        }
        window.App.avisar('Dia marcado para ' + U.diaEHora(atualizado.dataMarcada) + '.', { desfazer: true });
      });
    } }, ic('calendario'), 'Salvar dia');

    window.App.abrirFolha(servico.dataMarcada ? 'Mudar o dia' : 'Marcar o dia', h('div', { class: 'folha-dia' },
      h('p', { class: 'folha-texto' }, servico.cliente.nome + ' · ' + servico.titulo),
      h('fieldset', { class: 'grupo' },
        h('legend', { class: 'rotulo' }, 'Dia'),
        chipsDia,
        h('label', { class: 'dica', for: 'dia-data' }, 'Ou escolha no calendário:'),
        campoData),
      h('fieldset', { class: 'grupo' },
        h('legend', { class: 'rotulo' }, 'Horário'),
        chipsHora,
        h('label', { class: 'dica', for: 'dia-hora' }, 'Ou digite o horário:'),
        campoHora),
      erro,
      salvar));
  };

  window.Comp = Comp;
})();
