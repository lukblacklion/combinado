/* Perfil: seus dados, tabela de preços, aparência e cópia de segurança.
   Tudo é salvo sozinho enquanto você digita. */
(function () {
  'use strict';
  const U = window.Util;
  const h = U.h;
  const D = window.Dados;
  const C = window.Comp;
  const ic = function (n) { return window.icone(n); };

  /* ---------- Seus dados ---------- */

  function secaoDados() {
    const perfil = D.estado.perfil;
    const salvo = h('p', { class: 'salvo', role: 'status' });
    let timer = null;
    function avisarSalvo() {
      clearTimeout(timer);
      timer = setTimeout(function () {
        salvo.textContent = D.erroAoSalvar ? 'Não consegui salvar. Baixe uma cópia abaixo.' : '✓ Salvo';
        setTimeout(function () { salvo.textContent = ''; }, 2500);
      }, 500);
    }

    function campo(chave, rotulo, extra) {
      const c = C.campo(Object.assign({ id: 'perfil-' + chave, rotulo: rotulo, valor: perfil[chave] }, extra));
      const entrada = c.querySelector('input');
      entrada.addEventListener('input', function () { D.salvarPerfil(chave, entrada.value); C.mostrarErro(c, ''); avisarSalvo(); });
      if (chave === 'telefone') {
        entrada.addEventListener('blur', function () {
          if (!entrada.value.trim()) return;
          if (U.telefoneValido(entrada.value)) {
            entrada.value = U.formatarTelefone(entrada.value);
            D.salvarPerfil(chave, entrada.value);
          } else C.mostrarErro(c, 'Confira o número: DDD e telefone, como (11) 98888-7777.');
        });
      }
      return c;
    }

    const trabalho = C.campo({ id: 'perfil-trabalho', rotulo: 'Seu trabalho', valor: perfil.trabalho, opcoes: window.Trabalhos.lista });
    trabalho.querySelector('select').addEventListener('change', function (ev) {
      const trocou = D.mudarTrabalho(ev.target.value);
      window.App.render();
      window.App.avisar(trocou ? 'Atalhos trocados. Agora coloque os seus preços.' : 'Trabalho trocado. Sua tabela de preços continua como estava.');
    });

    return h('section', { class: 'secao', 'aria-labelledby': 'titulo-dados' },
      h('h2', { class: 'secao-titulo', id: 'titulo-dados' }, 'Seus dados'),
      h('p', { class: 'texto-explica' }, 'Aparecem nas mensagens do WhatsApp.'),
      trabalho,
      campo('nome', 'Seu nome', { atributos: { maxlength: D.LIMITE.nome, autocomplete: 'name', autocapitalize: 'words', placeholder: 'Ex.: João da Silva' } }),
      campo('telefone', 'Seu telefone', { tipo: 'tel', atributos: { maxlength: D.LIMITE.telefone, autocomplete: 'tel', inputmode: 'tel', placeholder: '(11) 98888-7777' } }),
      campo('pix', 'Sua chave Pix', { dica: 'Vai junto na mensagem de cobrança.',
        atributos: { maxlength: D.LIMITE.pix, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'CPF, celular ou e-mail' } }),
      salvo);
  }

  /* ---------- Tabela de preços ---------- */

  function secaoPrecos() {
    const linhas = D.estado.perfil.tabela.map(function (t) {
      return { id: t.id, nome: t.nome, precoTexto: U.valorParaCampo(t.preco), salvo: { id: t.id, nome: t.nome, preco: t.preco } };
    });
    const lista = h('ul', { class: 'tabela-precos' });
    const vazio = h('p', { class: 'texto-explica' }, 'Sua tabela está vazia. Adicione um serviço para ter atalhos no orçamento.');
    const salvo = h('p', { class: 'salvo', role: 'status' });
    let timer = null;

    // Só entra na tabela o que está certo; o resto fica na tela até corrigir.
    function guardar() {
      const tabela = linhas.map(function (l) {
        const preco = U.lerValor(l.precoTexto);
        if (l.nome.trim() && preco > 0) l.salvo = { id: l.id, nome: l.nome.trim(), preco: preco };
        else if (l.nome.trim() && !l.precoTexto.trim() && l.salvo && !l.salvo.preco) l.salvo = { id: l.id, nome: l.nome.trim(), preco: 0 };
        return l.salvo;
      }).filter(Boolean);
      D.salvarTabela(tabela);
      clearTimeout(timer);
      timer = setTimeout(function () {
        salvo.textContent = D.erroAoSalvar ? 'Não consegui salvar.' : '✓ Salvo';
        setTimeout(function () { salvo.textContent = ''; }, 2500);
      }, 600);
    }

    function desenhar() {
      U.limpar(lista);
      linhas.forEach(function (l, indice) { lista.appendChild(linha(l, indice)); });
      vazio.hidden = linhas.length > 0;
    }

    function linha(l, indice) {
      const nome = h('input', { class: 'entrada', type: 'text', id: 'preco-nome-' + l.id, value: l.nome,
        maxlength: D.LIMITE.descricao, placeholder: 'Ex.: ' + window.Trabalhos.buscar(D.estado.perfil.trabalho).atalhos[0][0], autocomplete: 'off', autocapitalize: 'sentences' });
      const preco = h('input', { class: 'entrada', type: 'text', id: 'preco-valor-' + l.id, value: l.precoTexto,
        inputmode: 'decimal', maxlength: 14, placeholder: '0,00', autocomplete: 'off' });
      const erro = h('p', { class: 'erro', 'aria-live': 'polite' });

      function conferir() {
        const v = U.lerValor(l.precoTexto);
        let t = '';
        if (!l.nome.trim()) t = 'Escreva o nome do serviço.';
        else if (v === null) t = l.precoTexto.trim() ? 'Não entendi o preço. Use o formato 1.200,50.' : 'Coloque o preço.';
        else if (v <= 0) t = 'O preço precisa ser maior que zero.';
        erro.textContent = t;
        nome.setAttribute('aria-invalid', String(!l.nome.trim()));
        preco.setAttribute('aria-invalid', String(!(v > 0)));
      }

      nome.addEventListener('input', function () { l.nome = nome.value; erro.textContent = ''; nome.removeAttribute('aria-invalid'); guardar(); });
      preco.addEventListener('input', function () { l.precoTexto = preco.value; erro.textContent = ''; preco.removeAttribute('aria-invalid'); guardar(); });
      preco.addEventListener('focus', function () { preco.select(); });
      preco.addEventListener('blur', function () {
        const v = U.lerValor(preco.value);
        if (v > 0) preco.value = l.precoTexto = U.valorParaCampo(v);
        conferir();
      });
      nome.addEventListener('blur', function () { if (l.nome.trim() || l.precoTexto.trim()) conferir(); });

      return h('li', { class: 'preco-linha' },
        h('div', { class: 'campo' }, h('label', { class: 'rotulo-pequeno', for: 'preco-nome-' + l.id }, 'Serviço'), nome),
        h('div', { class: 'campo' }, h('label', { class: 'rotulo-pequeno', for: 'preco-valor-' + l.id }, 'Preço (R$)'), preco),
        h('button', { class: 'botao-icone', type: 'button', 'aria-label': 'Remover ' + (l.nome || 'linha'), onclick: function () {
          linhas.splice(indice, 1);
          guardar(); desenhar();
          window.App.avisar('“' + (l.nome || 'Linha') + '” saiu da tabela.', { acao: function () {
            linhas.splice(indice, 0, l);
            guardar(); desenhar();
          } });
        } }, ic('lixo')),
        erro);
    }

    desenhar();

    return h('section', { class: 'secao', 'aria-labelledby': 'titulo-precos' },
      h('h2', { class: 'secao-titulo', id: 'titulo-precos' }, 'Sua tabela de preços'),
      h('p', { class: 'texto-explica' }, 'Viram os atalhos de um toque no novo orçamento. Coloque o seu preço em cada um.'),
      lista,
      vazio,
      h('button', { class: 'botao botao-secundario botao-bloco', type: 'button', onclick: function () {
        const nova = { id: U.novoId(), nome: '', precoTexto: '', salvo: null };
        linhas.push(nova);
        desenhar();
        const campo = document.getElementById('preco-nome-' + nova.id);
        if (campo) campo.focus();
      } }, ic('mais'), 'Adicionar serviço na tabela'),
      salvo);
  }

  /* ---------- Aparência ---------- */

  function secaoTema() {
    const opcoes = [['auto', 'Do aparelho'], ['claro', 'Claro'], ['escuro', 'Escuro']];
    return h('section', { class: 'secao' },
      h('fieldset', { class: 'grupo' },
        h('legend', { class: 'secao-titulo' }, 'Cores da tela'),
        h('div', { class: 'tema-opcoes' }, opcoes.map(function (o) {
          return h('label', null,
            h('input', { type: 'radio', name: 'tema', value: o[0], checked: D.estado.tema === o[0],
              onchange: function () {
                D.mudarTema(o[0]);
                const marcado = document.querySelector('input[name="tema"][value="' + o[0] + '"]');
                if (marcado) marcado.focus({ preventScroll: true });
              } }),
            h('span', null, o[1]));
        }))));
  }

  /* ---------- Cópia de segurança ---------- */

  function baixarCopia() {
    const nome = 'recebo-copia-' + U.paraCampoData(U.agora()) + '.json';
    const texto = D.exportar();
    // No iPhone, o menu de compartilhar é o jeito mais seguro de salvar um arquivo.
    if (U.ehIphone() && window.navigator.canShare && window.File) {
      const envio = { files: [new File([texto], nome, { type: 'application/json' })] };
      if (window.navigator.canShare(envio)) {
        window.navigator.share(envio).then(function () {
          window.App.avisar('Pronto. Confira se a cópia ficou salva.');
        }).catch(function (e) {
          if (!e || e.name !== 'AbortError') baixarArquivo(nome, texto); // AbortError: a pessoa só fechou
        });
        return;
      }
    }
    baixarArquivo(nome, texto);
  }

  function baixarArquivo(nome, texto) {
    const blob = new Blob([texto], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = h('a', { href: url, download: nome, class: 'leitor' }, 'baixar');
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    window.App.avisar('Cópia baixada. Guarde em um lugar seguro, como seu e-mail.');
  }

  function restaurar(arquivo, erro) {
    erro.textContent = '';
    if (!arquivo) return;
    if (arquivo.size > 5 * 1024 * 1024) { erro.textContent = 'Arquivo grande demais para ser uma cópia do Recebo. Escolha outro.'; return; }
    const leitor = new FileReader();
    leitor.onerror = function () { erro.textContent = 'Não consegui abrir o arquivo. Tente escolher de novo.'; };
    leitor.onload = function () {
      const r = D.lerCopia(String(leitor.result));
      if (r.erro) { erro.textContent = r.erro; return; }
      const n = r.estado.servicos.length;
      window.App.confirmar({
        titulo: 'Restaurar esta cópia?',
        texto: 'Ela tem ' + U.plural(n, 'serviço', 'serviços') + '. O que está no app agora será trocado.'
          + (r.descartados ? ' ' + U.plural(r.descartados, 'item com problema ficou de fora.', 'itens com problema ficaram de fora.') : ''),
        botao: 'Trocar pelo da cópia'
      }).then(function (sim) {
        if (!sim) return;
        D.aplicarCopia(r.estado);
        window.App.avisar('Cópia restaurada.', { desfazer: true });
      });
    };
    leitor.readAsText(arquivo);
  }

  function secaoCopia() {
    const erro = h('p', { class: 'erro', role: 'alert' });
    const arquivo = h('input', { type: 'file', accept: '.json,application/json', class: 'arquivo-escondido', id: 'arquivo-copia',
      onchange: function () { restaurar(arquivo.files[0], erro); arquivo.value = ''; } });
    return h('section', { class: 'secao', 'aria-labelledby': 'titulo-copia' },
      h('h2', { class: 'secao-titulo', id: 'titulo-copia' }, 'Cópia dos seus dados'),
      h('p', { class: 'texto-explica' }, 'Tudo fica guardado só neste navegador. Se limpar o navegador ou trocar de celular, os dados somem. Baixe uma cópia de vez em quando.' +
        (U.ehIphone() ? ' No iPhone, escolha “Salvar em Arquivos”.' : '')),
      h('div', { class: 'acoes-coluna' },
        h('button', { class: 'botao botao-secundario botao-bloco', type: 'button', onclick: baixarCopia }, ic('baixar'), 'Baixar uma cópia'),
        h('button', { class: 'botao botao-secundario botao-bloco', type: 'button', onclick: function () { arquivo.click(); } }, ic('subir'), 'Restaurar de uma cópia')),
      arquivo,
      erro);
  }

  function secaoExemplos() {
    if (!D.temExemplos()) return null;
    return h('section', { class: 'secao', 'aria-labelledby': 'titulo-demo' },
      h('h2', { class: 'secao-titulo', id: 'titulo-demo' }, 'Demonstração'),
      h('p', { class: 'texto-explica' }, 'Os clientes de exemplo são de mentira. Apague quando for usar de verdade. Seus orçamentos ficam.'),
      h('button', { class: 'botao botao-perigo botao-bloco', type: 'button', onclick: C.apagarExemplos }, ic('lixo'), 'Apagar exemplos'));
  }

  /* ---------- Conta ---------- */

  function sair() {
    window.Contas.sair();
    window.history.replaceState(null, '', '#/entrar');
    window.location.reload();
  }

  function pedirOutroCodigo() {
    const campo = C.campo({ id: 'senha-codigo', rotulo: 'Sua senha', tipo: 'password',
      atributos: { autocomplete: 'current-password', maxlength: 100, autofocus: true } });
    const entrada = campo.querySelector('input');
    const corpo = h('form', { novalidate: true, onsubmit: function (ev) {
      ev.preventDefault();
      window.Contas.outroCodigo(entrada.value).then(function (r) {
        if (r.erro) { C.mostrarErro(campo, r.erro); window.App.tremer(corpo); entrada.focus(); return; }
        window.App.abrirFolha('Anote este código', h('div', null,
          h('p', { class: 'folha-texto' }, 'O código antigo deixou de valer. Escreva este no caderno: ele aparece só agora.'),
          window.App.caixaCodigo(r.codigo),
          h('button', { class: 'botao botao-principal botao-bloco', type: 'button', onclick: window.App.fecharFolha }, 'Já anotei')));
      });
    } }, campo, h('button', { class: 'botao botao-principal botao-bloco', type: 'submit' }, 'Gerar código'));
    window.App.abrirFolha('Novo código de recuperação', corpo);
  }

  function secaoConta() {
    return h('section', { class: 'secao', 'aria-labelledby': 'titulo-conta' },
      h('h2', { class: 'secao-titulo', id: 'titulo-conta' }, 'Sua conta'),
      h('p', { class: 'texto-explica' }, 'Você entrou como ', h('strong', null, window.App.conta.usuario), '.'),
      h('div', { class: 'acoes-coluna' },
        h('button', { class: 'botao botao-secundario botao-bloco', type: 'button', onclick: pedirOutroCodigo }, ic('chave'), 'Novo código de recuperação'),
        h('button', { class: 'botao botao-secundario botao-bloco', type: 'button', onclick: sair }, ic('voltar'), 'Sair da conta')));
  }

  window.App.telas.perfil = function () {
    return h('section', { class: 'tela tela-perfil' },
      C.cabecalho('Perfil'),
      secaoDados(),
      secaoPrecos(),
      secaoTema(),
      secaoCopia(),
      secaoExemplos(),
      secaoConta());
  };
})();
