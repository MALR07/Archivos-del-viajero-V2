import he from "he";

export function decodeHtmlEntities(text: string): string {
  return he.decode(text);
}

/**
 * Bungie deja en algunas descripciones variables del perfil del jugador, como
 * «(queda/n {var:1951161172})», que el juego rellena con su progreso. Sin perfil
 * no hay valor: se quita el paréntesis entero o, si va suelto, solo la variable.
 */
export function stripStringVariables(text: string): string;
export function stripStringVariables(text: string | null): string | null;
export function stripStringVariables(text: string | null): string | null {
  if (!text || !text.includes("{var:")) return text;
  return text
    .replace(/[ \t]*\([^()]*\{var:\d+\}[^()]*\)/gu, "")
    .replace(/\{var:\d+\}/gu, "")
    .replace(/[ \t]{2,}/gu, " ")
    .replace(/[ \t]+([.,;:!?)])/gu, "$1")
    .trim();
}

export function stripHtmlMarkup(text: string): string {
  return decodeHtmlEntities(text)
    .replace(/<br\s*\/?>/giu, "\n")
    .replace(/<\/(?:p|div|li|h[1-6])\s*>/giu, "\n\n")
    .replace(/<[^>]*>/gu, "")
    .replace(/\n{3,}/gu, "\n\n")
    .trim();
}
