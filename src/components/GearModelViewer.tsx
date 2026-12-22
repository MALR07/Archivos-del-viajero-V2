import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { RarityTier } from "../lib/rarity";
import { mannequinFiles, type ArmorSlot } from "../lib/mannequin";
import {
  buildGearModel,
  composePlates,
  decodeDetailTextures,
  fetchGearDyes,
  fetchTgxm,
  geometryUrl,
  selectAssetFiles,
  textureUrl,
  type DyeSide,
  type GearAsset,
  type GearDye,
  type GearModel,
} from "../lib/tgx";

interface GearModelViewerProps {
  itemHash: string;
  title: string;
  tier: RarityTier;
  /** Armaduras: clase (0 Titán, 1 Cazador, 2 Hechicero) y ranura, para montar el maniquí. */
  classType?: number | null;
  armorSlot?: ArmorSlot | null;
  /** Se llama si el objeto no tiene modelo o el navegador no puede mostrarlo. */
  onUnavailable: () => void;
}

/** Campo de visión vertical de la cámara (radianes). */
const FOV = 0.62;

const TIER_RIM: Record<RarityTier, [number, number, number]> = {
  exotic: [0.95, 0.82, 0.36],
  legendary: [0.62, 0.42, 0.78],
  rare: [0.36, 0.55, 0.85],
  uncommon: [0.33, 0.6, 0.38],
  common: [0.8, 0.8, 0.8],
  unknown: [0.7, 0.75, 0.8],
};

const VERTEX_SHADER = `#version 300 es
in vec3 aPosition;
in vec3 aNormal;
in vec2 aUv;
uniform mat4 uProjection;
uniform mat4 uModelView;
out vec3 vNormal;
out vec2 vUv;
out vec3 vView;
void main() {
  vec4 position = uModelView * vec4(aPosition, 1.0);
  vNormal = mat3(uModelView) * aNormal;
  vUv = aUv;
  vView = -position.xyz;
  gl_Position = uProjection * position;
}`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec3 vNormal;
in vec2 vUv;
in vec3 vView;
uniform sampler2D uTexture;
uniform sampler2D uMask;
uniform sampler2D uNormalMap;
uniform sampler2D uDetail;
uniform sampler2D uDetailNormal;
uniform bool uHasTexture;
uniform bool uHasMask;
uniform bool uHasNormal;
uniform bool uHasDetail;
uniform bool uHasDetailNormal;
uniform bool uDyed;
uniform bool uGhost;
uniform bool uAlphaTest;
// Las dos caras del tinte de la ranura (0 = principal, 1 = secundaria).
uniform vec3 uAlbedo[2];
uniform vec3 uWorn[2];
uniform vec4 uParams[2];
uniform vec4 uWornParams[2];
uniform vec4 uRough[2];
uniform vec4 uWornRough[2];
uniform vec4 uWear[2];
// Qué cara se usa: 0 = la de la pieza (uSide); 1 = máscara R alta → secundaria; 2 = R alta → principal.
uniform int uSideMode;
uniform int uSide;
uniform vec4 uDetailXf;
uniform vec4 uDetailNormalXf;
uniform vec3 uRim;
// Piezas de efecto (brillo, energía, retícula): se pintan como luz que se suma.
uniform bool uEffect;
// Auras (humo, nebulosa, energía animada): halo tenue que se desvanece en los planos vistos de canto.
uniform bool uAura;
uniform float uAuraStrength;
// Cristal de miras y lentes: vidrio oscuro con reflejos.
uniform bool uGlass;
uniform bool uHasEffectTexture;
uniform sampler2D uEffectTexture;
uniform vec3 uEmissive;
out vec4 outColor;

// Curvas de Bungie: [base, pendiente, mín, máx].
float remap(float x, vec4 r) { return mix(r.z, r.w, clamp(r.x + r.y * x, 0.0, 1.0)); }

// Relieve fino del mapa de normales, sin tangentes en la malla (marco cotangente).
vec3 perturb(vec3 n, vec3 p, vec2 uv, float detailAmount) {
  vec3 dp1 = dFdx(p);
  vec3 dp2 = dFdy(p);
  vec2 duv1 = dFdx(uv);
  vec2 duv2 = dFdy(uv);
  vec3 dp2perp = cross(dp2, n);
  vec3 dp1perp = cross(n, dp1);
  vec3 t = dp2perp * duv1.x + dp1perp * duv2.x;
  vec3 b = dp2perp * duv1.y + dp1perp * duv2.y;
  float scale = max(dot(t, t), dot(b, b));
  if (scale < 1e-20) return n;
  float inv = inversesqrt(scale);
  vec3 m = texture(uNormalMap, uv).xyz * 2.0 - 1.0;
  m.xy *= 0.85;
  // Relieve de detalle del tinte (grano del metal, goma…), repetido sobre la pieza.
  if (uDyed && uHasDetailNormal && detailAmount > 0.0) {
    vec2 d = texture(uDetailNormal, uv * uDetailNormalXf.xy + uDetailNormalXf.zw).xy * 2.0 - 1.0;
    m.xy += d * detailAmount * 0.6;
  }
  return normalize(mat3(t * inv, b * inv, n) * m);
}

