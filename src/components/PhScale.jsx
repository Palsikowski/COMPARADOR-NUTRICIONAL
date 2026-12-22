import React from "react";
import { AlertTriangle, Droplet, CheckCircle2, Minus } from "lucide-react";
import { PH_BANDS } from "../lib/calda.js";

// A escala de pH, de 0 a 14, com os produtos posicionados em cima dela.
//
// FORMA ANTES DE COR. O que carrega o dado aqui é a POSIÇÃO na escala, não a
// cor: a cor das zonas é reforço redundante, e cada zona leva ícone e nome
// escrito. Quem não distingue laranja de verde lê a mesma coisa.
//
// Cada produto é uma BARRA, não um ponto, porque a maioria dos fabricantes
// declara faixa ("2,5 a 4,5"), não valor. Desenhar isso como um ponto no meio
// esconderia que o lote pode sair dos dois lados do corte de 3,5 - que é
// exatamente a informação que muda a decisão. Valor único vira marcador
// redondo; ">13" vira barra aberta na ponta.
//
// A lista é ao mesmo tempo o gráfico e a tabela: cada linha traz nome, marca,
// o pH escrito e o nome da faixa. Não existe valor que só dê para ler passando
// o mouse.

const TONE = {
  ok: { ink: "var(--ok)", soft: "var(--ok-soft)", Icon: CheckCircle2 },
  warn: { ink: "var(--warn)", soft: "var(--warn-soft)", Icon: AlertTriangle },
  info: { ink: "var(--info)", soft: "var(--info-soft)", Icon: Droplet },
  // "Neutro" não ganha cor de propósito: neutro é justamente não empurrar a
  // calda para lado nenhum, e a ausência de preenchimento diz isso melhor que
  // mais um tom. Também tira do gráfico o único par de cores que ficava perto
  // demais no teste de daltonismo.
  neutral: { ink: "var(--text-2)", soft: "transparent", Icon: Minus },
};

export const PH_MIN = 0;
export const PH_MAX = 14;
const pct = (v) => ((Math.max(PH_MIN, Math.min(PH_MAX, v)) - PH_MIN) / (PH_MAX - PH_MIN)) * 100;

export function toneOf(band) {
  return TONE[band?.tone] || TONE.neutral;
}

/** As zonas desenhadas atrás das barras, com os cortes como eixo. */
export function PhZones({ height = 8, labels = true }) {
  return (
    <div>
      <div
        style={{
          position: "relative",
          height,
          borderRadius: 999,
          overflow: "hidden",
          background: "var(--surface-2)",
        }}
      >
        {PH_BANDS.map((b) => {
          const from = b.min ?? PH_MIN;
          const to = b.max ?? PH_MAX;
          const tone = toneOf(b);
          return (
            <div
              key={b.id}
              style={{
                position: "absolute",
                left: `${pct(from)}%`,
                width: `${pct(to) - pct(from)}%`,
                top: 0,
                bottom: 0,
                background: tone.soft,
              }}
            />
          );
        })}
      </div>
      {labels && (
        <div style={{ position: "relative", height: 15, marginTop: 3 }}>
          {[0, 3.5, 5, 6.5, 7.5, 14].map((v) => (
            <span
              key={v}
              className="muted-soft"
              style={{
                position: "absolute",
                left: `${pct(v)}%`,
                transform:
                  v === PH_MIN ? "none" : v === PH_MAX ? "translateX(-100%)" : "translateX(-50%)",
                fontSize: 10,
                fontVariantNumeric: "tabular-nums",
                whiteSpace: "nowrap",
              }}
            >
              {String(v).replace(".", ",")}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/** A barra de um produto sobre a escala. */
export function PhBar({ ph, band, height = 10, title }) {
  const tone = toneOf(band);
  const { min, max, openAbove, openBelow } = ph;
  if (min == null && max == null) return null;

  const from = openBelow ? PH_MIN : min;
  const to = openAbove ? PH_MAX : max;
  const isPoint = !openAbove && !openBelow && from === to;

  return (
    <div
      title={title}
      style={{
        position: "relative",
        height: Math.max(height, 24),
        display: "flex",
        alignItems: "center",
      }}
    >
      {/* o trilho é uma hairline sólida, um tom fora da superfície */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          height: 1,
          background: "var(--surface-3)",
        }}
      />
      {PH_BANDS.map((b) => {
        const edge = b.min;
        if (edge == null) return null;
        return (
          <div
            key={b.id}
            style={{
              position: "absolute",
              left: `${pct(edge)}%`,
              top: 2,
              bottom: 2,
              width: 1,
              background: "var(--surface-3)",
            }}
          />
        );
      })}
      {isPoint ? (
        <span
          style={{
            position: "absolute",
            left: `${pct(from)}%`,
            transform: "translateX(-50%)",
            width: 10,
            height: 10,
            borderRadius: "50%",
            background: tone.ink,
            // anel de 2px na cor da superfície, para o marcador não encostar
            // na linha nem na zona atrás dele
            boxShadow: "0 0 0 2px var(--surface)",
          }}
        />
      ) : (
        <span
          style={{
            position: "absolute",
            left: `${pct(from)}%`,
            width: `${Math.max(pct(to) - pct(from), 1.5)}%`,
            height,
            borderRadius: 4,
            background: tone.ink,
            boxShadow: "0 0 0 2px var(--surface)",
          }}
        />
      )}
    </div>
  );
}
