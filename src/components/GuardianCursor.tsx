import { useEffect, useRef } from "react";

const INTERACTIVE = "a, button, [role='button'], select, summary, label, input[type='range'], input[type='checkbox'], .equipment-tile";
const TEXT_INPUT = "input:not([type='range']):not([type='checkbox']):not([type='radio']), textarea, [contenteditable='true']";

/**
 * Cursor de los menús de Destiny en PC: un disco blanco translúcido que sigue
 * al ratón con inercia y, como el "aim assist" de los menús, se frena y se
 * atrae un poco hacia el elemento interactivo que tiene debajo, agrandándose.
 * Solo con ratón (pointer: fine). En campos de texto vuelve el cursor normal.
 */
export default function GuardianCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cursor = cursorRef.current;
    if (!cursor) return;
    const finePointer = window.matchMedia("(pointer: fine)");
    if (!finePointer.matches) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const root = document.documentElement;
    root.classList.add("has-guardian-cursor");

    const mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const position = { ...mouse };
    let target: Element | null = null;
    let visible = false;
    let frame = 0;

    function render() {
      let goalX = mouse.x;
      let goalY = mouse.y;
      let ease = 0.38;
      if (target) {
        // Atracción suave hacia el centro del elemento (magnetismo del menú).
        const rect = target.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const pull = rect.width * rect.height < 160 * 160 ? 0.22 : 0.08;
        goalX += (centerX - goalX) * pull;
        goalY += (centerY - goalY) * pull;
        ease = 0.2;
      }
      if (reducedMotion) ease = 1;
      position.x += (goalX - position.x) * ease;
      position.y += (goalY - position.y) * ease;
      cursor!.style.transform = `translate3d(${position.x}px, ${position.y}px, 0)`;
      frame = window.requestAnimationFrame(render);
    }

    function handleMove(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      mouse.x = event.clientX;
      mouse.y = event.clientY;
      if (!visible) {
        visible = true;
        position.x = mouse.x;
        position.y = mouse.y;
        cursor!.classList.add("guardian-cursor-visible");
      }
      const element = event.target instanceof Element ? event.target : null;
      const onText = Boolean(element?.closest(TEXT_INPUT));
      cursor!.classList.toggle("guardian-cursor-text", onText);
      const interactive = onText ? null : element?.closest(INTERACTIVE) ?? null;
      if (interactive !== target) {
        target = interactive;
        cursor!.classList.toggle("guardian-cursor-hover", Boolean(target));
      }
    }

    function handleDown() { cursor!.classList.add("guardian-cursor-press"); }
    function handleUp() { cursor!.classList.remove("guardian-cursor-press"); }
    function handleLeave() {
      visible = false;
      cursor!.classList.remove("guardian-cursor-visible");
    }

    window.addEventListener("pointermove", handleMove, { passive: true });
    window.addEventListener("pointerdown", handleDown);
    window.addEventListener("pointerup", handleUp);
    document.documentElement.addEventListener("pointerleave", handleLeave);
    window.addEventListener("blur", handleLeave);
    frame = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerdown", handleDown);
      window.removeEventListener("pointerup", handleUp);
      document.documentElement.removeEventListener("pointerleave", handleLeave);
      window.removeEventListener("blur", handleLeave);
      root.classList.remove("has-guardian-cursor");
    };
  }, []);

  return (
    <div aria-hidden="true" className="guardian-cursor" ref={cursorRef}>
      <span className="guardian-cursor-ring" />
      <span className="guardian-cursor-core" />
    </div>
  );
}
