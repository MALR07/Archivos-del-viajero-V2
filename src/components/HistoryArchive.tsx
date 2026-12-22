import { useEffect, useMemo, useState } from "react";
import { getReleaseArtwork } from "../data/release-artwork";
import ReadAloud from "./ReadAloud";
import RelatedLinks from "./RelatedLinks";

/**
 * Historia de Destiny en orden cronológico, desde la primera guerra entre la Luz y la
 * Oscuridad hasta el último lanzamiento. Datos: public/data/history.json (página Timeline
 * de Destinypedia), ya traducida al español en el propio archivo (campos *Es),
 * con el original en inglés a un clic.
 * Es independiente del Grimorio y de los Libros.
 */
interface HistoryEvent {
  id: string;
  text: string;
  year?: string;
  date?: string;
  event?: string;
  textEs?: string;
  yearEs?: string;
  dateEs?: string;
  eventEs?: string;
}

interface HistoryChapter {
  id: string;
  number: string;
  era: string;
  title: string;
  titleEs?: string;
  eraEs?: string;
  release?: string;
  image?: string;
  events: HistoryEvent[];
}

interface HistoryArchiveProps {
  chapterId: string | null;
  onSelectChapter: (chapterId: string) => void;
  onBack: () => void;
}

type Translations = Record<string, [string, string]>;

let historyCache: Promise<HistoryChapter[]> | null = null;

function loadHistory(): Promise<HistoryChapter[]> {
  historyCache ??= fetch("/data/history.json")
    .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
    .then((data: { chapters: HistoryChapter[] }) => data.chapters)
    .catch((error) => {
      historyCache = null;
      throw error;
    });
  return historyCache;
}

