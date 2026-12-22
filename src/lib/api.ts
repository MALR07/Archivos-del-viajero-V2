import type {
  CatalogCategory,
  CatalogEntry,
  CatalogPage,
  LoreEntry,
  LoreGroup,
  LoreGroupType,
  LorePage,
  LoreReference,
} from "../types/lore";
import { stripStringVariables } from "./text";

async function readJson<T>(response: Response): Promise<T> {
  const text = await response.text();
  let body: T & { error?: string };
  try {
    body = JSON.parse(text) as T & { error?: string };
  } catch {
    // La API devolvió HTML (index.html) en vez de JSON: las funciones de Netlify
    // no están sirviendo /api (web abierta en :5173 o Netlify aún arrancando).
    throw new Error(
      text.trimStart().startsWith("<")
        ? `La API devolvió una página en vez de datos (HTTP ${response.status}). Revisa que las funciones de Netlify estén activas.`
        : `Respuesta no válida del servidor (HTTP ${response.status}).`,
    );
  }
  if (!response.ok) {
    throw new Error(body.error ?? `Error de servidor (${response.status})`);
  }
  return body;
}

export async function getLore(
  search: string,
  page: number,
  withVideos: boolean,
  game: "all" | "destiny1" | "destiny2",
  signal?: AbortSignal,
  groupId?: string | null,
): Promise<LorePage> {
  const params = new URLSearchParams({
    q: search,
    page: String(page),
    videos: String(withVideos),
    game,
  });
  if (groupId) params.set("group", groupId);
  const response = await fetch(`/api/lore?${params}`, { signal });
  return readJson<LorePage>(response);
}

export async function getLoreGroups(
  type: LoreGroupType,
  search: string,
  signal?: AbortSignal,
): Promise<LoreGroup[]> {
  const params = new URLSearchParams({ type, q: search });
  const response = await fetch(`/api/lore-groups?${params}`, { signal });
  const body = await readJson<{ items: LoreGroup[] }>(response);
  return body.items;
}

export async function getCatalog(
  search: string,
  page: number,
  game: "all" | "destiny1" | "destiny2",
  category: CatalogCategory,
  signal?: AbortSignal,
  filters?: { releaseSlug?: string; rarity?: string; classType?: number | null; source?: string; itemType?: string; ammo?: string },
): Promise<CatalogPage> {
  const params = new URLSearchParams({
    q: search,
    page: String(page),
    game,
    category,
  });
  if (filters?.releaseSlug) params.set("release", filters.releaseSlug);
  if (filters?.rarity) params.set("rarity", filters.rarity);
  if (filters?.classType != null) params.set("classType", String(filters.classType));
  if (filters?.source) params.set("source", filters.source);
  if (filters?.itemType) params.set("type", filters.itemType);
  if (filters?.ammo) params.set("ammo", filters.ammo);
  const response = await fetch(`/api/catalog?${params}`, { signal });
  return cleanCatalogPage(await readJson<CatalogPage>(response));
}

/** Quita las variables de perfil («{var:…}») de los textos de Bungie. */
function cleanCatalogPage(page: CatalogPage): CatalogPage {
  return {
    ...page,
    items: page.items.map((entry) => ({
      ...entry,
      title: stripStringVariables(entry.title),
      titleEn: stripStringVariables(entry.titleEn),
      summaryEs: stripStringVariables(entry.summaryEs),
      descriptionEn: stripStringVariables(entry.descriptionEn),
      descriptionEs: stripStringVariables(entry.descriptionEs),
      flavorTextEn: stripStringVariables(entry.flavorTextEn),
      flavorTextEs: stripStringVariables(entry.flavorTextEs),
      itemType: stripStringVariables(entry.itemType),
    })),
  };
}

export async function getLoreReferences(
  loreId: string,
  signal?: AbortSignal,
): Promise<LoreReference[]> {
  const response = await fetch(`/api/lore-references?id=${encodeURIComponent(loreId)}`, { signal });
  const body = await readJson<{ items: LoreReference[] }>(response);
  return body.items;
}

export async function getLoreEntryById(id: string): Promise<LoreEntry> {
  const params = new URLSearchParams({ id, page: "1", videos: "false", game: "all" });
  const response = await fetch(`/api/lore?${params}`);
  const body = await readJson<LorePage>(response);
  const entry = body.items[0];
  if (!entry) throw new Error("No se encontró el relato enlazado.");
  return entry;
}

export async function getCatalogEntryById(id: string): Promise<CatalogEntry> {
  const params = new URLSearchParams({ id, page: "1", category: "all", game: "all" });
  const response = await fetch(`/api/catalog?${params}`);
  const body = cleanCatalogPage(await readJson<CatalogPage>(response));
  const entry = body.items[0];
  if (!entry) throw new Error("No se encontró la ficha enlazada.");
  return entry;
}

function normalizeCatalogTitle(value: string): string {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("es").replace(/[^\p{Letter}\p{Number}]/gu, "");
}

export async function getCatalogEntryByTitle(
  title: string,
  game: "destiny1" | "destiny2",
  releaseSlug: string,
  signal?: AbortSignal,
): Promise<CatalogEntry | null> {
  const findExactMatch = (items: CatalogEntry[]) => items.find((entry) =>
    normalizeCatalogTitle(entry.titleEn) === normalizeCatalogTitle(title)
      || normalizeCatalogTitle(entry.title) === normalizeCatalogTitle(title),
  ) ?? null;

  const releaseResults = await getCatalog(title, 1, game, "all", signal, { releaseSlug });
  const releaseMatch = findExactMatch(releaseResults.items);
  if (releaseMatch) return releaseMatch;

  const allResults = await getCatalog(title, 1, game, "all", signal);
  return findExactMatch(allResults.items);
}

export async function translateLore(
  id: string,
): Promise<{ titleEs: string; contentEs: string }> {
  const response = await fetch("/api/translate-lore", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id }),
  });
  return readJson<{ titleEs: string; contentEs: string }>(response);
}
