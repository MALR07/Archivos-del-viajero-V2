/**
 * Descarga del manifiesto de Destiny 2 la imagen oficial "pgcrImage" de cada
 * incursión (la que el juego muestra en el informe de partida / director) y
 * genera src/data/raid-pgcr.generated.ts.
 *
 *   docker compose run --rm <servicio> npm run sync:raid-images
 *   (o en local: BUNGIE_API_KEY=... node scripts/sync-raid-images.mjs)
 *
 * No toca la base de datos. Si una incursión no aparece, conserva la imagen
 * local definida en src/data/raid-artwork.ts.
 */
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import initSqlJs from "sql.js";
import { getD1LocalizedWorldPath, getLocalizedDefinitionPath } from "./lore-manifest.mjs";
import { findSqlitePayload } from "./d1-grimoire.mjs";

const D1_MANIFEST_URL = "https://www.bungie.net/d1/Platform/Destiny/Manifest/";

/**
 * Actividades de Destiny 1 (asaltos e incursiones): se buscan en el manifiesto de D1
 * para sacar su nombre oficial en español y su imagen. Mismos id que src/data.
 */
const D1_ACTIVITY_NAMES = {
  "vault-of-glass-d1": ["Vault of Glass"],
  "crotas-end-d1": ["Crota's End"],
  "kings-fall-d1": ["King's Fall"],
  "wrath-of-the-machine": ["Wrath of the Machine"],
  "the-devils-lair": ["The Devils' Lair", "The Devil's Lair"],
  "the-summoning-pits": ["The Summoning Pits"],
  "the-nexus": ["The Nexus"],
  "winters-run": ["Winter's Run"],
  "cerberus-vae-iii": ["Cerberus Vae III"],
  "dust-palace": ["Dust Palace"],
  "the-will-of-crota": ["The Will of Crota"],
  "the-undying-mind": ["The Undying Mind"],
  "the-shadow-thief": ["The Shadow Thief"],
  "fallen-saber": ["Fallen S.A.B.E.R."],
  "shield-brothers": ["Shield Brothers"],
  "the-sunless-cell": ["The Sunless Cell"],
  "echo-chamber": ["Echo Chamber"],
  "blighted-chalice": ["Blighted Chalice"],
  "the-abomination-heist": ["The Abomination Heist"],
  "sepiks-perfected": ["Sepiks Perfected"],
  "the-wretched-eye": ["The Wretched Eye"],
};

async function loadD1Activities(apiKey) {
  const manifest = await fetchJson(D1_MANIFEST_URL, apiKey);
  const wasmPath = resolve(dirname(fileURLToPath(import.meta.url)), "../node_modules/sql.js/dist/sql-wasm.wasm");
  const SQL = await initSqlJs({ locateFile: () => wasmPath });
  const read = async (locale) => {
    const response = await fetch(`${BUNGIE_URL}${getD1LocalizedWorldPath(manifest, locale)}`, {
      signal: AbortSignal.timeout(180_000),
    });
    if (!response.ok) throw new Error(`Manifiesto de Destiny 1 (${locale}): HTTP ${response.status}.`);
    const database = new SQL.Database(findSqlitePayload(new Uint8Array(await response.arrayBuffer())));
    try {
      const rows = database.exec('SELECT id, json FROM "DestinyActivityDefinition"')[0]?.values ?? [];
      return Object.fromEntries(rows.flatMap(([id, raw]) => {
        try {
          return [[String(id), JSON.parse(String(raw))]];
        } catch {
          return [];
        }
      }));
    } finally {
      database.close();
    }
  };
  const [english, spanish] = await Promise.all([read("en"), read("es")]);
  return { english, spanish };
}

const MANIFEST_URL = "https://www.bungie.net/Platform/Destiny2/Manifest/";
const BUNGIE_URL = "https://www.bungie.net";
const OUTPUT = fileURLToPath(new URL("../src/data/raid-pgcr.generated.ts", import.meta.url));

