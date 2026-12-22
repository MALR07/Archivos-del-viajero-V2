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
  /**
   * gear = pieza teñida, decal = calcomanía, effect = luz (se suma, no tapa), glass = cristal de mira,
   * aura = humo o energía animada (en el juego se mueve; aquí, un halo tenue del color del arma).
   */
  kind: PartKind;
  /** Textura fija del efecto («vfx_…»), si la tiene. */
  effectTexture: string | null;
  /** Pieza con recorte por transparencia (bandera 0x8): agujeros, rejillas, bordes finos. */
  alphaTest: boolean;
}

interface PlateLayer {
  width: number;
  height: number;
  placements: { name: string; x: number; y: number; width: number; height: number }[];
}

export interface DiffusePlate extends PlateLayer {
  key: string;
  /**
   * Máscara «gearstack» (media resolución): R = color principal (1) o secundario (0),
   * G = brillo (lisura), B ≈ constante, A = cavidades y desgaste.
   */
  gearstack: PlateLayer | null;
  /** Mapa de normales (relieve fino), también a media resolución. */
  normal: PlateLayer | null;
}

/** Una capa de plancha ya decodificada, lista para subirla a WebGL sin mezclar el alfa. */
export interface ComposedLayer {
  width: number;
  height: number;
  /** Color de relleno RGBA (0–255) donde no hay ninguna textura colocada. */
  fill: [number, number, number, number];
  parts: { bitmap: ImageBitmap; x: number; y: number }[];
}

type Vec3 = [number, number, number];
type Vec4 = [number, number, number, number];

/**
 * Una cara del tinte. Los «remap» son [base, pendiente, mín, máx]:
 * valor = mix(mín, máx, saturate(base + pendiente · canal)).
 * `params`: x = cuánto detalle de color, y = cuánto detalle de relieve, z = metal.
 */
export interface DyeSide {
  albedo: Vec3;
  worn: Vec3;
  params: Vec4;
  wornParams: Vec4;
  roughness: Vec4;
  wornRoughness: Vec4;
  wear: Vec4;
  /** RGB del brillo propio y, en w, su intensidad. */
  emissive: Vec4;
}

/** Un tinte de Bungie (colores lineales, 0–1). */
export interface GearDye {
  primary: Vec3;
  secondary: Vec3;
  sides: [DyeSide, DyeSide];
  /** Escala (xy) y desplazamiento (zw) de las texturas de detalle sobre la UV. */
  detailTransform: Vec4;
  detailNormalTransform: Vec4;
  detailDiffuse: string | null;
  detailNormal: string | null;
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

function vec4(value: unknown, fallback: Vec4): Vec4 {
  if (!Array.isArray(value) || value.length < 4) return fallback;
  const numbers = value.slice(0, 4).map(Number);
  return numbers.every((channel) => Number.isFinite(channel)) ? [numbers[0], numbers[1], numbers[2], numbers[3]] : fallback;
}

/** Parámetros de una cara (principal o secundaria) del tinte. */
function dyeSide(properties: Json, prefix: "primary" | "secondary", albedo: Vec3): DyeSide {
  const shared = (name: string) => properties[`${prefix}_${name}`] ?? properties[name];
  return {
    albedo,
    worn: tint(shared("worn_albedo_tint")) ?? [0.1, 0.1, 0.1],
    params: vec4(properties[`${prefix}_material_params`], [0, 0, 0, 0]),
    wornParams: vec4(shared("worn_material_parameters"), [1, 1, 1, 1]),
    roughness: vec4(properties[`${prefix}_roughness_remap`], [0, 1, 0, 1]),
    wornRoughness: vec4(shared("worn_roughness_remap"), [0, 1, 0, 1]),
    wear: vec4(shared("wear_remap"), [0, 1, 0, 1]),
    emissive: vec4(properties[`${prefix}_emissive_tint_color_and_intensity_bias`], [0, 0, 0, 0]),
  };
}

function textureName(textures: Json | undefined, key: string): string | null {
  const name = (textures?.[key] as Json | undefined)?.name;
  return typeof name === "string" && name ? name : null;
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
      if (!Number.isInteger(slot) || !primary || !secondary) continue;
      const textures = dye.textures as Json | undefined;
      dyes.set(slot, {
        primary,
        secondary,
        sides: [dyeSide(properties, "primary", primary), dyeSide(properties, "secondary", secondary)],
        detailTransform: vec4(properties.detail_diffuse_transform, [1, 1, 0, 0]),
        detailNormalTransform: vec4(properties.detail_normal_transform, [1, 1, 0, 0]),
        detailDiffuse: textureName(textures, "diffuse"),
        detailNormal: textureName(textures, "normal"),
      });
    }
  }
  return dyes;
}

