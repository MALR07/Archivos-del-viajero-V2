import { useEffect, useState } from "react";
import { findRelated, type RelatedItem, type RelatedResult, type RelatedSubject } from "../lib/archive-links";
import { followInternalLink, navigateTo } from "../lib/navigation";

/**
 * «Conectado con»: enlaces de lo que se está viendo a la Historia, Personajes, Enemigos,
 * Grimorio/relatos y armas u objetos relacionados, para saltar de una sección a otra.
 */
const GROUPS: ReadonlyArray<readonly [keyof RelatedResult, string]> = [
  ["history", "Historia"],
  ["characters", "Aliados"],
  ["enemies", "Enemigos"],
  ["lore", "Grimorio y relatos"],
  ["catalog", "Armas y objetos"],
];

export default function RelatedLinks({ subject, title = "Conectado con" }: { subject: RelatedSubject; title?: string }) {
  const [result, setResult] = useState<RelatedResult | null>(null);
  const [loading, setLoading] = useState(true);
  // Clave estable: solo se vuelve a buscar cuando cambia lo que se está viendo.
  const key = `${subject.self?.kind ?? ""}:${subject.self?.id ?? ""}:${subject.names.join("|")}:${(subject.text ?? "").length}`;

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setResult(null);
    findRelated(subject, controller.signal)
      .then((data) => { if (!controller.signal.aborted) setResult(data); })
      .catch(() => { /* Sin conexiones: el bloque no se muestra. */ })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const groups = result ? GROUPS.filter(([group]) => result[group].length > 0) : [];
  if (!loading && groups.length === 0) return null;

  return (
    <section className="related-links" aria-label={title}>
      <span className="eyebrow">{title}</span>
      {loading ? (
        <p className="related-links-loading">Buscando conexiones en el archivo…</p>
      ) : (
        groups.map(([group, label]) => (
          <div className="related-links-group" key={group}>
            <h4>{label}</h4>
            <div className="related-links-row">
              {result?.[group].map((item) => <RelatedChip item={item} key={`${item.kind}:${item.id}`} />)}
            </div>
          </div>
        ))
      )}
    </section>
  );
}

function RelatedChip({ item }: { item: RelatedItem }) {
  return (
    <a
      className={`related-chip related-chip-${item.kind}`}
      href={item.path}
      onClick={(event) => followInternalLink(event, () => navigateTo(item.path))}
    >
      <span className="related-chip-art" aria-hidden="true">
        {item.image ? <img alt="" loading="lazy" src={item.image} /> : null}
      </span>
      <span className="related-chip-copy">
        <strong>{item.label}</strong>
        {item.detail && <small>{item.detail}</small>}
      </span>
    </a>
  );
}
