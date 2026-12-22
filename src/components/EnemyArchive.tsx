import { useEffect, useMemo, useState, type CSSProperties } from "react";
import ReadAloud from "./ReadAloud";
import ModalLayer from "./ModalLayer";
import RelatedLinks from "./RelatedLinks";
import { enemyFaction, RACE_ICON, type EnemyIcon } from "../lib/enemy-factions";

/**
 * Sección de enemigos de Destiny 1 y 2. Datos: public/data/enemies.json, sacado de
 * Destinypedia (nombre, especie, rango, misiones, juego, descripción e imagen de la
 * propia página, nunca la carta del grimorio), ya traducido al español (nameEs, loreEs)
 * con el inglés original al lado.
 */
type EnemyGame = "destiny1" | "destiny2";
type ArchiveGame = "all" | EnemyGame;
type EnemyRace = "fallen" | "hive" | "vex" | "cabal" | "taken" | "scorn" | "dread" | "nightmare" | "other";
type EnemyRank = "race" | "raid" | "dungeon" | "boss" | "named" | "unit";

interface EnemyProfile {
  id: string;
  name: string;
  nameEs?: string;
  race: EnemyRace;
  rank: EnemyRank;
  antagonist?: boolean;
  unitClass?: string;
  rankLabel?: string;
  missions?: string;
  /** Facción según Destinypedia (inglés): Red Legion, House of Dusk… */
  faction?: string;
  games: EnemyGame[];
  loreEn: string;
  loreEs?: string;
  image?: string;
  /** Original de la wiki en alta resolución (destiny.wiki.gallery), para la ficha ampliada. */
  imageFull?: string;
  /** La imagen es la de su tipo de enemigo (no tiene foto propia en la wiki). */
  imageGeneric?: boolean;
  wiki: string;
}

interface EnemyArchiveProps {
  game: ArchiveGame;
  selectedId: string | null;
  onChangeGame: (game: ArchiveGame) => void;
  onSelect: (enemyId: string | null) => void;
  onBack: () => void;
}

type RankFilter = "all" | "antagonist" | EnemyRank;

const PAGE_SIZE = 60;
const GAME_TABS: ReadonlyArray<readonly [ArchiveGame, string]> = [
  ["all", "TODOS"],
  ["destiny1", "DESTINY"],
  ["destiny2", "DESTINY 2"],
];
const RACES: ReadonlyArray<readonly [EnemyRace, string]> = [
  ["fallen", "Caídos"],
  ["hive", "Colmena"],
  ["vex", "Vex"],
  ["cabal", "Cabal"],
  ["taken", "Poseídos"],
  ["scorn", "Repudiados"],
  ["dread", "Horrores"],
  ["nightmare", "Pesadillas"],
  ["other", "Otros"],
];
const RANKS: ReadonlyArray<readonly [RankFilter, string]> = [
  ["all", "TODOS"],
  ["antagonist", "ANTAGONISTAS"],
  ["raid", "JEFES DE INCURSIÓN"],
  ["dungeon", "JEFES DE MAZMORRA"],
  ["boss", "JEFES Y ULTRAS"],
  ["named", "CON NOMBRE"],
  ["unit", "TIPOS DE ENEMIGO"],
];
const RANK_LABEL: Record<EnemyRank, string> = {
  race: "Especie",
  raid: "Jefe de incursión",
  dungeon: "Jefe de mazmorra",
  boss: "Jefe · Ultra",
  named: "Enemigo con nombre",
  unit: "Tipo de enemigo",
};
const RANK_ORDER: Record<EnemyRank, number> = { race: 0, raid: 2, dungeon: 3, boss: 4, named: 5, unit: 6 };
const RACE_LABEL = Object.fromEntries(RACES) as Record<EnemyRace, string>;

function normalize(value: string): string {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("es");
}

function gamesLabel(games: EnemyGame[]): string {
  return games.map((value) => (value === "destiny1" ? "Destiny" : "Destiny 2")).join(" · ");
}

let enemiesCache: Promise<EnemyProfile[]> | null = null;
function loadEnemies(): Promise<EnemyProfile[]> {
  enemiesCache ??= fetch("/data/enemies.json")
    .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
    .then((data: { enemies: EnemyProfile[] }) => data.enemies)
    .catch((error) => {
      enemiesCache = null;
      throw error;
    });
  return enemiesCache;
}

