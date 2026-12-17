/**
 * Diagnóstico para el visor 3D oficial (no escribe nada en la base de datos).
 *
 *   docker compose exec app node scripts/probe-gear-assets.mjs
 *
 * Comprueba, con la BUNGIE_API_KEY del entorno:
 *  1. Que el manifiesto de Destiny 2 sigue publicando `mobileGearAssetDataBases`.
 *  2. Cuántas armas y armaduras exóticas/legendarias tienen entrada en DestinyGearAssetsDefinition.
 *  3. Que bungie.net sigue sirviendo sus archivos de geometría y texturas (.tgxm).
 * Imprime un resumen para decidir cómo construir el visor.
 */
import initSqlJs from "sql.js";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { findSqlitePayload } from "./d1-grimoire.mjs";

const BUNGIE = "https://www.bungie.net";
const GEOMETRY_BASE = `${BUNGIE}/common/destiny2_content/geometry/platform/mobile`;
const apiKey = process.env.BUNGIE_API_KEY;

function signedId(hash) {
  const value = Number(hash);
  return value > 0x7fffffff ? value - 0x100000000 : value;
}

async function getJson(url, headers = {}) {
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`HTTP ${response.status} en ${url}`);
  return response.json();
}

async function probeFile(url) {
  try {
    const response = await fetch(url);
    const bytes = response.ok ? new Uint8Array(await response.arrayBuffer()) : null;
    const magic = bytes ? new TextDecoder().decode(bytes.slice(0, 4)) : "";
    return `${response.status} · ${bytes?.length ?? 0} bytes · cabecera "${magic}"`;
  } catch (error) {
    return `ERROR ${error instanceof Error ? error.message : error}`;
  }
}

async function main() {
  if (!apiKey) throw new Error("Falta BUNGIE_API_KEY en el entorno.");
  const manifest = (await getJson(`${BUNGIE}/Platform/Destiny2/Manifest/`, { "X-API-Key": apiKey })).Response;
  const gearDatabases = manifest.mobileGearAssetDataBases ?? [];
  console.log(`1) mobileGearAssetDataBases: ${gearDatabases.length} entradas`);
  if (gearDatabases.length === 0) {
    console.log("   Bungie ya no publica la base de datos de modelos: el visor oficial no es posible.");
    return;
  }
  const gearPath = gearDatabases.at(-1).path;
  console.log(`   Usando versión ${gearDatabases.at(-1).version}: ${gearPath}`);

  const zipped = new Uint8Array(await (await fetch(`${BUNGIE}${gearPath}`)).arrayBuffer());
  const wasmPath = resolve(dirname(fileURLToPath(import.meta.url)), "../node_modules/sql.js/dist/sql-wasm.wasm");
  const SQL = await initSqlJs({ locateFile: () => wasmPath });
  const database = new SQL.Database(findSqlitePayload(zipped));
  const tables = database.exec("SELECT name FROM sqlite_master WHERE type = 'table'")[0]?.values.flat() ?? [];
  console.log(`   Tablas: ${tables.join(", ")}`);

  const itemsPath = manifest.jsonWorldComponentContentPaths.en.DestinyInventoryItemDefinition;
  const items = await getJson(`${BUNGIE}${itemsPath}`);
  const gear = Object.entries(items).filter(([, item]) =>
    (item.itemType === 2 || item.itemType === 3) && [5, 6].includes(item.inventory?.tierType));

  const statement = database.prepare("SELECT json FROM DestinyGearAssetsDefinition WHERE id = ?");
  const withAssets = [];
  for (const [hash, item] of gear) {
    statement.bind([signedId(hash)]);
    if (statement.step()) {
      const asset = JSON.parse(statement.get()[0]);
      const geometry = asset.content?.[0]?.geometry ?? [];
      if (geometry.length > 0) withAssets.push({ hash, item, asset });
    }
    statement.reset();
  }
  statement.free();

  const exotics = withAssets.filter(({ item }) => item.inventory.tierType === 6);
  console.log(`2) Armas/armaduras exóticas o legendarias: ${gear.length}; con geometría: ${withAssets.length} (exóticas: ${exotics.length})`);

  const samples = [
    ...exotics.filter(({ item }) => item.itemType === 3).slice(0, 2),
    ...exotics.filter(({ item }) => item.itemType === 2).slice(0, 1),
    ...withAssets.slice(-2),
  ];
  console.log("3) Prueba de descarga de archivos:");
  for (const { hash, item, asset } of samples) {
    const content = asset.content[0];
    console.log(`   · ${item.displayProperties?.name} (${hash})`);
    console.log(`     geometría ${content.geometry[0]}: ${await probeFile(`${GEOMETRY_BASE}/geometry/${content.geometry[0]}`)}`);
    if (content.textures?.[0]) {
      console.log(`     textura   ${content.textures[0]}: ${await probeFile(`${GEOMETRY_BASE}/textures/${content.textures[0]}`)}`);
    }
    if (asset.gear?.[0]) {
      console.log(`     gear      ${asset.gear[0]}: ${await probeFile(`${BUNGIE}/common/destiny2_content/geometry/gear/${asset.gear[0]}`)}`);
    }
  }
  database.close();
}

main().catch((error) => {
  console.error("Diagnóstico 3D fallido:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
