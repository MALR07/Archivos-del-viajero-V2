import { useEffect } from "react";
import { playHover, playSelect } from "../lib/ui-sound";

const INTERACTIVE = "a, button, [role='button'], summary, select, .equipment-tile";

/** Escucha toda la web: tic al entrar en algo pulsable y clic al seleccionarlo. */
export default function UiSounds() {
  useEffect(() => {
    let current: Element | null = null;

    function handleOver(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      const target = event.target instanceof Element ? event.target.closest(INTERACTIVE) : null;
      if (target === current) return;
      current = target;
      if (target && !target.closest("[aria-disabled='true'], :disabled")) playHover();
    }
    function handleClick(event: MouseEvent) {
      const target = event.target instanceof Element ? event.target.closest(INTERACTIVE) : null;
      if (target && !target.closest(":disabled")) playSelect();
    }

    document.addEventListener("pointerover", handleOver, { passive: true });
    document.addEventListener("click", handleClick, { capture: true });
    return () => {
      document.removeEventListener("pointerover", handleOver);
      document.removeEventListener("click", handleClick, { capture: true });
    };
  }, []);

  return null;
}
