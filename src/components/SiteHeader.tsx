import { useState, type MouseEvent } from "react";
import { followInternalLink } from "../lib/navigation";
import { setSoundsEnabled, soundsEnabled } from "../lib/ui-sound";
import MusicPlayer from "./MusicPlayer";

export type SiteEra = "d1" | "d2";
/** "auto" sigue al juego que se explora; "d1"/"d2" fuerzan ese estilo en toda la web. */
export type EraPreference = "auto" | SiteEra;
/**
 * La interfaz de Destiny 1 está en revisión: mientras sea false, toda la web usa
 * la de Destiny 2 y los botones AUTO / D1 se ven desactivados. El código de D1 se conserva.
 */
export const D1_INTERFACE_ENABLED = false;
export type HeaderSection = "home" | "destiny1" | "destiny2" | "grimoire" | "books" | "timeline" | "universe" | "characters" | "enemies" | "history";

interface SiteHeaderProps {
  onHome: () => void;
  onGame: (game: "destiny1" | "destiny2") => void;
  onGrimoire: () => void;
  onBooks: () => void;
  onTimeline: () => void;
  onCatalog: () => void;
  onCharacters: () => void;
  onEnemies: () => void;
  onHistory: () => void;
  era: SiteEra;
  eraPreference: EraPreference;
  onEraChange: (preference: EraPreference) => void;
  activeSection: HeaderSection;
  /** Título del apartado (arriba a la izquierda en D2, como «MONUMENT OF TRIUMPH»). */
  sectionTitle: string;
  sectionSubtitle: string;
}

interface NavLink { section: HeaderSection; href: string; label: string; onOpen: () => void }
interface NavGroupItem extends NavLink { hint: string }
type NavEntry = NavLink | { id: string; label: string; items: NavGroupItem[] };

const ERA_OPTIONS: { value: EraPreference; label: string; title: string }[] = [
  { value: "auto", label: "AUTO", title: "El estilo sigue al juego que estás explorando" },
  { value: "d1", label: "D1", title: "Menús de Destiny en toda la web" },
  { value: "d2", label: "D2", title: "Menús de Destiny 2 en toda la web" },
];

