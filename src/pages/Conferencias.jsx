import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  ClipboardList,
  ArrowRight,
  Database,
} from "lucide-react";
import { PRODUCTS } from "../data/products.js";
import { DATA_CHECKS, CHECK_STATUS, CHECK_KINDS, GAP_KINDS } from "../data/dataChecks.js";
import ProductSheet from "../components/ProductSheet.jsx";

// Conferências — a lista de onde o catálogo ainda tem pergunta em aberto.
//
// Esta tela existe porque a política de importação sempre foi "enriquecer,
// nunca sobrescrever": quando um material novo discordava da base, a base
// ficava e a discordância virava uma frase dentro da ficha do produto. Isso
// preserva o dado, mas esconde a pendência — ninguém abre a ficha de um
// produto entre 1.647 para descobrir que existe uma dúvida sobre ele.
//
// Aqui as dúvidas viram trabalho: o que cada fonte diz, o que foi decidido,
// com que prova, e o que falta conferir. As resolvidas continuam na lista,
// porque uma decisão sem o raciocínio junto vira folclore seis meses depois.

const TONE = {
  ok: { ink: "var(--ok)", soft: "var(--ok-soft)", Icon: CheckCircle2 },
  warn: { ink: "var(--warn)", soft: "var(--warn-soft)", Icon: AlertTriangle },
};

function StatusChip({ status }) {
  const s = CHECK_STATUS[status];
  const t = TONE[s.tone];
  const Icon = t.Icon;
  return (
    <span className="conf-chip" style={{ background: t.soft, color: t.ink }}>
      <Icon size={12} aria-hidden="true" />
      {s.label}
    </span>
  );
}

