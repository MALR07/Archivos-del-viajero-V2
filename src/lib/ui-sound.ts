/**
 * Sonidos de menú: archivos propios en public/media/sfx/ si existen; si no,
 * sintetizados con Web Audio imitando el carácter de cada interfaz.
 *  - D2: tic seco y corto al pasar el cursor; clic metálico de dos tonos al seleccionar.
 *  - D1: blip cristalino al pasar; acorde suave (quinta) al seleccionar.
 * El navegador no deja sonar nada hasta el primer clic o tecla del usuario.
 */
const STORAGE_KEY = "archivo:sfx";
let context: AudioContext | null = null;

export function soundsEnabled(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSoundsEnabled(enabled: boolean) {
  try {
    window.localStorage.setItem(STORAGE_KEY, enabled ? "on" : "off");
  } catch {
    // Sin almacenamiento: dura la sesión.
  }
}

function audio(): AudioContext | null {
  if (typeof window === "undefined" || !("AudioContext" in window)) return null;
  context ??= new AudioContext();
  if (context.state === "suspended") void context.resume();
  return context;
}

function tone(ctx: AudioContext, options: {
  type: OscillatorType;
  from: number;
  to?: number;
  start?: number;
  duration: number;
  gain: number;
}) {
  const startAt = ctx.currentTime + (options.start ?? 0);
  const oscillator = ctx.createOscillator();
  const envelope = ctx.createGain();
  oscillator.type = options.type;
  oscillator.frequency.setValueAtTime(options.from, startAt);
  if (options.to) oscillator.frequency.exponentialRampToValueAtTime(options.to, startAt + options.duration);
  envelope.gain.setValueAtTime(0.0001, startAt);
  envelope.gain.exponentialRampToValueAtTime(options.gain, startAt + 0.004);
  envelope.gain.exponentialRampToValueAtTime(0.0001, startAt + options.duration);
  oscillator.connect(envelope).connect(ctx.destination);
  oscillator.start(startAt);
  oscillator.stop(startAt + options.duration + 0.02);
}

function noise(ctx: AudioContext, duration: number, gain: number, frequency: number) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < data.length; index += 1) data[index] = (Math.random() * 2 - 1) * (1 - index / data.length);
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const envelope = ctx.createGain();
  source.buffer = buffer;
  filter.type = "bandpass";
  filter.frequency.value = frequency;
  envelope.gain.value = gain;
  source.connect(filter).connect(envelope).connect(ctx.destination);
  source.start();
}

function era(): "d1" | "d2" {
  return document.documentElement.dataset.era === "d1" ? "d1" : "d2";
}

/**
 * Sonidos propios: si existen public/media/sfx/<d1|d2>/<hover|select>.(ogg|mp3|wav),
 * se usan en lugar de los sintetizados. Se cargan una sola vez; si no hay archivo, null.
 */
type SoundName = "hover" | "select";
const SFX_EXTENSIONS = ["ogg", "mp3", "wav"];
const samples = new Map<string, Promise<AudioBuffer | null>>();

function loadSample(ctx: AudioContext, name: SoundName): Promise<AudioBuffer | null> {
  const key = `${era()}/${name}`;
  let pending = samples.get(key);
  if (!pending) {
    pending = (async () => {
      for (const extension of SFX_EXTENSIONS) {
        try {
          const response = await fetch(`/media/sfx/${key}.${extension}`);
          const type = response.headers.get("Content-Type") ?? "";
          if (!response.ok || type.includes("text/html")) continue;
          return await ctx.decodeAudioData(await response.arrayBuffer());
        } catch {
          // Archivo ausente o ilegible: se prueba la siguiente extensión.
        }
      }
      return null;
    })();
    samples.set(key, pending);
  }
  return pending;
}

/** Reproduce el archivo propio o, si no existe, el sonido sintetizado. */
function playSample(ctx: AudioContext, name: SoundName, fallback: () => void) {
  void loadSample(ctx, name).then((buffer) => {
    if (!buffer) {
      fallback();
      return;
    }
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    gain.gain.value = name === "hover" ? 0.5 : 0.7;
    source.connect(gain).connect(ctx.destination);
    source.start();
  });
}

export function playHover() {
  if (!soundsEnabled()) return;
  const ctx = audio();
  if (!ctx || ctx.state !== "running") return;
  playSample(ctx, "hover", () => synthHover(ctx));
}

function synthHover(ctx: AudioContext) {
  if (era() === "d1") {
    tone(ctx, { type: "triangle", from: 1900, to: 1500, duration: 0.07, gain: 0.035 });
  } else {
    tone(ctx, { type: "sine", from: 2600, to: 2300, duration: 0.035, gain: 0.03 });
    noise(ctx, 0.02, 0.025, 5200);
  }
}

export function playSelect() {
  if (!soundsEnabled()) return;
  const ctx = audio();
  if (!ctx) return;
  playSample(ctx, "select", () => synthSelect(ctx));
}

function synthSelect(ctx: AudioContext) {
  if (era() === "d1") {
    tone(ctx, { type: "sine", from: 880, duration: 0.22, gain: 0.06 });
    tone(ctx, { type: "sine", from: 1320, start: 0.03, duration: 0.26, gain: 0.045 });
  } else {
    noise(ctx, 0.03, 0.05, 3200);
    tone(ctx, { type: "square", from: 1250, to: 900, duration: 0.05, gain: 0.025 });
    tone(ctx, { type: "sine", from: 1850, start: 0.045, duration: 0.09, gain: 0.04 });
  }
}
