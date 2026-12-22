import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { RarityTier } from "../lib/rarity";

interface InspectViewerProps {
  imageUrl: string;
  fallbackUrl?: string | null;
  title: string;
  tier: RarityTier;
  /** Aviso visible (p. ej. cuando el modelo 3D real no se pudo cargar). */
  note?: string;
}

const MAX_YAW = 55;
const MAX_PITCH = 18;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Inspector "pseudo-3D" al estilo de la pantalla de inspección de Destiny 2.
 * Usa el render oficial del objeto (screenshot del manifiesto) y lo gira en
 * perspectiva con el ratón / el dedo, con reflejo, brillo y suelo holográfico.
 * Es el respaldo de GearModelViewer (3D real) cuando el objeto no tiene modelo o falla.
 */
export default function InspectViewer({ imageUrl, fallbackUrl, title, tier, note }: InspectViewerProps) {
  const [rotation, setRotation] = useState({ yaw: 0, pitch: 0 });
  const [dragging, setDragging] = useState(false);
  const [touched, setTouched] = useState(false);
  const dragStart = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStart.current = { x: event.clientX, y: event.clientY, ...rotation };
    setDragging(true);
    setTouched(true);
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const start = dragStart.current;
    if (!start) return;
    setRotation({
      yaw: clamp(start.yaw + (event.clientX - start.x) * 0.35, -MAX_YAW, MAX_YAW),
      pitch: clamp(start.pitch - (event.clientY - start.y) * 0.2, -MAX_PITCH, MAX_PITCH),
    });
  }

  function handlePointerUp() {
    dragStart.current = null;
    setDragging(false);
  }

  return (
    <div
      aria-label={`Inspeccionar ${title}. Arrastra para girar.`}
      className={`inspect-viewer tier-${tier}${dragging ? " inspect-viewer-dragging" : ""}${touched ? " inspect-viewer-touched" : ""}`}
      onDoubleClick={() => setRotation({ yaw: 0, pitch: 0 })}
      onPointerCancel={handlePointerUp}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      role="img"
    >
      <span aria-hidden="true" className="inspect-viewer-floor" />
      <span aria-hidden="true" className="inspect-viewer-halo" />
      <div
        className="inspect-viewer-model"
        style={{ transform: `rotateX(${rotation.pitch}deg) rotateY(${rotation.yaw}deg)` }}
      >
        <img
          alt=""
          draggable={false}
          onError={(event) => {
            if (fallbackUrl && event.currentTarget.getAttribute("src") !== fallbackUrl) {
              event.currentTarget.src = fallbackUrl;
            } else {
              event.currentTarget.hidden = true;
            }
          }}
          src={imageUrl}
        />
        <span aria-hidden="true" className="inspect-viewer-sheen" />
      </div>
      {note && <span className="inspect-viewer-note">{note}</span>}
      <span aria-hidden="true" className="inspect-viewer-hint">◂ ARRASTRA PARA GIRAR ▸ · DOBLE CLIC PARA CENTRAR</span>
    </div>
  );
}
