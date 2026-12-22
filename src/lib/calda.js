// pH dos produtos e leitura de calda.
//
// ATENÇÃO AO QUE ESTE MÓDULO NÃO FAZ, porque é o erro fácil de cometer aqui:
// ele NÃO calcula o pH final da calda. O pH que o catálogo guarda é o do
// produto CONCENTRADO, medido pelo fabricante. Um produto de pH 1,5 colocado
// a 1 L em 200 L de água não deixa a calda em pH 1,5 - o resultado depende da
// dose, do volume, da alcalinidade (poder tampão) da água e de tudo o mais que
// está no tanque. Nenhum desses quatro dados está no catálogo.
//
// Então o que dá para afirmar, e é o que este módulo afirma: em que faixa o
// produto está, para que lado ele empurra a calda, e quais combinações da
// seleção merecem medição antes de aplicar. O número final sai do peagâmetro,
// no tanque, não daqui.
//
// As faixas vêm de material técnico de extensão, não de medição nossa - ver
// PH_SOURCES no fim do arquivo.

/**
 * Lê o pH como ele está gravado no catálogo e devolve faixa numérica.
 *
 * Os 51 produtos com pH usam seis grafias diferentes, todas vindas das
 * planilhas e dos materiais dos fabricantes:
 *   "5,0"                    valor único, decimal com vírgula
 *   "7"                      valor único inteiro
 *   "5,05"                   duas casas
 *   "12 a 14"                faixa com " a "
 *   "3-4"                    faixa com hífen
 *   ">13"                    limite aberto
 *   "5 (estimado, ver nota)"  valor único + anotação de que é estimativa
 *
 * A anotação de estimativa é preservada em `estimated`: um pH estimado não é
 * um pH medido, e a tela precisa poder dizer a diferença.
 */
export function parsePh(raw) {
  if (raw == null) return null;
  const text = String(raw).trim();
  if (!text) return null;

  // "5 (estimado, ver nota)" - a anotação some do número e vira uma marca.
  const estimated = /estimad/i.test(text);
  const note = (text.match(/\(([^)]*)\)/) || [])[1] || null;
  const clean = text.replace(/\([^)]*\)/g, " ").trim();

  const num = (s) => {
    const v = Number(String(s).replace(",", ".").trim());
    return Number.isFinite(v) ? v : null;
  };

  const open = clean.match(/^([<>])\s*([\d,.]+)$/);
  if (open) {
    const v = num(open[2]);
    if (v == null) return null;
    return open[1] === ">"
      ? { min: v, max: null, openAbove: true, estimated, note, raw: text }
      : { min: null, max: v, openBelow: true, estimated, note, raw: text };
  }

  // " a " e "-" são a mesma coisa: faixa. O hífen só conta entre dois números,
  // para não partir um nome ou um sinal.
  const range = clean.match(/^([\d,.]+)\s*(?:a|-|–|até)\s*([\d,.]+)$/i);
  if (range) {
    const a = num(range[1]);
    const b = num(range[2]);
    if (a == null || b == null) return null;
    return { min: Math.min(a, b), max: Math.max(a, b), estimated, note, raw: text };
  }

  const single = clean.match(/^([\d,.]+)$/);
  if (single) {
    const v = num(single[1]);
    if (v == null) return null;
    return { min: v, max: v, estimated, note, raw: text };
  }

  // Não entendi a grafia: devolvo o texto cru para a tela mostrar como veio,
  // em vez de inventar um número.
  return { min: null, max: null, unparsed: true, estimated, note, raw: text };
}

/** O meio da faixa, para ordenar. Null quando não há número. */
export function phMid(parsed) {
  if (!parsed) return null;
  const { min, max } = parsed;
  if (min != null && max != null) return (min + max) / 2;
  if (min != null) return min;
  if (max != null) return max;
  return null;
}

