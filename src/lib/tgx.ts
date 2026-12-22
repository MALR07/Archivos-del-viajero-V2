/**
 * Lector del formato TGXM que Bungie usa para la geometría "mobile" de Destiny 2
 * (DestinyGearAssetsDefinition). Los archivos se descargan desde bungie.net.
 *
 * Contenedor: "TGXM", u32 versión, u32 offset de la tabla, u32 nº de archivos;
 * cada entrada mide 272 bytes (nombre de 256, u64 offset, u64 tamaño).
 */

export interface GearIndexSet {
  geometry: number[];
  textures: number[];
}

export interface GearAsset {
  geometry: string[];
  textures: string[];
  male: GearIndexSet | null;
  female: GearIndexSet | null;
  dye: GearIndexSet | null;
  regions: Record<string, GearIndexSet[]>;
  /** Archivo(s) .js con los tintes por defecto (colores) del objeto. */
  gear?: string[];
}

export interface GearMesh {
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  indices: Uint32Array;
  /** Clave de la plancha de difusa (para buscar su textura compuesta). */
  plateKey: string | null;
  /** gear_dye_change_color_index de sus piezas; null = calcomanía (no se tiñe). */
  dyeIndex: number | null;
}

interface PlateLayer {
  width: number;
  height: number;
  placements: { name: string; x: number; y: number; width: number; height: number }[];
}

export interface DiffusePlate extends PlateLayer {
  key: string;
  /** Máscara «gearstack»: el canal rojo separa el color principal del secundario. */
  gearstack: PlateLayer | null;
}

/** Colores de un tinte (lineales, 0–1). */
export interface GearDye {
  primary: [number, number, number];
  secondary: [number, number, number];
}

export interface GearModel {
  meshes: GearMesh[];
  plates: DiffusePlate[];
  min: [number, number, number];
  max: [number, number, number];
}

const GEOMETRY_BASE = "https://www.bungie.net/common/destiny2_content/geometry/platform/mobile";
const FILE_NAME = /^[a-z0-9_.-]{1,120}$/i;
const RESTART = 0xffff;

export function geometryUrl(file: string) {
  if (!FILE_NAME.test(file)) throw new Error("Nombre de archivo no válido.");
  return `${GEOMETRY_BASE}/geometry/${file}`;
}

export function textureUrl(file: string) {
  if (!FILE_NAME.test(file)) throw new Error("Nombre de archivo no válido.");
  return `${GEOMETRY_BASE}/textures/${file}`;
}

export function gearUrl(file: string) {
  if (!FILE_NAME.test(file)) throw new Error("Nombre de archivo no válido.");
  return `https://www.bungie.net/common/destiny2_content/geometry/gear/${file}`;
}

function tint(value: unknown): [number, number, number] | null {
  if (!Array.isArray(value) || value.length < 3) return null;
  const rgb = value.slice(0, 3).map(Number);
  return rgb.every((channel) => Number.isFinite(channel)) ? [rgb[0], rgb[1], rgb[2]] : null;
}

/**
 * Tintes por ranura (slot_type_index) a partir del .js de Bungie. Los «locked_dyes»
 * (los fijos de los exóticos) mandan sobre los «default_dyes».
 */
export function parseGearDyes(json: unknown): Map<number, GearDye> {
  const dyes = new Map<number, GearDye>();
  const root = (json ?? {}) as Json;
  for (const list of [root.default_dyes, root.locked_dyes]) {
    for (const item of asArray(list)) {
      const dye = item as Json;
      const slot = Number(dye.slot_type_index);
      const properties = (dye.material_properties ?? {}) as Json;
      const primary = tint(properties.primary_albedo_tint);
      const secondary = tint(properties.secondary_albedo_tint) ?? primary;
      if (Number.isInteger(slot) && primary && secondary) dyes.set(slot, { primary, secondary });
    }
  }
  return dyes;
}

export async function fetchGearDyes(files: string[] | undefined, signal: AbortSignal): Promise<Map<number, GearDye>> {
  const file = files?.[0];
  if (!file) return new Map();
  try {
    const response = await fetch(gearUrl(file), { signal, credentials: "omit" });
    if (!response.ok) return new Map();
    return parseGearDyes(await response.json());
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    return new Map();
  }
}

