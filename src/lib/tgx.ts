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
}

export interface GearMesh {
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  indices: Uint32Array;
  /** Clave de la plancha de difusa (para buscar su textura compuesta). */
  plateKey: string | null;
}

export interface DiffusePlate {
  key: string;
  width: number;
  height: number;
  placements: { name: string; x: number; y: number; width: number; height: number }[];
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

function readPositions(data: Uint8Array, stride: number, element: VertexElement | undefined, mesh: Json) {
  const count = Math.floor(data.byteLength / stride);
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const positions = new Float32Array(count * 3);
  const offset = element?.offset ?? 0;
  const isShort = element?.type.includes("short") ?? false;
  const scale = Number(mesh.position_scale ?? 1) || 1;
  const shift = asNumbers(mesh.position_offset, [0, 0, 0]);
  for (let vertex = 0; vertex < count; vertex += 1) {
    const base = vertex * stride + offset;
    for (let axis = 0; axis < 3; axis += 1) {
      positions[vertex * 3 + axis] = isShort
        ? (view.getInt16(base + axis * 2, true) / 32767) * scale + shift[axis]
        : view.getFloat32(base + axis * 4, true);
    }
  }
  return positions;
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

function buildIndices(source: Uint16Array | Uint32Array, parts: Json[], vertexCount: number) {
  const triangles: number[] = [];
  const seen = new Set<number>();
  for (const part of parts) {
    const start = Number(part.start_index ?? 0);
    const count = Number(part.index_count ?? 0);
    if (seen.has(start) || !isMainLod(part)) continue;
    seen.add(start);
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
          if (c === RESTART) parity = 0;
          else if (a !== RESTART) parity ^= 1;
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
  return new Uint32Array(triangles);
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

function readPlates(metadata: Json, fileKey: string): DiffusePlate[] {
  const plates = Array.isArray(metadata.texture_plates) ? metadata.texture_plates : [metadata.texture_plates];
  const result: DiffusePlate[] = [];
  plates.forEach((plate, index) => {
    const diffuse = ((plate as Json | undefined)?.plate_set as Json | undefined)?.diffuse as Json | undefined;
    const size = asNumbers(diffuse?.plate_size, [0, 0]);
    const placements = asArray(diffuse?.texture_placements).map((item) => {
      const placement = item as Json;
      return {
        name: String(placement.texture_tag_name ?? ""),
        x: Number(placement.position_x ?? 0),
        y: Number(placement.position_y ?? 0),
        width: Number(placement.texture_size_x ?? 0),
        height: Number(placement.texture_size_y ?? 0),
      };
    }).filter((placement) => placement.name && placement.width > 0 && placement.height > 0);
    if (size[0] > 0 && size[1] > 0 && placements.length > 0) {
      result.push({ key: `${fileKey}:${index}`, width: size[0], height: size[1], placements });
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

      const positionElement = streamElements(mesh, 0).find((element) => element.semantic.endsWith("position"));
      const positions = readPositions(main.data, main.stride, positionElement, mesh);
      const vertexCount = positions.length / 3;
      const usable = bufferInfo.filter((info): info is { data: Uint8Array; stride: number } => Boolean(info.data) && info.stride > 0);
      const uvs = readTexcoords(usable, mesh, vertexCount);

      const aligned = indexData.slice();
      const source = Number(indexInfo?.value_byte_size) === 4
        ? new Uint32Array(aligned.buffer, 0, Math.floor(aligned.byteLength / 4))
        : new Uint16Array(aligned.buffer, 0, Math.floor(aligned.byteLength / 2));
      const indices = buildIndices(source, asArray(mesh.stage_part_list) as Json[], vertexCount);
      if (indices.length === 0) continue;

      for (const vertex of indices) {
        for (let axis = 0; axis < 3; axis += 1) {
          const value = positions[vertex * 3 + axis];
          if (value < min[axis]) min[axis] = value;
          if (value > max[axis]) max[axis] = value;
        }
      }
      meshes.push({ positions, normals: computeNormals(positions, indices), uvs, indices, plateKey });
    }
  });

  if (meshes.length === 0) throw new Error("El modelo no contiene geometría legible.");
  return { meshes, plates, min, max };
}

/** Compone cada plancha de difusa con las imágenes PNG de los contenedores de texturas. */
export async function composePlates(plates: DiffusePlate[], textures: Map<string, Uint8Array>[]) {
  const images = new Map<string, Uint8Array>();
  textures.forEach((files) => files.forEach((data, name) => images.set(name, data)));
  const result = new Map<string, HTMLCanvasElement>();
  for (const plate of plates) {
    const canvas = document.createElement("canvas");
    canvas.width = plate.width;
    canvas.height = plate.height;
    const context = canvas.getContext("2d");
    if (!context) continue;
    context.fillStyle = "#8a8f96";
    context.fillRect(0, 0, plate.width, plate.height);
    let drawn = 0;
    for (const placement of plate.placements) {
      const data = images.get(placement.name);
      if (!data) continue;
      try {
        const bitmap = await createImageBitmap(new Blob([data.slice()], { type: "image/png" }));
        context.drawImage(bitmap, placement.x, placement.y, placement.width, placement.height);
        bitmap.close();
        drawn += 1;
      } catch {
        // PNG ilegible: se deja el gris base.
      }
    }
    if (drawn > 0) result.set(plate.key, canvas);
  }
  return result;
}

export async function fetchTgxm(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal, credentials: "omit" });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return readTgxm(await response.arrayBuffer());
}
