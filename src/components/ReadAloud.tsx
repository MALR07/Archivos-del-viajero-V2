import { useEffect, useRef, useState } from "react";

interface ReadAloudProps {
  /** Texto a leer (título + cuerpo). */
  text: string;
  /** Idioma del texto: "es" usa voz de España; "en" voz inglesa. */
  lang?: "es" | "en";
}

/** Prioriza voces naturales de España (Edge: "Microsoft Álvaro/Elvira Online (Natural)"). */
function pickVoice(voices: SpeechSynthesisVoice[], lang: "es" | "en"): SpeechSynthesisVoice | null {
  const wanted = lang === "es" ? "es-es" : "en-";
  const candidates = voices.filter((voice) => voice.lang.toLowerCase().replace("_", "-").startsWith(wanted));
  const score = (voice: SpeechSynthesisVoice) =>
    (/natural|neural|online/i.test(voice.name) ? 4 : 0)
    + (/google/i.test(voice.name) ? 2 : 0)
    + (voice.localService ? 0 : 1);
  return candidates.sort((left, right) => score(right) - score(left))[0]
    ?? (lang === "es" ? voices.find((voice) => voice.lang.toLowerCase().startsWith("es")) ?? null : null);
}

/** Trocea en frases cortas: Chrome corta las locuciones largas a los ~15 s. */
function splitIntoChunks(text: string): string[] {
  const sentences = text.replace(/\s+/g, " ").match(/[^.!?…;:]+[.!?…;:]*\s*/g) ?? [text];
  const chunks: string[] = [];
  let current = "";
  for (const sentence of sentences) {
    if ((current + sentence).length > 220 && current) {
      chunks.push(current.trim());
      current = "";
    }
    current += sentence;
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

/**
 * Botón "Escuchar" para relatos, cartas del Grimorio y libros. Usa la síntesis de
 * voz del navegador (sin servicios externos ni claves). En Edge las voces
 * "Natural" de España suenan prácticamente humanas.
 */
export default function ReadAloud({ text, lang = "es" }: ReadAloudProps) {
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;
  const [state, setState] = useState<"idle" | "playing" | "paused">("idle");
  const [voiceName, setVoiceName] = useState<string | null>(null);
  const queue = useRef<string[]>([]);
  const cancelled = useRef(false);

  useEffect(() => {
    if (!supported) return;
    const update = () => setVoiceName(pickVoice(window.speechSynthesis.getVoices(), lang)?.name ?? null);
    update();
    window.speechSynthesis.addEventListener("voiceschanged", update);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", update);
  }, [supported, lang]);

  // Al cambiar de texto o cerrar el lector, se detiene la lectura.
  useEffect(() => () => {
    cancelled.current = true;
    if (supported) window.speechSynthesis.cancel();
  }, [supported, text]);

  if (!supported || !text.trim()) return null;

  function speakNext() {
    const chunk = queue.current.shift();
    if (!chunk || cancelled.current) {
      setState("idle");
      return;
    }
    const utterance = new SpeechSynthesisUtterance(chunk);
    const voice = pickVoice(window.speechSynthesis.getVoices(), lang);
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang ?? (lang === "es" ? "es-ES" : "en-US");
    utterance.rate = 0.98;
    utterance.onend = speakNext;
    utterance.onerror = () => setState("idle");
    window.speechSynthesis.speak(utterance);
  }

  function start() {
    window.speechSynthesis.cancel();
    cancelled.current = false;
    queue.current = splitIntoChunks(text);
    setState("playing");
    speakNext();
  }

  function togglePause() {
    if (state === "playing") {
      window.speechSynthesis.pause();
      setState("paused");
    } else if (state === "paused") {
      window.speechSynthesis.resume();
      setState("playing");
    }
  }

  function stop() {
    cancelled.current = true;
    queue.current = [];
    window.speechSynthesis.cancel();
    setState("idle");
  }

  return (
    <div className={`read-aloud read-aloud-${state}`} role="group" aria-label="Escuchar este texto">
      {state === "idle" ? (
        <button className="read-aloud-button" onClick={start} type="button">
          <span aria-hidden="true" className="read-aloud-wave"><i /><i /><i /></span>
          ESCUCHAR
        </button>
      ) : (
        <>
          <button className="read-aloud-button" onClick={togglePause} type="button">
            <span aria-hidden="true" className="read-aloud-wave"><i /><i /><i /></span>
            {state === "playing" ? "PAUSA" : "CONTINUAR"}
          </button>
          <button className="read-aloud-button read-aloud-stop" onClick={stop} type="button">PARAR</button>
        </>
      )}
      {voiceName && <small className="read-aloud-voice">Voz: {voiceName}</small>}
    </div>
  );
}
