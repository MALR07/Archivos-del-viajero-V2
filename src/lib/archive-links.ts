import { CHARACTERS } from "../data/characters";
import { getCatalog, getLore } from "./api";
import { pathForCatalog, pathForCharacters, pathForEnemies } from "./routes";
import type { CatalogEntry, LoreEntry } from "../types/lore";

/**
 * Conexiones entre secciones: detecta personajes y enemigos nombrados en un texto
 * y busca lo relacionado en la Historia, el Grimorio/relatos y el catálogo (armas, objetos).
 * Lo usa RelatedLinks («Conectado con») en Historia, Enemigos, Personajes, lectores y fichas.
 */

export type RelatedKind = "history" | "character" | "enemy" | "lore" | "catalog";

export interface RelatedItem {
  kind: RelatedKind;
  id: string;
  label: string;
  detail?: string;
  image?: string | null;
  path: string;
}

export interface RelatedSubject {
  /** Nombres (mejor en inglés, el primero el más corto/claro) con los que buscar en el archivo. */
  names: string[];
  /** Texto del que sacar los personajes y enemigos que se nombran. */
  text?: string;
  /** Lo que se está viendo, para no enlazarse a sí mismo. */
  self?: { kind: RelatedKind; id: string };
}

interface EnemyLite {
  id: string;
  name: string;
  nameEs?: string;
  rank: string;
  antagonist?: boolean;
  image?: string;
}

interface HistoryLite {
  chapters: Array<{
    id: string;
    title: string;
    titleEs?: string;
    image?: string;
    events: Array<{ text: string; textEs?: string }>;
  }>;
}

interface Entity {
  kind: "character" | "enemy";
  id: string;
  label: string;
  detail: string;
  image?: string | null;
  path: string;
  /** Nombre corto en inglés para buscar en el archivo. */
  searchName: string;
  priority: number;
}

let enemiesPromise: Promise<EnemyLite[]> | null = null;
let historyPromise: Promise<HistoryLite["chapters"]> | null = null;
let indexPromise: Promise<{ keys: Array<[string, Entity]> }> | null = null;

function loadEnemies(): Promise<EnemyLite[]> {
  enemiesPromise ??= fetch("/data/enemies.json")
    .then((response) => response.json() as Promise<{ enemies: EnemyLite[] }>)
    .then((data) => data.enemies)
    .catch((): EnemyLite[] => { enemiesPromise = null; return []; });
  return enemiesPromise;
}

function loadHistory(): Promise<HistoryLite["chapters"]> {
  historyPromise ??= fetch("/data/history.json")
    .then((response) => response.json() as Promise<HistoryLite>)
    .then((data) => data.chapters)
    .catch((): HistoryLite["chapters"] => { historyPromise = null; return []; });
  return historyPromise;
}

