/**
 * Bucles de vídeo opcionales para la pantalla de Personajes.
 *
 * El retrato oficial sale del manifiesto (vendedores). Si quieres que un personaje
 * se mueva como cuando hablas con él en el juego, graba un clip corto en bucle
 * (webm/mp4, sin audio, 4–10 s), guárdalo en
 * `public/media/site-art/personajes/` y añade aquí una línea con su nombre en inglés
 * (el `titleEn` del manifiesto, sin distinguir mayúsculas):
 *
 *   "commander zavala": "/media/site-art/personajes/zavala.webm",
 *
 * Sin entrada, se usa el retrato con su animación de reposo.
 */
const CHARACTER_VIDEO_LOOPS: Record<string, string> = {};

export function getCharacterVideo(titleEn: string): string | null {
  return CHARACTER_VIDEO_LOOPS[titleEn.trim().toLocaleLowerCase("en")] ?? null;
}
