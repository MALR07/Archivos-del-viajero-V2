import GuardianClassSelector from "./GuardianClassSelector";
import { followInternalLink } from "../lib/navigation";
import { pathForGame } from "../lib/routes";

interface ArchiveLandingProps {
  onOpenGame: (game: "destiny1" | "destiny2") => void;
  onOpenChronicles: (section: "books" | "releases" | "timeline") => void;
  onOpenGrimoire: () => void;
  onOpenUniverse: () => void;
  onOpenCharacters: () => void;
  onOpenEnemies: () => void;
  onOpenHistory: () => void;
}

/** Iconos oficiales de los menús de Destiny 2 (DestinyPresentationNodeDefinition), servidos por bungie.net. */
const LANDING_ICONS = {
  chronicles: "https://www.bungie.net/common/destiny2_content/icons/20f0a8628f9ad2d60bfe5e6324ee6cfe.png", // Historias
  universe: "https://www.bungie.net/common/destiny2_content/icons/DestinyPresentationNodeDefinition_cd1c756720046ac6eded22b9a3d8c1bd.png", // Equipamiento
  characters: "https://www.bungie.net/common/destiny2_content/icons/40615067d6d803fb623186c7a7989868.png", // La Vanguardia
};

/**
 * Enemigos: el icono «Destructor» de Bungie solo existe a 33×33 y se pixelaba.
 * Es el mismo dibujo (mira con aspas, marcas y punto central) redibujado en vectorial.
 */
function EnemiesIcon() {
  return (
    <svg aria-hidden="true" className="landing-icon landing-icon-svg" viewBox="0 0 32 32">
      <g fill="none" stroke="#fff" strokeWidth="2.4">
        <path d="M3.5 3.5 10.5 10.5M28.5 3.5 21.5 10.5M3.5 28.5 10.5 21.5M28.5 28.5 21.5 21.5" />
        <path d="M12.5 5.5h7M12.5 26.5h7M5.5 12.5v7M26.5 12.5v7" />
      </g>
      <circle cx="16" cy="16" fill="#fff" r="2.6" />
    </svg>
  );
}

const GAMES = [
  {
    id: "destiny1" as const,
    title: "Destiny",
    subtitle: "EL COMIENZO DEL VIAJE",
    detail: "Explora el Grimorio, los lugares y las expansiones que iniciaron la leyenda.",
    art: "d1",
    image: "/media/destiny%201.jpg",
  },
  {
    id: "destiny2" as const,
    title: "Destiny 2",
    subtitle: "LA LUCHA POR LA LUZ",
    detail: "Recorre sus relatos, destinos y campañas a través de las eras.",
    art: "d2",
    image: "/media/desty%202.jpg",
  },
];

export default function ArchiveLanding({
  onOpenGame,
  onOpenChronicles,
  onOpenGrimoire,
  onOpenUniverse,
  onOpenCharacters,
  onOpenEnemies,
  onOpenHistory,
}: ArchiveLandingProps) {
  return (
    <section className="landing-hub" aria-label="Entradas al archivo">
      <div className="landing-heading">
        <span className="eyebrow">ARCHIVO DEL VIAJERO</span>
        <h2>Elige tu <em>ruta.</em></h2>
        <p>
          Archivo del Viajero: un recorrido por Destiny y Destiny 2 en español. Explora el lore y los relatos de Destiny,
          el Grimorio, las crónicas, personajes, destinos, incursiones y lanzamientos.
        </p>
      </div>

      <div className="game-portal-grid">
        {GAMES.map((entry) => (
          <a
            className={`game-portal-card game-portal-${entry.art}`}
            href={pathForGame(entry.id)}
            key={entry.id}
            onClick={(event) => followInternalLink(event, () => onOpenGame(entry.id))}
          >
            <img className="game-portal-art" src={entry.image} alt="" aria-hidden="true" />
            <span className="game-portal-orbit" aria-hidden="true" />
            <span className="eyebrow">{entry.subtitle}</span>
            <strong>{entry.title}</strong>
            <span className="game-portal-description">{entry.detail}</span>
            <span className="game-portal-link">ENTRAR AL ARCHIVO</span>
          </a>
        ))}
      </div>

      <div className="landing-destinations">
        <article className="landing-destination">
          <img alt="" aria-hidden="true" className="landing-icon" src={LANDING_ICONS.chronicles} />
          <div>
            <span className="eyebrow">HISTORIA · GRIMORIO · LIBROS · RECORRIDO</span>
            <h3>Crónicas</h3>
            <p>Lee la historia de Destiny en orden, el Grimorio y los libros, y sigue el recorrido del Guardián.</p>
          </div>
          <div className="landing-actions">
            <a href="/cronicas/historia" onClick={(event) => followInternalLink(event, onOpenHistory)}>HISTORIA</a>
            <a href="/destiny/grimorio" onClick={(event) => followInternalLink(event, onOpenGrimoire)}>GRIMORIO</a>
            <a href="/cronicas/libros" onClick={(event) => followInternalLink(event, () => onOpenChronicles("books"))}>LIBROS</a>
            <a href="/cronicas/recorrido" onClick={(event) => followInternalLink(event, () => onOpenChronicles("timeline"))}>RECORRIDO</a>
          </div>
        </article>
        <a className="landing-universe" href="/universo/all/all" onClick={(event) => followInternalLink(event, onOpenUniverse)}>
          <img alt="" aria-hidden="true" className="landing-icon" src={LANDING_ICONS.universe} />
          <span>
            <span className="eyebrow">BÚSQUEDA TRANSVERSAL</span>
            <strong>Archivo del universo</strong>
            <span>Armas, armaduras, personajes, lugares, pueblos y clases.</span>
          </span>
        </a>
        <a className="landing-universe landing-characters" href="/personajes/all" onClick={(event) => followInternalLink(event, onOpenCharacters)}>
          <img alt="" aria-hidden="true" className="landing-icon" src={LANDING_ICONS.characters} />
          <span>
            <span className="eyebrow">VENDEDORES · ALIADOS · LEYENDAS</span>
            <strong>Aliados</strong>
            <span>Habla con las figuras de la Torre y del sistema, de Destiny a Destiny 2.</span>
          </span>
        </a>
        <a className="landing-universe landing-enemies" href="/enemigos/all" onClick={(event) => followInternalLink(event, onOpenEnemies)}>
          <EnemiesIcon />
          <span>
            <span className="eyebrow">CAÍDOS · COLMENA · VEX · CABAL · POSEÍDOS</span>
            <strong>Enemigos</strong>
            <span>Especies, enemigos con nombre y jefes de incursión, con su historia.</span>
          </span>
        </a>
      </div>

      <GuardianClassSelector />
    </section>
  );
}
