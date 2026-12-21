import { useEffect, useState } from "react";
import { getCatalog, getCatalogEntryByTitle } from "../lib/api";
import type { CatalogEntry } from "../types/lore";
import { raidArmorSource, type RaidDefinition } from "../data/raids";
import { rarityTier } from "../lib/rarity";
import EquipmentTile from "./EquipmentTile";
import { getRaidArtwork } from "../data/raid-artwork";
import CatalogReader from "./CatalogReader";
import ApiLoading from "./ApiLoading";
import YouTubeFacade from "./YouTubeFacade";

const ARMOR_CLASSES = [
  { classType: 0, label: "Titán" },
  { classType: 1, label: "Cazador" },
  { classType: 2, label: "Hechicero" },
] as const;
const MAX_ARMOR_PAGES = 6;

/** Armadura de la incursión según la fuente oficial del manifiesto, por clase. */
function RaidArmor({ raid, onSelect }: { raid: RaidDefinition; onSelect: (entry: CatalogEntry) => void }) {
  const [pieces, setPieces] = useState<CatalogEntry[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [errorDetail, setErrorDetail] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setPieces([]);
    setStatus("loading");
    (async () => {
      const found: CatalogEntry[] = [];
      for (let page = 1; page <= MAX_ARMOR_PAGES; page += 1) {
        const result = await getCatalog("", page, raid.game, "armor", controller.signal, { source: raidArmorSource(raid) });
        found.push(...result.items);
        if (!result.hasMore) break;
      }
      const excluded = (raid.excludeSources ?? []).map((value) => value.toLocaleLowerCase("en"));
      // Las armaduras exóticas nunca caen de una raid: si el texto de fuente las menciona, se descartan.
      return found.filter((entry) =>
        rarityTier(entry.rarity) !== "exotic"
        && !excluded.some((value) => (entry.sourceText ?? "").toLocaleLowerCase("en").includes(value)),
      );
    })()
      .then((entries) => {
        if (controller.signal.aborted) return;
        setPieces(entries);
        setStatus("ready");
      })
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === "AbortError") return;
        setErrorDetail(reason instanceof Error ? reason.message : null);
        setStatus("error");
      });
    return () => controller.abort();
  }, [raid]);

  return (
    <section className="raid-detail-section raid-armor-section" aria-labelledby={`raid-armor-${raid.id}`}>
      <div className="raid-section-heading">
        <span className="eyebrow">ARMADURA DE LA INCURSIÓN</span>
        <h3 id={`raid-armor-${raid.id}`}>Conjuntos por clase</h3>
        <p>Piezas cuya fuente oficial en el manifiesto es esta incursión.</p>
      </div>
      {status === "loading" && <ApiLoading compact message="Buscando la armadura de la incursión…" />}
      {status === "error" && (
        <p className="raid-reward-error" role="alert">
          No se pudo consultar la armadura de la incursión.{errorDetail ? ` (${errorDetail})` : ""}
        </p>
      )}
      {status === "ready" && pieces.length === 0 && (
        <div className="raid-guide-note" role="status">
          No hay piezas registradas con esta fuente. Si acabas de actualizar, reinicia Docker para que el catálogo
          se sincronice de nuevo con las fuentes oficiales.
        </div>
      )}
      {status === "ready" && pieces.length > 0 && (
        <div className="raid-armor-classes">
          {ARMOR_CLASSES.map(({ classType, label }) => {
            const classPieces = pieces.filter((entry) => entry.classType === classType || entry.classType === 3);
            if (classPieces.length === 0) return null;
            return (
              <div className={`raid-armor-class raid-armor-class-${classType}`} key={classType}>
                <span className="raid-armor-class-label">{label}</span>
                <div className="equipment-grid raid-armor-grid">
                  {classPieces.map((entry) => (
                    <EquipmentTile entry={entry} key={entry.id} onSelect={onSelect} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

interface RaidDetailProps {
  raid: RaidDefinition;
  onBack: () => void;
}

export default function RaidDetail({ raid, onBack }: RaidDetailProps) {
  const [rewardItems, setRewardItems] = useState<Record<string, CatalogEntry>>({});
  const [rewardError, setRewardError] = useState<string | null>(null);
  const [unmatchedRewardCount, setUnmatchedRewardCount] = useState(0);
  const [rewardLoading, setRewardLoading] = useState(true);
  const [selectedReward, setSelectedReward] = useState<CatalogEntry | null>(null);
  const artwork = getRaidArtwork(raid.id);
  const imagePath = artwork?.src ?? `/media/site-art/raids/${raid.game}/${raid.id}.webp`;

  useEffect(() => {
    const controller = new AbortController();
    const searchableRewards = raid.rewards.filter((reward) => !/^armaduras?\b/i.test(reward));
    setRewardItems({});
    setRewardError(null);
    setUnmatchedRewardCount(0);
    setRewardLoading(true);
    setSelectedReward(null);

    Promise.allSettled(searchableRewards.map(async (reward) => {
      const title = reward.replace(/\s*\([^)]*\)\s*$/, "").trim();
      const entry = await getCatalogEntryByTitle(title, raid.game, raid.releaseSlug, controller.signal);
      return [reward, entry] as const;
    })).then((results) => {
      if (controller.signal.aborted) return;
      const matchedItems: Record<string, CatalogEntry> = {};
      const failures = results.filter((result): result is PromiseRejectedResult => result.status === "rejected");
      const unmatchedCount = results.filter((result) =>
        result.status === "fulfilled" && result.value[1] === null,
      ).length;
      for (const result of results) {
        if (result.status !== "fulfilled" || !result.value[1]) continue;
        const [reward, entry] = result.value;
        // Un exótico solo se acepta si la lista de la raid lo marca como tal (evita homónimos).
        if (rarityTier(entry.rarity) === "exotic" && !/ex[oó]tic/i.test(reward)) continue;
        matchedItems[reward] = entry;
      }
      setRewardItems(matchedItems);
      setUnmatchedRewardCount(unmatchedCount);
      setRewardLoading(false);
      if (failures.length > 0) {
        const firstReason = failures[0].reason;
        const message = firstReason instanceof Error ? firstReason.message : "Error de conexión con el catálogo.";
        setRewardError(`${failures.length} recompensas no se pudieron consultar: ${message}`);
      }
    });

    return () => controller.abort();
  }, [raid]);

  return (
    <section className="raid-detail-page" id="archivo">
      <button className="archive-route-back" onClick={onBack} type="button">
        VOLVER A RAIDS
      </button>
      <header className="raid-detail-hero">
        <div className="raid-detail-image">
          <div className="raid-detail-image-placeholder" aria-hidden="true">✦</div>
          <img
            alt=""
            onError={(event) => {
              if (artwork?.fallbackSrc && event.currentTarget.getAttribute("src") !== artwork.fallbackSrc) {
                event.currentTarget.src = artwork.fallbackSrc;
              } else {
                event.currentTarget.hidden = true;
              }
            }}
            src={imagePath}
          />
        </div>
        <div className="raid-detail-hero-copy">
          <span className="eyebrow">{raid.label} · {raid.game === "destiny1" ? "DESTINY" : "DESTINY 2"}</span>
          <h2>{raid.title}</h2>
          <p className="raid-detail-original">{raid.titleEn}</p>
          <p>{raid.summary}</p>
          <a href={`#raid-rewards-${raid.id}`} className="raid-detail-jump">BOTÍN DE LA INCURSIÓN</a>
        </div>
      </header>

      <section className="raid-detail-section raid-video-section" aria-labelledby="raid-video-title">
        <div className="raid-section-heading">
          <span className="eyebrow">RECORRIDO COMPLETO · {raid.game === "destiny1" ? "DESTINY ORIGINAL" : "DESTINY 2"}</span>
          <h3 id="raid-video-title">{raid.title}: incursión completa</h3>
          <p>
            {raid.completeRun
              ? `${raid.completeRun.title} · ${raid.completeRun.creator}`
              : "Todavía no hay un recorrido completo verificado para esta incursión."}
          </p>
        </div>
        {raid.completeRun ? (
          <div className="raid-detail-video">
            <YouTubeFacade
              key={raid.completeRun.youtubeId}
              src={`https://www.youtube-nocookie.com/embed/${raid.completeRun.youtubeId}?rel=0`}
              title={raid.completeRun.title}
            />
          </div>
        ) : (
          <div className="raid-guide-note" role="status">
            Se añadirá cuando encontremos una grabación fiable de una raid completa, no solo una guía o un tráiler.
          </div>
        )}
      </section>

      <section aria-busy={rewardLoading} className="raid-detail-section" id={`raid-rewards-${raid.id}`}>
        <div className="raid-section-heading">
          <span className="eyebrow">RECOMPENSAS</span>
          <h3>Botín destacado</h3>
          <p>Equipo del catálogo oficial, con nombres localizados al español e imágenes ampliables cuando están disponibles.</p>
        </div>
        {rewardLoading && <ApiLoading compact message="Consultando el catálogo oficial del equipo…" />}
        {rewardError && <p className="raid-reward-error" role="alert">{rewardError}</p>}
        {!rewardLoading && unmatchedRewardCount > 0 && (
          <p className="raid-reward-loading" role="status">
            {unmatchedRewardCount} nombres no aparecen en el catálogo de esta incursión; se muestran como están registrados.
          </p>
        )}
        {raid.rewards.length > 0 ? (
          <ul className="raid-reward-list">
            {raid.rewards.filter((reward) => !/^armaduras?\b/i.test(reward)).map((reward) => {
              const item = rewardItems[reward];
              const imageUrl = item?.imageUrl ?? item?.iconUrl;
              return (
                <li className={item ? "raid-reward-card" : ""} key={reward}>
                  {item ? (
                    <button
                      aria-label={`Ver ficha de ${item.title}`}
                      className="raid-reward-item"
                      onClick={() => setSelectedReward(item)}
                      type="button"
                    >
                      {imageUrl && (
                        <img
                          alt=""
                          loading="lazy"
                          onError={(event) => { event.currentTarget.hidden = true; }}
                          src={imageUrl}
                        />
                      )}
                      <span>{item.title}</span>
                      {item.titleEn && item.titleEn !== item.title && <em className="raid-reward-en">{item.titleEn}</em>}
                      <small>{item.rarity ?? item.itemType ?? "EQUIPO"}</small>
                    </button>
                  ) : (
                    reward
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="raid-guide-note" role="status">
            El botín de esta raid está pendiente de cotejo con su tabla oficial antes de publicarlo.
          </div>
        )}
      </section>

      <RaidArmor onSelect={setSelectedReward} raid={raid} />

      <section className="raid-detail-section">
        <div className="raid-section-heading">
          <span className="eyebrow">RECORRIDO ENCUENTRO POR ENCUENTRO</span>
          <h3>Guía completa</h3>
          <p>Pasos de mecánica y coordinación para completar la incursión en orden.</p>
        </div>
        {raid.encounters.length > 0 ? (
          <ol className="raid-encounter-list">
            {raid.encounters.map((encounter, index) => (
              <li key={encounter.name}>
                <span className="raid-encounter-number">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <h4>{encounter.name}</h4>
                  <p>{encounter.guide}</p>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <div className="raid-guide-note">
            La guía encuentro por encuentro se publicará cuando sus mecánicas y botín estén verificados.
          </div>
        )}
      </section>
      <button className="archive-route-back raid-detail-back-bottom" onClick={onBack} type="button">
        VOLVER AL ÍNDICE DE RAIDS
      </button>
      {selectedReward && <CatalogReader entry={selectedReward} largeArtwork onClose={() => setSelectedReward(null)} />}
    </section>
  );
}
