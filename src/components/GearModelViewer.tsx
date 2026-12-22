import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { RarityTier } from "../lib/rarity";
import {
  buildGearModel,
  composePlates,
  fetchGearDyes,
  fetchTgxm,
  geometryUrl,
  selectAssetFiles,
  textureUrl,
  type GearAsset,
  type GearDye,
  type GearModel,
} from "../lib/tgx";

interface GearModelViewerProps {
  itemHash: string;
  title: string;
  tier: RarityTier;
  /** Se llama si el objeto no tiene modelo o el navegador no puede mostrarlo. */
  onUnavailable: () => void;
}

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
uniform bool uHasTexture;
uniform bool uHasMask;
uniform bool uDyed;
uniform vec3 uPrimary;
uniform vec3 uSecondary;
uniform vec3 uRim;
out vec4 outColor;
void main() {
  vec3 normal = normalize(vNormal);
  vec3 view = normalize(vView);
  if (dot(normal, view) < 0.0) normal = -normal;
  vec3 texel = uHasTexture ? texture(uTexture, vUv).rgb : vec3(0.48);
  vec3 base = uHasTexture ? texel : vec3(0.56, 0.58, 0.61);
  if (uDyed) {
    // Tinte de Bungie: la difusa «gbit» es gris (≈0,48) y solo aporta relieve y desgaste;
    // el color sale del tinte. Canal rojo de la máscara: 1 = principal, 0 = secundario.
    float mask = uHasMask ? texture(uMask, vUv).r : 1.0;
    vec3 tintLinear = mix(uSecondary, uPrimary, smoothstep(0.35, 0.65, mask));
    vec3 tintColor = pow(tintLinear, vec3(1.0 / 2.2));
    base = clamp(tintColor * (texel / 0.48), 0.0, 1.0);
  }
  vec3 keyLight = normalize(vec3(0.45, 0.75, 0.6));
  vec3 fillLight = normalize(vec3(-0.6, -0.2, 0.4));
  float diffuse = max(dot(normal, keyLight), 0.0) * 0.85 + max(dot(normal, fillLight), 0.0) * 0.3;
  float specular = pow(max(dot(normal, normalize(keyLight + view)), 0.0), 36.0) * 0.35;
  float rim = pow(1.0 - max(dot(normal, view), 0.0), 3.0);
  vec3 color = base * (0.28 + diffuse) + vec3(specular) + uRim * rim * 0.55;
  outColor = vec4(pow(color, vec3(0.92)), 1.0);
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
}

/** gear_dye_change_color_index → ranura del tinte (dos índices por ranura). */
function dyeFor(dyes: Map<number, GearDye>, index: number | null): GearDye | null {
  if (index === null) return null;
  return dyes.get(Math.floor(index / 2)) ?? null;
}

export default function GearModelViewer({ itemHash, title, tier, onUnavailable }: GearModelViewerProps) {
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

    function fail() {
      if (!disposed) unavailable.current();
    }

    function upload(target: GearModel) {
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

      for (const mesh of target.meshes) {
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
        meshes.push({ vao, count: mesh.indices.length, plateKey: mesh.plateKey, dyeIndex: mesh.dyeIndex });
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

      const size = Math.max(model.max[0] - model.min[0], model.max[1] - model.min[1], model.max[2] - model.min[2]) || 1;
      const center = [0, 1, 2].map((axis) => (model!.min[axis] + model!.max[axis]) / 2);
      const bob = reducedMotion || state.touched ? 0 : Math.sin(time / 1400) * 0.015;
      // Los modelos de Bungie tienen Z hacia arriba: se gira -90º en X para tener Y arriba.
      let modelView = translation(-center[0], -center[1], -center[2]);
      modelView = multiply(uniformScale(1.6 / size), modelView);
      modelView = multiply(rotationX(-Math.PI / 2), modelView);
      modelView = multiply(rotationY(state.yaw), modelView);
      modelView = multiply(rotationX(state.pitch), modelView);
      modelView = multiply(translation(0, bob, -2.6 / state.zoom), modelView);

      gl!.viewport(0, 0, width, height);
      gl!.clearColor(0, 0, 0, 0);
      gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
      gl!.enable(gl!.DEPTH_TEST);
      gl!.disable(gl!.CULL_FACE);
      gl!.useProgram(program);
      gl!.uniformMatrix4fv(gl!.getUniformLocation(program, "uProjection"), false, perspective(0.62, width / height, 0.05, 50));
      gl!.uniformMatrix4fv(gl!.getUniformLocation(program, "uModelView"), false, modelView);
      gl!.uniform3fv(gl!.getUniformLocation(program, "uRim"), TIER_RIM[tier]);
      gl!.uniform1i(gl!.getUniformLocation(program, "uTexture"), 0);
      const hasTextureLocation = gl!.getUniformLocation(program, "uHasTexture");
      for (const mesh of meshes) {
        const texture = mesh.plateKey ? textures.get(mesh.plateKey) : undefined;
        gl!.activeTexture(gl!.TEXTURE0);
        gl!.bindTexture(gl!.TEXTURE_2D, texture ?? null);
        gl!.uniform1i(hasTextureLocation, texture ? 1 : 0);
        gl!.bindVertexArray(mesh.vao);
        gl!.drawElements(gl!.TRIANGLES, mesh.count, gl!.UNSIGNED_INT, 0);
      }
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

      // Texturas en segundo plano: si fallan, el modelo se queda con el material neutro.
      if (model.plates.length === 0) return;
      const textureContainers = await Promise.all(files.textures.map((file) =>
        fetchTgxm(textureUrl(file), controller.signal).catch(() => new Map<string, Uint8Array>())));
      const canvases = await composePlates(model.plates, textureContainers);
      if (disposed) return;
      canvases.forEach((plateCanvas, key) => {
        const texture = gl!.createTexture();
        if (!texture) return;
        gl!.bindTexture(gl!.TEXTURE_2D, texture);
        gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, plateCanvas);
        gl!.generateMipmap(gl!.TEXTURE_2D);
        gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR_MIPMAP_LINEAR);
        gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
        gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
        textures.set(key, texture);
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
  }, [itemHash, tier]);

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
