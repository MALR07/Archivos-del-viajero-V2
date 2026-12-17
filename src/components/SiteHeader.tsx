import { useState } from "react";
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
export type HeaderSection = "home" | "destiny1" | "destiny2" | "grimoire" | "books" | "timeline" | "universe" | "characters";

interface SiteHeaderProps {
  onHome: () => void;
  onGame: (game: "destiny1" | "destiny2") => void;
  onGrimoire: () => void;
  onBooks: () => void;
  onTimeline: () => void;
  onCatalog: () => void;
  onCharacters: () => void;
  era: SiteEra;
  eraPreference: EraPreference;
  onEraChange: (preference: EraPreference) => void;
  activeSection: HeaderSection;
  /** Título del apartado (arriba a la izquierda en D2, como «MONUMENT OF TRIUMPH»). */
  sectionTitle: string;
  sectionSubtitle: string;
}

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
  era,
  eraPreference,
  onEraChange,
  activeSection,
  sectionTitle,
  sectionSubtitle,
}: SiteHeaderProps) {
  const [sfxOn, setSfxOn] = useState(soundsEnabled);
  const tabs: { section: HeaderSection; href: string; label: string; onOpen: () => void }[] = [
    { section: "destiny1", href: "/destiny", label: "Destiny", onOpen: () => onGame("destiny1") },
    { section: "destiny2", href: "/destiny2", label: "Destiny 2", onOpen: () => onGame("destiny2") },
    { section: "grimoire", href: "/destiny/grimorio", label: "Grimorio", onOpen: onGrimoire },
    { section: "books", href: "/cronicas/libros", label: "Libros", onOpen: onBooks },
    { section: "timeline", href: "/cronicas/recorrido", label: "Recorrido", onOpen: onTimeline },
    { section: "universe", href: "/universo/all/all", label: "Archivo", onOpen: onCatalog },
    { section: "characters", href: "/personajes/all", label: "Personajes", onOpen: onCharacters },
  ];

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
        {tabs.map((tab) => (
          <a
            aria-current={activeSection === tab.section ? "page" : undefined}
            className={activeSection === tab.section ? "nav-current" : undefined}
            href={tab.href}
            key={tab.section}
            onClick={(event) => followInternalLink(event, tab.onOpen)}
          >
            {tab.label}
          </a>
        ))}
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
