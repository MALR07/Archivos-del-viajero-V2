/**
 * Guarda, para cada arma y armadura de Destiny 2 del catálogo, la referencia a su
 * geometría oficial (DestinyGearAssetsDefinition de `mobileGearAssetDataBases`).
 *
 *   docker compose exec app node scripts/sync-gear-assets.mjs
 *
 * Solo se almacenan nombres de archivo; el visor 3D los descarga en el navegador
 * directamente desde bungie.net (que los sirve con CORS abierto).
 */
import initSqlJs from "sql.js";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { pool } from "../netlify/functions/lib/db.mjs";
import { findSqlitePayload } from "./d1-grimoire.mjs";

const BUNGIE = "https://www.bungie.net";
const FILE_NAME = /^[a-z0-9_.-]{1,120}$/i;

function cleanList(list) {
  return Array.isArray(list) ? list.filter((name) => typeof name === "string" && FILE_NAME.test(name)) : [];
}

function cleanIndexSet(set) {
  if (!set || typeof set !== "object") return null;
  const pick = (values) => (Array.isArray(values) ? values.filter(Number.isInteger) : []);
  return { geometry: pick(set.geometry), textures: pick(set.textures) };
}

/** Reduce el JSON de Bungie a lo que necesita el visor (contenido "mobile"). */
function compactAsset(raw) {
  const content = (raw.content ?? []).find((entry) => entry.platform === "mobile") ?? raw.content?.[0];
  if (!content) return null;
  const geometry = cleanList(content.geometry);
  if (geometry.length === 0) return null;
  const regions = {};
  for (const [region, sets] of Object.entries(content.region_index_sets ?? {})) {
    const list = (Array.isArray(sets) ? sets : []).map((set) => cleanIndexSet(set?.index_set ?? set)).filter(Boolean);
    if (list.length > 0) regions[region] = list;
  }
  return {
    geometry,
    textures: cleanList(content.textures),
    male: cleanIndexSet(content.male_index_set),
    female: cleanIndexSet(content.female_index_set),
    dye: cleanIndexSet(content.dye_index_set),
    regions,
    // .js con los tintes (colores) por defecto: el visor los lee de bungie.net.
    gear: cleanList(raw.gear),
  };
}

/**
 * Cruza los hashes del catálogo con la tabla de modelos. Acepta el id guardado
 * con o sin signo (según la versión de la base, Bungie usa uno u otro).
 */
function matchAssets(database, hashes, version) {
  const tables = database.exec("SELECT name FROM sqlite_master WHERE type = 'table'")[0]?.values.flat() ?? [];
  const table = tables.find((name) => /gearasset/i.test(String(name)));
  if (!table) {
    console.warn(`Modelos 3D: la base v${version} no tiene tabla de modelos (tablas: ${tables.join(", ") || "ninguna"}).`);
    return [];
  }
  const columns = (database.exec(`PRAGMA table_info("${table}")`)[0]?.values ?? []).map((column) => String(column[1]));
  const idColumn = columns.find((name) => /^(id|key|hash)$/i.test(name)) ?? columns[0];
  const jsonColumn = columns.find((name) => /^json$/i.test(name)) ?? columns[1];

  // id sin signo -> id tal y como está guardado.
  const storedIds = new Map();
  const idRows = database.exec(`SELECT "${idColumn}" FROM "${table}"`)[0]?.values ?? [];
  for (const [stored] of idRows) {
    const value = Number(stored);
    if (Number.isFinite(value)) storedIds.set(String(value < 0 ? value + 0x100000000 : value), stored);
  }

  const statement = database.prepare(`SELECT "${jsonColumn}" FROM "${table}" WHERE "${idColumn}" = ?`);
  const rows = [];
  let found = 0;
  for (const hash of hashes) {
    const stored = storedIds.get(String(Number(hash)));
    if (stored === undefined) continue;
    found += 1;
    statement.bind([stored]);
    if (statement.step()) {
      try {
        const asset = compactAsset(JSON.parse(String(statement.get()[0])));
        if (asset) rows.push([hash, JSON.stringify(asset)]);
      } catch {
        // Entrada corrupta: se ignora.
      }
    }
    statement.reset();
  }
  statement.free();

  const sampleIds = [...storedIds.keys()].slice(0, 3).join(", ");
  console.log(
    `Modelos 3D (base v${version}, tabla ${table}): ${storedIds.size} modelos; ` +
    `${found} de ${hashes.length} armas/armaduras del catálogo coinciden; ${rows.length} con geometría. ` +
    `Ejemplos de id: ${sampleIds || "ninguno"}; del catálogo: ${hashes.slice(0, 3).join(", ")}.`,
  );
  return rows;
}

