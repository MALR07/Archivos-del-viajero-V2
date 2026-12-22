import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { getCatalog } from "../lib/api";
import type { CatalogEntry } from "../types/lore";
import { CHARACTERS, type CharacterProfile } from "../data/characters";
import { getCharacterVideo } from "../data/character-media";
import { allyIconFor } from "../data/ally-icons";
import ReadAloud from "./ReadAloud";
import RelatedLinks from "./RelatedLinks";

type RosterGame = "all" | "destiny1" | "destiny2";

interface CharacterRosterProps {
  game: RosterGame;
  selectedId: string | null;
  onChangeGame: (game: RosterGame) => void;
  onSelect: (characterId: string) => void;
  onOpenEntry: (entry: CatalogEntry) => void;
  onBack: () => void;
}

const MAX_PAGES = 15;
const GAME_TABS: ReadonlyArray<readonly [RosterGame, string]> = [
  ["all", "TODOS"],
  ["destiny1", "DESTINY"],
  ["destiny2", "DESTINY 2"],
];
/** Reproduce una frase; si suena otra, la corta para que no se pisen. */
let currentVoice: HTMLAudioElement | null = null;
function playVoiceLine(src: string) {
  currentVoice?.pause();
  currentVoice = new Audio(src);
  void currentVoice.play().catch(() => { /* Sin archivo o sin permiso del navegador: no pasa nada. */ });
}

/** Cuánto se deja ampliar un retrato sobre su tamaño real antes de que se vea borroso. */
const MAX_UPSCALE = 1.35;

/**
 * Retrato grande del aliado. Carga el original en alta resolución si lo hay (si falla, la
 * imagen local). Si la imagen es pequeña para el hueco, en vez de estirarla (borrosa) se
 * muestra entera a su tamaño real ampliado como mucho MAX_UPSCALE, sobre el fondo difuminado.
 */
function StagePortrait({ alt, src, fallback }: { alt: string; src: string; fallback: string | null }) {
  const [current, setCurrent] = useState(src);
  const [limit, setLimit] = useState<CSSProperties | null>(null);
  useEffect(() => { setCurrent(src); setLimit(null); }, [src]);
  return (
    <img
      alt={alt}
      className={limit ? "character-portrait-lowres" : undefined}
      decoding="async"
      onError={() => { if (fallback && current !== fallback) setCurrent(fallback); }}
      onLoad={(event) => {
        const image = event.currentTarget;
        const box = image.parentElement?.getBoundingClientRect();
        if (!box || !image.naturalWidth) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        // Escala que haría falta para cubrir el hueco (object-fit: cover), en píxeles reales.
        const cover = Math.max(box.width / image.naturalWidth, box.height / image.naturalHeight) * dpr;
        setLimit(cover > MAX_UPSCALE
          ? { maxWidth: `${(image.naturalWidth * MAX_UPSCALE) / dpr}px`, maxHeight: `${(image.naturalHeight * MAX_UPSCALE) / dpr}px` }
          : null);
      }}
      referrerPolicy={current.startsWith("http") ? "no-referrer" : undefined}
      src={current}
      style={limit ?? undefined}
    />
  );
}

/** Facciones con más de un aliado, de la más numerosa a la menos (para los filtros rápidos). */
const FACTIONS: readonly string[] = (() => {
  const counts = new Map<string, number>();
  for (const profile of CHARACTERS) counts.set(profile.faction, (counts.get(profile.faction) ?? 0) + 1);
  return [...counts.entries()].filter(([, count]) => count > 1).sort((a, b) => b[1] - a[1]).map(([name]) => name);
})();
const MOTES = Array.from({ length: 14 }, (_, index) => index);

function normalizeName(value: string): string {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().toLocaleLowerCase("en");
}

function entryScore(entry: CatalogEntry): number {
  return (entry.imageKind === "artwork" ? 4 : entry.imageUrl ? 2 : 0)
    + (entry.descriptionEs || entry.descriptionEn ? 1 : 0);
}

/** Nombre en inglés con el que buscar al personaje en el archivo: el alias más corto o el de su página de la wiki. */
function searchNameFor(profile: CharacterProfile): string {
  const alias = [...profile.aliases].sort((a, b) => a.length - b.length)[0];
  if (alias) return alias;
  const page = decodeURIComponent(profile.wiki.split("/").pop() ?? "").replace(/_/g, " ").split(",")[0].trim();
  return page || profile.name;
}

function gamesLabel(profile: CharacterProfile): string {
  return profile.games.map((game) => (game === "destiny1" ? "DESTINY" : "DESTINY 2")).join(" · ");
}