export function normalizeForMatch(value: string): string {
  return ` ${value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("en")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
}

/** «Oryx, the Taken King» → «Oryx»; «Atheon, Time's Conflux» → «Atheon». */
export function shortEnemyName(name: string): string {
  return name.split(",")[0].trim();
}

const ENEMY_RANK_LABEL: Record<string, string> = {
  race: "Especie",
  raid: "Jefe de incursión",
  dungeon: "Jefe de mazmorra",
  boss: "Jefe",
  named: "Con nombre",
  unit: "Enemigo",
};

// Palabras que no sirven para reconocer a nadie aunque sean el nombre corto de algo.
const STOP_KEYS = new Set([" the ", " guardian ", " ghost ", " traveler ", " light ", " darkness ", " hive ", " vex ", " cabal ", " fallen ", " taken "]);

function buildIndex(): Promise<{ keys: Array<[string, Entity]> }> {
  indexPromise ??= loadEnemies().then((enemies) => {
    const byKey = new Map<string, Entity>();
    const add = (name: string, entity: Entity) => {
      const key = normalizeForMatch(name);
      if (key.trim().length < 3 || STOP_KEYS.has(key)) return;
      const current = byKey.get(key);
      if (!current || entity.priority > current.priority) byKey.set(key, entity);
    };

    for (const profile of CHARACTERS) {
      const names = [profile.name, ...profile.aliases];
      const searchName = [...profile.aliases].sort((a, b) => a.length - b.length)[0] ?? profile.name;
      const entity: Entity = {
        kind: "character",
        id: profile.id,
        label: profile.name,
        detail: profile.role,
        image: profile.image ?? null,
        path: pathForCharacters("all", profile.id),
        searchName,
        priority: 3,
      };
      for (const name of names) add(name, entity);
    }

    // Solo los enemigos con nombre propio (antagonistas y jefes), no las unidades genéricas.
    for (const enemy of enemies) {
      if (!enemy.antagonist && enemy.rank !== "raid" && enemy.rank !== "dungeon") continue;
      const entity: Entity = {
        kind: "enemy",
        id: enemy.id,
        label: enemy.nameEs ?? enemy.name,
        detail: enemy.antagonist ? "Antagonista" : ENEMY_RANK_LABEL[enemy.rank] ?? "Enemigo",
        image: enemy.image ?? null,
        path: pathForEnemies("all", enemy.id),
        searchName: shortEnemyName(enemy.name),
        priority: enemy.antagonist ? 2 : 1,
      };
      add(enemy.name, entity);
      if (enemy.nameEs) add(enemy.nameEs, entity);
      add(shortEnemyName(enemy.name), entity);
    }
    return { keys: [...byKey.entries()].sort((a, b) => b[0].length - a[0].length) };
  });
  return indexPromise;
}

async function detectEntities(text: string): Promise<Entity[]> {
  const { keys } = await buildIndex();
  const haystack = normalizeForMatch(text);
  const found = new Map<string, Entity>();
  for (const [key, entity] of keys) {
    if (found.has(`${entity.kind}:${entity.id}`)) continue;
    if (haystack.includes(key)) found.set(`${entity.kind}:${entity.id}`, entity);
  }
  return [...found.values()].sort((a, b) => b.priority - a.priority);
}

function lorePath(entry: { id: string; sourceGame: "destiny1" | "destiny2" }): string {
  return `/${entry.sourceGame === "destiny1" ? "destiny/grimorio" : "destiny2/relatos"}/carta/${entry.id}`;
}

export interface RelatedResult {
  history: RelatedItem[];
  characters: RelatedItem[];
  enemies: RelatedItem[];
  lore: RelatedItem[];
  catalog: RelatedItem[];
}

export async function findRelated(subject: RelatedSubject, signal: AbortSignal): Promise<RelatedResult> {
  const isSelf = (kind: RelatedKind, id: string) => subject.self?.kind === kind && subject.self.id === id;
  const entities = (await detectEntities(`${subject.names.join(" · ")} · ${subject.text ?? ""}`))
    .filter((entity) => !isSelf(entity.kind, entity.id));
  // Si no se da un nombre, se busca por el personaje o enemigo más importante del texto.
  const searchName = subject.names.find((name) => name.trim().length >= 3) ?? entities[0]?.searchName ?? null;
  const historyNames = [searchName, ...entities.slice(0, 3).map((entity) => entity.searchName)]
    .filter((name): name is string => Boolean(name))
    .map(normalizeForMatch);

  const [chapters, lore, catalog] = await Promise.all([
    subject.self?.kind === "history" ? Promise.resolve<HistoryLite["chapters"]>([]) : loadHistory(),
    searchName
      ? getLore(searchName, 1, false, "all", signal).then((page) => page.items).catch((): LoreEntry[] => [])
      : Promise.resolve<LoreEntry[]>([]),
    searchName
      ? getCatalog(searchName, 1, "all", "all", signal).then((page) => page.items).catch((): CatalogEntry[] => [])
      : Promise.resolve<CatalogEntry[]>([]),
  ]);

  const history = chapters
    .map((chapter) => {
      const text = normalizeForMatch(`${chapter.title} ${chapter.events.map((event) => event.text).join(" ")}`);
      const hits = historyNames.reduce((count, name) => count + (text.includes(name) ? 1 : 0), 0);
      return { chapter, hits };
    })
    .filter(({ hits }) => hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 6)
    .map(({ chapter }): RelatedItem => ({
      kind: "history",
      id: chapter.id,
      label: chapter.titleEs ?? chapter.title,
      detail: "Capítulo de la Historia",
      image: chapter.image ?? null,
      path: `/cronicas/historia/${chapter.id}`,
    }));

  const toItem = (entity: Entity): RelatedItem => ({
    kind: entity.kind, id: entity.id, label: entity.label, detail: entity.detail, image: entity.image, path: entity.path,
  });

  return {
    history,
    characters: entities.filter((entity) => entity.kind === "character").slice(0, 8).map(toItem),
    enemies: entities.filter((entity) => entity.kind === "enemy").slice(0, 8).map(toItem),
    lore: lore
      .filter((entry) => !isSelf("lore", entry.id))
      .slice(0, 8)
      .map((entry): RelatedItem => ({
        kind: "lore",
        id: entry.id,
        label: entry.title,
        detail: entry.sourceGame === "destiny1" ? "Carta del Grimorio" : "Relato de Destiny 2",
        image: entry.imageUrl,
        path: lorePath(entry),
      })),
    catalog: catalog
      .filter((entry) => !isSelf("catalog", entry.id) && entry.category !== "characters")
      .slice(0, 8)
      .map((entry): RelatedItem => ({
        kind: "catalog",
        id: entry.id,
        label: entry.title,
        detail: [entry.itemType, entry.sourceGame === "destiny1" ? "Destiny" : "Destiny 2"].filter(Boolean).join(" · "),
        image: entry.iconUrl ?? entry.imageUrl,
        path: `${pathForCatalog(entry.sourceGame, entry.category)}/${entry.id}`,
      })),
  };
}
