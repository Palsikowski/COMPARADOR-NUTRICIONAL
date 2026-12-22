import React, { useMemo, useState } from "react";
import { Search, X, Droplet, FlaskConical, ExternalLink, RotateCcw } from "lucide-react";
import { PRODUCTS } from "../data/products.js";
import {
  productsWithPh,
  PH_BANDS,
  PH_SOURCES,
  PH_CAVEAT,
  phLabel,
  parsePh,
} from "../lib/calda.js";
import { toneOf, PhBar, PhZones } from "../components/PhScale.jsx";
import CaldaPanel from "../components/CaldaPanel.jsx";
import BottleTest from "../components/BottleTest.jsx";
import ProductSheet from "../components/ProductSheet.jsx";

// Calda e pH — a tela que o pessoal pediu para montar calda.
//
// O que ela faz: mostra em que faixa de pH está cada produto que TEM pH no
// catálogo, deixa marcar os que vão no mesmo tanque e diz o que essa
// combinação pede.
//
// O que ela não faz, e está escrito na tela: não calcula o pH final da calda.
// Esse número depende de dose, volume de água, alcalinidade da água e do resto
// do tanque — nada disso está no catálogo. Quem dá o número é o peagâmetro.
export default function Calda({ onOpenProduct }) {
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState(() => new Set());
  const [sheet, setSheet] = useState(null);

  const todos = useMemo(() => productsWithPh(PRODUCTS), []);

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return todos;
    return todos.filter(
      (r) =>
        r.product.name.toLowerCase().includes(t) ||
        r.product.brand.toLowerCase().includes(t) ||
        (r.band?.label || "").toLowerCase().includes(t),
    );
  }, [todos, q]);

  const naCalda = useMemo(
    () => todos.filter((r) => picked.has(r.product.id)).map((r) => r.product),
    [todos, picked],
  );

  function toggle(product) {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(product.id)) next.delete(product.id);
      else next.add(product.id);
      return next;
    });
  }

  const semPh = PRODUCTS.length - todos.length;
  const estimados = todos.filter((r) => r.ph.estimated).length;

  return (
    <div className="shell" style={{ paddingTop: 24, paddingBottom: 80 }}>
      <header style={{ marginBottom: 16 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, margin: 0, letterSpacing: "-0.02em" }}>
          Calda e pH
        </h1>
        <p className="muted" style={{ fontSize: 14.5, margin: "6px 0 0", lineHeight: 1.55, maxWidth: 700 }}>
          Em que faixa de pH está cada produto do catálogo que tem essa medição, e o que a
          combinação escolhida pede antes de ir para o tanque. Marque os produtos que vão na mesma
          calda.
        </p>
      </header>

      {/* A ressalva vem ANTES de qualquer número, não num rodapé: ler "pH 1,5"
          e entender "a calda fica em 1,5" é o erro que esta tela precisa
          impedir, e rodapé ninguém lê. */}
      <div className="card calda-caveat-card">
        <Droplet size={17} style={{ color: "var(--info)", flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
        <div>
          <strong style={{ fontSize: 13.5 }}>Este pH é o do produto no galão, não o da calda</strong>
          <p className="muted" style={{ fontSize: 12.5, margin: "4px 0 0", lineHeight: 1.6 }}>
            {PH_CAVEAT}
          </p>
        </div>
      </div>

      {naCalda.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div className="calda-sel-head">
            <span style={{ fontSize: 13, fontWeight: 600 }}>
              {naCalda.length} {naCalda.length === 1 ? "produto" : "produtos"} nesta calda
            </span>
            <button className="btn btn-ghost" onClick={() => setPicked(new Set())} style={{ fontSize: 12 }}>
              <RotateCcw size={13} /> Limpar
            </button>
          </div>
          <CaldaPanel products={naCalda} />
          {/* A leitura diz o que olhar; o teste da garrafa é como olhar. Os
              dois juntos, porque separados viram duas telas que ninguém
              cruza. */}
          <div style={{ marginTop: 12 }}>
            <BottleTest products={naCalda} />
          </div>
        </div>
      )}

      <div
        className="card"
        style={{ padding: 14, marginBottom: 16, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}
      >
        <div style={{ position: "relative", flex: 1, minWidth: 220 }}>
          <Search
            size={16}
            style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text-3)" }}
          />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar produto, empresa ou faixa"
            aria-label="Buscar na tabela de pH"
            className="input"
            style={{ paddingLeft: 36, paddingRight: q ? 34 : 12, width: "100%" }}
          />
          {q && (
            <button
              onClick={() => setQ("")}
              aria-label="Limpar busca"
              className="btn btn-ghost"
              style={{ position: "absolute", right: 4, top: "50%", transform: "translateY(-50%)", padding: 5 }}
            >
              <X size={14} />
            </button>
          )}
        </div>
        <span className="muted-soft" style={{ fontSize: 12 }}>
          {rows.length} de {todos.length} com pH medido
        </span>
      </div>

      {/* Quantos produtos cada faixa tem — serve de resumo e de filtro rápido. */}
      <div className="calda-bandbar">
        {PH_BANDS.map((b) => {
          const n = todos.filter((r) => r.band?.id === b.id).length;
          const tone = toneOf(b);
          const { Icon } = tone;
          return (
            <button
              key={b.id}
              type="button"
              className="calda-bandchip"
              onClick={() => setQ(q === b.label ? "" : b.label)}
              aria-pressed={q === b.label}
              style={{ background: q === b.label ? tone.soft : "var(--surface)" }}
            >
              <Icon size={13} style={{ color: tone.ink, flexShrink: 0 }} aria-hidden="true" />
              <span style={{ fontSize: 12.5, fontWeight: 600 }}>{b.label}</span>
              <span className="muted-soft" style={{ fontSize: 11.5, fontVariantNumeric: "tabular-nums" }}>
                {n}
              </span>
            </button>
          );
        })}
      </div>

      {rows.length === 0 ? (
        <div className="card" style={{ padding: "26px 18px", textAlign: "center" }}>
          <div style={{ fontWeight: 600 }}>Nenhum produto com esse termo</div>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: "hidden" }}>
          <div className="calda-axis">
            <span className="muted-soft" style={{ fontSize: 10.5 }}>Produto</span>
            <PhZones />
            <span />
          </div>
          <PickScale rows={rows} picked={picked} onToggle={toggle} onOpenSheet={setSheet} />
        </div>
      )}

      <div className="card" style={{ padding: 16, marginTop: 16 }}>
        <div style={{ display: "flex", gap: 9, alignItems: "flex-start" }}>
          <FlaskConical size={15} style={{ color: "var(--text-3)", flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
          <div>
            <strong style={{ fontSize: 13.5 }}>Cobertura do pH no catálogo</strong>
            <p className="muted" style={{ fontSize: 12.5, margin: "5px 0 0", lineHeight: 1.6 }}>
              {todos.length} dos {PRODUCTS.length} produtos têm pH cadastrado
              {estimados > 0 && <>, e {estimados} {estimados === 1 ? "dele é estimado" : "deles são estimados"}, não medido</>}
              . Os outros {semPh} ficam em <em>dados insuficientes para avaliação completa</em>: o pH
              do produto formulado não está em base pública nenhuma — nem no AGROFIT, que registra o
              produto mas não publica pH. Ele vem da bula e da FISPQ de cada fabricante, documento
              por documento.
            </p>
          </div>
        </div>
      </div>

      <div className="card" style={{ padding: 16, marginTop: 12 }}>
        <strong style={{ fontSize: 13.5 }}>De onde vêm as faixas</strong>
        <p className="muted" style={{ fontSize: 12.5, margin: "5px 0 10px", lineHeight: 1.6 }}>
          Os cortes de 3,5 / 5,0 / 6,5 / 7,5 são de material técnico de extensão, não de medição
          nossa — e nenhuma dessas fontes mediu os produtos deste catálogo. As tabelas de “pH ideal
          por produto” que circulam no mercado se contradizem entre si; por isso aqui a gente
          classifica faixa e aponta o que medir, e não publica pH de defensivo que não veio da bula
          do próprio produto.
        </p>
        <ul style={{ margin: 0, paddingLeft: 17, display: "flex", flexDirection: "column", gap: 8 }}>
          {PH_SOURCES.map((s) => (
            <li key={s.url} style={{ fontSize: 12.5, lineHeight: 1.55 }}>
              <a href={s.url} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 600 }}>
                {s.label} <ExternalLink size={11} style={{ verticalAlign: -1 }} />
              </a>
              <span className="muted-soft"> — {s.org}</span>
              <div className="muted" style={{ marginTop: 2 }}>{s.note}</div>
            </li>
          ))}
        </ul>
      </div>

      {sheet && <ProductSheet product={sheet} onClose={() => setSheet(null)} onOpenProduct={onOpenProduct} />}
    </div>
  );
}

