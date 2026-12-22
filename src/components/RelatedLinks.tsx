import { useEffect, useRef, useState } from "react";
import { GhostLoader } from "./ApiLoading";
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

/** El contenedor que hace scroll (la ficha modal o el panel); si no hay ninguno, la página. */
function scrollParent(node: HTMLElement | null): HTMLElement | null {
  for (let current = node?.parentElement ?? null; current; current = current.parentElement) {
    const { overflowY } = getComputedStyle(current);
    if ((overflowY === "auto" || overflowY === "scroll") && current.scrollHeight > current.clientHeight) return current;
  }
  return null;
}

export default function RelatedLinks({ subject, title = "Conectado con" }: { subject: RelatedSubject; title?: string }) {
  const [result, setResult] = useState<RelatedResult | null>(null);
  const [loading, setLoading] = useState(true);
  const sectionRef = useRef<HTMLElement | null>(null);
  // Clave estable: solo se vuelve a buscar cuando cambia lo que se está viendo.
  const key = `${subject.self?.kind ?? ""}:${subject.self?.id ?? ""}:${subject.names.join("|")}:${(subject.text ?? "").length}`;

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setResult(null);
    // Si el lector se mueve mientras carga, no se le quita su sitio al terminar.
    let userScrolled = false;
    const markScrolled = () => { userScrolled = true; };
    const events = ["wheel", "touchmove", "keydown"] as const;
    events.forEach((name) => window.addEventListener(name, markScrolled, { passive: true }));
    const stopWatching = () => events.forEach((name) => window.removeEventListener(name, markScrolled));
    findRelated(subject, controller.signal)
      .then((data) => { if (!controller.signal.aborted) setResult(data); })
      .catch(() => { /* Sin conexiones: el bloque no se muestra. */ })
      .finally(() => {
        stopWatching();
        if (controller.signal.aborted) return;
        setLoading(false);
        // Al terminar de cargar, la ficha vuelve arriba (también al saltar desde otra conexión).
        if (!userScrolled) {
          requestAnimationFrame(() => {
            const section = sectionRef.current;
            const container = scrollParent(section);
            if (container) {
              container.scrollTo({ top: 0 });
              return;
            }
            // En una página normal se sube al principio de la ficha, no al de la web.
            const block = section?.closest("article") ?? section?.parentElement;
            if (block && block.getBoundingClientRect().top < 0) block.scrollIntoView({ block: "start" });
          });
        }
      });
    return () => { stopWatching(); controller.abort(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const groups = result ? GROUPS.filter(([group]) => result[group].length > 0) : [];
  if (!loading && groups.length === 0) return null;

  return (
    <section className="related-links" aria-busy={loading} aria-label={title} ref={sectionRef}>
      <span className="eyebrow">{title}</span>
      {loading ? (
        <div className="related-links-loading" role="status">
          <GhostLoader size={34} />
          <span>Buscando conexiones en el archivo…</span>
        </div>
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
