/**
 * Iconos de especies y facciones enemigas.
 *
 * - Especies de Destiny 2 con glifo oficial (Caídos, Colmena, Vex, Cabal, Poseídos): el icono
 *   blanco del manifiesto (las ventajas «… Arrival» de DestinySandboxPerkDefinition, en bungie.net).
 * - Repudiados, Horrores, Pesadillas y las facciones: SVG de «destiny-icons» de justrealmilk
 *   (github.com/justrealmilk/destiny-icons, CC0 1.0). Están en public/media/site-art/enemigos/iconos/
 *   y son negros: el CSS los pinta de blanco (`invert`).
 *
 * La facción sale del campo «faction/house/affiliation» de la ficha de Destinypedia (`faction` en
 * enemies.json). Si la ficha no la tiene, se deduce del nombre y la descripción.
 */
const BASE = "/media/site-art/enemigos/iconos/";
const BUNGIE = "https://www.bungie.net/common/destiny2_content/icons/";

export interface EnemyIcon {
  src: string;
  /** SVG negro de destiny-icons: hay que invertirlo para verlo blanco. */
  invert: boolean;
}

const local = (file: string): EnemyIcon => ({ src: `${BASE}${file}`, invert: true });
const official = (hash: string): EnemyIcon => ({ src: `${BUNGIE}${hash}.png`, invert: false });

export const RACE_ICON: Partial<Record<string, EnemyIcon>> = {
  fallen: official("c416cbbbfaa7335df22642bdc0b4741e"),
  hive: official("1786d020b4c54d98f0a1af45d50e020a"),
  vex: official("d0b3d767fc6181130f33c0266747fbd8"),
  cabal: official("b48ac90c9e677470087c71e58f9b2d47"),
  taken: official("1338dc6724730f6b0ed6b11a64381089"),
  scorn: local("fallen_scorn.svg"),
  // Horrores (las fuerzas de la Pirámide y el Testigo) y Pesadillas (Shadowkeep).
  dread: local("dread_pyramid.svg"),
  nightmare: local("nightmares.svg"),
};

export interface EnemyFaction {
  id: string;
  label: string;
  icon: EnemyIcon | null;
}

interface FactionInfo {
  label: string;
  /** Sin icono propio: se usa el glifo de la especie del enemigo. */
  icon?: EnemyIcon;
}

/** Facción de Destinypedia (inglés) → nombre en castellano e icono. */
const WIKI_FACTIONS: Record<string, FactionInfo> = {
  // Caídos
  "House of Devils": { label: "Casa de los Demonios", icon: local("fallen_devils.svg") },
  "House of Kings": { label: "Casa de los Reyes", icon: local("fallen_kings.svg") },
  "House of Wolves": { label: "Casa de los Lobos", icon: local("fallen_wolves.svg") },
  "House of Winter": { label: "Casa del Invierno", icon: local("fallen_winter.svg") },
  "House of Dusk": { label: "Casa del Ocaso", icon: local("fallen_dusk.svg") },
  "House of Judgment": { label: "Casa del Juicio", icon: local("fallen_judgement.svg") },
  "House of Light": { label: "Casa de la Luz", icon: local("fallen_light.svg") },
  "House of Spider": { label: "Banda de la Araña", icon: local("fallen_spider.svg") },
  "House of Salvation": { label: "Casa de la Salvación", icon: local("fallen_salvation.svg") },
  "Devil Splicers": { label: "Empalmadores de los Demonios (SIVA)", icon: local("fallen_splicers.svg") },
  "SIVA": { label: "SIVA", icon: local("fallen_splicers.svg") },
  "House of Exile": { label: "Casa del Exilio" },
  "House of Rain": { label: "Casa de la Lluvia" },
  "Kell's Scourge": { label: "Azote del Kell" },
  "Pikers": { label: "Pikers" },
  "Queenbreakers": { label: "Rompereinas" },
  "Taniks' Crew": { label: "Banda de Taniks" },
  // Cabal
  "Red Legion": { label: "Legión Roja", icon: local("cabal_red-legion.svg") },
  "Loyalists": { label: "Leales al Imperio", icon: local("cabal_empire.svg") },
  "Imperial Cabal": { label: "Imperio Cabal", icon: local("cabal_empire.svg") },
  "Emperor Calus": { label: "Emperador Calus" },
  "Shadow Legion": { label: "Legión Sombría" },
  "Blind Legion": { label: "Legión Ciega" },
  "Broken Legion": { label: "Legión Rota" },
  "Sand Eaters": { label: "Comearenas" },
  "Siege Dancers": { label: "Danzantes del Asedio" },
  "Skyburners": { label: "Quemacielos" },
  "Ice Reapers": { label: "Segadores del Hielo" },
  "Dust Giants": { label: "Gigantes del Polvo" },
  "Psion Conclave": { label: "Cónclave Psiónico" },
  "Barant Imperium": { label: "Imperio Barant" },
  "Totality Division": { label: "División de la Totalidad" },
  "Blood Guard": { label: "Guardia de Sangre", icon: local("cabal_red-legion.svg") },
  // Colmena
  "Spawn of Crota": { label: "Progenie de Crota", icon: local("hive_crota.svg") },
  "Blood of Oryx": { label: "Sangre de Oryx" },
  "Venom of Oryx": { label: "Veneno de Oryx" },
  "Savathûn's Brood": { label: "Progenie de Savathûn" },
  "Xivu's Brood": { label: "Progenie de Xivu Arath", icon: local("wrathborn.svg") },
  "Wrathborn": { label: "Nacidos de la Ira", icon: local("wrathborn.svg") },
  "Lucent Brood": { label: "Colmena Lúcida" },
  "Hidden Swarm": { label: "Enjambre Oculto" },
  "Grasp of Nokris": { label: "Garra de Nokris" },
  "The Silent Brood": { label: "Progenie Silenciosa" },
  // Poseídos
  "Dire Taken": { label: "Poseídos Funestos" },
  // Vex
  "Sol Collective": { label: "Colectivo Sol" },
  "Vex Sol Collective": { label: "Colectivo Sol" },
  "Sol Divisive": { label: "Divisivos Sol" },
  "Sol Progeny": { label: "Progenie Sol" },
  "Nessian Schism": { label: "Cisma Nesiano" },
  "Precursors": { label: "Precursores" },
  "Descendants": { label: "Descendientes" },
  "Aphix Invasive": { label: "Invasores Aphix" },
  "Hezen Corrective": { label: "Correctivo Hezen" },
  "Hezen Protective": { label: "Protectorado Hezen" },
  "Virgo Prohibition": { label: "Prohibición Virgo" },
  // Repudiados y Horrores
  "Revenant Scorn": { label: "Repudiados Renacidos" },
  "The Lunar Pyramid": { label: "La Pirámide Lunar", icon: local("dread_pyramid.svg") },
};