/** id de src/data/raids.ts → nombres en inglés de la actividad en el manifiesto. */
const RAID_NAMES = {
  leviathan: ["Leviathan"],
  "eater-of-worlds": ["Leviathan, Eater of Worlds"],
  "spire-of-stars": ["Leviathan, Spire of Stars"],
  "last-wish": ["Last Wish"],
  "scourge-of-the-past": ["Scourge of the Past"],
  "crown-of-sorrow": ["Crown of Sorrow"],
  "garden-of-salvation": ["Garden of Salvation"],
  "deep-stone-crypt": ["Deep Stone Crypt"],
  "vault-of-glass-d2": ["Vault of Glass"],
  "vow-of-the-disciple": ["Vow of the Disciple"],
  "kings-fall-d2": ["King's Fall"],
  "root-of-nightmares": ["Root of Nightmares"],
  "crotas-end-d2": ["Crota's End"],
  "salvations-edge": ["Salvation's Edge"],
  "the-desert-perpetual": ["The Desert Perpetual"],
  // Mazmorras y asaltos (mismos id que src/data/activities.ts; mantener sincronizado).
  "the-shattered-throne": ["The Shattered Throne"],
  "pit-of-heresy": ["Pit of Heresy"],
  "prophecy": ["Prophecy"],
  "grasp-of-avarice": ["Grasp of Avarice"],
  "duality": ["Duality"],
  "spire-of-the-watcher": ["Spire of the Watcher"],
  "ghosts-of-the-deep": ["Ghosts of the Deep"],
  "warlords-ruin": ["Warlord's Ruin"],
  "vespers-host": ["Vesper's Host"],
  "sundered-doctrine": ["Sundered Doctrine"],
  "equilibrium": ["Equilibrium"],
  "the-devils-lair": ["The Devils' Lair", "The Devil's Lair"],
  "the-devils-lair-d2": ["The Devils' Lair", "The Devil's Lair"],
  "the-arms-dealer": ["The Arms Dealer"],
  "lake-of-shadows": ["Lake of Shadows"],
  "savathuns-song": ["Savathûn's Song", "Savathun's Song"],
  "exodus-crash": ["Exodus Crash"],
  "the-inverted-spire": ["The Inverted Spire"],
  "the-insight-terminus": ["The Insight Terminus"],
  "the-pyramidion": ["The Pyramidion"],
  "tree-of-probabilities": ["Tree of Probabilities"],
  "a-garden-world": ["A Garden World"],
  "strange-terrain": ["Strange Terrain"],
  "will-of-the-thousands": ["Will of the Thousands"],
  "broodhold": ["Broodhold"],
  "warden-of-nothing": ["Warden of Nothing"],
  "the-hollowed-lair": ["The Hollowed Lair"],
  "the-corrupted": ["The Corrupted"],
  "the-festering-core": ["The Festering Core"],
  "the-scarlet-keep": ["The Scarlet Keep"],
  "the-disgraced": ["The Disgraced"],
  "the-glassway": ["The Glassway"],
  "proving-grounds": ["Proving Grounds"],
  "the-lightblade": ["The Lightblade"],
  "birthplace-of-the-vile": ["Birthplace of the Vile"],
  "hypernet-current": ["HyperNet Current"],
  "liminality": ["Liminality"],
  "the-sunless-cell-d2": ["The Sunless Cell"],
  "the-sunless-cell": ["The Sunless Cell"],
  "the-will-of-crota": ["The Will of Crota"],
  "the-summoning-pits": ["The Summoning Pits"],
};

async function fetchJson(url, apiKey) {
  const response = await fetch(url, {
    headers: { "X-API-Key": apiKey },
    signal: AbortSignal.timeout(180_000),
  });
  if (!response.ok) throw new Error(`Bungie respondió HTTP ${response.status}.`);
  return response.json();
}

function normalize(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’']/g, "'")
    .replace(/\s*:\s*(normal|master|legend|prestige|standard|contest|level|guided|heroic).*$/i, "")
    .trim()
    .toLowerCase();
}

function isUsableImage(path) {
  return typeof path === "string" && path.startsWith("/img/") && !/missing|placeholder/i.test(path);
}

