/*
  DADOS DO RPG ASCENSUM

  Todos os textos e números do RPG ficam neste arquivo. Para corrigir um texto,
  mudar um bônus ou criar uma raça, edite só aqui: o resto do site se ajusta.

  Como editar
  - Textos ficam entre crases (`assim`). Cada linha vira uma linha na ficha.
  - Linha que começa com um rótulo curto e dois-pontos ("Custo: 5 energia.")
    aparece com o rótulo em destaque.
  - Bônus usam o nome do atributo ou da perícia: { "Força": 2, "Luta": 1 }.
    Se o nome estiver errado, o site avisa no topo da página.
  - null em um status é o "Ø" do sistema: a raça não tem aquela barra.
  - "id" é o nome interno. As fichas salvas apontam para ele, então escolha um
    que ainda não exista e não mude depois.
  - Para criar algo novo, copie um bloco inteiro { ... }, da chave que abre até a
    vírgula depois da que fecha, e troque o conteúdo.

  Campos que só alguns têm
  - escolha    (raça) quantos +1 o jogador coloca onde quiser: { atributos: 2, pericias: 2 }
  - raridade   (semirraça) palavra que aparece ao lado do nome: "rara", "lendária"
  - areas      (profissão) texto da parte Bônus gerais da ficha
  - qtd        (item) quantidade que entra no inventário; sem ele, entra 1
  - espaco     (item) espaço extra que o item dá, como o das mochilas
*/
window.ASCENSUM = {
  regras: {
    // Máximo de cada barra = valor da raça + (atributo ou perícia × número)
    // "minimo": o máximo não fica abaixo dele. Sem isso, a Fada começaria com 0 de HP.
    barras: {
      hp: { raca: "vida", soma: { "Defesa": 5, "Fortitude": 3 }, minimo: 1 },
      energia: { raca: "energia", soma: { "Stamina": 5, "Atletismo": 3 } },
      mana: { raca: "mana", soma: { "Magia": 5, "Arcanismo": 3 } },
      fome: { raca: "fome", soma: {} },
      sede: { raca: "sede", soma: {} },
    },
    felicidade: 20,

    // Espaço do inventário = base + (atributo ou perícia × número)
    inventario: { base: 20, soma: { "Força": 1, "Sobrevivência": 1 } },

    // Testes: soma dos D6 girados. O Potencial é essa soma dividida por este número.
    potencial: 5,

    // Relógio. Na virada do último turno as duas perdas somam: 1 + 3 = 4.
    turnosPorHorario: 6,
    horarios: ["Madrugada", "Manhã", "Tarde", "Noite"],
    perdaPorTurno: 1,
    perdaPorHorario: 3,

    // Bestiário. Estes números são só das criaturas: mudar aqui não mexe nos
    // personagens, e mudar os dos personagens não mexe nas criaturas.
    criaturas: {
      // Máximo de cada status = base digitada na ficha + (atributo ou perícia × número)
      // "minimo": o máximo não fica abaixo dele.
      barras: {
        vida: { soma: { "Defesa": 3, "Fortitude": 3 }, minimo: 1 },
        energia: { soma: { "Stamina": 3, "Atletismo": 3 }, minimo: 0 },
        mana: { soma: { "Magia": 5 }, minimo: 0 },
        armadura: { soma: {}, minimo: 0 },
      },
      andares: 10,
      // As criaturas salvas guardam a palavra escolhida. Se você trocar uma delas
      // aqui, escolha de novo nas criaturas que usavam a antiga.
      tamanhos: ["Minúsculo", "Pequeno", "Médio", "Grande", "Colosso"],
      ameacas: ["E", "D", "C", "B", "A", "S"],
      // Os atributos são os mesmos dos personagens; das perícias, só estas.
      pericias: [
        "Acrobacia", "Atletismo", "Atuação", "Fortitude", "Furtividade", "Intimidação",
        "Intuição", "Luta", "Percepção", "Persuasão", "Pontaria",
      ],
    },
  },

  atributos: ["Força", "Velocidade", "Defesa", "Stamina", "Inteligência", "Carisma", "Magia"],

  pericias: [
    "Acrobacia", "Adestramento", "Arcanismo", "Arte", "Atletismo", "Atuação", "Comércio",
    "Culinária", "Engenharia", "Exploração", "Fortitude", "Furtividade", "Geologia", "História",
    "Intimidação", "Intuição", "Investigação", "Luta", "Medicina", "Natureza", "Percepção",
    "Persuasão", "Pontaria", "Prestidigitação", "Religião", "Sobrevivência",
  ],

  // "cobre" é quanto a moeda vale em cobre.
  moedas: [
    { id: "cobre", nome: "Cobre", cobre: 1 },
    { id: "bronze", nome: "Bronze", cobre: 10 },
    { id: "prata", nome: "Prata", cobre: 100 },
    { id: "ouro", nome: "Ouro", cobre: 1000 },
    { id: "imperial", nome: "Imperial", cobre: 10000 },
  ],

  // ---------------------------------------------------------------- RAÇAS
  racas: [
    {
      id: "humano",
      nome: "Humano",
      grupo: "Gerais",
      descricao: `A origem de tudo, a base de tudo; a primeira raça a existir nesse mundo e a mais versátil em qualquer ambiente.`,
      cultura: `
        Cultuam a Luz Eterna, a deusa primordial e criadora do universo.
        Acreditam que a criação é um dom que eles receberam de sua deusa, por isso vivem fazendo invenções e construções.`,
      status: { vida: 20, energia: 20, fome: 20, sede: 20, mana: 10 },
      bonus: {},
      escolha: { atributos: 2, pericias: 2 },
      habilidades: [
        {
          nome: "Segunda Chance",
          texto: `Gasta 15 de energia para conseguir rolar um teste novamente.`,
        },
        {
          nome: "Versatilidade",
          texto: `Gasta 10 de energia para ter +2 no próximo teste que fizer (acumulativo).`,
        },
      ],
      semirracas: [
        {
          id: "humano-puro",
          nome: "Humano Puro",
          descricao: `Humanos totalmente comuns e diversificados; a base da raça.`,
          bonus: { "Carisma": 1, "Comércio": 1 },
          habilidades: [
            {
              nome: "Irmão de outra raça",
              texto: `+5 em testes sociais com pessoas de outras raças; +2 em testes sociais com outros humanos.`,
            },
          ],
        },
        {
          id: "ignariano",
          nome: "Ignariano",
          descricao: `Humanos de pele negra e resistente; vivem junto das raças do fogo.`,
          bonus: { "Força": 1, "Luta": 1 },
          habilidades: [
            {
              nome: "Trabalho Árduo",
              texto: `Consome HP em troca de energia; ex.: 5 HP > 10 energia.`,
            },
          ],
        },
        {
          id: "thalassiano",
          nome: "Thalassiano",
          descricao: `Humanos praianos de pele bronzeada e flexível; vivem em praias e no mar.`,
          bonus: { "Velocidade": 1, "Acrobacia": 1 },
          habilidades: [
            {
              nome: "Amigo do Mar",
              texto: `+5 em testes que envolvam: nadar, pescar, surfar ou coisas que envolvam rios e mares.`,
            },
          ],
        },
        {
          id: "georiano",
          nome: "Georiano",
          descricao: `Humanos fortes e robustos de pele grossa; vivem em montanhas rochosas e minas.`,
          bonus: { "Defesa": 1, "Natureza": 1 },
          habilidades: [
            {
              nome: "Duro feito pedra",
              texto: `Golpes de impacto tomados causam -25% do dano.`,
            },
          ],
        },
        {
          id: "aereano",
          nome: "Aereano",
          descricao: `Humanos altos e magros de pele e olhos claros; vivem em locais altos e nas ilhas flutuantes do oitavo andar.`,
          bonus: { "Velocidade": 1, "Exploração": 1 },
          habilidades: [
            {
              nome: "Filho das nuvens",
              texto: `+5 em testes que envolvam voo, altas altitudes, planar ou ventos e animais voadores.`,
            },
          ],
        },
      ],
    },
    {
      id: "demonio",
      nome: "Demônio",
      grupo: "Gerais",
      descricao: `Filhos do Vazio, seres feitos no Abismo e alimentados pelo sofrimento e pela carne humana.`,
      cultura: `Cultuam o Vazio Primordial e acreditam que tudo que existe precisa de um fim.`,
      status: { vida: 25, energia: 20, fome: 50, sede: null, mana: 15 },
      bonus: {},
      escolha: { atributos: 3, pericias: 3 },
      habilidades: [
        {
          nome: "Vampirismo",
          texto: `Se regenera ao comer carne ou sangue de seres vivos.`,
        },
        {
          nome: "Maculado",
          texto: `Não pode ser afetado por poderes que atinjam a mente ou a alma; sofre o dobro de dano de luz ou divino.`,
        },
      ],
      semirracas: [
        {
          id: "filhos-de-azatoth",
          nome: "Filhos de Azatoth",
          descricao: `Demônios que representam o fim de tudo e todos.`,
          bonus: {},
          habilidades: [
            {
              nome: "Decadência",
              texto: `
                Ferimentos causados por mana deixam o efeito de Decomposição no alvo.
                Decomposição: o corpo do alvo começa a se desfazer com o tempo, diminuindo seu HP Máximo junto; só pode ser curado por regeneração, e não por descanso ou cura simples.`,
            },
          ],
        },
        {
          id: "filhos-de-eris",
          nome: "Filhos de Eris",
          descricao: `Demônios que representam o caos e a destruição em sua forma mais pura.`,
          bonus: {},
          habilidades: [
            {
              nome: "Caos na ponta dos dedos",
              texto: `Qualquer magia ou poder usado ganha +50% do dano, porém se torna imprevisível e instável.`,
            },
          ],
        },
        {
          id: "filhos-de-lucifer",
          nome: "Filhos de Lúcifer",
          descricao: `Demônios tomados pelos pecados humanos.`,
          bonus: {},
          habilidades: [
            {
              nome: "Mau caminho",
              texto: `Pode entrar na mente das pessoas e induzi-las ao pecado; não funciona em pessoas com proteção sagrada.`,
            },
          ],
        },
        {
          id: "filhos-de-abaddon",
          nome: "Filhos de Abaddon",
          descricao: `Demônios que representam a guerra, as batalhas e o próprio apocalipse.`,
          bonus: {},
          habilidades: [
            {
              nome: "Domínio Apocalíptico",
              texto: `Cria uma área ao redor do usuário que faz todos dentro dela se tornarem agressivos e impulsivos, atacando aliados e inocentes.`,
            },
          ],
        },
        {
          id: "filhos-de-deimos",
          nome: "Filhos de Deimos",
          descricao: `Demônios que representam a loucura e a insanidade.`,
          bonus: {},
          habilidades: [
            {
              nome: "Mente em Insanidade",
              texto: `Consegue deixar pessoas próximas totalmente loucas e insanas da mente.`,
            },
          ],
        },
      ],
    },
    {
      id: "orc",
      nome: "Orc",
      grupo: "Fogo",
      descricao: `Humanoides enormes com grandes músculos e grandes presas.`,
      cultura: `Cultuam Hart, o Deus da guerra e da batalha, e acreditam que lutar é a melhor forma de viver.`,
      status: { vida: 25, energia: 25, fome: 35, sede: 15, mana: 5 },
      bonus: { "Força": 2, "Defesa": 1, "Stamina": 1, "Inteligência": -1, "Luta": 2, "Sobrevivência": 1 },
      habilidades: [
        {
          nome: "Instinto de caça",
          texto: `
            Visão, audição e olfato extremamente apurados.
            Efeito: +5 em testes de caça.`,
        },
        {
          nome: "Modo de combate",
          texto: `
            Entra em fúria, ficando totalmente impulsivo e irracional.
            Efeito: +5 força, velocidade e defesa; inteligência e carisma caem para 0.
            Consequência: não pode usar nada que não envolva atacar.`,
        },
      ],
      semirracas: [
        {
          id: "gromak",
          nome: "Gromak",
          descricao: `Orcs criados totalmente para a guerra e nada mais.`,
          bonus: { "Força": 1 },
          habilidades: [
            {
              nome: "Filho da Guerra",
              texto: `Golpes com armas pesadas causam +50% dano.`,
            },
          ],
        },
        {
          id: "thurgan",
          nome: "Thurgan",
          descricao: `Orcs que vivem nas montanhas altas e nevadas normalmente.`,
          bonus: { "Defesa": 1 },
          habilidades: [
            {
              nome: "Imune à natureza",
              texto: `Não sofre efeitos negativos, seja fome, sede, frio, veneno, paralisia, nada.`,
            },
          ],
        },
        {
          id: "varesh",
          nome: "Varesh",
          descricao: `Orcs que vivem nas florestas densas e úmidas; são mais magros e finos, mas igualmente fortes.`,
          bonus: { "Velocidade": 1 },
          habilidades: [
            {
              nome: "Cópia Seletiva",
              texto: `Pode replicar técnicas de predadores da selva durante suas caças; +5 em testes de caçada.`,
            },
          ],
        },
        {
          id: "zarkhan",
          nome: "Zarkhan",
          descricao: `Orcs que vivem nos escaldantes desertos; passam a vida inteira caminhando atrás de água e comida.`,
          bonus: { "Stamina": 1 },
          habilidades: [
            {
              nome: "Reserva de Nutrientes",
              texto: `Possuem o dobro de “limite” de sede e fome, levando mais tempo para precisar comer ou se hidratar.`,
            },
          ],
        },
      ],
    },
    {
      id: "draconato",
      nome: "Draconato",
      grupo: "Fogo",
      descricao: `Humanos metade dragão de força alta e ego mais alto ainda.`,
      cultura: `Cultuam Fafnir, o Deus da conquista; acreditam que a glória e a vitória são tudo de que alguém precisa na vida.`,
      status: { vida: 25, energia: 20, fome: 30, sede: 15, mana: 15 },
      bonus: { "Força": 2, "Defesa": 1, "Intimidação": 2, "Luta": 1 },
      habilidades: [
        {
          nome: "Olhar Dracônico",
          texto: `Criaturas relativamente mais fracas não podem se mexer quando são encaradas pelo usuário.`,
        },
        {
          nome: "Escamas de dragão",
          texto: `-25% dano tomado por golpes físicos ou cortantes.`,
        },
      ],
      semirracas: [
        {
          id: "dragao-negro",
          nome: "Dragão Negro",
          raridade: "lendária",
          descricao: `Draconatos de escamas cinza e pretas; cospem e têm imunidade a chamas negras.`,
          bonus: { "Força": 3, "Defesa": 1 },
          habilidades: [
            {
              nome: "Bafo Dracônico",
              texto: `
                Dispara chamas negras pela boca.
                Dano: 15.
                Custo: 10 energia ou mana.
                Efeito: decadência +2.
                Evolução: a cada 5 de energia ou mana extra: +10 dano e +2 decadência.`,
            },
          ],
        },
        {
          id: "dragao-vermelho",
          nome: "Dragão Vermelho",
          descricao: `Draconatos de escamas vermelhas; cospem e têm imunidade a fogo.`,
          bonus: { "Força": 1 },
          habilidades: [
            {
              nome: "Bafo Dracônico",
              texto: `
                Dispara fogo pela boca.
                Dano: 7.
                Custo: 5 energia ou mana.
                Efeito: queimadura +1.
                Evolução: a cada 5 de energia ou mana extra: +5 dano e +1 queimadura.`,
            },
          ],
        },
        {
          id: "dragao-azul",
          nome: "Dragão Azul",
          descricao: `Draconatos de escamas azuis; cospem e têm imunidade a gelo.`,
          bonus: { "Defesa": 1 },
          habilidades: [
            {
              nome: "Bafo Dracônico",
              texto: `
                Dispara um raio congelante pela boca.
                Dano: 5.
                Custo: 3 de energia ou mana.
                Efeito: congelamento +1.
                Evolução: a cada 3 de energia extra: +3 dano e +1 congelamento.`,
            },
          ],
        },
        {
          id: "dragao-verde",
          nome: "Dragão Verde",
          descricao: `Draconatos de escamas verdes; cospem e têm imunidade a veneno.`,
          bonus: { "Inteligência": 1 },
          habilidades: [
            {
              nome: "Bafo Dracônico",
              texto: `
                Dispara veneno em gás ou líquido pela boca.
                Dano: 4.
                Custo: 2 de energia ou mana.
                Efeito: veneno +3.
                Evolução: a cada 3 de energia ou mana extra: +2 dano e +3 veneno.`,
            },
          ],
        },
        {
          id: "dragao-roxo",
          nome: "Dragão Roxo",
          descricao: `Draconatos de escamas roxas; cospem e têm imunidade a eletricidade.`,
          bonus: { "Velocidade": 1 },
          habilidades: [
            {
              nome: "Bafo Dracônico",
              texto: `
                Dispara raios pela boca.
                Dano: 10.
                Custo: 7 de energia ou mana.
                Efeito: paralisação +1.
                Evolução: a cada 7 de energia ou mana extra: +7 dano e +1 paralisação.`,
            },
          ],
        },
      ],
    },
    {
      id: "solariano",
      nome: "Solariano",
      grupo: "Fogo",
      descricao: `Humanos semelhantes aos povos astecas, com vestes e tatuagens tribais.`,
      cultura: `Cultuam a Arpis, o Deus do Sol; acreditam que o sol é o grande salvador do mundo, e que a melhor forma de agradá-lo é com alegria.`,
      status: { vida: 20, energia: 20, fome: 20, sede: 20, mana: 10 },
      bonus: { "Carisma": 3, "Stamina": 1, "Inteligência": -1, "Luta": 2, "Atuação": 1 },
      habilidades: [
        {
          nome: "Radiante",
          texto: `
            O sol afeta totalmente seu corpo e personalidade.
            Durante o dia: +3 em testes físicos; fica alegre e radiante como o sol.
            Durante a noite: -3 em testes físicos; fica sério e depressivo como a escuridão.`,
        },
        {
          nome: "Irmãos do Sol",
          texto: `
            Aliados próximos a um solariano ganham +2 força, velocidade, defesa e carisma.
            Limite: +12 (6 solarianos).`,
        },
      ],
      semirracas: [
        {
          id: "tepos",
          nome: "Tepos (Sol Negro)",
          raridade: "lendária",
          descricao: `Solarianos que tiveram contato com um demônio extremamente poderoso no passado, ganhando poderes relacionados ao abismo.`,
          bonus: { "Intimidação": 2 },
          habilidades: [
            {
              nome: "Habilidade ainda desconhecida",
              texto: ``,
            },
          ],
        },
        {
          id: "teocalli",
          nome: "Teocalli",
          descricao: `Solarianos que vivem nos templos do Sol Zênite, que lhes concedem o poder de manipular um “novo” elemento: Raios de Sol.`,
          bonus: { "Magia": 1 },
          habilidades: [
            {
              nome: "Mana Solar",
              texto: `Pode absorver os raios solares e os transformar em mana; depois os libera em forma de magia de sol.`,
            },
          ],
        },
        {
          id: "huitzlan",
          nome: "Huitzlan",
          descricao: `Solarianos que cresceram aprendendo e aperfeiçoando o Estilo do Deus Sol, o estilo de luta mais imprevisível e divertido.`,
          bonus: { "Luta": 1 },
          habilidades: [
            {
              nome: "Combate Solariano",
              texto: `+5 em testes de luta usando o estilo do Deus Sol.`,
            },
          ],
        },
        {
          id: "citlalli",
          nome: "Citlalli",
          descricao: `Solarianos que aprenderam a armazenar o poder do Sol em seus corpos para que ele não falte durante as noites.`,
          bonus: { "Inteligência": 1 },
          habilidades: [
            {
              nome: "Carga de Sol",
              texto: `Se pegar uma quantidade boa de sol durante o dia, não sofrerá os Debuffs da raça durante a noite.`,
            },
          ],
        },
      ],
    },
    {
      id: "tritao-sereia",
      nome: "Tritão/Sereia",
      grupo: "Água",
      descricao: `Humanos anfíbios que vivem tanto em terra quanto na água.`,
      cultura: `Cultuam ao Deus Poseidon, e acreditam que as vidas marítimas são superiores aos seres terrestres.`,
      status: { vida: 20, energia: 25, fome: 15, sede: 25, mana: 13 },
      bonus: { "Velocidade": 2, "Inteligência": 1, "Natureza": 2, "Atletismo": 1 },
      habilidades: [
        {
          nome: "Anfíbio",
          texto: `Consegue viver e respirar normalmente dentro da água; dentro da água, força, velocidade e defesa aumentam em 50%.`,
        },
        {
          nome: "Talassoglota",
          texto: `Consegue conversar e interagir com criaturas aquáticas.`,
        },
      ],
      semirracas: [
        {
          id: "abissarian",
          nome: "Abissarian",
          descricao: `Tritões metade polvo que vivem em pontos extremamente profundos do mar.`,
          bonus: { "Força": 1 },
          habilidades: [
            {
              nome: "Cidadão Abissal",
              texto: `Consegue suportar facilmente altas pressões e peso absurdo sobre o corpo, além de enxergar no escuro.`,
            },
          ],
        },
        {
          id: "golgarinos",
          nome: "Golgarinos",
          descricao: `Tritões metade peixe (principalmente golfinhos e tubarões) que são rápidos e ferozes.`,
          bonus: { "Velocidade": 1 },
          habilidades: [
            {
              nome: "Predador Marítimo",
              texto: `+50% dano de golpes quando está dentro d’água.`,
            },
          ],
        },
        {
          id: "tartorianos",
          nome: "Tartorianos",
          descricao: `Tritões metade tartaruga, altos, de pele grossa e corpo robusto.`,
          bonus: { "Defesa": 3, "Velocidade": -2 },
          habilidades: [
            {
              nome: "Casco Robusto",
              texto: `Cada ponto de Defesa adiciona +2 à Armadura natural do usuário; porém, ele não pode mais usar peitoral ou armaduras pequenas.`,
            },
          ],
        },
        {
          id: "glacianos",
          nome: "Glacianos",
          descricao: `Tritões belos e pálidos que vivem em mares frios e congelados; conhecidos como demônios do mar.`,
          bonus: { "Carisma": 1 },
          habilidades: [
            {
              nome: "Voz da Maré",
              texto: `A voz do usuário possui o poder de encantar quem a ouve, deixando-o completamente hipnotizado e atraindo-o para dentro do mar.`,
            },
          ],
        },
        {
          id: "tormentares",
          nome: "Tormentares",
          descricao: `Tritões de longos cabelos negros e olhos brilhantes; conseguem atrair e controlar tempestades e eletricidade.`,
          bonus: { "Magia": 1 },
          habilidades: [
            {
              nome: "Para-raios natural",
              texto: `Pode atrair nuvens de chuva próximas para juntá-las e criar tempestades; pode controlar eletricidade próxima de forma completamente livre.`,
            },
          ],
        },
      ],
    },
    {
      id: "ondina",
      nome: "Ondina",
      grupo: "Água",
      descricao: `Seres espectrais feitos de pura mana e água.`,
      cultura: `Cultuam a Namaori, Deusa da chuva, e acreditam que a água é a maior fonte de vida que existe, então vivem espalhando-a pelo mundo.`,
      status: { vida: 15, energia: 25, fome: null, sede: null, mana: 40 },
      bonus: { "Inteligência": 3, "Magia": 3, "Força": -2, "Defesa": -1, "Arcanismo": 3 },
      habilidades: [
        {
          nome: "Aqua Espectro",
          texto: `
            Pode se mover pelo reflexo da água.
            Alcance: visão do usuário.`,
        },
        {
          nome: "Hidromante",
          texto: `Manipula livremente a água ao redor, gastando mana ou energia.`,
        },
      ],
      semirracas: [
        {
          id: "nymaris",
          nome: "Nymaris",
          descricao: `Espíritos dos lagos; calmos e serenos.`,
          bonus: { "Inteligência": 1 },
          habilidades: [
            {
              nome: "Fonte da vida",
              texto: `A água que sai do corpo do usuário possui o poder de regenerar ferimentos e curar doenças leves.`,
            },
          ],
        },
        {
          id: "rivaris",
          nome: "Rivaris",
          descricao: `Espíritos dos rios e correntezas; alegres e animados.`,
          bonus: { "Velocidade": 1 },
          habilidades: [
            {
              nome: "Hydrophis",
              texto: `Pode temporariamente transformar o corpo em água pura, ficando intangível e atravessando áreas pequenas.`,
            },
          ],
        },
        {
          id: "glaciris",
          nome: "Glaciris",
          descricao: `Espíritos dos mares e geleiras; frios e sérios.`,
          bonus: { "Magia": 1 },
          habilidades: [
            {
              nome: "Congelamento natural",
              texto: `Consegue naturalmente congelar a água ao redor do usuário, além de criar estruturas de gelo.`,
            },
          ],
        },
        {
          id: "tempestris",
          nome: "Tempestris",
          descricao: `Espíritos das chuvas e tempestades; agressivos e impulsivos.`,
          bonus: { "Intimidação": 1 },
          habilidades: [
            {
              nome: "Condução Elétrica",
              texto: `Consegue criar eletricidade do próprio corpo e dispará-la; golpes do elemento Elétrico causam +50% dano.`,
            },
          ],
        },
      ],
    },
    {
      id: "fada",
      nome: "Fada",
      grupo: "Água",
      descricao: `Seres pequenos feitos de mana e bondade pura.`,
      cultura: `Cultuam a Afroid, Deusa do Amor e da Cura; acreditam que o mundo pode ser um lugar melhor se todos forem do bem.`,
      status: { vida: 10, energia: 40, fome: 10, sede: 10, mana: 50 },
      bonus: { "Magia": 4, "Carisma": 3, "Defesa": -2, "Força": -2, "Arcanismo": 2, "Medicina": 1 },
      habilidades: [
        {
          nome: "Aura Santa",
          texto: `Criaturas próximas recebem 5 de HP em cura por rodada.`,
        },
        {
          nome: "Pacifismo astral",
          texto: `Não pode ferir plantas, animais ou pessoas; porém, causa o dobro de dano contra monstros e maldições.`,
        },
      ],
      semirracas: [
        {
          id: "fadas-fos",
          nome: "Fadas Fos",
          raridade: "rara",
          descricao: `Fadas feitas de Luz; brilham no escuro e parecem estrelas durante a noite.`,
          bonus: { "Arcanismo": 2 },
          habilidades: [
            {
              nome: "Aura Sagrada",
              texto: `Demônios e maldições se ferem ao se aproximar do alvo, não podendo tocá-lo.`,
            },
          ],
        },
        {
          id: "fadas-de-ouran",
          nome: "Fadas de Ouran",
          descricao: `Fadas do céu, possuem asas maiores e voam mais rápido.`,
          bonus: { "Velocidade": 1 },
          habilidades: [
            {
              nome: "Guia dos Ventos",
              texto: `Pode controlar livremente as rajadas e ventanias.`,
            },
          ],
        },
        {
          id: "fadas-de-fysi",
          nome: "Fadas de Fysi",
          descricao: `Fadas da terra, podem se comunicar com plantas e animais.`,
          bonus: { "Natureza": 1 },
          habilidades: [
            {
              nome: "Amiga de Gaia",
              texto: `Pode conversar e dar ordens para plantas e animais.`,
            },
          ],
        },
        {
          id: "fadas-obscuras",
          nome: "Fadas Obscuras",
          raridade: "rara",
          descricao: `Fadas que se opuseram a Afroid, quebrando seu juramento e perdendo sua luz.`,
          bonus: { "Força": 2 },
          habilidades: [
            {
              nome: "Traidor da Luz",
              texto: `A mera presença do usuário faz animais pequenos fugirem, plantas murcharem, luzes se apagarem e monstros ficarem mais fortes; e os monstros passam a obedecer ao usuário.`,
            },
          ],
        },
      ],
    },
    {
      id: "oni",
      nome: "Oni",
      grupo: "Água",
      descricao: `Seres semelhantes a ogros, porém menores e mais finos, além de terem chifres.`,
      cultura: `Cultuam Kamui, a Deusa da Lua; acreditam que a morte dos outros é a melhor forma de alcançar a paz.`,
      status: { vida: 30, energia: 25, fome: 40, sede: 15, mana: 15 },
      bonus: { "Força": 2, "Velocidade": 2, "Carisma": -1, "Furtividade": 2, "Luta": 1 },
      habilidades: [
        {
          nome: "Caminhante das Sombras",
          texto: `
            Consegue entrar nas sombras e andar por dentro delas.
            Requisitos: as sombras precisam estar se tocando; se tocar na luz, sai.`,
        },
        {
          nome: "Instinto assassino",
          texto: `Seres marcados como alvo possuem -5 em testes de defesa contra os ataques do usuário.`,
        },
      ],
      semirracas: [
        {
          id: "akuma",
          nome: "Akuma",
          descricao: `Os Onis Vermelhos; maiores, mais fortes e mais musculosos, costumam ser mais agressivos e impulsivos.`,
          bonus: { "Força": 2, "Velocidade": -1 },
          habilidades: [
            {
              nome: "Força Extrapolada",
              texto: `Possui extrema facilidade para levantar, arremessar, puxar ou segurar usando a força; qualquer teste desses tem o dobro de resultado (não dano).`,
            },
          ],
        },
        {
          id: "tsukiami",
          nome: "Tsukiami",
          descricao: `Os Onis Azuis; menores, mais magros e esguios, costumam ser mais frios e analistas.`,
          bonus: { "Velocidade": 2, "Força": -1 },
          habilidades: [
            {
              nome: "Movimento fantasma",
              texto: `
                Uma vez a cada 3 rodadas: consegue fazer um movimento tão rápido que ninguém consegue vê-lo.
                Efeito: pode usar o golpe a qualquer hora, até mesmo na vez do inimigo; se o alvo não passar num teste de velocidade, ele não pode desviar ou defender.
                Custo: 10 energia.`,
            },
          ],
        },
      ],
    },
    {
      id: "gigante",
      nome: "Gigante",
      grupo: "Terra",
      descricao: `Humanos de tamanho e força exageradamente altos, mestres da Forja e da luta.`,
      cultura: `Cultuam Ragnarok, Deus da Forja; acreditam que o metal é um presente dos deuses; afinal, dele se pode fazer tudo.`,
      status: { vida: 45, energia: 30, fome: 50, sede: 30, mana: 5 },
      bonus: { "Força": 3, "Defesa": 3, "Velocidade": -3, "Geologia": 2, "Prestidigitação": 1 },
      habilidades: [
        {
          nome: "Corpo de montanha",
          texto: `Pode alternar entre tamanho Humano (2 a 3 metros) e tamanho gigante (6 a 8 metros); no tamanho gigante, a força e a defesa são dobradas, porém todos os gastos de energia também são dobrados.`,
        },
        {
          nome: "Forjador Titã",
          texto: `Mestre da forja e do aço; pode criar e moldar o lendário aço de Titã, o metal mais valioso do mundo; testes com forja recebem +50% do resultado final.`,
        },
      ],
      semirracas: [
        {
          id: "jotun",
          nome: "Jotun",
          raridade: "lendária",
          descricao: `Gigantes ancestrais de eras e eras atrás que podiam ter de 15 a 20 metros de altura.`,
          bonus: { "Força": 5, "Defesa": 3, "Velocidade": -3, "Carisma": -2 },
          habilidades: [
            {
              nome: "Corpo Titânico",
              texto: `
                Pode se transformar em seu tamanho real, ganhando +20 de força e defesa enquanto estiver nesse tamanho.
                Custo: 100 energia por turno passado (contando jogadores e inimigos).`,
            },
          ],
        },
        {
          id: "gigante-gladiador",
          nome: "Gigante Gladiador",
          descricao: `Gigantes que cresceram usando sua força para lutar contra os outros em vez de forjar armas.`,
          bonus: { "Luta": 1 },
          habilidades: [
            {
              nome: "Golpe de colosso",
              texto: `
                Desfere um golpe de cima para baixo, esmagando o inimigo no chão com a arma.
                Condição: usando arma pesada.
                Efeito: golpes têm +50% dano de impacto.`,
            },
          ],
        },
        {
          id: "gigante-de-gelo",
          nome: "Gigante de Gelo",
          descricao: `Gigantes que vivem em montanhas de neve e climas abaixo de 0°; possuem pele pálida e partes do corpo congeladas.`,
          bonus: { "Defesa": 1 },
          habilidades: [
            {
              nome: "Permafrost",
              texto: `
                Pode criar estruturas, como armas ou paredes, feitas de um gelo mágico que nunca derrete e é duro como rocha.
                Limite do gelo: o próprio tamanho do gigante.
                Esse gelo desaparece quando se afasta muito do criador.`,
            },
          ],
        },
        {
          id: "gigante-de-magma",
          nome: "Gigante de Magma",
          descricao: `Gigantes que vivem em áreas vulcânicas e desérticas; são todos ruivos, e quando ficam bravos seus olhos brilham como chamas.`,
          bonus: { "Força": 1 },
          habilidades: [
            {
              nome: "Sangue escaldante",
              texto: `
                Pode fazer o próprio sangue se transformar em um fluido escaldante e brilhante como lava.
                Dentro do corpo: perde 20% da vida, mas ganha +1,5 força e defesa temporariamente.
                Fora do corpo: derrete tudo que tocar.`,
            },
          ],
        },
        {
          id: "gigante-da-tempestade",
          nome: "Gigante da Tempestade",
          raridade: "rara",
          descricao: `Gigantes que vivem nas ilhas flutuantes do oitavo andar; possuem cabelos claros e são tão leves que quase não tocam o chão.`,
          bonus: { "Velocidade": 3 },
          habilidades: [
            {
              nome: "Corpo de nuvem",
              texto: `Pode deixar o corpo tão leve que mal faz peso no chão e até mesmo demora para cair, podendo às vezes ficar flutuando a alguns centímetros do chão.`,
            },
          ],
        },
      ],
    },
    {
      id: "anao",
      nome: "Anão",
      grupo: "Terra",
      descricao: `Humanos pequenos de corpos robustos e musculosos que trabalham cavando minérios.`,
      cultura: `Cultuam a Crono, Deus das rochas e minérios; assim como os gigantes, acreditam que os minérios são um presente dos deuses.`,
      status: { vida: 28, energia: 15, fome: 20, sede: 15, mana: 10 },
      bonus: { "Defesa": 2, "Força": 1, "Stamina": 1, "Velocidade": -1, "Geologia": 2, "Prestidigitação": 1 },
      habilidades: [
        {
          nome: "Casca grossa",
          texto: `Ataques físicos que atingem o anão causam 25% menos dano.`,
        },
        {
          nome: "Força Descomunal",
          texto: `Você pode preparar metais de alta resistência (ex.: metal, ferro, aço, platina, etc.) com bastante facilidade.`,
        },
      ],
      semirracas: [
        {
          id: "augron",
          nome: "Augron",
          raridade: "lendária",
          descricao: `A elite dos Anões, o clã que controla a maior parte do ouro e das moedas do mundo, além de criá-las.`,
          bonus: { "Comércio": 3 },
          habilidades: [
            {
              nome: "Olhar dourado",
              texto: `Consegue vender itens com 50% de lucro extra, ou comprar itens com 50% de desconto.`,
            },
          ],
        },
        {
          id: "mettalorion",
          nome: "Mettalorion",
          descricao: `Anões que trabalham nas minas noite e dia sem descanso; seus corpos são mais pesados e seus ossos realmente parecem ser feitos de puro aço.`,
          bonus: { "Defesa": 2, "Velocidade": -1 },
          habilidades: [
            {
              nome: "Punhos de aço",
              texto: `Os socos do usuário têm a capacidade de amassar metal com facilidade, e com isso ele pode danificar armaduras e defesas, fazendo seus socos ignorarem parte da armadura.`,
            },
          ],
        },
        {
          id: "kristanis",
          nome: "Kristanis",
          descricao: `Anões que no passado ficaram tempo demais minerando uma caverna de cristais mágicos, o que os fez desenvolver a doença da Cristalomana; porém, como Anões resistentes e brutos, seus corpos se adaptaram à doença, fazendo com que ela se tornasse algo natural da raça.`,
          bonus: { "Magia": 2 },
          habilidades: [
            {
              nome: "Cristalomana pura",
              texto: `Cristais crescem através da alma do usuário, sugando sua mana e criando cristais de mana em sua pele; porém o usuário não sofre com esses cristais, e pode facilmente quebrá-los e usá-los como recarga de mana ou venda.`,
            },
          ],
        },
        {
          id: "duggoen",
          nome: "Duggoen",
          descricao: `Conhecidos como “Anões-toupeiras”, vivem dentro das minas subterrâneas e possuem um olfato tão apurado que beira o ridículo.`,
          bonus: { "Percepção": 2 },
          habilidades: [
            {
              nome: "Faro de minerador",
              texto: `Consegue sentir de longe o cheiro de pedras, metais e joias raras, mesmo debaixo da terra.`,
            },
          ],
        },
      ],
    },
    {
      id: "feral",
      nome: "Feral",
      grupo: "Terra",
      descricao: `Pessoas metade animais terrestres, com estilos tribais e meio selvagens.`,
      cultura: `Cultuam Gaia, Deusa da Natureza; eles acreditam que os animais são a forma de vida mais pura do mundo, então preferem agir como eles.`,
      status: { vida: 22, energia: 30, fome: 25, sede: 20, mana: 10 },
      bonus: { "Força": 2, "Velocidade": 2, "Stamina": 1, "Inteligência": -2, "Natureza": 3 },
      habilidades: [
        {
          nome: "Língua Selvagem",
          texto: `Pode conversar com animais como se fossem pessoas.`,
        },
        {
          nome: "Fome predatória",
          texto: `Pode comer grama, frutinhas, carne crua, peixe cru etc. sem passar mal.`,
        },
      ],
      semirracas: [
        {
          id: "feralis",
          nome: "Feralis",
          descricao: `Humanos metade feras (raposa, lobo, urso, tigre, gato, etc.), possuem orelhas, caudas e olhos iguais aos de seu animal, além dos costumes.`,
          bonus: { "Velocidade": 1 },
          habilidades: [
            {
              nome: "Faro de caçada",
              texto: `Após definir uma presa, consegue sentir o cheiro dela por quilômetros; usuário ganha +5 em testes para caçar sua presa.`,
            },
          ],
        },
        {
          id: "herbaris",
          nome: "Herbaris",
          descricao: `Humanos metade animais de pasto (ovelha, vaca, veado, cervo, cavalo, etc.), possuem características do animal, como orelhas, caudas e cascos, além de imitar seus costumes.`,
          bonus: { "Defesa": 1 },
          habilidades: [
            {
              nome: "Pastagem natural",
              texto: `Usuário ganha o dobro de energia permanentemente.`,
            },
          ],
        },
        {
          id: "insektoris",
          nome: "Insektoris",
          descricao: `Humanos metade insetos (formigas, aranhas, escorpiões, besouros, abelhas, etc.), possuem características do animal, como membros extras, múltiplos olhos, antenas e feromônios.`,
          bonus: { "Inteligência": 1 },
          habilidades: [
            {
              nome: "Visão por esporos",
              texto: `O usuário consegue enxergar cheiros como rastros coloridos no ar, assim podendo segui-los ou descobrir sua origem.`,
            },
          ],
        },
        {
          id: "minuris",
          nome: "Minuris",
          descricao: `Humanos metade animais pequenos (coelhos, ratos, esquilos, furões, toupeiras, etc.), possuem características de seu animal, como orelhas, cauda, olhos grandes e corpo pequeno.`,
          bonus: { "Intuição": 2 },
          habilidades: [
            {
              nome: "Sempre em fuga",
              texto: `Consegue sentir quando está em perigo, conseguindo agir antes para fugir ou desviar.`,
            },
          ],
        },
        {
          id: "bragmuris",
          nome: "Bragmuris",
          descricao: `Humanos metade animais robustos (elefante, rinoceronte, hipopótamo, gorila, javali, etc.), possuem características de seus animais, como corpo grande e pesado, pele grossa e robusta, chifres e cascos.`,
          bonus: { "Defesa": 2 },
          habilidades: [
            {
              nome: "Armadura de pele",
              texto: `Possui naturalmente 20 de armadura natural no corpo.`,
            },
          ],
        },
      ],
    },
    {
      id: "golem",
      nome: "Golem",
      grupo: "Terra",
      descricao: `Seres feitos de pura mana e matéria-prima que possuem consciência.`,
      cultura: `Cultuam Adel, o Deus das cavernas e montanhas; não possuem uma crença exata, apenas vivem para proteger a natureza ou cumprir as ordens de seu criador.`,
      status: { vida: 50, energia: null, fome: null, sede: null, mana: 50 },
      bonus: { "Defesa": 5, "Velocidade": -2, "Arcanismo": 2, "Natureza": 1 },
      habilidades: [
        {
          nome: "Corpo rochoso",
          texto: `Não toma dano de golpes fracos, somente daqueles que quebrem seu corpo.`,
        },
        {
          nome: "Manatófago",
          texto: `Golens não possuem fome ou energia, porém seus corpos só podem se mover enquanto tiverem mana; se ficarem com 0 de mana, ficam metade do dia parados e depois voltam com 100% de mana.`,
        },
      ],
      semirracas: [
        {
          id: "golem-artificial",
          nome: "Golem Artificial",
          descricao: `Golens criados por humanos, com aparência de androides, normalmente de ferro e madeira.`,
          bonus: { "Carisma": 1 },
          habilidades: [
            {
              nome: "Semi-humano",
              texto: `Pode fazer coisas de humano mesmo sendo um golem; por exemplo, usar armaduras e qualquer tipo de arma.`,
            },
          ],
        },
        {
          id: "golem-de-terra",
          nome: "Golem de Terra",
          descricao: `Golens feitos de terra e pedras com formato abstrato e deformado.`,
          bonus: { "Defesa": 1 },
          habilidades: [
            {
              nome: "Repor corpo",
              texto: `Caso tenha uma parte destruída, pode se regenerar juntando pedras em seu corpo em troca de mana.`,
            },
          ],
        },
        {
          id: "ents",
          nome: "Ents",
          descricao: `Golens que são árvores vivas, com braços e pernas como um humano.`,
          bonus: { "Natureza": 2 },
          habilidades: [
            {
              nome: "Photosynthesis",
              texto: `Pode absorver a luz do sol para regenerar seu próprio HP e energia.`,
            },
          ],
        },
      ],
    },
    {
      id: "goblin",
      nome: "Goblin",
      grupo: "Terra",
      descricao: `Pequenos humanoides verdes de orelhas grandes e cauda longa.`,
      cultura: `Cultuam Midas, o criador dos goblins; acreditam que a riqueza é a única forma de poder, nem que seja ganha de forma suja.`,
      status: { vida: 14, energia: 20, fome: 15, sede: 15, mana: 10 },
      bonus: { "Velocidade": 3, "Inteligência": 2, "Força": -1, "Defesa": -1, "Furtividade": 2, "Persuasão": 1 },
      habilidades: [
        {
          nome: "Mão mansa",
          texto: `+50% resultado em testes de roubo, furto ou arrombamento.`,
        },
        {
          nome: "Pequeno astuto",
          texto: `Tem um corpo tão pequeno que dificulta ser acertado; +5 em testes de esquiva.`,
        },
      ],
      semirracas: [
        {
          id: "zikkin",
          nome: "Zikkin",
          descricao: `Goblins ladrões; natos em furto, ou seja, roubar e sair correndo.`,
          bonus: { "Velocidade": 1 },
          habilidades: [
            {
              nome: "Pega ladrão!",
              texto: `Possui extrema facilidade em fugir, despistar, se esconder ou sentir se está sendo seguido.`,
            },
          ],
        },
        {
          id: "brukkar",
          nome: "Brukkar",
          descricao: `Goblins bombardeiros; engenheiros natos que adoram explosões.`,
          bonus: { "Engenharia": 1 },
          habilidades: [
            {
              nome: "Hora do Kaboom",
              texto: `Consegue criar bombas e armadilhas através de sucata.`,
            },
          ],
        },
        {
          id: "grivaks",
          nome: "Grivaks",
          descricao: `Goblins charlatões; mestres da enganação e do papo furado.`,
          bonus: { "Persuasão": 1 },
          habilidades: [
            {
              nome: "“Bom Negócio”",
              texto: `Faz um teste de persuasão + carisma ou inteligência contra o alvo, e o alvo faz um teste de inteligência; se o usuário vencer, o alvo vai cair no papo dele, aceitando golpes, acreditando em mentiras e coisas do tipo.`,
            },
          ],
        },
      ],
    },
    {
      id: "harpia",
      nome: "Harpia",
      grupo: "Ar",
      descricao: `Pessoas metade ave, com asas enormes e um corpo extremamente leve e magro.`,
      cultura: `Cultuam a Griffon, Deusa dos céus; acreditam que a liberdade é a verdadeira forma da paz, por isso passam a maior parte da vida voando nos céus.`,
      status: { vida: 18, energia: 30, fome: 15, sede: 15, mana: 25 },
      bonus: { "Velocidade": 3, "Inteligência": 2, "Magia": 1, "Força": -1, "Defesa": -2, "Acrobacia": 2, "Atletismo": 1 },
      habilidades: [
        {
          nome: "Corpo alado",
          texto: `
            Possui asas enormes em suas costas, que permitem voar livremente a troco de energia; não pode usar nada cobrindo as costas, senão as asas não abrem.
            Voo: 1 rodada/2 minutos = -5 energia.`,
        },
        {
          nome: "Golpe aéreo",
          texto: `Golpes feitos de cima para baixo em voo causam +50% de dano.`,
        },
      ],
      semirracas: [
        {
          id: "falco",
          nome: "Falco",
          descricao: `Harpias metade Peregrinos (Falcões-peregrinos, águias-reais, gaviões e açores); asas enormes e olhar penetrante, são os caçadores do céu.`,
          bonus: { "Luta": 1 },
          habilidades: [
            {
              nome: "Mergulho de caça",
              texto: `
                Voa em alta velocidade para cima do alvo num mergulho; se acertar: +50% dano do golpe.
                Custo: 10 energia.`,
            },
          ],
        },
        {
          id: "strix",
          nome: "Strix",
          descricao: `Harpias metade coruja; penas brancas e macias, olhos grandes amarelados, presença calma e silenciosa.`,
          bonus: { "Furtividade": 1 },
          habilidades: [
            {
              nome: "Voo fantasma",
              texto: `Consegue voar sem fazer barulho algum, passando totalmente despercebido de qualquer um; +5 furtividade enquanto voa.`,
            },
          ],
        },
        {
          id: "sagittas",
          nome: "Sagittas",
          descricao: `Harpias metade aves escavadeiras (Pica-paus, tucanos e serpentários); asas finas e cortantes, garras extremamente fortes e afiadas.`,
          bonus: { "Força": 1 },
          habilidades: [
            {
              nome: "Impacto de garras",
              texto: `Golpeia o alvo com velocidade e precisão, causando dois danos juntos, um de impacto e um de corte.`,
            },
          ],
        },
        {
          id: "corvus",
          nome: "Corvus",
          descricao: `Harpias metade aves astutas (Corvos, gralhas, gralhões e aves-lira); penas negras, olhos profundos e presença ameaçadora.`,
          bonus: { "Inteligência": 2 },
          habilidades: [
            {
              nome: "Vozes do Mundo",
              texto: `O usuário consegue replicar perfeitamente qualquer som ou voz que já ouviu.`,
            },
          ],
        },
        {
          id: "hirundo",
          nome: "Hirundo",
          descricao: `Harpias metade aves velozes (Beija-flores, andorinhões e andorinhas); asas longas e finas, garras alongadas, penas longas na parte de trás da cabeça.`,
          bonus: { "Velocidade": 2 },
          habilidades: [
            {
              nome: "Dança dos céus",
              texto: `
                O usuário consegue atacar múltiplas vezes no ar em múltiplas direções.
                Efeito: gira 1d6; o resultado é quantos ataques o usuário dará em um turno.
                Recarga: 2 rodadas.
                Custo: 15 energia.`,
            },
          ],
        },
      ],
    },
    {
      id: "satiro",
      nome: "Sátiro",
      grupo: "Ar",
      descricao: `Seres humanoides de pele colorida, chifres e cauda longa que fazem de tudo para agradar as pessoas.`,
      cultura: `Cultuam a Quetzalcoatl, a Deusa da diversão; acreditam que a alegria é a melhor forma de manter a mente sã.`,
      status: { vida: 20, energia: 25, fome: 15, sede: 20, mana: 20 },
      bonus: { "Carisma": 3, "Velocidade": 1, "Força": -1, "Arte": 2, "Atuação": 1 },
      habilidades: [
        {
          nome: "Irmãos de alma",
          texto: `Todas as pessoas próximas a um sátiro recuperam felicidade, vida, energia e mana 50% mais rápido que o comum.`,
        },
        {
          nome: "Linguagem de paz",
          texto: `A voz de um sátiro pode mexer com a mente das pessoas, fazendo com que elas fiquem mais tranquilas e amigáveis, facilitando conversas e acordos e evitando batalhas.`,
        },
      ],
      semirracas: [
        {
          id: "risarios",
          nome: "Risários",
          descricao: `Sátiros que espalham alegria através de piadas e risos.`,
          bonus: { "Carisma": 1 },
          habilidades: [
            {
              nome: "Explosão risonha",
              texto: `Faz um teste de carisma contra a inteligência dos alvos; todos os alvos que perderem o teste começarão a gargalhar sem parar, não conseguindo se focar ou recuperar o fôlego.`,
            },
          ],
        },
        {
          id: "saltincos",
          nome: "Saltincos",
          descricao: `Sátiros que espalham alegria através de apresentações e acrobacias.`,
          bonus: { "Acrobacia": 1 },
          habilidades: [
            {
              nome: "Combate festeiro",
              texto: `
                Trata a luta como uma dança, com giros, piruetas e pulos.
                Efeito: troca qualquer teste de combate por carisma, acrobacia ou atuação.`,
            },
          ],
        },
        {
          id: "melodian",
          nome: "Melódian",
          descricao: `Sátiros que espalham alegria através de músicas e cantos.`,
          bonus: { "Arte": 1 },
          habilidades: [
            {
              nome: "Bela sonoridade",
              texto: `O usuário utiliza música para controlar as emoções dos alvos, podendo deixá-los felizes, tristes, bravos, assustados etc.`,
            },
          ],
        },
        {
          id: "mimisk",
          nome: "Mimisk",
          descricao: `Sátiros que podem imitar técnicas e truques de outras pessoas.`,
          bonus: { "Atuação": 1 },
          habilidades: [
            {
              nome: "Mímica artística",
              texto: `Faz um teste de atuação; se passar de uma certa DT, imita perfeitamente a técnica de um alvo.`,
            },
          ],
        },
      ],
    },
    {
      id: "espectro",
      nome: "Espectro",
      grupo: "Ar",
      descricao: `Seres fantasmagóricos feitos de mana e fragmentos de almas.`,
      cultura: `“Cultuam” Isis, a deusa da mente; apenas vagam pelo mundo caçando um propósito para a vida.`,
      status: { vida: 20, energia: 30, fome: null, sede: null, mana: 50 },
      bonus: { "Magia": 3, "Inteligência": 2, "Força": -2, "Arcanismo": 3 },
      habilidades: [
        {
          nome: "Corpo de espectro",
          texto: `Não toma dano de golpes físicos, porém toma dano dobrado de magias; pode atravessar objetos.`,
        },
        {
          nome: "Dementador",
          texto: `Pode absorver a mana e a felicidade de criaturas que ataca.`,
        },
      ],
      semirracas: [],
    },
    {
      id: "elfo",
      nome: "Elfo",
      grupo: "Ar",
      descricao: `Humanos feéricos altos e magros de pele pálida.`,
      cultura: `Cultuam Frosd, o Deus das Neves; acreditam que os elfos são a raça superior, sendo mais inteligente e mais nobre.`,
      status: { vida: 18, energia: 25, fome: 15, sede: 20, mana: 25 },
      bonus: { "Inteligência": 2, "Velocidade": 2, "Magia": 1, "Força": -1, "Defesa": -1, "Acrobacia": 1, "Arcanismo": 1, "Percepção": 1 },
      habilidades: [
        {
          nome: "Passo feérico",
          texto: `Se move instantaneamente para um local próximo, com recarga de 1 rodada OU 30 segundos.`,
        },
        {
          nome: "Toque frígido",
          texto: `Golpes desarmados, com lâminas ou com arcos causam dano adicional de gelo e congelam o alvo.`,
        },
      ],
      semirracas: [
        {
          id: "elfo-alto",
          nome: "Elfo Alto",
          descricao: `Elfos de 2 metros, de cabelos, olhos e pele claros; levemente ligados aos ventos.`,
          bonus: { "Velocidade": 1 },
          habilidades: [
            {
              nome: "Sentido dos Ventos",
              texto: `
                1 vez por combate: pode fazer uma esquiva perfeita.
                Evolução: +1 uso a cada 5 de velocidade do usuário.`,
            },
          ],
        },
        {
          id: "elfo-da-lua",
          nome: "Elfo da lua",
          descricao: `Elfos de pele negra ou cinza, com tatuagens que brilham com mana.`,
          bonus: { "Furtividade": 1 },
          habilidades: [
            {
              nome: "Passo dentre as sombras",
              texto: `Se atacar enquanto estiver furtivo, causará +50% de dano.`,
            },
          ],
        },
        {
          id: "elfo-prata",
          nome: "Elfo Prata",
          descricao: `Elfos de longos cabelos prateados e olhos verdes.`,
          bonus: { "Percepção": 1 },
          habilidades: [
            {
              nome: "Ultravisão",
              texto: `
                Permite ao usuário ampliar temporariamente sua visão a quilômetros de distância.
                Prazo: 2 minutos.
                Custo: 10 energia.
                Recarga: 10 minutos.
                Alcance: 1 km.`,
            },
          ],
        },
        {
          id: "elfo-laplazi",
          nome: "Elfo Laplazi",
          raridade: "lendária",
          descricao: `Elfos de cabelos verdes e olhos vermelhos; são lutadores insanamente fortes e sempre usam lanças nos combates.`,
          bonus: { "Velocidade": 5 },
          habilidades: [
            {
              nome: "Olhos do demônio do gelo",
              texto: `
                Pode enxergar alguns segundos no futuro e automaticamente bloquear, desviar ou contra-atacar um golpe.
                Custo: 15 energia.`,
            },
          ],
        },
      ],
    },
  ],

  // ---------------------------------------------------------------- CLASSES
  classes: [
    {
      id: "guerreiro",
      nome: "Guerreiro",
      grupo: "Combate/proteção",
      descricao: `Ataque direto na linha de frente.`,
      bonus: { "Força": 1, "Defesa": 1, "Luta": 2 },
      habilidades: [
        {
          nome: "Golpe concentrado",
          texto: `
            Segura a espada com duas mãos.
            Efeito: +1 força.
            Custo: 5 energia.
            Evolução: a cada 10 de energia: +1 força.`,
        },
      ],
      itens: [
        { nome: "Espada", texto: `5 dano.` },
        { nome: "Armadura leve", texto: `+5 armadura.` },
      ],
    },
    {
      id: "cavaleiro",
      nome: "Cavaleiro",
      grupo: "Combate/proteção",
      descricao: `Defesa e proteção do grupo.`,
      bonus: { "Defesa": 1, "Força": 1, "Luta": 2 },
      habilidades: [
        {
          nome: "Escudo amigo",
          texto: `
            Pode se usar de escudo para proteger um aliado próximo de um golpe.
            Efeito: +3 defesa durante a proteção.
            Custo: 5 energia.
            Evolução: a cada 10 de energia: +1 defesa.`,
        },
      ],
      itens: [
        { nome: "Escudo de madeira", texto: `+1 em testes de defesa.` },
        { nome: "Espada", texto: `5 dano.` },
        { nome: "Armadura média", texto: `+10 armadura.` },
      ],
    },
    {
      id: "arqueiro",
      nome: "Arqueiro",
      grupo: "Combate/proteção",
      descricao: `Ataque direto a longa distância.`,
      bonus: { "Velocidade": 1, "Força": 1, "Exploração": 2 },
      habilidades: [
        {
          nome: "Tiro certeiro",
          texto: `
            Fecha um olho e fica totalmente focado no alvo.
            Efeito: atinge um ponto fraco do oponente; ignora 3 da defesa do alvo.
            Custo: 10 energia.
            Preparação: 1 rodada.
            Evolução: a cada 5 de energia: +1 defesa ignorada.`,
        },
      ],
      itens: [
        { nome: "Arco", texto: `6 dano.` },
        { nome: "Manto" },
        { nome: "Flechas", qtd: 10 },
      ],
    },
    {
      id: "paladino",
      nome: "Paladino",
      grupo: "Combate/proteção",
      descricao: `Híbrido de ataque e suporte astral.`,
      bonus: { "Defesa": 1, "Carisma": 1, "Luta": 2, "Religião": 1 },
      habilidades: [
        {
          nome: "Suporte Santo",
          texto: `
            Faz uma prece para algum Deus abençoar a luta.
            Efeito: +3 força e defesa para 2 pessoas da equipe (incluindo o usuário).
            Custo: 10 mana.
            Prazo: aquele combate.
            Evolução: a cada 15 de mana: +1 bônus; a cada 50 mana: +1 alvo.`,
        },
      ],
      itens: [
        { nome: "Espada", texto: `5 de dano.` },
        { nome: "Relicário", texto: `Um símbolo de sua religião, sendo reconhecido por pessoas que conhecem a religião.` },
      ],
    },
    {
      id: "barbaro",
      nome: "Bárbaro",
      grupo: "Combate/proteção",
      descricao: `Ataque bruto e dano massivo.`,
      bonus: { "Força": 2, "Luta": 2 },
      habilidades: [
        {
          nome: "Força dolorosa",
          texto: `
            Quanto mais dor sente, mais forte fica.
            Efeito: +1 força a cada 10 de HP perdido.`,
        },
      ],
      itens: [
        { nome: "Machado, marreta ou luvas (apenas 1)" },
      ],
    },
    {
      id: "gladiador",
      nome: "Gladiador",
      grupo: "Combate/proteção",
      descricao: `Combate estratégico e técnico.`,
      bonus: { "Força": 1, "Inteligência": 1, "Luta": 2 },
      habilidades: [
        {
          nome: "Análise de combate",
          texto: `
            Analisa a forma como o alvo luta.
            Efeito: +3 em todos os testes de combate contra o alvo.
            Custo: 0 (de início).
            Preparação: 1 rodada.
            Evolução: +1 bônus a cada 20 de energia gasta.`,
        },
      ],
      itens: [
        { nome: "Arma branca (qualquer uma)" },
        { nome: "Armadura média", texto: `+10 armadura.` },
      ],
    },
    {
      id: "duelista",
      nome: "Duelista",
      grupo: "Combate/proteção",
      descricao: `Combate 1 contra 1 direto e estratégia de batalha.`,
      bonus: { "Força": 1, "Defesa": 1, "Luta": 3 },
      habilidades: [
        {
          nome: "Combate em arena",
          texto: `
            Mestre em combate 1v1.
            Efeito: +3 força e defesa quando está em 1v1.
            Evolução: +1 bônus a cada 20 de vida do usuário.`,
        },
      ],
      itens: [
        { nome: "Arma branca (qualquer uma)" },
        { nome: "Armadura leve", texto: `+5 armadura.` },
      ],
    },
    {
      id: "guerreiro-runico",
      nome: "Guerreiro rúnico",
      grupo: "Combate/proteção",
      descricao: `Híbrido de ataque direto e ataque mágico.`,
      bonus: { "Inteligência": 1, "Força": 1, "Luta": 2, "Magia": 2 },
      habilidades: [
        {
          nome: "Lâmina arcana",
          texto: `
            Canaliza magia em uma arma.
            Efeito: próximo golpe do usuário OU de um aliado: +1 dado mágico somado ao teste.
            Custo: 10 mana.
            Preparação: 1 turno.
            Prazo: 3 golpes.
            Evolução: +1 dado mágico extra a cada 10 de mana gasta.`,
        },
      ],
      itens: [
        { nome: "Espada", texto: `5 de dano.` },
        { nome: "Acessório mágico", texto: `Concede um elemento mágico ao usuário.` },
      ],
    },
    {
      id: "executor",
      nome: "Executor",
      grupo: "Combate/proteção",
      descricao: `Ataque surpresa e finalização.`,
      bonus: { "Velocidade": 2, "Força": 1, "Luta": 2 },
      habilidades: [
        {
          nome: "Golpe final",
          texto: `
            Ataque direto em uma área fatal do alvo.
            Efeito: crítico automático e causa o dobro de dano.
            Custo: 20 energia.
            Condição: se o alvo desviar ou defender: o usuário fica 1 rodada sem poder agir, esquivar ou defender; o alvo precisa estar com menos de 50% do HP.`,
        },
      ],
      itens: [
        { nome: "Arma branca (qualquer uma)" },
      ],
    },
    {
      id: "cacador-de-monstros",
      nome: "Caçador de monstros",
      grupo: "Combate/proteção",
      descricao: `Estratégia e combate contra monstros.`,
      bonus: { "Inteligência": 5, "Velocidade": 3 },
      habilidades: [
        {
          nome: "Monstrólogo",
          texto: `
            Sabe tudo sobre os monstros e como lidar com eles.
            Efeito: +3 em testes contra monstros.
            Evolução: cada 5 de inteligência do usuário: +1.`,
        },
      ],
      itens: [
        { nome: "Arma branca (qualquer uma)" },
        { nome: "Laço/corda", texto: `Faz um teste de velocidade; se passar: imobiliza o alvo, -50% velocidade do alvo.` },
      ],
    },
    {
      id: "ladino",
      nome: "Ladino",
      grupo: "Sobrevivência/Cotidiano",
      descricao: `Infiltração, armadilhas e ataque surpresa.`,
      bonus: { "Velocidade": 2, "Inteligência": 1, "Engenharia": 2 },
      habilidades: [
        {
          nome: "Vulto vivo",
          texto: `
            Se esgueira pelas sombras e paredes.
            Efeito: +3 em testes de furtividade.
            Evolução: a cada 5 de velocidade do usuário: +1.`,
        },
      ],
      itens: [
        { nome: "Adagas" },
        { nome: "Manto" },
        { nome: "Lock pick", texto: `+50% em testes para abrir portas ou baús trancados; se falhar em 1 teste: quebra.` },
      ],
    },
    {
      id: "bardo",
      nome: "Bardo",
      grupo: "Sobrevivência/Cotidiano",
      descricao: `Suporte emocional e inspirador do time.`,
      bonus: { "Carisma": 3, "Arte": 2 },
      habilidades: [
        {
          nome: "Bela canção",
          texto: `
            Toca uma música que cativa todos à sua volta.
            Efeito: +10 felicidade a todos próximos; +2 força, defesa e velocidade a aliados.
            Custo: 10 energia.
            Prazo: enquanto estiver tocando.
            Evolução: a cada 5 de carisma do usuário: +1.`,
        },
      ],
      itens: [
        { nome: "Instrumento (qualquer um)", texto: `+5 em testes de carisma; +5 recuperação de felicidade para o grupo.` },
      ],
    },
    {
      id: "mago",
      nome: "Mago",
      grupo: "Sobrevivência/Cotidiano",
      descricao: `Magia direta de aprendizado e estudo.`,
      bonus: { "Magia": 3, "Inteligência": 2 },
      habilidades: [
        {
          nome: "Erudito",
          texto: `
            Se especializou em uma área da magia para aprender e aprimorar.
            Efeito: pode escolher uma área da magia (fogo, cura, ataque, invocação, etc.) para saber desde o início; +3 em testes que envolvam essa área.
            Evolução: a cada 5 de inteligência do usuário: +1.`,
        },
      ],
      itens: [
        { nome: "Cajado" },
        { nome: "Livro de magia", texto: `Permite usar magias de uma área ou elemento único.` },
      ],
    },
    {
      id: "bruxo",
      nome: "Bruxo",
      grupo: "Sobrevivência/Cotidiano",
      descricao: `Magia direta de pacto e acordo com alguma entidade.`,
      bonus: { "Magia": 3, "Inteligência": 1, "Carisma": 1 },
      habilidades: [
        {
          nome: "Voto arcano",
          texto: `
            Firma um pacto com alguma entidade menor para conseguir magia.
            Efeito: pode escolher uma entidade menor para ter um pacto no início da campanha; +3 em testes que envolvam essa entidade.
            Evolução: a cada 5 de carisma do usuário: +1.`,
        },
      ],
      itens: [
        { nome: "Cajado" },
        { nome: "Item ritualístico (da entidade escolhida)", texto: `Permite conversar e manter contato com uma entidade.` },
      ],
    },
    {
      id: "feiticeiro",
      nome: "Feiticeiro",
      grupo: "Sobrevivência/Cotidiano",
      descricao: `Magia extraída do ambiente e de objetos mágicos.`,
      bonus: { "Magia": 3, "Inteligência": 1 },
      habilidades: [
        {
          nome: "Domínio etéreo",
          texto: `
            Manipula a mana ao redor e a converte em magia.
            Efeito: pode controlar elementos próximos (fogo, água, terra, ar) livremente.
            Custo: 5 energia por turno.
            Condição: quanto maior for o elemento manipulado, mais energia gasta.`,
        },
      ],
      itens: [
        { nome: "Cajado" },
        { nome: "Item mágico", texto: `À escolha do jogador, em acordo com o mestre.` },
      ],
    },
    {
      id: "clerigo",
      nome: "Clérigo",
      grupo: "Sobrevivência/Cotidiano",
      descricao: `Cura e suporte divino.`,
      bonus: { "Magia": 2, "Religião": 3 },
      habilidades: [
        {
          nome: "Luz santa",
          texto: `
            Cria uma área de luz mágica intensa.
            Efeito: cura 5 HP.
            Custo: 10 mana.
            Evolução: a cada 5 de mana: +5 cura.`,
        },
      ],
      itens: [
        { nome: "Cajado" },
        { nome: "Relíquia religiosa", texto: `Uma marca de sua religião e fé; +25% cura.` },
      ],
    },
    {
      id: "mochileiro",
      nome: "Mochileiro",
      grupo: "Sobrevivência/Cotidiano",
      descricao: `Inventário do time.`,
      bonus: { "Força": 3, "Exploração": 2 },
      habilidades: [
        {
          nome: "Costas grandes",
          texto: `
            Consegue carregar peso extremo com uma facilidade assustadora.
            Efeito: -20% peso da mochila.
            Evolução: a cada 5 de força do usuário: +10%.`,
        },
      ],
      itens: [
        { nome: "Mochila grande", espaco: 15, texto: `+15 inventário.` },
        { nome: "Cabaça", texto: `Permite guardar água; +20 sede ao tomar.` },
      ],
    },
    {
      id: "alquimista",
      nome: "Alquimista",
      grupo: "Sobrevivência/Cotidiano",
      descricao: `Criação de poções, venenos e efeitos mágicos.`,
      bonus: { "Inteligência": 2, "Natureza": 2 },
      habilidades: [
        {
          nome: "Saberes químicos",
          texto: `
            Sabe bastante sobre química e alquimia.
            Efeito: +3 em testes de alquimia; poções feitas têm +20% efeito.
            Evolução: a cada 5 de inteligência: +1 em testes de alquimia; a cada 6 de inteligência: +20% efeito das poções.`,
        },
      ],
      itens: [
        { nome: "Kit de alquimia", texto: `Permite fazer testes de inteligência para mexer com alquimia e criar poções, venenos ou efeitos mágicos.` },
        { nome: "Frascos", qtd: 10 },
      ],
    },
    {
      id: "cacador",
      nome: "Caçador",
      grupo: "Sobrevivência/Cotidiano",
      descricao: `Caçar e lidar com animais.`,
      bonus: { "Inteligência": 1, "Velocidade": 1, "Natureza": 2 },
      habilidades: [
        {
          nome: "Caçada perfeita",
          texto: `
            Cria armadilhas e iscas para capturar e caçar animais.
            Efeitos: +3 em testes contra animais.
            Evolução: a cada 5 de natureza do usuário: +1.`,
        },
      ],
      itens: [
        { nome: "Adaga" },
        { nome: "Chicote", texto: `O barulho assusta animais.` },
        { nome: "Laço/corda", texto: `Faz um teste de velocidade; se passar: imobiliza o alvo, -50% velocidade do alvo.` },
        { nome: "Manto de camuflagem", texto: `+50% de furtividade em floresta.` },
      ],
    },
    {
      id: "domador",
      nome: "Domador",
      grupo: "Sobrevivência/Cotidiano",
      descricao: `Manipulação de criaturas.`,
      bonus: { "Inteligência": 1, "Velocidade": 1, "Natureza": 2 },
      habilidades: [
        {
          nome: "Domagem bruta",
          texto: `
            Adestra e doma criaturas com tempo e prática.
            Efeito: pode domar uma criatura pequena.
            Evolução:
            5 natureza: três criaturas pequenas.
            10 natureza: uma criatura média.
            15 natureza: três criaturas médias.
            20 natureza: uma criatura grande.
            25 natureza: três criaturas grandes.`,
        },
      ],
      itens: [
        { nome: "Chicote", texto: `O barulho assusta animais.` },
        { nome: "Laço/corda", texto: `Faz um teste de velocidade; se passar: imobiliza o alvo, -50% velocidade do alvo.` },
        { nome: "Iscas", qtd: 10 },
      ],
    },
    {
      id: "artifice",
      nome: "Artífice",
      grupo: "Sobrevivência/Cotidiano",
      descricao: `Produção e melhoria de itens e ferramentas.`,
      bonus: { "Inteligência": 2, "Velocidade": 1, "Engenharia": 2 },
      habilidades: [
        {
          nome: "Engenho-mestre",
          texto: `
            Pode fazer ou melhorar qualquer coisa, desde que tenha os materiais.
            Efeito: +3 em testes de engenharia; itens feitos têm +20% de qualidade e efeito.
            Evolução: a cada 5 de inteligência: +1 em testes de engenharia; a cada 6 de inteligência do usuário: +20% efeito e qualidade dos itens.`,
        },
      ],
      itens: [
        { nome: "Kit de engenharia", texto: `Permite carregar pequenas ferramentas e itens para conseguir montar coisas complexas em qualquer lugar.` },
        { nome: "Ferramentas de desmontagem", texto: `Permitem desmontar coisas para obter materiais e peças.` },
      ],
    },
    {
      id: "sobrevivente",
      nome: "Sobrevivente",
      grupo: "Sobrevivência/Cotidiano",
      descricao: `Sobrevivência em momentos extremos.`,
      bonus: { "Força": 1, "Defesa": 1, "Sobrevivência": 2 },
      habilidades: [
        {
          nome: "Bicho do mato",
          texto: `
            Possui facilidade em sobreviver em locais ou condições extremas.
            Efeito: +2 em testes de sobrevivência; +20% recuperação de fome e sede.
            Evolução: a cada 5 de força do usuário: +1 em testes de sobrevivência; a cada 6 de sobrevivência do usuário: +20% recuperação de fome e sede.`,
        },
      ],
      itens: [
        { nome: "Kit de sobrevivência", texto: `Contém o básico de que alguém precisa para sobreviver no meio do nada.` },
        { nome: "Faca", texto: `Pode ser usada para cortar galhos e mato.` },
        { nome: "Pederneira", texto: `Faz fogo.` },
      ],
    },
  ],

  // ---------------------------------------------------------------- PROFISSÕES
  profissoes: [
    {
      id: "ferreiro",
      nome: "Ferreiro",
      descricao: `Produz aço, armas e objetos metálicos.`,
      bonus: { "Geologia": 2, "Prestidigitação": 1 },
      areas: `+5 em testes de: serralheria, forja e refinamento.`,
      habilidades: [
        {
          nome: "Forjador",
          texto: `
            Permite criar, reforçar, refinar ou remendar armas e objetos de aço.
            Requisitos: uma estação de ferreiro (bigorna, fornalha e pedra de amolar) e o material que será usado.`,
        },
      ],
      itens: [
        { nome: "Martelo de Ferreiro", texto: `Consegue amassar o aço.` },
      ],
    },
    {
      id: "fazendeiro",
      nome: "Fazendeiro",
      descricao: `Cria plantações e cuida de colheitas.`,
      bonus: { "Natureza": 2, "Prestidigitação": 1 },
      areas: `+5 em testes de: jardinagem, cultivo e plantação.`,
      habilidades: [
        {
          nome: "Colheita",
          texto: `
            Consegue encontrar e colher facilmente alimentos naturais.
            Efeito: +20% chance de encontrar alimentos no mato.`,
        },
      ],
      itens: [
        { nome: "Chapéu de palha", texto: `Evita o sol quente no rosto; penalidades reduzidas por sol quente.` },
        { nome: "Enxada", texto: `Permite arar o chão e assim criar plantações.` },
      ],
    },
    {
      id: "comerciante",
      nome: "Comerciante",
      descricao: `Venda e comércio.`,
      bonus: { "Comércio": 3 },
      areas: `+5 em testes de: pechinchar, subornar, firmar acordos e negociar.`,
      habilidades: [
        {
          nome: "Pechincheiro",
          texto: `
            Mestre da lábia na hora de vender e comprar produtos.
            Efeito: -20% preços para comprar; +20% preço de coisas vendidas.`,
        },
      ],
      itens: [
        { nome: "Saquinho de moedas", texto: `Guarda dinheiro e tem 25% menos chances de ser roubado.` },
      ],
    },
    {
      id: "medico",
      nome: "Médico",
      descricao: `Cura e primeiros socorros.`,
      bonus: { "Medicina": 3 },
      areas: `+5 em testes de: primeiros socorros, resgate, produzir remédios e cura.`,
      habilidades: [
        {
          nome: "Até o último homem",
          texto: `
            Salva aliados à beira da morte.
            Efeito: cura ferimentos graves e sangramento dos aliados; se um aliado morrer (sem ser de forma visceral), pode trazê-lo de volta dentro daquele combate.
            Perde o turno quando usa a habilidade.`,
        },
      ],
      itens: [
        { nome: "Kit de primeiros socorros", texto: `Uma vez por dia: faz um aliado com menos de 20% do HP voltar a ter 50% do HP.` },
      ],
    },
    {
      id: "albergueiro",
      nome: "Albergueiro",
      descricao: `Dono ou funcionário de um albergue, taberna ou pousada.`,
      bonus: { "Carisma": 3 },
      areas: `+5 em testes de: hospedagem, descanso e alegrar.`,
      habilidades: [
        {
          nome: "Bons sonhos",
          texto: `
            Sempre deixa o repouso o mais confortável possível.
            Efeito: todo o time recebe +50% energia e felicidade ao descansar.`,
        },
      ],
      itens: [
        { nome: "Chaves da pousada", texto: `
          Indicam que você trabalha em uma pousada; tem abrigo grátis lá dentro.
          Pode girar 1d20; se cair 19 ou 20: dono da pousada.` },
      ],
    },
    {
      id: "cozinheiro",
      nome: "Cozinheiro",
      descricao: `Preparar refeições.`,
      bonus: { "Culinária": 3 },
      areas: `+5 em testes de: conseguir ingredientes, preparar refeições e preparar ingredientes.`,
      habilidades: [
        {
          nome: "Mestre-cuca",
          texto: `
            Um gênio da culinária.
            Efeito: comidas preparadas têm +50% recuperação de fome, energia e felicidade, e +50% efeitos bônus da comida.`,
        },
      ],
      itens: [
        { nome: "Panela", texto: `Permite cozinhar em qualquer lugar que tenha uma fogueira.` },
      ],
    },
    {
      id: "pescador",
      nome: "Pescador",
      descricao: `Pesca peixes e animais marinhos.`,
      bonus: { "Natureza": 3 },
      areas: `+5 em testes de: pesca, vida marinha e caçada (de peixes).`,
      habilidades: [
        {
          nome: "Velho pescador",
          texto: `
            Mestre na arte da pesca.
            Efeito: +25% força para pescar; peixes pegos possuem +25% tamanho e preço.`,
        },
      ],
      itens: [
        { nome: "Vara de pesca", texto: `Permite pescar em locais com bastante água.` },
        { nome: "Iscas de peixe", qtd: 10 },
      ],
    },
    {
      id: "minerador",
      nome: "Minerador",
      descricao: `Minerar cavernas e conseguir minérios.`,
      bonus: { "Geologia": 3 },
      areas: `+5 em testes de: mineração, exploração e geografia.`,
      habilidades: [
        {
          nome: "Braço de broca",
          texto: `
            Corpo totalmente apto a trabalhar nas minas.
            Efeito: +3 força ao minerar; +25% qualidade e preço de minérios encontrados.`,
        },
      ],
      itens: [
        { nome: "Picareta", texto: `Permite quebrar pedras, rochas e pedregulhos.` },
      ],
    },
    {
      id: "tecelao",
      nome: "Tecelão",
      descricao: `Tece e remenda roupas e tecidos.`,
      bonus: { "Arte": 3 },
      areas: `+5 em testes de: remendar, tecer e fabricação.`,
      habilidades: [
        {
          nome: "Mãos de agulha",
          texto: `
            Técnica precisa para tecer e remendar.
            Efeito: +25% velocidade ao tecer; +25% qualidade e preço de peças tecidas.`,
        },
      ],
      itens: [
        { nome: "Novelo e agulha", texto: `Permitem tecer em qualquer lugar durante um descanso; tecer recupera alegria e um pouco de energia.` },
      ],
    },
    {
      id: "mensageiro",
      nome: "Mensageiro",
      descricao: `Manda mensagens e recados de um lugar ao outro.`,
      bonus: { "Exploração": 3 },
      areas: `+5 em testes de: viagem e localização.`,
      habilidades: [
        {
          nome: "Pombo-correio",
          texto: `
            Jamais atrasará uma entrega.
            Efeito: +25% velocidade quando estiver carregando uma entrega (apenas para correr); sempre sabe o caminho mais rápido para chegar ao local de entrega.`,
        },
      ],
      itens: [
        { nome: "Bolsa de carteiro", espaco: 10, texto: `
          +10 inventário.
          Permite guardar cartas, envelopes e caixas e levá-los de um lugar ao outro sem sofrer um arranhão.` },
      ],
    },
    {
      id: "escriba",
      nome: "Escriba",
      descricao: `Escreve contos e documentos.`,
      bonus: { "Arte": 3 },
      areas: `+5 em testes de: caligrafia, escritura, desenho e análise.`,
      habilidades: [
        {
          nome: "Contador de contos",
          texto: `
            Um gênio da escrita.
            Efeito: +20% velocidade ao escrever algo; +25% preço por suas anotações; tudo que anota é preciso e exato.`,
        },
      ],
      itens: [
        { nome: "Caneta e tinta", texto: `Permitem escrever em qualquer lugar, desde que não esteja em tumulto.` },
        { nome: "Papéis", qtd: 10 },
      ],
    },
    {
      id: "bibliotecario",
      nome: "Bibliotecário",
      descricao: `Trabalha em uma biblioteca e adora carregar livros.`,
      bonus: { "Inteligência": 3 },
      areas: `+5 em testes de: saberes gerais, leitura e organização.`,
      habilidades: [
        {
          nome: "Biblioteca mental",
          texto: `
            Leu tantos livros que sua mente se lotou com eles.
            Efeito: +25% velocidade de leitura; pode pedir para o mestre um teste de 1d20 puro; se tirar >15 = se lembra de um livro que leu com aquela informação.`,
        },
      ],
      itens: [
        { nome: "Óculos de leitura", texto: `+5 em testes de percepção.` },
        { nome: "Livro pessoal", texto: `1 livro contendo TODAS as informações de uma área específica.` },
      ],
    },
    {
      id: "sacerdote",
      nome: "Sacerdote",
      descricao: `Faz rituais e concede bênçãos.`,
      bonus: { "Religião": 3 },
      areas: `+5 em testes de: rituais e bênçãos.`,
      habilidades: [
        {
          nome: "Filho da fé",
          texto: `
            Um Arauto de algum Deus, sempre vigiado pela entidade.
            Efeito: cura maldições e efeitos negativos de aliados próximos.`,
        },
      ],
      itens: [
        { nome: "Cajado ritualístico", texto: `
          Abençoa aliados.
          +25% de HP para aliados abençoados (apenas por cena).` },
      ],
    },
    {
      id: "guarda",
      nome: "Guarda",
      descricao: `Protege reinos, vilarejos e comboios em troca de dinheiro.`,
      bonus: { "Luta": 3 },
      areas: `+5 em testes de: proteção e escolta.`,
      habilidades: [
        {
          nome: "Ao seu serviço",
          texto: `
            Sempre se dedica ao máximo dentro do trabalho.
            Efeito: enquanto estiver trabalhando para alguém: +3 força e defesa.`,
        },
      ],
      itens: [
        { nome: "Estandarte", texto: `+3 de defesa para todos os aliados.` },
      ],
    },
    {
      id: "artesao",
      nome: "Artesão",
      descricao: `Faz objetos e ferramentas.`,
      bonus: { "Engenharia": 3 },
      areas: `+5 em testes de: carpintaria, artesanato e fabricação.`,
      habilidades: [
        {
          nome: "Mãos precisas",
          texto: `
            Mãos perfeitas para fazer detalhes pequenos e precisos.
            Efeito: consegue fazer objetos perfeitos; +25% qualidade e preço desses objetos.`,
        },
      ],
      itens: [
        { nome: "Formão", texto: `Permite esculpir e entalhar madeira.` },
        { nome: "Chave de fenda", texto: `Permite parafusar e construir objetos engenhosos.` },
      ],
    },
    {
      id: "andarilho",
      nome: "Andarilho",
      descricao: `Vaga e caminha por dias.`,
      bonus: { "Exploração": 3 },
      areas: `+5 em testes de: sobrevivência, acampamento, viagem e localização.`,
      habilidades: [
        {
          nome: "Caminhante incansável",
          texto: `
            Anda por dias e dias sem se cansar.
            Efeito: +50% energia; anda dois turnos para gastar energia em caminhada.`,
        },
      ],
      itens: [
        { nome: "Mochila pequena", espaco: 5, texto: `+5 inventário.` },
      ],
    },
    {
      id: "biologo",
      nome: "Biólogo",
      descricao: `Estudo e conhecimento sobre a natureza.`,
      bonus: { "Natureza": 3 },
      areas: `+5 em testes de: análise e conhecimento de criaturas.`,
      habilidades: [
        {
          nome: "Conhecimento natural",
          texto: `
            Sabe tudo sobre as criaturas do mundo.
            Efeito: pode fazer perguntas sobre criaturas para o mestre.`,
        },
      ],
      itens: [
        { nome: "Caderno de anotações", texto: `Pode anotar características sobre criaturas; e pode usar essas anotações para estudar criaturas.` },
      ],
    },
    {
      id: "runico",
      nome: "Rúnico",
      descricao: `Estudo de magia, runas e coisas arcanas.`,
      bonus: { "Magia": 3 },
      areas: `+5 em testes de: runas, estudo, rituais e feitiços.`,
      habilidades: [
        {
          nome: "Preparação rúnica",
          texto: `
            Consegue criar e moldar uma runa mágica.
            Efeito: cria uma runa durante a cena e define o que a runa faz; quanto mais complexa a runa, maior a chance de falhar e mais mana gasta.`,
        },
      ],
      itens: [
        { nome: "Orbe de mana", texto: `Concede +25% de mana ao usuário.` },
      ],
    },
    {
      id: "cacador-de-dungeon",
      nome: "Caçador de Dungeon",
      descricao: `Entra nas Dungeons em busca de tesouros.`,
      bonus: { "Exploração": 3 },
      areas: `+5 em testes feitos dentro de uma Dungeon.`,
      habilidades: [
        {
          nome: "Senso de Aventureiro",
          texto: `
            Permite ao usuário girar 1d20 para que seu senso de aventureiro lhe diga coisas como:
            Qual o caminho certo, onde tem tesouros, se tem armadilhas ou não, onde costuma ter monstros etc.
            11 ou mais: sabe exatamente.
            10 ou menos: não faz ideia.`,
        },
      ],
      itens: [
        { nome: "Kit de mapas", texto: `Permite anotar todo o trajeto já feito, evitando se perder.` },
      ],
    },
  ],

  // ---------------------------------------------------------------- HABILIDADES GERAIS
  // tipo: "comum" ou "mestra"
  gerais: [
    {
      id: "agarrar",
      nome: "Agarrar",
      tipo: "comum",
      texto: `
        Se aproxima do alvo e o agarra, puxando-o para perto e imobilizando-o.
        Custo: 5 energia.
        Efeito: se o alvo for atingido: entra em modo Imobilizado (não pode se mover e fica com -50% da velocidade).
        Consequências: enquanto estiver segurando o alvo: não pode se defender ou se mover; fica aberto a golpes do alvo.
        Requisito: 4 de força e defesa.`,
    },
    {
      id: "aparar-projetil",
      nome: "Aparar projétil",
      tipo: "comum",
      texto: `
        Consegue calcular a trajetória de um projétil e bloqueá-lo ainda no ar.
        Custo: 3 energia.
        Efeito: bloqueia projéteis vindos em sua direção.
        Requisitos: 7 de velocidade e 5 de inteligência.`,
    },
    {
      id: "arcano-astuto",
      nome: "Arcano astuto",
      tipo: "comum",
      texto: `
        Consegue preparar e usar magias com velocidade e prática excelentes.
        Custo: 5 energia.
        Efeito: magias longas têm -1 tempo de preparo; magias comuns se tornam magias rápidas.
        Requisitos: 6 de magia.`,
    },
    {
      id: "ate-os-ossos",
      nome: "Até os ossos",
      tipo: "comum",
      texto: `
        Consegue extrair o máximo dos loots de criaturas, aproveitando cada pedaço.
        Efeito: +25% loots de criaturas.
        Requisito: 11 de culinária.`,
    },
    {
      id: "acao-agil",
      nome: "Ação ágil",
      tipo: "comum",
      texto: `
        Força o corpo a agir mais rápido que o inimigo, conseguindo atacar uma segunda vez no mesmo ataque.
        Custo: 20 energia.
        Efeito: +1 ataque sequente; a cada 10 de velocidade aumenta +1 ataque sequente; cada ataque sequente gasta +20 de energia.
        Requisito: 10 velocidade e 5 luta.`,
    },
    {
      id: "calculo-genioso",
      nome: "Cálculo genial",
      tipo: "comum",
      texto: `
        Consegue prever movimentos ao seu redor e assim agir antes que eles aconteçam.
        Efeito: pode evitar ou alterar uma ação antes que ela aconteça.
        Usos: 1 por cena.
        Requisitos: 11 de inteligência.`,
    },
    {
      id: "combate-artistico",
      nome: "Combate artístico",
      tipo: "comum",
      texto: `
        Consegue lutar de forma performática e artística.
        Efeito: pode girar artes no lugar de luta em um combate.
        Requisito: 7 de artes e 5 de velocidade.`,
    },
    {
      id: "contra-ataque",
      nome: "Contra-ataque",
      tipo: "comum",
      texto: `
        Defende um golpe do inimigo e devolve um golpe com mais força.
        Custo: 5 energia.
        Efeito: +1 no próximo teste de ataque.
        Condição: precisa ter defendido um golpe.
        Requisito: 3 de luta.`,
    },
    {
      id: "desvio-focado",
      nome: "Desvio focado",
      tipo: "comum",
      texto: `
        Se concentra totalmente em desviar de golpes.
        Prazo: cada turno gasta +3 energia; até desativar.
        Efeito: +3 em testes de desvio e concentração.
        Consequências: durante o uso da habilidade: ataques possuem -3 em testes.
        Requisito: 6 de velocidade.`,
    },
    {
      id: "deteccao-de-mana",
      nome: "Detecção de mana",
      tipo: "comum",
      texto: `
        Consegue sentir criaturas, pessoas ou magias através da mana.
        Requisito: 15 magia.`,
    },
    {
      id: "finta",
      nome: "Finta",
      tipo: "comum",
      texto: `
        Finge que vai atacar o oponente e logo depois muda a direção ou o tipo do golpe, enganando o inimigo.
        Custo: 5 energia.
        Efeito: próximo golpe vai ignorar a defesa do alvo.
        Requisitos: 3 em luta e 6 em velocidade ou carisma.`,
    },
    {
      id: "flagelar",
      nome: "Flagelar",
      tipo: "comum",
      texto: `
        Troca HP por bônus de dano.
        Efeito: a cada 5 pontos de HP gastos, ganha +1 dado no próximo golpe.
        Requisito: ser combatente.`,
    },
    {
      id: "folego-extra",
      nome: "Fôlego extra",
      tipo: "comum",
      texto: `
        Extrapola os limites do corpo para conseguir ter mais ações.
        Custo: 5 HP.
        Efeito: perde HP em troca de ganhar +5 energia.
        Requisito: 6 de estamina.`,
    },
    {
      id: "gala-de-novela",
      nome: "Galã de novela",
      tipo: "comum",
      texto: `
        Tem um estilo e charme extremamente atraentes.
        Efeito: +3 em testes de charme e seduzir.
        Requisitos: 11 de carisma.`,
    },
    {
      id: "golpe-duplo",
      nome: "Golpe duplo",
      tipo: "comum",
      texto: `
        Força seu corpo ao máximo para conseguir dar um segundo golpe.
        Custo: 15 energia.
        Efeito: +1 golpe naquele turno.
        Consequência: próximo turno fica sem agir.
        Requisito: 4 de força e velocidade.`,
    },
    {
      id: "golpe-forte",
      nome: "Golpe forte",
      tipo: "comum",
      texto: `
        Concentra toda sua força em um único e poderoso golpe.
        Custo: 10 energia.
        Efeito: próximo golpe terá +3 de força.
        Evolução: a cada 20 de energia: aumenta +1 força.
        Requisito: 6 de força.`,
    },
    {
      id: "golpe-pesado",
      nome: "Golpe pesado",
      tipo: "comum",
      texto: `
        Se concentra em desferir um poderoso golpe com toda sua força.
        Custo: 20 energia.
        Preparação: 1 turno sem agir.
        Efeito: no próximo golpe: +5 força e +3 dano base.
        Evolução: a cada 20 de energia: +1 força e +3 dano.
        Requisito: 11 de força.`,
    },
    {
      id: "golpe-veloz",
      nome: "Golpe veloz",
      tipo: "comum",
      texto: `
        Desfere um golpe ágil, priorizando o acerto em vez do dano.
        Custo: 5 energia.
        Efeito: -2 força e +2 velocidade durante o golpe, facilitando acertar o oponente.
        Evolução: a cada 5 de energia: -1 força e +1 velocidade; limite: até a força ficar em 0.
        Requisito: 4 de velocidade e luta.`,
    },
    {
      id: "ilusionista-nato",
      nome: "Ilusionista nato",
      tipo: "comum",
      texto: `
        Consegue enganar pessoas e inimigos com facilidade.
        Efeito: +3 em testes de enganação ou ilusão.
        Requisito: 6 de carisma.`,
    },
    {
      id: "investida",
      nome: "Investida",
      tipo: "comum",
      texto: `
        Avança rapidamente em uma direção com toda a força.
        Custo: 15 energia.
        Prazo: 1 turno.
        Efeito: +3 velocidade.
        A cada 20 de energia: +1 velocidade.
        Requisito: 6 de velocidade.`,
    },
    {
      id: "investigar-geodos",
      nome: "Investigar geodos",
      tipo: "comum",
      texto: `
        Pode identificar geodos naturais e encontrar minérios raros dentro deles.
        Efeito: sempre que fizer uma vasculha, gira 1d20, onde >15 = encontra um geodo; após abrir o geodo, gira 1d100 para ver se tinha um minério ou não.
        Requisitos: 11 de geologia.`,
    },
    {
      id: "mecanica-avancada",
      nome: "Mecânica avançada",
      tipo: "comum",
      texto: `
        Domina tanto a engenharia e a sucata que pode criar itens mecânicos funcionais.
        Efeito: permite criar invenções mecânicas.
        Requisito: 11 de engenharia.`,
    },
    {
      id: "olho-de-ouro",
      nome: "Olho de ouro",
      tipo: "comum",
      texto: `
        Consegue saber e calcular o preço de objetos e itens apenas olhando.
        Efeito: pode ver a tabela de preços do mestre.
        Requisitos: 11 de comércio.`,
    },
    {
      id: "passo-agil",
      nome: "Passo ágil",
      tipo: "comum",
      texto: `
        Força as pernas em uma única arrancada com toda a força.
        Custo: 5 energia.
        Efeito: +3 velocidade (não conta para ataques).
        Prazo: aquele turno.
        Requisito: 6 de velocidade.`,
    },
    {
      id: "pele-de-aco",
      nome: "Pele de aço",
      tipo: "comum",
      texto: `
        Entra em pose defensiva e contrai os músculos.
        Custo: 10 energia.
        Prazo: 1 turno.
        Efeito: +3 defesa.
        Evolução: a cada 20 de energia: +1 defesa.
        Consequência: não pode se mover enquanto a habilidade estiver ativa.
        Requisito: 6 de defesa.`,
    },
    {
      id: "perfuracao-precisa",
      nome: "Perfuração precisa",
      tipo: "comum",
      texto: `
        Sabe os pontos fracos de qualquer ser vivo (não mágico).
        Custo: 15 energia.
        Efeito: atinge um ponto vital do alvo, causando hemorragia e o dobro de dano.
        Requisito: 11 de medicina.`,
    },
    {
      id: "pressao-constante",
      nome: "Pressão constante",
      tipo: "comum",
      texto: `
        Avança em um combate corpo a corpo e começa a pressionar o alvo, sem espaço para reação.
        Efeito: inimigo fica sob pressão (não pode sair do lugar, e se ficar distraído recebe um golpe que ignora 50% da defesa).
        Custo: 10 energia.
        Consequência: se usar outra habilidade que não envolva a pressão constante: a pressão se encerra.
        Requisito: 6 de luta.`,
    },
    {
      id: "quebra-escudo",
      nome: "Quebra-escudo",
      tipo: "comum",
      texto: `
        Desfere um golpe pesado na defesa do inimigo.
        Custo: 15 energia.
        Efeito: +1 força; se acertar o golpe: -3 defesa para o alvo.
        Prazo: 5 rodadas.
        Evolução: a cada 15 de energia: +1 força e +1 Debuff para o alvo.
        Requisito: 10 de força.`,
    },
    {
      id: "ragebait",
      nome: "Ragebait",
      tipo: "comum",
      texto: `
        Consegue irritar qualquer pessoa apenas com a lábia.
        Efeito: +3 em testes de carisma para irritar ou provocar alguém.
        Requisitos: 11 de carisma.`,
    },
    {
      id: "rugido",
      nome: "Rugido",
      tipo: "comum",
      texto: `
        Solta um enorme rugido estrondoso que assusta criaturas fracas.
        Custo: 5 energia.
        Efeito: criaturas próximas a você que forem mais fracas ficarão com -5 em todos os testes.
        Requisito: ser de raça bestial.`,
    },
    {
      id: "vasculha-avancada",
      nome: "Vasculha avançada",
      tipo: "comum",
      texto: `
        Força a visão, audição e olfato para conseguir vasculhar áreas maiores.
        Custo: 10 energia.
        Efeito: +3 em testes de percepção.
        Requisito: 6 de inteligência.`,
    },
    {
      id: "veterano-das-terras",
      nome: "Veterano das terras",
      tipo: "comum",
      texto: `
        Sabe exatamente onde encontrar cada criatura, planta ou material da natureza.
        Efeito: recebe informações e dicas de onde encontrar coisas naturais.
        Requisito: 11 de exploração.`,
    },
    {
      id: "voz-de-comando",
      nome: "Voz de comando",
      tipo: "comum",
      texto: `
        Sua voz é firme e imponente, como um general dando ordens a seus soldados.
        Efeito: aliados motivados ganham +2 em todos os testes; inimigos intimidados ficam com -2 em todos os testes.
        Requisito: 6 de força e 11 de carisma.`,
    },
    {
      id: "golpe-titanico",
      nome: "Golpe Titânico",
      tipo: "mestra",
      texto: `
        Desfere de cima a baixo um golpe de força colossal.
        Custo: 50 energia.
        Efeito: próximo golpe causará uma área de impacto destrutivo ao redor; +10 força; causa metade do dano do golpe em dano de impacto até 15 metros ao redor.
        Evolução: a cada 50 de energia: aumenta +3 força e +5 metros.
        Requisito: 26 de força.`,
    },
    {
      id: "passo-relampago",
      nome: "Passo relâmpago",
      tipo: "mestra",
      texto: `
        Se move rápido como um relâmpago, enxergando tudo em câmera lenta e conseguindo até agir mais rápido que tudo.
        Custo: 70 energia.
        Efeito: +7 velocidade; +1 ação no turno; pode fazer esquivas perfeitas.
        Prazo: aquele turno.
        Requisito: 26 de velocidade.`,
    },
  ],
};