/** Abre un contenedor TGXM y devuelve sus archivos por nombre. */
export function readTgxm(buffer: ArrayBuffer): Map<string, Uint8Array> {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const magic = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  if (magic !== "TGXM") throw new Error("El archivo no es un contenedor TGXM.");
  const tableOffset = view.getUint32(8, true);
  const count = view.getUint32(12, true);
  const decoder = new TextDecoder();
  const files = new Map<string, Uint8Array>();
  for (let index = 0; index < count; index += 1) {
    const entry = tableOffset + index * 272;
    if (entry + 272 > bytes.length) break;
    let end = entry;
    while (end < entry + 256 && bytes[end] !== 0) end += 1;
    const name = decoder.decode(bytes.subarray(entry, end));
    const offset = view.getUint32(entry + 256, true);
    const size = view.getUint32(entry + 264, true);
    if (offset + size <= bytes.length) files.set(name, bytes.subarray(offset, offset + size));
  }
  return files;
}

/** Elige qué geometrías y texturas usar: cuerpo masculino, tintes y la primera variante de cada región. */
export function selectAssetFiles(asset: GearAsset) {
  const geometry = new Set<number>();
  const textures = new Set<number>();
  const add = (set: GearIndexSet | null | undefined) => {
    set?.geometry.forEach((value) => geometry.add(value));
    set?.textures.forEach((value) => textures.add(value));
  };
  add(asset.male);
  add(asset.dye);
  Object.values(asset.regions ?? {}).forEach((sets) => add(sets[0]));
  const pick = (list: string[], indices: Set<number>) => {
    const chosen = [...indices].filter((index) => index >= 0 && index < list.length).map((index) => list[index]);
    return chosen.length > 0 ? chosen : list;
  };
  return {
    geometry: [...new Set(pick(asset.geometry, geometry))].slice(0, 12),
    textures: [...new Set(pick(asset.textures, textures))].slice(0, 24),
  };
}

type Json = Record<string, unknown>;
const asArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const asNumbers = (value: unknown, fallback: number[]) =>
  Array.isArray(value) && value.every((item) => typeof item === "number") ? (value as number[]) : fallback;

interface VertexElement {
  type: string;
  semantic: string;
  offset: number;
}

function streamElements(mesh: Json, bufferIndex: number): VertexElement[] {
  const definitions = asArray(mesh.stage_part_vertex_stream_layout_definitions);
  const formats = asArray((definitions[0] as Json | undefined)?.formats);
  return asArray((formats[bufferIndex] as Json | undefined)?.elements).map((element) => {
    const item = element as Json;
    return { type: String(item.type ?? ""), semantic: String(item.semantic ?? ""), offset: Number(item.offset ?? 0) };
  });
}

/** Escala por eje: Bungie la da como [x, y, z] (o, en ficheros antiguos, como un único número). */
function scaleVector(value: unknown): number[] {
  if (typeof value === "number" && value) return [value, value, value];
  const list = asNumbers(value, [1, 1, 1]);
  return [0, 1, 2].map((axis) => list[axis] || list[0] || 1);
}

/** Caja que declaran los metadatos (bounding_volume), si la hay. */
function boundingBox(mesh: Json): { min: number[]; max: number[] } | null {
  const volume = mesh.bounding_volume as Json | undefined;
  if (!volume) return null;
  const min = [volume.min_x, volume.min_y, volume.min_z].map(Number);
  const max = [volume.max_x, volume.max_y, volume.max_z].map(Number);
  return [...min, ...max].every(Number.isFinite) ? { min, max } : null;
}

/** Cuánto se sale una nube de puntos de la caja declarada (0 = encaja). */
function boxError(positions: Float32Array, box: { min: number[]; max: number[] }) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let index = 0; index < positions.length; index += 3) {
    for (let axis = 0; axis < 3; axis += 1) {
      const value = positions[index + axis];
      if (!Number.isFinite(value)) return Infinity;
      if (value < min[axis]) min[axis] = value;
      if (value > max[axis]) max[axis] = value;
    }
  }
  let error = 0;
  for (let axis = 0; axis < 3; axis += 1) {
    error += Math.abs(min[axis] - box.min[axis]) + Math.abs(max[axis] - box.max[axis]);
  }
  return error;
}

