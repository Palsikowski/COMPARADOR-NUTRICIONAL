// Portfólio: a tabela de uma empresa inteira, montada a partir do catálogo em
// vez de transcrita à parte.
//
// A garantia exibida é a MESMA que alimenta os cálculos do app (g/L ou g/kg,
// com o %m/m ao lado). Guardar o texto do material como uma segunda string
// criaria duas versões da garantia que poderiam divergir com o tempo — e o
// portfólio impresso é justamente o que vai para a mão do cliente.
//
// Por que a tela serve qualquer empresa
// -------------------------------------
// Ela nasceu só para a Agrocete, porque foi para a Agrocete que chegou um
// material de posicionamento com agrupamento e dose por cultura. Mas um
// vendedor que vai conversar sobre a linha da concorrência precisa da mesma
// folha, e o catálogo já tem a garantia das outras 45 empresas.
//
// O que muda de uma empresa para outra é QUANTO dado existe. Então a tabela se
// monta a partir do que a empresa tem, em vez de exibir colunas vazias:
//
//   agrupamento:  portfolioGroup (só Agrocete)  ->  line  ->  category  ->  nenhum
//   dose/cultura: só aparece se a empresa tiver `culturas` cadastrada
//   tecnologia:   só aparece se a empresa tiver `technology` em algum produto
//
// Coluna de travessões em 60 linhas não é informação: é ruído que faz o leitor
// procurar um dado que nunca existiu.

import { PRODUCTS } from "../data/products.js";
import { concentrationUnit, fmtNum } from "./economics.js";
import { nutrientLabel } from "./nutrientLabels.js";
import { provenanceOf } from "./provenance.js";

// A ordem dos grupos da Agrocete é a das faixas coloridas na lateral do
// material oficial — não é alfabética nem por tamanho.
export const PORTFOLIO_GROUPS = ["Nutrição e Fisiologia", "Tecnologia de Aplicação", "Biológicos"];

export const AGROCETE = "AGROCETE";

export const PORTFOLIO_SOURCE = "Portfólio e posicionamento AGROCETE (material oficial).";

const temComposicao = (p) =>
  Object.values(p.nutrients || {}).some((v) => Number(v) > 0) ||
  Object.values(p.nutrientsPercent || {}).some((v) => Number(v) > 0) ||
  Boolean(p.composition);

/** Garantia de um produto, na unidade em que o app calcula. */
export function guaranteeParts(p) {
  const conv = Object.entries(p.nutrients || {}).filter(([, v]) => Number(v) > 0);
  if (conv.length > 0) {
    const unit = concentrationUnit(p);
    const pct = p.nutrientsPercent || {};
    return conv
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => ({
        key: k,
        label: nutrientLabel(k),
        value: `${fmtNum(v)} ${unit}`,
        percent: Number(pct[k]) > 0 ? `${fmtNum(pct[k])}%` : null,
      }));
  }
  const pct = Object.entries(p.nutrientsPercent || {}).filter(([, v]) => Number(v) > 0);
  if (pct.length > 0) {
    return pct
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => ({ key: k, label: nutrientLabel(k), value: `${fmtNum(v)}%`, percent: null }));
  }
  return [];
}

// O nome do balde depende do que faltou. "Sem classificação" não diz nada; na
// Agrocete o que falta é presença no material de posicionamento, e o vendedor
// precisa saber que aqueles produtos existem no catálogo mas não estão na
// folha oficial.
const CATCH_ALL = {
  portfolioGroup: "Fora do material de posicionamento",
  line: "Sem linha declarada",
  category: "Sem categoria",
};

/** Por qual campo os produtos desta empresa se agrupam, se é que se agrupam. */
export function groupingFor(brand) {
  const sub = PRODUCTS.filter((p) => p.brand === brand);
  if (sub.some((p) => p.portfolioGroup)) return { field: "portfolioGroup", label: "Grupo" };
  const linhas = new Set(sub.map((p) => p.line).filter(Boolean));
  if (linhas.size > 1) return { field: "line", label: "Linha" };
  const cats = new Set(sub.map((p) => p.category).filter(Boolean));
  if (cats.size > 1) return { field: "category", label: "Categoria" };
  return { field: null, label: null };
}