export default function CharacterRoster({
  game,
  selectedId,
  onChangeGame,
  onSelect,
  onOpenEntry,
  onBack,
}: CharacterRosterProps) {
  const [vendors, setVendors] = useState<CatalogEntry[]>([]);
  const [query, setQuery] = useState("");
  const [faction, setFaction] = useState<string>("all");

  // Retratos oficiales: los vendedores del manifiesto de los dos juegos.
  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      const collected: CatalogEntry[] = [];
      for (let page = 1; page <= MAX_PAGES; page += 1) {
        const result = await getCatalog("", page, "all", "characters", controller.signal);
        collected.push(...result.items);
        if (!result.hasMore) break;
      }
      setVendors(collected);
    })().catch(() => {
      // Sin API se muestran igualmente los personajes con su lore.
    });
    return () => controller.abort();
  }, []);

  const vendorByName = useMemo(() => {
    const map = new Map<string, CatalogEntry>();
    for (const entry of vendors) {
      const key = normalizeName(entry.titleEn);
      const current = map.get(key);
      if (!current || entryScore(entry) > entryScore(current)) map.set(key, entry);
    }
    return map;
  }, [vendors]);

  // Búsqueda: cada palabra por separado, sin tildes, en el nombre (también en inglés), el papel,
  // la facción y la historia. Primero los que coinciden por nombre, luego por papel/facción.
  const roster = useMemo(() => {
    const words = normalizeName(query).split(/\s+/).filter(Boolean);
    return CHARACTERS
      .filter((profile) => game === "all" || profile.games.includes(game))
      .filter((profile) => faction === "all" || profile.faction === faction)
      .map((profile) => {
        if (words.length === 0) return { profile, score: 1 };
        const name = normalizeName(`${profile.name} ${profile.aliases.join(" ")}`);
        const meta = normalizeName(`${profile.role} ${profile.faction}`);
        const lore = normalizeName(profile.lore);
        let score = 0;
        for (const word of words) {
          if (name.split(/[\s-]+/).some((part) => part.startsWith(word))) score += 10;
          else if (name.includes(word)) score += 6;
          else if (meta.includes(word)) score += 4;
          else if (lore.includes(word)) score += 1;
          else return { profile, score: 0 };
        }
        return { profile, score };
      })
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score)
      .map(({ profile }) => profile);
  }, [game, query, faction]);

  const vendorFor = (profile: CharacterProfile) =>
    profile.aliases.map((alias) => vendorByName.get(normalizeName(alias))).find(Boolean) ?? null;
  const portraitFor = (profile: CharacterProfile) => {
    const vendor = vendorFor(profile);
    return profile.image ?? (vendor?.imageKind === "artwork" ? vendor.imageUrl : null) ?? vendor?.iconUrl ?? vendor?.imageUrl ?? null;
  };

  // Al buscar o filtrar se muestra el primer resultado si el elegido no está en la lista.
  const active = roster.find((profile) => profile.id === selectedId)
    ?? (query.trim() || faction !== "all" ? roster[0] : CHARACTERS.find((profile) => profile.id === selectedId))
    ?? roster[0]
    // Sin resultados: se mantiene el aliado elegido para no perder el buscador.
    ?? CHARACTERS.find((profile) => profile.id === selectedId)
    ?? CHARACTERS[0]
    ?? null;
  const activeVendor = active ? vendorFor(active) : null;
  const portrait = active ? portraitFor(active) : null;
  const isArtwork = Boolean(active?.image) || activeVendor?.imageKind === "artwork";
  const quote = activeVendor?.descriptionEs ?? null;
  const video = active ? getCharacterVideo(active.aliases[0] ?? active.name) : null;

  return (
    <section className="archive-section characters-section" id="archivo">
      <div className="archive-route-nav">
        <button className="archive-route-back" onClick={onBack} type="button">
          VOLVER A LAS RUTAS
        </button>
        <span className="eyebrow">ALIADOS · DESTINY 1 + 2</span>
      </div>

      <div className="characters-layout">
        {active ? (
          <article
            className="character-stage"
            style={portrait && isArtwork ? { "--portrait": `url("${portrait}")` } as CSSProperties : undefined}
          >
            <div className="character-stage-backdrop" aria-hidden="true" />
            <span className="character-stage-stripes" aria-hidden="true" />
            <div
              className={[
                "character-portrait",
                portrait && isArtwork ? "" : "character-portrait-icon",
              ].filter(Boolean).join(" ")}
              key={active.id}
            >
              {video ? (
                <video autoPlay loop muted playsInline poster={portrait ?? undefined} src={video} />
              ) : portrait ? (
                isArtwork
                  ? <StagePortrait alt={active.name} fallback={portrait} key={active.id} src={active.imageFull ?? portrait} />
                  : <img alt={active.name} src={portrait} />
              ) : (
                <span className="character-portrait-fallback" aria-hidden="true">{active.name.slice(0, 1)}</span>
              )}
              <span className="character-portrait-light" aria-hidden="true" />
              <span className="character-motes" aria-hidden="true">
                {MOTES.map((mote) => <i key={mote} style={{ "--mote": mote } as CSSProperties} />)}
              </span>
            </div>

            <header className="character-nameplate" key={`name-${active.id}`}>
              <span className="character-emblem character-emblem-game" aria-hidden="true">
                <img alt="" src={allyIconFor(active.id, active.faction)} />
              </span>
              <span>
                <h2 className="character-name">{active.name}</h2>
                <span className="character-title">{active.role}</span>
              </span>
            </header>

            <div className="character-dialogue">
              <div className="character-currencies">
                <span><i className="character-currency character-currency-game" aria-hidden="true" />{gamesLabel(active)}</span>
                <span><i className="character-currency character-currency-count" aria-hidden="true" />{active.faction}</span>
              </div>

              <section className="character-section">
                <h3>Historia</h3>
                <p className="character-line" lang="es">{active.lore}</p>
                {quote && <blockquote className="character-quote">«{quote}»</blockquote>}
                {active.voiceLines && active.voiceLines.length > 0 && (
                  <ul className="character-voice-lines" aria-label={`Frases de ${active.name}`}>
                    {active.voiceLines.map((line) => (
                      <li key={line.src}>
                        <button
                          aria-label={`Escuchar: ${line.quote}`}
                          className="character-voice-play"
                          onClick={() => playVoiceLine(line.src)}
                          type="button"
                        >
                          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
                        </button>
                        <q lang="es">{line.quote}</q>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="character-actions">
                  <ReadAloud lang="es" text={`${active.name}. ${active.role}. ${active.lore}`} />
                  <a className="character-open" href={active.wiki} rel="noreferrer" target="_blank">LEER MÁS EN LA WIKI</a>
                  {activeVendor && (
                    <button className="character-open" onClick={() => onOpenEntry(activeVendor)} type="button">
                      FICHA DEL MANIFIESTO
                    </button>
                  )}
                </div>
                <RelatedLinks
                  subject={{
                    names: [searchNameFor(active)],
                    text: `${active.name} ${active.lore}`,
                    self: { kind: "character", id: active.id },
                  }}
                />
              </section>

              <section className="character-section character-roster" aria-label="Lista de aliados">
                <h3>Aliados · {game === "all" ? "Destiny 1 + 2" : game === "destiny1" ? "Destiny" : "Destiny 2"}</h3>
                <div className="character-roster-tools">
                  <nav className="character-roster-tabs" aria-label="Juego">
                    {GAME_TABS.map(([value, label]) => (
                      <button
                        aria-pressed={game === value}
                        className={game === value ? "filter-active" : ""}
                        key={value}
                        onClick={() => onChangeGame(value)}
                        type="button"
                      >
                        {label}
                      </button>
                    ))}
                  </nav>
                  <label className="search-field character-search">
                    <span className="search-icon" aria-hidden="true">⌕</span>
                    <span className="visually-hidden">Buscar un aliado</span>
                    <input
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Nombre, papel o facción (p. ej. «cazador», «Torre»)…"
                      type="search"
                      value={query}
                    />
                  </label>
                </div>
                <div className="character-faction-chips" role="group" aria-label="Facción">
                  {[["all", "Todas"] as const, ...FACTIONS.map((name) => [name, name] as const)].map(([value, label]) => (
                    <button
                      aria-pressed={faction === value}
                      className={faction === value ? "filter-active" : ""}
                      key={value}
                      onClick={() => setFaction(value)}
                      type="button"
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <p className="character-roster-count" aria-live="polite">
                  {roster.length === 1 ? "1 aliado" : `${roster.length} aliados`}
                  {query.trim() ? ` para «${query.trim()}»` : ""}
                </p>
                <ul className="character-roster-list">
                  {roster.map((profile) => {
                    const thumb = portraitFor(profile);
                    const isActive = profile.id === active.id;
                    return (
                      <li key={profile.id}>
                        <button
                          aria-current={isActive ? "true" : undefined}
                          aria-label={`${profile.name}, ${profile.role}`}
                          className={`character-roster-item${isActive ? " character-roster-item-active" : ""}`}
                          onClick={() => onSelect(profile.id)}
                          title={profile.name}
                          type="button"
                        >
                          {thumb ? <img alt="" loading="lazy" src={thumb} /> : <span aria-hidden="true">{profile.name.slice(0, 1)}</span>}
                          <img alt="" aria-hidden="true" className="character-roster-badge" loading="lazy" src={allyIconFor(profile.id, profile.faction)} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>

              <div className="character-refresh">
                {active.name} <strong>{active.role}</strong>
              </div>
            </div>
          </article>
        ) : (
          <div className="state-panel">
            <span className="state-symbol">⌕</span>
            <div>
              <strong>No hay personajes con ese nombre</strong>
              <p>Prueba con otro nombre o cambia de juego.</p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
