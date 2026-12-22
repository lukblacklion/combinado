/* Telas de acesso: entrar, criar conta e "esqueci a senha". */
(function () {
  'use strict';
  const U = window.Util;
  const h = U.h;
  const D = window.Dados;
  const C = window.Comp;
  const A = window.Contas;
  const ic = function (n) { return window.icone(n); };

  // Conta recém-criada (ou com senha nova) esperando a pessoa anotar o código.
  let pendente = null;

  // Entra e recarrega a página: nada de uma conta sobra para a outra.
  function abrirApp(conta) {
    A.iniciarSessao(conta.id);
    window.history.replaceState(null, '', '#/hoje');
    window.location.reload();
  }

  function campoSenha(id, rotulo, autocompletar, dica) {
    return C.campo({ id: id, rotulo: rotulo, tipo: 'password', dica: dica,
      atributos: { autocomplete: autocompletar, maxlength: 100, autocapitalize: 'off', spellcheck: 'false' } });
  }

  function mostrarSenhas(campos) {
    const caixa = h('input', { type: 'checkbox', onchange: function () {
      campos.forEach(function (c) { c.querySelector('input').type = caixa.checked ? 'text' : 'password'; });
    } });
    return h('label', { class: 'marcar' }, caixa, h('span', null, 'Mostrar a senha'));
  }

  function campoUsuario(dica) {
    return C.campo({ id: 'conta-usuario', rotulo: 'Usuário', dica: dica,
      atributos: { autocomplete: 'username', maxlength: A.USUARIO_MAXIMO, autocapitalize: 'off', spellcheck: 'false' } });
  }

  const valor = function (campo) { return campo.querySelector('.entrada').value; };

  function moldura(titulo, texto) {
    const filhos = Array.prototype.slice.call(arguments, 2);
    return h('section', { class: 'tela tela-entrar' },
      h('div', { class: 'entrar-marca' },
        h('span', { class: 'entrar-simbolo', 'aria-hidden': 'true' }, ic('marca')),
        h('span', null, 'Revo')),
      h('h1', { class: 'titulo-tela' }, titulo),
      texto ? h('p', { class: 'texto-explica' }, texto) : null,
      filhos);
  }

  const notaAparelho = function () {
    return h('p', { class: 'nota' }, ic('info'),
      'A conta fica só neste aparelho e neste navegador. Ela separa os dados de cada pessoa, mas não é um cofre.');
  };

  // No iPhone, o navegador e o ícone não dividem as contas: avisar antes.
  function avisoIphone() {
    if (!U.ehIphone() || U.abertoPeloIcone() || window.location.protocol.indexOf('http') !== 0) return null;
    return h('div', { class: 'faixa faixa-alerta aviso-iphone' }, ic('alerta'),
      h('p', null, h('strong', null, 'No iPhone, faça isto primeiro: '),
        'toque em compartilhar (ou ⋯) → Adicionar à Tela de Início e abra pelo ícone. O navegador e o ícone não dividem as contas.'));
  }

  function preenchido(entrada) {
    if (entrada.value.trim()) return true;
    // Senha preenchida pelo navegador pode ainda não aparecer no valor.
    try { return entrada.matches(':-webkit-autofill'); } catch (e) { return false; }
  }

  // Formulário com botão cinza até preencher tudo; espera a conta ser conferida.
  function formulario(rotuloBotao, enviar, campos) {
    const erro = h('p', { class: 'erro erro-form', role: 'alert' });
    const botao = h('button', { class: 'botao botao-principal botao-bloco', type: 'submit' }, rotuloBotao);
    let ocupado = false;
    const form = h('form', { novalidate: true, onsubmit: function (ev) {
      ev.preventDefault();
      if (ocupado || botao.disabled) return;
      erro.textContent = '';
      ocupado = botao.disabled = true;
      botao.classList.add('ocupado');
      botao.textContent = 'Conferindo…';
      Promise.resolve(enviar(erro, function () { window.App.tremer(form); })).catch(function () {
        erro.textContent = 'Algo deu errado. Feche o app, abra de novo e tente outra vez.';
      }).then(function () {
        ocupado = false;
        botao.classList.remove('ocupado');
        botao.textContent = rotuloBotao;
        atualizar();
      });
    } }, campos, erro, botao);
    function atualizar() {
      if (ocupado) return;
      botao.disabled = !Array.from(form.querySelectorAll('input:not([type="checkbox"]), select')).every(preenchido);
    }
    form.addEventListener('input', function () { erro.textContent = ''; atualizar(); });
    form.addEventListener('change', atualizar);
    form.addEventListener('animationstart', atualizar); // preenchimento automático
    atualizar();
    return form;
  }

  /* ---------- Entrar ---------- */

  function telaEntrar() {
    const usuario = campoUsuario();
    const senha = campoSenha('conta-senha', 'Senha', 'current-password');
    return moldura('Entrar', null,
      avisoIphone(),
      A.existeAlguma() ? null : h('p', { class: 'nota nota-alerta' }, ic('alerta'),
        'Ainda não há conta guardada aqui. A conta fica no aparelho e no navegador (ou ícone) onde foi criada. Se você baixou uma cópia dos dados, crie uma conta e restaure a cópia pelo Perfil.'),
      formulario('Entrar', async function (erro, tremer) {
        if (!valor(usuario).trim() || !valor(senha)) { erro.textContent = 'Preencha o usuário e a senha.'; return; }
        const r = await A.entrar(valor(usuario), valor(senha));
        if (r.erro) { erro.textContent = r.erro; tremer(); return; }
        abrirApp(r.conta);
      }, [usuario, senha, mostrarSenhas([senha])]),
      h('div', { class: 'acoes-coluna' },
        h('a', { class: 'botao botao-secundario botao-bloco', href: '#/entrar/criar' }, 'Criar conta nova'),
        h('a', { class: 'botao botao-texto botao-bloco', href: '#/entrar/esqueci' }, 'Esqueci a senha')),
      notaAparelho());
  }

  /* ---------- Criar conta ---------- */

  function telaCriar() {
    const trabalho = C.campo({ id: 'conta-trabalho', rotulo: 'Qual é o seu trabalho?',
      opcoes: [{ id: '', nome: 'Toque para escolher' }].concat(window.Trabalhos.lista) });
    const usuario = campoUsuario('Pode ser seu primeiro nome ou seu celular.');
    const senha = campoSenha('conta-senha', 'Senha', 'new-password', 'Pelo menos ' + A.SENHA_MINIMA + ' letras ou números.');
    const repetir = campoSenha('conta-repetir', 'Repita a senha', 'new-password');

    // Dados de antes do login: só vêm se a pessoa pedir.
    const antigos = D.dadosAntigos();
    const trazer = antigos ? h('input', { type: 'checkbox', id: 'trazer-antigos' }) : null;
    const blocoAntigos = antigos ? h('label', { class: 'marcar marcar-destaque' }, trazer,
      h('span', null, h('strong', null, 'Trazer o que já estava neste aparelho'),
        h('span', { class: 'marcar-detalhe' }, U.plural(antigos.servicos.length, 'serviço', 'serviços') + ' e os dados do perfil. Sem marcar, a conta começa vazia.'))) : null;

    return moldura('Criar conta', 'Sua conta começa vazia, pronta para os seus clientes.',
      avisoIphone(),
      h('div', { class: 'acoes-coluna entrar-atalho' },
        h('a', { class: 'botao botao-secundario botao-bloco', href: '#/entrar/conta' }, 'Já tenho conta: entrar')),
      formulario('Criar conta', async function (erro, tremer) {
        C.mostrarErro(trabalho, valor(trabalho) ? '' : 'Escolha o seu trabalho.');
        C.mostrarErro(usuario, A.problemaNoUsuario(valor(usuario)));
        C.mostrarErro(senha, A.problemaNaSenha(valor(senha)));
        C.mostrarErro(repetir, valor(repetir) !== valor(senha) ? 'As duas senhas estão diferentes. Digite de novo.' : '');
        const primeiro = [trabalho, usuario, senha, repetir].find(function (c) { return c.querySelector('[aria-invalid="true"]'); });
        if (primeiro) { primeiro.querySelector('.entrada').focus(); if (primeiro === senha || primeiro === repetir) tremer(); return; }
        const r = await A.criar(valor(usuario), valor(senha));
        if (r.erro) { erro.textContent = r.erro; return; }
        if (trazer && trazer.checked) D.trazerDadosAntigos(r.conta.id, valor(trabalho));
        else D.iniciarConta(r.conta.id, valor(trabalho));
        pendente = r;
        window.App.render();
        window.scrollTo(0, 0);
      }, [trabalho, usuario, senha, repetir, mostrarSenhas([senha, repetir]), blocoAntigos]),
      notaAparelho());
  }

  /* ---------- Esqueci a senha ---------- */

  function telaEsqueci() {
    const usuario = campoUsuario();
    const codigo = C.campo({ id: 'conta-codigo', rotulo: 'Código de recuperação', dica: 'Aquele de 8 letras e números que você anotou.',
      atributos: { autocomplete: 'off', maxlength: 12, autocapitalize: 'characters', spellcheck: 'false', placeholder: 'XXXX-XXXX' } });
    const senha = campoSenha('conta-senha', 'Senha nova', 'new-password', 'Pelo menos ' + A.SENHA_MINIMA + ' letras ou números.');

    return moldura('Esqueci a senha', null,
      formulario('Trocar a senha', async function (erro, tremer) {
        if (!valor(usuario).trim() || !valor(codigo).trim()) { erro.textContent = 'Preencha o usuário e o código.'; return; }
        const r = await A.recuperar(valor(usuario), valor(codigo), valor(senha));
        if (r.erro) { erro.textContent = r.erro; tremer(); return; }
        pendente = r;
        window.App.render();
        window.scrollTo(0, 0);
      }, [usuario, codigo, senha, mostrarSenhas([senha])]),
      h('div', { class: 'acoes-coluna' }, h('a', { class: 'botao botao-texto botao-bloco', href: '#/entrar' }, 'Voltar')),
      h('p', { class: 'nota' }, ic('info'),
        'Sem o código não há como trocar a senha: não existe servidor para mandar e-mail. Se você tem uma cópia dos dados (arquivo .json), crie outra conta e restaure a cópia pelo Perfil.'));
  }

  /* ---------- Código de recuperação ---------- */

  function caixaCodigo(codigo) {
    return h('p', { class: 'codigo', 'data-teste': 'codigo' }, codigo);
  }

  function telaCodigo() {
    return moldura('Anote este código', 'Se você esquecer a senha, ele é o único jeito de voltar. Escreva no caderno e guarde.',
      caixaCodigo(pendente.codigo),
      h('p', { class: 'nota nota-alerta' }, ic('alerta'), 'Ele aparece só agora.'),
      h('button', { class: 'botao botao-principal botao-bloco', type: 'button', onclick: function () {
        const conta = pendente.conta;
        pendente = null;
        abrirApp(conta);
      } }, 'Já anotei, entrar'));
  }

  window.App.telas.entrar = function (rota) {
    if (pendente) return telaCodigo();
    if (rota.id === 'esqueci') return telaEsqueci();
    if (rota.id === 'conta') return telaEntrar();
    if (rota.id === 'criar' || !A.existeAlguma()) return telaCriar();
    return telaEntrar();
  };

  window.App.caixaCodigo = caixaCodigo;
})();