function CheckCard({ check, onOpenProduct }) {
  const s = CHECK_STATUS[check.status];
  const t = TONE[s.tone];
  return (
    <article className="card conf-card">
      <header className="conf-card-head">
        <div style={{ minWidth: 0 }}>
          <div className="conf-kind muted-soft">{CHECK_KINDS[check.kind]}</div>
          <h3 className="conf-title">{check.title}</h3>
        </div>
        <StatusChip status={check.status} />
      </header>

      <div className="conf-readings">
        {check.readings.map((r, i) => (
          <div key={i} className="conf-reading">
            <span className="conf-reading-src muted-soft">{r.source}</span>
            <span className="conf-reading-val">{r.value}</span>
          </div>
        ))}
      </div>

      {check.evidence?.length > 0 && (
        <div className="conf-block">
          <h4 className="conf-block-title">O que foi verificado</h4>
          <ul className="conf-list">
            {check.evidence.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="conf-verdict" style={{ borderColor: t.ink }}>
        {check.verdict}
      </div>

      {check.todo && (
        <p className="conf-todo">
          <ArrowRight size={13} style={{ flexShrink: 0, marginTop: 2, color: "var(--text-3)" }} aria-hidden="true" />
          <span>
            <strong>Falta conferir: </strong>
            {check.todo}
          </span>
        </p>
      )}

      {check.products.length > 0 && (
        <div className="conf-prods">
          {check.products.map((name) => (
            <button
              key={name}
              type="button"
              className="btn btn-ghost conf-prod"
              onClick={() => onOpenProduct(name)}
            >
              {name}
            </button>
          ))}
        </div>
      )}
    </article>
  );
}

export default function Conferencias({ onOpenProduct }) {
  const [sheet, setSheet] = useState(null);
  const [filtro, setFiltro] = useState("todos");

  const abrir = (name) => {
    const p = PRODUCTS.find((x) => x.name === name);
    if (p) setSheet(p);
  };

  // As lacunas são contadas do catálogo na hora. Número escrito à mão
  // envelhece na primeira importação e vira mentira silenciosa.
  const gaps = useMemo(() => {
    const repetidos = new Map();
    PRODUCTS.forEach((p) => {
      const k = p.name.trim().toLowerCase();
      repetidos.set(k, (repetidos.get(k) || 0) + 1);
    });
    const nRepetidos = [...repetidos.values()].filter((v) => v > 1).length;

    return GAP_KINDS.map((g) => {
      if (!g.match) return { ...g, count: nRepetidos, unidade: "nomes" };
      const hits = PRODUCTS.filter(g.match);
      const porMarca = {};
      hits.forEach((p) => (porMarca[p.brand] = (porMarca[p.brand] || 0) + 1));
      const top = Object.entries(porMarca)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);
      return { ...g, count: hits.length, top, unidade: "produtos" };
    });
  }, []);

  const abertos = DATA_CHECKS.filter((c) => c.status === "aberto");
  const resolvidos = DATA_CHECKS.filter((c) => c.status === "resolvido");
  const mostrar =
    filtro === "aberto" ? abertos : filtro === "resolvido" ? resolvidos : DATA_CHECKS;

  return (
    <div className="shell" style={{ paddingTop: 24, paddingBottom: 80 }}>
      <h1 style={{ fontSize: 28, fontWeight: 700, letterSpacing: "-0.02em", margin: 0 }}>
        Conferências
      </h1>
      <p className="muted" style={{ fontSize: 14, margin: "8px 0 18px", maxWidth: 760, lineHeight: 1.6 }}>
        Onde duas fontes discordam sobre o mesmo produto, e onde falta dado. Toda importação
        enriquece sem sobrescrever: a base fica e a discordância é registrada. Esta tela tira essas
        discordâncias de dentro das fichas e põe numa lista só, com a prova de cada decisão.
      </p>

      <div className="conf-bar">
        {[
          { id: "todos", label: `Tudo (${DATA_CHECKS.length})` },
          { id: "aberto", label: `Em aberto (${abertos.length})` },
          { id: "resolvido", label: `Resolvidas (${resolvidos.length})` },
        ].map((b) => (
          <button
            key={b.id}
            type="button"
            className={"conf-tab" + (filtro === b.id ? " is-on" : "")}
            onClick={() => setFiltro(b.id)}
            aria-pressed={filtro === b.id}
          >
            {b.label}
          </button>
        ))}
      </div>

      <div className="conf-grid">
        {mostrar.map((c) => (
          <CheckCard key={c.id} check={c} onOpenProduct={abrir} />
        ))}
      </div>

      <section className="card" style={{ padding: 20, marginTop: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
          <Database size={16} style={{ color: "var(--text-3)" }} aria-hidden="true" />
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Dado que nunca chegou</h2>
        </div>
        <p className="muted" style={{ fontSize: 13, margin: "0 0 14px", lineHeight: 1.6 }}>
          Não é discordância: é lacuna. Contado do catálogo agora, não escrito à mão — número
          cravado aqui envelheceria na próxima importação.
        </p>

        {gaps.map((g) => (
          <div key={g.id} className="conf-gap">
            <div className="conf-gap-head">
              <h3 className="conf-gap-title">{g.title}</h3>
              <span className="conf-gap-count">
                {g.count} <span className="muted-soft">{g.unidade}</span>
              </span>
            </div>
            <p className="muted" style={{ fontSize: 12.5, margin: "0 0 6px", lineHeight: 1.6 }}>
              {g.why}
            </p>
            <p className="muted-soft" style={{ fontSize: 12, margin: 0, lineHeight: 1.6 }}>
              {g.fix}
            </p>
            {g.top?.length > 0 && (
              <div className="conf-gap-brands">
                {g.top.map(([marca, n]) => (
                  <span key={marca} className="conf-gap-brand">
                    {marca} <strong>{n}</strong>
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </section>

      <p className="muted-soft" style={{ fontSize: 11.5, marginTop: 14, lineHeight: 1.6, display: "flex", gap: 7 }}>
        <ClipboardList size={13} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
        <span>
          Nenhum número foi alterado para montar esta lista. As resolvidas confirmam o valor que já
          estava no catálogo; as em aberto continuam com o valor da base e a dúvida à vista, aqui e
          na ficha do produto.
        </span>
      </p>

      {sheet && <ProductSheet product={sheet} onClose={() => setSheet(null)} />}
    </div>
  );
}
