/* Ajudantes usados em todo o app.
   Regra de ouro: tudo o que o usuário digita vira TEXTO (textContent),
   nunca HTML. Por isso as telas montam elementos com h(). */
(function () {
  'use strict';

  /* ---------- Montar elementos com segurança ---------- */

  // h('button', { class: 'botao', onclick: fn }, 'Texto', outroElemento)
  function h(tag, attrs) {
    const el = document.createElement(tag);
    if (attrs) {
      for (const chave of Object.keys(attrs)) {
        const valor = attrs[chave];
        if (valor === null || valor === undefined || valor === false) continue;
        if (chave === 'class') el.className = valor;
        else if (chave.startsWith('on') && typeof valor === 'function') {
          el.addEventListener(chave.slice(2), valor);
        } else if (chave === 'value') el.value = valor;
        else if (chave === 'checked' || chave === 'disabled' || chave === 'hidden' || chave === 'selected') {
          el[chave] = !!valor;
          if (chave !== 'checked' && chave !== 'selected') el.setAttribute(chave, '');
        } else if (chave === 'html') {
          throw new Error('Não use html em h(): use texto.');
        } else el.setAttribute(chave, valor === true ? '' : String(valor));
      }
    }
    for (let i = 2; i < arguments.length; i++) acrescentar(el, arguments[i]);
    return el;
  }

  function acrescentar(el, filho) {
    if (filho === null || filho === undefined || filho === false || filho === true) return;
    if (Array.isArray(filho)) { filho.forEach(function (f) { acrescentar(el, f); }); return; }
    if (filho instanceof Node) { el.appendChild(filho); return; }
    el.appendChild(document.createTextNode(String(filho)));
  }

  function limpar(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }

  /* ---------- Dinheiro (sempre em centavos inteiros) ---------- */

  const formatoReal = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const formatoNumero = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // 120050 -> "R$ 1.200,50" (o espaço depois de R$ não quebra linha)
  function dinheiro(centavos) {
    return formatoReal.format((centavos || 0) / 100);
  }

  // 120050 -> "1.200,50" (para colocar dentro de um campo)
  function valorParaCampo(centavos) {
    if (!centavos) return '';
    return formatoNumero.format(centavos / 100);
  }

  // Lê o que a pessoa digitou. Aceita "1.200,50", "1200,5", "R$ 80", "80",
  // "1200.50" e "1.200". Devolve centavos (inteiro) ou null se não entendeu.
  function lerValor(texto) {
    if (texto === null || texto === undefined) return null;
    let t = String(texto).trim().replace(/^R\$\s*/i, '').replace(/\s/g, '');
    if (!t) return null;
    if (!/^[0-9.,]+$/.test(t)) return null;
    if (t.indexOf(',') >= 0) {
      // Vírgula é o separador dos centavos; pontos são de milhar.
      const partes = t.split(',');
      if (partes.length !== 2) return null;
      const inteiro = partes[0];
      const centavos = partes[1];
      if (!/^\d{0,2}$/.test(centavos)) return null;
      if (inteiro.indexOf('.') >= 0 && !/^\d{1,3}(\.\d{3})+$/.test(inteiro)) return null;
      t = inteiro.replace(/\./g, '') + '.' + centavos;
    } else if (t.indexOf('.') >= 0) {
      if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, ''); // 1.200 = mil e duzentos
      else if (!/^\d+\.\d{1,2}$/.test(t)) return null; // 1200.50 também vale
    }
    if (t === '.' || t === '') return null;
    const numero = Number(t);
    if (!isFinite(numero)) return null;
    return Math.round(numero * 100);
  }

  /* ---------- Datas ---------- */

  const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  const DIAS_CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho',
    'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

  function agora() { return new Date(); }
  function agoraISO() { return agora().toISOString(); }

  function inicioDoDia(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }

  // Dias de calendário entre a data e hoje (ontem = 1, anteontem = 2).
  function diasDesde(iso) {
    if (!iso) return 0;
    const d = new Date(iso);
    if (isNaN(d)) return 0;
    return Math.round((inicioDoDia(agora()) - inicioDoDia(d)) / 86400000);
  }

  function mesesDesde(iso) {
    if (!iso) return 0;
    const d = new Date(iso);
    const a = agora();
    let meses = (a.getFullYear() - d.getFullYear()) * 12 + (a.getMonth() - d.getMonth());
    if (a.getDate() < d.getDate()) meses -= 1;
    return Math.max(0, meses);
  }

  function doisDigitos(n) { return String(n).padStart(2, '0'); }

  function dataCurta(iso) {
    const d = new Date(iso);
    return doisDigitos(d.getDate()) + '/' + doisDigitos(d.getMonth() + 1);
  }

  function hora(iso) {
    const d = new Date(iso);
    return doisDigitos(d.getHours()) + ':' + doisDigitos(d.getMinutes());
  }

  // "há 3 dias", "hoje", "ontem"
  function textoQuando(iso) {
    const dias = diasDesde(iso);
    if (dias <= 0) return 'hoje';
    if (dias === 1) return 'ontem';
    if (dias < 30) return 'há ' + dias + ' dias';
    const meses = mesesDesde(iso);
    if (meses < 1) return 'há ' + dias + ' dias';
    if (meses === 1) return 'há 1 mês';
    if (meses < 12) return 'há ' + meses + ' meses';
    const anos = Math.floor(meses / 12);
    return anos === 1 ? 'há 1 ano' : 'há ' + anos + ' anos';
  }

  // "hoje", "amanhã", "sex, 27/12"
  function diaRelativo(iso) {
    const dias = -diasDesde(iso);
    if (dias === 0) return 'hoje';
    if (dias === 1) return 'amanhã';
    if (dias === -1) return 'ontem';
    const d = new Date(iso);
    return DIAS_CURTOS[d.getDay()] + ', ' + dataCurta(iso);
  }

  // "sex, 27/12 às 14:00" ou "hoje às 14:00"
  function diaEHora(iso) { return diaRelativo(iso) + ' às ' + hora(iso); }

  // "sexta-feira, 27 de dezembro, às 14:00" (para mensagens)
  function dataLonga(iso, comHora) {
    const d = new Date(iso);
    let t = DIAS[d.getDay()] + ', ' + d.getDate() + ' de ' + MESES[d.getMonth()];
    if (comHora !== false) t += ', às ' + hora(iso);
    return t;
  }

  function mesEAno(iso) {
    const d = new Date(iso);
    return MESES[d.getMonth()] + ' de ' + d.getFullYear();
  }

  // Data para <input type="date"> no fuso local: "2026-12-27"
  function paraCampoData(d) {
    return d.getFullYear() + '-' + doisDigitos(d.getMonth() + 1) + '-' + doisDigitos(d.getDate());
  }

  /* ---------- Telefone ---------- */

  function soDigitos(t) { return String(t || '').replace(/\D/g, ''); }

  // Tira o 55 do Brasil, se a pessoa colou com ele.
  function telefoneNacional(t) {
    let d = soDigitos(t);
    if ((d.length === 12 || d.length === 13) && d.startsWith('55')) d = d.slice(2);
    if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
    return d;
  }

  function telefoneValido(t) {
    const d = telefoneNacional(t);
    return d.length === 10 || d.length === 11;
  }

  // "11988880001" -> "(11) 98888-0001"
  function formatarTelefone(t) {
    const d = telefoneNacional(t);
    if (d.length === 11) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
    if (d.length === 10) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6);
    return String(t || '').trim();
  }

  // Número no formato do WhatsApp: "5511988880001", ou "" se não der.
  function telefoneWhats(t) {
    if (!telefoneValido(t)) return '';
    return '55' + telefoneNacional(t);
  }

  /* ---------- Outros ---------- */

  function novoId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  // iPhone ou iPad (o iPad novo se apresenta como computador).
  function ehIphone() {
    const n = window.navigator;
    return /iPhone|iPad|iPod/.test(n.userAgent) || (n.platform === 'MacIntel' && n.maxTouchPoints > 1);
  }

  // Aberto pelo ícone da tela inicial.
  function abertoPeloIcone() {
    return window.navigator.standalone === true ||
      !!(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  }

  function copiar(obj) { return JSON.parse(JSON.stringify(obj)); }

  function plural(n, um, varios) { return n + ' ' + (n === 1 ? um : varios); }

  // Como chamar a pessoa nas mensagens: "Dona Marta", "Juliana", "Seu Antônio".
  function primeiroNome(nome) {
    let t = String(nome || '').trim();
    if (!t) return '';
    // "Padaria Pão Quente (Seu Antônio)": quem atende é o que está entre parênteses.
    const entreParenteses = t.match(/\(([^()]+)\)\s*$/);
    if (entreParenteses && entreParenteses[1].trim()) t = entreParenteses[1].trim();
    const partes = t.split(/\s+/);
    // Nome de empresa fica inteiro ("Olá, Padaria Pão Quente").
    const lugares = ['padaria', 'mercado', 'mercearia', 'loja', 'condominio', 'edificio', 'escola', 'igreja', 'bar',
      'restaurante', 'lanchonete', 'pizzaria', 'oficina', 'salao', 'clinica', 'farmacia', 'academia', 'hotel', 'pousada', 'empresa'];
    if (lugares.indexOf(normalizar(partes[0])) >= 0) return t;
    const tratamentos = ['dona', 'seu', 'sr', 'sr.', 'sra', 'sra.', 'dr', 'dr.', 'dra', 'dra.'];
    if (partes.length > 1 && tratamentos.indexOf(partes[0].toLowerCase()) >= 0) {
      return partes[0] + ' ' + partes[1];
    }
    return partes[0];
  }

  function normalizar(t) {
    return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  window.Util = {
    h: h, limpar: limpar,
    dinheiro: dinheiro, valorParaCampo: valorParaCampo, lerValor: lerValor,
    agora: agora, agoraISO: agoraISO, diasDesde: diasDesde, mesesDesde: mesesDesde,
    dataCurta: dataCurta, hora: hora, textoQuando: textoQuando, diaRelativo: diaRelativo,
    diaEHora: diaEHora, dataLonga: dataLonga, mesEAno: mesEAno, paraCampoData: paraCampoData,
    soDigitos: soDigitos, telefoneValido: telefoneValido, formatarTelefone: formatarTelefone,
    telefoneWhats: telefoneWhats, telefoneNacional: telefoneNacional,
    ehIphone: ehIphone, abertoPeloIcone: abertoPeloIcone,
    novoId: novoId, copiar: copiar, plural: plural, primeiroNome: primeiroNome, normalizar: normalizar
  };
})();
