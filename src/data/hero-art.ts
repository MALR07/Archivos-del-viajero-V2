import { RAID_PGCR_IMAGES } from "./raid-pgcr.generated";

/**
 * Imágenes que rotan en la portada. La primera es el arte de siempre.
 * Para añadir las tuyas (arte conceptual, capturas…), cópialas en
 * public/media/site-art/portada/ y añade aquí su ruta.
 */
const LOCAL_ART = [
  "/media/site-art/portada/arte%20intro.jpg",
  "/media/site-art/titan2.jpg",
  "/media/site-art/cazador.jpg",
  "/media/site-art/hecicero.jpg",
];

/** Imágenes oficiales del manifiesto (servidas por bungie.net), intercaladas con las locales. */
const OFFICIAL_ART = Object.values(RAID_PGCR_IMAGES);

export const HERO_ART: readonly string[] = (() => {
  const result: string[] = [];
  const longest = Math.max(LOCAL_ART.length, OFFICIAL_ART.length);
  for (let index = 0; index < longest; index += 1) {
    if (LOCAL_ART[index]) result.push(LOCAL_ART[index]);
    if (OFFICIAL_ART[index]) result.push(OFFICIAL_ART[index]);
  }
  return result;
})();
