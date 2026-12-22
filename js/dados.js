/* Dados do app: guardar, carregar, exemplos, desfazer e as regras das etapas.
   Tudo fica só neste navegador (localStorage), separado por conta. */
(function () {
  'use strict';
  const U = window.Util;
  const T = window.Trabalhos;

  // Antes do login tudo ficava nesta chave. Agora cada conta tem a sua.
  const CHAVE_ANTIGA = 'combinado:dados:v1';
  function chaveDaConta(id) { return CHAVE_ANTIGA + ':' + id; }
  const ETAPAS = ['orcamento', 'aprovado', 'feito', 'pago'];
  const NOME_ETAPA = { orcamento: 'Orçamento', aprovado: 'Aprovado', feito: 'Feito', pago: 'Pago' };
  const LIMITE = { nome: 80, telefone: 25, titulo: 80, descricao: 80, prazo: 40, texto: 500, pix: 100 };
  const PRECO_MAXIMO = 100000000; // R$ 1.000.000,00 em centavos
  const QTD_MAXIMA = 999;

  let estado = null;
  let chave = null; // onde a conta aberta guarda os dados
  let ultimoDesfazer = null;
  let ouvintes = [];
  let erroAoSalvar = false;
  let avisoDadosQuebrados = false;

  /* ---------- Estado inicial e exemplos ---------- */

  // Os atalhos vêm sem preço: quem coloca os valores é a pessoa.
  function tabelaPadrao(trabalho) {
    return T.buscar(trabalho).atalhos.map(function (a) { return { id: U.novoId(), nome: a[0], preco: 0 }; });
  }

  // Troca o trabalho. Os atalhos só são trocados se a pessoa nunca mexeu neles.
  function aplicarTrabalho(perfil, trabalho) {
    const atalhos = T.buscar(perfil.trabalho).atalhos;
    const intacta = perfil.tabela.length === atalhos.length &&
      perfil.tabela.every(function (t, n) { return !t.preco && t.nome === atalhos[n][0]; });
    perfil.trabalho = T.buscar(trabalho).id;
    if (intacta) perfil.tabela = tabelaPadrao(perfil.trabalho);
    return intacta;
  }

  function estadoVazio(trabalho) {
    return {
      versao: 1,
      perfil: { nome: '', telefone: '', pix: '', trabalho: T.buscar(trabalho).id, tabela: tabelaPadrao(trabalho) },
      servicos: [],
      rascunho: null,
      edicao: null,
      tema: 'auto'
    };
  }

  function diasAtras(dias, horaDoDia) {
    const d = U.agora();
    d.setDate(d.getDate() - dias);
    if (horaDoDia !== undefined) d.setHours(horaDoDia, 0, 0, 0);
    return d.toISOString();
  }

  function mesesAtras(meses) {
    const d = U.agora();
    d.setMonth(d.getMonth() - meses);
    d.setHours(16, 0, 0, 0);
    return d.toISOString();
  }

  function item(descricao, qtd, reais) {
    return { id: U.novoId(), descricao: descricao, qtd: qtd, preco: Math.round(reais * 100) };
  }

  function servicoBase(extra) {
    return Object.assign({
      id: U.novoId(), titulo: '', cliente: { nome: '', telefone: '' }, itens: [], prazo: '',
      etapa: 'orcamento', criadoEm: U.agoraISO(), enviadoEm: null, lembreteEm: null,
      aprovadoEm: null, dataMarcada: null, avisoDiaEm: null, feitoEm: null, cobradoEm: null,
      pagoEm: null, revisaoEm: null, mudanca: null, novaAprovacao: false, versao: 1,
      exemplo: false, historico: []
    }, extra);
  }

  function exemplos() {
    const amanha = U.agora();
    amanha.setDate(amanha.getDate() + 1);
    amanha.setHours(8, 0, 0, 0);

    const lista = [
      servicoBase({
        titulo: 'Troca de chuveiro e disjuntor',
        cliente: { nome: 'Dona Marta Ribeiro', telefone: '11900000101' },
        itens: [item('Chuveiro', 1, 180), item('Disjuntor', 1, 90)],
        prazo: '1 dia', etapa: 'orcamento', criadoEm: diasAtras(3, 9), enviadoEm: diasAtras(3, 9), exemplo: true,
        historico: [{ em: diasAtras(3, 9), texto: 'Orçamento enviado' }]
      }),
      servicoBase({
        titulo: 'Tomadas da cozinha',
        cliente: { nome: 'Carlos Henrique Souza', telefone: '11900000102' },
        itens: [item('Tomada nova', 3, 120)],
        prazo: '1 dia', etapa: 'orcamento', criadoEm: diasAtras(1, 10), enviadoEm: diasAtras(1, 10), exemplo: true,
        mudanca: { texto: 'Dá para colocar 4 tomadas em vez de 3? Uma perto da geladeira.', em: diasAtras(0, 8) },
        historico: [{ em: diasAtras(1, 10), texto: 'Orçamento enviado' }, { em: diasAtras(0, 8), texto: 'Cliente pediu mudança' }]
      }),
      servicoBase({
        titulo: 'Iluminação do salão',
        cliente: { nome: 'Padaria Pão Quente (Seu Antônio)', telefone: '11900000103' },
        itens: [item('Ponto de luz', 6, 150), item('Disjuntor', 1, 90)],
        prazo: '2 dias', etapa: 'aprovado', criadoEm: diasAtras(5, 11), enviadoEm: diasAtras(5, 11),
        aprovadoEm: diasAtras(2, 15), dataMarcada: amanha.toISOString(), exemplo: true,
        historico: [{ em: diasAtras(5, 11), texto: 'Orçamento enviado' }, { em: diasAtras(2, 15), texto: 'Cliente aprovou' },
          { em: diasAtras(2, 15), texto: 'Dia marcado' }]
      }),
      servicoBase({
        titulo: 'Ponto de luz e ventilador no quarto',
        cliente: { nome: 'Juliana Costa', telefone: '11900000104' },
        itens: [item('Ponto de luz', 2, 150), item('Instalação de ventilador de teto', 1, 160)],
        prazo: '1 dia', etapa: 'feito', criadoEm: diasAtras(12, 9), enviadoEm: diasAtras(12, 9),
        aprovadoEm: diasAtras(10, 18), dataMarcada: diasAtras(4, 9), feitoEm: diasAtras(4, 17), exemplo: true,
        historico: [{ em: diasAtras(12, 9), texto: 'Orçamento enviado' }, { em: diasAtras(10, 18), texto: 'Cliente aprovou' },
          { em: diasAtras(4, 17), texto: 'Serviço feito' }]
      }),
      servicoBase({
        titulo: 'Troca do quadro de disjuntores',
        cliente: { nome: 'Roberto Alves', telefone: '11900000105' },
        itens: [item('Troca do quadro de distribuição', 1, 850), item('Disjuntor', 6, 90)],
        prazo: '1 dia', etapa: 'pago', criadoEm: mesesAtras(8), enviadoEm: mesesAtras(8),
        aprovadoEm: mesesAtras(8), dataMarcada: mesesAtras(7), feitoEm: mesesAtras(7), pagoEm: mesesAtras(7), exemplo: true,
        historico: [{ em: mesesAtras(8), texto: 'Orçamento enviado' }, { em: mesesAtras(7), texto: 'Serviço feito' },
          { em: mesesAtras(7), texto: 'Pagamento recebido' }]
      })
    ];
    trocarItensDosExemplos(lista, T.buscar(estado.perfil.trabalho));
    return lista;
  }

  // Os mesmos 5 clientes, com os serviços do trabalho escolhido.
  function trocarItensDosExemplos(lista, trabalho) {
    if (trabalho.id === 'eletricista') return;
    // Para cada cliente: [número do atalho, quantidade].
    [[[0, 1], [1, 1]], [[1, 2]], [[2, 1], [0, 1]], [[1, 1], [3, 1]], [[3, 2], [2, 1]]].forEach(function (itens, n) {
      lista[n].itens = itens.map(function (i) {
        const atalho = trabalho.atalhos[i[0]];
        const porMetro = atalho[0].indexOf('(m²)') >= 0; // uma parede tem vários metros
        return item(atalho[0], porMetro ? i[1] * 20 : i[1], atalho[1]);
      });
      lista[n].titulo = tituloSugerido(lista[n].itens);
    });
    lista[1].mudanca.texto = 'Consegue fazer um preço melhor se eu fechar hoje?';
  }

  /* ---------- Limpeza (dados importados ou antigos) ---------- */

  function texto(v, max) {
    if (typeof v !== 'string' && typeof v !== 'number') return '';
    return String(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max);
  }

  function data(v) {
    if (typeof v !== 'string') return null;
    const d = new Date(v);
    return isNaN(d) ? null : d.toISOString();
  }

  function inteiro(v, min, max) {
    const n = Math.round(Number(v));
    if (!isFinite(n)) return null;
    if (n < min || n > max) return null;
    return n;
  }

  // Identificadores só com letras e números (vão para endereços e campos).
  function idSeguro(v, usados) {
    let id = String(v || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
    if (!id || (usados && usados[id])) id = U.novoId();
    if (usados) usados[id] = true;
    return id;
  }

  function limparItem(i) {
    if (!i || typeof i !== 'object') return null;
    const descricao = texto(i.descricao, LIMITE.descricao);
    const qtd = inteiro(i.qtd, 1, QTD_MAXIMA);
    const preco = inteiro(i.preco, 1, PRECO_MAXIMO);
    if (!descricao || !qtd || !preco) return null;
    return { id: idSeguro(i.id), descricao: descricao, qtd: qtd, preco: preco };
  }

  function limparServico(s) {
    if (!s || typeof s !== 'object') return null;
    const itens = Array.isArray(s.itens) ? s.itens.map(limparItem).filter(Boolean) : [];
    const usados = {};
    itens.forEach(function (i) { i.id = idSeguro(i.id, usados); });
    const cliente = s.cliente && typeof s.cliente === 'object' ? s.cliente : {};
    const nome = texto(cliente.nome, LIMITE.nome);
    if (!nome || !itens.length) return null;
    const limpo = servicoBase({
      id: idSeguro(s.id),
      titulo: texto(s.titulo, LIMITE.titulo) || itens[0].descricao,
      cliente: { nome: nome, telefone: texto(cliente.telefone, LIMITE.telefone) },
      itens: itens,
      prazo: texto(s.prazo, LIMITE.prazo),
      etapa: ETAPAS.indexOf(s.etapa) >= 0 ? s.etapa : 'orcamento',
      criadoEm: data(s.criadoEm) || U.agoraISO(),
      novaAprovacao: !!s.novaAprovacao,
      versao: inteiro(s.versao, 1, 9999) || 1,
      exemplo: !!s.exemplo
    });
    ['enviadoEm', 'lembreteEm', 'aprovadoEm', 'dataMarcada', 'avisoDiaEm', 'feitoEm', 'cobradoEm', 'pagoEm', 'revisaoEm']
      .forEach(function (campo) { limpo[campo] = data(s[campo]); });
    if (limpo.etapa === 'feito' && !limpo.feitoEm) limpo.feitoEm = limpo.criadoEm;
    if (limpo.etapa === 'pago' && !limpo.pagoEm) limpo.pagoEm = limpo.feitoEm || limpo.criadoEm;
    if (s.mudanca && typeof s.mudanca === 'object' && texto(s.mudanca.texto, LIMITE.texto)) {
      limpo.mudanca = { texto: texto(s.mudanca.texto, LIMITE.texto), em: data(s.mudanca.em) || U.agoraISO() };
    }
    limpo.historico = Array.isArray(s.historico) ? s.historico.slice(-50).map(function (e) {
      return e && typeof e === 'object' ? { em: data(e.em) || U.agoraISO(), texto: texto(e.texto, 120) } : null;
    }).filter(function (e) { return e && e.texto; }) : [];
    return limpo;
  }

  function limparTabela(lista, trabalho) {
    if (!Array.isArray(lista)) return tabelaPadrao(trabalho);
    return lista.slice(0, 40).map(function (t) {
      if (!t || typeof t !== 'object') return null;
      const nome = texto(t.nome, LIMITE.descricao);
      if (!nome) return null;
      return { id: texto(t.id, 40) || U.novoId(), nome: nome, preco: inteiro(t.preco, 0, PRECO_MAXIMO) || 0 };
    }).filter(Boolean);
  }

  function limparEstado(bruto) {
    if (!bruto || typeof bruto !== 'object') return null;
    const p = bruto.perfil && typeof bruto.perfil === 'object' ? bruto.perfil : {};
    const e = estadoVazio(p.trabalho);
    e.perfil.nome = texto(p.nome, LIMITE.nome);
    e.perfil.telefone = texto(p.telefone, LIMITE.telefone);
    e.perfil.pix = texto(p.pix, LIMITE.pix);
    e.perfil.tabela = limparTabela(p.tabela, e.perfil.trabalho);
    e.servicos = Array.isArray(bruto.servicos) ? bruto.servicos.map(limparServico).filter(Boolean) : [];
    const idsUsados = {};
    e.servicos.forEach(function (s) { s.id = idSeguro(s.id, idsUsados); });
    e.tema = ['claro', 'escuro', 'auto'].indexOf(bruto.tema) >= 0 ? bruto.tema : 'auto';
    e.rascunho = limparRascunho(bruto.rascunho);
    e.edicao = limparRascunho(bruto.edicao);
    return e;
  }

  // Rascunhos podem estar incompletos, então a limpeza é mais leve.
  function limparRascunho(r) {
    if (!r || typeof r !== 'object') return null;
    const cliente = r.cliente && typeof r.cliente === 'object' ? r.cliente : {};
    return {
      servicoId: texto(r.servicoId, 40) || null,
      passo: inteiro(r.passo, 1, 3) || 1,
      cliente: { nome: texto(cliente.nome, LIMITE.nome), telefone: texto(cliente.telefone, LIMITE.telefone) },
      itens: Array.isArray(r.itens) ? r.itens.slice(0, 60).map(function (i) {
        if (!i || typeof i !== 'object') return null;
        return {
          id: texto(i.id, 40) || U.novoId(),
          descricao: texto(i.descricao, LIMITE.descricao),
          qtd: inteiro(i.qtd, 0, QTD_MAXIMA) || 0,
          precoTexto: texto(i.precoTexto, 20)
        };
      }).filter(Boolean) : [],
      titulo: texto(r.titulo, LIMITE.titulo),
      tituloMexido: !!r.tituloMexido,
      prazo: texto(r.prazo, LIMITE.prazo)
    };
  }

  /* ---------- Carregar e salvar ---------- */

  // Sem ninguém dentro: nada é lido nem gravado.
  function semConta() {
    chave = null;
    ultimoDesfazer = null;
    estado = estadoVazio();
    return estado;
  }

  // Abre os dados de uma conta. Conta nova começa sem nada.
  function carregar(contaId) {
    chave = chaveDaConta(contaId);
    ultimoDesfazer = null;
    estado = null;
    avisoDadosQuebrados = false;
    let bruto = null;
    try {
      bruto = localStorage.getItem(chave);
    } catch (e) {
      erroAoSalvar = true;
    }
    if (bruto) {
      try {
        estado = limparEstado(JSON.parse(bruto));
      } catch (e) {
        estado = null;
      }
      if (!estado) {
        avisoDadosQuebrados = true;
        try { localStorage.setItem(chave + ':recuperar', bruto); } catch (e) { /* sem espaço */ }
      }
    }
    if (!estado) {
      estado = estadoVazio();
      salvar(true);
    }
    return estado;
  }

  // O que foi cadastrado antes de existir login (ignora os exemplos).
  function dadosAntigos() {
    try {
      const antigo = limparEstado(JSON.parse(localStorage.getItem(CHAVE_ANTIGA)));
      if (!antigo) return null;
      antigo.servicos = antigo.servicos.filter(function (s) { return !s.exemplo; });
      const p = antigo.perfil;
      return antigo.servicos.length || p.nome || p.telefone || p.pix ? antigo : null;
    } catch (e) { return null; }
  }

  // Passa esses dados para a conta. O original fica guardado, sem ser apagado.
  function trazerDadosAntigos(contaId, trabalho) {
    const antigo = dadosAntigos();
    if (!antigo) return false;
    aplicarTrabalho(antigo.perfil, trabalho);
    try {
      const original = localStorage.getItem(CHAVE_ANTIGA);
      localStorage.setItem(chaveDaConta(contaId), JSON.stringify(antigo));
      localStorage.setItem(CHAVE_ANTIGA + ':guardado', original);
      localStorage.removeItem(CHAVE_ANTIGA);
      return true;
    } catch (e) { return false; }
  }

  function salvar(silencioso) {
    if (!chave) return;
    try {
      localStorage.setItem(chave, JSON.stringify(estado));
      erroAoSalvar = false;
    } catch (e) {
      erroAoSalvar = true;
    }
    if (!silencioso) avisar();
  }

  function avisar() { ouvintes.forEach(function (f) { f(); }); }

  function aoMudar(f) { ouvintes.push(f); }

  // Outra aba mudou os dados: recarrega.
  window.addEventListener('storage', function (ev) {
    if (!chave || ev.key !== chave || !ev.newValue) return;
    try {
      const novo = limparEstado(JSON.parse(ev.newValue));
      if (novo) { estado = novo; ultimoDesfazer = null; avisar(); }
    } catch (e) { /* ignora */ }
  });

  /* ---------- Mudanças que podem ser desfeitas ---------- */

  // Toda mudança nos serviços passa por aqui: guarda como estava antes,
  // para o botão "Desfazer".
  function mudar(descricao, funcao) {
    const antes = U.copiar(estado.servicos);
    const resultado = funcao();
    if (resultado === false) return false;
    ultimoDesfazer = { descricao: descricao, servicos: antes };
    salvar();
    return resultado === undefined ? true : resultado;
  }

  function desfazer() {
    if (!ultimoDesfazer) return false;
    estado.servicos = ultimoDesfazer.servicos;
    if (ultimoDesfazer.perfil) estado.perfil = ultimoDesfazer.perfil;
    ultimoDesfazer = null;
    salvar();
    return true;
  }

  function podeDesfazer() { return !!ultimoDesfazer; }
  function marcaDesfazer() { return ultimoDesfazer; }

  /* ---------- Consultas ---------- */

  function conviteDeVolta() {
    return T.buscar(estado.perfil.trabalho).revisao ? 'Oferecer revisão' : 'Chamar de volta';
  }

  function buscar(id) {
    return estado.servicos.find(function (s) { return s.id === id; }) || null;
  }

  function total(s) {
    return (s.itens || []).reduce(function (soma, i) { return soma + i.qtd * i.preco; }, 0);
  }

  function faltaReceber() {
    return estado.servicos.filter(function (s) { return s.etapa === 'feito'; })
      .reduce(function (soma, s) { return soma + total(s); }, 0);
  }

  function aFazer() {
    return estado.servicos.filter(function (s) { return s.etapa === 'aprovado'; })
      .sort(function (a, b) {
        if (a.dataMarcada && b.dataMarcada) return new Date(a.dataMarcada) - new Date(b.dataMarcada);
        if (a.dataMarcada) return -1;
        if (b.dataMarcada) return 1;
        return new Date(a.aprovadoEm || 0) - new Date(b.aprovadoEm || 0);
      });
  }

  function temExemplos() { return estado.servicos.some(function (s) { return s.exemplo; }); }

  function maisRecente(a, b) {
    if (!a) return b; if (!b) return a;
    return new Date(a) > new Date(b) ? a : b;
  }

  // O que este cartão pede hoje (ou null se nada).
  function atencao(s) {
    if (s.etapa === 'orcamento') {
      if (s.mudanca) {
        return { tipo: 'revisar', ordem: 2, icone: 'mudanca', botao: 'Revisar',
          texto: 'Pediu mudança: “' + s.mudanca.texto + '”' };
      }
      if (!s.enviadoEm) {
        return { tipo: 'enviar', ordem: 3, icone: 'enviar', botao: 'Enviar', mensagem: 'orcamento',
          texto: s.novaAprovacao ? 'Orçamento mudou depois de aprovado. Envie para aprovar de novo'
            : 'Orçamento ainda não enviado' };
      }
      const base = maisRecente(s.enviadoEm, s.lembreteEm);
      const dias = U.diasDesde(s.enviadoEm);
      if (U.diasDesde(base) >= 2) {
        return { tipo: 'chamar', ordem: 4, icone: 'whats', botao: 'Chamar de novo', mensagem: 'chamar',
          texto: 'Orçamento sem resposta há ' + U.plural(dias, 'dia', 'dias') };
      }
    }
    if (s.etapa === 'feito') {
      const base = maisRecente(s.feitoEm, s.cobradoEm);
      if (U.diasDesde(base) >= 2) {
        const dias = U.diasDesde(s.feitoEm);
        let t = 'Feito há ' + U.plural(dias, 'dia', 'dias') + ' e ainda não pagou';
        if (s.cobradoEm) t += ' (cobrado ' + U.textoQuando(s.cobradoEm) + ')';
        return { tipo: 'cobrar', ordem: 1, icone: 'dinheiro', botao: 'Cobrar', mensagem: 'cobrar', texto: t };
      }
    }
    if (s.etapa === 'pago') {
      const base = maisRecente(s.pagoEm, s.revisaoEm);
      if (base && U.mesesDesde(base) >= 6) {
        return { tipo: 'revisao', ordem: 5, icone: 'ferramenta', botao: conviteDeVolta(), mensagem: 'revisao',
          texto: 'Pago há ' + U.plural(U.mesesDesde(s.pagoEm), 'mês', 'meses') + '. Bom momento para ' +
            (T.buscar(estado.perfil.trabalho).revisao ? 'uma revisão' : 'chamar de volta') };
      }
    }
    return null;
  }

  function listaAtencao() {
    return estado.servicos.map(function (s) {
      const a = atencao(s);
      return a ? Object.assign({ servico: s }, a) : null;
    }).filter(Boolean).sort(function (a, b) {
      if (a.ordem !== b.ordem) return a.ordem - b.ordem;
      return total(b.servico) - total(a.servico);
    });
  }

  // Uma linha curta que diz em que pé está o serviço.
  function situacao(s) {
    switch (s.etapa) {
      case 'orcamento':
        if (s.mudanca) return 'Pediu mudança ' + U.textoQuando(s.mudanca.em);
        if (!s.enviadoEm) return s.novaAprovacao ? 'Mudou depois de aprovado · falta enviar' : 'Ainda não enviado';
        if (s.lembreteEm) return 'Sem resposta · chamado de novo ' + U.textoQuando(s.lembreteEm);
        return 'Enviado ' + U.textoQuando(s.enviadoEm) + ' · aguardando resposta';
      case 'aprovado':
        return s.dataMarcada ? 'Marcado para ' + U.diaEHora(s.dataMarcada) : 'Aprovado · falta marcar o dia';
      case 'feito':
        return 'Feito ' + U.textoQuando(s.feitoEm) + ' · falta receber';
      case 'pago':
        return 'Pago em ' + U.dataCurta(s.pagoEm) + (new Date(s.pagoEm).getFullYear() !== U.agora().getFullYear()
          ? '/' + new Date(s.pagoEm).getFullYear() : '');
    }
    return '';
  }

  /* ---------- Ações sobre um serviço ---------- */

  function registrar(s, textoHistorico) {
    s.historico.push({ em: U.agoraISO(), texto: textoHistorico });
    if (s.historico.length > 50) s.historico.shift();
  }

  function aprovar(id) {
    return mudar('Aprovado', function () {
      const s = buscar(id);
      if (!s || s.etapa !== 'orcamento') return false;
      s.etapa = 'aprovado';
      s.aprovadoEm = U.agoraISO();
      if (!s.enviadoEm) s.enviadoEm = s.aprovadoEm;
      s.mudanca = null;
      s.novaAprovacao = false;
      registrar(s, 'Cliente aprovou');
    });
  }

  function pedirMudanca(id, textoPedido) {
    const t = texto(textoPedido, LIMITE.texto);
    if (!t) return false;
    return mudar('Pedido de mudança', function () {
      const s = buscar(id);
      if (!s || s.etapa !== 'orcamento') return false;
      s.mudanca = { texto: t, em: U.agoraISO() };
      registrar(s, 'Cliente pediu mudança');
    });
  }

  function marcarDia(id, iso) {
    return mudar('Dia marcado', function () {
      const s = buscar(id);
      if (!s || s.etapa !== 'aprovado') return false;
      const mudou = !!s.dataMarcada;
      s.dataMarcada = iso;
      registrar(s, (mudou ? 'Dia mudado para ' : 'Dia marcado: ') + U.dataCurta(iso) + ' às ' + U.hora(iso));
    });
  }

  function marcarFeito(id) {
    return mudar('Marcado como feito', function () {
      const s = buscar(id);
      if (!s || s.etapa !== 'aprovado') return false;
      s.etapa = 'feito';
      s.feitoEm = U.agoraISO();
      registrar(s, 'Serviço feito');
    });
  }

  function marcarPago(id) {
    return mudar('Pagamento recebido', function () {
      const s = buscar(id);
      if (!s || s.etapa !== 'feito') return false;
      s.etapa = 'pago';
      s.pagoEm = U.agoraISO();
      registrar(s, 'Pagamento recebido');
    });
  }

  // Volta uma etapa (para corrigir um toque errado).
  function voltarEtapa(id) {
    return mudar('Etapa voltou', function () {
      const s = buscar(id);
      if (!s) return false;
      const i = ETAPAS.indexOf(s.etapa);
      if (i <= 0) return false;
      if (s.etapa === 'pago') s.pagoEm = null;
      if (s.etapa === 'feito') s.feitoEm = null;
      if (s.etapa === 'aprovado') s.aprovadoEm = null;
      s.etapa = ETAPAS[i - 1];
      registrar(s, 'Voltou para ' + NOME_ETAPA[s.etapa]);
    });
  }

  const CAMPO_MENSAGEM = { orcamento: 'enviadoEm', chamar: 'lembreteEm', dia: 'avisoDiaEm', cobrar: 'cobradoEm', revisao: 'revisaoEm' };
  const TEXTO_MENSAGEM = {
    orcamento: 'Orçamento enviado pelo WhatsApp', chamar: 'Chamado de novo pelo WhatsApp',
    dia: 'Dia avisado pelo WhatsApp', cobrar: 'Cobrado pelo WhatsApp', revisao: 'Convite para voltar enviado pelo WhatsApp'
  };

  // Anota que a mensagem foi aberta no WhatsApp (para o "Hoje" saber).
  function registrarMensagem(id, tipo) {
    const campo = CAMPO_MENSAGEM[tipo];
    if (!campo) return false;
    return mudar(TEXTO_MENSAGEM[tipo], function () {
      const s = buscar(id);
      if (!s) return false;
      s[campo] = U.agoraISO();
      // Mandar o orçamento de novo responde ao pedido de mudança.
      if (tipo === 'orcamento') s.mudanca = null;
      registrar(s, TEXTO_MENSAGEM[tipo]);
    });
  }

  function excluir(id) {
    return mudar('Serviço excluído', function () {
      const antes = estado.servicos.length;
      estado.servicos = estado.servicos.filter(function (s) { return s.id !== id; });
      if (estado.servicos.length === antes) return false;
      if (estado.edicao && estado.edicao.servicoId === id) estado.edicao = null;
    });
  }

  // Só quando a pessoa pede para ver como o app fica cheio.
  function carregarExemplos() {
    return mudar('Exemplos colocados', function () {
      if (temExemplos()) return false;
      estado.servicos = exemplos().concat(estado.servicos);
    });
  }

  function apagarExemplos() {
    return mudar('Exemplos apagados', function () {
      const antes = estado.servicos.length;
      estado.servicos = estado.servicos.filter(function (s) { return !s.exemplo; });
      if (estado.servicos.length === antes) return false;
    });
  }

  /* ---------- Criar e editar a partir do rascunho ---------- */

  // Confere o rascunho. Devolve lista de problemas (vazia = tudo certo).
  function conferirItens(itens) {
    const problemas = [];
    if (!itens.length) problemas.push({ geral: 'Adicione pelo menos um item.' });
    itens.forEach(function (i) {
      const preco = U.lerValor(i.precoTexto);
      if (!String(i.descricao || '').trim()) problemas.push({ id: i.id, campo: 'descricao', texto: 'Escreva o que é este item.' });
      if (!(i.qtd > 0)) problemas.push({ id: i.id, campo: 'qtd', texto: 'A quantidade precisa ser 1 ou mais.' });
      if (preco === null) problemas.push({ id: i.id, campo: 'preco', texto: String(i.precoTexto || '').trim() ? 'Não entendi o valor. Use o formato 1.200,50.' : 'Coloque o preço deste item.' });
      else if (preco <= 0) problemas.push({ id: i.id, campo: 'preco', texto: 'O preço precisa ser maior que zero.' });
      else if (preco > PRECO_MAXIMO) problemas.push({ id: i.id, campo: 'preco', texto: 'Valor alto demais. Confira os números.' });
    });
    return problemas;
  }

  function itensDoRascunho(r) {
    return r.itens.map(function (i) {
      return { id: i.id, descricao: texto(i.descricao, LIMITE.descricao), qtd: i.qtd, preco: U.lerValor(i.precoTexto) };
    });
  }

  function tituloSugerido(itens) {
    const validos = itens.filter(function (i) { return String(i.descricao || '').trim(); });
    if (!validos.length) return '';
    const nomes = validos.slice(0, 2).map(function (i, n) {
      const d = i.descricao.trim();
      return n === 0 ? d : d.charAt(0).toLowerCase() + d.slice(1);
    });
    let t = nomes.join(' e ');
    if (validos.length > 2) t = nomes[0] + ', ' + nomes[1] + ' e mais';
    return t.slice(0, LIMITE.titulo);
  }

  function criarDoRascunho(r) {
    const novo = servicoBase({
      titulo: texto(r.titulo, LIMITE.titulo) || tituloSugerido(r.itens) || 'Serviço',
      cliente: { nome: texto(r.cliente.nome, LIMITE.nome), telefone: texto(r.cliente.telefone, LIMITE.telefone) },
      itens: itensDoRascunho(r),
      prazo: texto(r.prazo, LIMITE.prazo)
    });
    registrar(novo, 'Orçamento criado');
    mudar('Orçamento criado', function () { estado.servicos.unshift(novo); });
    return novo;
  }

  // Mudou algo que o cliente aprovou? (itens, valores ou prazo)
  function mudouCombinado(s, r) {
    const novos = itensDoRascunho(r);
    if (texto(r.prazo, LIMITE.prazo) !== s.prazo) return true;
    if (novos.length !== s.itens.length) return true;
    return novos.some(function (n, i) {
      const v = s.itens[i];
      return n.descricao !== v.descricao || n.qtd !== v.qtd || n.preco !== v.preco;
    });
  }

  // Salva a edição. Se mexeu no combinado de um serviço já aprovado,
  // ele volta para Orçamento e precisa de nova aprovação.
  function salvarEdicao(r) {
    let voltou = false;
    const ok = mudar('Orçamento alterado', function () {
      const s = buscar(r.servicoId);
      if (!s) return false;
      const mexeu = mudouCombinado(s, r);
      s.titulo = texto(r.titulo, LIMITE.titulo) || tituloSugerido(r.itens) || s.titulo;
      s.cliente = { nome: texto(r.cliente.nome, LIMITE.nome), telefone: texto(r.cliente.telefone, LIMITE.telefone) };
      if (mexeu) {
        s.itens = itensDoRascunho(r);
        s.prazo = texto(r.prazo, LIMITE.prazo);
        s.versao += 1;
        s.mudanca = null;
        if (s.etapa !== 'orcamento') {
          voltou = true;
          s.etapa = 'orcamento';
          s.novaAprovacao = true;
          s.aprovadoEm = null; s.feitoEm = null; s.pagoEm = null;
        }
        s.enviadoEm = null; s.lembreteEm = null;
        registrar(s, voltou ? 'Orçamento mudou depois de aprovado: precisa de nova aprovação' : 'Orçamento alterado');
      } else {
        registrar(s, 'Dados do cliente ou nome do serviço alterados');
      }
    });
    return ok ? { voltouParaOrcamento: voltou } : false;
  }

  /* ---------- Rascunhos (não entram no desfazer) ---------- */

  function rascunhoVazio(servico) {
    if (servico) {
      return {
        servicoId: servico.id, passo: 1,
        cliente: { nome: servico.cliente.nome, telefone: servico.cliente.telefone },
        itens: servico.itens.map(function (i) {
          return { id: i.id, descricao: i.descricao, qtd: i.qtd, precoTexto: U.valorParaCampo(i.preco) };
        }),
        titulo: servico.titulo, tituloMexido: true, prazo: servico.prazo
      };
    }
    return { servicoId: null, passo: 1, cliente: { nome: '', telefone: '' }, itens: [], titulo: '', tituloMexido: false, prazo: '' };
  }

  function rascunhoTemConteudo(r) {
    return !!(r && (r.cliente.nome || r.cliente.telefone || r.itens.length));
  }

  function guardarRascunho() { salvar(true); }

  /* ---------- Perfil e preferências ---------- */

  function salvarPerfil(campo, valor) {
    if (['nome', 'telefone', 'pix'].indexOf(campo) < 0) return;
    estado.perfil[campo] = texto(valor, LIMITE[campo] || LIMITE.nome);
    salvar(true);
  }

  function salvarTabela(tabela) {
    estado.perfil.tabela = limparTabela(tabela, estado.perfil.trabalho);
    salvar(true);
  }

  // Devolve true se os atalhos também foram trocados.
  function mudarTrabalho(trabalho) {
    const trocou = aplicarTrabalho(estado.perfil, trabalho);
    salvar(true);
    return trocou;
  }

  // Guarda a escolha feita ao criar a conta.
  function iniciarConta(contaId, trabalho) {
    try { localStorage.setItem(chaveDaConta(contaId), JSON.stringify(estadoVazio(trabalho))); } catch (e) { /* fica o padrão */ }
  }

  function mudarTema(tema) {
    estado.tema = ['claro', 'escuro', 'auto'].indexOf(tema) >= 0 ? tema : 'auto';
    salvar();
  }

  /* ---------- Cópia de segurança ---------- */

  function exportar() {
    return JSON.stringify({
      app: 'Revo', versao: 1, exportadoEm: U.agoraISO(),
      perfil: estado.perfil, servicos: estado.servicos, tema: estado.tema
    }, null, 2);
  }

  function lerCopia(textoArquivo) {
    let bruto;
    try { bruto = JSON.parse(textoArquivo); } catch (e) {
      return { erro: 'Este arquivo não é uma cópia do Revo. Escolha o arquivo .json que você baixou pelo app.' };
    }
    if (!bruto || typeof bruto !== 'object' || ['Revo', 'Recebo', 'Combinado'].indexOf(bruto.app) < 0 || !Array.isArray(bruto.servicos)) {
      return { erro: 'Este arquivo não é uma cópia do Revo. Escolha o arquivo .json que você baixou pelo app.' };
    }
    const novo = limparEstado(bruto);
    if (!novo) return { erro: 'Não consegui ler a cópia. O arquivo pode estar danificado.' };
    const descartados = bruto.servicos.length - novo.servicos.length;
    return { estado: novo, descartados: descartados };
  }

  function aplicarCopia(novo) {
    const antes = { descricao: 'Cópia restaurada', servicos: U.copiar(estado.servicos), perfil: U.copiar(estado.perfil) };
    estado.perfil = novo.perfil;
    estado.servicos = novo.servicos;
    estado.tema = novo.tema;
    estado.rascunho = null;
    estado.edicao = null;
    ultimoDesfazer = antes;
    salvar();
  }

  window.Dados = {
    ETAPAS: ETAPAS, NOME_ETAPA: NOME_ETAPA, LIMITE: LIMITE, QTD_MAXIMA: QTD_MAXIMA,
    get estado() { return estado; },
    get erroAoSalvar() { return erroAoSalvar; },
    get avisoDadosQuebrados() { return avisoDadosQuebrados; },
    fecharAvisoDadosQuebrados: function () { avisoDadosQuebrados = false; },
    carregar: carregar, semConta: semConta, salvar: salvar, aoMudar: aoMudar,
    dadosAntigos: dadosAntigos, trazerDadosAntigos: trazerDadosAntigos, iniciarConta: iniciarConta, mudarTrabalho: mudarTrabalho, conviteDeVolta: conviteDeVolta, carregarExemplos: carregarExemplos,
    desfazer: desfazer, podeDesfazer: podeDesfazer, marcaDesfazer: marcaDesfazer,
    buscar: buscar, total: total, faltaReceber: faltaReceber, aFazer: aFazer, temExemplos: temExemplos,
    atencao: atencao, listaAtencao: listaAtencao, situacao: situacao,
    aprovar: aprovar, pedirMudanca: pedirMudanca, marcarDia: marcarDia, marcarFeito: marcarFeito,
    marcarPago: marcarPago, voltarEtapa: voltarEtapa, registrarMensagem: registrarMensagem,
    excluir: excluir, apagarExemplos: apagarExemplos,
    conferirItens: conferirItens, tituloSugerido: tituloSugerido, criarDoRascunho: criarDoRascunho,
    mudouCombinado: mudouCombinado, salvarEdicao: salvarEdicao,
    rascunhoVazio: rascunhoVazio, rascunhoTemConteudo: rascunhoTemConteudo, guardarRascunho: guardarRascunho,
    salvarPerfil: salvarPerfil, salvarTabela: salvarTabela, mudarTema: mudarTema,
    exportar: exportar, lerCopia: lerCopia, aplicarCopia: aplicarCopia
  };
})();
