import React from "react";
import { parsePh, phLabel, phBands, phPull, phBand } from "../lib/calda.js";
import { toneOf, PhZones, PhBar } from "./PhScale.jsx";

/**
 * O pH de um produto como ele deve aparecer em qualquer tela: número, faixa
 * com nome e ícone, e para que lado empurra a calda.
 *
 * Antes disto a ficha mostrava só o texto cru ("2,2 a 3,2"), que não diz nada
 * a quem está montando calda: é ácido? é muito ácido? dá para misturar com o
 * boro? O número sozinho é dado; a faixa é a informação.
 */
export default function PhBadge({ product, showScale = true }) {
  const ph = parsePh(product.ph);
  if (!ph) return null;

  const band = phBand(ph);
  const spans = phBands(ph);
  const pull = phPull(ph);
  const tone = toneOf(band);
  const { Icon } = tone;

  return (
    <div className="ph-badge">
      <div className="ph-badge-top">
        <span className="ph-badge-value" style={{ fontVariantNumeric: "tabular-nums" }}>
          pH {phLabel(ph)}
        </span>
        <span className="ph-badge-band" style={{ background: tone.soft, color: tone.ink }}>
          <Icon size={12} aria-hidden="true" />
          {band?.label}
        </span>
        {ph.estimated && (
          <span className="chip" style={{ fontSize: 10.5 }}>
            estimado, não medido
          </span>
        )}
      </div>

      {spans.length > 1 && (
        <p className="muted ph-badge-note">
          A faixa declarada atravessa {spans.length} classificações ({spans.map((b) => b.short).join(" e ")}):
          conforme o lote, este produto cai de um lado ou do outro do corte de{" "}
          {String(spans[1].min).replace(".", ",")}.
        </p>
      )}

      {showScale && (
        <div className="ph-badge-scale">
          <PhBar ph={ph} band={band} />
          <PhZones height={6} />
        </div>
      )}

      <p className="muted ph-badge-meaning">{band?.meaning}</p>

      {pull && (
        <p className="muted-soft ph-badge-pull">
          Na calda: {pull.label}
          {pull.strong && " com força"}. O pH final depende da dose, do volume de água e da
          alcalinidade dela — meça no tanque.
        </p>
      )}

      {ph.note && !ph.estimated && (
        <p className="muted-soft ph-badge-pull">Nota do material: {ph.note}</p>
      )}
    </div>
  );
}
