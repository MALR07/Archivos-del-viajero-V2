import { useCallback, useEffect, useState } from "react";
import { raids } from "../data/raids";
import { activities, ACTIVITY_REWARDS, ACTIVITY_VIDEOS, type ActivityDefinition } from "../data/activities";
import { getCatalogEntryByTitle } from "../lib/api";
import type { CatalogEntry } from "../types/lore";
import CatalogReader from "./CatalogReader";
import { getRaidArtwork } from "../data/raid-artwork";
import { ACTIVITY_ES_NAMES } from "../data/raid-pgcr.generated";
import YouTubeFacade from "./YouTubeFacade";
import ModalLayer from "./ModalLayer";
import { followInternalLink } from "../lib/navigation";
import { ACTIVITY_ICON } from "../lib/activity-icons";

interface RaidArchiveProps {
  game: "destiny1" | "destiny2";
  search: string;
  onOpenRaid: (raidId: string) => void;
}

type ArchiveTab = "raids" | "dungeons" | "strikes";

function normalize(value: string): string {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("es");
}

function NodeArt({ id, kind }: { id: string; kind: ArchiveTab }) {
  const artwork = getRaidArtwork(id);
  if (!artwork) return <img alt="" className="raid-legend-glyph-img" src={ACTIVITY_ICON[kind]} />;
  return (
    <>
    <img alt="" className="raid-legend-badge" loading="lazy" src={ACTIVITY_ICON[kind]} />
    <img
      alt=""
      loading="lazy"
      onError={(event) => {
        if (artwork.fallbackSrc && event.currentTarget.getAttribute("src") !== artwork.fallbackSrc) {
          event.currentTarget.src = artwork.fallbackSrc;
        } else {
          event.currentTarget.hidden = true;
        }
      }}
      src={artwork.src}
    />
    </>
  );
}

/** Botín de la mazmorra: exótico destacado + armas con su icono del catálogo. */
function ActivityLoot({ activity, onSelect }: { activity: ActivityDefinition; onSelect: (entry: CatalogEntry) => void }) {
  const rewards = ACTIVITY_REWARDS[activity.id];
  const [items, setItems] = useState<Record<string, CatalogEntry>>({});

  useEffect(() => {
    if (!rewards) return;
    const controller = new AbortController();
    const names = [...(rewards.exotic ? [rewards.exotic] : []), ...rewards.weapons];
    setItems({});
    Promise.allSettled(names.map(async (name) =>
      [name, await getCatalogEntryByTitle(name, activity.game, "", controller.signal)] as const))
      .then((results) => {
        if (controller.signal.aborted) return;
        const found: Record<string, CatalogEntry> = {};
        for (const result of results) {
          if (result.status === "fulfilled" && result.value[1]) found[result.value[0]] = result.value[1];
        }
        setItems(found);
      });
    return () => controller.abort();
  }, [activity, rewards]);

  if (!rewards) return null;
  const tile = (name: string, exotic = false) => {
    const entry = items[name];
    // Fila propia (sin tooltip flotante): icono + nombre oficial en español + inglés debajo.
    const icon = entry?.iconUrl ?? entry?.imageUrl ?? null;
    const isExotic = exotic || entry?.rarity === "Excepcional";
    const content = (
      <>
        <span className="activity-loot-icon" aria-hidden="true">
          {icon ? <img alt="" loading="lazy" src={icon} /> : null}
        </span>
        <span className="activity-loot-copy">
          <strong>{entry?.title ?? name}</strong>
          {entry && entry.titleEn && entry.titleEn !== entry.title && <small>{entry.titleEn}</small>}
        </span>
      </>
    );
    return entry ? (
      <button
        className={`activity-loot-card${isExotic ? " activity-loot-card-exotic" : ""}`}
        key={name}
        onClick={() => onSelect(entry)}
        title="Ver ficha"
        type="button"
      >
        {content}
      </button>
    ) : (
      <span className={`activity-loot-card activity-loot-card-plain${isExotic ? " activity-loot-card-exotic" : ""}`} key={name}>
        {content}
      </span>
    );
  };

  return (
    <section className="activity-loot" aria-label="Botín de la mazmorra">
      {(rewards.exotic || rewards.exoticNote) && (
        <div className="activity-loot-row">
          <span className="activity-loot-label">Exótico</span>
          <div className="activity-loot-items">
            {rewards.exotic && tile(rewards.exotic, true)}
            {rewards.exoticNote && <small className="activity-loot-note">{rewards.exoticNote}</small>}
          </div>
        </div>
      )}
      <div className="activity-loot-row">
        <span className="activity-loot-label">Armas</span>
        <div className="activity-loot-items activity-loot-grid">{rewards.weapons.map((name) => tile(name))}</div>
      </div>
      {rewards.armorSet && (
        <div className="activity-loot-row">
          <span className="activity-loot-label">Armadura</span>
          <div className="activity-loot-items"><span className="activity-loot-name">Conjunto {rewards.armorSet}</span></div>
        </div>
      )}
    </section>
  );
}

