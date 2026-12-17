interface ApiLoadingProps {
  message: string;
  compact?: boolean;
}

/**
 * Pantalla de carga al estilo de los menús de Destiny: el Espectro gira sus
 * fragmentos alrededor del núcleo mientras un anillo de progreso recorre la órbita.
 * Es SVG + CSS (sin GIF) para pesar casi nada y respetar `prefers-reduced-motion`.
 */
export function GhostLoader({ size = 96 }: { size?: number }) {
  return (
    <svg aria-hidden="true" className="ghost-loader" height={size} viewBox="0 0 100 100" width={size}>
      <circle className="ghost-loader-track" cx="50" cy="50" r="44" />
      <circle className="ghost-loader-arc" cx="50" cy="50" r="44" pathLength="100" />
      <g className="ghost-loader-shell">
        <path d="M50 18 L60 34 L50 40 L40 34 Z" />
        <path d="M82 50 L66 60 L60 50 L66 40 Z" />
        <path d="M50 82 L40 66 L50 60 L60 66 Z" />
        <path d="M18 50 L34 40 L40 50 L34 60 Z" />
      </g>
      <g className="ghost-loader-shell ghost-loader-shell-inner">
        <path d="M35 35 L44 38 L38 44 Z" />
        <path d="M65 35 L62 44 L56 38 Z" />
        <path d="M65 65 L56 62 L62 56 Z" />
        <path d="M35 65 L38 56 L44 62 Z" />
      </g>
      <circle className="ghost-loader-eye" cx="50" cy="50" r="5" />
    </svg>
  );
}

export default function ApiLoading({ message, compact = false }: ApiLoadingProps) {
  return (
    <div
      aria-label={message}
      className={`api-loading${compact ? " api-loading-compact" : ""}`}
      role="status"
    >
      <span aria-hidden="true" className="api-loading-art">
        <GhostLoader size={compact ? 64 : 96} />
      </span>
      <span className="api-loading-message">{message}</span>
    </div>
  );
}
