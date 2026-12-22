/* Novo orçamento (e edição) em 3 passos: cliente, itens, revisar.
   Tudo é guardado enquanto a pessoa digita, para não perder se sair no meio. */
(function () {
  'use strict';
  const U = window.Util;
  const h = U.h;
  const D = window.Dados;
  const C = window.Comp;
  const ic = function (n) { return window.icone(n); };

  const PRAZOS = ['No mesmo dia', '1 dia', '2 dias', '1 semana'];
  const NOMES_PASSOS = ['Cliente', 'Itens', 'Revisar'];

  /* ---------- Apoio ---------- */

  function temAlteracoes(r, s) {
    return D.mudouCombinado(s, r) || r.titulo !== s.titulo ||
      r.cliente.nome !== s.cliente.nome || r.cliente.telefone !== s.cliente.telefone;
  }

  function obterRascunho(servico) {
    const chave = servico ? 'edicao' : 'rascunho';
    let r = D.estado[chave];
    if (!r || (servico && (r.servicoId !== servico.id || !temAlteracoes(r, servico)))) {
      r = D.rascunhoVazio(servico);
      // Quem pediu mudança quer mexer nos itens: já começa neles.
      if (servico && servico.mudanca) r.passo = 2;
      D.estado[chave] = r;
    }
    return r;
  }

  function errosCliente(r) {
    const e = {};
    if (!r.cliente.nome.trim()) e.nome = 'Escreva o nome do cliente.';
    if (r.cliente.telefone.trim() && !U.telefoneValido(r.cliente.telefone)) {
      e.telefone = 'Coloque o DDD e o número, como (11) 98888-7777.';
    }
    return e;
  }

  function passoPermitido(r, passo) {
    if (passo > 1 && Object.keys(errosCliente(r)).length) return 1;
    if (passo > 2 && D.conferirItens(r.itens).length) return 2;
    return passo;
  }

  function totalDoRascunho(r) {
    return r.itens.reduce(function (soma, i) {
      const preco = U.lerValor(i.precoTexto);
      return soma + (preco > 0 ? preco * (i.qtd || 0) : 0);
    }, 0);
  }

  function clientesRecentes() {
    const vistos = {};
    return D.estado.servicos.slice()
      .sort(function (a, b) { return new Date(b.criadoEm) - new Date(a.criadoEm); })
      .filter(function (s) {
        const chave = U.normalizar(s.cliente.nome);
        if (vistos[chave]) return false;
        vistos[chave] = true;
        return true;
      }).slice(0, 8).map(function (s) { return s.cliente; });
  }

  /* ---------- Tela ---------- */

  function tela(rota) {
    const editando = rota.nome === 'editar';
    let servico = null;
    if (editando) {
      servico = D.buscar(rota.id);
      if (!servico) {
        return h('section', { class: 'tela' }, C.cabecalho('Editar orçamento'),
          C.vazio({ icone: 'servicos', titulo: 'Este serviço não existe mais', texto: 'Ele pode ter sido excluído. Veja a lista de serviços.',
            acao: { href: '#/servicos', rotulo: 'Ver serviços', classe: 'botao-principal' } }));
      }
    }

    const r = obterRascunho(servico);
    const base = editando ? '#/editar/' + encodeURIComponent(servico.id) : '#/novo';
    const pedido = Number(editando ? rota.extra : rota.id) || r.passo || 1;
    const passo = passoPermitido(r, Math.min(3, Math.max(1, pedido)));
    r.passo = passo;
    D.guardarRascunho();

    // Mantém o endereço igual ao passo mostrado.
    if (editando) rota.extra = String(passo); else rota.id = String(passo);
    try { history.replaceState(history.state, '', base + '/' + passo); } catch (e) { /* sem problema */ }

    function irPara(n) {
      r.passo = n;
      D.guardarRascunho();
      try {
        history.pushState({ doPasso: passo }, '', base + '/' + n);
        window.App.render();
      } catch (e) { window.App.ir(base + '/' + n); }
    }

    function voltar() {
      if (passo === 1) {
        window.App.ir(editando ? '#/servico/' + encodeURIComponent(servico.id) : '#/hoje');
      } else if (history.state && history.state.doPasso === passo - 1) {
        history.back();
      } else {
        r.passo = passo - 1;
        window.App.ir(base + '/' + (passo - 1), { substituir: true });
      }
    }

    function descartar() {
      const copia = U.copiar(r);
      if (editando) {
        D.estado.edicao = null;
        D.guardarRascunho();
        window.App.ir('#/servico/' + encodeURIComponent(servico.id), { substituir: true });
        window.App.avisar('Alterações descartadas. O orçamento continua como estava.', {
          acao: function () { D.estado.edicao = copia; D.guardarRascunho(); window.App.ir(base + '/' + copia.passo); }
        });
      } else {
        D.estado.rascunho = null;
        D.guardarRascunho();
        window.App.ir('#/novo/1', { substituir: true });
        window.App.avisar('Rascunho apagado.', {
          acao: function () { D.estado.rascunho = copia; D.guardarRascunho(); window.App.ir('#/novo/' + copia.passo); window.App.render(); }
        });
      }
    }

    const topo = h('div', { class: 'detalhe-topo' },
      h('button', { class: 'botao botao-texto botao-voltar', type: 'button', onclick: voltar }, ic('voltar'), passo === 1 ? 'Sair' : 'Voltar'),
      editando
        ? h('button', { class: 'botao botao-texto', type: 'button', onclick: descartar }, 'Cancelar edição')
        : (D.rascunhoTemConteudo(r)
          ? h('button', { class: 'botao botao-texto', type: 'button', onclick: descartar }, 'Começar de novo') : null));

    const passos = h('ol', { class: 'passos', 'aria-label': 'Passo ' + passo + ' de 3' },
      NOMES_PASSOS.map(function (nome, i) {
        const n = i + 1;
        return h('li', { class: 'passo' + (n === passo ? ' passo-atual' : n < passo ? ' passo-feito' : ''), 'aria-current': n === passo ? 'step' : null },
          n + '. ' + nome);
      }));

    const pedidoCliente = editando && servico.mudanca
      ? h('div', { class: 'faixa faixa-info' }, ic('mudanca'),
        h('p', null, h('strong', null, U.primeiroNome(servico.cliente.nome) + ' pediu: '), '“' + servico.mudanca.texto + '”'))
      : null;

    const ambiente = { r: r, servico: servico, editando: editando, irPara: irPara, pedidoCliente: pedidoCliente };
    const corpo = passo === 1 ? passoCliente(ambiente) : passo === 2 ? passoItens(ambiente) : passoRevisar(ambiente);

    return h('section', { class: 'tela tela-com-barra' },
      topo,
      h('h1', { class: 'titulo-tela titulo-novo' }, editando ? 'Editar orçamento' : 'Novo orçamento'),
      passos,
      editando && temAlteracoes(r, servico)
        ? h('p', { class: 'nota nota-alerta' }, ic('info'), 'Há mudanças ainda não salvas. Elas só valem depois de salvar no passo 3.')
        : null,
      corpo);
  }

  /* ---------- Passo 1: cliente ---------- */

  function passoCliente(a) {
    const r = a.r;
    const campoNome = C.campo({ id: 'cliente-nome', rotulo: 'Nome do cliente', valor: r.cliente.nome,
      atributos: { autocomplete: 'off', autocapitalize: 'words', maxlength: D.LIMITE.nome, enterkeyhint: 'next',
        placeholder: 'Ex.: Dona Lúcia', 'data-foco': r.cliente.nome ? null : '' } });
    const campoTelefone = C.campo({ id: 'cliente-telefone', rotulo: 'Telefone (WhatsApp)', valor: r.cliente.telefone, tipo: 'tel',
      atributos: { autocomplete: 'off', inputmode: 'tel', maxlength: D.LIMITE.telefone, enterkeyhint: 'done',
        placeholder: '(11) 98888-7777' } });
    const nome = campoNome.querySelector('input');
    const telefone = campoTelefone.querySelector('input');

    nome.addEventListener('input', function () { r.cliente.nome = nome.value; C.mostrarErro(campoNome, ''); D.guardarRascunho(); });
    telefone.addEventListener('input', function () { r.cliente.telefone = telefone.value; C.mostrarErro(campoTelefone, ''); D.guardarRascunho(); });
    telefone.addEventListener('blur', function () {
      if (U.telefoneValido(telefone.value)) {
        telefone.value = U.formatarTelefone(telefone.value);
        r.cliente.telefone = telefone.value;
        D.guardarRascunho();
      }
    });

    const recentes = a.editando ? [] : clientesRecentes();
    const blocoRecentes = recentes.length ? h('div', { class: 'recentes' },
      h('p', { class: 'rotulo-pequeno', id: 'rotulo-recentes' }, 'Já atendeu? Toque no nome'),
      h('div', { class: 'chips', role: 'group', 'aria-labelledby': 'rotulo-recentes' }, recentes.map(function (c) {
        return h('button', { class: 'chip', type: 'button', onclick: function () {
          nome.value = r.cliente.nome = c.nome;
          telefone.value = r.cliente.telefone = c.telefone ? U.formatarTelefone(c.telefone) : '';
          D.guardarRascunho();
          a.irPara(2);
        } }, h('span', { class: 'chip-nome' }, c.nome));
      }))) : null;

    return h('form', { class: 'passo-form', novalidate: true, onsubmit: function (ev) {
      ev.preventDefault();
      const erros = errosCliente(r);
      C.mostrarErro(campoNome, erros.nome);
      C.mostrarErro(campoTelefone, erros.telefone);
      if (erros.nome) { nome.focus(); return; }
      if (erros.telefone) { telefone.focus(); return; }
      a.irPara(2);
    } },
      campoNome,
      campoTelefone,
      blocoRecentes,
      h('div', { class: 'empurra' }),
      h('div', { class: 'barra-acao' },
        h('button', { class: 'botao botao-principal', type: 'submit' }, 'Continuar', ic('seguir'))));
  }

  /* ---------- Passo 2: itens ---------- */

  function passoItens(a) {
    const r = a.r;
    const lista = h('ul', { class: 'itens-lista' });
    const totalValor = h('p', { class: 'barra-total-valor', 'data-teste': 'total' }, U.dinheiro(totalDoRascunho(r)));
    const erroGeral = h('p', { class: 'erro', role: 'alert' });
    const anuncio = h('p', { class: 'leitor', role: 'status' });
    const linhas = {};

    function atualizarTotais() {
      totalValor.textContent = U.dinheiro(totalDoRascunho(r));
      atalhos.forEach(function (at) {
        const qtd = r.itens.filter(function (i) { return U.normalizar(i.descricao) === U.normalizar(at.nome); })
          .reduce(function (s, i) { return s + i.qtd; }, 0);
        at.selo.textContent = qtd ? String(qtd) : '';
        at.selo.hidden = !qtd;
        at.mais.style.display = qtd ? 'none' : '';
        at.botao.classList.toggle('atalho-ativo', !!qtd);
        at.botao.setAttribute('aria-label', 'Adicionar ' + at.nome + (at.preco ? ', ' + U.dinheiro(at.preco) : '') + (qtd ? '. Já tem ' + qtd : ''));
      });
      vazio.hidden = r.itens.length > 0;
      Object.keys(linhas).forEach(function (id) { linhas[id].atualizar(); });
    }

    function mudou() { erroGeral.textContent = ''; D.guardarRascunho(); atualizarTotais(); }

    function remover(item) {
      const posicao = r.itens.indexOf(item);
      r.itens.splice(posicao, 1);
      linhas[item.id].el.remove();
      delete linhas[item.id];
      mudou();
      window.App.avisar('Item removido.', { acao: function () {
        r.itens.splice(Math.min(posicao, r.itens.length), 0, item);
        D.guardarRascunho();
        window.App.render();
      } });
    }

    function criarLinha(item) {
      const idBase = 'item-' + item.id;
      const desc = h('input', { class: 'entrada', id: idBase + '-desc', type: 'text', value: item.descricao,
        maxlength: D.LIMITE.descricao, placeholder: 'Ex.: ' + window.Trabalhos.buscar(D.estado.perfil.trabalho).atalhos[0][0], autocomplete: 'off', autocapitalize: 'sentences' });
      const qtd = h('input', { id: idBase + '-qtd', type: 'text', inputmode: 'numeric', value: String(item.qtd || ''),
        maxlength: 3, 'aria-label': 'Quantidade', autocomplete: 'off' });
      const preco = h('input', { class: 'entrada', id: idBase + '-preco', type: 'text', inputmode: 'decimal', value: item.precoTexto,
        placeholder: '0,00', maxlength: 14, autocomplete: 'off' });
      const menos = h('button', { type: 'button' });
      const mais = h('button', { type: 'button', 'aria-label': 'Aumentar quantidade', onclick: function () {
        item.qtd = Math.min(D.QTD_MAXIMA, (item.qtd || 0) + 1); qtd.value = String(item.qtd); limparErros(); mudou();
      } }, ic('mais'));
      menos.addEventListener('click', function () {
        if ((item.qtd || 0) <= 1) { remover(item); return; }
        item.qtd -= 1; qtd.value = String(item.qtd); limparErros(); mudou();
      });
      const subtotal = h('span');
      const erros = h('p', { class: 'erro item-erros', 'aria-live': 'polite' });

      function limparErros() {
        erros.textContent = '';
        [desc, qtd, preco].forEach(function (c) { c.removeAttribute('aria-invalid'); });
      }

      desc.addEventListener('input', function () { item.descricao = desc.value; limparErros(); mudou(); });
      qtd.addEventListener('input', function () {
        const n = U.soDigitos(qtd.value).slice(0, 3);
        if (n !== qtd.value) qtd.value = n;
        item.qtd = Number(n) || 0; limparErros(); mudou();
      });
      qtd.addEventListener('focus', function () { qtd.select(); });
      preco.addEventListener('input', function () { item.precoTexto = preco.value; limparErros(); mudou(); });
      preco.addEventListener('focus', function () { preco.select(); });
      preco.addEventListener('blur', function () {
        const v = U.lerValor(preco.value);
        if (v !== null && v > 0) { preco.value = item.precoTexto = U.valorParaCampo(v); D.guardarRascunho(); }
      });

      const el = h('li', { class: 'item-editavel' },
        h('div', { class: 'campo' },
          h('label', { class: 'leitor', for: idBase + '-desc' }, 'O que é este item'),
          desc),
        h('div', { class: 'item-linha' },
          h('div', { class: 'contador', role: 'group', 'aria-label': 'Quantidade' }, menos, qtd, mais),
          h('div', { class: 'campo item-preco' },
            h('label', { class: 'rotulo-pequeno', for: idBase + '-preco' }, 'Preço de cada (R$)'),
            preco)),
        h('p', { class: 'item-subtotal' }, 'Soma: ', subtotal),
        erros);

      const linha = {
        el: el, desc: desc, qtd: qtd, preco: preco, erros: erros,
        atualizar: function () {
          const v = U.lerValor(item.precoTexto);
          subtotal.textContent = U.dinheiro(v > 0 ? v * (item.qtd || 0) : 0);
          const ultimo = (item.qtd || 0) <= 1;
          if (menos.getAttribute('data-modo') !== String(ultimo)) {
            menos.setAttribute('data-modo', String(ultimo));
            U.limpar(menos).appendChild(ic(ultimo ? 'lixo' : 'menos'));
            menos.className = ultimo ? 'contador-remover' : '';
            menos.setAttribute('aria-label', ultimo ? 'Remover item' : 'Diminuir quantidade');
          }
        }
      };
      linhas[item.id] = linha;
      lista.appendChild(el);
      return linha;
    }

    function adicionar(nome, preco) {
      const igual = nome && r.itens.find(function (i) { return U.normalizar(i.descricao) === U.normalizar(nome); });
      let linha;
      if (igual) {
        igual.qtd = Math.min(D.QTD_MAXIMA, (igual.qtd || 0) + 1);
        linha = linhas[igual.id];
        linha.qtd.value = String(igual.qtd);
      } else {
        const item = { id: U.novoId(), descricao: nome, qtd: 1, precoTexto: U.valorParaCampo(preco) };
        r.itens.push(item);
        linha = criarLinha(item);
      }
      mudou();
      anuncio.textContent = (nome || 'Item') + ' adicionado. Total ' + totalValor.textContent;
      if (!nome) { linha.el.scrollIntoView({ block: 'center' }); linha.desc.focus(); }
      else if (!preco && !igual) { linha.el.scrollIntoView({ block: 'center' }); linha.preco.focus(); }
    }

    const atalhos = [];
    const grade = h('div', { class: 'atalhos', role: 'group', 'aria-label': 'Adicionar com um toque' },
      D.estado.perfil.tabela.map(function (t) {
        const selo = h('span', { class: 'atalho-qtd', 'aria-hidden': 'true', hidden: true });
        const mais = ic('mais');
        const botao = h('button', { class: 'atalho', type: 'button', onclick: function () { adicionar(t.nome, t.preco); } },
          h('span', { class: 'atalho-nome' }, t.nome),
          h('span', { class: 'atalho-preco' }, t.preco ? U.dinheiro(t.preco) : 'sem preço'),
          mais, selo);
        atalhos.push({ nome: t.nome, preco: t.preco, selo: selo, botao: botao, mais: mais });
        return botao;
      }),
      h('button', { class: 'atalho atalho-outro', type: 'button', onclick: function () { adicionar('', 0); } },
        h('span', { class: 'atalho-nome' }, 'Outro item'),
        h('span', { class: 'atalho-preco' }, 'você escreve'),
        ic('editar')));

    const vazio = h('p', { class: 'texto-explica' }, 'Toque em um dos botões acima para adicionar. Toque de novo para somar mais um.');

    r.itens.forEach(criarLinha);
    atualizarTotais();

    function continuar() {
      Object.keys(linhas).forEach(function (id) {
        const l = linhas[id];
        l.erros.textContent = '';
        [l.desc, l.qtd, l.preco].forEach(function (c) { c.removeAttribute('aria-invalid'); });
      });
      const problemas = D.conferirItens(r.itens);
      if (!problemas.length) { a.irPara(3); return; }
      let primeiro = null;
      problemas.forEach(function (p) {
        if (p.geral) { erroGeral.textContent = p.geral + ' Toque em um dos botões acima.'; return; }
        const l = linhas[p.id];
        const campo = p.campo === 'descricao' ? l.desc : p.campo === 'qtd' ? l.qtd : l.preco;
        campo.setAttribute('aria-invalid', 'true');
        l.erros.textContent = (l.erros.textContent ? l.erros.textContent + ' ' : '') + p.texto;
        if (!primeiro) primeiro = campo;
      });
      if (primeiro) { primeiro.focus(); primeiro.scrollIntoView({ block: 'center' }); }
      else erroGeral.scrollIntoView({ block: 'center' });
    }

    return h('div', { class: 'passo-form' },
      a.pedidoCliente,
      grade,
      vazio,
      lista,
      erroGeral,
      anuncio,
      h('div', { class: 'empurra' }),
      h('div', { class: 'barra-acao' },
        h('div', { class: 'barra-total', 'aria-live': 'polite' },
          h('p', { class: 'barra-total-rotulo' }, 'Total'),
          totalValor),
        h('button', { class: 'botao botao-principal', type: 'button', onclick: continuar }, 'Revisar', ic('seguir'))));
  }

  /* ---------- Passo 3: revisar e enviar ---------- */

  function passoRevisar(a) {
    const r = a.r;
    const servico = a.servico;
    if (!r.tituloMexido) r.titulo = D.tituloSugerido(r.itens);

    const campoTitulo = C.campo({ id: 'servico-titulo', rotulo: 'Nome do serviço', valor: r.titulo,
      atributos: { maxlength: D.LIMITE.titulo, autocomplete: 'off', autocapitalize: 'sentences' } });
    const titulo = campoTitulo.querySelector('input');
    titulo.addEventListener('input', function () { r.titulo = titulo.value; r.tituloMexido = !!titulo.value.trim(); D.guardarRascunho(); atualizarAlerta(); });

    const prazo = h('input', { class: 'entrada', id: 'servico-prazo', type: 'text', value: r.prazo, maxlength: D.LIMITE.prazo,
      placeholder: 'Ou escreva: até sexta', autocomplete: 'off' });
    const chips = PRAZOS.map(function (p) {
      return h('button', { class: 'chip', type: 'button', 'aria-pressed': String(r.prazo === p), onclick: function () {
        prazo.value = r.prazo = (r.prazo === p ? '' : p);
        marcarChips(); D.guardarRascunho(); atualizarAlerta();
      } }, p);
    });
    function marcarChips() {
      chips.forEach(function (c, i) { c.setAttribute('aria-pressed', String(r.prazo === PRAZOS[i])); });
    }
    prazo.addEventListener('input', function () { r.prazo = prazo.value; marcarChips(); D.guardarRascunho(); atualizarAlerta(); });

    const total = totalDoRascunho(r);
    const jaAprovado = a.editando && servico.etapa !== 'orcamento';
    const alerta = h('div', { class: 'faixa faixa-alerta', hidden: true }, ic('alerta'),
      h('p', null, h('strong', null, 'Este orçamento já foi aprovado. '),
        'Ao salvar, ele volta para “Orçamento” e o cliente precisa aprovar de novo.'));
    const rotuloPrincipal = h('span', null, 'Enviar orçamento');
    const salvarSem = h('button', { class: 'botao botao-texto botao-bloco', type: 'button', onclick: function () { concluir(false); } },
      'Salvar sem enviar');

    function mudouAlgoCombinado() { return a.editando && D.mudouCombinado(servico, r); }

    function atualizarAlerta() {
      if (!a.editando) return;
      const mexeu = mudouAlgoCombinado();
      alerta.hidden = !(jaAprovado && mexeu);
      // Aprovado e só mudou nome: é só salvar, sem mandar nada.
      const soSalvar = jaAprovado && !mexeu;
      rotuloPrincipal.textContent = soSalvar ? 'Salvar alterações' : 'Salvar e enviar';
      salvarSem.hidden = soSalvar;
    }

    function concluir(enviar) {
      if (!a.editando) {
        const copia = U.copiar(r);
        const novo = D.criarDoRascunho(r);
        D.estado.rascunho = null;
        D.guardarRascunho();
        window.App.ir('#/servico/' + encodeURIComponent(novo.id), { substituir: true });
        const desfazer = { desfazer: true, aoDesfazer: function () {
          window.App.fecharFolha();
          D.estado.rascunho = copia; D.guardarRascunho(); window.App.ir('#/novo/3', { substituir: true });
        } };
        if (enviar) setTimeout(function () { C.folhaMensagem(D.buscar(novo.id) || novo, 'orcamento'); }, 30);
        else window.App.avisar('Orçamento salvo. Falta enviar para o cliente.', desfazer);
        return;
      }
      const soSalvar = jaAprovado && !mudouAlgoCombinado();
      const resultado = D.salvarEdicao(r);
      if (!resultado) { window.App.avisar('Não consegui salvar. Volte para a lista e tente de novo.'); return; }
      const id = servico.id;
      D.estado.edicao = null;
      D.guardarRascunho();
      window.App.ir('#/servico/' + encodeURIComponent(id), { substituir: true });
      window.App.avisar(resultado.voltouParaOrcamento ? 'Salvo. Agora precisa de nova aprovação.' : 'Alterações salvas.', { desfazer: true });
      if (enviar && !soSalvar) setTimeout(function () { C.folhaMensagem(D.buscar(id), 'orcamento'); }, 30);
    }

    atualizarAlerta();

    return h('div', { class: 'passo-form' },
      a.pedidoCliente,
      campoTitulo,
      h('div', { class: 'campo' },
        h('label', { class: 'rotulo', for: 'servico-prazo' }, 'Prazo para fazer', h('span', { class: 'opcional' }, ' (opcional)')),
        h('div', { class: 'chips prazo-chips', role: 'group', 'aria-label': 'Prazos comuns' }, chips),
        prazo),
      h('section', { class: 'bloco', 'aria-label': 'Resumo do orçamento' },
        h('div', { class: 'bloco-linha' },
          h('div', { class: 'bloco-linha-texto' },
            h('p', { class: 'bloco-destaque' }, r.cliente.nome),
            h('p', { class: 'detalhe-titulo' }, r.cliente.telefone ? U.formatarTelefone(r.cliente.telefone) : 'Sem telefone')),
          h('button', { class: 'botao botao-texto', type: 'button', 'aria-label': 'Mudar cliente', onclick: function () { a.irPara(1); } }, 'Mudar')),
        h('ul', { class: 'itens-tabela itens-revisao' }, r.itens.map(function (i) {
          const preco = U.lerValor(i.precoTexto);
          return h('li', { class: 'itens-linha' },
            h('span', { class: 'itens-desc' }, h('span', { class: 'itens-qtd' }, i.qtd + ' × '), i.descricao),
            h('span', { class: 'itens-valor' }, U.dinheiro(preco * i.qtd)));
        })),
        h('div', { class: 'itens-total' },
          h('span', { class: 'itens-total-rotulo' }, 'Total'),
          h('span', { class: 'itens-total-valor', 'data-teste': 'total' }, U.dinheiro(total))),
        h('button', { class: 'botao botao-texto', type: 'button', onclick: function () { a.irPara(2); } }, ic('editar'), 'Mudar itens')),
      alerta,
      salvarSem,
      h('div', { class: 'empurra' }),
      h('div', { class: 'barra-acao' },
        h('button', { class: 'botao botao-principal', type: 'button', onclick: function () { concluir(true); } },
          ic('whats'), rotuloPrincipal)));
  }

  window.App.telas.novo = tela;
  window.App.telas.editar = tela;
})();
