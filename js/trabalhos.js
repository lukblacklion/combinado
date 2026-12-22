/* Os trabalhos que a pessoa pode escolher ao criar a conta. Cada um muda os
   atalhos do orçamento, a apresentação no WhatsApp e o convite para voltar. */
(function () {
  'use strict';

  // quem: completa "Aqui é Ana, ___."
  // revisao: frase para oferecer uma revisão. Sem ela, o app só chama de volta.
  // atalhos: [nome, preço de exemplo]. O preço só aparece nos clientes de exemplo.
  const LISTA = [
    { id: 'ar', nome: 'Ar-condicionado', quem: 'do ar-condicionado',
      revisao: 'Já faz um tempo: que tal uma limpeza no ar-condicionado, para ele continuar gelando bem?',
      atalhos: [['Instalação de ar-condicionado', 450], ['Limpeza', 180], ['Recarga de gás', 220], ['Retirada do aparelho', 150], ['Visita técnica', 80]] },
    { id: 'bolos', nome: 'Bolos e doces', quem: 'dos bolos e doces',
      atalhos: [['Bolo (kg)', 70], ['Cento de docinhos', 120], ['Cento de salgados', 95], ['Bolo decorado', 220], ['Taxa de entrega', 20]] },
    { id: 'cameras', nome: 'Câmeras e alarmes', quem: 'das câmeras',
      revisao: 'Já faz um tempo: que tal conferir se as câmeras continuam gravando direito?',
      atalhos: [['Instalação de câmera', 150], ['Gravador (DVR)', 400], ['Passagem de cabo', 120], ['Manutenção', 100], ['Visita técnica', 80]] },
    { id: 'computador', nome: 'Computador e celular', quem: 'da informática',
      revisao: 'Já faz um tempo: que tal uma revisão no computador, para ele continuar rápido?',
      atalhos: [['Formatação', 120], ['Limpeza interna', 90], ['Troca de peça', 150], ['Instalação de programas', 60], ['Visita técnica', 60]] },
    { id: 'eletrodomesticos', nome: 'Conserto de eletrodomésticos', quem: 'do conserto de eletrodomésticos',
      atalhos: [['Conserto de geladeira', 250], ['Conserto de máquina de lavar', 200], ['Conserto de fogão', 120], ['Troca de peça', 90], ['Visita técnica', 70]] },
    { id: 'costura', nome: 'Costura', quem: 'da costura',
      atalhos: [['Bainha', 20], ['Ajuste de roupa', 35], ['Troca de zíper', 25], ['Roupa sob medida', 180], ['Taxa de entrega', 15]] },
    { id: 'eletricista', nome: 'Eletricista', quem: 'da elétrica',
      revisao: 'Já faz um tempo: que tal uma revisão rápida na parte elétrica, para garantir que está tudo seguro?',
      atalhos: [['Tomada nova', 120], ['Ponto de luz', 150], ['Chuveiro', 180], ['Disjuntor', 90], ['Visita técnica', 80]] },
    { id: 'encanador', nome: 'Encanador', quem: 'da hidráulica',
      revisao: 'Já faz um tempo: que tal uma revisão rápida nos canos e torneiras, para evitar vazamentos?',
      atalhos: [['Troca de torneira', 90], ['Desentupimento', 180], ['Conserto de vazamento', 150], ['Instalação de vaso sanitário', 200], ['Visita técnica', 80]] },
    { id: 'fotografia', nome: 'Fotografia', quem: 'das fotos',
      atalhos: [['Ensaio fotográfico', 350], ['Cobertura de festa (hora)', 200], ['Álbum', 280], ['Fotos editadas', 150], ['Taxa de deslocamento', 50]] },
    { id: 'marcenaria', nome: 'Marcenaria', quem: 'da marcenaria',
      atalhos: [['Armário sob medida', 1200], ['Prateleira', 150], ['Porta', 450], ['Conserto de móvel', 120], ['Visita técnica', 60]] },
    { id: 'montador', nome: 'Montador de móveis', quem: 'da montagem de móveis',
      atalhos: [['Montagem de guarda-roupa', 180], ['Montagem de cama', 90], ['Montagem de mesa', 70], ['Desmontagem', 80], ['Visita técnica', 50]] },
    { id: 'pedreiro', nome: 'Pedreiro', quem: 'da obra',
      atalhos: [['Assentamento de piso (m²)', 60], ['Reboco (m²)', 45], ['Conserto de telhado', 350], ['Diária de trabalho', 250], ['Visita técnica', 80]] },
    { id: 'reparos', nome: 'Pequenos reparos (faz-tudo)', quem: 'dos pequenos reparos',
      atalhos: [['Instalar suporte de TV', 100], ['Trocar torneira', 80], ['Montar móvel', 120], ['Instalar cortina', 70], ['Visita técnica', 50]] },
    { id: 'pintor', nome: 'Pintor', quem: 'da pintura',
      atalhos: [['Pintura de parede (m²)', 25], ['Massa corrida (m²)', 20], ['Pintura de porta', 120], ['Pintura de teto (m²)', 30], ['Visita técnica', 60]] },
    { id: 'serralheiro', nome: 'Serralheiro', quem: 'da serralheria',
      atalhos: [['Portão', 1500], ['Grade de janela', 350], ['Solda e reparo', 120], ['Corrimão', 400], ['Visita técnica', 80]] },
    { id: 'vidraceiro', nome: 'Vidraceiro', quem: 'da vidraçaria',
      atalhos: [['Box de banheiro', 600], ['Troca de vidro', 150], ['Espelho', 200], ['Janela de vidro', 550], ['Visita técnica', 60]] },
    { id: 'outro', nome: 'Outro trabalho', quem: '',
      atalhos: [['Mão de obra', 150], ['Material', 100], ['Diária', 200], ['Deslocamento', 40], ['Visita técnica', 60]] }
  ];

  // Contas criadas antes desta escolha são de eletricista.
  const PADRAO = 'eletricista';

  function buscar(id) {
    return LISTA.find(function (t) { return t.id === id; }) || LISTA.find(function (t) { return t.id === PADRAO; });
  }

  window.Trabalhos = { lista: LISTA, buscar: buscar };
})();
