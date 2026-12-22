import type { CatalogCategory, CatalogEntry, CatalogPage } from "../types/lore";
import ApiLoading from "./ApiLoading";
import CatalogCard from "./CatalogCard";
import EquipmentTile from "./EquipmentTile";

type CollectionsGame = "all" | "destiny1" | "destiny2";

export interface CollectionPreset {
  id: string;
  label: string;
  category: CatalogCategory;
  /** Términos de item_type separados por «|» (en español e inglés). */
  itemType?: string;
  group: "Equipo" | "Cosméticos" | "Universo";
  /** Icono oficial de los menús de Destiny 2 (DestinyPresentationNodeDefinition), en bungie.net. */
  icon: string;
  /** El original es dorado/a color: se pasa a blanco para que case con el resto. */
  tinted?: boolean;
}

const ICONS = "https://www.bungie.net/common/destiny2_content/icons/";

/** Iconos de las pestañas de Colecciones del juego (blancos y planos, 80 px). */
export const COLLECTION_PRESETS: CollectionPreset[] = [
  { id: "all", label: "Todo", category: "all", group: "Equipo", icon: `${ICONS}DestinyPresentationNodeDefinition_cd1c756720046ac6eded22b9a3d8c1bd.png`, tinted: true }, // Equipamiento
  { id: "weapons", label: "Armas", category: "weapons", group: "Equipo", icon: `${ICONS}9651e009b733738f2677775df9ab7edb.png` },
  { id: "armor", label: "Armaduras", category: "armor", group: "Equipo", icon: `${ICONS}b13b34ec9946d36c1d108183e2a0b85a.png` },
  { id: "ghosts", label: "Espectros", category: "objects", itemType: "Espectro|Ghost", group: "Cosméticos", icon: `${ICONS}609656dd7584efe1d2406be18131102f.png` },
  { id: "sparrows", label: "Colibríes", category: "objects", itemType: "Colibrí|Sparrow|Vehículo|Vehicle", group: "Cosméticos", icon: `${ICONS}345a1b213a93b83899702d1b3153ab74.png` },
  { id: "ships", label: "Naves", category: "objects", itemType: "Nave|Ship", group: "Cosméticos", icon: `${ICONS}755a57613f4cf5cab17a97aff8901bdf.png` },
  { id: "emblems", label: "Emblemas", category: "objects", itemType: "Emblema|Emblem", group: "Cosméticos", icon: `${ICONS}27253367a873629b8448c0731efcad8d.png` },
  { id: "shaders", label: "Shaders", category: "objects", itemType: "Shader|Sombread", group: "Cosméticos", icon: `${ICONS}7fc4d876228d7ce0ea898139786f9b9f.png` },
  { id: "objects", label: "Objetos con lore", category: "objects", group: "Universo", icon: `${ICONS}20f0a8628f9ad2d60bfe5e6324ee6cfe.png` }, // Historias
  { id: "characters", label: "Personajes", category: "characters", group: "Universo", icon: `${ICONS}4596633aed85481b281a33c5e028cb32.png` }, // Vanguardia
  { id: "places", label: "Lugares", category: "places", group: "Universo", icon: `${ICONS}d1fd432ecde5717ea6c87953015d766d.png`, tinted: true }, // Destinos
  { id: "species", label: "Pueblos y clases", category: "species", group: "Universo", icon: `${ICONS}3f346570e2fc5689b4d0124cfb021aae.png` }, // Clases
  { id: "factions", label: "Facciones", category: "factions", group: "Universo", icon: `${ICONS}0bf014fb2cc0e548da0e0c8af4d38b54.png` }, // Medallas
];

function PresetIcon({ preset }: { preset: CollectionPreset }) {
  return <img alt="" className={`collections-icon${preset.tinted ? " collections-icon-tinted" : ""}`} loading="lazy" src={preset.icon} />;
}

const RARITIES = ["Excepcional", "Leyenda", "Peculiar", "Poco común", "Común"];
const CLASSES: ReadonlyArray<readonly [string, string]> = [["all", "Todas las clases"], ["0", "Titán"], ["1", "Cazador"], ["2", "Hechicero"]];
/** Munición, como las subpestañas de Armas en las Colecciones del juego (con sus iconos). */
const AMMO: ReadonlyArray<readonly [string, string, string | null]> = [
  ["", "Todas", null],
  ["1", "Principales", `${ICONS}99f3733354862047493d8550e46a45ec.png`],
  ["2", "Especiales", `${ICONS}d920203c4fd4571ae7f39eb5249eaecb.png`],
  ["3", "Pesadas", `${ICONS}78ef0e2b281de7b60c48920223e0f9b1.png`],
];
const GAMES: ReadonlyArray<readonly [CollectionsGame, string]> = [["all", "Destiny 1 + 2"], ["destiny1", "Destiny"], ["destiny2", "Destiny 2"]];

interface CollectionsViewProps {
  game: CollectionsGame;
  presetId: string;
  rarity: string;
  classType: string;
  /** "" todas, "1" principal, "2" especial, "3" pesada (solo en Armas). */
  ammo: string;
  searchInput: string;
  loading: boolean;
  error: string | null;
  result: CatalogPage | null;
  page: number;
  onGame: (game: CollectionsGame) => void;
  onPreset: (preset: CollectionPreset) => void;
  onRarity: (rarity: string) => void;
  onClassType: (classType: string) => void;
  onAmmo: (ammo: string) => void;
  onSearch: (value: string) => void;
  onPage: (page: number) => void;
  onSelect: (entry: CatalogEntry) => void;
}