/**
 * Decodifica las texturas de detalle de los tintes (grano de metal, goma, desgaste…),
 * que vienen sueltas en los contenedores de `dye_index_set`.
 */
export async function decodeDetailTextures(names: string[], textures: Map<string, Uint8Array>[]) {
  const result = new Map<string, ImageBitmap>();
  for (const name of new Set(names)) {
    const data = textures.map((files) => files.get(name)).find(Boolean);
    if (!data) continue;
    try {
      result.set(name, await createImageBitmap(new Blob([data.slice()], { type: imageType(data) }), {
        premultiplyAlpha: "none",
        colorSpaceConversion: "none",
      }));
    } catch {
      // Ilegible: ese tinte se queda sin detalle.
    }
  }
  return result;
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
  // Sin tope: antes se cortaba en 24 texturas y a los objetos con más les faltaban trozos.
  return {
    geometry: [...new Set(pick(asset.geometry, geometry))],
    textures: [...new Set(pick(asset.textures, textures))],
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

/**
 * Piezas especiales según sus texturas fijas (shader.static_textures):
 * - glass: cristal de miras y lentes (cubemaps de reflejo). Vidrio oscuro que refleja.
 * - skip: humo, nubes, chispas y ondas animadas. En el juego son sutiles y se mueven; pintadas
 *   fijas salen como esferas o burbujas opacas (Brote Perfeccionado, Dulce Negocio), así que no se dibujan.
 * - effect: brillos, pinlights, retículas, hologramas: luz que se suma, con su textura si la hay.
 * undefined = pieza normal.
 */
const GLASS_TEXTURE = /cubemap|clear_coat|lens|glass/i;
const ANIMATED_FX = /smoke|wisp|cloud|noise|warp|spark|dust|ripple|gradient|flow|distort|refract/i;
const LIGHT_FX = /pinlight|reticle|illum|glow|flare|holo|light|emissive|energy|beam|flame|fire/i;

/** Humo, nebulosas y nubes: volúmenes animados que, quietos y a plena luz, tapan el arma. */
const VOLUME_FX = /smoke|nebula|cloud|wisp/i;

function specialPart(part: Json): { kind: "glass" | "aura" | "effect"; texture: string | null } | undefined {
  const statics = asArray((part.shader as Json | undefined)?.static_textures).map(String);
  if (statics.length === 0) return undefined;
  if (statics.some((name) => GLASS_TEXTURE.test(name))) return { kind: "glass", texture: null };
  const vfx = statics.filter((name) => /vfx|plate|reticle|illum/i.test(name));
  if (vfx.length === 0) return undefined;
  // Con humo o nebulosa es un aura aunque lleve también una textura de brillo (Bobina de Wardcliff).
  const volume = statics.find((name) => VOLUME_FX.test(name));
  if (volume) return { kind: "aura", texture: volume };
  const light = statics.find((name) => LIGHT_FX.test(name) && !ANIMATED_FX.test(name));
  if (light) return { kind: "effect", texture: light };
  if (statics.every((name) => ANIMATED_FX.test(name) || !/vfx|plate/i.test(name))) {
    return { kind: "aura", texture: statics.find((name) => ANIMATED_FX.test(name) && !/gradient/i.test(name)) ?? null };
  }
  return { kind: "effect", texture: vfx.find((name) => !/gradient/i.test(name)) ?? null };
}

/** Pieza con difusa y máscara propias (texturas fijas «…_dif» + «…_mrc»): no usa las planchas del objeto. */
function ownMaterialPart(part: Json): boolean {
  const statics = asArray((part.shader as Json | undefined)?.static_textures).map(String);
  return statics.some((name) => /_dif(fuse)?$/i.test(name)) && statics.some((name) => /_mrc$/i.test(name));
}

export type PartKind = "gear" | "decal" | "effect" | "glass" | "aura";

interface PartGroup {
  kind: PartKind;
  dyeIndex: number | null;
  effectTexture: string | null;
  alphaTest: boolean;
  triangles: number[];
}

/**
 * Fases de render del motor (stage_part_offsets reparte las piezas entre 24 fases). Comprobado
 * con las piezas: 0 = metal opaco (gbuffer), 1-2 = calcomanías, 6 = calcomanías que suman luz,
 * 7 = transparentes (cristal, pinlights, efectos), 16 = retícula. El resto (3 sombras,
 * 8 distorsión, 9, 12 profundidad, 23…) son copias para otras pasadas o efectos de pantalla.
 */
const DRAWN_STAGES = new Set([0, 1, 2, 6, 7, 16]);

function stageFinder(offsets: unknown) {
  const list = asNumbers(offsets, []);
  if (list.length < 2) return () => -1;
  return (partIndex: number) => {
    for (let stage = 0; stage < list.length - 1; stage += 1) {
      if (partIndex >= list[stage] && partIndex < list[stage + 1]) return stage;
    }
    return -1;
  };
}

/** Triángulos agrupados por tipo de pieza, tinte (gear_dye_change_color_index) y textura de efecto. */
function buildIndices(source: Uint16Array | Uint32Array, parts: Json[], vertexCount: number, allEffects: boolean, stageOffsets: unknown) {
  const groups = new Map<string, PartGroup>();
  const stageOf = stageFinder(stageOffsets);
  // Las piezas se solapan (la misma tira puede aparecer dentro de otra más larga que empieza
  // en el mismo índice). Se recuerda qué posiciones ya se han convertido en triángulos.
  const covered = new Set<number>();
  for (const [partIndex, part] of parts.entries()) {
    const start = Number(part.start_index ?? 0);
    const count = Number(part.index_count ?? 0);
    if (!isMainLod(part) || count <= 0) continue;
    const changeIndex = Number(part.gear_dye_change_color_index);
    const dyeIndex = Number.isInteger(changeIndex) && changeIndex >= 0 ? changeIndex : null;
    const stage = stageOf(partIndex);
    let kind: PartKind;
    let texture: string | null = null;
    if (stage >= 0) {
      if (!DRAWN_STAGES.has(stage)) continue;
      if (stage === 1 || stage === 2) {
        kind = "decal";
      } else if (stage === 0) {
        kind = allEffects ? "effect" : isDecal(part) || dyeIndex === null ? "decal" : "gear";
      } else {
        // Transparentes, retícula y calcomanías de luz: según sus texturas fijas.
        const special = specialPart(part);
        // Sin textura y con planchas: capa de barniz sobre una pieza ya dibujada (se omite).
        if (!special && !allEffects) continue;
        kind = special?.kind ?? "effect";
        texture = special?.texture ?? null;
      }
    } else {
      // Sin fases en los metadatos: la bandera 0x10 (brillo/pinlight en Spasm) marca efectos.
      const special = (Number(part.flags) & 0x10) !== 0 ? specialPart(part) : undefined;
      kind = special?.kind ?? (allEffects ? "effect" : isDecal(part) || dyeIndex === null ? "decal" : "gear");
      texture = kind === "effect" || kind === "aura" ? special?.texture ?? null : null;
    }
    // Recorte por transparencia solo en las piezas que lo piden (bandera 0x8, como en Spasm).
    const alphaTest = (Number(part.flags) & 0x8) !== 0;
    const key = `${kind}:${kind === "decal" ? "" : dyeIndex}:${texture ?? ""}:${alphaTest ? 1 : 0}`;
    const group = groups.get(key) ?? { kind, dyeIndex: kind === "decal" ? null : dyeIndex, effectTexture: texture, alphaTest, triangles: [] };
    groups.set(key, group);
    const triangles = group.triangles;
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
        if (!covered.has(index)) {
          covered.add(index);
          if (parity === 0) push(a, b, c);
          else push(b, a, c);
        }
        parity ^= 1;
      }
    } else {
      for (let index = start; index + 2 < end; index += 3) {
        if (covered.has(index)) continue;
        covered.add(index);
        push(source[index], source[index + 1], source[index + 2]);
      }
    }
  }
  return [...groups.values()]
    .filter((group) => group.triangles.length > 0)
    .map((group) => ({ ...group, indices: new Uint32Array(group.triangles) }));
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
      result.push({
        key: `${fileKey}:${index}`,
        ...diffuse,
        gearstack: readLayer(set?.gearstack as Json | undefined),
        normal: readLayer(set?.normal as Json | undefined),
      });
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
      // Pieza sin ninguna plancha de textura: es un efecto (tarjetas de brillo o retícula).
      const partList = asArray(mesh.stage_part_list) as Json[];
      // Manos y cuello genéricos del jugador: traen su propio material (player_gloves_dif/_mrc,
      // collar_diffuse/_mrc) y ninguna plancha. No son efectos de luz (salían como manos de neón):
      // se pintan como pieza teñida, sin plancha.
      const ownMaterial = partList.some((part) => ownMaterialPart(part));
      const groups = buildIndices(source, partList, vertexCount, plateKey === null && !ownMaterial, mesh.stage_part_offsets);
      for (const group of groups) {
        const { indices } = group;
        // Los efectos no cuentan para el encuadre: algunos son planos enormes de luz.
        if (group.kind !== "effect" && group.kind !== "aura") {
          for (const vertex of indices) {
            for (let axis = 0; axis < 3; axis += 1) {
              const value = positions[vertex * 3 + axis];
              if (value < min[axis]) min[axis] = value;
              if (value > max[axis]) max[axis] = value;
            }
          }
        }
        meshes.push({
          positions,
          normals: computeNormals(positions, indices),
          uvs,
          indices,
          plateKey: ownMaterial || group.kind === "effect" || group.kind === "aura" || group.kind === "glass" ? null : plateKey,
          dyeIndex: group.dyeIndex,
          kind: group.kind,
          effectTexture: group.effectTexture,
          alphaTest: group.alphaTest,
        });
      }
    }
  });

  if (meshes.length === 0) throw new Error("El modelo no contiene geometría legible.");
  // Solo efectos (raro): se encuadran ellos.
  if (!Number.isFinite(min[0])) {
    for (const mesh of meshes) {
      for (const vertex of mesh.indices) {
        for (let axis = 0; axis < 3; axis += 1) {
          const value = mesh.positions[vertex * 3 + axis];
          if (value < min[axis]) min[axis] = value;
          if (value > max[axis]) max[axis] = value;
        }
      }
    }
  }
  return { meshes, plates, min, max };
}

