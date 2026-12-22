import { useEffect, useRef, useState } from "react";
import { getCatalog } from "../lib/api";
import { isBungieAsset } from "../lib/bungie-assets";
import { decodeHtmlEntities } from "../lib/text";
import ApiLoading from "./ApiLoading";
import ModalLayer from "./ModalLayer";
import {
  DESTINY1_MAP_LOCATIONS,
  DESTINY2_MAP_LOCATIONS,
  deduplicateDestinations,
  getDestinationArtworkUrl,
  getDestinationDescription,
  getDestinationLore,
  getDestiny1MapLocation,
  getDestiny2MapLocation,
  getZoneMaps,
  isDestinationActivity,
  isExcludedDestination,
} from "../data/destination-artwork";
import type { CatalogEntry, CatalogPage } from "../types/lore";

interface StellarMapProps {
  game: "destiny1" | "destiny2";
  onBack: () => void;
  onOpenLocation: (entry: CatalogEntry) => void;
}

const PAGE_SIZE = 24;
const CHART_HOTSPOTS: {
  id?: string;
  label: string;
  aliases: readonly string[];
  left: number;
  top: number;
}[] = [
  { id: "cosmodrome", label: "Cosmódromo", aliases: ["cosmodrome", "old russia", "perimeter of the city"], left: 50, top: 72 },
  { label: "Venus", aliases: ["venus", "ishtar"], left: 31, top: 22 },
  { id: "reef", label: "Arrecife", aliases: ["reef", "the reef", "arrecife", "asteroid belt"], left: 11, top: 43 },
  { label: "Luna", aliases: ["moon", "luna"], left: 27, top: 58 },
  { id: "tower", label: "Torre", aliases: ["tower", "torre"], left: 50, top: 48 },
  { label: "Marte", aliases: ["mars", "marte"], left: 84, top: 43 },
  { label: "Saturno", aliases: ["saturn", "saturno"], left: 82, top: 68 },
] as const;

const FEATURE_CARDS = [
  {
    title: "Crisol",
    detail: "Combate entre Guardianes",
    image: "/media/site-art/destinos/destiny1/crisol.jpg",
  },
  {
    title: "Vanguardia",
    detail: "La Torre y sus Guardianes",
    image: "/media/site-art/destinos/destiny1/vanguardia.png",
  },
  {
    title: "Pruebas de Osiris",
    detail: "El Faro aguarda a los mejores equipos",
    image: "/media/site-art/destinos/destiny1/osiris.jpg",
  },
] as const;

function normalizeLocationTitle(title: string): string {
  return title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function createMapLocationEntry(location: (typeof DESTINY1_MAP_LOCATIONS)[number]): CatalogEntry {
  return {
    id: `destiny1-map-${location.id}`,
    sourceGame: "destiny1",
    category: "places",
    title: location.title,
    titleEn: location.title,
    summaryEs: location.summary,
    descriptionEn: null,
    descriptionEs: location.summary,
    flavorTextEn: null,
    flavorTextEs: null,
    imageUrl: location.artworkUrl,
    imageKind: "artwork",
    rarity: null,
    classType: null,
    itemType: null,
    iconUrl: null,
    sourceUrl: `https://www.destinypedia.com/${location.wiki}`,
  };
}

const DIRECTOR_ICONS = [
  { label: "Vanguardia", tone: "vanguard" },
  { label: "Crisol", tone: "crucible" },
  { label: "Gambito", tone: "gambit" },
  { label: "Leyendas", tone: "legends" },
  { label: "Temporada", tone: "season" },
] as const;

/**
 * Pan del Director (SPEC-UI 3.3): la carta se desplaza hacia el lado contrario
 * del cursor, hasta un 6 % del tamaño, interpolando 0.08 por fotograma
 * (arranca rápido y frena suave). Escribe --map-x / --map-y en píxeles.
 */
function useDirectorPan() {
  const canvasRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !window.matchMedia("(pointer: fine)").matches) return;
    const goal = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };
    let frame = 0;

    function step() {
      current.x += (goal.x - current.x) * 0.08;
      current.y += (goal.y - current.y) * 0.08;
      canvas!.style.setProperty("--map-x", `${current.x.toFixed(2)}px`);
      canvas!.style.setProperty("--map-y", `${current.y.toFixed(2)}px`);
      frame = Math.abs(goal.x - current.x) + Math.abs(goal.y - current.y) > 0.1
        ? window.requestAnimationFrame(step)
        : 0;
    }
    function wake() {
      if (!frame) frame = window.requestAnimationFrame(step);
    }
    function handleMove(event: PointerEvent) {
      const rect = canvas!.getBoundingClientRect();
      goal.x = (event.clientX - (rect.left + rect.width / 2)) * -0.06;
      goal.y = (event.clientY - (rect.top + rect.height / 2)) * -0.06;
      wake();
    }
    function handleLeave() {
      goal.x = 0;
      goal.y = 0;
      wake();
    }

    canvas.addEventListener("pointermove", handleMove);
    canvas.addEventListener("pointerleave", handleLeave);
    return () => {
      window.cancelAnimationFrame(frame);
      canvas.removeEventListener("pointermove", handleMove);
      canvas.removeEventListener("pointerleave", handleLeave);
    };
  }, []);

  return canvasRef;
}

