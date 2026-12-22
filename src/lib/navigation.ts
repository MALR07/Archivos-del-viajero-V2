import type { MouseEvent } from "react";

/** Evento con el que cualquier componente pide a App que abra una ruta interna. */
export const NAVIGATE_EVENT = "archivo:navigate";

/** Navega a una ruta de la web (Historia, Enemigos, una carta, un arma…) desde cualquier sitio. */
export function navigateTo(path: string): void {
  if (path === window.location.pathname) return;
  window.history.pushState({ returnPath: window.location.pathname }, "", path);
  window.dispatchEvent(new Event(NAVIGATE_EVENT));
}

export function followInternalLink(event: MouseEvent<HTMLAnchorElement>, onNavigate: () => void): void {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  onNavigate();
}
