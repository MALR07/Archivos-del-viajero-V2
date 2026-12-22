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
  // Vídeos de los canales oficiales (Bungie, Destiny 2, «- Topic») y, donde no hay subida
  // oficial del tema, de archivos de la música del juego. Comprobados con oEmbed (se pueden incrustar).
  {
    id: "d1-base",
    game: "destiny1",
    label: "Destiny · Juego base",
    tracks: [
      { id: "d1-orbit", title: "Órbita (tema del menú)", src: "/media/audio/audio_d1-obita.mp3" },
      { id: "d1-the-traveler", title: "The Traveler", youtubeId: "-2x9OH3vuTE" },
      { id: "d1-the-tower", title: "La Torre (The Tower)", youtubeId: "2Az7XLGHvZ8" },
    ],
  },
  { id: "d1-dark-below", game: "destiny1", label: "La Profunda Oscuridad", tracks: [
    { id: "d1-soul-of-crota", title: "Soul of Crota", youtubeId: "wVbvEqZyuEE" },
  ] },
  { id: "d1-house-of-wolves", game: "destiny1", label: "La Casa de los Lobos", tracks: [
    { id: "d1-the-reef", title: "The Reef", youtubeId: "dJEKPL80mSQ" },
  ] },
  { id: "d1-taken-king", game: "destiny1", label: "El Rey de los Poseídos", tracks: [
    { id: "d1-remembrance", title: "Remembrance", youtubeId: "B27V0XfleAA" },
    { id: "d1-regicide", title: "Regicide (Oryx)", youtubeId: "pvBsGiSUCYk" },
  ] },
  { id: "d1-rise-of-iron", game: "destiny1", label: "Los Señores de Hierro", tracks: [
    { id: "d1-rise-of-iron-theme", title: "Rise of Iron", youtubeId: "3J0sB8Palo4" },
  ] },
  { id: "d2-red-war", game: "destiny2", label: "Destiny 2 · La Guerra Roja", tracks: [
    { id: "d2-journey", title: "Journey", youtubeId: "zYfe9caNqfA" },
    { id: "d2-the-last-city", title: "La Torre (The Last City)", youtubeId: "WQqKJHvpYxo" },
    { id: "d2-view-from-orbit", title: "Órbita (View from Orbit)", youtubeId: "Rz9yfvrqNnA" },
  ] },
  { id: "d2-curse-of-osiris", game: "destiny2", label: "La Maldición de Osiris", tracks: [
    { id: "d2-garden-world", title: "Garden World", youtubeId: "fH-yvKfXSdg" },
  ] },
  { id: "d2-warmind", game: "destiny2", label: "Mente Bélica", tracks: [
    { id: "d2-warmind-theme", title: "Warmind", youtubeId: "M4ucqbFNDrU" },
  ] },
  { id: "d2-forsaken", game: "destiny2", label: "Los Renegados y su año", tracks: [
    { id: "d2-forsaken-theme", title: "Forsaken", youtubeId: "l7vpszYDFEo" },
    { id: "d2-forge", title: "Temporada de la Forja · The Forge", youtubeId: "yWboWjt0KM0" },
    { id: "d2-gambit", title: "Temporada del Vagabundo · Gambito", youtubeId: "z60BFLUBEpI" },
    { id: "d2-menagerie", title: "Temporada de la Opulencia · The Menagerie", youtubeId: "BYxgPMBL3Jo" },
  ] },
  { id: "d2-shadowkeep", game: "destiny2", label: "Bastión de Sombras y su año", tracks: [
    { id: "d2-shadowkeep-theme", title: "Shadowkeep", youtubeId: "_mK9LaglvtU" },
    { id: "d2-undying", title: "Temporada de los Imperecederos · Opening", youtubeId: "RMQaAHDvS7M" },
    { id: "d2-dawn", title: "Temporada del Alba · Out of Time", youtubeId: "NalZW4zKwE4" },
    { id: "d2-worthy", title: "Temporada de los Dignos · Trials of Osiris", youtubeId: "Fq_0jhOWab4" },
    { id: "d2-arrivals", title: "Temporada de las Llegadas · Prophecy", youtubeId: "SwSsrjw51W8" },
  ] },
  { id: "d2-beyond-light", game: "destiny2", label: "Más allá de la Luz y su año", tracks: [
    { id: "d2-beyond-light-theme", title: "Beyond Light", youtubeId: "FOo7On4XHV8" },
    { id: "d2-chosen", title: "Temporada de los Elegidos · Dust Giants Redux", youtubeId: "Ljq_fQ0RnKA" },
    { id: "d2-splicer", title: "Temporada del Empalmador · Synthwave", youtubeId: "ZCBS9eQCmEE" },
  ] },
  { id: "d2-witch-queen", game: "destiny2", label: "La Reina Bruja y su año", tracks: [
    { id: "d2-witch-queen-theme", title: "The Witch Queen", youtubeId: "BopgUqp95po" },
    { id: "d2-risen", title: "Temporada de los Resurgidos · PsiOps", youtubeId: "sEENns--Njg" },
    { id: "d2-haunted", title: "Temporada de los Atormentados · Catharsis", youtubeId: "mLp4Wq8t_ds" },
    { id: "d2-plunder", title: "Temporada del Saqueo · For Ketch and Crew", youtubeId: "GgLzVt5eEXA" },
    { id: "d2-seraph", title: "Temporada del Serafín · Distant Sky", youtubeId: "vSz1644aYj8" },
  ] },
  { id: "d2-lightfall", game: "destiny2", label: "Eclipse y su año", tracks: [
    { id: "d2-lightfall-theme", title: "Lightfall", youtubeId: "OeEeyDQccyE" },
    { id: "d2-defiance", title: "Temporada de la Resistencia · Towerfall", youtubeId: "tYCM1F8zsz4" },
    { id: "d2-deep", title: "Temporada de las Profundidades · Become Leviathan", youtubeId: "iAaojC65rRw" },
    { id: "d2-witch", title: "Temporada de la Bruja · Hidden Truth", youtubeId: "EmJ_xIN2jJI" },
    { id: "d2-wish", title: "Temporada del Deseo · Queen's Oracle", youtubeId: "VGQvAezjDDM" },
  ] },
  { id: "d2-final-shape", game: "destiny2", label: "La Forma Final y sus episodios", tracks: [
    { id: "d2-final-shape-theme", title: "The Final Shape", youtubeId: "FBIvTqN_iDk" },
    { id: "d2-echoes", title: "Episodio Ecos · Choir of One", youtubeId: "n0tSdSjreds" },
    { id: "d2-revenant", title: "Episodio Resurgimiento · The Last City", youtubeId: "-zsOtZhCeg8" },
    { id: "d2-heresy", title: "Episodio Herejía · Last Stand", youtubeId: "-_1iUMMdWuw" },
  ] },
  { id: "d2-edge-of-fate", game: "destiny2", label: "Los Confines del Destino", tracks: [
    { id: "d2-edge-of-fate-theme", title: "An Invitation", youtubeId: "ei_fmBvohGo" },
    { id: "d2-renegades", title: "Los Desertores · Banda sonora completa", youtubeId: "Vs2oLD8_k6I" },
    { id: "d2-monument", title: "Monumento al Triunfo · So Far, Together", youtubeId: "6NBMf_6e0TA" },
  ] },
];

/** Volumen por defecto (0–100). Bajo, como música de fondo del menú. */
export const SOUNDTRACK_DEFAULT_VOLUME = 30;