/** Las texturas vienen en PNG o JPEG (las difusas «_0» suelen ser JPEG). */
function imageType(data: Uint8Array) {
  return data[0] === 0xff && data[1] === 0xd8 ? "image/jpeg" : "image/png";
}

/**
 * Decodifica las texturas de una capa a su tamaño de plancha. No se pinta en un lienzo 2D:
 * el lienzo mezcla el alfa con el fondo y estropea la máscara (su alfa es el desgaste).
 */
async function decodeLayer(layer: PlateLayer, images: Map<string, Uint8Array>, fill: ComposedLayer["fill"]) {
  const parts: ComposedLayer["parts"] = [];
  for (const placement of layer.placements) {
    const data = images.get(placement.name);
    if (!data || placement.x + placement.width > layer.width || placement.y + placement.height > layer.height) continue;
    try {
      const bitmap = await createImageBitmap(new Blob([data.slice()], { type: imageType(data) }), {
        premultiplyAlpha: "none",
        colorSpaceConversion: "none",
        resizeWidth: placement.width,
        resizeHeight: placement.height,
      });
      parts.push({ bitmap, x: placement.x, y: placement.y });
    } catch {
      // Imagen ilegible: se queda el color de relleno.
    }
  }
  return parts.length > 0 ? { width: layer.width, height: layer.height, fill, parts } : null;
}