interface FactionRule {
  id: string;
  race: string;
  pattern: RegExp;
}

/** Respaldo para las fichas sin facción en la wiki: la facción que nombra antes su texto. */
const RULES: FactionRule[] = [
  { id: "House of Devils", race: "fallen", pattern: /House of Devils/i },
  { id: "House of Kings", race: "fallen", pattern: /House of Kings/i },
  { id: "House of Wolves", race: "fallen", pattern: /House of Wolves/i },
  { id: "House of Winter", race: "fallen", pattern: /House of Winter/i },
  { id: "House of Dusk", race: "fallen", pattern: /House of Dusk/i },
  { id: "House of Judgment", race: "fallen", pattern: /House of Judge?ment/i },
  { id: "House of Light", race: "fallen", pattern: /House of Light/i },
  { id: "House of Spider", race: "fallen", pattern: /\bthe Spider\b|Spider's/i },
  { id: "House of Salvation", race: "fallen", pattern: /House of Salvation|\bEramis\b/i },
  { id: "Devil Splicers", race: "fallen", pattern: /\bSplicers?\b|\bSIVA\b/i },
  { id: "Red Legion", race: "cabal", pattern: /Red Legion|\bGhaul\b/i },
  { id: "Loyalists", race: "cabal", pattern: /\bCaiatl\b|\bLoyalists?\b/i },
  { id: "Shadow Legion", race: "cabal", pattern: /Shadow Legion/i },
  { id: "Spawn of Crota", race: "hive", pattern: /\bCrota\b/i },
  { id: "Xivu's Brood", race: "hive", pattern: /\bXivu Arath\b/i },
  // Los Nacidos de la Ira (la Cacería de Xivu Arath) son de varias especies.
  { id: "Wrathborn", race: "*", pattern: /\bWrathborn\b/i },
];

interface FactionSource {
  race: string;
  name: string;
  faction?: string;
  unitClass?: string;
  rankLabel?: string;
  loreEn: string;
}

const cache = new WeakMap<object, EnemyFaction | null>();

const toFaction = (id: string, race: string): EnemyFaction | null => {
  const info = WIKI_FACTIONS[id];
  if (!info) return null;
  return { id, label: info.label, icon: info.icon ?? RACE_ICON[race] ?? null };
};

export function enemyFaction(enemy: FactionSource): EnemyFaction | null {
  if (cache.has(enemy)) return cache.get(enemy) ?? null;
  let faction = enemy.faction ? toFaction(enemy.faction, enemy.race) : null;
  if (!faction && !enemy.faction) {
    const rules = RULES.filter((rule) => rule.race === enemy.race || rule.race === "*");
    const pick = (text: string) => {
      let best: { rule: FactionRule; index: number } | null = null;
      for (const rule of rules) {
        const index = text.search(rule.pattern);
        if (index >= 0 && (!best || index < best.index)) best = { rule, index };
      }
      return best?.rule ?? null;
    };
    const rule = pick(`${enemy.name} ${enemy.unitClass ?? ""} ${enemy.rankLabel ?? ""}`) ?? pick(enemy.loreEn);
    faction = rule ? toFaction(rule.id, enemy.race) : null;
  }
  cache.set(enemy, faction);
  return faction;
}
