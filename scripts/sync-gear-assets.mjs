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

function signedId(hash) {
  const value = Number(hash);
  return value > 0x7fffffff ? value - 0x100000000 : value;
}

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
  };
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
  const gearDatabase = (manifest.mobileGearAssetDataBases ?? []).at(-1);
  if (!gearDatabase?.path) {
    console.warn("Bungie no publica mobileGearAssetDataBases: no hay modelos 3D que enlazar.");
    return;
  }

  const zipped = await fetch(`${BUNGIE}${gearDatabase.path}`, { signal: AbortSignal.timeout(300_000) });
  if (!zipped.ok) throw new Error(`Base de datos de modelos: HTTP ${zipped.status}`);
  const wasmPath = resolve(dirname(fileURLToPath(import.meta.url)), "../node_modules/sql.js/dist/sql-wasm.wasm");
  const SQL = await initSqlJs({ locateFile: () => wasmPath });
  const database = new SQL.Database(findSqlitePayload(new Uint8Array(await zipped.arrayBuffer())));

  const catalog = await pool.query(
    `SELECT DISTINCT split_part(bungie_id, ':', 2) AS hash
     FROM game_catalog_entries
     WHERE source_game = 'destiny2' AND category IN ('weapons', 'armor') AND bungie_id LIKE 'd2:%'`,
  );
  const statement = database.prepare("SELECT json FROM DestinyGearAssetsDefinition WHERE id = ?");
  const rows = [];
  for (const { hash } of catalog.rows) {
    if (!/^\d+$/.test(hash)) continue;
    statement.bind([signedId(hash)]);
    if (statement.step()) {
      try {
        const asset = compactAsset(JSON.parse(statement.get()[0]));
        if (asset) rows.push([hash, JSON.stringify(asset)]);
      } catch {
        // Entrada corrupta: se ignora.
      }
    }
    statement.reset();
  }
  statement.free();
  database.close();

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
