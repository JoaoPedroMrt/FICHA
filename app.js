/*
  FICHAS DO ASCENSUM

  dados.js    textos e números do RPG
  regras.js   contas da ficha, dos dados e do relógio
  app.js      este arquivo: desenha a página, guarda no navegador, abre as janelas
*/
(() => {
  "use strict";

  const CHAVE = "ascensum:v1"; // onde tudo fica guardado no navegador
  const TIPO_ARQUIVO = "ficha-ascensum"; // marca dos arquivos exportados
  const TIPO_CRIATURA = "criatura-ascensum"; // a das criaturas é outra, para nunca se misturarem

  // ============================================================ PEÇAS
  const $ = (seletor, raiz = document) => raiz.querySelector(seletor);
  const $$ = (seletor, raiz = document) => [...raiz.querySelectorAll(seletor)];

  // Cria um elemento. Texto entra sempre como texto, nunca como HTML.
  function el(tag, props = {}, ...filhos) {
    const e = document.createElement(tag);
    for (const [nome, valor] of Object.entries(props)) {
      if (valor === undefined || valor === null || valor === false) continue;
      if (nome.startsWith("on")) e.addEventListener(nome.slice(2), valor);
      else if (nome in e) e[nome] = valor;
      else e.setAttribute(nome, valor === true ? "" : valor);
    }
    e.append(...filhos.flat(Infinity).filter((f) => f !== null && f !== undefined && f !== false));
    return e;
  }

  function desenho(id, classe = "icone") {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", classe);
    svg.setAttribute("aria-hidden", "true");
    const use = svg.appendChild(document.createElementNS(ns, "use"));
    use.setAttribute("href", "#" + id);
    return svg;
  }
  const arabesco = () => desenho("o-arabesco", "arabesco");

  const botao = (texto, props = {}, icone) =>
    el("button", { type: "button", ...props, className: `bt ${props.className || ""}`.trim() }, icone && desenho(icone), texto);

  const numero = (n) => n.toLocaleString("pt-BR");
  const sinal = (n) => (n < 0 ? "−" : "+") + numero(Math.abs(n));
  const plural = (n, um, varios) => `${numero(n)} ${n === 1 ? um : varios}`;

  // "1.250", " -3 " e "−3" viram número; texto pela metade ("", "-") vira null.
  function lerNumero(texto) {
    const limpo = texto.replace(/[\s.]/g, "").replace(/^[−–]/, "-");
    return /^[+-]?\d{1,12}$/.test(limpo) ? Number(limpo) : null;
  }

  // Cada linha vira um parágrafo; rótulo curto no começo ("Custo:") ganha destaque.
  const ROTULO = /^(\p{Lu}[^.;,:]{0,26}:)(.*)$/u;
  const formatar = (texto) =>
    texto.split("\n").filter((l) => l.trim()).map((linha) => {
      const m = linha.match(ROTULO);
      return m ? el("p", {}, el("b", {}, m[1]), m[2]) : el("p", {}, linha);
    });

  // Troca o conteúdo de uma lista sem tirar o foco de quem usa teclado.
  function redesenhar(caixa, nos) {
    const foco = caixa.contains(document.activeElement) && document.activeElement.dataset.foco;
    caixa.replaceChildren(...nos);
    if (foco) caixa.querySelector(`[data-foco="${CSS.escape(foco)}"]`)?.focus();
  }

  // ============================================================ DADOS
  // chegou até aqui: o código abriu, então a página pode aparecer
  document.documentElement.classList.remove("abrindo");
  $(".aviso-codigo").remove();

  if (typeof Regras === "undefined") return semDados("O arquivo regras.js não abriu.", "Confira se ele está na mesma pasta que o index.html.");
  if (!window.ASCENSUM) return semDados("O arquivo dados.js não abriu.", "Confira se ele está na mesma pasta que o index.html. Se você acabou de mexer nele, costuma faltar uma vírgula, uma aspa ou uma chave.");
  let C;
  try {
    C = Regras.carregar(window.ASCENSUM);
  } catch (erro) {
    console.error(erro);
    return semDados("O arquivo dados.js está incompleto.", `Confira a última mudança feita nele. Detalhe: ${erro.message}`);
  }

  function semDados(titulo, texto) {
    for (const e of $$(".so-com-ficha, .rosto, .acoes, .abre-dados")) e.hidden = true;
    for (const b of $$("button, .fichas input")) b.disabled = true;
    const r = $("#recado");
    r.replaceChildren(el("b", {}, titulo), el("p", {}, texto), el("p", {}, "As fichas salvas continuam guardadas neste navegador."));
    r.hidden = false;
  }

  // ============================================================ O QUE FICA GUARDADO
  const mundo = {
    aba: "personagens", // ou "bestiario"
    fichas: [], // fichas salvas, na ordem da barra
    abertaId: null,
    criaturas: [], // as do Bestiário, na ordem em que foram salvas
    criaturaId: null,
    andares: [], // andares abertos na lista de criaturas
    ultimoAndar: 1, // o último que o usuário abriu: a próxima criatura nasce nele
    rascunho: null, // ficha nova que ainda não foi salva, sempre da aba que está na tela
    relogio: Regras.novoRelogio(),
    historico: [], // avanços que dá para desfazer
    tema: "claro",
  };

  // Em que lugar de "mundo" cada aba guarda a lista dela e qual ficha está aberta.
  const ABAS = {
    personagens: { lista: "fichas", aberta: "abertaId" },
    bestiario: { lista: "criaturas", aberta: "criaturaId" },
  };
  const noBestiario = () => mundo.aba === "bestiario";
  const salvas = () => mundo[ABAS[mundo.aba].lista];
  const marcarAberta = (id) => { mundo[ABAS[mundo.aba].aberta] = id; };
  const naTela = () => mundo.rascunho || salvas().find((f) => f.id === mundo[ABAS[mundo.aba].aberta]) || null;
  // Só existe uma das duas por vez. Assim, nada da página de personagem lê ou grava numa criatura, nem o contrário.
  const aberta = () => (noBestiario() ? null : naTela());
  const criatura = () => (noBestiario() ? naTela() : null);

  let podeGuardar = true;
  let espera = 0;

  function ler() {
    let cru = null, lido = null;
    try { cru = localStorage.getItem(CHAVE); } catch { podeGuardar = false; }
    try {
      lido = JSON.parse(cru);
    } catch {
      // não dá para ler: guarda uma cópia antes de escrever por cima
      try { localStorage.setItem(`${CHAVE}:com-defeito`, cru); } catch {}
    }
    if (!lido) return;
    const tentar = (normalizar) => (o) => { try { return normalizar(o); } catch { return null; } };
    const lerFicha = tentar(Regras.normalizar), lerCriatura = tentar(Regras.normalizarCriatura);
    const achar = (lista, id) => (lista.some((f) => f.id === id) ? id : lista[0]?.id ?? null);
    mundo.aba = lido.aba === "bestiario" ? "bestiario" : "personagens";
    mundo.fichas = (lido.fichas || []).map(lerFicha).filter(Boolean);
    mundo.abertaId = achar(mundo.fichas, lido.abertaId);
    // dados de antes do Bestiário não têm esta lista: fica a que já está aqui
    if (Array.isArray(lido.criaturas)) mundo.criaturas = lido.criaturas.map(lerCriatura).filter(Boolean);
    mundo.criaturaId = achar(mundo.criaturas, lido.criaturaId);
    mundo.andares = Array.isArray(lido.andares) ? lido.andares : [];
    mundo.ultimoAndar = Regras.andar(lido.ultimoAndar);
    mundo.rascunho = lido.rascunho ? (noBestiario() ? lerCriatura : lerFicha)(lido.rascunho) : null;
    mundo.tema = lido.tema === "escuro" ? "escuro" : "claro";
    const { turno, horario } = lido.relogio || {};
    if (turno >= 1 && turno <= C.regras.turnosPorHorario && C.regras.horarios[horario]) mundo.relogio = { turno, horario };
    mundo.historico = (Array.isArray(lido.historico) ? lido.historico : []).filter((h) => h?.perdas);
  }

  function guardarAgora() {
    clearTimeout(espera);
    let deu = true;
    try { localStorage.setItem(CHAVE, JSON.stringify(mundo)); } catch { deu = false; }
    if (deu !== podeGuardar) { podeGuardar = deu; desenharRecado(); }
    return deu;
  }
  function guardar() {
    clearTimeout(espera);
    espera = setTimeout(guardarAgora, 150);
  }

  // Toda mudança na ficha aberta passa por aqui: personagem em mudar(), criatura em mudarCriatura().
  const mudar = (fazer, opcoes) => mudarFicha(aberta(), fazer, opcoes);
  const mudarCriatura = (fazer, opcoes) => mudarFicha(criatura(), fazer, opcoes);
  function mudarFicha(f, fazer, { refazer = false } = {}) {
    if (!f) return;
    fazer(f);
    if (refazer) desenharFicha();
    else atualizar();
    guardar();
  }

  // ============================================================ AVISOS E PERGUNTAS
  let sumir = 0;
  function avisar(texto, acao) {
    clearTimeout(sumir);
    const fechar = () => $("#torrada").replaceChildren();
    $("#torrada").replaceChildren(
      el("div", {}, el("span", {}, texto), acao && el("button", { type: "button", onclick: () => { fechar(); acao.fazer(); } }, acao.nome)),
    );
    sumir = setTimeout(fechar, acao ? 7000 : 4500);
  }

  // Responde "sim", "nao" ou "outro". Fechar com Esc vale "nao".
  let semResposta = null;
  $("#pergunta").addEventListener("close", (e) => { if (!e.target.open) semResposta?.("nao"); });

  function perguntar({ titulo, corpo, sim, nao = "Cancelar", outro, perigo }) {
    const d = $("#pergunta");
    return new Promise((resolver) => {
      semResposta = resolver;
      const responder = (r) => () => { d.close(); resolver(r); };
      d.replaceChildren(
        el("h2", { id: "pergunta-titulo" }, titulo),
        ...corpo,
        el("div", { className: "botoes" },
          botao(nao, { onclick: responder("nao") }),
          outro && botao(outro, { onclick: responder("outro") }),
          botao(sim, { className: perigo ? "perigo" : "principal", onclick: responder("sim") })),
      );
      d.showModal();
    });
  }

  function desenharRecado() {
    const r = $("#recado");
    const partes = [];
    if (!podeGuardar) partes.push(el("p", {}, el("b", {}, "Este navegador não está deixando salvar. "), "Use Exportar para não perder a ficha."));
    if (C.erros.length) partes.push(el("p", {}, el("b", {}, "Para corrigir em dados.js:")), el("ul", {}, C.erros.map((e) => el("li", {}, e))));
    r.replaceChildren(...partes);
    r.hidden = !partes.length;
  }

  // ============================================================ CONTROLES DE NÚMERO
  // Campo de número inteiro. "ler" dá o valor guardado; "gravar" recebe o novo.
  function campoNumero({ rotulo, ler: valor, gravar, min = -Infinity }) {
    const mostrar = () => numero(valor() ?? 0);
    const campo = el("input", {
      type: "text", inputMode: "numeric", autocomplete: "off", className: "campo", "aria-label": rotulo,
      onfocus: () => campo.select(),
      oninput: () => { const n = lerNumero(campo.value); if (n !== null) gravar(Math.max(min, n)); },
      onblur: () => { campo.value = mostrar(); },
      onkeydown: (e) => {
        const passo = { ArrowUp: 1, ArrowDown: -1 }[e.key];
        if (!passo) return;
        e.preventDefault();
        gravar(Math.max(min, valor() + passo));
        campo.value = mostrar();
      },
    });
    campo.mostrar = () => { campo.value = mostrar(); };
    campo.atualizar = () => { if (document.activeElement !== campo) campo.mostrar(); };
    return campo;
  }

  // Um toque, um passo. Segurar repete.
  function botaoPasso(icone, rotulo, fazer) {
    let antes, repetindo, segurou = false;
    const parar = () => { clearTimeout(antes); clearInterval(repetindo); };
    const b = el("button", { type: "button", className: "passo-bt", "aria-label": rotulo, "data-foco": rotulo }, desenho(icone));
    // o clique que vem depois de segurar não conta (detail 0 = veio do teclado, conta sempre)
    b.addEventListener("click", (e) => { if (!segurou || e.detail === 0) fazer(); segurou = false; });
    b.addEventListener("pointerdown", () => {
      parar();
      segurou = false;
      antes = setTimeout(() => { repetindo = setInterval(() => { segurou = true; fazer(true); }, 80); }, 400);
    });
    for (const evento of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(evento, parar);
    return b;
  }

  // [−] [valor] [+]: os botões mudam o próprio valor de 1 em 1.
  function passo({ rotulo, ler: valor, gravar, min = -Infinity, classe = "" }) {
    const campo = campoNumero({ rotulo, ler: valor, gravar, min });
    const mexer = (d) => () => { gravar(Math.max(min, valor() + d)); campo.mostrar(); };
    const no = el("div", { className: `passo ${classe}` },
      botaoPasso("i-menos", `Diminuir ${rotulo}`, mexer(-1)), campo, botaoPasso("i-mais", `Aumentar ${rotulo}`, mexer(1)));
    campo.atualizar();
    return { no, campo, atualizar: campo.atualizar };
  }

  // [−] [quantia] [+]: soma ou tira a quantia escrita no meio. Depois de usada, volta para 1.
  // "aplicar" recebe a diferença e devolve false se não puder.
  function quantia({ rotulo, aplicar, classe = "" }) {
    const campo = el("input", {
      type: "text", inputMode: "numeric", autocomplete: "off", className: "campo", value: "1",
      "aria-label": `Quanto somar ou tirar de ${rotulo}`,
      onfocus: () => campo.select(),
      onblur: () => { if (!lerNumero(campo.value)) campo.value = "1"; },
    });
    const mexer = (lado) => (repetindo) => {
      const n = Math.abs(lerNumero(campo.value) ?? 1);
      if (repetindo && n !== 1) return;
      if (aplicar(lado * n) !== false) campo.value = "1";
    };
    campo.addEventListener("keydown", (e) => { if (e.key === "Enter") mexer(1)(); });
    return el("div", { className: `passo ${classe}` },
      botaoPasso("i-menos", `Tirar de ${rotulo}`, mexer(-1)), campo, botaoPasso("i-mais", `Somar em ${rotulo}`, mexer(1)));
  }

  function piscar(e) {
    e.classList.remove("mexeu");
    void e.offsetWidth; // reinicia a animação
    e.classList.add("mexeu");
  }

  const cresceSozinho = CSS.supports("field-sizing", "content");
  function ajustarAltura(t) {
    if (cresceSozinho) return;
    t.style.height = "auto";
    t.style.height = `${t.scrollHeight + 2}px`;
  }

  // ============================================================ CAMPOS DE TEXTO
  // Todo campo com data-campo="arma.nome" lê e grava direto naquele lugar da ficha.
  // Cada página (#personagem ou #criatura) só mexe nos campos que estão dentro dela.
  function ligarCampos(pagina, gravar) {
    $(pagina).addEventListener("input", (e) => {
      const onde = e.target.dataset.campo;
      if (e.target.tagName === "TEXTAREA") ajustarAltura(e.target);
      if (!onde) return;
      const [a, b] = onde.split(".");
      gravar((f) => { if (b) f[a][b] = e.target.value; else f[a] = e.target.value; });
    });
  }
  function atualizarCampos(pagina, f) {
    for (const c of $$("[data-campo]", $(pagina))) {
      const [a, b] = c.dataset.campo.split(".");
      const valor = b ? f[a][b] : f[a];
      if (c.value !== valor && c !== document.activeElement) c.value = valor;
      if (c.tagName === "TEXTAREA") ajustarAltura(c);
    }
  }

  // ============================================================ FOLHA DE ROSTO
  const nomeDe = (f) => f.nome.trim() || "Sem nome";

  function resumoDe(f) {
    const raca = C.raca(f.raca), semi = C.semirraca(f.raca, f.semirraca);
    return [raca && (semi ? `${raca.nome} (${semi.nome})` : raca.nome), C.classe(f.classe)?.nome, C.profissao(f.profissao)?.nome].filter(Boolean);
  }

  function rostoDePersonagem(f) {
    if (!f) return { titulo: "Toda história começa com um nome" };
    const jogador = f.jogador.trim() ? `Jogador: ${f.jogador.trim()}` : "";
    return { acima: "A história de", titulo: f.nome.trim() || "alguém sem nome", abaixo: [resumoDe(f).join(", "), jogador].filter(Boolean).join(". ") };
  }
  function rostoDeCriatura(c) {
    if (!c) return { titulo: "O Bestiário ainda está vazio" };
    const abaixo = [c.categoria.trim(), c.tamanho, c.ameaca && `ameaça ${c.ameaca}`].filter(Boolean).join(", ");
    return { acima: `Criatura do andar ${c.andar}`, titulo: nomeDe(c), abaixo };
  }

  function atualizarRosto(f) {
    const { acima = "", titulo, abaixo = "" } = noBestiario() ? rostoDeCriatura(f) : rostoDePersonagem(f);
    $("#antetitulo").hidden = !f;
    $("#antetitulo").textContent = acima;
    $("#titulo").textContent = titulo;
    $("#subtitulo").textContent = abaixo;
    document.title = f?.nome.trim() ? `${f.nome.trim()} | Ascensum` : "Fichas do Ascensum";
    const salva = !!f && f !== mundo.rascunho;
    $("#selo").classList.toggle("sem", !salva);
    $("#estado").textContent = salva
      ? "Ficha salva. As mudanças são guardadas sozinhas."
      : `Rascunho: toque em Salvar para colocar ${noBestiario() ? "no Bestiário" : "na barra de fichas"}.`;
  }

  // ============================================================ I. INFORMAÇÕES
  function atualizarEscolhidos(f) {
    const raca = C.raca(f.raca);
    const mostrar = (id, achado, guardado, vazio, travado = false) => {
      const b = $(id);
      b.textContent = achado?.nome || (guardado ? `“${guardado}” não está em dados.js` : vazio);
      b.classList.toggle("falta", !achado);
      b.disabled = travado;
    };
    mostrar("#ver-raca", raca, f.raca, "Escolher raça");
    mostrar("#ver-classe", C.classe(f.classe), f.classe, "Escolher classe");
    mostrar("#ver-profissao", C.profissao(f.profissao), f.profissao, "Escolher profissão");
    const semNenhuma = raca && !raca.semirracas.length;
    mostrar("#ver-semirraca", C.semirraca(f.raca, f.semirraca), f.semirraca,
      !raca ? "Escolha a raça antes" : semNenhuma ? "Esta raça não tem" : "Escolher semirraça", !raca || semNenhuma);
  }

  // ============================================================ II. STATUS
  const barras = {};

  // "Máximo: 5 de base, +12 da armadura." Para as barras que partem de uma base digitada nelas.
  const contaDaBase = (base, somas, minimo) =>
    `Máximo: ${[`${numero(base).replace("-", "−")} de base`, ...somas].join(", ")}.${minimo === null ? "" : ` Nunca fica abaixo de ${numero(minimo)}.`}`;

  function montarBarras() {
    $("#barras").append(...Regras.BARRAS.map(({ id, nome }) => {
      const mexer = (d) => mudar((f) => Regras.definirAtual(f, id, Regras.atual(f, id) + d));
      const atual = campoNumero({
        rotulo: `${nome} atual`, min: 0,
        ler: () => { const f = aberta(); return f && Regras.atual(f, id); },
        gravar: (n) => mudar((f) => Regras.definirAtual(f, id, n)),
      });
      const max = el("b");
      const valor = el("div", { className: "barra-valor" });
      const cheio = el("i");
      const trilho = el("div", { className: "trilho" }, cheio);
      // só a Armadura parte de uma base digitada nela, então dispensa o ajuste à mão
      const base = id === "armadura" && campoNumero({
        rotulo: `Base de ${nome}`, min: 0,
        ler: () => aberta()?.armaduraBase,
        gravar: (n) => mudar((f) => { f.armaduraBase = n; }),
      });
      const temConta = id !== "felicidade" && !base;
      const conta = base ? el("p", { className: "nota" }) : el("dl", { className: "conta", id: `conta-${id}`, hidden: true });
      const verConta = temConta && el("button", {
        type: "button", className: "ver-conta", "aria-expanded": "false", "aria-controls": conta.id,
        onclick: () => { conta.hidden = !conta.hidden; verConta.setAttribute("aria-expanded", String(!conta.hidden)); verConta.textContent = conta.hidden ? "Ver conta" : "Fechar conta"; },
      }, "Ver conta");
      const ajuste = temConta && passo({
        rotulo: `ajuste do máximo de ${nome}`, classe: "largo",
        ler: () => aberta()?.ajuste[id] || 0,
        gravar: (n) => mudar((f) => { if (n) f.ajuste[id] = n; else delete f.ajuste[id]; }),
      });
      const partes = el("div", { style: "display:contents" });
      const somaNome = el("dt", { className: "soma" });
      const soma = el("dd", { className: "soma" });
      if (temConta) conta.append(partes, el("dt", {}, "Ajuste à mão"), el("dd", {}, ajuste.no), somaNome, soma);
      const aoLado = verConta || (base ? el("label", { className: "barra-base" }, "Base", base) : el("span", { className: "nota" }, `Sempre ${C.regras.felicidade}`));
      const linha = el("div", { className: "barra", "data-barra": id },
        el("div", { className: "barra-topo" }, el("span", { className: "barra-nome" }, nome), valor),
        trilho,
        el("div", { className: "barra-mexer" }, aoLado, quantia({ rotulo: nome, aplicar: mexer })),
        conta);
      barras[id] = { linha, valor, atual, max, cheio, trilho, conta, partes, somaNome, soma, ajuste, base, numeros: [atual, el("span", {}, "de"), max] };
      return linha;
    }));
  }

  function atualizarBarras(f) {
    const maximos = Regras.maximos(f);
    const temRaca = !!C.raca(f.raca);
    for (const { id } of Regras.BARRAS) {
      const b = barras[id], { max, partes, minimo } = maximos[id], existe = max !== null;
      b.linha.classList.toggle("sem", !existe);
      b.trilho.hidden = !existe;
      b.linha.querySelector(".barra-mexer").hidden = !existe;
      if (!existe) {
        b.conta.hidden = true;
        b.valor.replaceChildren(temRaca ? "não tem" : "escolha a raça");
        continue;
      }
      if (!b.valor.contains(b.atual)) b.valor.replaceChildren(...b.numeros);
      const atual = Regras.atual(f, id, max);
      b.atual.atualizar();
      b.max.textContent = numero(max);
      b.cheio.style.width = `${max ? (atual / max) * 100 : 0}%`;
      if (b.base) {
        b.base.atualizar();
        b.conta.textContent = contaDaBase(f.armaduraBase, partes.map((p) => `${sinal(p.valor)} da ${p.nome}`), minimo);
      }
      if (!b.ajuste) continue;
      b.partes.replaceChildren(...partes.flatMap((p) => [
        el("dt", {}, p.conta ? `${p.nome} (${p.conta.replace("-", "−")})` : p.nome),
        el("dd", {}, p.conta ? sinal(p.valor) : numero(p.valor)),
      ]));
      b.ajuste.atualizar();
      b.somaNome.textContent = minimo === null ? "Máximo" : `Máximo (nunca menos de ${numero(minimo)})`;
      b.soma.textContent = numero(max);
    }
    const falas = { fome: "precisa comer", sede: "precisa beber" };
    $("#avisos-status").replaceChildren(...Object.entries(falas)
      .filter(([id]) => maximos[id].max !== null && Regras.atual(f, id) === 0)
      .map(([id, fala]) => el("p", { className: "alerta" }, `${id === "fome" ? "Fome" : "Sede"} em 0: ${nomeDe(f)} ${fala}.`)));
  }

  // ============================================================ III. ATRIBUTOS E PERÍCIAS
  const linhas = {};

  function montarValores() {
    for (const [caixa, lista] of [["#atributos", C.atributos], ["#pericias", C.pericias]]) {
      $(caixa).append(...lista.map(({ id, nome }) => {
        const pontos = passo({
          rotulo: `pontos de ${nome}`,
          ler: () => aberta()?.pontos[id] || 0,
          gravar: (n) => mudar((f) => { if (n) f.pontos[id] = n; else delete f.pontos[id]; }),
        });
        const origem = el("small");
        const total = el("output", { "aria-label": `Total de ${nome}` });
        linhas[id] = { pontos, origem, total };
        return el("li", { className: "valor" }, el("div", { className: "valor-nome" }, el("span", {}, nome), origem), pontos.no, total);
      }));
    }
  }

  function atualizarValores(f) {
    const b = Regras.bonus(f);
    for (const id of C.valores.keys()) {
      const { pontos, origem, total } = linhas[id];
      const t = Regras.total(f, id, b);
      pontos.atualizar();
      total.textContent = numero(t).replace("-", "−");
      total.classList.toggle("zero", t === 0);
      origem.textContent = (b[id] || []).map((x) => `${sinal(x.valor)}\u00a0${x.de}`).join(" · "); // espaço que não quebra a linha
    }
  }

  // Humano e Demônio: o jogador escolhe onde colocar os +1.
  function desenharEscolhas(f) {
    const raca = C.raca(f.raca);
    for (const [tipo, lista, nomeTipo] of [["atributos", C.atributos, "atributos"], ["pericias", C.pericias, "perícias"]]) {
      const caixa = $(`#escolhas-${tipo}`);
      const quantos = raca?.escolha?.[tipo] || 0;
      if (!quantos) { caixa.replaceChildren(); continue; }
      const campos = Array.from({ length: quantos }, (_, i) =>
        el("select", {
          className: "campo", "aria-label": `Bônus à escolha ${i + 1} de ${quantos} em ${nomeTipo}`,
          onchange: (e) => { mudar((x) => { x.escolhas[tipo][i] = e.target.value || null; }); travarRepetidos(); },
        }, el("option", { value: "" }, "Escolher"), lista.map((v) => el("option", { value: v.id }, v.nome))));
      const travarRepetidos = () => {
        for (const c of campos) for (const o of c.options) o.disabled = !!o.value && o.value !== c.value && campos.some((x) => x.value === o.value);
      };
      campos.forEach((c, i) => { c.value = f.escolhas[tipo][i] || ""; });
      travarRepetidos();
      caixa.replaceChildren(el("p", {}, el("b", {}, raca.nome), ` ganha +1 em ${quantos} ${nomeTipo} à sua escolha:`), el("div", {}, campos));
    }
  }

  // ============================================================ IV. BÔNUS GERAIS
  function desenharBonus(f) {
    const p = C.profissao(f.profissao);
    $("#bonus-texto").replaceChildren(...(p
      ? [el("div", { className: "texto" }, formatar(p.areas), el("p", { className: "nota" }, `Vem da profissão ${p.nome}.`))]
      : [el("p", { className: "nota" }, "A profissão define os bônus gerais."), botao("Escolher profissão", { onclick: abrirProfissao })]));
  }

  // ============================================================ V. ARMADURA E ARMA
  // Cada peça mostra ou o botão de usar, ou os campos. "Não usar" só esconde: os textos continuam na ficha.
  function ligarEquipamento() {
    for (const caixa of $$("[data-peca]")) {
      const usar = $(".usar", caixa), naoUsar = $(".nao-usar", caixa);
      const marcar = (usa, outro) => () => {
        mudar((f) => { f.usa[caixa.dataset.peca] = usa; });
        outro.focus({ preventScroll: true }); // o botão tocado some da tela
      };
      usar.addEventListener("click", marcar(true, naoUsar));
      naoUsar.addEventListener("click", marcar(false, usar));
    }
  }

  function atualizarEquipamento(f) {
    for (const caixa of $$("[data-peca]")) {
      const usa = f.usa[caixa.dataset.peca];
      $(".usar", caixa).hidden = usa;
      $("fieldset", caixa).hidden = !usa;
    }
  }

  // ============================================================ VI. INVENTÁRIO
  let recusa = ""; // por que a última tentativa não coube
  let espacoVisto = 0;

  function desenharItens(f) {
    redesenhar($("#itens"), f.itens.map((item) => {
      const achar = (x) => x.itens.find((i) => i.id === item.id);
      const qtd = passo({
        rotulo: `quantidade de ${item.nome || "item"}`, min: 0,
        ler: () => item.qtd,
        gravar: (n) => {
          const cabe = item.qtd + Math.max(0, Regras.inventario(aberta()).livre);
          recusa = n > item.qtd && n > cabe ? `Inventário cheio. Desse item, cabem no máximo ${numero(cabe)}.` : "";
          mudar((x) => { achar(x).qtd = n > item.qtd ? Math.max(item.qtd, Math.min(n, cabe)) : n; });
          qtd.atualizar();
        },
      });
      return el("li", { className: "item" },
        el("input", { className: "campo item-nome", value: item.nome, placeholder: "Nome do item", "aria-label": "Nome do item", autocomplete: "off", oninput: (e) => mudar((x) => { achar(x).nome = e.target.value; }) }),
        el("div", { className: "item-qtd", title: "Quantidade" }, qtd.no),
        el("button", { type: "button", className: "bt so-icone item-fora", "aria-label": `Tirar ${item.nome || "item"} do inventário`, onclick: () => largar(item) }, desenho("i-apagar")),
        el("textarea", { className: "campo item-texto", rows: 1, value: item.texto, placeholder: "Descrição", "aria-label": `Descrição de ${item.nome || "item"}`, oninput: (e) => mudar((x) => { achar(x).texto = e.target.value; }) }));
    }));
    $$("#itens textarea").forEach(ajustarAltura);
  }

  function atualizarInventario(f) {
    const { base, partes, espaco, usado, livre } = Regras.inventario(f);
    if (espaco !== espacoVisto) recusa = ""; // ganhou ou perdeu espaço: a recusa antiga não vale mais
    espacoVisto = espaco;
    $("#inv-usado").textContent = numero(usado);
    $("#inv-espaco").textContent = numero(espaco);
    $("#inv-barra").style.width = `${espaco ? Math.min(100, (usado / espaco) * 100) : 100}%`;
    $("#inv-partes").textContent = `Espaço: ${base} de base, ${partes.map((p) => `${sinal(p.valor)} de ${p.nome}`).join(", ")}${f.espacoExtra ? `, ${sinal(f.espacoExtra)} de extra` : ""}.`;
    espacoExtra.atualizar();
    const alerta = livre < 0 ? `Inventário cheio: ${numero(-livre)} a mais do que cabe.` : recusa;
    $("#inv-alerta").hidden = !alerta;
    if ($("#inv-alerta").textContent !== alerta) $("#inv-alerta").textContent = alerta;

    const donos = [C.classe(f.classe), C.profissao(f.profissao)].filter(Boolean).map((e) => e.nome);
    const b = $("#itens-base");
    b.hidden = !donos.length;
    b.disabled = !Regras.itensBaseFaltando(f).length;
    b.textContent = b.disabled ? "Itens base já estão aqui" : `Pegar itens base (${donos.join(" e ")})`;
  }

  const espacoExtra = passo({
    rotulo: "espaço extra", classe: "largo",
    ler: () => aberta()?.espacoExtra || 0,
    gravar: (n) => { recusa = ""; mudar((f) => { f.espacoExtra = n; }); },
  });

  function novoItem() {
    if (Regras.inventario(aberta()).livre < 1) {
      recusa = "Inventário cheio. Libere espaço para colocar outro item.";
      return atualizar();
    }
    recusa = "";
    mudar((f) => { f.itens.push({ id: Regras.novoId("i"), nome: "", texto: "", qtd: 1, espaco: 0, base: null }); }, { refazer: true });
    $("#itens li:last-child .item-nome").focus();
  }

  function largar(item) {
    recusa = "";
    let r;
    mudar((f) => { r = Regras.largarItem(f, item.id); }, { refazer: true });
    avisar(`${item.nome || "Item"} saiu do inventário.${r?.devolve ? ` Espaço extra −${r.devolve}.` : ""}`);
  }

  function pegarItensBase() {
    let r;
    recusa = "";
    mudar((f) => {
      r = Regras.pegarItensBase(f);
      if (r.ficaram.length) recusa = `Inventário cheio. Não coube: ${r.ficaram.map((i) => (i.qtd > 1 ? `${i.qtd} ${i.nome}` : i.nome)).join(", ")}.`;
    }, { refazer: true });
    if (!r.entraram.length) return;
    const extra = r.entraram.reduce((s, i) => s + i.espaco, 0);
    avisar(`${plural(r.entraram.length, "item entrou", "itens entraram")} no inventário.${extra ? ` Espaço extra +${extra}.` : ""}`);
  }

  // ============================================================ VII. HABILIDADES
  const editando = new Set(); // habilidades com o texto aberto para edição

  const nivelPoder = passo({
    rotulo: "nível do poder espiritual", min: 0,
    ler: () => aberta()?.poder.nivel ?? 1,
    gravar: (n) => mudar((f) => { f.poder.nivel = n; }),
  });

  function desenharHabilidades(f) {
    const todas = Regras.habilidades(f);
    const grupos = [
      ["raca", "Raça e semirraça", "Escolha a raça para receber as habilidades dela.", "Escolher raça", () => abrirRaca()],
      ["classe", "Classe", "Escolha a classe para receber a habilidade dela.", "Escolher classe", abrirClasse],
      ["profissao", "Profissão", "Escolha a profissão para receber a habilidade dela.", "Escolher profissão", abrirProfissao],
      ["geral", "Gerais", "Nenhuma aprendida ainda.", "Aprender habilidade", abrirGerais],
    ];
    redesenhar($("#lista-habilidades"), grupos.map(([id, titulo, vazio, convite, abrir]) => {
      const lista = todas.filter((h) => h.grupo === id);
      return el("section", { className: "grupo" },
        el("header", {}, el("h3", {}, titulo), (!lista.length || id === "geral") && botao(convite, { onclick: abrir, "data-foco": `abrir-${id}` }, id === "geral" && "i-mais")),
        lista.length ? lista.map(cartaoHabilidade) : el("p", {}, vazio));
    }));
    $$("#lista-habilidades textarea").forEach(ajustarAltura);
  }

  function cartaoHabilidade(h) {
    const gravar = (campo, valor) => mudar((f) => Regras.editarHabilidade(f, h.chave, campo, valor));
    const nivel = passo({
      rotulo: `nível de ${h.nome}`, min: 0,
      ler: () => aberta()?.edicoes[h.chave]?.nivel ?? 1,
      gravar: (n) => gravar("nivel", n),
    });
    const abrirOuFechar = (abre) => () => { if (abre) editando.add(h.chave); else editando.delete(h.chave); desenharHabilidades(aberta()); };
    const emEdicao = editando.has(h.chave);
    const nivelNo = el("div", { className: "hab-nivel" }, el("span", {}, "Nível"), nivel.no);

    if (emEdicao) {
      return el("article", { className: "hab" },
        el("div", { className: "hab-edicao" },
          el("label", {}, "Nome", el("input", { className: "campo grande", value: h.nome, autocomplete: "off", "data-foco": h.chave, oninput: (e) => gravar("nome", e.target.value) })),
          nivelNo,
          el("label", {}, "Descrição e valores", el("textarea", { className: "campo", rows: 6, value: h.texto, oninput: (e) => gravar("texto", e.target.value) })),
          el("div", { className: "botoes" },
            botao("Pronto", { className: "principal", "data-foco": `fim-${h.chave}`, onclick: abrirOuFechar(false) }, "i-certo"),
            botao("Voltar ao texto original", { onclick: () => { gravar("nome", h.original.nome); gravar("texto", h.original.texto); desenharHabilidades(aberta()); } }))));
    }
    const origem = h.grupo === "geral" ? `Habilidade ${C.geral(h.origem.replace("geral:", "")).tipo}` : h.de;
    return el("article", { className: "hab" },
      el("div", { className: "hab-topo" },
        el("h4", {}, h.nome || "Sem nome"), nivelNo,
        el("p", { className: "hab-origem" }, origem, h.textoEditado && ", texto editado nesta ficha"),
        el("div", { className: "hab-fim" },
          h.grupo === "geral" && el("button", { type: "button", className: "bt so-icone discreto", "aria-label": `Esquecer ${h.nome}`, title: "Esquecer", onclick: () => esquecer(h) }, desenho("i-apagar")),
          el("button", { type: "button", className: "bt so-icone discreto", "aria-label": `Editar ${h.nome}`, title: "Editar", "data-foco": h.chave, onclick: abrirOuFechar(true) }, desenho("i-pena")))),
      el("div", { className: "hab-texto" }, h.texto.trim() ? formatar(h.texto) : el("p", { className: "nota" }, "Sem descrição. Toque na pena para escrever.")));
  }

  async function esquecer(h) {
    if (aberta().edicoes[h.chave]) {
      const r = await perguntar({ titulo: `Esquecer ${h.nome}?`, corpo: [el("p", {}, "Você mudou o nível ou o texto dela. Essas mudanças serão perdidas.")], sim: "Esquecer", perigo: true });
      if (r !== "sim") return false;
    }
    const id = h.origem.replace("geral:", "");
    mudar((f) => { f.gerais = f.gerais.filter((g) => g !== id); delete f.edicoes[h.chave]; }, { refazer: true });
    return true;
  }

  // ============================================================ VIII. MOEDAS E XP
  const contadores = [];

  function linhaDeSoma({ nome, detalhe, moeda, ler: valor, gravar, falta }) {
    const total = campoNumero({ rotulo: `${nome}: total`, min: 0, ler: valor, gravar });
    contadores.push(total);
    const aplicar = (d) => {
      if (valor() + d < 0) { avisar(falta(valor())); return false; }
      gravar(valor() + d);
      piscar(total);
    };
    return el("li", { className: "moeda", "data-moeda": moeda },
      el("div", { className: "moeda-nome" }, moeda && el("i", { className: "moeda-disco" }), el("span", {}, nome, detalhe && el("small", {}, detalhe))),
      total, quantia({ rotulo: nome, aplicar }));
  }

  function montarMoedas() {
    $("#lista-moedas").append(...C.moedas.map((m) => linhaDeSoma({
      nome: m.nome, moeda: m.id, detalhe: m.cobre > 1 && `vale ${numero(m.cobre)} de cobre`,
      ler: () => aberta()?.moedas[m.id] || 0,
      gravar: (n) => mudar((f) => { f.moedas[m.id] = n; }),
      falta: (tem) => (tem ? `Só há ${numero(tem)} de ${m.nome.toLowerCase()}.` : `Não há moedas de ${m.nome.toLowerCase()}.`),
    })));
    $("#xp").append(linhaDeSoma({
      nome: "XP",
      ler: () => aberta()?.xp || 0,
      gravar: (n) => mudar((f) => { f.xp = n; }),
      falta: (tem) => `O personagem só tem ${numero(tem)} de XP.`,
    }));
  }

  function atualizarMoedas(f) {
    contadores.forEach((c) => c.atualizar());
    $("#em-cobre").textContent = `Tudo somado vale ${numero(Regras.emCobre(f))} de cobre.`;
  }

  // ============================================================ FICHA DA CRIATURA
  const barrasCriatura = {};
  const valoresCriatura = [];

  function montarEscolhasCriatura() {
    const { andares, tamanhos, ameacas } = C.regras.criaturas;
    const encher = (campo, lista) => $(campo).append(...lista.map((v) => el("option", { value: v }, String(v))));
    encher("#c-andar", Array.from({ length: andares }, (_, i) => i + 1));
    encher("#c-tamanho", tamanhos);
    encher("#c-ameaca", ameacas);
    $("#c-andar").addEventListener("change", (e) => mudarCriatura((c) => { c.andar = Regras.andar(e.target.value); }));
  }

  // Igual às barras de personagem, mas o máximo parte da base, digitada ali mesmo.
  function montarBarrasCriatura() {
    $("#c-barras").append(...Regras.BARRAS_CRIATURA.map(({ id, nome }) => {
      const mexer = (d) => mudarCriatura((c) => Regras.definirAtualCriatura(c, id, Regras.atualCriatura(c, id) + d));
      const atual = campoNumero({
        rotulo: `${nome} atual`, min: 0,
        ler: () => { const c = criatura(); return c && Regras.atualCriatura(c, id); },
        gravar: (n) => mudarCriatura((c) => Regras.definirAtualCriatura(c, id, n)),
      });
      const base = campoNumero({
        rotulo: `Base de ${nome}`,
        ler: () => criatura()?.base[id],
        gravar: (n) => mudarCriatura((c) => { c.base[id] = n; }),
      });
      const max = el("b"), cheio = el("i"), conta = el("p", { className: "nota" });
      barrasCriatura[id] = { atual, base, max, cheio, conta };
      return el("div", { className: "barra", "data-barra": id },
        el("div", { className: "barra-topo" }, el("span", { className: "barra-nome" }, nome), el("div", { className: "barra-valor" }, atual, el("span", {}, "de"), max)),
        el("div", { className: "trilho" }, cheio),
        el("div", { className: "barra-mexer" }, el("label", { className: "barra-base" }, "Base", base), quantia({ rotulo: nome, aplicar: mexer })),
        conta);
    }));
  }

  function montarValoresCriatura() {
    for (const [caixa, lista] of [["#c-atributos", C.criatura.atributos], ["#c-pericias", C.criatura.pericias]]) {
      $(caixa).append(...lista.map(({ id, nome }) => {
        const valor = passo({
          rotulo: nome,
          ler: () => criatura()?.valores[id] || 0,
          gravar: (n) => mudarCriatura((c) => { if (n) c.valores[id] = n; else delete c.valores[id]; }),
        });
        valoresCriatura.push(valor);
        return el("li", { className: "valor" }, el("div", { className: "valor-nome" }, nome), valor.no);
      }));
    }
  }

  function atualizarCriatura(c) {
    atualizarCampos("#criatura", c);
    $("#c-andar").value = c.andar;
    const maximos = Regras.maximosCriatura(c);
    for (const { id } of Regras.BARRAS_CRIATURA) {
      const b = barrasCriatura[id], { max, partes, minimo } = maximos[id];
      b.atual.atualizar();
      b.base.atualizar();
      b.max.textContent = numero(max);
      b.cheio.style.width = `${max ? (Regras.atualCriatura(c, id) / max) * 100 : 0}%`;
      b.conta.textContent = contaDaBase(c.base[id], partes.map((p) => `${sinal(p.valor)} de ${p.nome}`), minimo);
    }
    valoresCriatura.forEach((v) => v.atualizar());
  }

  // ---------- ataques, habilidades e loots
  const ROTULOS = { nome: "Nome", dano: "Dano", efeito: "Efeito", quantidade: "Quantidade dropada", descricao: "Descrição" };
  const SLOT = {
    ataques: { nome: "ataque", vazio: "Nenhum ataque ainda." },
    habilidades: { nome: "habilidade", vazio: "Nenhuma habilidade ainda." },
    loots: { nome: "loot", vazio: "Nenhum loot ainda." },
  };

  function desenharSlots(c, tipo) {
    const caixa = $(`#c-lista-${tipo}`);
    redesenhar(caixa, c[tipo].length ? c[tipo].map((slot) => cartaoSlot(tipo, slot)) : [el("li", { className: "nota" }, SLOT[tipo].vazio)]);
    $$("textarea", caixa).forEach(ajustarAltura);
  }

  function cartaoSlot(tipo, slot) {
    const campos = Regras.SLOTS[tipo].map((campo) => {
      const gravar = (e) => mudarCriatura((c) => { c[tipo].find((s) => s.id === slot.id)[campo] = e.target.value; });
      const props = { className: "campo", value: slot[campo], autocomplete: "off", oninput: gravar };
      const cresce = campo === "efeito" || campo === "descricao"; // texto comprido
      return el("label", { className: `slot-${campo}` }, ROTULOS[campo], cresce ? el("textarea", { ...props, rows: 1 }) : el("input", props));
    });
    return el("li", { className: `slot ${tipo}` }, campos,
      el("button", { type: "button", className: "bt so-icone slot-fora", "aria-label": `Remover ${slot.nome || SLOT[tipo].nome}`, onclick: () => removerSlot(tipo, slot) }, desenho("i-apagar")));
  }

  function novoSlot(tipo) {
    mudarCriatura((c) => { c[tipo].push(Regras.novoSlot(tipo)); }, { refazer: true });
    $(`#c-lista-${tipo} .slot:last-child input`).focus();
  }

  // Slot em branco sai na hora. Se tem algo escrito, pergunta antes.
  async function removerSlot(tipo, slot) {
    if (Regras.SLOTS[tipo].some((campo) => slot[campo].trim())) {
      const r = await perguntar({ titulo: `Remover ${slot.nome.trim() || SLOT[tipo].nome}?`, corpo: [el("p", {}, "O que está escrito será perdido.")], sim: "Remover", perigo: true });
      if (r !== "sim") return;
    }
    mudarCriatura((c) => { c[tipo] = c[tipo].filter((s) => s.id !== slot.id); }, { refazer: true });
  }

  // ============================================================ JANELA EM FORMA DE LIVRO
  // De um lado o índice com busca, do outro o texto do item escolhido.
  const janela = $("#janela");

  const textoTodo = (e) => Regras.semAcento([
    e.nome, e.grupo, e.tipo, e.raridade, e.descricao, e.cultura, e.areas, e.texto,
    ...(e.bonus || []).map((b) => b.nome),
    ...(e.habilidades || []).flatMap((h) => [h.nome, h.texto]),
    ...(e.itens || []).flatMap((i) => [i.nome, i.texto]),
    ...(e.semirracas || []).map(textoTodo),
  ].filter(Boolean).join(" "));

  // cfg: titulo, grupos, atual (id), resumo(e), marcado(e), texto(e, api), pe(e, api)
  function abrirJanela(cfg) {
    const todos = cfg.grupos.flatMap((g) => g.itens);
    const busca = new Map(todos.flatMap((e) => [e, ...(e.semirracas || [])]).map((e) => [e, textoTodo(e)]));
    let atual = null;

    const lista = el("div", { className: "folha-corpo" });
    const texto = el("div", { className: "folha-corpo", tabIndex: -1 });
    const pe = el("div", { className: "folha-pe" });
    const campoBusca = el("input", { type: "search", className: "campo", placeholder: "Buscar nome, efeito ou bônus", "aria-label": `Buscar em ${cfg.titulo}`, autocomplete: "off", oninput: () => desenharIndice() });
    const fechar = () => el("button", { type: "button", className: "bt so-icone discreto fecha-janela", "aria-label": "Fechar", onclick: () => janela.close() }, desenho("i-fechar"));

    function desenharIndice() {
      const termos = Regras.semAcento(campoBusca.value).split(/\s+/).filter(Boolean);
      const serve = (e) => termos.every((t) => busca.get(e).includes(t));
      const semis = (e) => (termos.length ? (e.semirracas || []).filter(serve).map((s) => s.nome).join(", ") : "");
      const grupos = cfg.grupos.map((g) => ({ ...g, itens: g.itens.filter(serve) })).filter((g) => g.itens.length);
      redesenhar(lista, grupos.length ? grupos.flatMap((g) => [
        g.nome && el("p", { className: "indice-grupo" }, g.nome),
        ...g.itens.map((e) => el("button", {
          type: "button", className: `verbete ${cfg.marcado(e) ? "marcado" : ""}`, "data-foco": e.id, "aria-current": e === atual ? "true" : null, onclick: () => mostrar(e),
        }, el("b", {}, e.nome), cfg.resumo(e) && el("small", {}, cfg.resumo(e)), semis(e) && el("small", {}, `Semirraça: ${semis(e)}`), cfg.marcado(e) && desenho("i-certo"))),
      ]).filter(Boolean) : [el("p", { className: "nada" }, `Nada encontrado para “${campoBusca.value.trim()}”.`)]);
    }

    const api = {
      desenharPe: () => redesenhar(pe, cfg.pe(atual, api).filter(Boolean)),
      desenharIndice,
      fechar: () => janela.close(),
    };
    function mostrar(e, { virar = true } = {}) {
      atual = e;
      if (virar) janela.dataset.lado = "texto";
      texto.replaceChildren(el("div", { className: "texto" }, cfg.texto(e, api)));
      texto.scrollTop = 0;
      api.desenharPe();
      desenharIndice();
    }

    janela.replaceChildren(
      el("section", { className: "folha folha-indice" },
        el("header", { className: "folha-topo" }, el("h2", { id: "janela-titulo" }, cfg.titulo), fechar(), el("div", { className: "busca" }, campoBusca)), lista),
      el("section", { className: "folha folha-texto" },
        el("header", { className: "folha-topo" }, botao("Índice", { className: "discreto volta-indice", onclick: () => { janela.dataset.lado = "indice"; } }, "i-voltar"), fechar()), texto, pe));

    // setas andam pelo índice; na busca, Enter ou seta para baixo abre o primeiro
    janela.onkeydown = (ev) => {
      const anda = { ArrowDown: 1, ArrowUp: -1 }[ev.key] || (ev.key === "Enter" && ev.target === campoBusca && 1);
      if (!anda || !(ev.target === campoBusca || lista.contains(ev.target))) return;
      ev.preventDefault();
      const todosNaTela = $$(".verbete", lista);
      const alvo = todosNaTela[ev.target === campoBusca ? 0 : todosNaTela.indexOf(ev.target) + anda];
      alvo?.focus();
      alvo?.click();
    };

    const inicial = todos.find((e) => e.id === cfg.atual);
    janela.dataset.lado = cfg.direto && inicial ? "texto" : "indice";
    mostrar(inicial || todos[0], { virar: false });
    janela.showModal();
    const verbete = lista.querySelector('[aria-current="true"]');
    verbete.scrollIntoView({ block: "center" });
    (verbete.offsetParent ? verbete : texto).focus({ preventScroll: true });
    if (cfg.direto && inicial) texto.querySelector(cfg.direto)?.scrollIntoView({ block: "start" });
  }
  // clicar fora do livro fecha (arrastar o mouse de dentro para fora, não)
  let apertou = null;
  janela.addEventListener("pointerdown", (e) => { apertou = e.target; });
  janela.addEventListener("click", (e) => { if (e.target === janela && apertou === janela) janela.close(); });

  // ---------- pedaços de texto das janelas
  const cabecalho = (e, acima) => [acima && el("p", { className: "grupo-nome" }, acima), el("h2", {}, e.nome), arabesco()];
  const secao = (titulo, ...nos) => [el("h3", {}, titulo), ...nos];
  const blocoHabilidade = (h) => [el("h4", {}, h.nome), h.texto ? formatar(h.texto) : el("p", { className: "nota" }, "O dono do RPG ainda não definiu. Dá para escrever na ficha.")];

  const aEscolha = (e) => [["atributos", "atributos"], ["pericias", "perícias"]]
    .filter(([tipo]) => e.escolha?.[tipo]).map(([tipo, nome]) => `+1 em ${e.escolha[tipo]} ${nome} à escolha`);

  function etiquetas(e) {
    const lista = [
      ...e.bonus.map((b) => el("li", { className: b.valor < 0 ? "menos" : "" }, `${sinal(b.valor)} ${b.nome}`)),
      ...aEscolha(e).map((t) => el("li", {}, t)),
    ];
    return lista.length ? el("ul", { className: "etiquetas" }, lista) : el("p", { className: "nota" }, "Nenhum bônus de atributo ou perícia.");
  }
  const resumoBonus = (e) => [...e.bonus.map((b) => `${b.nome} ${sinal(b.valor)}`), ...aEscolha(e)].join(", ");
  const listaItens = (e) => el("ul", { className: "lista-itens" }, e.itens.map((i) =>
    el("li", {}, el("b", {}, i.qtd > 1 ? `${i.qtd} ${i.nome}` : i.nome), i.texto && `: ${i.texto.replace(/\n/g, " ")}`)));
  const agrupar = (lista) => [...new Set(lista.map((e) => e.grupo))].map((nome) => ({ nome, itens: lista.filter((e) => e.grupo === nome) }));

  // Troca raça, classe ou profissão. Se alguma habilidade que vai sair foi editada, avisa antes.
  async function trocar(troca, aviso) {
    const perdidas = Regras.edicoesPerdidas(aberta(), troca);
    if (perdidas.length) {
      const r = await perguntar({
        titulo: "Trocar e perder suas edições?",
        corpo: [
          el("p", {}, "Você mudou estas habilidades, e elas saem da ficha com a troca:"),
          el("ul", {}, perdidas.map((h) => el("li", {}, `${h.nome || "Sem nome"}${h.nivel !== 1 ? `, nível ${h.nivel}` : ""}${h.textoEditado ? ", texto editado" : ""}`))),
        ],
        sim: "Trocar mesmo assim", nao: "Deixar como está", perigo: true,
      });
      if (r !== "sim") return;
    }
    recusa = "";
    mudar((f) => Regras.trocar(f, troca), { refazer: true });
    janela.close();
    avisar(aviso);
  }

  // ---------- raça e semirraça
  function abrirRaca(direto) {
    const f = aberta();
    let semi = f.semirraca;
    const status = [["vida", "Vida", "hp"], ["energia", "Energia", "energia"], ["mana", "Mana", "mana"], ["fome", "Fome", "fome"], ["sede", "Sede", "sede"]];
    abrirJanela({
      titulo: "Raças", grupos: agrupar(C.racas), atual: f.raca, direto,
      resumo: resumoBonus,
      marcado: (r) => r.id === f.raca,
      texto: (r, api) => {
        semi = r.id === f.raca ? f.semirraca : null;
        const opcao = (s) => el("label", { className: "semi" },
          el("input", { type: "radio", name: "semirraca", value: s?.id || "", checked: (s?.id || null) === semi, onchange: () => { semi = s?.id || null; api.desenharPe(); } }),
          s ? el("div", {},
            el("div", { className: "semi-nome" }, s.nome, s.raridade && el("em", {}, s.raridade)),
            formatar(s.descricao), etiquetas(s), s.habilidades.map(blocoHabilidade))
            : el("div", {}, el("div", { className: "semi-nome" }, "Decidir depois"), el("p", {}, "A ficha fica só com os bônus e as habilidades da raça.")));
        return [
          cabecalho(r, r.grupo),
          formatar(r.descricao),
          r.cultura && secao("Cultura", formatar(r.cultura)),
          secao("Valores", el("ul", { className: "numeros" }, status.map(([campo, nome, barra]) =>
            el("li", { "data-barra": barra, className: r.status[campo] == null ? "sem" : "" }, nome, el("b", {}, r.status[campo] ?? "não tem"))))),
          secao("Bônus", etiquetas(r)),
          r.habilidades.length > 0 && secao("Habilidades", r.habilidades.map(blocoHabilidade)),
          el("section", { id: "semirracas" }, r.semirracas.length
            ? [secao("Semirraças"), el("p", { className: "nota" }, "Escolha só uma. O bônus dela soma com o da raça."), [...r.semirracas, null].map(opcao)]
            : [secao("Semirraças"), el("p", { className: "nota" }, "Esta raça não tem semirraças.")]),
        ];
      },
      pe: (r, api) => {
        const s = C.semirraca(r.id, semi);
        const igual = r.id === f.raca && semi === f.semirraca;
        const nome = s ? `${r.nome}, ${s.nome}` : r.nome;
        return [
          f.raca && botao("Tirar raça", { className: "discreto", onclick: () => trocar({ raca: null, semirraca: null }, "A ficha ficou sem raça.") }),
          botao(igual ? `Manter ${nome}` : s || !r.semirracas.length ? `Escolher ${nome}` : `Escolher ${nome} sem semirraça`, {
            className: "principal", "data-foco": "escolher",
            onclick: () => (igual ? api.fechar() : trocar({ raca: r.id, semirraca: semi }, r.escolha
              ? `${nome} na ficha. Falta escolher os bônus em Atributos e perícias.`
              : `${nome} na ficha, com bônus e habilidades.`)),
          }),
        ];
      },
    });
  }

  // ---------- classe e profissão
  function abrirClasse() { abrirSimples("classe", "Classes", C.classes, "Itens base"); }
  function abrirProfissao() { abrirSimples("profissao", "Profissões", C.profissoes, "Itens"); }

  function abrirSimples(tipo, titulo, lista, tituloItens) {
    const f = aberta();
    const nomeTipo = tipo === "classe" ? "classe" : "profissão";
    abrirJanela({
      titulo, grupos: tipo === "classe" ? agrupar(lista) : [{ itens: lista }], atual: f[tipo],
      resumo: resumoBonus,
      marcado: (e) => e.id === f[tipo],
      texto: (e) => [
        cabecalho(e, e.grupo),
        formatar(e.descricao),
        secao("Bônus", etiquetas(e)),
        e.areas && secao("Bônus gerais", formatar(e.areas)),
        e.habilidades.length > 0 && secao(e.habilidades.length > 1 ? "Habilidades" : "Habilidade", e.habilidades.map(blocoHabilidade)),
        e.itens.length > 0 && secao(tituloItens, listaItens(e)),
      ],
      pe: (e, api) => [
        f[tipo] && botao(`Tirar ${nomeTipo}`, { className: "discreto", onclick: () => trocar({ [tipo]: null }, `A ficha ficou sem ${nomeTipo}.`) }),
        botao(e.id === f[tipo] ? `Manter ${e.nome}` : `Escolher ${e.nome}`, {
          className: "principal", "data-foco": "escolher",
          onclick: () => (e.id === f[tipo] ? api.fechar() : trocar({ [tipo]: e.id }, `${e.nome} na ficha.${e.itens.length ? " Pegue os itens base em Inventário." : ""}`)),
        }),
      ],
    });
  }

  // ---------- habilidades gerais
  function abrirGerais() {
    const sabe = (g) => aberta().gerais.includes(g.id);
    const linhaDe = (g, rotulo) => g.habilidades[0].texto.split("\n").find((l) => l.startsWith(rotulo));
    abrirJanela({
      titulo: "Habilidades gerais",
      grupos: [["comum", "Comuns"], ["mestra", "Mestras"]].map(([tipo, nome]) => ({ nome, itens: C.gerais.filter((g) => g.tipo === tipo) })),
      resumo: (g) => [linhaDe(g, "Custo")?.replace(/^Custo:\s*/, "").replace(/\.$/, ""), linhaDe(g, "Requisito")?.replace(/^Requisitos?:\s*/, "requer ").replace(/\.$/, "")].filter(Boolean).join(" · "),
      marcado: sabe,
      texto: (g) => [cabecalho(g, g.tipo === "mestra" ? "Habilidade mestra" : "Habilidade comum"), formatar(g.habilidades[0].texto)],
      pe: (g, api) => [sabe(g)
        ? botao("Esquecer", { "data-foco": "aprender", onclick: async () => {
            const h = Regras.habilidades(aberta()).find((x) => x.origem === g.chave);
            if (await esquecer(h)) { api.desenharPe(); api.desenharIndice(); }
          } })
        : botao(`Aprender ${g.nome}`, { className: "principal", "data-foco": "aprender", onclick: () => {
            mudar((f) => { f.gerais.push(g.id); }, { refazer: true });
            api.desenharPe();
            api.desenharIndice();
          } })],
    });
  }

  // ============================================================ BARRA DO TEMPO
  function desenharTempo() {
    const { turno, horario } = mundo.relogio;
    const { horarios, turnosPorHorario } = C.regras;
    $("#hora-figura").setAttribute("href", `#h-${horario % 4}`);
    $("#hora-nome").textContent = horarios[horario];
    $("#hora-turno").textContent = `Turno ${turno} de ${turnosPorHorario}`;
    $("#dia").style.setProperty("--turnos", turnosPorHorario);
    $("#dia").replaceChildren(...horarios.map((nome, h) => el("li", { className: h === horario ? "agora" : "" },
      el("span", {}, nome),
      Array.from({ length: turnosPorHorario }, (_, i) => {
        const passou = h < horario || (h === horario && i + 1 < turno);
        return el("i", { className: passou ? "foi" : h === horario && i + 1 === turno ? "agora" : "" });
      }))));
    $("#desfazer").disabled = !mundo.historico.length;
  }

  function depoisDoTempo() {
    desenharTempo();
    atualizar();
    guardar();
  }

  function avancar() {
    const { virou, perda, zeradas, afetadas } = Regras.avancarTurno(mundo);
    depoisDoTempo();
    const frases = [virou ? `Começou: ${C.regras.horarios[mundo.relogio.horario].toLowerCase()}.` : `Turno ${mundo.relogio.turno}.`];
    if (afetadas) frases.push(`Fome e sede −${perda} em ${plural(afetadas, "ficha", "fichas")}.`);
    for (const { ficha, barra } of zeradas) frases.push(`${nomeDe(ficha)} está com ${barra} em 0.`);
    avisar(frases.join(" "), { nome: "Desfazer", fazer: desfazer });
  }

  function desfazer() {
    if (!Regras.desfazerTurno(mundo)) return;
    depoisDoTempo();
    avisar(`De volta para ${C.regras.horarios[mundo.relogio.horario].toLowerCase()}, turno ${mundo.relogio.turno}.`);
  }

  async function acertarHora() {
    const { horarios, turnosPorHorario } = C.regras;
    const opcoes = (nome, titulo, lista, atual) => [el("p", { className: "nota" }, titulo), el("div", { className: "opcoes", role: "radiogroup", "aria-label": titulo, style: `--n:${Math.min(6, lista.length)}` },
      lista.map(({ valor, texto, figura }) => el("label", {}, el("input", { type: "radio", name: nome, value: valor, checked: valor === atual }), figura && desenho(figura), texto)))];
    const r = await perguntar({
      titulo: "Acertar o relógio",
      corpo: [
        el("p", {}, "Muda a hora sem tirar fome nem sede de ninguém."),
        ...opcoes("horario", "Horário", horarios.map((texto, i) => ({ valor: i, texto, figura: `h-${i % 4}` })), mundo.relogio.horario),
        ...opcoes("turno", "Turno", Array.from({ length: turnosPorHorario }, (_, i) => ({ valor: i + 1, texto: String(i + 1) })), mundo.relogio.turno),
      ],
      sim: "Acertar",
    });
    if (r !== "sim") return;
    const marcado = (nome) => Number($(`#pergunta input[name="${nome}"]:checked`).value);
    Regras.acertarRelogio(mundo, marcado("turno"), marcado("horario"));
    depoisDoTempo();
  }

  // ============================================================ GIRAR DADOS
  // Fica fora das fichas: funciona até sem nenhuma aberta, e nada daqui é guardado.
  const UM_A_UM = 40; // até esta quantidade aparece cada dado; acima, quantos caíram em cada face
  const comMouse = matchMedia("(pointer: fine)"), semMovimento = matchMedia("(prefers-reduced-motion: reduce)");
  const encolher = (e, texto) => e.style.setProperty("--letras", texto.length); // número comprido diminui para caber
  let quantosDados = 1;
  let rolando = 0;

  const quantidade = passo({
    rotulo: "quantidade de D6", min: 1,
    ler: () => quantosDados,
    gravar: (n) => { quantosDados = n; encolher(quantidade.campo, numero(n)); quantidade.atualizar(); },
  });
  quantidade.campo.id = "dados-campo";

  function mostrarDados(abre) {
    $("#dados").hidden = !abre;
    $("#abre-dados").hidden = abre;
    if (!abre) return $("#abre-dados").focus();
    // no celular o foco vai para o botão: no campo, o teclado abriria por cima
    (comMouse.matches ? quantidade.campo : $("#dados-girar .principal")).focus();
  }

  function girar() {
    const r = Regras.girarDados(quantosDados);
    const cadaUm = r.quantos <= UM_A_UM;
    const caixa = $("#dados-faces");
    const maiorNumero = Math.max(...r.porFace.map((n) => numero(n).length));
    const virar = (dado, n) => dado.firstChild.setAttribute("href", `#d-${n}`);
    const dados = cadaUm ? Array.from(r.dados, (n) => {
      const dado = desenho(`d-${n}`, "face");
      dado.style.setProperty("--tombo", `${Math.round(Math.random() * 14 - 7)}deg`);
      return dado;
    }) : [];
    const escrever = (id, n) => {
      $(id).textContent = numero(n);
      encolher($(id), numero(n));
    };
    const parar = () => {
      clearInterval(rolando);
      $("#dados").classList.remove("rolando");
      dados.forEach((dado, i) => virar(dado, r.dados[i]));
      escrever("#dados-total", r.total);
      escrever("#dados-potencial", r.potencial);
      $("#dados-quantos").textContent = plural(r.quantos, "dado", "dados");
      $("#dados-divisor").textContent = `total ÷ ${numero(C.regras.potencial)}`;
      $("#dados-fala").textContent = `${cadaUm ? `Dados: ${r.dados.join(", ")}. ` : ""}Total ${numero(r.total)}. Potencial ${numero(r.potencial)}.`;
    };

    clearInterval(rolando);
    $("#dados-fala").textContent = "";
    caixa.classList.toggle("contagem", !cadaUm);
    caixa.style.cssText = `--letras: ${maiorNumero}; --lado: ${r.quantos <= 6 ? 44 : r.quantos <= 15 ? 34 : 27}px`;
    caixa.replaceChildren(...(cadaUm ? dados : r.porFace.map((n, i) => el("span", {}, desenho(`d-${i + 1}`, "face"), el("b", {}, numero(n))))));
    caixa.hidden = $("#dados-soma").hidden = false;
    if (semMovimento.matches) return parar();
    $("#dados").classList.add("rolando");
    const fim = performance.now() + 450;
    rolando = setInterval(() => {
      if (performance.now() >= fim) parar();
      else dados.forEach((dado) => virar(dado, 1 + Math.floor(Math.random() * 6))); // só o movimento: o resultado já saiu
    }, 75);
  }

  // ============================================================ FICHAS SALVAS
  let listaDesenhada = "";
  const recolhidos = new Set(); // andares que o usuário fechou no meio de uma pesquisa

  const pesquisa = () => $(`#pesquisa-${mundo.aba}`).value.trim(); // cada aba tem o seu campo

  function desenharLista() {
    const f = naTela(), procura = pesquisa();
    const retrato = JSON.stringify([mundo.aba, procura, f?.id, noBestiario()
      ? [mundo.andares, [...recolhidos], mundo.criaturas.map((c) => [c.id, c.nome, c.andar, c.categoria, c.ameaca])]
      : mundo.fichas.map((x) => [x.id, x.nome, x.cadeado, x.raca, x.semirraca, x.classe])]);
    if (retrato === listaDesenhada) return;
    listaDesenhada = retrato;

    const termos = Regras.semAcento(procura).split(/\s+/).filter(Boolean);
    const serve = (x) => { const nome = Regras.semAcento(nomeDe(x)); return termos.every((t) => nome.includes(t)); };
    const achadas = salvas().filter(serve);
    const frase = (texto) => [el("li", { className: "sem-fichas" }, texto)];
    redesenhar($("#lista-fichas"),
      procura && !achadas.length ? frase(`Nada encontrado para “${procura}”.`)
      : noBestiario() ? gruposPorAndar(achadas, f, !!procura)
      : achadas.length ? achadas.map((x) => fitaDePersonagem(x, x === f))
      : frase("Nenhuma ainda. As fichas que você salvar aparecem aqui."));
    $("#nota-cadeado").hidden = noBestiario() || !mundo.fichas.length;
  }

  function fitaDePersonagem(x, eAberta) {
    const raca = C.raca(x.raca), classe = C.classe(x.classe);
    return el("li", { className: `marcador ${eAberta ? "aberto" : ""}`, "data-grupo": raca && Regras.idDe(raca.grupo) },
      el("button", { type: "button", className: "marcador-nome", "data-foco": `abrir-${x.id}`, "aria-current": eAberta ? "true" : null, onclick: () => abrirFicha(x.id) },
        el("b", {}, nomeDe(x)), (raca || classe) && el("small", {}, [raca?.nome, classe?.nome].filter(Boolean).join(", "))),
      el("button", {
        type: "button", className: "marcador-cadeado", "data-foco": `cadeado-${x.id}`,
        "aria-pressed": String(x.cadeado), "aria-label": `Cadeado de ${nomeDe(x)}`,
        title: x.cadeado ? "Travada: não perde fome nem sede" : "Destravada: perde fome e sede com o tempo",
        onclick: () => {
          x.cadeado = !x.cadeado;
          desenharLista();
          guardar();
          avisar(x.cadeado ? `${nomeDe(x)} não perde fome nem sede.` : `${nomeDe(x)} volta a perder fome e sede.`);
        },
      }, desenho(x.cadeado ? "i-fechado" : "i-aberto")));
  }

  function fitaDeCriatura(c, eAberta) {
    return el("li", { className: `marcador criatura ${eAberta ? "aberto" : ""}` },
      el("button", { type: "button", className: "marcador-nome", "data-foco": `abrir-${c.id}`, "aria-current": eAberta ? "true" : null, onclick: () => abrirFicha(c.id) },
        el("b", {}, nomeDe(c)), c.categoria.trim() && el("small", {}, c.categoria.trim()),
        c.ameaca && el("span", { className: "marcador-ameaca", title: `Ameaça ${c.ameaca}` }, el("span", { className: "so-leitor" }, "Ameaça "), c.ameaca)));
  }

  // Um grupo por andar, mesmo vazio. Na pesquisa, só os andares com resultado, já abertos.
  function gruposPorAndar(criaturas, f, procurando) {
    const andares = Array.from({ length: C.regras.criaturas.andares }, (_, i) => i + 1);
    return andares.map((andar) => ({ andar, daqui: criaturas.filter((c) => c.andar === andar) }))
      .filter(({ daqui }) => !procurando || daqui.length)
      .map(({ andar, daqui }) => {
        const aberto = procurando ? !recolhidos.has(andar) : mundo.andares.includes(andar);
        return el("li", { className: `andar ${daqui.includes(f) ? "atual" : ""}` },
          el("button", {
            type: "button", className: "andar-nome", "data-foco": `andar-${andar}`, "aria-expanded": String(aberto),
            "aria-label": `Andar ${andar}, ${plural(daqui.length, "criatura", "criaturas")}`,
            onclick: () => abrirOuFecharAndar(andar, !aberto),
          }, desenho("i-voltar"), el("span", {}, `Andar ${andar}`), el("b", {}, numero(daqui.length))),
          aberto && el("ul", {}, daqui.length ? daqui.map((c) => fitaDeCriatura(c, c === f)) : el("li", { className: "sem-fichas" }, "Nenhuma criatura neste andar.")));
      });
  }

  // Durante a pesquisa, abrir e fechar vale só para ela: ao limpar o campo, a lista volta como estava.
  function abrirOuFecharAndar(andar, abre) {
    if (pesquisa()) { if (abre) recolhidos.delete(andar); else recolhidos.add(andar); }
    else mundo.andares = abre ? [...mundo.andares, andar] : mundo.andares.filter((n) => n !== andar);
    if (abre) mundo.ultimoAndar = andar;
    desenharLista();
    guardar();
  }

  function pesquisar() {
    recolhidos.clear();
    desenharLista();
  }

  function mostrarLista(abre) {
    $("#fichas").classList.toggle("aberta", abre);
    $("#abre-fichas").setAttribute("aria-expanded", String(abre));
    if (abre) $("#nova").focus();
  }

  // A criatura já nasce num andar, então ele não conta como algo preenchido.
  const emBranco = (f) => {
    const nova = noBestiario() ? Regras.novaCriatura(f.andar) : Regras.novaFicha();
    return JSON.stringify({ ...f, id: 0 }) === JSON.stringify({ ...nova, id: 0 });
  };
  const campoDoNome = () => $(noBestiario() ? "#c-nome" : "#nome");

  // Antes de sair de um rascunho, pergunta o que fazer com ele. false = ficar nele.
  async function resolverRascunho() {
    const f = mundo.rascunho;
    if (!f) return true;
    if (!emBranco(f)) {
      const r = await perguntar({
        titulo: f.nome.trim() ? `Salvar ${f.nome.trim()} antes de sair?` : "Salvar o rascunho antes de sair?",
        corpo: [el("p", {}, "Esta ficha ainda não está na barra de fichas salvas.")],
        sim: "Salvar", outro: "Descartar", nao: "Continuar nela",
      });
      if (r === "nao") return false;
      if (r === "sim") { salvas().push(f); marcarAberta(f.id); }
    }
    mundo.rascunho = null;
    return true;
  }

  function trocarFicha() {
    recusa = "";
    editando.clear();
    desenharTudo();
    guardar();
    scrollTo({ top: 0, behavior: "instant" });
  }

  async function abrirFicha(id) {
    mostrarLista(false);
    if (naTela()?.id === id || !(await resolverRascunho())) return;
    marcarAberta(id);
    trocarFicha();
  }

  // Cada aba volta para a ficha que estava aberta nela.
  async function trocarAba(aba) {
    if (mundo.aba === aba || !(await resolverRascunho())) return;
    mundo.aba = aba;
    trocarFicha();
  }

  async function criarFicha() {
    mostrarLista(false);
    if (!(await resolverRascunho())) return;
    mundo.rascunho = noBestiario() ? Regras.novaCriatura(mundo.ultimoAndar) : Regras.novaFicha();
    trocarFicha();
    campoDoNome().focus({ preventScroll: true });
  }

  // ============================================================ AÇÕES
  function salvar() {
    const f = naTela();
    if (!f.nome.trim()) {
      campoDoNome().focus();
      return avisar(`Escreva o nome ${noBestiario() ? "da criatura" : "do personagem"} para salvar.`);
    }
    if (f === mundo.rascunho) {
      salvas().push(f);
      mundo.rascunho = null;
      marcarAberta(f.id);
    }
    if (!guardarAgora()) return avisar("Este navegador não deixou salvar. Use Exportar.");
    desenharLista();
    atualizarRosto(f);
    const selo = $("#selo");
    selo.classList.remove("carimbar");
    void selo.getBoundingClientRect(); // reinicia a animação
    selo.classList.add("carimbar");
    avisar(`A ficha de ${f.nome.trim()} está salva ${noBestiario() ? `no andar ${f.andar}` : "neste navegador"}.`);
  }

  function exportar() {
    const f = naTela();
    const dados = noBestiario() ? { arquivo: TIPO_CRIATURA, versao: 1, criatura: f } : { arquivo: TIPO_ARQUIVO, versao: 1, ficha: f };
    const nome = nomeDe(f).replace(/[\\/:*?"<>|]+/g, " ").trim();
    const link = el("a", { href: URL.createObjectURL(new Blob([JSON.stringify(dados, null, 2)], { type: "application/json" })), download: `${nome} - ${noBestiario() ? "Bestiário" : "Ascensum"}.json` });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    avisar("Arquivo da ficha gerado. Abra em outro aparelho com Importar.");
  }

  // A marca do arquivo diz para qual aba ele vai. Sem uma das duas, é recusado.
  function lerArquivo(texto) {
    const lido = JSON.parse(texto);
    if (lido.arquivo === TIPO_ARQUIVO) return { aba: "personagens", f: Regras.normalizar(lido.ficha) };
    if (lido.arquivo === TIPO_CRIATURA) return { aba: "bestiario", f: Regras.normalizarCriatura(lido.criatura) };
    throw new Error("outro tipo de arquivo");
  }

  async function importar(arquivos) {
    // lê tudo antes de mexer em algo: um arquivo errado não pode custar o rascunho
    const lidas = [], ruins = [];
    for (const arquivo of arquivos) {
      try {
        lidas.push(lerArquivo(await arquivo.text()));
      } catch {
        ruins.push(arquivo.name);
      }
    }
    const recusadas = ruins.length ? `Não é ficha do Ascensum: ${ruins.join(", ")}.` : "";
    if (!lidas.length) return recusadas && avisar(recusadas);
    if (!(await resolverRascunho())) return;
    let ultima = null, quantas = 0;
    for (const { aba, f } of lidas) {
      const { lista } = ABAS[aba];
      const i = mundo[lista].findIndex((x) => x.id === f.id);
      if (i >= 0) {
        const r = await perguntar({
          titulo: `${nomeDe(f)} já está neste navegador`,
          corpo: [el("p", {}, "Trocar a ficha daqui pela do arquivo ou ficar com as duas?")],
          sim: "Trocar", outro: "Ficar com as duas",
        });
        if (r === "nao") continue;
        if (r === "sim") mundo[lista][i] = f;
        else { f.id = Regras.novoId(aba === "bestiario" ? "c" : "f"); mundo[lista].push(f); }
      } else mundo[lista].push(f);
      mundo.aba = aba;
      marcarAberta(f.id);
      ultima = f;
      quantas++;
    }
    trocarFicha();
    const entraram = quantas === 1 ? `${nomeDe(ultima)} entrou ${noBestiario() ? `no andar ${ultima.andar} do Bestiário` : "nas fichas salvas"}.` : quantas ? `${quantas} fichas importadas.` : "";
    if (entraram || recusadas) avisar([entraram, recusadas].filter(Boolean).join(" "));
  }

  async function limpar() {
    const f = naTela();
    const r = await perguntar({
      titulo: `Limpar a ficha de ${nomeDe(f)}?`,
      corpo: [el("p", {}, noBestiario()
        ? "Categoria, tamanho, ameaça, status, atributos, perícias, ataques, habilidades e loots voltam ao início. Ficam só o nome e o andar."
        : "Raça, classe, profissão, pontos, inventário, habilidades, moedas e XP voltam ao início. Ficam só os nomes do personagem e do jogador."), el("p", {}, "Não dá para desfazer.")],
      sim: "Limpar ficha", perigo: true,
    });
    if (r !== "sim") return;
    if (noBestiario()) Object.assign(f, Regras.novaCriatura(f.andar), { id: f.id, nome: f.nome });
    else Object.assign(f, Regras.novaFicha(), { id: f.id, nome: f.nome, jogador: f.jogador, cadeado: f.cadeado });
    trocarFicha();
    avisar("Ficha limpa.");
  }

  async function apagar() {
    const f = naTela();
    const rascunho = f === mundo.rascunho;
    const r = await perguntar({
      titulo: rascunho ? "Descartar este rascunho?" : `Apagar a ficha de ${nomeDe(f)}?`,
      corpo: [el("p", {}, rascunho ? "O que você preencheu será perdido." : "A ficha sai deste navegador e não dá para desfazer. Se quiser guardar uma cópia, exporte antes.")],
      sim: rascunho ? "Descartar" : "Apagar ficha", perigo: true,
    });
    if (r !== "sim") return;
    if (rascunho) mundo.rascunho = null;
    else {
      // abre a vizinha na barra, onde as criaturas aparecem por andar
      const naBarra = noBestiario() ? [...mundo.criaturas].sort((a, b) => a.andar - b.andar) : mundo.fichas;
      const i = naBarra.findIndex((x) => x.id === f.id);
      marcarAberta((naBarra[i + 1] || naBarra[i - 1])?.id ?? null);
      mundo[ABAS[mundo.aba].lista] = salvas().filter((x) => x.id !== f.id);
    }
    trocarFicha();
    avisar(rascunho ? "Rascunho descartado." : `A ficha de ${nomeDe(f)} foi apagada.`);
  }

  function aplicarTema() {
    const escuro = mundo.tema === "escuro";
    document.documentElement.dataset.tema = mundo.tema;
    $("#tema-nome").replaceChildren("Tema", el("i", {}, escuro ? " claro" : " escuro"));
    $("#tema-figura").setAttribute("href", escuro ? "#i-vela" : "#i-lua");
    $('meta[name="theme-color"]').content = escuro ? "#C4B7DC" : "#FBF2D8";
  }

  // ============================================================ DESENHAR
  // Números e textos que mudam a cada toque.
  function atualizar() {
    const f = naTela();
    desenharLista();
    atualizarRosto(f);
    if (!f) return;
    if (noBestiario()) return atualizarCriatura(f);
    atualizarEquipamento(f); // antes dos campos: caixa de texto escondida não tem altura para medir
    atualizarCampos("#personagem", f);
    atualizarEscolhidos(f);
    atualizarBarras(f);
    atualizarValores(f);
    atualizarInventario(f);
    nivelPoder.atualizar();
    atualizarMoedas(f);
  }
  // Além dos números, as listas que ganham ou perdem linhas.
  function desenharFicha() {
    const f = naTela();
    if (noBestiario()) {
      for (const tipo of Object.keys(Regras.SLOTS)) desenharSlots(f, tipo);
    } else {
      desenharEscolhas(f);
      desenharBonus(f);
      desenharItens(f);
      desenharHabilidades(f);
    }
    atualizar();
  }
  function desenharTudo() {
    const f = naTela();
    for (const e of $$(".so-com-ficha, [data-aba]")) {
      const deOutraAba = "aba" in e.dataset && e.dataset.aba !== mundo.aba;
      e.hidden = deOutraAba || (e.classList.contains("so-com-ficha") && !f);
    }
    for (const aba of Object.keys(ABAS)) $(`#aba-${aba}`).setAttribute("aria-pressed", String(aba === mundo.aba));
    $("#vazio").hidden = !!f;
    desenharTempo();
    if (f) desenharFicha();
    else atualizar();
  }

  // ============================================================ COMEÇO
  ler();
  montarBarras();
  montarValores();
  montarMoedas();
  montarEscolhasCriatura();
  montarBarrasCriatura();
  montarValoresCriatura();
  ligarEquipamento();
  ligarCampos("#personagem", mudar);
  ligarCampos("#criatura", mudarCriatura);
  $("#inv-extra").append(espacoExtra.no);
  $("#poder-nivel").append(nivelPoder.no);
  $("#dados-girar label").after(quantidade.no);

  const aoTocar = {
    avancar, desfazer, hora: acertarHora,
    "aba-personagens": () => trocarAba("personagens"), "aba-bestiario": () => trocarAba("bestiario"),
    nova: criarFicha, "vazio-nova": criarFicha,
    "abre-fichas": () => mostrarLista(true), "fecha-fichas": () => mostrarLista(false), cortina: () => mostrarLista(false),
    salvar, exportar, limpar, apagar,
    importar: () => $("#arquivo").click(),
    tema: () => { mundo.tema = mundo.tema === "escuro" ? "claro" : "escuro"; aplicarTema(); guardar(); },
    "ver-raca": () => abrirRaca(), "ver-semirraca": () => abrirRaca("#semirracas"), "ver-classe": abrirClasse, "ver-profissao": abrirProfissao,
    "novo-item": novoItem, "itens-base": pegarItensBase,
    "novo-ataque": () => novoSlot("ataques"), "nova-habilidade": () => novoSlot("habilidades"), "novo-loot": () => novoSlot("loots"),
    "abre-dados": () => mostrarDados(true), "fecha-dados": () => mostrarDados(false),
  };
  for (const [id, fazer] of Object.entries(aoTocar)) $(`#${id}`).addEventListener("click", () => fazer());
  for (const aba of Object.keys(ABAS)) $(`#pesquisa-${aba}`).addEventListener("input", pesquisar);
  $("#arquivo").addEventListener("change", async (e) => { const arquivos = [...e.target.files]; e.target.value = ""; await importar(arquivos); });
  $("#dados-girar").addEventListener("submit", (e) => {
    e.preventDefault();
    girar();
    quantidade.campo.mostrar();
    if (document.activeElement !== quantidade.campo) return;
    if (comMouse.matches) quantidade.campo.select();
    else quantidade.campo.blur(); // fecha o teclado do celular, que cobriria o resultado
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || $("dialog[open]")) return;
    if ($("#fichas").classList.contains("aberta")) mostrarLista(false);
    else if (!$("#dados").hidden) mostrarDados(false);
  });

  // Grava antes de a página fechar ou ir para segundo plano no celular.
  addEventListener("pagehide", guardarAgora);
  document.addEventListener("visibilitychange", () => { if (document.hidden) guardarAgora(); });
  // Outra aba mudou as fichas: acompanha, para uma não apagar o que a outra fez.
  // Cada aba continua na ficha e no rascunho que já estavam abertos nela.
  addEventListener("storage", (e) => {
    if (e.key !== CHAVE || !e.newValue) return;
    const { aba, abertaId, criaturaId, andares, ultimoAndar, rascunho } = mundo;
    ler();
    Object.assign(mundo, { aba, andares, ultimoAndar, rascunho });
    if (mundo.fichas.some((f) => f.id === abertaId)) mundo.abertaId = abertaId;
    if (mundo.criaturas.some((c) => c.id === criaturaId)) mundo.criaturaId = criaturaId;
    aplicarTema();
    desenharTudo();
  });
  // Navegador sem caixas de texto que crescem sozinhas: refaz a altura ao girar o celular.
  addEventListener("resize", () => $$("textarea").forEach(ajustarAltura));

  // O índice do alto acompanha o capítulo que está na tela. Personagem e criatura têm cada um o seu.
  const indices = $$(".atalhos").map((indice) => ({ indice, capitulos: $$("a", indice).map((link) => ({ link, capitulo: $(link.hash) })) }));
  let aqui, quadro = 0;
  function acompanhar() {
    quadro = 0;
    const { indice, capitulos } = indices.find((x) => x.indice.dataset.aba === mundo.aba);
    const noFim = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
    const vistos = indice.hidden ? [] : noFim ? capitulos : capitulos.filter((c) => c.capitulo.getBoundingClientRect().top < innerHeight * 0.3);
    const link = vistos.at(-1)?.link;
    if (link === aqui) return;
    aqui?.classList.remove("aqui");
    link?.classList.add("aqui");
    aqui = link;
    indice.scrollTo({ left: link ? link.offsetLeft - (indice.clientWidth - link.offsetWidth) / 2 : 0 });
  }
  addEventListener("scroll", () => { quadro ||= requestAnimationFrame(acompanhar); }, { passive: true });

  aplicarTema();
  desenharRecado();
  desenharTudo();
})();
