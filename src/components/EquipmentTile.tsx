import { decodeHtmlEntities } from "../lib/text";
import { followInternalLink } from "../lib/navigation";
import { rarityTier } from "../lib/rarity";
import { pathForCatalog } from "../lib/routes";
import type { CatalogEntry } from "../types/lore";

const CLASS_NAMES: Record<number, string> = {
  0: "TITÁN",
  1: "CAZADOR",
  2: "HECHICERO",
  3: "TODAS LAS CLASES",
};

interface EquipmentTileProps {
  entry: CatalogEntry;
  onSelect: (entry: CatalogEntry) => void;
}

const TOOLTIP_MARGIN = 12;

/**
 * La ficha sale a la derecha de la casilla, como en el juego; si no cabe, a la izquierda
 * (o donde haya más sitio). En vertical va centrada en la casilla, pero se desplaza lo
 * justo para no salirse por arriba ni por abajo de la pantalla.
 */
function placeTooltip(event: { currentTarget: HTMLAnchorElement }) {
  const tile = event.currentTarget;
  const tooltip = tile.querySelector<HTMLElement>(".equipment-tooltip");
  const width = tooltip?.offsetWidth ?? 460;
  const height = tooltip?.offsetHeight ?? 0;
  const rect = tile.getBoundingClientRect();
  const roomRight = window.innerWidth - rect.right - TOOLTIP_MARGIN;
  const roomLeft = rect.left - TOOLTIP_MARGIN;
  tile.dataset.tooltipSide = width + TOOLTIP_MARGIN <= roomRight || roomRight >= roomLeft ? "right" : "left";

  const viewport = window.innerHeight;
  const centeredTop = rect.top + rect.height / 2 - height / 2;
  const maxTop = Math.max(TOOLTIP_MARGIN, viewport - height - TOOLTIP_MARGIN);
  const top = Math.min(Math.max(centeredTop, TOOLTIP_MARGIN), maxTop);
  tile.style.setProperty("--tooltip-shift", `${Math.round(top - centeredTop)}px`);
}

export default function EquipmentTile({ entry, onSelect }: EquipmentTileProps) {
  const imageUrl = entry.iconUrl ?? entry.imageUrl;
  const legacyRarity = entry.rarity?.toLocaleLowerCase("es")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/\s+/g, "-") ?? "unknown";
  const tier = rarityTier(entry.rarity);
  const title = decodeHtmlEntities(entry.title);
  const flavor = entry.flavorTextEs ?? entry.flavorTextEn;
  const typeLabel = entry.itemType ?? (entry.category === "weapons" ? "Arma" : "Equipo");
  const classLabel = entry.classType != null && entry.classType < 3 ? CLASS_NAMES[entry.classType] : null;

  return (
    <a
      aria-label={`${entry.title}${entry.rarity ? `, ${entry.rarity}` : ""}${entry.classType != null ? `, ${CLASS_NAMES[entry.classType]}` : ""}`}
      className={`equipment-tile rarity-${legacyRarity} tier-${tier}`}
      data-game={entry.sourceGame}
      href={`${pathForCatalog(entry.sourceGame, entry.category)}/${entry.id}`}
      onClick={(event) => followInternalLink(event, () => onSelect(entry))}
      onFocus={placeTooltip}
      onMouseEnter={placeTooltip}
    >
      <span className="equipment-tile-icon">
        {imageUrl && (
          <img
            alt=""
            loading="lazy"
            onError={(event) => { event.currentTarget.hidden = true; }}
            src={imageUrl}
          />
        )}
        {/* Marca de temporada encima del icono, como en el juego (PNG transparente del mismo tamaño). */}
        {imageUrl && entry.watermarkUrl && (
          <img
            alt=""
            className="equipment-tile-watermark"
            loading="lazy"
            onError={(event) => { event.currentTarget.hidden = true; }}
            src={entry.watermarkUrl}
          />
        )}
        <span aria-hidden="true" className="equipment-tile-shine" />
      </span>
      <span className="equipment-tile-name">{title}</span>
      <span className="equipment-tile-meta">
        {entry.rarity ?? entry.itemType ?? (entry.category === "weapons" ? "ARMA" : "EQUIPO")}
        {classLabel ? ` · ${classLabel}` : ""}
      </span>
      <span aria-hidden="true" className="equipment-tooltip">
        <span className="equipment-tooltip-head">
          <strong>{title}</strong>
          <span className="equipment-tooltip-type">{typeLabel}</span>
          {entry.rarity && <span className="equipment-tooltip-rarity">{entry.rarity}</span>}
        </span>
        <span className="equipment-tooltip-body">
          {classLabel && <span className="equipment-tooltip-class">Requiere {classLabel.toLocaleLowerCase("es")}</span>}
          {flavor && <span className="equipment-tooltip-flavor">{decodeHtmlEntities(flavor)}</span>}
        </span>
        <span className="equipment-tooltip-hint">Detalles</span>
      </span>
    </a>
  );
}
