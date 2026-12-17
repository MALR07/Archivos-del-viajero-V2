import { useState } from "react";

interface YouTubeFacadeProps {
  /** URL de inserción completa (youtube-nocookie.com/embed/<id>…). */
  src: string;
  title: string;
}

/**
 * Portada propia (miniatura + botón) que solo carga el reproductor al pulsar.
 * Dentro del iframe de YouTube el navegador impone su cursor; así el cursor de la
 * web se mantiene hasta que el usuario decide reproducir. También ahorra carga.
 */
export default function YouTubeFacade({ src, title }: YouTubeFacadeProps) {
  const [playing, setPlaying] = useState(false);
  const videoId = /\/embed\/([\w-]{11})/.exec(src)?.[1] ?? null;

  if (playing || !videoId) {
    const autoplaySrc = `${src}${src.includes("?") ? "&" : "?"}autoplay=1`;
    return (
      <iframe
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        src={playing ? autoplaySrc : src}
        title={title}
      />
    );
  }

  return (
    <button aria-label={`Reproducir: ${title}`} className="yt-facade" onClick={() => setPlaying(true)} type="button">
      <img alt="" loading="lazy" src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`} />
      <span className="yt-facade-play" aria-hidden="true" />
      <span className="yt-facade-title">{title}</span>
    </button>
  );
}
