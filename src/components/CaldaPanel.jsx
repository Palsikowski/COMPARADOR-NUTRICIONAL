import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Droplet,
  FlaskConical,
  HelpCircle,
  ListOrdered,
} from "lucide-react";
import { caldaReading, phLabel, PH_CAVEAT } from "../lib/calda.js";
import { PhZones, PhBar, toneOf } from "./PhScale.jsx";

const ALERT_TONE = {
  warn: { ink: "var(--warn)", soft: "var(--warn-soft)", Icon: AlertTriangle },
  info: { ink: "var(--info)", soft: "var(--info-soft)", Icon: HelpCircle },
};

/**
 * A leitura de pH de uma seleção de produtos — o que dá para dizer sobre esta
 * calda sem inventar o pH final.
 *
 * Aparece onde a calda é montada de verdade: na bancada de manejo e na página
 * da empresa. O painel nunca devolve um número de "pH da calda", porque os
 * quatro dados que decidem esse número (dose, volume, alcalinidade da água e o
 * resto do tanque) não estão no catálogo.
 */
export default function CaldaPanel({ products, compact = false }) {
  if (!products?.length) return null;
  const r = caldaReading(products);

  const nada = r.withPh.length === 0 && r.compat.length === 0;
  if (nada) {
    return (
      <div className="calda-panel">
        <div className="calda-head">
          <FlaskConical size={15} style={{ color: "var(--text-3)" }} aria-hidden="true" />
          <h3 className="calda-title">Leitura de calda</h3>
        </div>
        <p className="muted" style={{ fontSize: 12.5, margin: 0, lineHeight: 1.55 }}>
          Dados insuficientes para avaliação completa: nenhum dos{" "}
          {products.length === 1 ? "produto selecionado tem" : `${products.length} produtos selecionados tem`}{" "}
          pH ou compatibilidade declarada no catálogo. O pH do produto formulado fica na bula e na
          FISPQ do fabricante — se você tiver o documento, dá para preencher.
        </p>
      </div>
    );
  }

  return (
    <div className="calda-panel">
      <div className="calda-head">
        <FlaskConical size={15} style={{ color: "var(--text-3)" }} aria-hidden="true" />
        <h3 className="calda-title">Leitura de calda</h3>
        <span className="muted-soft" style={{ fontSize: 11.5 }}>
          {r.withPh.length} de {products.length} com pH
        </span>
      </div>

      {r.withPh.length > 0 && (
        <>
          <div className="calda-scale">
            {r.withPh.map(({ product, ph, band }) => (
              <div key={product.id} className="calda-scale-row">
                <span className="calda-scale-name">{product.name}</span>
                <PhBar ph={ph} band={band} title={`pH ${phLabel(ph)}`} />
                <span
                  className="calda-scale-val"
                  style={{ fontVariantNumeric: "tabular-nums", color: toneOf(band).ink }}
                >
                  {phLabel(ph)}
                </span>
              </div>
            ))}
            <div className="calda-scale-row calda-scale-axis">
              <span />
              <PhZones height={6} />
              <span />
            </div>
          </div>

          {r.bands.length > 1 && (
            <p className="muted" style={{ fontSize: 12.5, margin: "0 0 10px", lineHeight: 1.55 }}>
              Os produtos desta seleção estão em {r.bands.length} faixas diferentes (
              {r.bands.map((b) => b.short).join(", ")}). Quanto mais larga a distância, mais vale o
              teste de jarro antes de encher o tanque.
            </p>
          )}
        </>
      )}

      {r.alerts.map((a) => {
        const tone = ALERT_TONE[a.tone] || ALERT_TONE.info;
        const { Icon } = tone;
        return (
          <div key={a.kind} className="calda-alert" style={{ background: tone.soft }}>
            <Icon size={15} style={{ color: tone.ink, flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
            <div style={{ minWidth: 0 }}>
              <strong style={{ fontSize: 13 }}>{a.title}</strong>
              <div className="muted" style={{ fontSize: 12.5, marginTop: 2, lineHeight: 1.55 }}>
                {a.detail}
              </div>
            </div>
          </div>
        );
      })}

      {r.compat.filter((c) => !c.negative).length > 0 && !compact && (
        <div className="calda-block">
          <div className="calda-block-head">
            <CheckCircle2 size={13} style={{ color: "var(--ok)" }} aria-hidden="true" />
            Compatibilidade declarada pelo fabricante
          </div>
          {r.compat
            .filter((c) => !c.negative)
            .map((c) => (
              <div key={c.product.id} className="muted calda-line">
                <strong>{c.product.name}</strong>: {c.text}
              </div>
            ))}
          <p className="muted-soft calda-foot">
            Texto do material do fabricante — não é teste nosso, e não substitui o teste de jarro
            com a água da propriedade.
          </p>
        </div>
      )}

      {r.mixOrder.length > 0 && (
        <div className="calda-block">
          <div className="calda-block-head">
            <ListOrdered size={13} style={{ color: "var(--info)" }} aria-hidden="true" />
            Ordem de mistura declarada
          </div>
          {r.mixOrder.map(({ product, order }) => (
            <div key={product.id} className="muted calda-line">
              <strong style={{ fontVariantNumeric: "tabular-nums" }}>{order.step}.</strong>{" "}
              {product.name}
              {order.formulation && <span className="muted-soft"> — {order.formulation}</span>}
            </div>
          ))}
          <p className="muted-soft calda-foot">
            O número é a posição na ordem do material do fabricante, não a ordem de 1 a N desta
            seleção: produtos de formulação igual entram juntos.
          </p>
        </div>
      )}

      {r.semPh.length > 0 && (
        <p className="muted-soft calda-foot" style={{ marginTop: 10 }}>
          Sem pH no catálogo: {r.semPh.map((p) => p.name).join(", ")}. Dados insuficientes para
          avaliação completa desta calda.
        </p>
      )}

      <div className="calda-caveat">
        <Droplet size={14} style={{ color: "var(--text-3)", flexShrink: 0, marginTop: 1 }} aria-hidden="true" />
        <span>{PH_CAVEAT}</span>
      </div>
    </div>
  );
}
