/**
 * Imágenes que rotan en la portada, siempre en este orden (no al azar).
 * Arte oficial de Bungie: el arte clave de cada expansión/temporada
 * de Destiny 1 y 2, en orden cronológico. Solo las de buena resolución (≥ 1280 px):
 * el arte de temporada que da la API (background_season_XX) mide 720×405 y con
 * bordes difuminados, así que en pantalla completa se vería peor.
 * Para añadir más, cópialas en public/media/site-art/ y añade aquí su ruta.
 */
const D1 = "/media/site-art/lanzamientos/destiny1";
const D2 = "/media/site-art/lanzamientos/destiny2";

export const HERO_ART: readonly string[] = [
  "/media/site-art/portada/arte%20intro.jpg",
  `${D1}/destiny-key-art.jpg`,
  `${D1}/the-dark-below-hd.optimized.jpg`,
  `${D1}/house-of-wolves-hd-portrait.jpg`,
  `${D1}/the-taken-king-hd.optimized.jpg`,
  `${D1}/the-taken-king-april-update-hd.jpg`,
  `${D1}/age-of-triumph-art.optimized.jpg`,
  `${D2}/destiny-2-curse-of-osiris.jpg`,
  `${D2}/140517-destiny_2_bastion%20sombrasn.jpg`,
  `${D2}/caza.jpg`,
  `${D2}/destiny2simbionte.jpg`,
  `${D2}/perdidos%202.jpg`,
  `${D2}/the%20reina%20bruja.jpeg`,
  `${D2}/eclise.jpeg`,
  `${D2}/resitencia.jpg`,
  `${D2}/profundidades.jpg`,
  `${D2}/tem%20brujas.jpg`,
  `${D2}/froma%20final.jpg`,
  `${D2}/Destiny-2-Resurgimiento-2.jpg`,
  `${D2}/confines%20destino.jpg`,
  `${D2}/desertores.optimized.jpg`,
];
