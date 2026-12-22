// Registro de conferências: onde duas fontes discordam sobre o mesmo produto.
//
// Por que este arquivo existe
// ---------------------------
// Toda importação de material (ICL, Gran7, portfólio Agrocete, guia Nitro)
// seguiu a mesma regra: enriquecer, nunca sobrescrever. Quando o material novo
// discordava da base, o valor da base ficou e a divergência virou uma frase
// dentro de `observations` do produto.
//
// O problema é que uma frase dentro da ficha de um produto entre 1.647 não é
// uma pendência: é um bilhete perdido. Ninguém abre a ficha do PROFOL
// Produtividade para descobrir que existe uma pergunta em aberto sobre ele.
//
// Aqui as divergências viram lista: o que cada fonte diz, o que foi decidido,
// com que evidência, e o que ainda falta conferir. As que a aritmética já
// resolveu ficam marcadas como resolvidas e com a prova junto — não somem,
// porque a decisão tem que continuar auditável.
//
// O que este arquivo NÃO faz: mudar valor de produto. Nada aqui entra em
// cálculo. Os números do catálogo continuam onde estavam; isto é a camada de
// procedência em cima deles.

export const CHECK_STATUS = {
  resolvido: {
    label: "Resolvido",
    tone: "ok",
    meaning: "A evidência fecha a questão. O valor do catálogo fica, e agora com motivo escrito.",
  },
  aberto: {
    label: "Em aberto",
    tone: "warn",
    meaning: "Nada no catálogo arbitra. Precisa do rótulo, da bula ou da ficha técnica do fabricante.",
  },
};

export const CHECK_KINDS = {
  divergencia: "Divergência entre fontes",
  convencao: "Convenção de rótulo",
  duplicidade: "Registro possivelmente duplicado",
  equivalencia: "Equivalência a confirmar",
  manejo: "Manejo",
};

/**
 * Cada entrada:
 *  - `products`: nomes como estão no catálogo, para a tela linkar a ficha
 *  - `readings`: as leituras em conflito, cada uma com a sua fonte
 *  - `evidence`: o que foi verificado (vazio quando não há nada a verificar)
 *  - `verdict`: o que vale hoje no catálogo e por quê
 *  - `todo`: o que ainda precisa ser conferido, e onde
 */