/**
 * En la ficha grande, la imagen no se amplía más de 1,35 veces su tamaño real (más se ve
 * borrosa): pasa su tamaño a CSS (--nat-w/--nat-h) y el CSS la limita con min().
 */
function limitUpscale(image: HTMLImageElement) {
  if (!image.naturalWidth) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  image.style.setProperty("--nat-w", `${Math.round((image.naturalWidth * 1.35) / dpr)}px`);
  image.style.setProperty("--nat-h", `${Math.round((image.naturalHeight * 1.35) / dpr)}px`);
}

function EnemyPortrait({ enemy, eager = false, highRes = false }: { enemy: EnemyProfile; eager?: boolean; highRes?: boolean }) {
  const [failed, setFailed] = useState(false);
  // En la ficha ampliada: primero la miniatura local (instantánea) y encima, al terminar de
  // cargar, el original de la wiki en alta resolución. Si este falla, se queda la miniatura.
  const [fullReady, setFullReady] = useState(false);
  if (!enemy.image || failed) {
    return <span className={`enemy-portrait-fallback enemy-race-${enemy.race}`} aria-hidden="true">{enemy.name.slice(0, 1)}</span>;
  }
  const title = enemy.imageGeneric ? `Imagen de su tipo de enemigo: ${enemy.unitClass ?? ""}` : undefined;
  if (!highRes || !enemy.imageFull) {
    return <img alt="" loading={eager ? "eager" : "lazy"} onError={() => setFailed(true)} src={enemy.image} title={title} />;
  }
  return (
    <>
      <img alt="" className={fullReady ? "enemy-portrait-under" : undefined} onError={() => setFailed(true)} onLoad={(event) => limitUpscale(event.currentTarget)} src={enemy.image} title={title} />
      <img
        alt=""
        className={`enemy-portrait-full${fullReady ? " enemy-portrait-full-ready" : ""}`}
        decoding="async"
        onError={(event) => { event.currentTarget.hidden = true; }}
        onLoad={(event) => { limitUpscale(event.currentTarget); setFullReady(true); }}
        referrerPolicy="no-referrer"
        src={enemy.imageFull}
        title={title}
      />
    </>
  );
}

