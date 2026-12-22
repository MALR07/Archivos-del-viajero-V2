import { useEffect, useState } from "react";
import { getLoreGroups } from "../lib/api";
import type { LoreGroup } from "../types/lore";
import { isBungieAsset } from "../lib/bungie-assets";
import { getReleaseIconUrl } from "../lib/release-icons";
import { getReleaseArtwork, getReleaseDisplayTitle, handleReleaseArtworkError } from "../data/release-artwork";
import { followInternalLink } from "../lib/navigation";
import { pathForGroup } from "../lib/routes";
import { releaseLabel, useReleaseSequence } from "../lib/release-numbers";
import ApiLoading from "./ApiLoading";
import { DirectorIcon, GrimoireIcon } from "./GameIcons";
import { ACTIVITY_ICON } from "../lib/activity-icons";

interface GamePortalProps {
  game: "destiny1" | "destiny2";
  onBack: () => void;
  onOpenLore: () => void;
  onOpenMap: () => void;
  onOpenReleases: () => void;
  onOpenRaids: () => void;
  onOpenRelease: (group: LoreGroup) => void;
}

/** Icono oficial «Historia» de los menús de Destiny 2 (DestinyPresentationNodeDefinition 4077680549). */
const RELEASES_ICON = "https://www.bungie.net/common/destiny2_content/icons/409915ca78f41bf888d9768dbcd93ce9.png";

const GAME_COPY = {
  destiny1: {
    title: "Destiny",
    image: "/media/destiny%201.jpg",
    era: "EL GRIMORIO ORIGINAL",
    description: "Despierta en la Antigua Rusia y reconstruye los secretos de la Ciudad, la Colmena y el sistema solar.",
    mapLabel: "DESTINOS DE DESTINY",
  },
  destiny2: {
    title: "Destiny 2",
    image: "/media/desty%202.jpg",
    era: "LA GUERRA POR LA LUZ",
    description: "Sigue la historia de la Vanguardia y explora mundos transformados por la Luz y la Oscuridad.",
    mapLabel: "DESTINOS DE DESTINY 2",
  },
} as const;