async function main() {
  const apiKey = process.env.BUNGIE_API_KEY?.trim();
  if (!apiKey) throw new Error("BUNGIE_API_KEY no está configurada.");
  const manifestResponse = await fetch(`${BUNGIE}/Platform/Destiny2/Manifest/`, {
    headers: { "X-API-Key": apiKey },
    signal: AbortSignal.timeout(60_000),
  });
  if (!manifestResponse.ok) throw new Error(`Manifiesto: HTTP ${manifestResponse.status}`);
  const manifest = (await manifestResponse.json()).Response;
  const gearDatabases = (manifest.mobileGearAssetDataBases ?? []).filter((entry) => entry?.path);
  if (gearDatabases.length === 0) {
    // Se lanza como error para que el bootstrap no la marque como hecha y la reintente.
    throw new Error("Bungie no publica mobileGearAssetDataBases: no hay modelos 3D que enlazar.");
  }

  const catalog = await pool.query(
    // El catálogo guarda «d2:item:<hash>»; se acepta también el formato antiguo «d2:<hash>».
    `SELECT DISTINCT regexp_replace(bungie_id, '^d2:(item:)?', '') AS hash
     FROM game_catalog_entries
     WHERE source_game = 'destiny2' AND category IN ('weapons', 'armor') AND bungie_id ~ '^d2:(item:)?[0-9]+$'`,
  );
  const hashes = catalog.rows.map(({ hash }) => hash).filter((hash) => /^\d+$/.test(hash));
  if (hashes.length === 0) {
    throw new Error("El catálogo de Destiny 2 está vacío: sincronízalo antes de enlazar los modelos 3D.");
  }

  const wasmPath = resolve(dirname(fileURLToPath(import.meta.url)), "../node_modules/sql.js/dist/sql-wasm.wasm");
  const SQL = await initSqlJs({ locateFile: () => wasmPath });

  // De la más nueva a la más antigua: se usa la primera que tenga coincidencias.
  let rows = [];
  for (const gearDatabase of [...gearDatabases].reverse()) {
    const zipped = await fetch(`${BUNGIE}${gearDatabase.path}`, { signal: AbortSignal.timeout(300_000) });
    if (!zipped.ok) {
      console.warn(`Modelos 3D: la base v${gearDatabase.version} respondió HTTP ${zipped.status}.`);
      continue;
    }
    const database = new SQL.Database(findSqlitePayload(new Uint8Array(await zipped.arrayBuffer())));
    try {
      rows = matchAssets(database, hashes, gearDatabase.version);
    } finally {
      database.close();
    }
    if (rows.length > 0) break;
  }
  if (rows.length === 0) {
    throw new Error("Ningún arma/armadura del catálogo aparece en la base de datos de modelos de Bungie.");
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (let index = 0; index < rows.length; index += 500) {
      const chunk = rows.slice(index, index + 500);
      const placeholders = chunk.map((_, row) => `($${row * 2 + 1}, $${row * 2 + 2}::jsonb)`).join(", ");
      await client.query(
        `INSERT INTO gear_assets (item_hash, asset) VALUES ${placeholders}
         ON CONFLICT (item_hash) DO UPDATE SET asset = EXCLUDED.asset, updated_at = CURRENT_TIMESTAMP`,
        chunk.flat(),
      );
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  console.log(`Modelos 3D: ${rows.length} de ${catalog.rows.length} armas/armaduras tienen geometría oficial.`);
}

try {
  await main();
} catch (error) {
  console.error("No se pudieron enlazar los modelos 3D:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