// As faixas. Os cortes não são escolha estética - cada um marca uma mudança de
// comportamento descrita no material técnico citado em PH_SOURCES:
//
//   3,5  abaixo disso aparece risco de precipitação e de fitotoxicidade
//   5,0  abaixo disso é a faixa pedida por herbicida de caráter ácido fraco
//   6,5  de 5,0 a 6,5 é onde a maioria dos fitossanitários rende melhor
//   7,5  acima de 7 começa a hidrólise alcalina, que come o ingrediente ativo
export const PH_BANDS = [
  {
    id: "acido-forte",
    label: "Ácido forte",
    short: "ácido forte",
    max: 3.5,
    tone: "warn",
    meaning:
      "Abaixo de 3,5 aparece risco de precipitação na calda e de fitotoxicidade na folha. Como produto concentrado é normal; como pH final de calda, não.",
  },
  {
    id: "acido",
    label: "Ácido",
    short: "ácido",
    min: 3.5,
    max: 5,
    tone: "info",
    meaning:
      "Faixa pedida por herbicida de caráter ácido fraco. Acidifica a calda quando entra em volume.",
  },
  {
    id: "levemente-acido",
    label: "Levemente ácido",
    short: "levemente ácido",
    min: 5,
    max: 6.5,
    tone: "ok",
    meaning:
      "Faixa em que a maioria dos fitossanitários rende melhor. É para cá que se costuma querer puxar a calda.",
  },
  {
    id: "neutro",
    label: "Neutro",
    short: "neutro",
    min: 6.5,
    max: 7.5,
    tone: "neutral",
    meaning: "Praticamente não move o pH da calda para nenhum lado.",
  },
  {
    id: "alcalino",
    label: "Alcalino",
    short: "alcalino",
    min: 7.5,
    tone: "warn",
    meaning:
      "Acima de 7 começa a hidrólise alcalina: a própria água quebra parte do ingrediente ativo, e o estrago cresce com o tempo entre preparar e aplicar.",
  },
];

export function bandById(id) {
  return PH_BANDS.find((b) => b.id === id) || null;
}

function bandOfValue(v) {
  if (v == null) return null;
  return (
    PH_BANDS.find((b) => (b.min == null || v >= b.min) && (b.max == null || v < b.max)) ||
    PH_BANDS[PH_BANDS.length - 1]
  );
}

/**
 * As faixas que a medição do produto atravessa. Uma faixa declarada como
 * "2,5 a 4,5" cai em duas, e isso não é detalhe: o fabricante está dizendo que
 * o lote pode sair de um lado ou do outro do corte de 3,5.
 */
export function phBands(parsed) {
  if (!parsed) return [];
  const { min, max, openAbove, openBelow } = parsed;
  if (min == null && max == null) return [];
  const lo = min != null ? min : 0;
  const hi = openAbove ? 14 : max != null ? max : 14;
  if (openBelow) return [bandOfValue(max)].filter(Boolean);
  return PH_BANDS.filter(
    (b) => (b.max == null || lo < b.max) && (b.min == null || hi >= b.min),
  );
}

/** A faixa principal, pelo meio da medição - a que rotula o produto. */
export function phBand(parsed) {
  return bandOfValue(phMid(parsed));
}

const fmt = (v) =>
  Number.isInteger(v) ? String(v) : String(Number(v.toFixed(2))).replace(".", ",");

/** O pH escrito como se lê em português, a partir da faixa já interpretada. */
export function phLabel(parsed) {
  if (!parsed) return null;
  if (parsed.unparsed) return parsed.raw;
  const { min, max, openAbove, openBelow } = parsed;
  if (openAbove) return `acima de ${fmt(min)}`;
  if (openBelow) return `abaixo de ${fmt(max)}`;
  if (min != null && max != null && min !== max) return `${fmt(min)} a ${fmt(max)}`;
  if (min != null) return fmt(min);
  return parsed.raw;
}

