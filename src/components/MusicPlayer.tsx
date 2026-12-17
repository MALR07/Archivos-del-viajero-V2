import { useEffect, useRef, useState, type CSSProperties } from "react";
import { SOUNDTRACK, SOUNDTRACK_DEFAULT_VOLUME, type SoundtrackTrack } from "../data/soundtrack";

const YT_ORIGIN = "https://www.youtube-nocookie.com";

function sendYoutubeCommand(frame: HTMLIFrameElement | null, func: string, args: unknown[] = []) {
  frame?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args }), YT_ORIGIN);
}

/** Espectro con cascos, dibujado con el trazo fino de los iconos del juego. */
function GhostHeadphonesIcon({ playing }: { playing: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className={`ghost-phones${playing ? " ghost-phones-on" : ""}`}
      height="44"
      viewBox="0 0 48 48"
      width="44"
    >
      {/* Diadema por encima de la concha y auriculares a los lados */}
      <path className="ghost-phones-band" d="M6 22 V17 A18 13 0 0 1 42 17 V22" />
      <rect className="ghost-phones-cup" height="13" rx="3" width="7" x="2.5" y="19.5" />
      <rect className="ghost-phones-cup" height="13" rx="3" width="7" x="38.5" y="19.5" />
      {/* Concha clásica del Espectro de frente: rombo de cuatro placas separadas en aspa */}
      <g className="ghost-phones-shell">
        <path d="M24 9 L31.4 16.4 L28 19.8 L20 19.8 L16.6 16.4 Z" />
        <path d="M40 25 L32.6 32.4 L29.2 29 L29.2 21 L32.6 17.6 Z" />
        <path d="M24 41 L16.6 33.6 L20 30.2 L28 30.2 L31.4 33.6 Z" />
        <path d="M8 25 L15.4 17.6 L18.8 21 L18.8 29 L15.4 32.4 Z" />
      </g>
      <circle className="ghost-phones-core" cx="24" cy="25" r="4.6" />
      <circle className="ghost-phones-eye" cx="24" cy="25" r="2" />
      {/* Ondas de sonido cuando suena */}
      <path className="ghost-phones-wave" d="M0.5 22 Q-1.5 26 0.5 30 M47.5 22 Q49.5 26 47.5 30" />
    </svg>
  );
}

/**
 * Mini reproductor de la cabecera (como el selector de música de la órbita).
 * Reproduce pistas locales con <audio> o vídeos de YouTube en un iframe oculto
 * controlado por postMessage (compatible con la CSP del sitio).
 */
export default function MusicPlayer() {
  const groups = SOUNDTRACK.filter((group) => group.tracks.length > 0);
  const [open, setOpen] = useState(false);
  const [track, setTrack] = useState<SoundtrackTrack | null>(null);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(SOUNDTRACK_DEFAULT_VOLUME);
  const audioRef = useRef<HTMLAudioElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume / 100;
    sendYoutubeCommand(frameRef.current, "setVolume", [volume]);
  }, [volume, track]);

  useEffect(() => {
    if (!open) return;
    function handlePointer(event: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  function playTrack(next: SoundtrackTrack) {
    if (track?.id === next.id) {
      togglePlay();
      return;
    }
    setTrack(next);
    setPlaying(true);
  }

  function togglePlay() {
    if (!track) {
      const first = groups[0]?.tracks[0];
      if (first) playTrack(first);
      return;
    }
    const nextPlaying = !playing;
    setPlaying(nextPlaying);
    if (track.src && audioRef.current) {
      if (nextPlaying) void audioRef.current.play().catch(() => setPlaying(false));
      else audioRef.current.pause();
    } else {
      sendYoutubeCommand(frameRef.current, nextPlaying ? "playVideo" : "pauseVideo");
    }
  }

  function stop() {
    audioRef.current?.pause();
    setTrack(null);
    setPlaying(false);
  }

  return (
    <div className="header-orbit-audio music-player" ref={rootRef}>
      <button
        aria-controls="music-player-panel"
        aria-expanded={open}
        aria-label={open ? "Cerrar el reproductor de música" : "Abrir el reproductor de música de Destiny"}
        className={`orbit-audio-toggle${playing ? " orbit-audio-toggle-active" : ""}`}
        onClick={() => setOpen((value) => !value)}
        title="Música de Destiny"
        type="button"
      >
        <GhostHeadphonesIcon playing={playing} />
      </button>

      {open && (
        <div aria-label="Reproductor de música" className="music-panel" id="music-player-panel" role="dialog">
          <div className="music-panel-head">
            <span className="eyebrow">BANDA SONORA</span>
            <strong>{track ? track.title : "Elige una pista"}</strong>
          </div>
          <div className="music-panel-controls">
            <button className="music-control" disabled={!groups.length} onClick={togglePlay} type="button">
              {playing ? "❚❚ PAUSA" : "▶ REPRODUCIR"}
            </button>
            <button className="music-control" disabled={!track} onClick={stop} type="button">■ PARAR</button>
            <label className="music-volume">
              <span className="music-volume-label">VOLUMEN</span>
              <input
                aria-label="Volumen"
                className="music-volume-slider"
                max={100}
                min={0}
                onChange={(event) => setVolume(Number(event.currentTarget.value))}
                step={5}
                style={{ "--fill": `${volume}%` } as CSSProperties}
                type="range"
                value={volume}
              />
              <output className="music-volume-value">{volume}</output>
            </label>
          </div>
          <div className="music-panel-list">
            {groups.length === 0 && <p className="music-empty">Aún no hay pistas configuradas.</p>}
            {groups.map((group) => (
              <section className={`music-group music-group-${group.game}`} key={group.id}>
                <span className="music-group-label">{group.label}</span>
                {group.tracks.map((entry) => (
                  <button
                    aria-pressed={track?.id === entry.id}
                    className={`music-track${track?.id === entry.id ? " music-track-active" : ""}`}
                    key={entry.id}
                    onClick={() => playTrack(entry)}
                    type="button"
                  >
                    <span aria-hidden="true">{track?.id === entry.id && playing ? "◆" : "◇"}</span>
                    {entry.title}
                  </button>
                ))}
              </section>
            ))}
          </div>
        </div>
      )}

      {track?.src && (
        <audio
          autoPlay={playing}
          hidden
          key={track.id}
          loop
          onPause={() => setPlaying(false)}
          onPlay={(event) => {
            event.currentTarget.volume = volume / 100;
            setPlaying(true);
          }}
          ref={audioRef}
          src={track.src}
        />
      )}
      {track?.youtubeId && (
        <iframe
          allow="autoplay; encrypted-media"
          className="music-player-frame"
          key={track.id}
          onLoad={() => sendYoutubeCommand(frameRef.current, "setVolume", [volume])}
          ref={frameRef}
          src={`${YT_ORIGIN}/embed/${track.youtubeId}?enablejsapi=1&autoplay=1&loop=1&playlist=${track.youtubeId}&controls=0&playsinline=1&origin=${encodeURIComponent(window.location.origin)}`}
          tabIndex={-1}
          title={`Música: ${track.title}`}
        />
      )}
    </div>
  );
}
