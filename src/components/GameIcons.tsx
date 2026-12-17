/**
 * Iconos propios (SVG) con el lenguaje visual de los del juego: líneas blancas
 * finas, formas geométricas y un detalle sólido. No son archivos de Bungie.
 */
interface IconProps {
  className?: string;
}

/** Director / mapa estelar: planeta con anillo orbital inclinado y una luna. */
export function DirectorIcon({ className }: IconProps) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 48 48">
      <circle cx="24" cy="24" fill="none" r="10" stroke="currentColor" strokeWidth="2" />
      <path d="M16.5 20.5 A10 10 0 0 1 31.5 20.5" fill="none" opacity=".45" stroke="currentColor" strokeWidth="5" />
      <ellipse cx="24" cy="24" fill="none" rx="20" ry="7" stroke="currentColor" strokeWidth="1.5" transform="rotate(-24 24 24)" />
      <circle cx="41" cy="16.5" fill="currentColor" r="2.6" />
      <path d="M24 2 V7 M24 41 V46 M2 24 H7 M41 24 H46" stroke="currentColor" strokeLinecap="round" strokeWidth="1.2" opacity=".55" />
    </svg>
  );
}

/** Incursión: emblema en escudo con tres aristas que convergen (como el icono de raid). */
export function RaidIcon({ className }: IconProps) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 48 48">
      <path d="M24 4 L41 12 V25 C41 35 33 41.5 24 44 C15 41.5 7 35 7 25 V12 Z" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M24 11 L28.5 26 L24 37 L19.5 26 Z" fill="currentColor" />
      <path d="M14 16 L19 27 L16.5 32 M34 16 L29 27 L31.5 32" fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

/** Grimorio: libro abierto con el rombo de la carta en el centro. */
export function GrimoireIcon({ className }: IconProps) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 48 48">
      <path d="M24 12 C19 9 12 8.5 5 9.5 V38 C12 37 19 37.5 24 40.5 C29 37.5 36 37 43 38 V9.5 C36 8.5 29 9 24 12 Z" fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth="2" />
      <path d="M24 12 V40.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M34 17 L38 22 L34 27 L30 22 Z" fill="currentColor" />
      <path d="M10 17 H19 M10 22 H19 M10 27 H17" stroke="currentColor" strokeLinecap="round" strokeWidth="1.3" opacity=".6" />
    </svg>
  );
}