/**
 * Compone cada plancha: `<clave>` = difusa (relieve en gris), `<clave>:gearstack` = máscara
 * y `<clave>:normal` = mapa de normales. Quien las use debe cerrar los ImageBitmap.
 */
export async function composePlates(plates: DiffusePlate[], textures: Map<string, Uint8Array>[]) {
  const images = new Map<string, Uint8Array>();
  textures.forEach((files) => files.forEach((data, name) => images.set(name, data)));
  const result = new Map<string, ComposedLayer>();
  for (const plate of plates) {
    const diffuse = await decodeLayer(plate, images, [138, 143, 150, 255]);
    if (!diffuse) continue;
    result.set(plate.key, diffuse);
    // Sin máscara: todo con el color principal, brillo medio y sin cavidades.
    const mask = plate.gearstack ? await decodeLayer(plate.gearstack, images, [255, 128, 32, 255]) : null;
    if (mask) result.set(`${plate.key}:gearstack`, mask);
    const normal = plate.normal ? await decodeLayer(plate.normal, images, [128, 128, 255, 255]) : null;
    if (normal) result.set(`${plate.key}:normal`, normal);
  }
  return result;
}

export async function fetchTgxm(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal, credentials: "omit" });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return readTgxm(await response.arrayBuffer());
}
