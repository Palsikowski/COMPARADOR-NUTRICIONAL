// Teste da garrafa: quanto de cada produto pôr numa amostra.
//
// O teste existe porque compatibilidade de calda não se decide no papel. Você
// reproduz a calda em escala pequena, na água da propriedade, e olha: se
// talhar, precipitar ou formar nata na garrafa, vai talhar no tanque também —
// só que lá são 2.000 litros.
//
// A conta é uma regra de três e só: a amostra tem que ter a MESMA proporção
// produto/água que a calda de campo.
//
//     dose na amostra = dose por hectare ÷ taxa de aplicação × volume da garrafa
//
// Conferido contra a Calculadora de Defensivos (ver BOTTLE_TEST_SOURCE), com
// os números dela: 1.000 mL/ha a 150 L/ha numa garrafa de 2 L dá 13 mL de
// produto e 1,99 L de água.

export const BOTTLE_TEST_SOURCE = {
  label: "Teste da Garrafa",
  org: "Calculadora de Defensivos",
  url: "https://www.calculadoradefensivos.com.br/teste-garrafa",
  // Transcrito da própria página, porque é o limite que ela se impõe e que
  // vale repetir aqui: a calculadora dá a proporção, não o veredito.
  quote:
    "A calculadora reduz proporcionalmente a taxa de aplicação e as doses por hectare para o volume escolhido. O resultado informa quanto de cada produto e de água usar na amostra. A avaliação de compatibilidade deve seguir as orientações dos rótulos e bulas dos produtos utilizados.",
};

export const CONTAINER_PRESETS = [
  { id: "garrafa-2", label: "Garrafa PET 2 L", liters: 2 },
  { id: "garrafa-1", label: "Garrafa 1 L", liters: 1 },
  { id: "jarro-05", label: "Jarro 500 mL", liters: 0.5 },
  { id: "copo-02", label: "Copo 200 mL", liters: 0.2 },
];

/**
 * Converte a dose cadastrada no catálogo para a unidade do teste.
 *
 * O catálogo guarda dose em L/ha (líquido) ou kg/ha (sólido). Na garrafa a
 * quantidade sai em mL ou em g — as unidades que se consegue medir com
 * seringa e balança de cozinha.
 */
export function doseBasis(product, dose) {
  if (dose == null || !Number.isFinite(dose) || dose <= 0) return null;
  const solid = product?.unit === "kg/ha";
  return {
    solid,
    // por hectare, já na unidade pequena
    perHa: dose * 1000,
    unitPerHa: solid ? "g/ha" : "mL/ha",
    unitSample: solid ? "g" : "mL",
  };
}

/**
 * A amostra: quanto de cada produto e quanta água.
 *
 * `items`: [{ id, name, perHa, unitSample, solid }]
 * `containerL`: volume do recipiente em litros
 * `rateLha`: taxa de aplicação no campo, em L/ha
 */
export function bottleTest({ containerL, rateLha, items }) {
  const ok =
    Number.isFinite(containerL) && containerL > 0 && Number.isFinite(rateLha) && rateLha > 0;
  if (!ok) return { valid: false, rows: [], waterL: null, overflow: false };

  const factor = containerL / rateLha;

  const rows = (items || [])
    .filter((it) => Number.isFinite(it.perHa) && it.perHa > 0)
    .map((it) => ({ ...it, amount: it.perHa * factor }));

  // A água é o que sobra do recipiente depois dos produtos. Só os líquidos
  // ocupam volume: somar a massa de um sólido aqui seria tratar grama como
  // mililitro, o que só coincide se a densidade for exatamente 1.
  const liquidMl = rows.filter((r) => !r.solid).reduce((s, r) => s + r.amount, 0);
  const waterL = containerL - liquidMl / 1000;

  return {
    valid: true,
    factor,
    rows,
    waterL,
    liquidMl,
    // Dose alta e garrafa pequena podem pedir mais produto do que cabe.
    overflow: waterL <= 0,
    hasSolid: rows.some((r) => r.solid),
  };
}

/** Quantidades pequenas pedem casas decimais; grandes, não. */
export function fmtAmount(v, unit) {
  if (!Number.isFinite(v)) return "—";
  const casas = v < 1 ? 2 : v < 10 ? 1 : 0;
  return `${v.toFixed(casas).replace(".", ",")} ${unit}`;
}

export function fmtLiters(v) {
  if (!Number.isFinite(v)) return "—";
  if (v < 1) return `${Math.round(v * 1000)} mL`;
  // Sem zeros à toa: a garrafa de 2 L é "2 L", não "2,00 L".
  const s = v.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
  return `${s.replace(".", ",")} L`;
}
