/**
 * Mazmorras (Destiny 2) y asaltos (Destiny 1 y 2). Datos: nombre oficial,
 * lanzamiento, destino y jefe final según Destinypedia. La imagen es la
 * «pgcrImage» oficial que descarga scripts/sync-raid-images.mjs por su nombre.
 */
export type ActivityKind = "dungeon" | "strike";

export interface ActivityDefinition {
  id: string;
  kind: ActivityKind;
  game: "destiny1" | "destiny2";
  /** Nombre oficial en inglés (también se usa para buscar su imagen en el manifiesto). */
  titleEn: string;
  release: string;
  location: string;
  boss: string;
  /** Retirado a la Bóveda de contenido de Destiny. */
  vaulted?: boolean;
  /** ID de un vídeo de YouTube de la actividad completa (opcional). */
  videoId?: string;
}

/**
 * Vídeos de cada actividad: id de la actividad → ID de YouTube (11 caracteres, el ?v= de la URL).
 * Las que no tengan vídeo aquí ofrecen buscarlo en YouTube.
 */
export const ACTIVITY_VIDEOS: Readonly<Record<string, string>> = {
  // "the-shattered-throne": "XXXXXXXXXXX",
};

const dungeon = (id: string, titleEn: string, release: string, location: string, boss: string): ActivityDefinition =>
  ({ id, kind: "dungeon", game: "destiny2", titleEn, release, location, boss });
const strike = (
  game: "destiny1" | "destiny2",
  id: string,
  titleEn: string,
  release: string,
  location: string,
  boss: string,
  vaulted = false,
): ActivityDefinition => ({ id, kind: "strike", game, titleEn, release, location, boss, vaulted });