export default function HistoryArchive({ chapterId, onSelectChapter, onBack }: HistoryArchiveProps) {
  const [chapters, setChapters] = useState<HistoryChapter[] | null>(null);
  const [error, setError] = useState(false);
  const [english, setEnglish] = useState(false);

  useEffect(() => {
    let active = true;
    loadHistory().then((list) => { if (active) setChapters(list); }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, []);

  // Mapa id → [título, texto] en español, sacado de los campos *Es del archivo.
  const translations = useMemo(() => {
    const map: Translations = {};
    for (const item of chapters ?? []) {
      if (item.titleEs) map[`chapter:${item.id}`] = [item.titleEs, item.eraEs ?? item.era];
      for (const event of item.events) if (event.textEs) map[event.id] = [event.eventEs ?? "", event.textEs];
    }
    return map;
  }, [chapters]);

  const index = chapters ? Math.max(0, chapters.findIndex((chapter) => chapter.id === chapterId)) : 0;
  const chapter = chapters?.[index] ?? null;
  const translated = (id: string) => (english ? undefined : translations[id]);
  const chapterEs = chapter ? translated(`chapter:${chapter.id}`) : undefined;
  const hasSpanish = chapter ? Boolean(translations[`chapter:${chapter.id}`] || chapter.events.some((event) => translations[event.id])) : false;

  const eras = useMemo(() => {
    const groups: { era: string; chapters: HistoryChapter[] }[] = [];
    for (const item of chapters ?? []) {
      const last = groups[groups.length - 1];
      if (last && last.era === item.era) last.chapters.push(item);
      else groups.push({ era: item.era, chapters: [item] });
    }
    return groups;
  }, [chapters]);

  const titleOf = (item: HistoryChapter) => translated(`chapter:${item.id}`)?.[0] || item.title;
  const eraOf = (item: HistoryChapter) => translated(`chapter:${item.id}`)?.[1] || item.era;
  const image = chapter ? (chapter.release ? getReleaseArtwork(chapter.release)?.src : null) ?? chapter.image ?? null : null;

  function open(target: HistoryChapter) {
    onSelectChapter(target.id);
    window.setTimeout(() => document.getElementById("historia-capitulo")?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
  }

  const readText = chapter
    ? [titleOf(chapter), ...chapter.events.map((event) => {
      const es = translated(event.id);
      return [es?.[0] || event.event, es?.[1] ?? event.text].filter(Boolean).join(". ");
    })].join(". ")
    : "";

  return (
    <section className="archive-section history-section" id="archivo">
      <div className="archive-route-nav">
        <button className="archive-route-back" onClick={onBack} type="button">VOLVER A LAS RUTAS</button>
        <span className="eyebrow">CRÓNICAS · HISTORIA DE DESTINY</span>
      </div>

      <header className="enemies-heading">
        <h2>La historia de <em>Destiny.</em></h2>
        <p>
          Todo el lore en orden cronológico y para leer de corrido: del jardín antes del tiempo y el nacimiento del
          Testigo a la Edad de Oro, el Colapso, la Última Ciudad y cada expansión, temporada y episodio.
        </p>
      </header>

      {error ? (
        <div className="state-panel"><span className="state-symbol">!</span><div><strong>No se pudo cargar la historia</strong><p>Recarga la página para intentarlo de nuevo.</p></div></div>
      ) : !chapters || !chapter ? (
        <div className="state-panel"><span className="state-symbol">⌕</span><div><strong>Cargando la historia…</strong></div></div>
      ) : (
        <div className="history-layout">
          <nav className="history-index" aria-label="Capítulos de la historia">
            {eras.map((group) => (
              <div className="history-index-era" key={group.era}>
                <span className="eyebrow">{eraOf(group.chapters[0])}</span>
                <ul>
                  {group.chapters.map((item) => (
                    <li key={item.id}>
                      <button
                        aria-current={item.id === chapter.id ? "true" : undefined}
                        className={item.id === chapter.id ? "history-index-active" : undefined}
                        onClick={() => open(item)}
                        type="button"
                      >
                        {titleOf(item)}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>

          <article className="history-chapter" id="historia-capitulo">
            {image && (
              <div className="history-chapter-art">
                <img alt="" src={image} />
              </div>
            )}
            <header className="history-chapter-head">
              <span className="eyebrow">{eraOf(chapter)} · CAPÍTULO {index + 1} DE {chapters.length}</span>
              <h3>{titleOf(chapter)}</h3>
              {chapterEs && chapterEs[0] !== chapter.title && <span className="activity-panel-en">{chapter.title}</span>}
              <div className="activity-panel-actions">
                <ReadAloud lang={hasSpanish && !english ? "es" : "en"} text={readText} />
                {hasSpanish && (
                  <button className="character-open" onClick={() => setEnglish((value) => !value)} type="button">
                    {english ? "LEER EN ESPAÑOL" : "LEER EL ORIGINAL EN INGLÉS"}
                  </button>
                )}
              </div>
              {!hasSpanish && <p className="enemy-panel-note">Traducción al español pendiente: se muestra el texto original de la wiki.</p>}
            </header>

            <ol className="history-events">
              {chapter.events.map((event) => {
                const es = translated(event.id);
                const meta = (english ? [event.year, event.date] : [event.yearEs ?? event.year, event.dateEs ?? event.date]).filter(Boolean).join(" · ");
                return (
                  <li className="history-event" key={event.id}>
                    {meta && <span className="history-event-meta">{meta}</span>}
                    {(es?.[0] || event.event) && <h4>{es?.[0] || event.event}</h4>}
                    <p lang={es ? "es" : "en"}>{es?.[1] ?? event.text}</p>
                  </li>
                );
              })}
            </ol>

            <RelatedLinks
              subject={{
                // Los capítulos de una expansión se buscan por su nombre; los de eras antiguas,
                // por el personaje o enemigo más importante que aparece.
                names: chapter.release ? [chapter.title] : [],
                text: chapter.events.map((event) => `${event.event ?? ""} ${event.text}`).join(" "),
                self: { kind: "history", id: chapter.id },
              }}
            />

            <footer className="history-chapter-nav">
              {index > 0 && (
                <button className="character-open" onClick={() => open(chapters[index - 1])} type="button">
                  ANTERIOR: {titleOf(chapters[index - 1]).toLocaleUpperCase("es")}
                </button>
              )}
              {index < chapters.length - 1 && (
                <button className="character-open" onClick={() => open(chapters[index + 1])} type="button">
                  SIGUIENTE: {titleOf(chapters[index + 1]).toLocaleUpperCase("es")}
                </button>
              )}
            </footer>
          </article>
        </div>
      )}
    </section>
  );
}