export default function StellarMap({ game, onBack, onOpenLocation }: StellarMapProps) {
  const [locations, setLocations] = useState<CatalogEntry[]>([]);
  const [selected, setSelected] = useState<CatalogEntry | null>(null);
  const [selectedDestinationId, setSelectedDestinationId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Mapa de zona abierto a pantalla completa (índice dentro de los mapas del destino).
  const [zoneMapIndex, setZoneMapIndex] = useState<number | null>(null);
  const canvasRef = useDirectorPan();

  const destiny1LocationsWithFallbacks = game === "destiny1"
    ? [
      ...locations,
      ...DESTINY1_MAP_LOCATIONS
        .filter((destination) => !locations.some((location) =>
          getDestiny1MapLocation(`${location.title} ${location.titleEn}`)?.id === destination.id,
        ))
        .map(createMapLocationEntry),
    ]
    : locations;
  const uniqueDestiny1Locations = deduplicateDestinations(destiny1LocationsWithFallbacks);
  const mappedDestinations = DESTINY2_MAP_LOCATIONS.map((destination) => {
    const entry = locations.find((location) =>
      getDestiny2MapLocation(`${location.title} ${location.titleEn}`)?.id === destination.id,
    ) ?? null;
    const manifestArtworkUrl = entry?.imageKind === "artwork" && isBungieAsset(entry.imageUrl)
      ? entry.imageUrl
      : null;
    const iconUrl = entry?.iconUrl && isBungieAsset(entry.iconUrl)
      ? entry.iconUrl
      : entry?.imageKind === "icon" && isBungieAsset(entry.imageUrl) ? entry.imageUrl : null;
    const catalogEntry: CatalogEntry = entry ?? {
      id: `destination-${destination.id}`,
      sourceGame: "destiny2",
      category: "places",
      title: destination.title,
      titleEn: destination.title,
      summaryEs: destination.summary,
      descriptionEn: null,
      descriptionEs: null,
      flavorTextEn: null,
      flavorTextEs: null,
      imageUrl: null,
      imageKind: null,
      rarity: null,
      classType: null,
      itemType: null,
      iconUrl: null,
      sourceUrl: null,
    };
    return {
      ...destination,
      entry,
      catalogEntry,
      artworkUrl: destination.artworkUrl ?? manifestArtworkUrl,
      fallbackArtwork: destination.artworkUrl ? manifestArtworkUrl ?? iconUrl : iconUrl,
      iconUrl,
    };
  });
  const selectedMapDestination = mappedDestinations.find((item) => item.id === selectedDestinationId);
  const selectedIsCatalogEntry = selected ? locations.some(({ id }) => id === selected.id) : false;
  const zoneMaps = game === "destiny2" && selectedMapDestination
    ? getZoneMaps("destiny2", `${selectedMapDestination.title} ${selectedMapDestination.aliases.join(" ")}`)
    : selected
      ? getZoneMaps(game, `${selected.title} ${selected.titleEn}`)
      : [];
  const openZoneMap = zoneMapIndex !== null ? zoneMaps[zoneMapIndex] ?? null : null;

  // Al cambiar de zona o de juego se cierra el mapa abierto.
  useEffect(() => { setZoneMapIndex(null); }, [game, selectedDestinationId, selected?.id]);

  useEffect(() => {
    if (zoneMapIndex === null) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setZoneMapIndex(null); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [zoneMapIndex]);

  const zoneMapButtons = zoneMaps.length > 0 && (
    <div className="stellar-zone-maps">
      {zoneMaps.map((map, index) => (
        <button className="stellar-location-wiki-link stellar-zone-map-button" key={map.src} onClick={() => setZoneMapIndex(index)} type="button">
          {zoneMaps.length > 1 ? map.label.toUpperCase() : "VER MAPA DE LA ZONA"}
        </button>
      ))}
    </div>
  );
  const locationCards = game === "destiny2"
    ? mappedDestinations.map((destination) => ({
      id: destination.id,
      entry: destination.catalogEntry,
      title: destination.title,
      summary: destination.summary,
      era: destination.era,
      artwork: destination.artworkUrl,
      fallbackArtwork: destination.fallbackArtwork,
      icon: destination.iconUrl,
      gameLabel: destination.era === "actual" ? "DESTINY 2 · ACTUAL" : "DESTINY 2 · LEGADO",
    }))
    : uniqueDestiny1Locations.map((location) => ({
      id: location.id,
      entry: location,
      title: decodeHtmlEntities(location.title),
      summary: getDestinationDescription(location),
      era: null,
      artwork: getDestinationArtworkUrl(location)
        ?? (location.imageKind === "artwork" && isBungieAsset(location.imageUrl) ? location.imageUrl : null),
      fallbackArtwork: getDestinationArtworkUrl(location)
        ? location.imageKind === "artwork" && isBungieAsset(location.imageUrl) ? location.imageUrl : null
        : null,
      icon: null,
      gameLabel: location.sourceGame === "destiny1" ? "DESTINY" : "DESTINY 2",
    }));

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setSelected(null);
    setSelectedDestinationId(null);
    getCatalog("", 1, game, "places", controller.signal)
      .then(async (firstPage: CatalogPage) => {
        const pageCount = Math.ceil(firstPage.total / PAGE_SIZE);
        const remainingPages = await Promise.all(
          Array.from({ length: Math.max(0, pageCount - 1) }, (_, index) =>
            getCatalog("", index + 2, game, "places", controller.signal),
          ),
        );
        if (controller.signal.aborted) return;
        setLocations(
          [firstPage, ...remainingPages]
            .flatMap((page) => page.items)
            .filter((location) => !isDestinationActivity(location) && !isExcludedDestination(location)),
        );
      })
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === "AbortError") return;
        setError(reason instanceof Error ? reason.message : "No se pudieron cargar los destinos.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [game]);

  return (
    <section className="stellar-map-section" id="archivo">
      <button className="game-hub-back" onClick={onBack} type="button">VOLVER A {game === "destiny1" ? "DESTINY" : "DESTINY 2"}</button>
      <header className="stellar-map-heading">
        <span className="eyebrow">CARTOGRAFÍA DEL GUARDIÁN · {game === "destiny1" ? "DESTINY" : "DESTINY 2"}</span>
        <h2>Mapa estelar</h2>
        <p>
          {game === "destiny2"
            ? "Explora los mundos del sistema y selecciona un punto para ver su historia, imagen y ficha del catálogo."
            : "Selecciona un destino del mapa para consultar su imagen y abrir la ficha del lugar."}
        </p>
      </header>

      {error && <div className="state-panel error-panel" role="alert"><strong>No se pudo cargar el mapa</strong><p>{error}</p></div>}
      {loading && <ApiLoading compact message="Sincronizando destinos con el catálogo…" />}
      <>
          <div className="stellar-map-layout">
            <div
              aria-label="Mapa interactivo de destinos"
              className={`stellar-canvas stellar-canvas-chart${game === "destiny2" ? " stellar-canvas-destiny2" : " stellar-canvas-destiny1"}`}
              ref={canvasRef}
            >
              <span aria-hidden="true" className="stellar-ambient">
                <span className="stellar-ambient-stars" />
                <span className="stellar-ambient-stars stellar-ambient-stars-far" />
                <span className="stellar-ambient-orbit stellar-ambient-orbit-1" />
                <span className="stellar-ambient-orbit stellar-ambient-orbit-2" />
                <span className="stellar-ambient-orbit stellar-ambient-orbit-3" />
                <span className="stellar-ambient-sweep" />
                <span className="stellar-ambient-vignette" />
              </span>
              <div className="stellar-stage">
              {game === "destiny1" ? (
                <>
                  <img
                    alt="Carta estelar de Destiny con la Tierra, la Luna, Venus, Marte y el Arrecife"
                    className="stellar-chart-image"
                    loading="lazy"
                    src="/media/site-art/mapas/destiny1/solar-system-map.jpg"
                  />
                  <div className="stellar-chart-credit">
                    CARTA ESTELAR ORIGINAL DE DESTINY · BUNGIE
                    <a href="https://www.destinypedia.com/File:Destiny-solar-system-map.png" rel="noreferrer" target="_blank">
                      FUENTE
                    </a>
                  </div>
                  {CHART_HOTSPOTS.map((hotspot) => {
                    const location = locations.find((entry) => {
                      const title = ` ${normalizeLocationTitle(`${entry.title} ${entry.titleEn}`)} `;
                      return hotspot.aliases.some((alias) => title.includes(` ${normalizeLocationTitle(alias)} `));
                    });
                    const localLocation = hotspot.id
                      ? DESTINY1_MAP_LOCATIONS.find(({ id }) => id === hotspot.id)
                      : undefined;
                    const mapEntry = location ?? (localLocation ? createMapLocationEntry(localLocation) : null);
                    if (!mapEntry) return null;
                    return (
                      <button
                        aria-label={`Abrir ${hotspot.id === "cosmodrome" ? "el Cosmódromo de la Tierra" : hotspot.label}`}
                        aria-pressed={selected?.id === mapEntry.id}
                        className={`stellar-node stellar-chart-node${selected?.id === mapEntry.id ? " stellar-node-active" : ""}`}
                        key={hotspot.label}
                        onClick={() => setSelected(mapEntry)}
                        style={{ left: `${hotspot.left}%`, top: `${hotspot.top}%` }}
                        title={hotspot.label}
                        type="button"
                      >
                        <span aria-hidden="true" className="stellar-node-orbit" />
                        <span aria-hidden="true">✦</span>
                        <span aria-hidden="true" className="stellar-node-label">{hotspot.label}</span>
                      </button>
                    );
                  })}
                </>
              ) : (
                <>
                  <img
                    alt="Mapa de destinos de Destiny 2 con puntos interactivos"
                    className="stellar-chart-image"
                    src="/media/site-art/destinos/destiny2/d2%20mapa.jpg"
                  />
                  <div className="stellar-chart-credit">
                    MAPA DE DESTINOS DE DESTINY 2 · PUNTOS INTERACTIVOS
                  </div>
                  {mappedDestinations.map((destination) => {
                    if (!destination.showOnMap || destination.left === null || destination.top === null) return null;
                    return (
                      <button
                        aria-pressed={selectedDestinationId === destination.id}
                        className={`stellar-node stellar-destiny2-node${destination.era === "legado" ? " stellar-destiny2-node-legacy" : ""}${selectedDestinationId === destination.id ? " stellar-node-active" : ""}`}
                        key={destination.id}
                        onClick={() => {
                          setSelected(destination.catalogEntry);
                          setSelectedDestinationId(destination.id);
                        }}
                        style={{ left: `${destination.left}%`, top: `${destination.top}%` }}
                        title={destination.title}
                        aria-label={`${destination.title} · ${destination.era === "actual" ? "destino actual" : "destino del legado"}`}
                        type="button"
                      >
                        <span aria-hidden="true" className="stellar-node-orbit" />
                        <span aria-hidden="true">✦</span>
                        <span aria-hidden="true" className="stellar-node-label">{destination.title}</span>
                      </button>
                    );
                  })}
                </>
              )}
              </div>
              {game === "destiny1" ? (
                <div className="stellar-location-title" aria-hidden="true">
                  <strong>{selected ? decodeHtmlEntities(selected.title) : "Sistema solar"}</strong>
                  <span>{selected ? "Sistema solar · Galaxia de la Vía Láctea" : "Galaxia de la Vía Láctea, Grupo Local"}</span>
                </div>
              ) : (
                <>
                  {(["prev", "next"] as const).map((direction) => (
                    <button
                      aria-label={direction === "prev" ? "Destino anterior" : "Destino siguiente"}
                      className={`stellar-director-page stellar-director-page-${direction}`}
                      key={direction}
                      onClick={() => {
                        const onMap = mappedDestinations.filter((destination) => destination.showOnMap);
                        if (onMap.length === 0) return;
                        const index = onMap.findIndex((destination) => destination.id === selectedDestinationId);
                        const nextIndex = index === -1
                          ? 0
                          : (index + (direction === "next" ? 1 : -1) + onMap.length) % onMap.length;
                        setSelected(onMap[nextIndex].catalogEntry);
                        setSelectedDestinationId(onMap[nextIndex].id);
                      }}
                      type="button"
                    >
                      <span aria-hidden="true" />
                    </button>
                  ))}
                  <div className="stellar-director-icons" aria-hidden="true">
                    {DIRECTOR_ICONS.map((icon) => (
                      <span className={`stellar-director-icon stellar-director-icon-${icon.tone}`} key={icon.tone} title={icon.label} />
                    ))}
                  </div>
                </>
              )}
            </div>
            <aside className="stellar-location-panel" aria-live="polite">
              {game === "destiny2" && selectedMapDestination ? (
                <>
                  {selectedMapDestination.artworkUrl ? (
                    <img
                      alt={`Imagen de ${selectedMapDestination.title}`}
                      className="stellar-location-artwork"
                      loading="lazy"
                      onError={(event) => {
                        if (selectedMapDestination.fallbackArtwork
                          && event.currentTarget.getAttribute("src") !== selectedMapDestination.fallbackArtwork) {
                          event.currentTarget.src = selectedMapDestination.fallbackArtwork;
                          event.currentTarget.className = "stellar-location-icon stellar-location-icon-destination";
                        } else {
                          event.currentTarget.hidden = true;
                        }
                      }}
                      src={selectedMapDestination.artworkUrl}
                    />
                  ) : selectedMapDestination.iconUrl ? (
                    <img
                      alt=""
                      className="stellar-location-icon stellar-location-icon-destination"
                      loading="lazy"
                      onError={(event) => { event.currentTarget.hidden = true; }}
                      src={selectedMapDestination.iconUrl}
                    />
                  ) : (
                    <div aria-hidden="true" className="stellar-location-placeholder">✦</div>
                  )}
                  <span className="eyebrow">
                    {selectedMapDestination.era === "actual" ? "DESTINO ACTUAL" : "DESTINO DEL LEGADO"}
                  </span>
                  <h3>{selectedMapDestination.title}</h3>
                  <p>{selectedMapDestination.summary}</p>
                  <button
                    className="hero-cta"
                    onClick={() => onOpenLocation(selectedMapDestination.catalogEntry)}
                    type="button"
                  >
                    ABRIR FICHA
                  </button>
                  {zoneMapButtons}
                  {(selectedMapDestination.artworkUrl || selectedMapDestination.iconUrl) && (
                    <small className="stellar-image-credit">
                      {selectedMapDestination.artworkUrl?.startsWith("/media/site-art/destinos/destiny2/")
                        ? "IMAGEN LOCAL DEL DESTINO"
                        : "IMAGEN DEL MANIFIESTO · BUNGIE"}
                    </small>
                  )}
                </>
              ) : selected ? (
                <>
                  {(getDestinationArtworkUrl(selected) || (selected.imageKind === "artwork" && isBungieAsset(selected.imageUrl))) && (
                    <img
                      alt={`Imagen de ${decodeHtmlEntities(selected.title)}`}
                      className="stellar-location-artwork"
                      loading="lazy"
                      onError={(event) => {
                        const fallbackUrl = selected.imageKind === "artwork" && isBungieAsset(selected.imageUrl)
                          ? selected.imageUrl
                          : null;
                        if (fallbackUrl && event.currentTarget.getAttribute("src") !== fallbackUrl) {
                          event.currentTarget.src = fallbackUrl;
                        } else {
                          event.currentTarget.hidden = true;
                        }
                      }}
                      src={getDestinationArtworkUrl(selected) ?? selected.imageUrl ?? undefined}
                    />
                  )}
                  {game === "destiny2" && selected.imageKind === "icon" && isBungieAsset(selected.imageUrl) && (
                    <img
                      alt=""
                      className="stellar-location-icon"
                      loading="lazy"
                      onError={(event) => { event.currentTarget.hidden = true; }}
                      src={selected.imageUrl}
                    />
                  )}
                  <span className="eyebrow">DESTINO REGISTRADO</span>
                  <h3>{decodeHtmlEntities(selected.title)}</h3>
                  <p>{getDestinationDescription(selected) ?? decodeHtmlEntities(selected.descriptionEs ?? selected.descriptionEn ?? selected.summaryEs)}</p>
                  {selectedIsCatalogEntry && (
                    <button
                      className="hero-cta"
                      onClick={() => onOpenLocation(selected)}
                      type="button"
                    >
                      ABRIR FICHA
                    </button>
                  )}
                  {getDestinationLore(selected)?.sourceUrl && (
                    <a className="stellar-location-wiki-link" href={getDestinationLore(selected)?.sourceUrl} rel="noreferrer" target="_blank">
                      LEER SOBRE ESTA ZONA
                    </a>
                  )}
                  {zoneMapButtons}
                  {getDestinationArtworkUrl(selected) && (
                    <small className="stellar-image-credit">
                      {selected.sourceGame === "destiny2" ? "IMAGEN LOCAL DEL DESTINO" : "ARTE LOCAL DEL DESTINO"}
                    </small>
                  )}
                </>
              ) : game === "destiny2" ? (
                <>
                  <span className="eyebrow">EXPLORA EL SISTEMA</span>
                  <h3>Destinos de Destiny 2</h3>
                  <p>Selecciona un punto del mapa o una tarjeta para conocer el destino, su historia y las imágenes disponibles del manifiesto.</p>
                </>
              ) : (
                <>
                  <span className="eyebrow">SEÑAL DETECTADA</span>
                  <h3>Elige una localización</h3>
                  <p>El mapa reúne los destinos presentes en el manifiesto de Bungie para este juego.</p>
                </>
              )}
              <small>
                {game === "destiny2"
                  ? mappedDestinations.filter((destination) => destination.showOnMap).length
                  : uniqueDestiny1Locations.length} LOCALIZACIONES EN EL MAPA
              </small>
            </aside>
          </div>
          {game === "destiny2" && (
            <div className="stellar-map-legend" aria-label="Leyenda del mapa">
              <span><i aria-hidden="true" /> DESTINO ACTUAL</span>
              <span><i aria-hidden="true" /> DESTINO DEL LEGADO</span>
              <small>Los destinos del legado se consultan en las fichas inferiores.</small>
            </div>
          )}
          <div className={`stellar-location-grid${game === "destiny2" ? " stellar-location-grid-destiny2" : ""}`}>
            {locationCards.map((card) => {
              return (
                <button
                  aria-pressed={game === "destiny2"
                    ? selectedDestinationId === card.id
                    : selected?.id === card.id}
                  className={`stellar-location-card${game === "destiny2" ? " stellar-location-card-destiny2" : ""}${game === "destiny2" && !card.artwork ? " stellar-location-card-no-art" : ""}`}
                  key={card.id}
                  onClick={() => {
                    setSelected(card.entry);
                    setSelectedDestinationId(game === "destiny2" ? card.id : null);
                  }}
                  type="button"
                >
                  {card.artwork && (
                    <img
                      alt=""
                      className="stellar-location-card-artwork"
                      loading="lazy"
                      onError={(event) => {
                        if (card.fallbackArtwork && event.currentTarget.getAttribute("src") !== card.fallbackArtwork) {
                          event.currentTarget.src = card.fallbackArtwork;
                        } else {
                          event.currentTarget.hidden = true;
                        }
                      }}
                      src={card.artwork}
                    />
                  )}
                  {!card.artwork && card.icon && (
                    <img
                      alt=""
                      className="stellar-location-card-icon"
                      loading="lazy"
                      src={card.icon}
                    />
                  )}
                  <span>
                    <strong>{card.title}</strong>
                    <small>{card.gameLabel}</small>
                    {card.summary && <span className="stellar-location-card-summary">{card.summary}</span>}
                  </span>
                </button>
              );
            })}
          </div>
          {game === "destiny1" && (
            <section className="stellar-feature-section" aria-labelledby="stellar-feature-title">
              <div className="stellar-feature-heading">
                <span className="eyebrow">ACTIVIDADES · SIN MARCADOR EN LA CARTA</span>
                <h3 id="stellar-feature-title">La vida en la Torre</h3>
              </div>
              <div className="stellar-feature-grid">
                {FEATURE_CARDS.map((card) => (
                  <article className="stellar-feature-card" key={card.title}>
                    <img alt="" loading="lazy" src={card.image} />
                    <div>
                      <strong>{card.title}</strong>
                      <span>{card.detail}</span>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </>
        {openZoneMap && (
          <ModalLayer>
          <div
            aria-label={openZoneMap.label}
            aria-modal="true"
            className="activity-modal zone-map-modal"
            onMouseDown={() => setZoneMapIndex(null)}
            role="dialog"
          >
            <figure className="zone-map-figure" onMouseDown={(event) => event.stopPropagation()}>
              <button aria-label="Cerrar el mapa" className="activity-panel-close" onClick={() => setZoneMapIndex(null)} type="button">×</button>
              <img alt={openZoneMap.label} src={openZoneMap.src} />
              <figcaption>{openZoneMap.label}</figcaption>
            </figure>
          </div>
          </ModalLayer>
        )}
      </section>
  );
}