export const DATA_CHECKS = [
  {
    id: "rr-plus-contaminado",
    status: "resolvido",
    kind: "divergencia",
    title: "GRAP Manganês RR Plus: os gramas do material são de outro produto",
    products: ["GRAP Manganês RR Plus"],
    readings: [
      { source: "Base interna", value: "Mn 87,5 g/L · S 50 g/L · densidade 1,25" },
      { source: "Portfólio e posicionamento Agrocete (PDF)", value: "Mn 171,6 g · S 100,1 g" },
    ],
    evidence: [
      "A base é coerente consigo mesma: 7% × 1,25 × 10 = 87,5 e 4% × 1,25 × 10 = 50.",
      "Os gramas do PDF implicam densidade 2,45 pelo Mn e 2,50 pelo S — discordam entre si, e qualquer um dos dois é impossível para um foliar.",
      "Esses dois números são exatamente a garantia do GRAP 140 FLUID, que está no catálogo com S 100,1 e Mn 171,6 (densidade 1,43).",
    ],
    verdict:
      "Não é divergência de dado, é linha contaminada no PDF: a célula do RR Plus recebeu os gramas do 140 FLUID. A base interna fica, e desta vez com a razão registrada.",
    todo: null,
  },
  {
    id: "amyno-mont-enxofre",
    status: "resolvido",
    kind: "divergencia",
    title: "GRAP Amyno 15 e MONT 15: o enxofre do material não fecha com o próprio manganês",
    products: ["GRAP Amyno 15", "GRAP MONT 15"],
    readings: [
      { source: "Base interna", value: "S 67,5 g/L (5% × 1,35 × 10)" },
      { source: "Portfólio e posicionamento Agrocete (PDF)", value: "S 76,5 g/L" },
    ],
    evidence: [
      "Dentro da MESMA linha do PDF, o Mn implica densidade 1,35 e o S implica 1,53. A linha não fecha consigo mesma.",
      'A observação de bula já cadastrada no Amyno 15 diz literalmente "S 5% (67,50 g/L)" — que é o valor da base.',
    ],
    verdict:
      "A bula do próprio produto confirma a base. O 76,5 do PDF é erro de digitação na célula.",
    todo: null,
  },
  {
    id: "pullseed-g-nitrogenio",
    status: "resolvido",
    kind: "divergencia",
    title: "Pullseed G: o nitrogênio, resolvido pela própria família",
    products: ["Pullseed G", "Pullseed L", "Pullseed Ni"],
    readings: [
      { source: "Catálogo (pelo percentual)", value: "N 3% → 40,2 g/L" },
      { source: "Material MICROXISTO", value: "N 3,0% (53,6 g/L)" },
    ],
    evidence: [
      "A linha do material não fecha: 3% × 1,34 × 10 = 40,2, não 53,6. O 53,6 corresponderia a 4%.",
      "Pullseed L e Pullseed Ni têm a mesma densidade 1,34, declaram N 3% e estão no catálogo com 40,2 g/L.",
    ],
    verdict:
      "O percentual está certo e o g/L do material está errado. O catálogo já usa 40,2 — nada muda, a dúvida é que fecha.",
    todo: "O zinco do mesmo produto continua em aberto (ver abaixo).",
  },
  {
    id: "pullseed-g-zinco",
    status: "aberto",
    kind: "divergencia",
    title: "Pullseed G: o zinco tem três leituras possíveis e nenhuma se confirma",
    products: ["Pullseed G"],
    readings: [
      { source: "Catálogo (pelo percentual)", value: "Zn 8% → 107,2 g/L" },
      { source: "Material MICROXISTO (pelo g/L)", value: "26,8 g/L → 2%" },
      { source: "Pullseed L e Ni, mesma família", value: "Zn 1% → 13,4 g/L" },
    ],
    evidence: [
      "Ao contrário do nitrogênio, aqui a família não ajuda: 8%, 2% e 1% são três valores diferentes, e o da família não bate com nenhuma das duas leituras do material.",
      "A diferença não é cosmética: entre 13,4 e 107,2 g/L há um fator de 8 no custo por kg de zinco.",
    ],
    verdict: "O catálogo usa 107,2 g/L, vindo do percentual declarado. Pode estar errado.",
    todo: "Confirmar o Zn no rótulo do Pullseed G. É a pendência de maior impacto numérico da lista.",
  },
  {
    id: "profol-cu-b",
    status: "aberto",
    kind: "divergencia",
    title: "PROFOL Produtividade: cobre e boro divergem entre as duas fontes ICL",
    products: ["PROFOL Produtividade"],
    readings: [
      { source: "Base interna", value: "Cu 5 · B 15" },
      { source: "Material ICL novo", value: "Cu 3 · B 18" },
    ],
    evidence: [
      "O produto não tem densidade cadastrada, então não há conta que arbitre: as duas leituras são internamente possíveis.",
    ],
    verdict: "O catálogo mantém Cu 5 e B 15, por serem os valores que já estavam conferidos.",
    todo: "Conferir na ficha técnica da ICL qual das duas versões é a vigente.",
  },
  {
    id: "kellus-inox-pk",
    status: "aberto",
    kind: "convencao",
    title: 'Kellus Inox: "P" lido como P2O5',
    products: ["Kellus Inox"],
    readings: [
      { source: "Material ICL", value: 'declara "P" 3%' },
      { source: "Catálogo", value: "interpretado como P2O5 3%" },
    ],
    evidence: [
      "A convenção de rótulo no Brasil é declarar P2O5 e K2O, e foi essa a leitura adotada.",
      "Se for fósforo elementar, o P2O5 equivalente seria 3% × 2,29 = 6,87% — mais que o dobro do que está cadastrado.",
    ],
    verdict: "O catálogo assume P2O5, que é a leitura mais provável, e diz isso na ficha.",
    todo: "Confirmar na ficha técnica da ICL se o símbolo é elementar ou óxido.",
  },
  {
    id: "kmol-k",
    status: "aberto",
    kind: "convencao",
    title: 'Manganês Kmol: "K" lido como K2O',
    products: ["Manganês Kmol"],
    readings: [
      { source: "Material GRAN7", value: 'declara "K" 1%' },
      { source: "Catálogo", value: "interpretado como K2O 1%" },
    ],
    evidence: [
      "Mesma convenção adotada nos materiais ICL.",
      "Se for potássio elementar, o K2O equivalente seria 1% × 1,2 = 1,20% — diferença pequena, mas é a mesma pergunta.",
    ],
    verdict: "O catálogo assume K2O e diz isso na ficha.",
    todo: "Confirmar na ficha técnica da GRAN7.",
  },
  {
    id: "amyno-mont-identicos",
    status: "aberto",
    kind: "duplicidade",
    title: "GRAP Amyno 15 e GRAP MONT 15 têm garantia idêntica, dose diferente",
    products: ["GRAP Amyno 15", "GRAP MONT 15"],
    readings: [
      { source: "GRAP Amyno 15", value: "Mn 81 · S 67,5 · Zn 40,5 · B 6,75 · Cu 6,75 · Mo 1,35 · dens. 1,35 · dose 1,25 L/ha" },
      { source: "GRAP MONT 15", value: "Mn 81 · S 67,5 · Zn 40,5 · B 6,75 · Cu 6,75 · Mo 1,35 · dens. 1,35 · dose 1,5 L/ha" },
    ],
    evidence: [
      "Os seis nutrientes e a densidade são idênticos até a última casa; só a dose padrão difere.",
      "Pode ser a mesma formulação vendida com dois posicionamentos, ou um registro cadastrado a partir do outro.",
    ],
    verdict:
      "Os dois continuam no catálogo como estão — apagar um seria decidir pela equipe, e a matriz de equivalência aponta para ambos.",
    todo:
      "Confirmar com a Agrocete se são duas formulações ou duas marcas do mesmo produto. Se forem o mesmo, o comparativo está contando duas vezes.",
  },
  {
    id: "equivalencia-a-confirmar",
    status: "aberto",
    kind: "equivalencia",
    title: "Duas equivalências Agrocete entraram marcadas como não confirmadas",
    products: ["Produbor (Linha MIB)", "Kellus Copper"],
    readings: [
      { source: "Produbor (Linha MIB)", value: "GRAP BORIC (a confirmar)" },
      { source: "Kellus Copper", value: "GRAP COBRE (a confirmar composição)" },
    ],
    evidence: [
      "A marcação veio da própria matriz de equivalência e nunca foi revisada.",
      "A equivalência alimenta o botão de transformar manejo concorrente em manejo Agrocete, então um par errado vira recomendação errada.",
    ],
    verdict: "Os pares continuam no catálogo com a marcação de dúvida visível.",
    todo: "Validar os dois pares com a equipe técnica da Agrocete.",
  },
  {
    id: "milho-dois-manejos",
    status: "aberto",
    kind: "manejo",
    title: "Duas listas de Milho na mesma seleção, sem nada que diga qual é a vigente",
    products: [],
    readings: [
      { source: '"Milho" (3 etapas)', value: "ST PRO, NODPHOS, BIOSTAT, BEESTRIC · ORGANO TOP, AMYNO 15, EVIC S, FIELD PRO" },
      { source: '"Milho (posicionamento 2024)" (5 etapas)', value: "ST PRO, AL, NODPHOS, EXTRANOD · NITRO, AMYNO 15, 104 FLUID" },
    ],
    evidence: [
      "Não são duplicata: vêm de materiais diferentes e recomendam produtos diferentes.",
      'Só a segunda registra a origem ("POSICIONAMENTO SORGO, página 2"). A primeira não diz de onde veio.',
    ],
    verdict:
      "As duas continuam disponíveis — descartar uma sem saber qual é a atual perderia manejo oficial.",
    todo:
      "Dizer qual das duas é a vigente, ou o que distingue uma da outra, para a lista parar de oferecer duas opções iguais no nome.",
  },
];

