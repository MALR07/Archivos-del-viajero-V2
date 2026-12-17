import type { ReactNode } from "react";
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
  icon: ReactNode;
}

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

export const COLLECTION_PRESETS: CollectionPreset[] = [
  { id: "all", label: "Todo", category: "all", group: "Equipo", icon: <path {...stroke} d="M8 8h12v12H8zM28 8h12v12H28zM8 28h12v12H8zM28 28h12v12H28z" /> },
  { id: "weapons", label: "Armas", category: "weapons", group: "Equipo", icon: <path {...stroke} d="M6 30h24l6-6h6v6l-6 4H18l-3 6H9l2-6H6z" /> },
  { id: "armor", label: "Armaduras", category: "armor", group: "Equipo", icon: <path {...stroke} d="M12 10l12-4 12 4v10c0 10-6 17-12 20-6-3-12-10-12-20z M18 18h12" /> },
  { id: "ghosts", label: "Espectros", category: "objects", itemType: "Espectro|Ghost", group: "Cosméticos", icon: <path {...stroke} d="M24 8l8 8-4 4h-8l-4-4zM40 24l-8 8-4-4v-8l4-4zM24 40l-8-8 4-4h8l4 4zM8 24l8-8 4 4v8l-4 4z" /> },
  { id: "sparrows", label: "Colibríes", category: "objects", itemType: "Colibrí|Sparrow|Vehículo|Vehicle", group: "Cosméticos", icon: <path {...stroke} d="M6 28l10-8h16l10 8-6 4H12z M16 20l4-6h8l4 6" /> },
  { id: "ships", label: "Naves", category: "objects", itemType: "Nave|Ship", group: "Cosméticos", icon: <path {...stroke} d="M24 6l6 18 12 8-12 2-6 8-6-8-12-2 12-8z" /> },
  { id: "emblems", label: "Emblemas", category: "objects", itemType: "Emblema|Emblem", group: "Cosméticos", icon: <path {...stroke} d="M6 14h36v20H6z M12 20h10v8H12z M26 22h12 M26 27h8" /> },
  { id: "shaders", label: "Shaders", category: "objects", itemType: "Shader|Sombread", group: "Cosméticos", icon: <path {...stroke} d="M14 8h20l4 10-14 22L10 18z M10 18h28" /> },
  { id: "objects", label: "Objetos con lore", category: "objects", group: "Universo", icon: <path {...stroke} d="M24 6l16 9v18l-16 9-16-9V15z M8 15l16 9 16-9 M24 24v18" /> },
  { id: "characters", label: "Personajes", category: "characters", group: "Universo", icon: <path {...stroke} d="M24 8a7 7 0 1 1 0 14a7 7 0 1 1 0-14z M10 40c2-9 8-13 14-13s12 4 14 13" /> },
  { id: "places", label: "Lugares", category: "places", group: "Universo", icon: <path {...stroke} d="M24 42s-12-12-12-22a12 12 0 0 1 24 0c0 10-12 22-12 22z M24 16a4 4 0 1 1 0 8a4 4 0 1 1 0-8z" /> },
  { id: "species", label: "Pueblos y clases", category: "species", group: "Universo", icon: <path {...stroke} d="M24 6l18 32H6z M24 18l8 14H16z" /> },
  { id: "factions", label: "Facciones", category: "factions", group: "Universo", icon: <path {...stroke} d="M14 6v36 M14 8h22l-5 7 5 7H14" /> },
];

const RARITIES = ["Excepcional", "Leyenda", "Peculiar", "Poco común", "Común"];
const CLASSES: ReadonlyArray<readonly [string, string]> = [["all", "Todas las clases"], ["0", "Titán"], ["1", "Cazador"], ["2", "Hechicero"]];
const GAMES: ReadonlyArray<readonly [CollectionsGame, string]> = [["all", "Destiny 1 + 2"], ["destiny1", "Destiny"], ["destiny2", "Destiny 2"]];

interface CollectionsViewProps {
  game: CollectionsGame;
  presetId: string;
  rarity: string;
  classType: string;
  searchInput: string;
  loading: boolean;
  error: string | null;
  result: CatalogPage | null;
  page: number;
  onGame: (game: CollectionsGame) => void;
  onPreset: (preset: CollectionPreset) => void;
  onRarity: (rarity: string) => void;
  onClassType: (classType: string) => void;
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
        <span className="collections-head-icon" aria-hidden="true"><svg viewBox="0 0 48 48">{preset.icon}</svg></span>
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
            <svg aria-hidden="true" viewBox="0 0 48 48">{item.icon}</svg>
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
