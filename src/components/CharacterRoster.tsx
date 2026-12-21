import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { getCatalog } from "../lib/api";
import type { CatalogEntry } from "../types/lore";
import { CHARACTERS, type CharacterProfile } from "../data/characters";
import { getCharacterVideo } from "../data/character-media";import ReadAloud from "./ReadAloud";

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
const MOTES = Array.from({ length: 14 }, (_, index) => index);

function normalizeName(value: string): string {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().toLocaleLowerCase("en");
}

function entryScore(entry: CatalogEntry): number {
  return (entry.imageKind === "artwork" ? 4 : entry.imageUrl ? 2 : 0)
    + (entry.descriptionEs || entry.descriptionEn ? 1 : 0);
}

/** Texto que aparece como en las conversaciones del juego. */
function useTypewriter(text: string): [string, boolean, () => void] {
  const [count, setCount] = useState(0);

  useEffect(() => {
    // En móvil el texto sale entero, sin efecto máquina de escribir.
    if (window.matchMedia("(max-width: 900px)").matches) {
      setCount(text.length);
      return;
    }
    setCount(0);
    const timer = window.setInterval(() => {
      setCount((current) => {
        if (current >= text.length) {
          window.clearInterval(timer);
          return current;
        }
        return current + 2;
      });
    }, 18);
    return () => window.clearInterval(timer);
  }, [text]);

  return [text.slice(0, count), count >= text.length, () => setCount(text.length)];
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

  const roster = useMemo(() => {
    const needle = normalizeName(query);
    return CHARACTERS
      .filter((profile) => game === "all" || profile.games.includes(game))
      .filter((profile) => !needle || normalizeName(`${profile.name} ${profile.role} ${profile.faction}`).includes(needle));
  }, [game, query]);

  const vendorFor = (profile: CharacterProfile) =>
    profile.aliases.map((alias) => vendorByName.get(normalizeName(alias))).find(Boolean) ?? null;
  const portraitFor = (profile: CharacterProfile) => {
    const vendor = vendorFor(profile);
    return profile.image ?? (vendor?.imageKind === "artwork" ? vendor.imageUrl : null) ?? vendor?.iconUrl ?? vendor?.imageUrl ?? null;
  };

  const active = CHARACTERS.find((profile) => profile.id === selectedId) ?? roster[0] ?? null;
  const activeVendor = active ? vendorFor(active) : null;
  const portrait = active ? portraitFor(active) : null;
  const isArtwork = Boolean(active?.image) || activeVendor?.imageKind === "artwork";
  const quote = activeVendor?.descriptionEs ?? null;
  const [typed, finished, skipTyping] = useTypewriter(active?.lore ?? "");
  const video = active ? getCharacterVideo(active.aliases[0] ?? active.name) : null;

  return (
    <section className="archive-section characters-section" id="archivo">
      <div className="archive-route-nav">
        <button className="archive-route-back" onClick={onBack} type="button">
          VOLVER A LAS RUTAS
        </button>
        <span className="eyebrow">PERSONAJES · DESTINY 1 + 2</span>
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
                finished ? "" : "character-talking",
              ].filter(Boolean).join(" ")}
              key={active.id}
            >
              {video ? (
                <video autoPlay loop muted playsInline poster={portrait ?? undefined} src={video} />
              ) : portrait ? (
                <img alt={active.name} src={portrait} />
              ) : (
                <span className="character-portrait-fallback" aria-hidden="true">{active.name.slice(0, 1)}</span>
              )}
              <span className="character-portrait-light" aria-hidden="true" />
              <span className="character-motes" aria-hidden="true">
                {MOTES.map((mote) => <i key={mote} style={{ "--mote": mote } as CSSProperties} />)}
              </span>
            </div>

            <header className="character-nameplate" key={`name-${active.id}`}>
              <span className="character-emblem" aria-hidden="true">
                {activeVendor?.iconUrl ? <img alt="" src={activeVendor.iconUrl} /> : null}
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
                <button
                  className="character-line"
                  lang="es"
                  onClick={skipTyping}
                  title={finished ? undefined : "Mostrar el texto completo"}
                  type="button"
                >
                  {typed}
                  {!finished && <span className="character-caret" aria-hidden="true" />}
                </button>
                {quote && <blockquote className="character-quote">«{quote}»</blockquote>}
                <div className="character-actions">
                  <ReadAloud lang="es" text={`${active.name}. ${active.role}. ${active.lore}`} />
                  <a className="character-open" href={active.wiki} rel="noreferrer" target="_blank">LEER MÁS EN LA WIKI</a>
                  {activeVendor && (
                    <button className="character-open" onClick={() => onOpenEntry(activeVendor)} type="button">
                      FICHA DEL MANIFIESTO
                    </button>
                  )}
                </div>
              </section>

              <section className="character-section character-roster" aria-label="Lista de personajes">
                <h3>Personajes · {game === "all" ? "Destiny 1 + 2" : game === "destiny1" ? "Destiny" : "Destiny 2"}</h3>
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
                    <span className="visually-hidden">Buscar un personaje</span>
                    <input
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Buscar personajes…"
                      type="search"
                      value={query}
                    />
                  </label>
                </div>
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