async function main() {
  const apiKey = process.env.BUNGIE_API_KEY?.trim();
  if (!apiKey) throw new Error("BUNGIE_API_KEY no está configurada.");
  const manifest = await fetchJson(MANIFEST_URL, apiKey);
  const activitiesPath = getLocalizedDefinitionPath(manifest, "en", "DestinyActivityDefinition");
  const activities = await fetchJson(`${BUNGIE_URL}${activitiesPath}`, apiKey);
  // Nombre oficial en español de España (misma actividad, manifiesto «es»).
  const spanishPath = getLocalizedDefinitionPath(manifest, "es", "DestinyActivityDefinition");
  const spanishActivities = await fetchJson(`${BUNGIE_URL}${spanishPath}`, apiKey).catch(() => ({}));

  const result = {};
  const spanishNames = {};
  for (const [raidId, names] of Object.entries(RAID_NAMES)) {
    const wanted = new Set(names.map(normalize));
    const votes = new Map();
    const nameVotes = new Map();
    for (const [hash, activity] of Object.entries(activities)) {
      if (!activity || activity.redacted) continue;
      const name = normalize(activity.displayProperties?.name ?? activity.originalDisplayProperties?.name);
      if (!wanted.has(name)) continue;
      const spanish = String(spanishActivities[hash]?.originalDisplayProperties?.name
        ?? spanishActivities[hash]?.displayProperties?.name ?? "")
        .replace(/\s*:\s*(normal|maestr[oa]|leyenda|prestigio|est[aá]ndar|competici[oó]n|nivel|guiad[oa]|heroic[oa]|experto).*$/i, "")
        .trim();
      if (spanish) nameVotes.set(spanish, (nameVotes.get(spanish) ?? 0) + 1);
      if (!isUsableImage(activity.pgcrImage)) continue;
      votes.set(activity.pgcrImage, (votes.get(activity.pgcrImage) ?? 0) + 1);
    }
    const bestName = [...nameVotes.entries()].sort((left, right) => right[1] - left[1])[0]?.[0];
    if (bestName) spanishNames[raidId] = bestName;
    const best = [...votes.entries()].sort((left, right) => right[1] - left[1])[0]?.[0];
    if (best) {
      result[raidId] = `${BUNGIE_URL}${best}`;
      console.log(`✔ ${raidId}: ${best}`);
    } else {
      console.warn(`… ${raidId}: sin pgcrImage en el manifiesto (se mantiene la imagen local).`);
    }
  }

  // Destiny 1: nombre en español e imagen de sus asaltos e incursiones (tienen prioridad
  // sobre las coincidencias de D2 para los id de D1, p. ej. «the-devils-lair»).
  try {
    const d1 = await loadD1Activities(apiKey);
    for (const [activityId, names] of Object.entries(D1_ACTIVITY_NAMES)) {
      const wanted = new Set(names.map(normalize));
      const nameVotes = new Map();
      const imageVotes = new Map();
      for (const [hash, activity] of Object.entries(d1.english)) {
        if (!wanted.has(normalize(activity?.activityName))) continue;
        const spanish = String(d1.spanish[hash]?.activityName ?? "")
          .replace(/\s*:\s*(normal|dif[ií]cil|heroic[oa]|nivel).*$/i, "")
          .trim();
        if (spanish) nameVotes.set(spanish, (nameVotes.get(spanish) ?? 0) + 1);
        if (isUsableImage(activity.pgcrImage)) {
          imageVotes.set(activity.pgcrImage, (imageVotes.get(activity.pgcrImage) ?? 0) + 1);
        }
      }
      const bestName = [...nameVotes.entries()].sort((left, right) => right[1] - left[1])[0]?.[0];
      const bestImage = [...imageVotes.entries()].sort((left, right) => right[1] - left[1])[0]?.[0];
      if (bestName) spanishNames[activityId] = bestName;
      // Las incursiones de D1 tienen imagen local; solo se rellena si no hay ninguna.
      if (bestImage && !result[activityId] && !activityId.endsWith("-d1") && activityId !== "wrath-of-the-machine") {
        result[activityId] = `${BUNGIE_URL}${bestImage}`;
      }
      console.log(`${bestName ? "✔" : "…"} D1 ${activityId}: ${bestName ?? "sin nombre en español"}`);
    }
  } catch (error) {
    console.warn("Destiny 1: no se pudieron leer sus actividades:", error instanceof Error ? error.message : error);
  }

  const toEntries = (record) => Object.entries(record)
    .map(([id, value]) => `  ${JSON.stringify(id)}: ${JSON.stringify(value)},`)
    .join("\n");
  const body = toEntries(result);
  const namesBody = toEntries(spanishNames);
  await writeFile(
    OUTPUT,
    `// Archivo generado por scripts/sync-raid-images.mjs. No lo edites a mano.\n`
      + `// Imagen "pgcrImage" del manifiesto de Destiny 2 para cada incursión, mazmorra y asalto.\n`
      + `export const RAID_PGCR_IMAGES: Readonly<Record<string, string>> = {\n${body}${body ? "\n" : ""}};\n\n`
      + `// Nombre oficial en español de España (manifiesto «es»).\n`
      + `export const ACTIVITY_ES_NAMES: Readonly<Record<string, string>> = {\n${namesBody}${namesBody ? "\n" : ""}};\n`,
    "utf8",
  );
  console.log(`Escrito ${OUTPUT} (${Object.keys(result).length} incursiones).`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