// A escala com caixa de seleção por linha. É a mesma leitura do PhScale, mas
// cada linha pode entrar na calda — por isso vive aqui e não no componente
// compartilhado.
function PickScale({ rows, picked, onToggle, onOpenSheet }) {
  return (
    <div>
      {PH_BANDS.map((band) => {
        const group = rows.filter((r) => r.band?.id === band.id);
        if (!group.length) return null;
        const tone = toneOf(band);
        const { Icon } = tone;
        return (
          <section key={band.id}>
            <div className="ph-group ph-group-static" style={{ background: tone.soft }}>
              <Icon size={14} style={{ color: tone.ink, flexShrink: 0 }} aria-hidden="true" />
              <span className="ph-group-label">{band.label}</span>
              <span className="muted-soft" style={{ fontSize: 11.5 }}>{band.meaning}</span>
            </div>
            {group.map(({ product, ph, band: b }) => (
              <label key={product.id} className="calda-pick">
                <input
                  type="checkbox"
                  checked={picked.has(product.id)}
                  onChange={() => onToggle(product)}
                  aria-label={`Pôr ${product.name} na calda`}
                />
                <span className="calda-pick-id">
                  <span className="ph-row-name">{product.name}</span>
                  <span className="muted-soft ph-row-brand">{product.brand}</span>
                </span>
                {/* A barra na escala é o que carrega o dado: posição, não cor.
                    Sem ela a lista vira texto e o leitor perde a distância
                    entre um pH 2 e um pH 9, que é o ponto da tela. */}
                <span className="calda-pick-bar">
                  <PhBar ph={ph} band={b} title={`pH ${phLabel(ph)}`} />
                </span>
                <span
                  className="calda-pick-val"
                  style={{ fontVariantNumeric: "tabular-nums", color: toneOf(b).ink }}
                >
                  pH {phLabel(ph)}
                  {ph.estimated && <span className="muted-soft"> · estimado</span>}
                </span>
                <button
                  type="button"
                  className="btn btn-ghost calda-pick-sheet"
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenSheet(product);
                  }}
                  aria-label={`Ficha técnica de ${product.name}`}
                >
                  Ficha
                </button>
              </label>
            ))}
          </section>
        );
      })}
    </div>
  );
}