function decodePositions(view: DataView, count: number, stride: number, offset: number, asShort: boolean, mesh: Json) {
  const positions = new Float32Array(count * 3);
  const scale = scaleVector(mesh.position_scale);
  const shift = asNumbers(mesh.position_offset, [0, 0, 0]);
  for (let vertex = 0; vertex < count; vertex += 1) {
    const base = vertex * stride + offset;
    for (let axis = 0; axis < 3; axis += 1) {
      positions[vertex * 3 + axis] = asShort
        ? (view.getInt16(base + axis * 2, true) / 32767) * scale[axis] + shift[axis]
        : view.getFloat32(base + axis * 4, true);
    }
  }
  return positions;
}

function readPositions(data: Uint8Array, stride: number, element: VertexElement | undefined, mesh: Json) {
  const count = Math.floor(data.byteLength / stride);
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const offset = element?.offset ?? 0;
  // La posición es float4 (16 bytes) en coordenadas finales, aunque los metadatos digan
  // que el atributo siguiente empieza en el byte 8 (esos offsets no son fiables).
  // Comprobado con los .tgxm del As de Picas: los floats encajan exactos en bounding_volume.
  // Por si algún archivo sí usa shorts normalizados, se elige la lectura que encaje en la caja.
  const declaredShort = element?.type.includes("short") ?? false;
  const primary = decodePositions(view, count, stride, offset, declaredShort, mesh);
  const box = boundingBox(mesh);
  if (!box || offset + 16 > stride) return primary;
  const alternative = decodePositions(view, count, stride, offset, !declaredShort, mesh);
  return boxError(alternative, box) < boxError(primary, box) ? alternative : primary;
}

function readTexcoords(
  buffers: { data: Uint8Array; stride: number }[],
  mesh: Json,
  vertexCount: number,
) {
  const uvs = new Float32Array(vertexCount * 2);
  const scale = asNumbers(mesh.texcoord_scale, [1, 1]);
  const shift = asNumbers(mesh.texcoord_offset, [0, 0]);
  for (let bufferIndex = 0; bufferIndex < buffers.length; bufferIndex += 1) {
    const element = streamElements(mesh, bufferIndex).find((item) => item.semantic.endsWith("texcoord"));
    if (!element) continue;
    const { data, stride } = buffers[bufferIndex];
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    const isFloat = element.type.includes("float");
    const count = Math.min(vertexCount, Math.floor(data.byteLength / stride));
    for (let vertex = 0; vertex < count; vertex += 1) {
      const base = vertex * stride + element.offset;
      const u = isFloat ? view.getFloat32(base, true) : view.getInt16(base, true) / 32767;
      const v = isFloat ? view.getFloat32(base + 4, true) : view.getInt16(base + 2, true) / 32767;
      uvs[vertex * 2] = isFloat ? u : u * scale[0] + shift[0];
      uvs[vertex * 2 + 1] = isFloat ? v : v * scale[1] + shift[1];
    }
    return uvs;
  }
  return uvs;
}

function isMainLod(part: Json) {
  const lod = part.lod_category as Json | undefined;
  if (!lod) return true;
  if (Number(lod.value) === 0) return true;
  return String(lod.name ?? "").replace("_lod_category_", "").includes("0");
}

/** Calcomanía (picas, rayas…): trae su propio dibujo y no se tiñe. */
function isDecal(part: Json) {
  const shader = part.shader as Json | undefined;
  const statics = asArray(shader?.static_textures).map(String);
  return (Number(part.flags) & 0x20) !== 0 || statics.some((name) => name.includes("decal"));
}

