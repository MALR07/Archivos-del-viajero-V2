/**
 * Corrige a qué lanzamiento (temporada / expansión / juego base) pertenece cada arma,
 * armadura y objeto. Destiny 1: data/d1-item-releases.json (ver applyDestiny1).
 * Destiny 2, con los datos oficiales del manifiesto:
 *
 *   1. La marca de agua del icono (iconWatermark): es el «iconito» de la esquina que
 *      el juego usa para indicar la temporada. data/watermark-releases.json la traduce
 *      a un lanzamiento (las temporadas que salieron junto a una expansión se separaron
 *      comprobando objetos reales: p. ej. Dreambane = Bastión de Sombras).
 *   2. Si la marca es de un evento (Solsticio, La Aurora…) o no tiene, seasonHash.
 *   3. Si tampoco, se conserva la asignación anterior (índice editorial).
 *
 * Además guarda la URL de la marca de agua para pintarla sobre el icono.
 *
 *   docker compose exec app node scripts/sync-item-seasons.mjs
 *
 * Se ejecuta DESPUÉS de sync-release-items.mjs (que reescribe la tabla entera).
 */
import { readFile } from "node:fs/promises";
import { pool } from "../netlify/functions/lib/db.mjs";

const BUNGIE = "https://www.bungie.net";
const BATCH_SIZE = 500;

async function bungieJson(path, apiKey) {
  const response = await fetch(`${BUNGIE}${path}`, {
    headers: apiKey ? { "X-API-Key": apiKey } : {},
    signal: AbortSignal.timeout(600_000),
  });
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  return response.json();
}

/** Reasigna un lanzamiento a cada objeto (catalog_entry_id → slug). Un objeto, un lanzamiento. */
async function reassign(client, assignments) {
  for (let start = 0; start < assignments.length; start += BATCH_SIZE) {
    const batch = assignments.slice(start, start + BATCH_SIZE);
    await client.query("DELETE FROM release_catalog_entries WHERE catalog_entry_id = ANY($1::bigint[])", [batch.map(([id]) => id)]);
    await client.query(
      `INSERT INTO release_catalog_entries (release_slug, catalog_entry_id, ishtar_item_slug)
       VALUES ${batch.map((_, i) => `($${i * 2 + 1}, $${i * 2 + 2}::bigint, 'manifest')`).join(", ")}
       ON CONFLICT (release_slug, catalog_entry_id) DO NOTHING`,
      batch.flatMap(([id, slug]) => [slug, id]),
    );
  }
}

/**
 * Destiny 1 no tiene marcas de agua. data/d1-item-releases.json se generó con las fuentes
 * oficiales del manifiesto de D1 (incursión, expansión, actividad) y, si no las había,
 * con la entradilla de la página del objeto en Destinypedia.
 */
async function applyDestiny1() {
  const table = JSON.parse(await readFile(new URL("../data/d1-item-releases.json", import.meta.url), "utf8"));
  const catalog = await pool.query(
    // El catálogo guarda «d1:item:<hash>»; se acepta también «d1:<hash>».
    `SELECT id, regexp_replace(bungie_id, '^d1:(item:)?', '') AS hash
     FROM game_catalog_entries
     WHERE source_game = 'destiny1' AND category IN ('weapons', 'armor', 'objects') AND bungie_id LIKE 'd1:%'`,
  );
  const assignments = catalog.rows
    .map(({ id, hash }) => [id, table.items[hash]])
    .filter(([, slug]) => typeof slug === "string");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await reassign(client, assignments);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  console.log(`Lanzamientos de Destiny 1: ${assignments.length.toLocaleString("es-ES")} de ${catalog.rows.length.toLocaleString("es-ES")} objetos corregidos.`);
}

async function main() {
  await applyDestiny1();
  const apiKey = process.env.BUNGIE_API_KEY?.trim();
  if (!apiKey) throw new Error("BUNGIE_API_KEY no está configurada.");

  const table = JSON.parse(await readFile(new URL("../data/watermark-releases.json", import.meta.url), "utf8"));
  const watermarkRelease = new Map(Object.entries(table.watermarks));
  const seasonRelease = new Map(Object.entries(table.seasons).map(([number, slug]) => [Number(number), slug]));

  const manifest = (await bungieJson("/Platform/Destiny2/Manifest/", apiKey)).Response;
  const paths = manifest.jsonWorldComponentContentPaths.en;
  console.log("Descargando definiciones de objetos y temporadas de Destiny 2…");
  const [items, seasons] = await Promise.all([
    bungieJson(paths.DestinyInventoryItemDefinition),
    bungieJson(paths.DestinySeasonDefinition),
  ]);
  const seasonNumberByHash = new Map(Object.values(seasons).map((season) => [season.hash, season.seasonNumber]));

  const catalog = await pool.query(
    `SELECT id, regexp_replace(bungie_id, '^d2:(item:)?', '') AS hash
     FROM game_catalog_entries
     WHERE source_game = 'destiny2' AND category IN ('weapons', 'armor', 'objects') AND bungie_id LIKE 'd2:%'`,
  );

  const assignments = [];
  const watermarks = [];
  const bySource = { watermark: 0, season: 0, kept: 0 };
  for (const { id, hash } of catalog.rows) {
    const item = items[hash];
    if (!item) {
      bySource.kept += 1;
      continue;
    }
    const watermark = item.iconWatermark
      || item.quality?.displayVersionWatermarkIcons?.find(Boolean)
      || null;
    if (watermark) watermarks.push([id, `${BUNGIE}${watermark}`]);

    let slug = watermark ? watermarkRelease.get(watermark) : undefined;
    if (slug) bySource.watermark += 1;
    else {
      const seasonNumber = item.seasonHash ? seasonNumberByHash.get(item.seasonHash) : undefined;
      slug = seasonNumber ? seasonRelease.get(seasonNumber) : undefined;
      if (slug) bySource.season += 1;
    }
    if (slug) assignments.push([id, slug]);
    else bySource.kept += 1;
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (let start = 0; start < watermarks.length; start += BATCH_SIZE) {
      const batch = watermarks.slice(start, start + BATCH_SIZE);
      await client.query(
        `UPDATE game_catalog_entries entry SET watermark_url = data.url
         FROM (VALUES ${batch.map((_, i) => `($${i * 2 + 1}::bigint, $${i * 2 + 2})`).join(", ")}) AS data(id, url)
         WHERE entry.id = data.id`,
        batch.flat(),
      );
    }
    await reassign(client, assignments);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  console.log(
    `Temporadas de Destiny 2: ${bySource.watermark.toLocaleString("es-ES")} por marca de agua, `
    + `${bySource.season.toLocaleString("es-ES")} por temporada del manifiesto, `
    + `${bySource.kept.toLocaleString("es-ES")} sin datos (se conserva lo anterior).`,
  );
}

try {
  await main();
} catch (error) {
  console.error("No se pudieron corregir las temporadas de los objetos:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