export const activities: ActivityDefinition[] = [
  // ---------- Mazmorras de Destiny 2 ----------
  dungeon("the-shattered-throne", "The Shattered Throne", "Los Renegados", "Eleusinia, Plano Ascendente", "Dul Incaru, el Eterno Retorno"),
  dungeon("pit-of-heresy", "Pit of Heresy", "Bastión de Sombras", "Necrópolis, Luna", "Zulmak, Instrumento del Tormento"),
  dungeon("prophecy", "Prophecy", "Temporada de las Llegadas", "Espacio desconocido", "Eco de Kell"),
  dungeon("grasp-of-avarice", "Grasp of Avarice", "Paquete del 30.º aniversario", "Vigía Celeste, Cosmódromo", "Capitán Avarokk, el Codicioso"),
  dungeon("duality", "Duality", "Temporada de los Atormentados", "Leviatán abandonado, Luna", "Pesadilla de Caiatl"),
  dungeon("spire-of-the-watcher", "Spire of the Watcher", "Temporada del Serafín", "Espira de Ares, Marte", "Persys, Ruina Primordial"),
  dungeon("ghosts-of-the-deep", "Ghosts of the Deep", "Temporada de las Profundidades", "Arcología del Nuevo Pacífico, Titán", "Šimmumah ur-Nokru, Nigromante Lúcida"),
  dungeon("warlords-ruin", "Warlord's Ruin", "Temporada del Deseo", "Risco Ventoso, Zona Muerta Europea", "Venganza de Hefnd, Quimera Plagada"),
  dungeon("vespers-host", "Vesper's Host", "Episodio: Aparecido", "Estación Vesper, órbita de Europa", "El Titiritero Corrupto"),
  dungeon("sundered-doctrine", "Sundered Doctrine", "Episodio: Herejía", "Pirámide Hundida, Mundo del Trono", "Kerrev, el Borrado"),
  dungeon("equilibrium", "Equilibrium", "Renegados", "Venus", "Dredgen Sere"),

  // ---------- Asaltos de Destiny 1 ----------
  strike("destiny1", "the-devils-lair", "The Devil's Lair", "Destiny", "Cosmódromo, Tierra", "Sepiks Prime"),
  strike("destiny1", "the-summoning-pits", "The Summoning Pits", "Destiny", "Océano de Tormentas, Luna", "Phogoth, el Indómito"),
  strike("destiny1", "the-nexus", "The Nexus", "Destiny", "Sumidero de Ishtar, Venus", "Sekrion, Mente del Nexo"),
  strike("destiny1", "winters-run", "Winter's Run", "Destiny", "Cosmódromo, Tierra", "Aksor, Sacerdote Arconte"),
  strike("destiny1", "cerberus-vae-iii", "Cerberus Vae III", "Destiny", "Bahía Meridiana, Marte", "Valus Ta'aurc"),
  strike("destiny1", "dust-palace", "Dust Palace", "Destiny", "Marte", "Los Desolladores Psiónicos"),
  strike("destiny1", "the-will-of-crota", "The Will of Crota", "La Profunda Oscuridad", "Cosmódromo, Tierra", "Omnigul, Voluntad de Crota"),
  strike("destiny1", "the-undying-mind", "The Undying Mind", "La Profunda Oscuridad", "Bahía Meridiana, Marte", "La Mente Imperecedera"),
  strike("destiny1", "the-shadow-thief", "The Shadow Thief", "La Casa de los Lobos", "Océano de Tormentas, Luna", "Taniks, el Marcado"),
  strike("destiny1", "fallen-saber", "Fallen S.A.B.E.R.", "El Rey de los Poseídos", "Cosmódromo, Tierra", "S.A.B.E.R.-2"),
  strike("destiny1", "shield-brothers", "Shield Brothers", "El Rey de los Poseídos", "Acorazado, Saturno", "Valus Mau'ual y Valus Tlu'urn"),
  strike("destiny1", "the-sunless-cell", "The Sunless Cell", "El Rey de los Poseídos", "Acorazado, Saturno", "Alak-Hul, la Hoja Oscura"),
  strike("destiny1", "echo-chamber", "Echo Chamber", "El Rey de los Poseídos", "Sumidero de Ishtar, Venus", "Theosyion, la Mente Restauradora"),
  strike("destiny1", "blighted-chalice", "Blighted Chalice", "Actualización de abril", "Océano de Tormentas, Luna", "Malok, Orgullo de Oryx"),
  strike("destiny1", "the-abomination-heist", "The Abomination Heist", "Actualización de abril", "Océano de Tormentas, Luna", "Abominación de la Colmena"),
  strike("destiny1", "sepiks-perfected", "Sepiks Perfected", "Los Señores de Hierro", "Cosmódromo, Tierra", "Sepiks Perfecto"),
  strike("destiny1", "the-wretched-eye", "The Wretched Eye", "Los Señores de Hierro", "Tierras de la Plaga, Tierra", "Kovik, Sacerdote Empalmador"),

  // ---------- Asaltos de Destiny 2 ----------
  strike("destiny2", "the-arms-dealer", "The Arms Dealer", "Destiny 2", "Zona Muerta Europea, Tierra", "Bracus Zahn"),
  strike("destiny2", "lake-of-shadows", "Lake of Shadows", "Destiny 2", "Zona Muerta Europea, Tierra", "Grask, el Consumido"),
  strike("destiny2", "savathuns-song", "Savathûn's Song", "Destiny 2", "Arcología del Nuevo Pacífico, Titán", "El Canto de Savathûn", true),
  strike("destiny2", "exodus-crash", "Exodus Crash", "Destiny 2", "Valle Arcadio, Neso", "Thaviks, el Depravado"),
  strike("destiny2", "the-inverted-spire", "The Inverted Spire", "Destiny 2", "Neso", "Protheon, Mente Modular"),
  strike("destiny2", "the-insight-terminus", "The Insight Terminus", "Destiny 2", "Valle Arcadio, Neso", "Kargen, el Tecnócrata"),
  strike("destiny2", "the-pyramidion", "The Pyramidion", "Destiny 2", "Meseta del Eco, Ío", "Brakion, Mente Génesis", true),
  strike("destiny2", "tree-of-probabilities", "Tree of Probabilities", "La Maldición de Osiris", "Campos de Cristal, Mercurio", "Valus Thuun", true),
  strike("destiny2", "a-garden-world", "A Garden World", "La Maldición de Osiris", "Mercurio", "Dendron, Mente Raíz", true),
  strike("destiny2", "strange-terrain", "Strange Terrain", "Mente Bélica", "Cuenca de Hellas, Marte", "Nokris, Heraldo de Xol", true),
  strike("destiny2", "will-of-the-thousands", "Will of the Thousands", "Mente Bélica", "Marte", "Xol, Voluntad de los Millares", true),
  strike("destiny2", "broodhold", "Broodhold", "Los Renegados", "Costa Enredada, Arrecife", "In Ananh, Reina de la Prole", true),
  strike("destiny2", "warden-of-nothing", "Warden of Nothing", "Los Renegados", "Prisión de los Ancianos, Arrecife", "El Alcaide Loco"),
  strike("destiny2", "the-hollowed-lair", "The Hollowed Lair", "Los Renegados", "Costa Enredada, Arrecife", "Fikrul, el Fanático", true),
  strike("destiny2", "the-corrupted", "The Corrupted", "Los Renegados", "Ciudad Ensoñada, Arrecife", "Sedia"),
  strike("destiny2", "the-festering-core", "The Festering Core", "Bastión de Sombras", "Meseta del Eco, Ío", "Baurisk, Enviado de Savathûn", true),
  strike("destiny2", "the-scarlet-keep", "The Scarlet Keep", "Bastión de Sombras", "Océano de Tormentas, Luna", "Hashladûn, Hija de Crota"),
  strike("destiny2", "the-disgraced", "The Disgraced", "Más allá de la Luz", "Europa", "Navota, Engendro de Eir"),
  strike("destiny2", "the-glassway", "The Glassway", "Más allá de la Luz", "Caos de Rathmore, Europa", "Belmon, Mente Trascendente"),
  strike("destiny2", "the-devils-lair-d2", "The Devil's Lair", "Temporada de los Elegidos", "Cosmódromo, Tierra", "Sepiks Prime"),
  strike("destiny2", "proving-grounds", "Proving Grounds", "Temporada de los Elegidos", "Valle Arcadio, Neso", "Ignovun, Elegido de Caiatl"),
  strike("destiny2", "the-lightblade", "The Lightblade", "La Reina Bruja", "Corte de Savathûn, Mundo del Trono", "Alak-Hul, la Hoja de Luz"),
  strike("destiny2", "birthplace-of-the-vile", "Birthplace of the Vile", "La Reina Bruja", "Mundo del Trono", "Heimiks, Guardián de la Cosecha"),
  strike("destiny2", "hypernet-current", "HyperNet Current", "Eclipse", "Neomuna, Neptuno", "Parthenios, Mente a la Deriva"),
  strike("destiny2", "liminality", "Liminality", "La Forma Final", "El Corazón Pálido", "Kataxiia, Atormentadora de los Ahamkara"),
  strike("destiny2", "the-sunless-cell-d2", "The Sunless Cell", "Episodio: Herejía", "Acorazado, anillos de Saturno", "Obak-Hul, el Encarcelado"),
];

