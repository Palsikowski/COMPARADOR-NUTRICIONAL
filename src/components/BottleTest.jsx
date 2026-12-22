import React, { useMemo, useState } from "react";
import { FlaskRound, ExternalLink, AlertTriangle } from "lucide-react";
import {
  bottleTest,
  doseBasis,
  fmtAmount,
  fmtLiters,
  CONTAINER_PRESETS,
  BOTTLE_TEST_SOURCE,
} from "../lib/bottleTest.js";

/**
 * Teste da garrafa — a calda de campo reproduzida numa amostra.
 *
 * O painel de calda manda fazer teste de jarro em três lugares diferentes;
 * aqui está a conta que torna isso executável. A vantagem sobre uma
 * calculadora solta é que os produtos e as doses já vêm da seleção: não se
 * digita de novo o que o app já sabe.
 *
 * A taxa de aplicação começa VAZIA de propósito. Chutar "150 L/ha" por
 * conveniência produziria um número de aparência certa e de origem inventada,
 * e é justamente o número que manda em todo o resto da conta.
 */
export default function BottleTest({ products }) {
  const [containerId, setContainerId] = useState(CONTAINER_PRESETS[0].id);
  const [customL, setCustomL] = useState("");
  const [rate, setRate] = useState("");
  const [doses, setDoses] = useState({});

  const containerL = useMemo(() => {
    if (containerId === "custom") return Number(String(customL).replace(",", ".")) || null;
    return CONTAINER_PRESETS.find((c) => c.id === containerId)?.liters ?? null;
  }, [containerId, customL]);

  const rateLha = Number(String(rate).replace(",", ".")) || null;

  const items = useMemo(
    () =>
      (products || [])
        .map((p) => {
          const bruta = doses[p.id] != null ? doses[p.id] : p.defaultDose;
          const dose = Number(String(bruta ?? "").replace(",", "."));
          const basis = doseBasis(p, dose);
          if (!basis) return { id: p.id, name: p.name, product: p, missing: true };
          return { id: p.id, name: p.name, product: p, ...basis };
        })
        .filter(Boolean),
    [products, doses],
  );

  const semDose = items.filter((i) => i.missing);
  const r = bottleTest({ containerL, rateLha, items: items.filter((i) => !i.missing) });

  if (!products?.length) return null;

  return (
    <div className="calda-panel bottle">
      <div className="calda-head">
        <FlaskRound size={15} style={{ color: "var(--text-3)" }} aria-hidden="true" />
        <h3 className="calda-title">Teste da garrafa</h3>
      </div>

      <p className="muted" style={{ fontSize: 12.5, margin: "0 0 12px", lineHeight: 1.55 }}>
        Reproduz esta calda numa amostra, na mesma proporção do campo, para você ver se talha antes
        de encher o tanque. Use a água da propriedade — é ela que vai para a calda de verdade.
      </p>

      <div className="bottle-form">
        <label className="bottle-field">
          <span className="bottle-label">Recipiente</span>
          <select
            className="input"
            value={containerId}
            onChange={(e) => setContainerId(e.target.value)}
          >
            {CONTAINER_PRESETS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
            <option value="custom">Outro volume…</option>
          </select>
        </label>

        {containerId === "custom" && (
          <label className="bottle-field">
            <span className="bottle-label">Volume (L)</span>
            <input
              className="input"
              inputMode="decimal"
              value={customL}
              onChange={(e) => setCustomL(e.target.value)}
              placeholder="ex: 1,5"
            />
          </label>
        )}

        <label className="bottle-field">
          <span className="bottle-label">Taxa de aplicação (L/ha)</span>
          <input
            className="input"
            inputMode="decimal"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
            placeholder="volume de calda por hectare"
          />
        </label>
      </div>

      {!rateLha ? (
        <p className="muted-soft bottle-hint">
          Informe a taxa de aplicação — o volume de calda que o pulverizador joga por hectare. É ela
          que define a proporção da amostra, então o app não arbitra um valor.
        </p>
      ) : !containerL ? (
        <p className="muted-soft bottle-hint">Informe o volume do recipiente.</p>
      ) : (
        <>
          <table className="bottle-table">
            <caption className="bottle-caption">
              Para {fmtLiters(containerL)} de amostra, a {String(rate).replace(".", ",")} L/ha
            </caption>
            <thead>
              <tr>
                <th scope="col">Produto</th>
                <th scope="col">Dose/ha</th>
                <th scope="col">Na amostra</th>
              </tr>
            </thead>
            <tbody>
              {r.rows.map((row) => (
                <tr key={row.id}>
                  <th scope="row">{row.name}</th>
                  <td>
                    <input
                      className="input bottle-dose"
                      inputMode="decimal"
                      aria-label={`Dose por hectare de ${row.name}`}
                      value={doses[row.id] != null ? doses[row.id] : (row.product.defaultDose ?? "")}
                      onChange={(e) => setDoses((d) => ({ ...d, [row.id]: e.target.value }))}
                    />
                    <span className="muted-soft bottle-unit">{row.product.unit || "L/ha"}</span>
                  </td>
                  <td className="bottle-amount">{fmtAmount(row.amount, row.unitSample)}</td>
                </tr>
              ))}
              <tr className="bottle-water">
                <th scope="row">Água</th>
                <td />
                <td className="bottle-amount">{fmtLiters(r.waterL)}</td>
              </tr>
            </tbody>
          </table>

          {r.overflow && (
            <div className="calda-alert" style={{ background: "var(--warn-soft)", marginTop: 10 }}>
              <AlertTriangle size={15} style={{ color: "var(--warn)", flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
              <div className="muted" style={{ fontSize: 12.5, lineHeight: 1.55 }}>
                Os produtos sozinhos já passam do volume do recipiente. Use um recipiente maior ou
                confira a dose e a taxa.
              </div>
            </div>
          )}

          {r.hasSolid && (
            <p className="muted-soft bottle-hint">
              Produto sólido entra em grama e não desconta do volume de água — grama só vira
              mililitro se a densidade for exatamente 1.
            </p>
          )}
        </>
      )}

      {semDose.length > 0 && (
        <p className="muted-soft bottle-hint">
          Sem dose cadastrada: {semDose.map((i) => i.name).join(", ")}. Digite a dose por hectare na
          linha do produto para ele entrar na conta.
        </p>
      )}

      <p className="muted-soft bottle-foot">
        A conta é uma regra de três: dose por hectare ÷ taxa de aplicação × volume do recipiente.
        Ela dá a proporção, não o veredito —{" "}
        <strong>o que conta como incompatível vem do rótulo e da bula de cada produto</strong>, como
        a própria fonte faz questão de dizer. Fonte:{" "}
        <a href={BOTTLE_TEST_SOURCE.url} target="_blank" rel="noopener noreferrer">
          {BOTTLE_TEST_SOURCE.label} <ExternalLink size={10} style={{ verticalAlign: -1 }} />
        </a>{" "}
        ({BOTTLE_TEST_SOURCE.org}), conferida com os números dela.
      </p>
    </div>
  );
}