/** Lacunas estruturais: não são discordância, é dado que nunca chegou. */
export const GAP_KINDS = [
  {
    id: "sem-densidade",
    title: "Travados em percentual por falta de densidade",
    why: "Sem densidade não dá para converter %m/m em g/L, e sem g/L o produto não entra em custo por kg de nutriente nem no NCI. Assumir densidade 1,0 seria inventar a base da conta.",
    fix: "Uma densidade por produto destrava o produto inteiro — dá para informar pelo botão Editar da ficha.",
    match: (p) =>
      p.nutrientsPercent &&
      Object.keys(p.nutrientsPercent).length > 0 &&
      (!p.nutrients || Object.keys(p.nutrients).length === 0),
  },
  {
    id: "sem-composicao",
    title: "Sem composição declarada",
    why: "Entraram pela matriz de equivalência, que traz o nome e o equivalente Agrocete mas nenhuma garantia. Aparecem na busca e na equivalência, não no comparativo de nutrientes.",
    fix: "Depende de material do fabricante; é o maior bloco de dado faltante do catálogo.",
    match: (p) =>
      (!p.nutrients || Object.keys(p.nutrients).length === 0) &&
      (!p.nutrientsPercent || Object.keys(p.nutrientsPercent).length === 0),
  },
  {
    id: "nome-repetido",
    title: "Mesmo nome em marcas diferentes",
    why: 'Nomes genéricos ("Magnésio", "Zinco", "Molibdênio 15%") se repetem entre fabricantes. Na busca, dois resultados idênticos no nome só se distinguem pela marca embaixo.',
    fix: "Não é erro: é o mercado. Fica listado para quem monta manejo saber que precisa olhar a marca.",
    match: null, // calculado em conjunto, não produto a produto
  },
];