export interface ActivityRewards {
  /** Exótico de la actividad (nombre oficial en inglés). */
  exotic?: string;
  /** Cómo se consigue el exótico, si no cae directamente. */
  exoticNote?: string;
  weapons: string[];
  armorSet?: string;
}

/** Botín importante de cada mazmorra según Destinypedia. */
export const ACTIVITY_REWARDS: Readonly<Record<string, ActivityRewards>> = {
  "the-shattered-throne": {
    exotic: "Wish-Ender", exoticNote: "Misión exótica «Recuerdo del cazador»",
    weapons: ["Abide the Return", "Retold Tale", "Sleepless", "Tigerspite", "Twilight Oath", "Vouchsafe", "Waking Vigil"],
    armorSet: "Reverie Dawn",
  },
  "pit-of-heresy": {
    exotic: "Xenophage", exoticNote: "Misión exótica",
    weapons: ["Apostate", "Blasphemer", "Heretic", "Premonition", "Every Waking Moment", "Loud Lullaby", "Night Terror", "Tranquility"],
    armorSet: "Dreambane",
  },
  prophecy: {
    weapons: ["Judgment", "Darkest Before", "A Sudden Death", "Prosecutor", "Adjudicator", "Relentless"],
  },
  "grasp-of-avarice": {
    exoticNote: "Catalizador de Gjallarhorn (vándalos atracadores y cofres)",
    weapons: ["1000 Yard Stare", "Eyasluna", "Hero of Ages", "Matador 64"],
    armorSet: "Echo (Twisting / Descending / Corrupting)",
  },
  duality: {
    exotic: "Heartshadow",
    weapons: ["Fixed Odds", "Lingering Dread", "New Purpose", "Stormchaser", "The Epicurean", "Unforgiven"],
    armorSet: "Deep Explorer",
  },
  "spire-of-the-watcher": {
    exotic: "Hierarchy of Needs",
    weapons: ["Long Arm", "Liminal Vigil", "Terminus Horizon", "Wilderflight", "Seventh Seraph Carbine", "Seventh Seraph Officer Revolver"],
    armorSet: "TM Custom",
  },
  "ghosts-of-the-deep": {
    exotic: "The Navigator",
    weapons: ["New Pacific Epitaph", "Greasy Luck", "No Survivors", "Cold Comfort"],
    armorSet: "Taken King",
  },
  "warlords-ruin": {
    exotic: "Buried Bloodline",
    weapons: ["Dragoncult Sickle", "Naeem's Lance", "Indebted Kindness", "Vengeful Whisper"],
    armorSet: "Dark Age",
  },
  "vespers-host": {
    exotic: "Ice Breaker",
    weapons: ["VS Chill Inhibitor", "VS Gravitic Arrest", "VS Pyroelectric Propellant", "VS Velocity Baton"],
    armorSet: "Spacewalk",
  },
  "sundered-doctrine": {
    exotic: "Finality's Auger",
    weapons: ["Unloved", "Unsworn", "Unworthy", "Unvoiced"],
    armorSet: "Flain",
  },
  equilibrium: {
    exotic: "Heirloom",
    weapons: ["Conspiracy Honed", "Bitter End", "High Tyrant", "Sullen Claw", "Voltaic Shade", "Zealous Ideal"],
    armorSet: "Sage Protector",
  },
};

/** Nombres en inglés para buscar la pgcrImage en el manifiesto (lo usa sync-raid-images). */
export const ACTIVITY_MANIFEST_NAMES: Readonly<Record<string, string[]>> = Object.fromEntries(
  activities.map((activity) => [activity.id, [activity.titleEn]]),
);