// Estudio: cielo claro arriba, suelo oscuro abajo y un foco cuadrado (como en el inspector del juego).
vec3 environment(vec3 r) {
  vec3 sky = mix(vec3(0.30, 0.32, 0.36), vec3(0.92, 0.95, 1.0), smoothstep(0.0, 0.85, r.y));
  vec3 ground = mix(vec3(0.20, 0.19, 0.18), vec3(0.04), smoothstep(0.0, -0.55, r.y));
  vec3 env = r.y >= 0.0 ? sky : ground;
  env += vec3(1.4) * smoothstep(0.93, 0.99, dot(r, normalize(vec3(0.45, 0.55, 0.7))));
  env += vec3(0.5) * smoothstep(0.9, 0.99, dot(r, normalize(vec3(-0.7, 0.1, 0.5))));
  return env;
}

void main() {
  vec3 normal = normalize(vNormal);
  vec3 view = normalize(vView);
  if (dot(normal, view) < 0.0) normal = -normal;
  if (uGlass) {
    // Vidrio de la mira: casi negro de frente, reflejo del estudio en los ángulos rasantes.
    float ndvGlass = max(dot(normal, view), 0.0);
    float fresnelGlass = 0.04 + 0.96 * pow(1.0 - ndvGlass, 5.0);
    vec3 glass = vec3(0.015, 0.022, 0.03) + environment(reflect(-view, normal)) * mix(0.1, 0.9, fresnelGlass);
    outColor = vec4(pow(clamp(glass, 0.0, 1.0), vec3(1.0 / 2.2)), mix(0.8, 1.0, fresnelGlass));
    return;
  }
  if (uEffect && uAura) {
    // En el juego el humo se mueve y se mezcla; quieto, solo se deja una veladura del color del efecto.
    float wisp = uHasEffectTexture ? dot(texture(uEffectTexture, vUv).rgb, vec3(0.3333)) : 0.35;
    float facing = abs(dot(normal, view));
    vec3 haze = uEmissive * (wisp * mix(wisp, 1.0, 0.35) * mix(facing * facing, facing, 0.5) * uAuraStrength);
    outColor = vec4(haze, max(haze.r, max(haze.g, haze.b)));
    return;
  }
  if (uEffect) {
    // Sin textura: un brillo tenue que se desvanece en los bordes vistos de canto.
    float glow = uHasEffectTexture ? dot(texture(uEffectTexture, vUv).rgb, vec3(0.3333)) : 0.3 * abs(dot(normal, view));
    vec3 light = uEmissive * glow * 0.85;
    outColor = vec4(light, max(light.r, max(light.g, light.b)));
    return;
  }
  // Máscara gearstack (Bungie): R = oclusión, G = lisura, B = transparencia (< 32) y emisivo
  // (> 40), A = metal de lo no teñido (< 32), tinte (≥ 40) y desgaste (≥ 48). Umbrales de Spasm.
  vec4 stack = uHasMask && !uGhost ? texture(uMask, vUv) : vec4(1.0, 0.5, 0.125, 1.0);
  float stackB = stack.b * 255.0;
  float stackA = stack.a * 255.0;
  float dyeMask = step(40.0, stackA);
  // Recorte solo en las piezas marcadas (bandera 0x8); en el resto B bajo no significa nada.
  if (uAlphaTest && !uGhost && stackB < 32.0 && mix(1.0, stackB / 32.0, dyeMask) < 0.5) discard;
  float emission = stackB > 40.0 ? clamp((stackB - 40.0) / 215.0, 0.0, 1.0) : 0.0;
  bool undyed = stackA < 40.0;
  float wearInput = clamp((stackA - 48.0) / 207.0, 0.0, 1.0);
  float sideB = uSideMode == 0 ? float(uSide) : (uSideMode == 1 ? step(0.5, stack.r) : 1.0 - step(0.5, stack.r));
  vec4 params = mix(uParams[0], uParams[1], sideB);
  if (uHasNormal && !uGhost) normal = perturb(normal, -vView, vUv, params.y);
  if (dot(normal, view) < 0.0) normal = normalize(normal + view * (0.01 - dot(normal, view)));

  // Todo en espacio lineal; al final se pasa a sRGB.
  vec3 texel = uHasTexture ? texture(uTexture, vUv).rgb : vec3(0.48);
  vec3 base = pow(uHasTexture ? texel : vec3(0.56, 0.58, 0.61), vec3(2.2));
  float metal = 0.1;
  float roughness = 0.6;
  if (uDyed && undyed) {
    // Zona sin teñir (tornillos, piezas de metal desnudo): la difusa tal cual y su metal.
    metal = clamp(stackA / 32.0, 0.0, 1.0);
    roughness = 1.0 - stack.g;
  } else if (uDyed) {
    // La difusa «gbit» es gris: aporta relieve y suciedad. Mezcla «overlay» de Spasm (Bungie):
    // tinte · saturate(difusa · 4) + saturate(difusa − 0,25), en lineal.
    vec3 detail = vec3(1.0);
    if (uHasDetail && params.x > 0.0) {
      detail = mix(vec3(1.0), texture(uDetail, vUv * uDetailXf.xy + uDetailXf.zw).rgb * 2.0, params.x);
    }
    // Desgaste: la curva da cuánto queda intacto; en lo gastado asoma el material gastado.
    float worn = 1.0 - remap(wearInput, mix(uWear[0], uWear[1], sideB));
    vec3 albedo = mix(uAlbedo[0], uAlbedo[1], sideB);
    vec3 wornAlbedo = mix(uWorn[0], uWorn[1], sideB);
    vec3 dye = mix(albedo, wornAlbedo, worn) * detail;
    base = clamp(dye * clamp(base * 4.0, 0.0, 1.0) + clamp(base - 0.25, 0.0, 1.0), 0.0, 1.0);
    metal = mix(params.z, mix(uWornParams[0], uWornParams[1], sideB).z, worn);
    roughness = mix(remap(stack.g, mix(uRough[0], uRough[1], sideB)), remap(stack.g, mix(uWornRough[0], uWornRough[1], sideB)), worn);
  }
  // Si R hace de máscara de caras, no es oclusión.
  float occlusion = uSideMode == 0 ? mix(1.0, stack.r, 0.85) : 1.0;
  // Maniquí: gris pizarra mate, para que la pieza que se mira destaque.
  if (uGhost) { base = vec3(0.035, 0.04, 0.047); metal = 0.0; roughness = 0.7; }
  float gloss = 1.0 - clamp(roughness, 0.04, 1.0);

  vec3 keyLight = normalize(vec3(0.45, 0.75, 0.6));
  vec3 fillLight = normalize(vec3(-0.6, -0.2, 0.4));
  float ndv = max(dot(normal, view), 0.0);
  float lambert = max(dot(normal, keyLight), 0.0) * 1.1 + max(dot(normal, fillLight), 0.0) * 0.35;
  vec3 f0 = mix(vec3(0.04), base, metal);
  vec3 fresnel = f0 + (1.0 - f0) * pow(1.0 - ndv, 5.0) * gloss * 0.6;
  float shininess = mix(6.0, 220.0, gloss * gloss);
  float highlight = pow(max(dot(normal, normalize(keyLight + view)), 0.0), shininess) * (0.15 + 1.6 * gloss * gloss);
  vec3 reflection = environment(reflect(-view, normal)) * mix(0.12, 1.0, gloss);
  vec3 color = base * (1.0 - metal) * (0.22 + lambert) + fresnel * (reflection + vec3(highlight));
  color *= occlusion;
  // Zonas que brillan solas (B por encima del corte), con el color emisivo del tinte.
  if (uDyed && !uGhost) color += uEmissive * emission * 2.0;
  // Borde con el color de la rareza: muy suave, solo para separar la silueta del fondo.
  float rim = pow(1.0 - ndv, 4.0);
  color += mix(vec3(0.6), pow(uRim, vec3(2.2)), 0.35) * rim * 0.12;
  outColor = vec4(pow(clamp(color, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
}`;

type Matrix = Float32Array;

function perspective(fov: number, aspect: number, near: number, far: number): Matrix {
  const f = 1 / Math.tan(fov / 2);
  const range = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * range, -1, 0, 0, 2 * far * near * range, 0]);
}

function multiply(a: Matrix, b: Matrix): Matrix {
  const out = new Float32Array(16);
  for (let column = 0; column < 4; column += 1) {
    for (let row = 0; row < 4; row += 1) {
      let sum = 0;
      for (let k = 0; k < 4; k += 1) sum += a[k * 4 + row] * b[column * 4 + k];
      out[column * 4 + row] = sum;
    }
  }
  return out;
}

function rotationX(angle: number): Matrix {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
}

function rotationY(angle: number): Matrix {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
}

function translation(x: number, y: number, z: number): Matrix {
  return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
}

function uniformScale(value: number): Matrix {
  return new Float32Array([value, 0, 0, 0, 0, value, 0, 0, 0, 0, value, 0, 0, 0, 0, 1]);
}

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("No se pudo crear el shader.");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? "Shader inválido.");
  return shader;
}

interface UploadedMesh {
  vao: WebGLVertexArrayObject;
  count: number;
  plateKey: string | null;
  dyeIndex: number | null;
  ghost: boolean;
  effect: boolean;
  aura: boolean;
  glass: boolean;
  effectTexture: string | null;
  alphaTest: boolean;
}

/**
 * Ranura de tinte (slot_type_index) para cada gear_dye_change_color_index; par = cara principal,
 * impar = secundaria. Comprobado comparando con las capturas oficiales de la API:
 * - Armaduras: 0/1 → ranura 0 (armadura), 2/3 → 1 (tela), 4/5 → 2 (traje).
 * - Armas: 0/1 → ranura 1 y 2/3 → ranura 0 (As de Picas, Izanagi, Gjallarhorn, Telesto, Mitoclasto).
 * `__tgxDebug` (solo para pruebas desde la consola) permite cambiarlo: { sideMode: 0|1|2, slots: [...] }.
 */
interface DyeLayout {
  sideMode: number;
  slots: number[];
}
const ARMOR_SLOTS = [0, 0, 1, 1, 2, 2, 3, 3];
const WEAPON_SLOTS = [1, 1, 0, 0, 2, 2, 3, 3];
function dyeLayout(armor = false): DyeLayout {
  const debug = (window as unknown as { __tgxDebug?: Partial<DyeLayout> }).__tgxDebug;
  return { sideMode: 0, slots: armor ? ARMOR_SLOTS : WEAPON_SLOTS, ...debug };
}

/** ¿El tinte trae un color de brillo propio (no blanco ni negro puros)? */
function hasEmissiveTint(side: DyeSide | undefined): boolean {
  if (!side) return false;
  const [r, g, b] = side.emissive;
  const high = Math.max(r, g, b);
  const low = Math.min(r, g, b);
  return high >= 0.05 && low <= 0.95 && high - low > 0.15;
}

/** Color del brillo: el emisivo del tinte; si es blanco puro o negro, un blanco cálido. */
function emissiveColor(side: DyeSide | undefined): [number, number, number] {
  const fallback: [number, number, number] = [1, 0.9, 0.75];
  if (!side) return fallback;
  const [r, g, b] = side.emissive;
  const high = Math.max(r, g, b);
  const low = Math.min(r, g, b);
  return high < 0.05 || low > 0.95 ? fallback : [r, g, b];
}

function dyeFor(dyes: Map<number, GearDye>, index: number | null, layout = dyeLayout()): { dye: GearDye; side: DyeSide; sideIndex: number } | null {
  if (index === null) return null;
  const dye = dyes.get(layout.slots[index] ?? Math.floor(index / 2));
  return dye ? { dye, side: dye.sides[index % 2], sideIndex: index % 2 } : null;
}

export default function GearModelViewer({ itemHash, title, tier, classType, armorSlot, onUnavailable }: GearModelViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const orbit = useRef({ yaw: -0.6, pitch: 0.12, zoom: 1, touched: false });
  const dragStart = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  const [status, setStatus] = useState<"loading" | "ready">("loading");
  const [dragging, setDragging] = useState(false);
  const unavailable = useRef(onUnavailable);
  unavailable.current = onUnavailable;

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true });
    if (!canvas || !gl) {
      unavailable.current();
      return;
    }
    const controller = new AbortController();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let disposed = false;
    const meshes: UploadedMesh[] = [];
    const textures = new Map<string, WebGLTexture>();
    const buffers: WebGLBuffer[] = [];
    let program: WebGLProgram | null = null;
    let model: GearModel | null = null;
    let dyes = new Map<number, GearDye>();
    let bounds: { min: number[]; max: number[] } | null = null;

    function fail() {
      if (!disposed) unavailable.current();
    }

    function upload(target: GearModel, ghost = false) {
      if (!program) {
        const glProgram = gl!.createProgram();
        if (!glProgram) throw new Error("No se pudo crear el programa WebGL.");
        gl!.attachShader(glProgram, compile(gl!, gl!.VERTEX_SHADER, VERTEX_SHADER));
        gl!.attachShader(glProgram, compile(gl!, gl!.FRAGMENT_SHADER, FRAGMENT_SHADER));
        gl!.bindAttribLocation(glProgram, 0, "aPosition");
        gl!.bindAttribLocation(glProgram, 1, "aNormal");
        gl!.bindAttribLocation(glProgram, 2, "aUv");
        gl!.linkProgram(glProgram);
        if (!gl!.getProgramParameter(glProgram, gl!.LINK_STATUS)) throw new Error("No se pudo enlazar el shader.");
        program = glProgram;
      }

      for (const mesh of target.meshes) {
        // El maniquí no lleva efectos de luz.
        if (ghost && (mesh.kind === "effect" || mesh.kind === "aura" || mesh.kind === "glass")) continue;
        const vao = gl!.createVertexArray();
        if (!vao) continue;
        gl!.bindVertexArray(vao);
        const attributes: [Float32Array, number][] = [[mesh.positions, 3], [mesh.normals, 3], [mesh.uvs, 2]];
        attributes.forEach(([data, size], location) => {
          const buffer = gl!.createBuffer();
          if (!buffer) return;
          buffers.push(buffer);
          gl!.bindBuffer(gl!.ARRAY_BUFFER, buffer);
          gl!.bufferData(gl!.ARRAY_BUFFER, data, gl!.STATIC_DRAW);
          gl!.enableVertexAttribArray(location);
          gl!.vertexAttribPointer(location, size, gl!.FLOAT, false, 0, 0);
        });
        const indexBuffer = gl!.createBuffer();
        if (indexBuffer) {
          buffers.push(indexBuffer);
          gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER, indexBuffer);
          gl!.bufferData(gl!.ELEMENT_ARRAY_BUFFER, mesh.indices, gl!.STATIC_DRAW);
        }
        gl!.bindVertexArray(null);
        meshes.push({
          vao,
          count: mesh.indices.length,
          plateKey: ghost ? null : mesh.plateKey,
          dyeIndex: ghost ? null : mesh.dyeIndex,
          ghost,
          effect: mesh.kind === "effect" || mesh.kind === "aura",
          aura: mesh.kind === "aura",
          glass: mesh.kind === "glass",
          effectTexture: mesh.effectTexture,
          alphaTest: !ghost && mesh.alphaTest,
        });
      }
    }

    function draw(time: number) {
      frame = 0;
      if (disposed || !program || !model) return;
      const width = Math.max(1, Math.round(canvas!.clientWidth * Math.min(window.devicePixelRatio, 2)));
      const height = Math.max(1, Math.round(canvas!.clientHeight * Math.min(window.devicePixelRatio, 2)));
      if (canvas!.width !== width || canvas!.height !== height) {
        canvas!.width = width;
        canvas!.height = height;
      }
      const state = orbit.current;
      if (!state.touched && !reducedMotion) state.yaw += 0.004;

      // Encuadre: la pieza o, si hay maniquí, el cuerpo entero de cabeza a pies.
      const { min, max } = bounds ?? model;
      const extent = [0, 1, 2].map((axis) => max[axis] - min[axis]);
      const size = Math.max(...extent) || 1;
      const center = [0, 1, 2].map((axis) => (min[axis] + max[axis]) / 2);
      const bob = reducedMotion || state.touched ? 0 : Math.sin(time / 1400) * 0.015;
      // Distancia de cámara para que quepa entero al girar: el radio horizontal (X-Y, el plano
      // en el que gira) contra el campo horizontal, y la altura (Z) contra el vertical.
      const scale = 1.6 / size;
      const radius = 0.5 * Math.hypot(extent[0], extent[1]) * scale;
      const halfHeight = 0.5 * extent[2] * scale;
      const tanV = Math.tan(FOV / 2);
      const tanH = tanV * (width / height);
      const fit = Math.max(radius / tanH + radius * 0.35, halfHeight / tanV + radius * 0.35, 1.2) * 1.08;
      // Los modelos de Bungie tienen Z hacia arriba: se gira -90º en X para tener Y arriba.
      let modelView = translation(-center[0], -center[1], -center[2]);
      modelView = multiply(uniformScale(scale), modelView);
      modelView = multiply(rotationX(-Math.PI / 2), modelView);
      modelView = multiply(rotationY(state.yaw), modelView);
      modelView = multiply(rotationX(state.pitch), modelView);
      modelView = multiply(translation(0, bob, -fit / state.zoom), modelView);

      gl!.viewport(0, 0, width, height);
      gl!.clearColor(0, 0, 0, 0);
      gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
      gl!.enable(gl!.DEPTH_TEST);
      gl!.disable(gl!.CULL_FACE);
      gl!.useProgram(program);
      gl!.uniformMatrix4fv(gl!.getUniformLocation(program, "uProjection"), false, perspective(FOV, width / height, 0.05, 50));
      gl!.uniformMatrix4fv(gl!.getUniformLocation(program, "uModelView"), false, modelView);
      gl!.uniform3fv(gl!.getUniformLocation(program, "uRim"), TIER_RIM[tier]);
      gl!.uniform1i(gl!.getUniformLocation(program, "uTexture"), 0);
      gl!.uniform1i(gl!.getUniformLocation(program, "uMask"), 1);
      gl!.uniform1i(gl!.getUniformLocation(program, "uNormalMap"), 2);
      gl!.uniform1i(gl!.getUniformLocation(program, "uDetail"), 3);
      gl!.uniform1i(gl!.getUniformLocation(program, "uDetailNormal"), 4);
      const location = (name: string) => gl!.getUniformLocation(program!, name);
      const hasTextureLocation = location("uHasTexture");
      const hasMaskLocation = location("uHasMask");
      const hasNormalLocation = location("uHasNormal");
      const hasDetailLocation = location("uHasDetail");
      const hasDetailNormalLocation = location("uHasDetailNormal");
      const dyedLocation = location("uDyed");
      const ghostLocation = location("uGhost");
      const alphaTestLocation = location("uAlphaTest");
      const sideLocation = location("uSide");
      const layout = dyeLayout(classType !== null && classType !== undefined);
      gl!.uniform1i(location("uSideMode"), layout.sideMode);
      const pair = (pick: (side: DyeSide) => number[]) => (dye: GearDye) => new Float32Array([...pick(dye.sides[0]), ...pick(dye.sides[1])]);
      const pairs = {
        albedo: pair((side) => side.albedo),
        worn: pair((side) => side.worn),
        params: pair((side) => side.params),
        wornParams: pair((side) => side.wornParams),
        rough: pair((side) => side.roughness),
        wornRough: pair((side) => side.wornRoughness),
        wear: pair((side) => side.wear),
      };
      const sideLocations = {
        albedo: location("uAlbedo"),
        worn: location("uWorn"),
        params: location("uParams"),
        wornParams: location("uWornParams"),
        rough: location("uRough"),
        wornRough: location("uWornRough"),
        wear: location("uWear"),
        detailXf: location("uDetailXf"),
        detailNormalXf: location("uDetailNormalXf"),
      };
      const bind = (unit: number, texture: WebGLTexture | undefined) => {
        gl!.activeTexture(gl!.TEXTURE0 + unit);
        gl!.bindTexture(gl!.TEXTURE_2D, texture ?? null);
      };
      const effectLocation = location("uEffect");
      const hasEffectTextureLocation = location("uHasEffectTexture");
      const emissiveLocation = location("uEmissive");
      gl!.uniform1i(location("uEffectTexture"), 5);
      gl!.uniform1i(effectLocation, 0);
      gl!.disable(gl!.BLEND);
      gl!.depthMask(true);
      const glassLocation = location("uGlass");
      gl!.uniform1i(glassLocation, 0);
      for (const mesh of meshes) {
        if (mesh.effect || mesh.glass) continue;
        const texture = mesh.plateKey ? textures.get(mesh.plateKey) : undefined;
        const mask = mesh.plateKey ? textures.get(`${mesh.plateKey}:gearstack`) : undefined;
        const normalMap = mesh.plateKey ? textures.get(`${mesh.plateKey}:normal`) : undefined;
        const dyed = dyeFor(dyes, mesh.dyeIndex, layout);
        const detail = dyed?.dye.detailDiffuse ? textures.get(`detail:${dyed.dye.detailDiffuse}`) : undefined;
        const detailNormal = dyed?.dye.detailNormal ? textures.get(`detail:${dyed.dye.detailNormal}`) : undefined;
        bind(0, texture);
        bind(1, mask);
        bind(2, normalMap);
        bind(3, detail);
        bind(4, detailNormal);
        gl!.uniform1i(hasTextureLocation, texture ? 1 : 0);
        gl!.uniform1i(hasMaskLocation, mask ? 1 : 0);
        gl!.uniform1i(hasNormalLocation, normalMap ? 1 : 0);
        gl!.uniform1i(hasDetailLocation, detail ? 1 : 0);
        gl!.uniform1i(hasDetailNormalLocation, detailNormal ? 1 : 0);
        gl!.uniform1i(dyedLocation, dyed ? 1 : 0);
        gl!.uniform1i(ghostLocation, mesh.ghost ? 1 : 0);
        gl!.uniform1i(alphaTestLocation, mesh.alphaTest ? 1 : 0);
        if (dyed) {
          const { dye, side, sideIndex } = dyed;
          gl!.uniform1i(sideLocation, sideIndex);
          gl!.uniform3fv(sideLocations.albedo, pairs.albedo(dye));
          gl!.uniform3fv(sideLocations.worn, pairs.worn(dye));
          gl!.uniform4fv(sideLocations.params, pairs.params(dye));
          gl!.uniform4fv(sideLocations.wornParams, pairs.wornParams(dye));
          gl!.uniform4fv(sideLocations.rough, pairs.rough(dye));
          gl!.uniform4fv(sideLocations.wornRough, pairs.wornRough(dye));
          gl!.uniform4fv(sideLocations.wear, pairs.wear(dye));
          gl!.uniform4fv(sideLocations.detailXf, dye.detailTransform);
          gl!.uniform4fv(sideLocations.detailNormalXf, dye.detailNormalTransform);
          gl!.uniform3fv(emissiveLocation, emissiveColor(side));
        }
        gl!.bindVertexArray(mesh.vao);
        gl!.drawElements(gl!.TRIANGLES, mesh.count, gl!.UNSIGNED_INT, 0);
      }

      // Cristal de las miras: semitransparente encima de lo opaco.
      gl!.enable(gl!.BLEND);
      gl!.blendFuncSeparate(gl!.SRC_ALPHA, gl!.ONE_MINUS_SRC_ALPHA, gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA);
      gl!.depthMask(false);
      gl!.uniform1i(glassLocation, 1);
      for (const mesh of meshes) {
        if (!mesh.glass) continue;
        gl!.bindVertexArray(mesh.vao);
        gl!.drawElements(gl!.TRIANGLES, mesh.count, gl!.UNSIGNED_INT, 0);
      }
      gl!.uniform1i(glassLocation, 0);

      // Última pasada: los efectos suman luz encima, sin tapar lo de detrás.
      gl!.blendFunc(gl!.ONE, gl!.ONE);
      gl!.uniform1i(effectLocation, 1);
      const auraLocation = location("uAura");
      const auraStrengthLocation = location("uAuraStrength");
      for (const mesh of meshes) {
        if (!mesh.effect) continue;
        gl!.uniform1i(auraLocation, mesh.aura ? 1 : 0);
        // Aura con color propio (verde, morado, azul…): bien visible en armaduras, como en el juego.
        // En armas el humo suele envolver el cañón (la esfera de Brote): más suave. Sin color: un
        // halo tenue, para que el humo blanco no tape el arma.
        if (mesh.aura) {
          const tinted = hasEmissiveTint(dyeFor(dyes, mesh.dyeIndex, layout)?.side);
          gl!.uniform1f(auraStrengthLocation, tinted ? (classType != null ? 1.1 : 0.45) : 0.35);
        }
        const effectTexture = mesh.effectTexture ? textures.get(`detail:${mesh.effectTexture}`) : undefined;
        bind(5, effectTexture);
        gl!.uniform1i(hasEffectTextureLocation, effectTexture ? 1 : 0);
        gl!.uniform3fv(emissiveLocation, emissiveColor(dyeFor(dyes, mesh.dyeIndex, layout)?.side));
        gl!.bindVertexArray(mesh.vao);
        gl!.drawElements(gl!.TRIANGLES, mesh.count, gl!.UNSIGNED_INT, 0);
      }
      gl!.uniform1i(effectLocation, 0);
      gl!.uniform1i(auraLocation, 0);
      gl!.depthMask(true);
      gl!.disable(gl!.BLEND);
      gl!.bindVertexArray(null);
      frame = requestAnimationFrame(draw);
    }

    async function load() {
      const response = await fetch(`/api/gear-asset?hash=${encodeURIComponent(itemHash)}`, { signal: controller.signal });
      if (!response.ok) throw new Error("Sin modelo.");
      const asset = (await response.json()) as GearAsset;
      const files = selectAssetFiles(asset);
      const containers = await Promise.all(files.geometry.map((file) => fetchTgxm(geometryUrl(file), controller.signal)));
      if (disposed) return;
      model = buildGearModel(containers);
      upload(model);
      setStatus("ready");
      frame = requestAnimationFrame(draw);

      // Armaduras: maniquí de su clase (sin la pieza de la misma ranura) para verla puesta.
      if (classType !== null && classType !== undefined && classType >= 0 && classType <= 2 && armorSlot) {
        const loadedModel = model;
        void mannequinFiles(classType, armorSlot)
          .then((mannequinList) => Promise.all(mannequinList.map((file) => fetchTgxm(geometryUrl(file), controller.signal))))
          .then((mannequinContainers) => {
            if (disposed || mannequinContainers.length === 0) return;
            const body = buildGearModel(mannequinContainers);
            upload(body, true);
            bounds = {
              min: [0, 1, 2].map((axis) => Math.min(body.min[axis], loadedModel.min[axis])),
              max: [0, 1, 2].map((axis) => Math.max(body.max[axis], loadedModel.max[axis])),
            };
          })
          .catch(() => { /* Sin maniquí: se ve solo la pieza. */ });
      }

      // Colores (tintes) en segundo plano: sin ellos, se ve el gris de la textura.
      const dyesReady = fetchGearDyes(asset.gear, controller.signal)
        .then((loaded) => { if (!disposed) dyes = loaded; return loaded; })
        .catch(() => new Map<number, GearDye>());

      // Texturas en segundo plano: si fallan, el modelo se queda con el material neutro.
      if (model.plates.length === 0) return;
      const textureContainers = await Promise.all(files.textures.map((file) =>
        fetchTgxm(textureUrl(file), controller.signal).catch(() => new Map<string, Uint8Array>())));
      const layers = await composePlates(model.plates, textureContainers);
      const closeAll = () => layers.forEach((layer) => layer.parts.forEach((part) => part.bitmap.close()));
      if (disposed) {
        closeAll();
        return;
      }
      // Sin premultiplicar ni convertir color: la máscara guarda datos en el alfa.
      gl!.pixelStorei(gl!.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl!.pixelStorei(gl!.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl!.NONE);
      gl!.pixelStorei(gl!.UNPACK_FLIP_Y_WEBGL, false);
      layers.forEach((layer, key) => {
        const texture = gl!.createTexture();
        if (!texture) return;
        gl!.bindTexture(gl!.TEXTURE_2D, texture);
        const [r, g, b, a] = layer.fill;
        const pixels = new Uint8Array(layer.width * layer.height * 4);
        new Uint32Array(pixels.buffer).fill(((a << 24) | (b << 16) | (g << 8) | r) >>> 0);
        gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, layer.width, layer.height, 0, gl!.RGBA, gl!.UNSIGNED_BYTE, pixels);
        for (const part of layer.parts) {
          gl!.texSubImage2D(gl!.TEXTURE_2D, 0, part.x, part.y, gl!.RGBA, gl!.UNSIGNED_BYTE, part.bitmap);
        }
        gl!.generateMipmap(gl!.TEXTURE_2D);
        gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR_MIPMAP_LINEAR);
        gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
        gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
        textures.set(key, texture);
      });
      closeAll();

      // Texturas de detalle de los tintes: pequeñas y repetidas sobre la pieza.
      const loadedDyes = await dyesReady;
      // (y las texturas fijas de los efectos: humo, destellos, pinlights…)
      const detailNames = [
        ...[...loadedDyes.values()].flatMap((dye) => [dye.detailDiffuse, dye.detailNormal]),
        ...model.meshes.map((mesh) => mesh.effectTexture),
      ].filter((name): name is string => Boolean(name));
      const details = await decodeDetailTextures(detailNames, textureContainers);
      if (disposed) {
        details.forEach((bitmap) => bitmap.close());
        return;
      }
      details.forEach((bitmap, name) => {
        const texture = gl!.createTexture();
        if (texture) {
          gl!.bindTexture(gl!.TEXTURE_2D, texture);
          gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, bitmap);
          gl!.generateMipmap(gl!.TEXTURE_2D);
          gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR_MIPMAP_LINEAR);
          gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.REPEAT);
          gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.REPEAT);
          textures.set(`detail:${name}`, texture);
        }
        bitmap.close();
      });
    }

    load().catch((error: unknown) => {
      if (!(error instanceof DOMException && error.name === "AbortError")) fail();
    });

    return () => {
      disposed = true;
      controller.abort();
      if (frame) cancelAnimationFrame(frame);
      meshes.forEach((mesh) => gl.deleteVertexArray(mesh.vao));
      buffers.forEach((buffer) => gl.deleteBuffer(buffer));
      textures.forEach((texture) => gl.deleteTexture(texture));
      if (program) gl.deleteProgram(program);
    };
  }, [itemHash, tier, classType, armorSlot]);

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    const state = orbit.current;
    state.touched = true;
    dragStart.current = { x: event.clientX, y: event.clientY, yaw: state.yaw, pitch: state.pitch };
    setDragging(true);
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const start = dragStart.current;
    if (!start) return;
    orbit.current.yaw = start.yaw + (event.clientX - start.x) * 0.012;
    orbit.current.pitch = Math.min(1.1, Math.max(-1.1, start.pitch + (event.clientY - start.y) * 0.008));
  }

  function handlePointerUp() {
    dragStart.current = null;
    setDragging(false);
  }

  return (
    <div
      aria-label={`Modelo 3D de ${title}. Arrastra para girar y usa la rueda para acercar.`}
      className={`inspect-viewer gear-model-viewer tier-${tier}${dragging ? " inspect-viewer-dragging" : ""}`}
      onDoubleClick={() => Object.assign(orbit.current, { yaw: -0.6, pitch: 0.12, zoom: 1 })}
      onPointerCancel={handlePointerUp}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onWheel={(event) => {
        orbit.current.zoom = Math.min(2.6, Math.max(0.6, orbit.current.zoom * (event.deltaY > 0 ? 0.92 : 1.08)));
      }}
      role="img"
    >
      <span aria-hidden="true" className="inspect-viewer-floor" />
      <span aria-hidden="true" className="inspect-viewer-halo" />
      <canvas aria-hidden="true" className="gear-model-canvas" ref={canvasRef} />
      {status === "loading" && <span className="gear-model-status">CARGANDO MODELO…</span>}
      <span aria-hidden="true" className="inspect-viewer-hint">ARRASTRA PARA GIRAR · RUEDA PARA ACERCAR · DOBLE CLIC PARA CENTRAR</span>
    </div>
  );
}
