import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Pinta una ventana emergente directamente en <body>.
 * Dentro de una sección con animación o transform, `position: fixed` deja de referirse a la
 * pantalla: la ventana aparecía arriba del todo de la sección (fuera de la vista) y el velo
 * se tragaba la rueda, así que la página parecía congelada. Aquí siempre queda centrada en
 * la pantalla del usuario, y mientras está abierta la página de fondo no se desplaza.
 */
export default function ModalLayer({ children }: { children: ReactNode }) {
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => { root.style.overflow = previous; };
  }, []);
  return createPortal(children, document.body);
}