/** Triángulos agrupados por tinte: clave = gear_dye_change_color_index, o -1 si es calcomanía. */
function buildIndices(source: Uint16Array | Uint32Array, parts: Json[], vertexCount: number) {
  const groups = new Map<number, number[]>();
  const seen = new Set<number>();
  for (const part of parts) {
    const start = Number(part.start_index ?? 0);
    const count = Number(part.index_count ?? 0);
    if (seen.has(start) || !isMainLod(part)) continue;
    seen.add(start);
    const changeIndex = Number(part.gear_dye_change_color_index);
    const key = isDecal(part) || !Number.isInteger(changeIndex) || changeIndex < 0 ? -1 : changeIndex;
    const triangles = groups.get(key) ?? [];
    groups.set(key, triangles);
    const end = Math.min(source.length, start + count);
    const push = (a: number, b: number, c: number) => {
      if (a === b || b === c || a === c) return;
      if (a >= vertexCount || b >= vertexCount || c >= vertexCount) return;
      triangles.push(a, b, c);
    };
    if (Number(part.primitive_type) === 5) {
      let parity = 0;
      for (let index = start; index + 2 < end; index += 1) {
        const a = source[index];
        const b = source[index + 1];
        const c = source[index + 2];
        if (a === RESTART || b === RESTART || c === RESTART) {
          // Tras un corte, la tira nueva empieza con su orientación normal.
          parity = 0;
          continue;
        }
        if (parity === 0) push(a, b, c);
        else push(b, a, c);
        parity ^= 1;
      }
    } else {
      for (let index = start; index + 2 < end; index += 3) push(source[index], source[index + 1], source[index + 2]);
    }
  }
  const result = new Map<number, Uint32Array>();
  groups.forEach((triangles, key) => {
    if (triangles.length > 0) result.set(key, new Uint32Array(triangles));
  });
  return result;
}

function computeNormals(positions: Float32Array, indices: Uint32Array) {
  const normals = new Float32Array(positions.length);
  for (let index = 0; index < indices.length; index += 3) {
    const a = indices[index] * 3;
    const b = indices[index + 1] * 3;
    const c = indices[index + 2] * 3;
    const abx = positions[b] - positions[a];
    const aby = positions[b + 1] - positions[a + 1];
    const abz = positions[b + 2] - positions[a + 2];
    const acx = positions[c] - positions[a];
    const acy = positions[c + 1] - positions[a + 1];
    const acz = positions[c + 2] - positions[a + 2];
    const nx = aby * acz - abz * acy;
    const ny = abz * acx - abx * acz;
    const nz = abx * acy - aby * acx;
    for (const vertex of [a, b, c]) {
      normals[vertex] += nx;
      normals[vertex + 1] += ny;
      normals[vertex + 2] += nz;
    }
  }
  for (let index = 0; index < normals.length; index += 3) {
    const length = Math.hypot(normals[index], normals[index + 1], normals[index + 2]) || 1;
    normals[index] /= length;
    normals[index + 1] /= length;
    normals[index + 2] /= length;
  }
  return normals;
}

function readLayer(layer: Json | undefined): PlateLayer | null {
  const size = asNumbers(layer?.plate_size, [0, 0]);
  const placements = asArray(layer?.texture_placements).map((item) => {
    const placement = item as Json;
    return {
      name: String(placement.texture_tag_name ?? ""),
      x: Number(placement.position_x ?? 0),
      y: Number(placement.position_y ?? 0),
      width: Number(placement.texture_size_x ?? 0),
      height: Number(placement.texture_size_y ?? 0),
    };
  }).filter((placement) => placement.name && placement.width > 0 && placement.height > 0);
  return size[0] > 0 && size[1] > 0 && placements.length > 0 ? { width: size[0], height: size[1], placements } : null;
}

function readPlates(metadata: Json, fileKey: string): DiffusePlate[] {
  const plates = Array.isArray(metadata.texture_plates) ? metadata.texture_plates : [metadata.texture_plates];
  const result: DiffusePlate[] = [];
  plates.forEach((plate, index) => {
    const set = (plate as Json | undefined)?.plate_set as Json | undefined;
    const diffuse = readLayer(set?.diffuse as Json | undefined);
    if (diffuse) {
      result.push({ key: `${fileKey}:${index}`, ...diffuse, gearstack: readLayer(set?.gearstack as Json | undefined) });
    }
  });
  return result;
}

