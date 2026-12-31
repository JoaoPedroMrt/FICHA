/*
  REGRAS DO ASCENSUM

  Contas da ficha, das criaturas, dos dados e do relógio. Nada aqui mexe na
  página: as funções recebem a ficha e devolvem números. Os valores usados (5 por
  Defesa, 20 de espaço, perda de fome...) vêm de dados.js, em "regras".
*/
const Regras = (() => {
  "use strict";

  const BARRAS = [
    { id: "hp", nome: "HP" },
    { id: "energia", nome: "Energia" },
    { id: "mana", nome: "Mana" },
    { id: "fome", nome: "Fome" },
    { id: "sede", nome: "Sede" },
    { id: "felicidade", nome: "Felicidade" },
    { id: "armadura", nome: "Armadura" },
  ];
  const GASTAS_PELO_TEMPO = ["fome", "sede"];

  // Bestiário: a criatura tem outras barras e listas de slots, com texto livre em cada campo.
  const BARRAS_CRIATURA = [
    { id: "vida", nome: "Vida" },
    { id: "energia", nome: "Energia" },
    { id: "mana", nome: "Mana" },
    { id: "armadura", nome: "Armadura" },
  ];
  const SLOTS = {
    ataques: ["nome", "dano", "efeito", "descricao"],
    habilidades: ["nome", "dano", "efeito", "descricao"],
    loots: ["nome", "quantidade", "descricao"],
  };
  const LIMITE_DESFAZER = 50;

  let C = null; // catálogo pronto para consulta, montado a partir de dados.js

  // ------------------------------------------------------------ utilidades
  const semAcento = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const idDe = (nome) => semAcento(nome).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const linhas = (t) => String(t ?? "").split("\n").map((l) => l.trim()).filter(Boolean).join("\n");
  const inteiro = (v, padrao = 0) => {
    const n = Math.trunc(Number(v));
    return Number.isFinite(n) ? n : padrao;
  };
  const txt = (v) => (typeof v === "string" || typeof v === "number" ? String(v) : "");
  const somar = (lista, f) => lista.reduce((s, x) => s + f(x), 0);
  const novoId = (letra) => letra + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  // ------------------------------------------------------------ catálogo
  function carregar(bruto) {
    const erros = [];
    const valor = (tipo) => (nome) => ({ id: idDe(nome), nome, tipo });
    const atributos = bruto.atributos.map(valor("atributo"));
    const pericias = bruto.pericias.map(valor("pericia"));
    const mapa = (...listas) => new Map(listas.flat().map((v) => [v.id, v]));
    const valores = mapa(atributos, pericias);

    const lerBonus = (bonus, onde, conhecidos = valores) =>
      Object.entries(bonus || {}).flatMap(([nome, n]) => {
        const v = conhecidos.get(idDe(nome));
        if (v) return [{ id: v.id, nome: v.nome, valor: Number(n) || 0 }];
        erros.push(`${onde}: "${nome}" não é atributo nem perícia.`);
        return [];
      });

    // chave: identifica de onde veio cada habilidade e cada item base
    const ler = (e, chave) => ({
      ...e,
      chave,
      nome: e.nome || "(sem nome)",
      descricao: linhas(e.descricao),
      cultura: linhas(e.cultura),
      areas: linhas(e.areas),
      bonus: lerBonus(e.bonus, e.nome),
      habilidades: (e.habilidades || []).map((h) => ({ nome: h.nome, texto: linhas(h.texto) })),
      itens: (e.itens || []).map((i, n) => ({
        nome: i.nome,
        texto: linhas(i.texto),
        qtd: i.qtd || 1,
        espaco: i.espaco || 0,
        base: `${chave}@${n}`,
      })),
    });
    const indice = (lista, onde) => {
      const m = new Map();
      for (const e of lista) {
        if (!e.id) erros.push(`${onde}: falta o id de "${e.nome}".`);
        else if (m.has(e.id)) erros.push(`${onde}: o id "${e.id}" aparece duas vezes.`);
        m.set(e.id, e);
      }
      return m;
    };

    const racas = bruto.racas.map((r) => ({
      ...ler(r, `raca:${r.id}`),
      status: r.status || {},
      semirracas: (r.semirracas || []).map((s) => ler(s, `semirraca:${r.id}/${s.id}`)),
    }));
    const classes = bruto.classes.map((c) => ler(c, `classe:${c.id}`));
    const profissoes = bruto.profissoes.map((p) => ler(p, `profissao:${p.id}`));
    const gerais = bruto.gerais.map((g) => ler({ ...g, tipo: g.tipo === "mestra" ? "mestra" : "comum", habilidades: [g] }, `geral:${g.id}`));
    racas.forEach((r) => indice(r.semirracas, r.nome));

    const porId = {
      raca: indice(racas, "Raças"),
      classe: indice(classes, "Classes"),
      profissao: indice(profissoes, "Profissões"),
      geral: indice(gerais, "Habilidades gerais"),
    };
    const emVezes = (soma, onde, conhecidos) => lerBonus(soma, onde, conhecidos).map(({ id, nome, valor: vezes }) => ({ id, nome, vezes }));

    // Criaturas: os atributos dos personagens e só algumas perícias.
    const dasCriaturas = bruto.regras.criaturas;
    const criatura = { atributos, pericias: dasCriaturas.pericias.map(valor("pericia")) };
    criatura.valores = mapa(criatura.atributos, criatura.pericias);
    const regras = {
      ...bruto.regras,
      barras: Object.fromEntries(
        Object.entries(bruto.regras.barras).map(([id, b]) => [id, { raca: b.raca, soma: emVezes(b.soma, `regras de ${id}`), minimo: inteiro(b.minimo) }]),
      ),
      inventario: { base: bruto.regras.inventario.base, soma: emVezes(bruto.regras.inventario.soma, "regras do inventário") },
      potencial: Number(bruto.regras.potencial) || 5,
      criaturas: {
        ...dasCriaturas,
        barras: Object.fromEntries(
          Object.entries(dasCriaturas.barras).map(([id, b]) => [id, { soma: emVezes(b.soma, `regras de ${id} das criaturas`, criatura.valores), minimo: inteiro(b.minimo) }]),
        ),
      },
    };

    C = {
      atributos, pericias, valores, criatura, racas, classes, profissoes, gerais, regras, erros,
      moedas: bruto.moedas,
      raca: (id) => porId.raca.get(id) || null,
      semirraca: (raca, id) => porId.raca.get(raca)?.semirracas.find((s) => s.id === id) || null,
      classe: (id) => porId.classe.get(id) || null,
      profissao: (id) => porId.profissao.get(id) || null,
      geral: (id) => porId.geral.get(id) || null,
    };
    return C;
  }

  // ------------------------------------------------------------ ficha
  function novaFicha() {
    return {
      id: novoId("f"),
      nome: "",
      jogador: "",
      raca: null,
      semirraca: null,
      classe: null,
      profissao: null,
      escolhas: { atributos: [], pericias: [] }, // bônus "à escolha" de Humano e Demônio
      pontos: {},
      falta: {}, // quanto falta para cada barra encher (o dano, a fome gasta...)
      ajuste: {}, // soma manual ao máximo de cada barra
      armaduraBase: 0, // digitada na barra de Armadura: soma com a defesa da armadura em uso
      usa: { armadura: false, arma: false, armaSecundaria: false }, // sem uso, a peça some da ficha, mas os textos ficam guardados
      armadura: { nome: "", defesa: "", bonus: "", descricao: "", habilidade: "" },
      arma: { nome: "", dano: "", potencial: "", descricao: "", habilidade: "" },
      armaSecundaria: { nome: "", dano: "", potencial: "", descricao: "", habilidade: "" },
      espacoExtra: 0,
      itens: [],
      poder: { nome: "", nivel: 1, texto: "" },
      gerais: [], // ids das habilidades gerais aprendidas
      edicoes: {}, // só o que o jogador mudou nas habilidades, por chave
      moedas: Object.fromEntries(C.moedas.map((m) => [m.id, 0])),
      xp: 0,
      cadeado: false,
    };
  }

  // Recebe qualquer objeto (arquivo importado, versão antiga) e devolve uma ficha válida.
  function normalizar(o) {
    if (!o || typeof o !== "object" || Array.isArray(o)) throw new Error("ficha inválida");
    const f = novaFicha();
    const id = (v) => (typeof v === "string" && v ? v : null);
    const textos = (base, v) => Object.fromEntries(Object.keys(base).map((k) => [k, txt(v?.[k])]));
    const idsDe = (v, tipo) => (Array.isArray(v) ? v : []).map((x) => (C.valores.get(x)?.tipo === tipo ? x : null));

    if (id(o.id)) f.id = o.id;
    f.nome = txt(o.nome);
    f.jogador = txt(o.jogador);
    for (const k of ["raca", "semirraca", "classe", "profissao"]) f[k] = id(o[k]);
    f.escolhas = { atributos: idsDe(o.escolhas?.atributos, "atributo"), pericias: idsDe(o.escolhas?.pericias, "pericia") };
    for (const v of C.valores.keys()) {
      const n = inteiro(o.pontos?.[v]);
      if (n) f.pontos[v] = n;
    }
    for (const { id: b } of BARRAS) {
      const falta = Math.max(0, inteiro(o.falta?.[b]));
      const ajuste = inteiro(o.ajuste?.[b]);
      if (falta) f.falta[b] = falta;
      if (ajuste) f.ajuste[b] = ajuste;
    }
    f.armaduraBase = Math.max(0, inteiro(o.armaduraBase));
    for (const peca of Object.keys(f.usa)) {
      f[peca] = textos(f[peca], o[peca]);
      // ficha antiga não diz o que está em uso: vale se tem algo escrito
      const usa = o.usa?.[peca];
      f.usa[peca] = typeof usa === "boolean" ? usa : Object.values(f[peca]).some((t) => t.trim());
    }
    f.espacoExtra = inteiro(o.espacoExtra);
    f.itens = (Array.isArray(o.itens) ? o.itens : []).filter((i) => i && typeof i === "object").map((i) => ({
      id: novoId("i"),
      nome: txt(i.nome),
      texto: txt(i.texto),
      qtd: Math.max(0, inteiro(i.qtd, 1)),
      espaco: Math.max(0, inteiro(i.espaco)),
      base: id(i.base),
    }));
    f.poder = { nome: txt(o.poder?.nome), nivel: Math.max(0, inteiro(o.poder?.nivel, 1)), texto: txt(o.poder?.texto) };
    f.gerais = [...new Set((Array.isArray(o.gerais) ? o.gerais : []).filter(id))];
    for (const [chave, e] of Object.entries(o.edicoes || {})) {
      const r = {};
      if (e?.nivel !== undefined) r.nivel = Math.max(0, inteiro(e.nivel, 1));
      if (typeof e?.nome === "string") r.nome = e.nome;
      if (typeof e?.texto === "string") r.texto = e.texto;
      if (Object.keys(r).length) f.edicoes[chave] = r;
    }
    for (const m of C.moedas) f.moedas[m.id] = Math.max(0, inteiro(o.moedas?.[m.id]));
    f.xp = Math.max(0, inteiro(o.xp));
    f.cadeado = o.cadeado === true;
    return f;
  }

  // ------------------------------------------------------------ bônus e totais
  // Raça, semirraça, classe e profissão escolhidas (só as que existem no catálogo).
  const origens = (f) =>
    [C.raca(f.raca), C.semirraca(f.raca, f.semirraca), C.classe(f.classe), C.profissao(f.profissao)].filter(Boolean);

  // { forca: [{ valor: 2, de: "Orc" }, ...], ... }
  function bonus(f) {
    const mapa = {};
    const incluir = (id, valor, de) => (mapa[id] ??= []).push({ valor, de });
    for (const e of origens(f)) for (const b of e.bonus) incluir(b.id, b.valor, e.nome);
    const raca = C.raca(f.raca);
    if (raca?.escolha) {
      for (const tipo of ["atributos", "pericias"]) {
        const vale = f.escolhas[tipo].slice(0, raca.escolha[tipo] || 0).filter(Boolean);
        for (const id of new Set(vale)) incluir(id, 1, `${raca.nome}, à escolha`);
      }
    }
    return mapa;
  }

  const total = (f, id, b = bonus(f)) => (f.pontos[id] || 0) + somar(b[id] || [], (x) => x.valor);

  // O valor de defesa é guardado como texto: vazio ou inválido vale 0, e decimal é arredondado para baixo só aqui, na conta.
  function defesaDaArmadura(f) {
    const n = Math.floor(Number(f.armadura.defesa.replace(",", ".")));
    return Number.isFinite(n) ? n : 0;
  }

  // Máximo de cada barra e a conta que levou a ele. max null = a barra não existe.
  // "minimo" só vem quando foi ele que valeu, porque a conta deu menos.
  function maximos(f) {
    const raca = C.raca(f.raca);
    const b = bonus(f);
    const r = {};
    for (const { id } of BARRAS) {
      if (id === "felicidade") {
        r[id] = { max: C.regras.felicidade, partes: [], ajuste: 0, minimo: null };
        continue;
      }
      if (id === "armadura") { // também não depende da raça: base digitada na barra + armadura em uso
        const partes = f.usa.armadura ? [{ nome: "armadura", valor: defesaDaArmadura(f) }] : [];
        const conta = f.armaduraBase + somar(partes, (p) => p.valor);
        r[id] = { max: Math.max(0, conta), partes, ajuste: 0, minimo: conta < 0 ? 0 : null };
        continue;
      }
      const regra = C.regras.barras[id];
      const base = raca?.status[regra.raca] ?? null;
      if (base === null) {
        r[id] = { max: null, partes: [], ajuste: 0, minimo: null };
        continue;
      }
      const partes = [{ nome: raca.nome, valor: base }];
      for (const { id: v, nome, vezes } of regra.soma) {
        const t = total(f, v, b);
        partes.push({ nome, valor: t * vezes, conta: `${t} × ${vezes}` });
      }
      const ajuste = f.ajuste[id] || 0;
      const conta = somar(partes, (p) => p.valor) + ajuste;
      r[id] = { max: Math.max(regra.minimo, conta), partes, ajuste, minimo: conta < regra.minimo ? regra.minimo : null };
    }
    return r;
  }

  // O valor atual é o máximo menos o que falta. Assim, ficha nova nasce cheia, e
  // subir ou baixar um atributo muda o máximo sem apagar nem curar o dano levado.
  const atual = (f, id, max = maximos(f)[id].max) => (max === null ? null : Math.max(0, max - (f.falta[id] || 0)));

  function definirAtual(f, id, valor, max = maximos(f)[id].max) {
    if (max === null) return;
    const novo = Math.max(0, Math.min(max, valor));
    // sem a armadura, o dano guardado pode passar do máximo: se a barra não muda de valor, ele fica como está
    if (id === "armadura" && novo === atual(f, id, max)) return;
    const falta = max - novo;
    if (falta) f.falta[id] = falta;
    else delete f.falta[id];
  }

  // ------------------------------------------------------------ habilidades
  // Tudo que a ficha tem, já com as edições do jogador por cima do texto original.
  function habilidades(f) {
    const lista = [];
    const incluir = (grupo, e) =>
      e?.habilidades.forEach((original, i) => {
        const chave = `${e.chave}#${i}`;
        const edicao = f.edicoes[chave] || {};
        lista.push({
          chave, grupo, original,
          origem: e.chave,
          de: e.nome,
          nivel: edicao.nivel ?? 1,
          nome: edicao.nome ?? original.nome,
          texto: edicao.texto ?? original.texto,
          textoEditado: edicao.nome !== undefined || edicao.texto !== undefined,
        });
      });
    incluir("raca", C.raca(f.raca));
    incluir("raca", C.semirraca(f.raca, f.semirraca));
    incluir("classe", C.classe(f.classe));
    incluir("profissao", C.profissao(f.profissao));
    f.gerais.forEach((id) => incluir("geral", C.geral(id)));
    return lista;
  }

  // campo: "nivel", "nome" ou "texto". Igual ao original = não guarda nada.
  function editarHabilidade(f, chave, campo, valor) {
    const h = habilidades(f).find((x) => x.chave === chave);
    if (!h) return;
    const original = campo === "nivel" ? 1 : h.original[campo];
    const e = { ...f.edicoes[chave] };
    if (valor === original) delete e[campo];
    else e[campo] = valor;
    if (Object.keys(e).length) f.edicoes[chave] = e;
    else delete f.edicoes[chave];
  }

  // troca: { raca, semirraca }, { classe } ou { profissao }
  function edicoesPerdidas(f, troca) {
    const ficam = new Set(origens({ ...f, ...troca }).map((e) => e.chave));
    return habilidades(f).filter((h) => h.grupo !== "geral" && f.edicoes[h.chave] && !ficam.has(h.origem));
  }

  // Bônus e habilidades são calculados a partir da escolha, então trocar a raça
  // não encosta no que veio da classe ou da profissão.
  function trocar(f, troca) {
    for (const h of edicoesPerdidas(f, troca)) delete f.edicoes[h.chave];
    if ("raca" in troca && troca.raca !== f.raca) f.escolhas = { atributos: [], pericias: [] };
    Object.assign(f, troca);
  }

  // ------------------------------------------------------------ inventário
  function inventario(f) {
    const b = bonus(f);
    const { base, soma } = C.regras.inventario;
    const partes = soma.map(({ id, nome, vezes }) => ({ nome, valor: total(f, id, b) * vezes }));
    const espaco = Math.max(0, base + somar(partes, (p) => p.valor) + f.espacoExtra);
    const usado = somar(f.itens, (i) => i.qtd);
    return { base, partes, espaco, usado, livre: espaco - usado };
  }

  const itensBaseFaltando = (f) => {
    const tem = new Set(f.itens.map((i) => i.base));
    return origens(f).flatMap((e) => e.itens).filter((i) => !tem.has(i.base));
  };

  // Coloca os itens que couberem. Mochilas entram primeiro, porque abrem espaço.
  function pegarItensBase(f) {
    const entraram = [], ficaram = [];
    for (const i of itensBaseFaltando(f).sort((a, b) => b.espaco - a.espaco)) {
      if (i.qtd > inventario(f).livre + i.espaco) { ficaram.push(i); continue; }
      f.itens.push({ ...i, id: novoId("i") });
      f.espacoExtra += i.espaco;
      entraram.push(i);
    }
    return { entraram, ficaram };
  }

  function largarItem(f, id) {
    const i = f.itens.find((x) => x.id === id);
    if (!i) return null;
    f.itens = f.itens.filter((x) => x !== i);
    const devolve = Math.min(i.espaco, Math.max(0, f.espacoExtra));
    f.espacoExtra -= devolve;
    return { item: i, devolve };
  }

  // ------------------------------------------------------------ moedas
  const emCobre = (f) => somar(C.moedas, (m) => (f.moedas[m.id] || 0) * m.cobre);

  // ------------------------------------------------------------ criaturas do Bestiário
  // Não têm raça, classe nem profissão: cada número é o que foi digitado na ficha.
  const andar = (v) => Math.min(C.regras.criaturas.andares, Math.max(1, inteiro(v, 1)));

  function novaCriatura(noAndar = 1) {
    return {
      id: novoId("c"),
      nome: "",
      categoria: "",
      andar: andar(noAndar),
      tamanho: "",
      ameaca: "",
      base: Object.fromEntries(BARRAS_CRIATURA.map((b) => [b.id, 0])),
      falta: {}, // quanto falta para cada barra encher, como na ficha de personagem
      valores: {}, // atributos e perícias
      ataques: [],
      habilidades: [],
      loots: [],
    };
  }

  // tipo: "ataques", "habilidades" ou "loots"
  const novoSlot = (tipo, o = {}) => ({ id: novoId("s"), ...Object.fromEntries(SLOTS[tipo].map((campo) => [campo, txt(o[campo])])) });

  // Recebe qualquer objeto (arquivo importado, versão antiga) e devolve uma criatura válida.
  function normalizarCriatura(o) {
    if (!o || typeof o !== "object" || Array.isArray(o)) throw new Error("criatura inválida");
    const c = novaCriatura(o.andar);

    if (typeof o.id === "string" && o.id) c.id = o.id;
    // tamanho ou ameaça que saiu de dados.js continua guardado, como raça e classe
    for (const campo of ["nome", "categoria", "tamanho", "ameaca"]) c[campo] = txt(o[campo]);
    for (const { id: b } of BARRAS_CRIATURA) {
      c.base[b] = inteiro(o.base?.[b]);
      const falta = Math.max(0, inteiro(o.falta?.[b]));
      if (falta) c.falta[b] = falta;
    }
    for (const v of C.criatura.valores.keys()) {
      const n = inteiro(o.valores?.[v]);
      if (n) c.valores[v] = n;
    }
    for (const tipo of Object.keys(SLOTS)) {
      c[tipo] = (Array.isArray(o[tipo]) ? o[tipo] : []).filter((s) => s && typeof s === "object").map((s) => novoSlot(tipo, s));
    }
    return c;
  }

  // Máximo de cada barra = base + (atributo ou perícia × número). Como em maximos(),
  // "minimo" só vem quando foi ele que valeu.
  function maximosCriatura(c) {
    return Object.fromEntries(BARRAS_CRIATURA.map(({ id }) => {
      const { soma, minimo } = C.regras.criaturas.barras[id];
      const partes = soma.map(({ id: v, nome, vezes }) => ({ nome, valor: (c.valores[v] || 0) * vezes }));
      const conta = c.base[id] + somar(partes, (p) => p.valor);
      return [id, { max: Math.max(minimo, conta), partes, minimo: conta < minimo ? minimo : null }];
    }));
  }
  const atualCriatura = (c, id) => atual(c, id, maximosCriatura(c)[id].max);
  const definirAtualCriatura = (c, id, valor) => definirAtual(c, id, valor, maximosCriatura(c)[id].max);

  // ------------------------------------------------------------ dados
  const UM_POR_UM = 1_000_000; // acima disso, sorteia direto quantos dados caíram em cada face

  // Face de cada dado. De 252 a 255 sorteia de novo: 252 é múltiplo de 6, então
  // todas as faces têm a mesma chance.
  function girarUmPorUm(quantos) {
    const dados = new Uint8Array(quantos);
    const lote = new Uint8Array(Math.min(65536, quantos + 64)); // 65536 é o máximo que o navegador sorteia por vez
    for (let n = 0; n < quantos;) {
      crypto.getRandomValues(lote);
      for (const b of lote) if (b < 252 && n < quantos) dados[n++] = (b % 6) + 1;
    }
    return dados;
  }

  // Quantidade enorme: tira do que resta a parte de cada face, com a variação que
  // o acaso daria (curva normal). Leva o mesmo tempo para um milhão ou um trilhão.
  function girarEmBloco(quantos) {
    const acaso = () => (crypto.getRandomValues(new Uint32Array(1))[0] + 0.5) / 2 ** 32;
    const normal = () => Math.sqrt(-2 * Math.log(acaso())) * Math.cos(2 * Math.PI * acaso());
    const porFace = [];
    let restam = quantos;
    for (let faces = 6; faces > 1; faces--) {
      const media = restam / faces;
      const caiu = Math.round(media + normal() * Math.sqrt(media * (1 - 1 / faces)));
      porFace.push(Math.max(0, Math.min(restam, caiu)));
      restam -= porFace.at(-1);
    }
    return [...porFace, restam];
  }

  // Teste do sistema: gira D6, soma tudo e divide para achar o Potencial.
  // porFace[0] é quantos caíram em 1. dados é a face de cada um, na ordem (null em bloco).
  function girarDados(quantos) {
    const dados = quantos <= UM_POR_UM ? girarUmPorUm(quantos) : null;
    const porFace = dados ? [0, 0, 0, 0, 0, 0] : girarEmBloco(quantos);
    dados?.forEach((d) => porFace[d - 1]++);
    const total = porFace.reduce((s, n, i) => s + n * (i + 1), 0);
    return { quantos, dados, porFace, total, potencial: total / C.regras.potencial };
  }

  // ------------------------------------------------------------ relógio
  const novoRelogio = () => ({ turno: 1, horario: 0 });

  // mundo: { fichas, relogio, historico }
  function avancarTurno(mundo) {
    const { regras } = C;
    const { turno, horario } = mundo.relogio;
    const virou = turno >= regras.turnosPorHorario;
    const perda = regras.perdaPorTurno + (virou ? regras.perdaPorHorario : 0);
    const perdas = {};
    const zeradas = [];
    for (const f of mundo.fichas) {
      if (f.cadeado) continue;
      for (const id of GASTAS_PELO_TEMPO) {
        const tem = atual(f, id);
        const tira = Math.min(perda, tem ?? 0);
        if (!tira) continue;
        definirAtual(f, id, tem - tira);
        (perdas[f.id] ??= {})[id] = tira;
        if (tem === tira) zeradas.push({ ficha: f, barra: id });
      }
    }
    mundo.relogio = virou
      ? { turno: 1, horario: (horario + 1) % regras.horarios.length }
      : { turno: turno + 1, horario };
    mundo.historico = [...mundo.historico, { turno, horario, perdas }].slice(-LIMITE_DESFAZER);
    return { virou, perda, zeradas, afetadas: Object.keys(perdas).length };
  }

  // Muda a hora sem gastar fome nem sede de ninguém.
  function acertarRelogio(mundo, turno, horario) {
    mundo.historico = [...mundo.historico, { ...mundo.relogio, perdas: {} }].slice(-LIMITE_DESFAZER);
    mundo.relogio = { turno, horario };
  }

  // Devolve só o que o avanço tirou, sem mexer no que o jogador fez depois.
  function desfazerTurno(mundo) {
    const ultimo = mundo.historico.at(-1);
    if (!ultimo) return false;
    for (const f of mundo.fichas) {
      for (const [id, tirou] of Object.entries(ultimo.perdas[f.id] || {})) definirAtual(f, id, atual(f, id) + tirou);
    }
    mundo.relogio = { turno: ultimo.turno, horario: ultimo.horario };
    mundo.historico = mundo.historico.slice(0, -1);
    return true;
  }

  return {
    BARRAS, BARRAS_CRIATURA, SLOTS, semAcento, idDe, inteiro, novoId,
    carregar, novaFicha, normalizar,
    origens, bonus, total, maximos, atual, definirAtual,
    habilidades, editarHabilidade, edicoesPerdidas, trocar,
    inventario, itensBaseFaltando, pegarItensBase, largarItem, emCobre, girarDados,
    andar, novaCriatura, novoSlot, normalizarCriatura, maximosCriatura, atualCriatura, definirAtualCriatura,
    novoRelogio, avancarTurno, acertarRelogio, desfazerTurno,
  };
})();