function activityTitle(activity: ActivityDefinition) {
  return ACTIVITY_ES_NAMES[activity.id] ?? activity.titleEn;
}

/** Mini menú de la actividad: ficha + vídeo (o búsqueda del vídeo en YouTube). */
function ActivityPanel({ activity, onClose, onSelectItem }: {
  activity: ActivityDefinition;
  onClose: () => void;
  onSelectItem: (entry: CatalogEntry) => void;
}) {
  const artwork = getRaidArtwork(activity.id);
  const title = activityTitle(activity);
  const videoId = activity.videoId ?? ACTIVITY_VIDEOS[activity.id];
  const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    `Destiny ${activity.game === "destiny2" ? "2 " : ""}${activity.titleEn} ${activity.kind === "dungeon" ? "dungeon" : "strike"} full`,
  )}`;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <ModalLayer>
    <div className="activity-modal" onMouseDown={onClose}>
    <article
      aria-labelledby="activity-panel-title"
      aria-modal="true"
      className="activity-panel"
      onMouseDown={(event) => event.stopPropagation()}
      role="dialog"
    >
      <button aria-label="Cerrar" className="activity-panel-close" onClick={onClose} type="button">×</button>
      <div className="activity-panel-media">
        {videoId ? (
          <YouTubeFacade key={videoId} src={`https://www.youtube-nocookie.com/embed/${videoId}?rel=0`} title={title} />
        ) : artwork ? (
          <img alt="" className="activity-panel-art" src={artwork.src} />
        ) : null}
      </div>
      <div className="activity-panel-copy">
        <span className="eyebrow">
          {activity.kind === "dungeon" ? "MAZMORRA · TRES GUARDIANES" : "ASALTO · TRES GUARDIANES"}
          {activity.vaulted ? " · RETIRADO A LA BÓVEDA" : ""}
        </span>
        <h3 id="activity-panel-title">{title}</h3>
        {title !== activity.titleEn && <span className="activity-panel-en">{activity.titleEn}</span>}
        <dl>
          <div><dt>Lanzamiento</dt><dd>{activity.release}</dd></div>
          <div><dt>Destino</dt><dd>{activity.location}</dd></div>
          <div><dt>Jefe final</dt><dd>{activity.boss}</dd></div>
        </dl>
        <ActivityLoot activity={activity} onSelect={onSelectItem} />
        <div className="activity-panel-actions">
          {!videoId && (
            <a className="hero-cta" href={searchUrl} rel="noreferrer" target="_blank">VER VÍDEO EN YOUTUBE</a>
          )}
          <a
            className="source-link"
            href={`https://www.destinypedia.com/Special:Search?search=${encodeURIComponent(activity.titleEn)}`}
            rel="noreferrer"
            target="_blank"
          >
            LEER MÁS EN LA WIKI
          </a>
        </div>
      </div>
    </article>
    </div>
    </ModalLayer>
  );
}

