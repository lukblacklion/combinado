/* Contas de acesso, guardadas só neste aparelho (não existe servidor).
   Servem para separar os dados de cada pessoa. NÃO são uma proteção forte:
   quem entende de computador e tem o aparelho na mão consegue ler os dados.
   A senha e o código de recuperação nunca são guardados: só um "resumo"
   deles (PBKDF2), que não dá para ler de volta. */
(function () {
  'use strict';
  const U = window.Util;

  const CHAVE_CONTAS = 'combinado:contas:v1';
  const CHAVE_SESSAO = 'combinado:sessao:v1';
  const ITERACOES = 150000;
  const SENHA_MINIMA = 6;
  const USUARIO_MAXIMO = 40;
  const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sem 0/O e 1/I/L, para não confundir

  const SEM_SUPORTE = 'Este navegador é antigo demais para o app. Use o Chrome, Edge, Firefox ou Safari atualizado.';
  const SEM_ESPACO = 'Não consegui salvar neste navegador. Saia do modo anônimo ou libere espaço e tente de novo.';

  function disponivel() {
    return !!(window.crypto && window.crypto.getRandomValues && window.TextEncoder);
  }

  /* ---------- Guardar e ler ---------- */

  function lerContas() {
    let bruto = null;
    try {
      bruto = localStorage.getItem(CHAVE_CONTAS);
      const lido = bruto ? JSON.parse(bruto) : null;
      return lido && Array.isArray(lido.contas)
        ? lido.contas.filter(function (c) { return c && c.id && c.chave && c.sal && c.resumo; }) : [];
    } catch (e) {
      // Lista estragada: guarda uma cópia antes de qualquer coisa.
      try { if (bruto) localStorage.setItem(CHAVE_CONTAS + ':recuperar', bruto); } catch (e2) { /* sem espaço */ }
      return [];
    }
  }

  function gravarContas(contas) {
    localStorage.setItem(CHAVE_CONTAS, JSON.stringify({ versao: 1, contas: contas }));
  }

  /* ---------- Apoio ---------- */

  // "João " e "joao" são o mesmo usuário. Celular vale com ou sem pontuação.
  function chaveDoUsuario(usuario) {
    const t = String(usuario || '').trim();
    if (/^[\d\s()+.-]+$/.test(t) && U.soDigitos(t).length >= 8) return U.telefoneNacional(t);
    return U.normalizar(t).replace(/\s+/g, ' ');
  }

  function emHex(bytes) {
    return Array.from(bytes).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }

  function deHex(texto) {
    return new Uint8Array((String(texto).match(/../g) || []).map(function (p) { return parseInt(p, 16); }));
  }

  function aleatorio(n) { return window.crypto.getRandomValues(new Uint8Array(n)); }

  async function resumir(segredo, sal) {
    const bytes = new TextEncoder().encode(String(segredo).normalize('NFC'));
    if (window.crypto.subtle) {
      try {
        const base = await window.crypto.subtle.importKey('raw', bytes, 'PBKDF2', false, ['deriveBits']);
        const bits = await window.crypto.subtle.deriveBits(
          { name: 'PBKDF2', hash: 'SHA-256', salt: deHex(sal), iterations: ITERACOES }, base, 256);
        return emHex(new Uint8Array(bits));
      } catch (e) { /* o navegador recusou: usa o nosso, que dá o mesmo resultado */ }
    }
    // Dá tempo de o botão mudar antes de a conta ocupar a tela.
    await new Promise(function (ok) { setTimeout(ok, 30); });
    return emHex(window.Resumo.pbkdf2(bytes, deHex(sal), ITERACOES));
  }

  function novoCodigo() {
    const c = Array.from(aleatorio(8)).map(function (n) { return ALFABETO[n % ALFABETO.length]; }).join('');
    return c.slice(0, 4) + '-' + c.slice(4);
  }

  function limparCodigo(codigo) { return String(codigo || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }

  /* ---------- Sessão ---------- */

  function atual() {
    let id = null;
    try { id = localStorage.getItem(CHAVE_SESSAO); } catch (e) { return null; }
    if (!id) return null;
    return lerContas().find(function (c) { return c.id === id; }) || null;
  }

  function iniciarSessao(id) { localStorage.setItem(CHAVE_SESSAO, id); }

  function sair() {
    try { localStorage.removeItem(CHAVE_SESSAO); } catch (e) { /* nada a fazer */ }
  }

  function existeAlguma() { return lerContas().length > 0; }

  // Entrou ou saiu em outra aba: esta aba recomeça do zero.
  window.addEventListener('storage', function (ev) {
    if (ev.key === CHAVE_SESSAO) window.location.reload();
  });

  /* ---------- Criar, entrar e recuperar ---------- */

  function problemaNoUsuario(usuario) {
    const t = String(usuario || '').trim();
    if (!t) return 'Escolha um nome de usuário.';
    if (t.length < 3) return 'O usuário precisa ter pelo menos 3 letras ou números.';
    if (t.length > USUARIO_MAXIMO) return 'Usuário grande demais. Use até ' + USUARIO_MAXIMO + ' letras.';
    return '';
  }

  function problemaNaSenha(senha) {
    if (!senha) return 'Escolha uma senha.';
    if (String(senha).length < SENHA_MINIMA) return 'A senha precisa ter pelo menos ' + SENHA_MINIMA + ' letras ou números.';
    return '';
  }

  function usuarioExiste(usuario) {
    const chave = chaveDoUsuario(usuario);
    return lerContas().some(function (c) { return c.chave === chave; });
  }

  // Cria a conta, mas ainda não entra: antes a pessoa anota o código.
  async function criar(usuario, senha) {
    if (!disponivel()) return { erro: SEM_SUPORTE };
    const problema = problemaNoUsuario(usuario) || problemaNaSenha(senha);
    if (problema) return { erro: problema };
    if (usuarioExiste(usuario)) return { erro: 'Esse usuário já existe neste aparelho. Entre com ele ou escolha outro.' };
    const codigo = novoCodigo();
    const sal = emHex(aleatorio(16));
    const salCodigo = emHex(aleatorio(16));
    const conta = {
      id: U.novoId(), usuario: String(usuario).trim(), chave: chaveDoUsuario(usuario),
      sal: sal, resumo: await resumir(senha, sal),
      salCodigo: salCodigo, resumoCodigo: await resumir(limparCodigo(codigo), salCodigo),
      criadaEm: U.agoraISO()
    };
    try {
      const contas = lerContas();
      contas.push(conta);
      gravarContas(contas);
    } catch (e) { return { erro: SEM_ESPACO }; }
    return { conta: conta, codigo: codigo };
  }

  async function entrar(usuario, senha) {
    if (!disponivel()) return { erro: SEM_SUPORTE };
    const chave = chaveDoUsuario(usuario);
    const conta = lerContas().find(function (c) { return c.chave === chave; });
    if (!conta || (await resumir(senha, conta.sal)) !== conta.resumo) {
      return { erro: 'Usuário ou senha não conferem. Tente de novo ou toque em “Esqueci a senha”.' };
    }
    try { iniciarSessao(conta.id); } catch (e) { return { erro: SEM_ESPACO }; }
    return { conta: conta };
  }

  // Troca a senha usando o código anotado. Gera um código novo.
  async function recuperar(usuario, codigo, novaSenha) {
    if (!disponivel()) return { erro: SEM_SUPORTE };
    const problema = problemaNaSenha(novaSenha);
    if (problema) return { erro: problema };
    const chave = chaveDoUsuario(usuario);
    const contas = lerContas();
    const conta = contas.find(function (c) { return c.chave === chave; });
    if (!conta || !conta.salCodigo || (await resumir(limparCodigo(codigo), conta.salCodigo)) !== conta.resumoCodigo) {
      return { erro: 'Usuário ou código não conferem. Confira o que você anotou.' };
    }
    const novo = novoCodigo();
    conta.sal = emHex(aleatorio(16));
    conta.resumo = await resumir(novaSenha, conta.sal);
    conta.salCodigo = emHex(aleatorio(16));
    conta.resumoCodigo = await resumir(limparCodigo(novo), conta.salCodigo);
    try { gravarContas(contas); } catch (e) { return { erro: SEM_ESPACO }; }
    return { conta: conta, codigo: novo };
  }

  // Para quem está dentro e perdeu o papel. Pede a senha de novo.
  async function outroCodigo(senha) {
    if (!disponivel()) return { erro: SEM_SUPORTE };
    const eu = atual();
    const contas = lerContas();
    const conta = eu && contas.find(function (c) { return c.id === eu.id; });
    if (!conta || (await resumir(senha, conta.sal)) !== conta.resumo) return { erro: 'Senha não confere. Tente de novo.' };
    const novo = novoCodigo();
    conta.salCodigo = emHex(aleatorio(16));
    conta.resumoCodigo = await resumir(limparCodigo(novo), conta.salCodigo);
    try { gravarContas(contas); } catch (e) { return { erro: SEM_ESPACO }; }
    return { codigo: novo };
  }

  window.Contas = {
    SENHA_MINIMA: SENHA_MINIMA, USUARIO_MAXIMO: USUARIO_MAXIMO,
    atual: atual, existeAlguma: existeAlguma, iniciarSessao: iniciarSessao, sair: sair,
    problemaNoUsuario: problemaNoUsuario, problemaNaSenha: problemaNaSenha,
    criar: criar, entrar: entrar, recuperar: recuperar, outroCodigo: outroCodigo
  };
})();