export default function GamePortal({
  game,
  onBack,
  onOpenLore,
  onOpenMap,
  onOpenReleases,
  onOpenRaids,
  onOpenRelease,
}: GamePortalProps) {
  const [releases, setReleases] = useState<LoreGroup[]>([]);
  const sequence = useReleaseSequence();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const copy = GAME_COPY[game];
  const gamePath = game === "destiny1" ? "destiny" : "destiny2";

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    getLoreGroups("release", "", controller.signal)
      .then((items) => setReleases(
        items
          .filter((item) => item.sourceGame === game)
          .sort((left, right) => (right.releaseOrder ?? 0) - (left.releaseOrder ?? 0)),
      ))
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === "AbortError") return;
        setError(reason instanceof Error ? reason.message : "No se pudieron cargar las expansiones.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [game]);

  return (
    <section className={`game-hub game-hub-${game}`} id="archivo">
      <button className="game-hub-back" onClick={onBack} type="button">VOLVER AL ARCHIVO</button>
      <header className="game-hub-heading">
        <img alt="" aria-hidden="true" className="game-hub-heading-art" src={copy.image} />
        <div className="game-hub-heading-copy">
          <span className="eyebrow">{copy.era} · ARCHIVO DEL VIAJERO</span>
          <h2>{copy.title}</h2>
          <p>{copy.description}</p>
        </div>
      </header>

      <div className="game-hub-routes">
        <a className="game-hub-route" href={`/${gamePath}/${game === "destiny1" ? "grimorio" : "relatos"}`} onClick={(event) => followInternalLink(event, onOpenLore)}>
          <span className="game-route-icon" aria-hidden="true"><GrimoireIcon className="game-route-svg" /></span>
          <span className="eyebrow">LECTURA Y BÚSQUEDA</span>
          <strong>{game === "destiny1" ? "Grimorio" : "Relatos y códice"}</strong>
          <span>Textos y registros narrativos propios de {copy.title}.</span>
          <i aria-hidden="true">ABRIR ARCHIVO</i>
        </a>
        <a className="game-hub-route game-hub-map-route" href={`/${gamePath}/mapa-estelar`} onClick={(event) => followInternalLink(event, onOpenMap)}>
          <span className="game-route-icon" aria-hidden="true"><DirectorIcon className="game-route-svg" /></span>
          <span className="eyebrow">ATLAS INTERACTIVO</span>
          <strong>Mapa estelar</strong>
          <span>{copy.mapLabel}; elige un destino para ver su imagen y abrir su ficha.</span>
          <i aria-hidden="true">EXPLORAR DESTINOS</i>
        </a>
        <a className="game-hub-route" href={`/${gamePath}/raids`} onClick={(event) => followInternalLink(event, onOpenRaids)}>
          <span className="game-route-icon" aria-hidden="true"><img alt="" className="game-route-svg game-route-img" src={ACTIVITY_ICON.raids} /></span>
          <span className="eyebrow">ACTIVIDADES PVE</span>
          <strong>{gamePath === "destiny2" ? "Raids, mazmorras y asaltos" : "Raids y asaltos"}</strong>
          <span>Consulta incursiones, {gamePath === "destiny2" ? "mazmorras, " : ""}asaltos y sus jefes.</span>
          <i aria-hidden="true">VER ACTIVIDADES</i>
        </a>
        <a className="game-hub-route" href={`/${gamePath}/lanzamientos`} onClick={(event) => followInternalLink(event, onOpenReleases)}>
          <span className="game-route-icon" aria-hidden="true"><img alt="" className="game-route-svg game-route-img" src={RELEASES_ICON} /></span>
          <span className="eyebrow">CRONOLOGÍA DE CONTENIDO</span>
          <strong>{game === "destiny1" ? "Expansiones" : "Expansiones y temporadas"}</strong>
          <span>Cada lanzamiento de {copy.title} con su arte, sus relatos y sus objetos.</span>
          <i aria-hidden="true">VER LANZAMIENTOS</i>
        </a>
      </div>

      <div className="game-release-heading">
        <div>
          <span className="eyebrow">CRONOLOGÍA DE CONTENIDO</span>
          <h3>Expansiones y lanzamientos</h3>
        </div>
        <a className="text-link" href={`/${gamePath}/lanzamientos`} onClick={(event) => followInternalLink(event, onOpenReleases)}>VER TODOS</a>
      </div>
      {error && <p className="game-hub-error" role="alert">{error}</p>}
      {loading ? (
        <ApiLoading message="Recuperando los registros de lanzamientos…" />
      ) : (
        <div className="game-release-grid">
          {releases.map((release) => {
            const releaseTitle = getReleaseDisplayTitle(release.releaseSlug, release.title);
            const localArtwork = getReleaseArtwork(release.releaseSlug);
            const artwork = localArtwork?.src
              ?? (release.releaseImageKind === "artwork" && isBungieAsset(release.releaseImageUrl)
                ? release.releaseImageUrl
                : null);
            const icon = getReleaseIconUrl(release.releaseSlug);
            return (
              <a
                className="game-release-card"
                href={pathForGroup(release)}
                key={release.id}
                onClick={(event) => followInternalLink(event, () => onOpenRelease(release))}
                aria-label={`Abrir la ficha de ${releaseTitle}`}
              >
                {artwork && (
                  <img
                    alt=""
                    className="game-release-art"
                    loading="lazy"
                    onError={(event) => handleReleaseArtworkError(event, localArtwork?.fallbackSrc)}
                    src={artwork}
                  />
                )}
                {localArtwork && <span className="game-release-art-credit">{localArtwork.credit}</span>}
                {icon && (
                  <img
                    alt=""
                    className={`game-release-icon${artwork ? " game-release-icon-mark" : ""}`}
                    loading="lazy"
                    src={icon}
                  />
                )}
                <span className="eyebrow">{releaseLabel(release, sequence)}</span>
                <strong>{releaseTitle}</strong>
                <span>{release.localEntryCount.toLocaleString("es-ES")} relatos · {(release.catalogItemCount ?? 0).toLocaleString("es-ES")} objetos</span>
                <i aria-hidden="true">VER EXPANSIÓN Y CONTENIDO</i>
              </a>
            );
          })}
        </div>
      )}
    </section>
  );
}
