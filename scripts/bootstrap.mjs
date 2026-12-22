import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { pool } from "../netlify/functions/lib/db.mjs";

const SYNC_VERSION = "v9";
const D1_SYNC_VERSION = "v11";
// v16: el catálogo guarda la fuente oficial de cada arma/armadura (source_text).
// v18: rarezas de D2 corregidas (los verdes son «Poco común», no «Común»).
const CATALOG_SYNC_VERSION = "v19";
// v2: también mazmorras y asaltos. v3: nombres oficiales en español. v4: asaltos de Destiny 1.
const RAID_IMAGES_SYNC_VERSION = "v4";
const LORE_GROUPS_SYNC_VERSION = "v23";
const RELEASE_ITEMS_SYNC_VERSION = "v3";
// v2: se repite porque la v1 podía darse por hecha sin haber guardado ningún modelo.
// v3: también guarda el archivo de tintes (colores) de cada objeto.
const GEAR_ASSETS_SYNC_VERSION = "v3";
// Va ligada a la versión de release-items: si esa tabla se reescribe, se vuelve a corregir encima.
// v2: antes leía mal el id del catálogo («d2:item:<hash>») y no corregía ningún objeto.
const ITEM_SEASONS_SYNC_VERSION = `v2-${RELEASE_ITEMS_SYNC_VERSION}`;
const SYNC_TASKS = [
  { key: `destiny2-${SYNC_VERSION}`, script: "sync-lore.mjs", label: "Destiny 2" },
  { key: `destiny1-${D1_SYNC_VERSION}`, script: "sync-d1-grimoire.mjs", label: "Grimorio de Destiny 1" },
  { key: `catalog-d2-${CATALOG_SYNC_VERSION}`, script: "sync-catalog-d2.mjs", label: "Catálogo de Destiny 2" },
  { key: `catalog-d1-${CATALOG_SYNC_VERSION}`, script: "sync-catalog-d1.mjs", label: "Catálogo de Destiny 1" },
  { key: `lore-groups-${LORE_GROUPS_SYNC_VERSION}`, script: "sync-lore-groups.mjs", label: "Libros, categorías y lanzamientos de Bungie" },
  {
    key: `release-items-${RELEASE_ITEMS_SYNC_VERSION}`,
    script: "sync-release-items.mjs",
    label: "Items asociados a lanzamientos",
    public: true,
  },
  {
    key: `raid-images-${RAID_IMAGES_SYNC_VERSION}`,
    script: "sync-raid-images.mjs",
    label: "Imágenes oficiales de las raids de Destiny 2",
  },
  {
    key: `gear-assets-${GEAR_ASSETS_SYNC_VERSION}`,
    script: "sync-gear-assets.mjs",
    label: "Modelos 3D oficiales de armas y armaduras",
    requires: `catalog-d2-${CATALOG_SYNC_VERSION}`,
  },
  {
    key: `item-seasons-${ITEM_SEASONS_SYNC_VERSION}`,
    script: "sync-item-seasons.mjs",
    label: "Temporada/expansión de cada objeto de Destiny 2",
    requires: `release-items-${RELEASE_ITEMS_SYNC_VERSION}`,
  },
];


function runScript(script) {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL(script, import.meta.url))], {
    stdio: "inherit",
    env: process.env,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${script} terminó con código ${result.status ?? "desconocido"}.`);
  }
}

async function main() {
  runScript("init-db.mjs");

  const completed = await pool.query("SELECT sync_key FROM app_sync_state");
  const completedKeys = new Set(completed.rows.map((row) => row.sync_key));
  const apiKey = process.env.BUNGIE_API_KEY?.trim();
  let d2Ready = completedKeys.has(SYNC_TASKS[0].key);
  let d1Ready = completedKeys.has(SYNC_TASKS[1].key);

  for (const [index, task] of SYNC_TASKS.entries()) {
    if (completedKeys.has(task.key)) {
      console.log(`${task.label}: ya sincronizado; se conserva la base de datos local.`);
      continue;
    }
    if (!apiKey && !task.public) {
      console.warn(`${task.label}: falta BUNGIE_API_KEY; se omitió la sincronización automática.`);
      continue;
    }
    if (index === 1 && !d2Ready) {
      console.warn("Grimorio de Destiny 1: se pospone hasta que Destiny 2 se sincronice correctamente.");
      continue;
    }
    if (index === 3 && !d1Ready) {
      console.warn("Catálogo de Destiny 1: se pospone hasta que Destiny 1 se sincronice correctamente.");
      continue;
    }
    if (index === 4 && !d2Ready) {
      console.warn("Libros y categorías: se pospone hasta que Destiny 2 se sincronice correctamente.");
      continue;
    }
    if (index === 5 && (!d1Ready || !d2Ready)) {
      console.warn("Items de lanzamientos: se posponen hasta sincronizar ambos catálogos.");
      continue;
    }

    if (task.requires && !completedKeys.has(task.requires)) {
      console.warn(`${task.label}: se pospone hasta que termine su sincronización previa.`);
      continue;
    }

    try {
      console.log(`Sincronización inicial automática de ${task.label}…`);
      runScript(task.script);
      await pool.query(
        "INSERT INTO app_sync_state (sync_key) VALUES ($1) ON CONFLICT (sync_key) DO NOTHING",
        [task.key],
      );
      completedKeys.add(task.key);
      if (index === 0) d2Ready = true;
      if (index === 1) d1Ready = true;
    } catch (error) {
      console.error(`No se pudo completar la sincronización inicial de ${task.label}:`, error);
      console.error("La web arrancará igualmente; se reintentará la próxima vez que inicies Docker.");
      if (index === 0) d2Ready = false;
      if (index === 1) d1Ready = false;
    }
  }
}

try {
  await main();
} catch (error) {
  console.error("No se pudo preparar la base de datos para el inicio:", error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