/** As empresas que têm o que mostrar, com o tamanho de cada portfólio. */
export function portfolioBrands() {
  const mapa = new Map();
  PRODUCTS.forEach((p) => {
    const m = mapa.get(p.brand) || { brand: p.brand, total: 0, comGarantia: 0 };
    m.total += 1;
    if (temComposicao(p)) m.comGarantia += 1;
    mapa.set(p.brand, m);
  });
  return [...mapa.values()]
    .filter((m) => m.comGarantia > 0)
    .sort((a, b) => {
      // A Agrocete primeiro: é a casa, e é a única com material de
      // posicionamento completo. Depois, por tamanho de portfólio útil.
      if (a.brand === AGROCETE) return -1;
      if (b.brand === AGROCETE) return 1;
      return b.comGarantia - a.comGarantia || a.brand.localeCompare(b.brand, "pt-BR");
    });
}

/**
 * Linhas do portfólio de uma empresa, agrupadas pelo que ela tiver.
 *
 * Produto biológico e adjuvante não tem garantia nutricional — a "garantia"
 * deles é a composição declarada (cepa, concentração, função). Por isso a
 * coluna cai para `composition` quando não há nutriente, em vez de ficar vazia.
 */
export function portfolioRows(brand = AGROCETE) {
  const { field } = groupingFor(brand);
  const items = PRODUCTS.filter((p) => p.brand === brand);

  const ordena = (a, b) => {
    const oa = a.portfolioOrder ?? null;
    const ob = b.portfolioOrder ?? null;
    if (oa !== null && ob !== null) return oa - ob;
    if (oa !== null) return -1;
    if (ob !== null) return 1;
    return a.name.localeCompare(b.name, "pt-BR");
  };

  const linha = (p) => ({
    product: p,
    nutrients: guaranteeParts(p),
    composition: p.composition || null,
    culturas: p.culturas || [],
  });

  if (!field) {
    return [{ group: null, products: items.sort(ordena).map(linha) }];
  }

  const resto = CATCH_ALL[field];
  const grupos = new Map();
  items.forEach((p) => {
    const g = p[field] || resto;
    if (!grupos.has(g)) grupos.set(g, []);
    grupos.get(g).push(p);
  });

  const nomes = [...grupos.keys()];
  if (field === "portfolioGroup") {
    // Ordem do material oficial; qualquer grupo novo vai para o fim.
    nomes.sort((a, b) => {
      const ia = PORTFOLIO_GROUPS.indexOf(a);
      const ib = PORTFOLIO_GROUPS.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
  } else {
    // Sem ordem editorial, o maior grupo primeiro: é a linha principal da
    // empresa, e é por ela que a conversa começa.
    nomes.sort(
      (a, b) => grupos.get(b).length - grupos.get(a).length || a.localeCompare(b, "pt-BR"),
    );
  }
  // O balde do que não foi classificado vai para o fim, por maior que seja.
  // Na ICL ele é o maior grupo, e deixá-lo liderar faria a página abrir pelo
  // que a empresa NÃO organizou.
  const i = nomes.indexOf(resto);
  if (i >= 0) nomes.push(...nomes.splice(i, 1));

  return nomes
    .map((g) => ({
      group: g,
      isRest: g === resto,
      products: grupos.get(g).sort(ordena).map(linha),
    }))
    .filter((g) => g.products.length > 0);
}

/** As culturas com dose cadastrada nesta empresa. Vazio para quase todas. */
export function portfolioCultures(brand = AGROCETE) {
  const set = new Set();
  PRODUCTS.forEach((p) => {
    if (p.brand === brand) (p.culturas || []).forEach((c) => set.add(c.cultura));
  });
  return Array.from(set);
}

/**
 * O cabeçalho honesto do portfólio desta empresa: quantos produtos têm
 * garantia, de onde os dados vieram e o que a tabela não tem.
 *
 * A procedência é agregada do campo `fonte` de cada produto pelo mesmo
 * classificador da ficha técnica — nada aqui é escrito à mão por empresa, para
 * não prometer "material oficial" a uma marca cujo dado veio da matriz de
 * equivalência.
 */
export function portfolioMeta(brand = AGROCETE) {
  const sub = PRODUCTS.filter((p) => p.brand === brand);
  const comGarantia = sub.filter(temComposicao).length;
  const niveis = new Map();
  sub.forEach((p) => {
    const l = provenanceOf(p);
    niveis.set(l.short, (niveis.get(l.short) || 0) + 1);
  });

  const culturas = portfolioCultures(brand);
  const { field, label } = groupingFor(brand);

  return {
    brand,
    total: sub.length,
    comGarantia,
    semGarantia: sub.length - comGarantia,
    groupField: field,
    groupLabel: label,
    culturas,
    hasCulturas: culturas.length > 0,
    hasTechnology: sub.some((p) => p.technology),
    isAgrocete: brand === AGROCETE,
    provenance: [...niveis.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([short, n]) => ({ short, n })),
    sources: [...new Set(sub.map((p) => p.fonte).filter(Boolean))],
  };
}
