import { useEffect, useState } from "react";
import { HERO_ART } from "../data/hero-art";

const INTERVAL_MS = 11_000;

/**
 * Portada con varias imágenes que se van fundiendo entre sí. También actualiza
 * --hero-bg en <html> para que el fondo desenfocado de toda la web acompañe.
 * Con «reducir movimiento» (p. ej. Windows con los efectos de animación desactivados)
 * sigue cambiando, pero sin fundido: el CSS global anula las transiciones.
 */
export default function HeroArtCycle() {
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState<ReadonlySet<string>>(() => new Set());
  const images = HERO_ART.filter((url) => !failed.has(url));
  const current = images[index % Math.max(images.length, 1)] ?? HERO_ART[0];

  useEffect(() => {
    if (images.length < 2) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setIndex((value) => value + 1);
    }, INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [images.length]);

  // Precarga la siguiente para que el fundido no parpadee.
  useEffect(() => {
    const next = images[(index + 1) % Math.max(images.length, 1)];
    if (next) new Image().src = next;
  }, [index, images]);

  useEffect(() => {
    document.documentElement.style.setProperty("--hero-bg", `url("${current}")`);
  }, [current]);

  return (
    <div className="hero-image hero-art-cycle">
      {images.map((url, position) => (
        <img
          alt=""
          className={url === current ? "hero-art-active" : undefined}
          fetchPriority={position === 0 ? "high" : "low"}
          key={url}
          loading={position === 0 ? "eager" : "lazy"}
          onError={() => setFailed((previous) => new Set(previous).add(url))}
          src={url}
        />
      ))}
    </div>
  );
}
