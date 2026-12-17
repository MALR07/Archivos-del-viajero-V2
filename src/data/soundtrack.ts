/**
 * Banda sonora del mini reproductor de la cabecera.
 *
 * Cada pista puede ser:
 *  - local:   `src` apuntando a /public/media/audio/... (se reproduce con <audio>)
 *  - YouTube: `youtubeId` (11 caracteres, el ?v= de la URL). Se reproduce en un
 *             iframe oculto de youtube-nocookie.com controlado por postMessage,
 *             así no hace falta relajar la CSP (script-src 'self').
 *
 * Para añadir música: copia una línea, pon el título y el ID del vídeo de YouTube
 * (o el fichero local) en la temporada que corresponda. Los grupos sin pistas
 * no se muestran.
 */
export interface SoundtrackTrack {
  id: string;
  title: string;
  /** Fichero local servido desde /public. */
  src?: string;
  /** ID de vídeo de YouTube. */
  youtubeId?: string;
}

export interface SoundtrackGroup {
  id: string;
  game: "destiny1" | "destiny2";
  label: string;
  tracks: SoundtrackTrack[];
}

export const SOUNDTRACK: SoundtrackGroup[] = [
  {
    id: "d1-base",
    game: "destiny1",
    label: "Destiny · Juego base",
    tracks: [
      { id: "d1-orbit", title: "Órbita (tema del menú)", src: "/media/audio/audio_d1-obita.mp3" },
      // { id: "d1-the-traveler", title: "The Traveler", youtubeId: "XXXXXXXXXXX" },
    ],
  },
  { id: "d1-dark-below", game: "destiny1", label: "La Profunda Oscuridad", tracks: [] },
  { id: "d1-house-of-wolves", game: "destiny1", label: "La Casa de los Lobos", tracks: [] },
  { id: "d1-taken-king", game: "destiny1", label: "El Rey de los Poseídos", tracks: [] },
  { id: "d1-rise-of-iron", game: "destiny1", label: "Los Señores de Hierro", tracks: [] },
  { id: "d2-red-war", game: "destiny2", label: "Destiny 2 · La Guerra Roja", tracks: [] },
  { id: "d2-forsaken", game: "destiny2", label: "Los Renegados", tracks: [] },
  { id: "d2-shadowkeep", game: "destiny2", label: "Bastión de Sombras", tracks: [] },
  { id: "d2-beyond-light", game: "destiny2", label: "Más allá de la Luz", tracks: [] },
  { id: "d2-witch-queen", game: "destiny2", label: "La Reina Bruja", tracks: [] },
  { id: "d2-lightfall", game: "destiny2", label: "Eclipse", tracks: [] },
  { id: "d2-final-shape", game: "destiny2", label: "La Forma Final", tracks: [] },
  { id: "d2-edge-of-fate", game: "destiny2", label: "El Filo del Destino", tracks: [] },
];

/** Volumen por defecto (0–100). Bajo, como música de fondo del menú. */
export const SOUNDTRACK_DEFAULT_VOLUME = 30;