export default function EnemyArchive({ game, selectedId, onChangeGame, onSelect, onBack }: EnemyArchiveProps) {
  const [enemies, setEnemies] = useState<EnemyProfile[] | null>(null);
  const [error, setError] = useState(false);
  const [race, setRace] = useState<EnemyRace | "all">("all");
  const [rank, setRank] = useState<RankFilter>("all");
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const iconImg = (icon: EnemyIcon | null | undefined, className: string, title?: string) => icon
    ? <img alt="" aria-hidden="true" className={`${className}${icon.invert ? " enemy-icon-svg" : ""}`} loading="lazy" src={icon.src} title={title} />
    : null;
  // Especie: glifo oficial de Destiny 2 (o el SVG de Repudiados, Horrores y Pesadillas).
  const raceIcon = (value: EnemyRace, className: string) => iconImg(RACE_ICON[value], className);
  // Insignia de la tarjeta: la de su facción (Casa de los Lobos, Legión Roja…) o, si no, la de su especie.
  const badgeIcon = (enemy: EnemyProfile) => {
    const faction = enemyFaction(enemy);
    return faction
      ? iconImg(faction.icon, "enemy-card-badge", faction.label)
      : raceIcon(enemy.race, "enemy-card-badge");
  };

  useEffect(() => {
    let active = true;
    loadEnemies().then((list) => { if (active) setEnemies(list); }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => { setVisible(PAGE_SIZE); }, [game, race, rank, query]);

  const nameOf = (enemy: EnemyProfile) => enemy.nameEs ?? enemy.name;

  const byGame = useMemo(
    () => (enemies ?? []).filter((enemy) => game === "all" || enemy.games.includes(game)),
    [enemies, game],
  );
  const raceCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const enemy of byGame) counts.set(enemy.race, (counts.get(enemy.race) ?? 0) + 1);
    return counts;
  }, [byGame]);

  const filtered = useMemo(() => {
    const needle = normalize(query.trim());
    return byGame
      .filter((enemy) => race === "all" || enemy.race === race)
      .filter((enemy) => rank === "all" || (rank === "antagonist" ? enemy.antagonist : enemy.rank === rank))
      .filter((enemy) => !needle || normalize(`${enemy.name} ${enemy.nameEs ?? ""} ${enemy.unitClass ?? ""} ${enemy.missions ?? ""}`).includes(needle))
      .sort((a, b) =>
        (a.antagonist ? 1 : RANK_ORDER[a.rank]) - (b.antagonist ? 1 : RANK_ORDER[b.rank])
        || nameOf(a).localeCompare(nameOf(b), "es"));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [byGame, race, rank, query]);

  const active = selectedId ? enemies?.find((enemy) => enemy.id === selectedId) ?? null : null;

  useEffect(() => {
    if (!active) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") onSelect(null); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [active, onSelect]);

  const activeFaction = active ? enemyFaction(active) : null;
  const activeEs: [string, string] | undefined = active?.loreEs ? [active.nameEs ?? active.name, active.loreEs] : undefined;

  return (
    <section className="archive-section enemies-section" id="archivo">
      <div className="archive-route-nav">
        <button className="archive-route-back" onClick={onBack} type="button">VOLVER A LAS RUTAS</button>
        <span className="eyebrow">ENEMIGOS · {game === "all" ? "DESTINY 1 + 2" : game === "destiny1" ? "DESTINY" : "DESTINY 2"}</span>
      </div>

      <header className="enemies-heading">
        <h2>Enemigos de la <em>Luz.</em></h2>
        <p>
          Todas las especies, unidades, enemigos con nombre y jefes de Destiny y Destiny 2: de los lacayos de la Colmena
          a los jefes de cada incursión, con su historia.
          {enemies && <> {enemies.length.toLocaleString("es")} fichas.</>}
        </p>
      </header>

      <div className="enemies-filters">
        <nav className="character-roster-tabs" aria-label="Juego">
          {GAME_TABS.map(([value, label]) => (
            <button aria-pressed={game === value} className={game === value ? "filter-active" : ""} key={value} onClick={() => onChangeGame(value)} type="button">
              {label}
            </button>
          ))}
        </nav>
        <label className="search-field enemies-search">
          <span className="search-icon" aria-hidden="true">⌕</span>
          <span className="visually-hidden">Buscar un enemigo</span>
          <input onChange={(event) => setQuery(event.target.value)} placeholder="Buscar enemigos, jefes o misiones…" type="search" value={query} />
        </label>
      </div>

      <div className="enemies-races" role="group" aria-label="Especie">
        <button aria-pressed={race === "all"} className={race === "all" ? "filter-active" : ""} onClick={() => setRace("all")} type="button">
          TODAS <small>{byGame.length}</small>
        </button>
        {RACES.filter(([value]) => raceCounts.has(value)).map(([value, label]) => (
          <button
            aria-pressed={race === value}
            className={`enemy-race-${value}${race === value ? " filter-active" : ""}`}
            key={value}
            onClick={() => setRace(value)}
            type="button"
          >
            {raceIcon(value, "enemy-race-icon")}{label.toLocaleUpperCase("es")} <small>{raceCounts.get(value)}</small>
          </button>
        ))}
      </div>

      <div className="enemies-ranks" role="group" aria-label="Rango">
        {RANKS.map(([value, label]) => (
          <button aria-pressed={rank === value} className={rank === value ? "filter-active" : ""} key={value} onClick={() => setRank(value)} type="button">
            {label}
          </button>
        ))}
      </div>

      {error ? (
        <div className="state-panel">
          <span className="state-symbol">!</span>
          <div><strong>No se pudo cargar la lista de enemigos</strong><p>Recarga la página para intentarlo de nuevo.</p></div>
        </div>
      ) : !enemies ? (
        <div className="state-panel"><span className="state-symbol">⌕</span><div><strong>Cargando enemigos…</strong></div></div>
      ) : filtered.length === 0 ? (
        <div className="state-panel">
          <span className="state-symbol">⌕</span>
          <div><strong>No hay enemigos con ese filtro</strong><p>Prueba con otro nombre, especie o juego.</p></div>
        </div>
      ) : (
        <>
          <ul className="enemies-grid">
            {filtered.slice(0, visible).map((enemy) => (
              <li key={enemy.id}>
                <button className={`enemy-card enemy-race-${enemy.race}`} onClick={() => onSelect(enemy.id)} type="button">
                  <span className="enemy-card-art"><EnemyPortrait enemy={enemy} />{badgeIcon(enemy)}</span>
                  <span className="enemy-card-copy">
                    <span className="enemy-card-meta">{RACE_LABEL[enemy.race]} · {enemy.antagonist ? "Antagonista" : RANK_LABEL[enemy.rank]}</span>
                    <strong>{nameOf(enemy)}</strong>
                    {nameOf(enemy) !== enemy.name && <span className="enemy-card-en">{enemy.name}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {visible < filtered.length && (
            <button className="hero-cta enemies-more" onClick={() => setVisible((current) => current + PAGE_SIZE)} type="button">
              MOSTRAR MÁS ({(filtered.length - visible).toLocaleString("es")} RESTANTES)
            </button>
          )}
        </>
      )}

      {active && (
        <ModalLayer>
        <div className="activity-modal" onMouseDown={() => onSelect(null)}>
          <article
            aria-labelledby="enemy-panel-title"
            aria-modal="true"
            className={`activity-panel enemy-panel enemy-race-${active.race}`}
            onMouseDown={(event) => event.stopPropagation()}
            role="dialog"
          >
            <button aria-label="Cerrar la ficha" className="activity-panel-close" onClick={() => onSelect(null)} type="button">×</button>
            <div
              className="activity-panel-media enemy-panel-media"
              style={active.image ? { "--enemy-art": `url("${active.image}")` } as CSSProperties : undefined}
            ><EnemyPortrait eager enemy={active} highRes key={active.id} /></div>
            <div className="activity-panel-copy">
              <span className="eyebrow enemy-panel-race">{raceIcon(active.race, "enemy-race-icon")}{RACE_LABEL[active.race]} · {active.antagonist ? "Antagonista principal" : RANK_LABEL[active.rank]}</span>
              <h3 id="enemy-panel-title">{activeEs?.[0] ?? active.name}</h3>
              {activeEs && activeEs[0] !== active.name && <span className="activity-panel-en">{active.name}</span>}
              <p className="enemy-panel-lore" lang={activeEs ? "es" : "en"}>{activeEs?.[1] ?? active.loreEn}</p>
              {!activeEs && <p className="enemy-panel-note">Traducción al español pendiente: se muestra el texto original de la wiki.</p>}
              <dl>
                <div><dt>Juego</dt><dd>{gamesLabel(active.games)}</dd></div>
                {activeFaction && (
                  <div>
                    <dt>Facción</dt>
                    <dd className="enemy-panel-faction">
                      {iconImg(activeFaction.icon, "enemy-race-icon")}
                      {activeFaction.label}
                    </dd>
                  </div>
                )}
                {active.unitClass && <div><dt>Clase</dt><dd>{active.unitClass}</dd></div>}
                {active.rankLabel && <div><dt>Rango</dt><dd>{active.rankLabel}</dd></div>}
                {active.missions && <div><dt>Aparece en</dt><dd>{active.missions}</dd></div>}
              </dl>
              {activeEs && (
                <details className="enemy-panel-original">
                  <summary>TEXTO ORIGINAL (INGLÉS)</summary>
                  <p lang="en">{active.loreEn}</p>
                </details>
              )}
              <div className="activity-panel-actions">
                <ReadAloud lang={activeEs ? "es" : "en"} text={`${activeEs?.[0] ?? active.name}. ${activeEs?.[1] ?? active.loreEn}`} />
                <a className="character-open" href={active.wiki} rel="noreferrer" target="_blank">LEER MÁS EN LA WIKI</a>
              </div>
              <RelatedLinks
                subject={{
                  names: [active.name.split(",")[0].trim()],
                  text: `${active.loreEn} ${active.missions ?? ""}`,
                  self: { kind: "enemy", id: active.id },
                }}
              />
            </div>
          </article>
        </div>
        </ModalLayer>
      )}
    </section>
  );
}