export default function SiteHeader({
  onHome,
  onGame,
  onGrimoire,
  onBooks,
  onTimeline,
  onCatalog,
  onCharacters,
  onEnemies,
  onHistory,
  era,
  eraPreference,
  onEraChange,
  activeSection,
  sectionTitle,
  sectionSubtitle,
}: SiteHeaderProps) {
  const [sfxOn, setSfxOn] = useState(soundsEnabled);
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  // Cuatro entradas en vez de nueve: los juegos sueltos y dos grupos con menú desplegable.
  const nav: NavEntry[] = [
    { section: "destiny1", href: "/destiny", label: "Destiny", onOpen: () => onGame("destiny1") },
    { section: "destiny2", href: "/destiny2", label: "Destiny 2", onOpen: () => onGame("destiny2") },
    {
      id: "cronicas",
      label: "Crónicas",
      items: [
        { section: "history", href: "/cronicas/historia", label: "Historia", hint: "Todo el lore en orden", onOpen: onHistory },
        { section: "grimoire", href: "/destiny/grimorio", label: "Grimorio", hint: "Las cartas de Destiny", onOpen: onGrimoire },
        { section: "books", href: "/cronicas/libros", label: "Libros", hint: "Los libros de Bungie", onOpen: onBooks },
        { section: "timeline", href: "/cronicas/recorrido", label: "Recorrido", hint: "Campañas en vídeo", onOpen: onTimeline },
      ],
    },
    {
      id: "universo",
      label: "Universo",
      items: [
        { section: "universe", href: "/universo/all/all", label: "Archivo", hint: "Armas, armaduras y más", onOpen: onCatalog },
        { section: "characters", href: "/personajes/all", label: "Aliados", hint: "Vanguardia, vendedores y amigos", onOpen: onCharacters },
        { section: "enemies", href: "/enemigos/all", label: "Enemigos", hint: "Especies y jefes", onOpen: onEnemies },
      ],
    },
  ];
  const openLink = (event: MouseEvent<HTMLAnchorElement>, onOpen: () => void) => {
    setOpenGroup(null);
    event.currentTarget.blur();
    followInternalLink(event, onOpen);
  };

  return (
    <header className="site-header">
      <a className="brand" href="/" onClick={(event) => followInternalLink(event, onHome)} aria-label="Archivo del Viajero, inicio">
        <img className="brand-mark" src="/media/archivo.optimized.png" alt="" />
        <span className="brand-copy">
          <strong>{sectionTitle}</strong>
          <span>{sectionSubtitle}</span>
        </span>
      </a>
      <nav className="top-nav" aria-label="Navegación principal">
        {nav.map((entry) => {
          if (!("items" in entry)) {
            return (
              <a
                aria-current={activeSection === entry.section ? "page" : undefined}
                className={activeSection === entry.section ? "nav-current" : undefined}
                href={entry.href}
                key={entry.section}
                onClick={(event) => openLink(event, entry.onOpen)}
              >
                {entry.label}
              </a>
            );
          }
          const current = entry.items.some((item) => item.section === activeSection);
          const open = openGroup === entry.id;
          return (
            <div
              className={`nav-group${open ? " nav-group-open" : ""}`}
              key={entry.id}
              onMouseLeave={() => setOpenGroup((value) => (value === entry.id ? null : value))}
            >
              <button
                aria-controls={`nav-menu-${entry.id}`}
                aria-expanded={open}
                className={`nav-group-toggle${current ? " nav-current" : ""}`}
                onClick={() => setOpenGroup(open ? null : entry.id)}
                type="button"
              >
                {entry.label}
              </button>
              <div className="nav-menu" id={`nav-menu-${entry.id}`}>
                {entry.items.map((item) => (
                  <a
                    aria-current={activeSection === item.section ? "page" : undefined}
                    className={activeSection === item.section ? "nav-menu-current" : undefined}
                    href={item.href}
                    key={item.section}
                    onClick={(event) => openLink(event, item.onOpen)}
                  >
                    <strong>{item.label}</strong>
                    <small>{item.hint}</small>
                  </a>
                ))}
              </div>
            </div>
          );
        })}
      </nav>
      <div className="header-tools">
        <div aria-label={`Estilo de los menús (ahora ${era === "d1" ? "Destiny" : "Destiny 2"})`} className="era-switch" role="group">
          {ERA_OPTIONS.map((option) => {
            const locked = !D1_INTERFACE_ENABLED && option.value !== "d2";
            const active = D1_INTERFACE_ENABLED ? eraPreference === option.value : option.value === "d2";
            return (
            <button
              aria-pressed={active}
              className={`era-switch-option${active ? " era-switch-option-active" : ""}`}
              disabled={locked}
              key={option.value}
              onClick={() => onEraChange(option.value)}
              title={locked ? "La interfaz de Destiny 1 está en revisión" : option.title}
              type="button"
            >
              {option.label}
            </button>
            );
          })}
        </div>
        <button
          aria-label={sfxOn ? "Silenciar los sonidos del menú" : "Activar los sonidos del menú"}
          aria-pressed={sfxOn}
          className={`sfx-toggle${sfxOn ? " sfx-toggle-on" : ""}`}
          onClick={() => {
            setSoundsEnabled(!sfxOn);
            setSfxOn(!sfxOn);
          }}
          title={sfxOn ? "Sonidos del menú: activados" : "Sonidos del menú: silenciados"}
          type="button"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
            {sfxOn
              ? <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.6" />
              : <path d="M16.5 9.5l5 5M21.5 9.5l-5 5" stroke="currentColor" strokeLinecap="round" strokeWidth="1.6" />}
          </svg>
        </button>
        <MusicPlayer />
      </div>
    </header>
  );
}