/**
 * Archivo del universo con la disposición de las Colecciones de D2:
 * pestañas cuadradas de icono arriba, título «COLECCIONES / ARMAS», lista de
 * filtros a la izquierda (filas de 64px) y rejilla de filas icono + nombre.
 */
export default function CollectionsView(props: CollectionsViewProps) {
  const preset = COLLECTION_PRESETS.find((item) => item.id === props.presetId) ?? COLLECTION_PRESETS[0];
  const isEquipment = ["all", "weapons", "armor", "objects"].includes(preset.category);
  const items = props.result?.items ?? [];

  return (
    <div className="collections">
      <header className="collections-head">
        <span className="collections-head-icon" aria-hidden="true"><PresetIcon preset={preset} /></span>
        <div>
          <h3>Colecciones</h3>
          <span>{preset.label}</span>
        </div>
        <span className="collections-count">
          {props.loading ? "…" : `${(props.result?.total ?? 0).toLocaleString("es-ES")} registros`}
        </span>
      </header>

      <nav className="collections-tabs" aria-label="Colecciones">
        {COLLECTION_PRESETS.map((item, index) => (
          <button
            aria-label={item.label}
            aria-pressed={item.id === preset.id}
            className={`collections-tab${item.id === preset.id ? " collections-tab-active" : ""}${index > 0 && COLLECTION_PRESETS[index - 1].group !== item.group ? " collections-tab-group" : ""}`}
            key={item.id}
            onClick={() => props.onPreset(item)}
            title={item.label}
            type="button"
          >
            <PresetIcon preset={item} />
          </button>
        ))}
      </nav>

      <div className="collections-body">
        <aside className="collections-side" aria-label="Filtros">
          <label className="search-field collections-search">
            <span className="search-icon" aria-hidden="true">⌕</span>
            <span className="visually-hidden">Buscar en la colección</span>
            <input
              onChange={(event) => props.onSearch(event.target.value)}
              placeholder={`Buscar en ${preset.label.toLocaleLowerCase("es")}…`}
              type="search"
              value={props.searchInput}
            />
          </label>
          <span className="collections-side-label">Juego</span>
          {GAMES.map(([value, label]) => (
            <button
              aria-pressed={props.game === value}
              className={`collections-row${props.game === value ? " collections-row-active" : ""}`}
              key={value}
              onClick={() => props.onGame(value)}
              type="button"
            >
              {label}
            </button>
          ))}
          {preset.category === "weapons" && (
            <>
              <span className="collections-side-label">Munición</span>
              {AMMO.map(([value, label, icon]) => (
                <button
                  aria-pressed={props.ammo === value}
                  className={`collections-row collections-row-ammo${props.ammo === value ? " collections-row-active" : ""}`}
                  key={value || "all"}
                  onClick={() => props.onAmmo(value)}
                  type="button"
                >
                  {icon && <img alt="" aria-hidden="true" className="collections-ammo-icon" loading="lazy" src={icon} />}
                  {label}
                </button>
              ))}
            </>
          )}
          {isEquipment && (
            <>
              <span className="collections-side-label">Rareza</span>
              <button
                aria-pressed={!props.rarity}
                className={`collections-row${!props.rarity ? " collections-row-active" : ""}`}
                onClick={() => props.onRarity("")}
                type="button"
              >
                Todas
              </button>
              {RARITIES.map((rarity) => (
                <button
                  aria-pressed={props.rarity === rarity}
                  className={`collections-row collections-row-tier-${rarity.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/\s+/g, "-")}${props.rarity === rarity ? " collections-row-active" : ""}`}
                  key={rarity}
                  onClick={() => props.onRarity(rarity)}
                  type="button"
                >
                  {rarity}
                </button>
              ))}
            </>
          )}
          {(preset.category === "armor" || preset.category === "all") && (
            <>
              <span className="collections-side-label">Clase</span>
              {CLASSES.map(([value, label]) => (
                <button
                  aria-pressed={props.classType === value}
                  className={`collections-row${props.classType === value ? " collections-row-active" : ""}`}
                  key={value}
                  onClick={() => props.onClassType(value)}
                  type="button"
                >
                  {label}
                </button>
              ))}
            </>
          )}
        </aside>

        <div className="collections-main">
          {props.error ? (
            <div className="state-panel error-panel" role="alert">
              <span className="state-symbol">!</span>
              <div>
                <strong>No se pudo acceder al archivo</strong>
                <p>{props.error}</p>
              </div>
            </div>
          ) : props.loading && items.length === 0 ? (
            <ApiLoading compact message="Abriendo la colección…" />
          ) : items.length === 0 ? (
            <div className="state-panel">
              <span className="state-symbol">⌕</span>
              <div>
                <strong>Esta colección está vacía</strong>
                <p>Prueba con otro filtro. Si es una colección nueva (naves, colibríes…), reinicia Docker para resincronizar el catálogo.</p>
              </div>
            </div>
          ) : (
            <div aria-busy={props.loading} className={`equipment-grid collections-grid${props.loading ? " collections-grid-loading" : ""}`}>
              {items.map((entry) => (
                entry.category === "weapons" || entry.category === "armor" || entry.category === "objects"
                  ? <EquipmentTile entry={entry} key={entry.id} onSelect={props.onSelect} />
                  : <CatalogCard entry={entry} key={entry.id} onSelect={props.onSelect} />
              ))}
            </div>
          )}
          <div className="pagination collections-pagination">
            <button disabled={props.page <= 1 || props.loading} onClick={() => props.onPage(props.page - 1)} type="button">
              ANTERIOR
            </button>
            <span>PÁGINA {props.page}</span>
            <button disabled={!props.result?.hasMore || props.loading} onClick={() => props.onPage(props.page + 1)} type="button">
              SIGUIENTE
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