/** Para que lado o produto empurra a calda. Direção, nunca o pH final. */
export function phPull(parsed) {
  const mid = phMid(parsed);
  if (mid == null) return null;
  if (mid < 3.5) return { dir: "down", label: "puxa a calda para baixo", strong: true };
  if (mid < 5.5) return { dir: "down", label: "puxa a calda para baixo", strong: false };
  if (mid <= 7.5) return { dir: "flat", label: "quase não mexe no pH", strong: false };
  if (mid < 11) return { dir: "up", label: "puxa a calda para cima", strong: false };
  return { dir: "up", label: "puxa a calda para cima", strong: true };
}

/** Todo produto do catálogo que tem pH, já interpretado e ordenado. */
export function productsWithPh(products) {
  return products
    .map((product) => ({ product, ph: parsePh(product.ph) }))
    .filter((r) => r.ph)
    .map((r) => ({ ...r, band: phBand(r.ph), pull: phPull(r.ph), mid: phMid(r.ph) }))
    .sort((a, b) => {
      if (a.mid == null) return 1;
      if (b.mid == null) return -1;
      return a.mid - b.mid || a.product.name.localeCompare(b.product.name);
    });
}

// A ordem de mistura vem numerada no material do fabricante (Microxisto), no
// formato "8 (Suspensão Concentrada)". O número é a posição na ordem; o texto
// entre parênteses é o tipo de formulação. Guardo os dois.
export function parseMixOrder(raw) {
  if (!raw) return null;
  const m = String(raw).match(/^\s*(\d+)\s*(?:\(([^)]*)\))?/);
  if (!m) return { step: null, formulation: String(raw).trim(), raw: String(raw) };
  return {
    step: Number(m[1]),
    formulation: (m[2] || "").trim() || null,
    raw: String(raw),
  };
}

/**
 * A leitura de uma seleção de produtos: o que dá para dizer sobre essa calda
 * sem inventar o pH final.
 *
 * Devolve sempre `measure: true`. Não é formalidade: nenhuma das quatro coisas
 * que decidem o pH final (dose, volume, alcalinidade da água, resto do tanque)
 * está no catálogo, então toda leitura daqui termina no peagâmetro.
 */
export function caldaReading(products) {
  const withPh = productsWithPh(products);
  const semPh = products.filter((p) => !parsePh(p.ph));

  const alerts = [];

  const acidosFortes = withPh.filter((r) => r.band?.id === "acido-forte");
  const alcalinos = withPh.filter((r) => r.band?.id === "alcalino");

  // O choque que mais aparece: um micronutriente muito ácido junto de um boro
  // ou cobre alcalino. Os dois no mesmo tanque é onde precipitado se forma.
  if (acidosFortes.length && alcalinos.length) {
    alerts.push({
      kind: "choque",
      tone: "warn",
      title: "Ácido forte e alcalino na mesma calda",
      detail: `${acidosFortes.map((r) => r.product.name).join(", ")} (ácido forte) com ${alcalinos
        .map((r) => r.product.name)
        .join(", ")} (alcalino). É a combinação em que precipitado costuma aparecer. Faça teste de compatibilidade em jarro antes de encher o tanque.`,
    });
  }

  if (alcalinos.length) {
    alerts.push({
      kind: "hidrolise",
      tone: "warn",
      title: "Produto alcalino na calda",
      detail: `${alcalinos
        .map((r) => `${r.product.name} (pH ${phLabel(r.ph)})`)
        .join(", ")}. Se houver fitossanitário sensível à hidrólise alcalina no mesmo tanque, aplique logo depois de preparar: o estrago cresce com o tempo de calda parada.`,
    });
  }

  if (acidosFortes.length) {
    alerts.push({
      kind: "fito",
      tone: "info",
      title: "Produto muito ácido na calda",
      detail: `${acidosFortes
        .map((r) => `${r.product.name} (pH ${phLabel(r.ph)})`)
        .join(", ")}. Concentrado nessa faixa é normal; o que não pode é a calda terminar abaixo de 3,5, onde aparece risco de precipitação e de fitotoxicidade.`,
    });
  }

  // Compatibilidade declarada pelo fabricante - inclusive a incompatibilidade,
  // que é a informação mais cara de todas e some se a gente só mostrar o "sim".
  const compat = products
    .filter((p) => p.compatibility)
    .map((p) => ({
      product: p,
      text: p.compatibility,
      negative: /não é compat|nao e compat|incompat/i.test(p.compatibility),
    }));

  const incompat = compat.filter((c) => c.negative);
  if (incompat.length) {
    alerts.push({
      kind: "incompat",
      tone: "warn",
      title: "Incompatibilidade declarada pelo fabricante",
      detail: incompat.map((c) => `${c.product.name}: ${c.text}`).join(" "),
    });
  }

  const mixOrder = products
    .map((p) => ({ product: p, order: parseMixOrder(p.mixOrder) }))
    .filter((r) => r.order)
    .sort((a, b) => (a.order.step ?? 99) - (b.order.step ?? 99));

  const mids = withPh.map((r) => r.mid).filter((v) => v != null);

  return {
    withPh,
    semPh,
    span: mids.length ? { min: Math.min(...mids), max: Math.max(...mids) } : null,
    bands: [...new Set(withPh.map((r) => r.band?.id).filter(Boolean))].map(bandById),
    alerts,
    compat,
    mixOrder,
    measure: true,
  };
}