export default function RaidArchive({ game, search, onOpenRaid }: RaidArchiveProps) {
  const [tab, setTab] = useState<ArchiveTab>("raids");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const query = normalize(search);
  const tabs: [ArchiveTab, string][] = game === "destiny2"
    ? [["raids", "Incursiones"], ["dungeons", "Mazmorras"], ["strikes", "Asaltos"]]
    : [["raids", "Incursiones"], ["strikes", "Asaltos"]];
  const activeTab = tabs.some(([value]) => value === tab) ? tab : "raids";

  const matchingRaids = raids.filter((raid) =>
    raid.game === game
    && (!query || normalize(`${raid.title} ${raid.titleEn} ${raid.label}`).includes(query)),
  );
  const matchingActivities = activities.filter((activity) =>
    activity.game === game
    && activity.kind === (activeTab === "dungeons" ? "dungeon" : "strike")
    && (!query || normalize(`${activityTitle(activity)} ${activity.titleEn} ${activity.boss} ${activity.location} ${activity.release}`).includes(query)),
  );
  const selected = matchingActivities.find((activity) => activity.id === selectedId) ?? null;
  const [openItem, setOpenItem] = useState<CatalogEntry | null>(null);
  const closePanel = useCallback(() => setSelectedId(null), []);
  const isEmpty = activeTab === "raids" ? matchingRaids.length === 0 : matchingActivities.length === 0;

  return (
    <>
      <nav className="archive-filters activity-tabs" aria-label="Tipo de actividad">
        {tabs.map(([value, label]) => (
          <button
            aria-pressed={activeTab === value}
            className={activeTab === value ? "filter-active" : ""}
            key={value}
            onClick={() => { setTab(value); setSelectedId(null); }}
            type="button"
          >
            <img alt="" aria-hidden="true" className="activity-tab-icon" src={ACTIVITY_ICON[value]} />
            {label}
          </button>
        ))}
      </nav>

      {isEmpty ? (
        <div className="state-panel">
          <span className="state-symbol">⌕</span>
          <div>
            <strong>No se encontraron actividades</strong>
            <p>Prueba con otro nombre o borra la búsqueda.</p>
          </div>
        </div>
      ) : (
        // Calco de «Leyendas» (D2): nodos circulares con el arte dentro y un anillo con muescas.
        <div className="raid-legends">
          <span className="raid-legends-rings" aria-hidden="true" />
          {selected && <ActivityPanel activity={selected} onClose={closePanel} onSelectItem={setOpenItem} />}
          {openItem && (
            <div className="activity-item-layer">
              <CatalogReader entry={openItem} largeArtwork onClose={() => setOpenItem(null)} />
            </div>
          )}
          <div className="raid-legends-grid">
            {activeTab === "raids"
              ? matchingRaids.map((raid) => (
                <a
                  className="raid-legend-node"
                  href={`/${raid.game === "destiny1" ? "destiny" : "destiny2"}/raids/${raid.id}`}
                  key={raid.id}
                  onClick={(event) => followInternalLink(event, () => onOpenRaid(raid.id))}
                >
                  <span className="raid-legend-disc" aria-hidden="true">
                    <span className="raid-legend-ring" />
                    <NodeArt id={raid.id} kind="raids" />
                  </span>
                  <strong className="raid-legend-name">{raid.title}</strong>
                  <span className="raid-legend-type">{raid.label}</span>
                  <span className="raid-legend-en">{raid.titleEn}</span>
                </a>
              ))
              : matchingActivities.map((activity) => (
                <button
                  aria-pressed={activity.id === selectedId}
                  className={`raid-legend-node${activity.id === selectedId ? " raid-legend-node-active" : ""}${activity.vaulted ? " raid-legend-node-vaulted" : ""}`}
                  key={activity.id}
                  onClick={() => setSelectedId(activity.id === selectedId ? null : activity.id)}
                  type="button"
                >
                  <span className="raid-legend-disc" aria-hidden="true">
                    <span className="raid-legend-ring" />
                    <NodeArt id={activity.id} kind={activeTab} />
                  </span>
                  <strong className="raid-legend-name">{activityTitle(activity)}</strong>
                  <span className="raid-legend-type">{activity.release}</span>
                  <span className="raid-legend-en">{activityTitle(activity) !== activity.titleEn ? activity.titleEn : activity.boss}</span>
                </button>
              ))}
          </div>
        </div>
      )}
    </>
  );
}