/** Convierte los archivos de un contenedor de geometría en mallas listas para WebGL. */
export function buildGearModel(containers: Map<string, Uint8Array>[]): GearModel {
  const meshes: GearMesh[] = [];
  const plates: DiffusePlate[] = [];
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  const decoder = new TextDecoder();

  containers.forEach((files, containerIndex) => {
    const metadataBytes = files.get("render_metadata.js");
    if (!metadataBytes) return;
    let metadata: Json;
    try {
      metadata = JSON.parse(decoder.decode(metadataBytes)) as Json;
    } catch {
      return;
    }
    const filePlates = readPlates(metadata, String(containerIndex));
    plates.push(...filePlates);
    const plateKey = filePlates[0]?.key ?? null;

    for (const item of asArray((metadata.render_model as Json | undefined)?.render_meshes)) {
      const mesh = item as Json;
      const bufferInfo = asArray(mesh.vertex_buffers).map((buffer) => {
        const info = buffer as Json;
        return { data: files.get(String(info.file_name)), stride: Number(info.stride_byte_size ?? 0) };
      });
      const main = bufferInfo[0];
      const indexInfo = mesh.index_buffer as Json | undefined;
      const indexData = indexInfo ? files.get(String(indexInfo.file_name)) : undefined;
      if (!main?.data || main.stride <= 0 || !indexData) continue;

      const mainElements = streamElements(mesh, 0);
      const positionElement = mainElements.find((element) => element.semantic.endsWith("position"));
      const positions = readPositions(main.data, main.stride, positionElement, mesh);
      const vertexCount = positions.length / 3;
      const usable = bufferInfo.filter((info): info is { data: Uint8Array; stride: number } => Boolean(info.data) && info.stride > 0);
      const uvs = readTexcoords(usable, mesh, vertexCount);

      const aligned = indexData.slice();
      const source = Number(indexInfo?.value_byte_size) === 4
        ? new Uint32Array(aligned.buffer, 0, Math.floor(aligned.byteLength / 4))
        : new Uint16Array(aligned.buffer, 0, Math.floor(aligned.byteLength / 2));
      const groups = buildIndices(source, asArray(mesh.stage_part_list) as Json[], vertexCount);
      groups.forEach((indices, dyeKey) => {
        for (const vertex of indices) {
          for (let axis = 0; axis < 3; axis += 1) {
            const value = positions[vertex * 3 + axis];
            if (value < min[axis]) min[axis] = value;
            if (value > max[axis]) max[axis] = value;
          }
        }
        meshes.push({
          positions,
          normals: computeNormals(positions, indices),
          uvs,
          indices,
          plateKey,
          dyeIndex: dyeKey < 0 ? null : dyeKey,
        });
      });
    }
  });

  if (meshes.length === 0) throw new Error("El modelo no contiene geometría legible.");
  return { meshes, plates, min, max };
}

/** Las texturas vienen en PNG o JPEG (las difusas «_0» suelen ser JPEG). */
function imageType(data: Uint8Array) {
  return data[0] === 0xff && data[1] === 0xd8 ? "image/jpeg" : "image/png";
}

/**
 * Dibuja una capa en un lienzo del tamaño indicado (la máscara viene a media
 * resolución: se escala a la de la difusa para que las UV coincidan).
 */
async function drawLayer(layer: PlateLayer, images: Map<string, Uint8Array>, width: number, height: number, fill: string) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.fillStyle = fill;
  context.fillRect(0, 0, width, height);
  const scaleX = width / layer.width;
  const scaleY = height / layer.height;
  let drawn = 0;
  for (const placement of layer.placements) {
    const data = images.get(placement.name);
    if (!data) continue;
    try {
      const bitmap = await createImageBitmap(new Blob([data.slice()], { type: imageType(data) }));
      context.drawImage(bitmap, placement.x * scaleX, placement.y * scaleY, placement.width * scaleX, placement.height * scaleY);
      bitmap.close();
      drawn += 1;
    } catch {
      // Imagen ilegible: se deja el color base.
    }
  }
  return drawn > 0 ? canvas : null;
}

/**
 * Compone cada plancha: `<clave>` = difusa (relieve en gris) y `<clave>:gearstack` = máscara.
 */
export async function composePlates(plates: DiffusePlate[], textures: Map<string, Uint8Array>[]) {
  const images = new Map<string, Uint8Array>();
  textures.forEach((files) => files.forEach((data, name) => images.set(name, data)));
  const result = new Map<string, HTMLCanvasElement>();
  for (const plate of plates) {
    const diffuse = await drawLayer(plate, images, plate.width, plate.height, "#8a8f96");
    if (!diffuse) continue;
    result.set(plate.key, diffuse);
    // Sin máscara: rojo 1 = todo con el color principal.
    const mask = plate.gearstack ? await drawLayer(plate.gearstack, images, plate.width, plate.height, "#ff0000") : null;
    if (mask) result.set(`${plate.key}:gearstack`, mask);
  }
  return result;
}

export async function fetchTgxm(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal, credentials: "omit" });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return readTgxm(await response.arrayBuffer());
}