// De onde vêm os cortes das faixas. Material de extensão e de divulgação
// técnica, não medição nossa - e nenhum deles mediu os produtos deste
// catálogo.
//
// Registro de propósito a ressalva que o próprio material traz: as tabelas de
// "pH ideal por produto" que circulam no mercado se contradizem entre si, e o
// Informativo 061 avisa que seus dados vêm de várias fontes e podem conter
// erros. Por isso este módulo classifica faixas e aponta o que medir, e não
// publica pH de defensivo que não veio da bula do próprio produto.
export const PH_SOURCES = [
  {
    label: "Aplicação de agrotóxicos - saúde e segurança do trabalhador (PR.361)",
    org: "Sistema FAEP/SENAR-PR",
    note: "Hidrólise alcalina acima de pH 7; maioria dos fitossanitários rende melhor em calda levemente ácida (6,0 a 6,5); herbicida de caráter ácido fraco em torno de 4,5 a 5,5.",
    url: "https://www.sistemafaep.org.br/wp-content/uploads/2023/03/PR.0361-Aplicacao-de-agrotoxicos.pdf",
  },
  {
    label: "pH ideal de calda para produtos fitossanitários",
    org: "Campo & Negócios",
    note: "Abaixo de cerca de 3,5 há risco de precipitação e de fitotoxicidade; água alcalina pode passar de pH 9.",
    url: "https://semcomplicar.com.br/campoenegocios/ph-ideal-de-calda-para-produtos-fitossanitarios/",
  },
  {
    label: "Informativo 061 - água e pH",
    org: "Coopavel / Cooperativa dos Agricultores de Plantio Direto",
    note: "Traz tabela de pH por produto e, no próprio texto, avisa que os dados vêm de várias fontes e podem conter erros. Citado aqui pela ordem de grandeza da hidrólise (captan: ~12 min em pH 9, ~8 h em pH 7, ~37 h em pH 5), não como tabela a copiar.",
    url: "https://www.terraaviacao.com.br/061AguapH.pdf",
  },
];

export const PH_CAVEAT =
  "O pH aqui é o do produto concentrado, medido pelo fabricante - não é o pH da calda. O pH final depende da dose, do volume de água, da alcalinidade da água e do resto do tanque, e nenhum desses quatro dados está no catálogo. Meça no tanque antes de aplicar.";
