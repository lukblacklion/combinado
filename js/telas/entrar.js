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

  const valor = function (campo) { return campo.querySelector('input').value; };

  function moldura(titulo, texto) {
    const filhos = Array.prototype.slice.call(arguments, 2);
    return h('section', { class: 'tela tela-entrar' },
      h('div', { class: 'entrar-marca' },
        h('span', { class: 'cliente-avatar', 'aria-hidden': 'true' }, ic('raio')),
        h('span', null, 'Combinado')),
      h('h1', { class: 'titulo-tela' }, titulo),
      texto ? h('p', { class: 'texto-explica' }, texto) : null,
      filhos);
  }

  const notaAparelho = function () {
    return h('p', { class: 'nota' }, ic('info'),
      'A conta fica só neste aparelho e neste navegador. Ela separa os dados de cada pessoa, mas não é um cofre.');
  };

  // Formulário com botão que espera a conta ser conferida.
  function formulario(rotuloBotao, enviar, campos) {
    const erro = h('p', { class: 'erro erro-form', role: 'alert' });
    const botao = h('button', { class: 'botao botao-principal botao-bloco', type: 'submit' }, rotuloBotao);
    const form = h('form', { novalidate: true, onsubmit: function (ev) {
      ev.preventDefault();
      if (botao.disabled) return;
      erro.textContent = '';
      botao.disabled = true;
      Promise.resolve(enviar(erro)).catch(function () {
        erro.textContent = 'Algo deu errado. Feche o app, abra de novo e tente outra vez.';
      }).then(function () { botao.disabled = false; });
    } }, campos, erro, botao);
    form.addEventListener('input', function () { erro.textContent = ''; });
    return form;
  }

  /* ---------- Entrar ---------- */

  function telaEntrar() {
    const usuario = campoUsuario();
    const senha = campoSenha('conta-senha', 'Senha', 'current-password');
    return moldura('Entrar', null,
      formulario('Entrar', async function (erro) {
        if (!valor(usuario).trim() || !valor(senha)) { erro.textContent = 'Preencha o usuário e a senha.'; return; }
        const r = await A.entrar(valor(usuario), valor(senha));
        if (r.erro) { erro.textContent = r.erro; return; }
        abrirApp(r.conta);
      }, [usuario, senha, mostrarSenhas([senha])]),
      h('div', { class: 'acoes-coluna' },
        h('a', { class: 'botao botao-secundario botao-bloco', href: '#/entrar/criar' }, 'Criar conta nova'),
        h('a', { class: 'botao botao-texto botao-bloco', href: '#/entrar/esqueci' }, 'Esqueci a senha')),
      notaAparelho());
  }

  /* ---------- Criar conta ---------- */

  function telaCriar() {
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
      formulario('Criar conta', async function (erro) {
        C.mostrarErro(usuario, A.problemaNoUsuario(valor(usuario)));
        C.mostrarErro(senha, A.problemaNaSenha(valor(senha)));
        C.mostrarErro(repetir, valor(repetir) !== valor(senha) ? 'As duas senhas estão diferentes. Digite de novo.' : '');
        const primeiro = [usuario, senha, repetir].find(function (c) { return c.querySelector('[aria-invalid="true"]'); });
        if (primeiro) { primeiro.querySelector('input').focus(); return; }
        const r = await A.criar(valor(usuario), valor(senha));
        if (r.erro) { erro.textContent = r.erro; return; }
        if (trazer && trazer.checked) D.trazerDadosAntigos(r.conta.id);
        pendente = r;
        window.App.render();
        window.scrollTo(0, 0);
      }, [usuario, senha, repetir, mostrarSenhas([senha, repetir]), blocoAntigos]),
      A.existeAlguma() ? h('div', { class: 'acoes-coluna' },
        h('a', { class: 'botao botao-texto botao-bloco', href: '#/entrar' }, 'Já tenho conta')) : null,
      notaAparelho());
  }

  /* ---------- Esqueci a senha ---------- */

  function telaEsqueci() {
    const usuario = campoUsuario();
    const codigo = C.campo({ id: 'conta-codigo', rotulo: 'Código de recuperação', dica: 'Aquele de 8 letras e números que você anotou.',
      atributos: { autocomplete: 'off', maxlength: 12, autocapitalize: 'characters', spellcheck: 'false', placeholder: 'XXXX-XXXX' } });
    const senha = campoSenha('conta-senha', 'Senha nova', 'new-password', 'Pelo menos ' + A.SENHA_MINIMA + ' letras ou números.');

    return moldura('Esqueci a senha', null,
      formulario('Trocar a senha', async function (erro) {
        if (!valor(usuario).trim() || !valor(codigo).trim()) { erro.textContent = 'Preencha o usuário e o código.'; return; }
        const r = await A.recuperar(valor(usuario), valor(codigo), valor(senha));
        if (r.erro) { erro.textContent = r.erro; return; }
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
    if (rota.id === 'criar' || !A.existeAlguma()) return telaCriar();
    if (rota.id === 'esqueci') return telaEsqueci();
    return telaEntrar();
  };

  window.App.caixaCodigo = caixaCodigo;
})();
