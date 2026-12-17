import { RAID_PGCR_IMAGES } from "./raid-pgcr.generated";

export interface RaidArtwork {
  src: string;
  /** Imagen local de respaldo si la del manifiesto falla. */
  fallbackSrc?: string;
  sourceUrl: string;
  credit: string;
}

const DESTINY_1_RAID_ARTWORK: Readonly<Record<string, RaidArtwork>> = {
  "vault-of-glass-d1": {
    src: "/media/site-art/raids/destiny1/vault-of-glass-d1.jpg",
    sourceUrl: "https://destiny.fandom.com/wiki/File:Vault.jpg",
    credit: "CAPTURA DE DESTINY · BUNGIE (DESTINYPEDIA)",
  },
  "crotas-end-d1": {
    src: "/media/site-art/raids/destiny1/crotas-end-d1.jpg",
    sourceUrl: "https://destiny.fandom.com/wiki/File:Crota%27s_End.jpg",
    credit: "CAPTURA DE DESTINY · BUNGIE (DESTINYPEDIA)",
  },
  "kings-fall-d1": {
    src: "/media/site-art/raids/destiny1/kings-fall-d1.jpg",
    sourceUrl: "https://destiny.fandom.com/wiki/File:KingsFallHeader.jpg",
    credit: "CAPTURA DE DESTINY · BUNGIE (DESTINYPEDIA)",
  },
  "wrath-of-the-machine": {
    src: "/media/site-art/raids/destiny1/wrath-of-the-machine.jpg",
    sourceUrl: "https://destiny.fandom.com/wiki/File:WrathoftheMachineHeader.jpg",
    credit: "CAPTURA DE DESTINY · BUNGIE (DESTINYPEDIA)",
  },
};

/**
 * Destiny 2: sin imágenes locales. Se usa la imagen oficial del juego (pgcrImage)
 * que descarga `npm run sync:raid-images` (también se ejecuta al arrancar Docker
 * con BUNGIE_API_KEY) en src/data/raid-pgcr.generated.ts.
 */
const DESTINY_2_RAID_ARTWORK: Readonly<Record<string, RaidArtwork>> = {};

/**
 * Si `npm run sync:raid-images` ha encontrado la imagen oficial del juego
 * (pgcrImage), se usa esa; la imagen local queda como respaldo (`fallbackSrc`).
 */
export function getRaidArtwork(raidId: string): RaidArtwork | null {
  const local = DESTINY_1_RAID_ARTWORK[raidId] ?? DESTINY_2_RAID_ARTWORK[raidId] ?? null;
  const pgcr = RAID_PGCR_IMAGES[raidId];
  if (!pgcr) return local;
  return {
    src: pgcr,
    fallbackSrc: local?.src,
    sourceUrl: pgcr,
    credit: "IMAGEN DEL JUEGO · BUNGIE (MANIFIESTO)",
  };
}
