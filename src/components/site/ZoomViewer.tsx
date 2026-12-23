import { useCallback, useEffect, useRef, useState } from "react";
import { Minus, Plus, RotateCcw, X } from "lucide-react";
import { useT } from "@/lib/i18n";

/**
 * Full-screen viewing with real zoom.
 *
 * Opens the original photograph (not a resized copy) fitted to the screen,
 * then lets the visitor look closely the way they would in front of the
 * canvas: pinch or wheel to zoom, drag to move, double-tap to jump in and
 * out, and +, − and 0 on the keyboard. Escape closes it and focus returns to
 * whatever opened it. Proportions are never changed — only scale and position.
 */
const MIN = 1;
const MAX = 6;

export function ZoomViewer({
  src,
  alt,
  caption,
  onClose,
}: {
  src: string;
  alt: string;
  caption?: React.ReactNode;
  onClose: () => void;
}) {
  const t = useT();
  const [scale, setScale] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [loaded, setLoaded] = useState(false);
  // Stepping through a sequence changes src without reopening the viewer
  // (so focus stays on the Next button): start each picture unzoomed.
  const [shown, setShown] = useState(src);
  if (shown !== src) {
    setShown(src);
    setScale(1);
    setPos({ x: 0, y: 0 });
    setLoaded(false);
  }
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; scale: number } | null>(null);
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(
    null,
  );
  const lastTap = useRef(0);

  const clampScale = (s: number) => Math.min(MAX, Math.max(MIN, s));
  const zoomTo = useCallback((s: number) => {
    const next = clampScale(s);
    setScale(next);
    if (next === 1) setPos({ x: 0, y: 0 });
  }, []);
  const reset = () => zoomTo(1);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
      else if (e.key === "+" || e.key === "=")
        setScale((s) => clampScale(s * 1.4));
      else if (e.key === "-")
        setScale((s) => {
          const n = clampScale(s / 1.4);
          if (n === 1) setPos({ x: 0, y: 0 });
          return n;
        });
      else if (e.key === "0") reset();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      opener?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), scale };
      drag.current = null;
    } else {
      drag.current = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y };
      // Double-tap (touch) or double-click: jump in, or back out.
      const now = Date.now();
      if (now - lastTap.current < 280) zoomTo(scale > 1 ? 1 : 2.5);
      lastTap.current = now;
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch.current && pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      zoomTo(
        pinch.current.scale *
          (Math.hypot(a.x - b.x, a.y - b.y) / pinch.current.dist),
      );
    } else if (drag.current && scale > 1) {
      setPos({
        x: drag.current.px + (e.clientX - drag.current.x),
        y: drag.current.py + (e.clientY - drag.current.y),
      });
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (pointers.current.size === 0) drag.current = null;
  };

  const onWheel = (e: React.WheelEvent) => {
    zoomTo(scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15));
  };

  const ctrl =
    "flex h-10 w-10 items-center justify-center text-band-foreground/80 hover:text-band-foreground";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      className="fixed inset-0 z-[110] flex flex-col bg-band text-band-foreground"
    >
      <div className="flex items-center justify-between gap-4 px-3 py-2 md:px-6">
        <div className="min-w-0 truncate text-sm text-band-foreground/75">
          {caption}
        </div>
        <div className="flex items-center">
          <button
            type="button"
            className={ctrl}
            onClick={() => zoomTo(scale / 1.4)}
            aria-label={t("Zoom out")}
            disabled={scale <= MIN}
          >
            <Minus size={18} />
          </button>
          <span
            className="w-12 text-center text-sm tabular-nums text-band-foreground/75"
            aria-live="polite"
          >
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            className={ctrl}
            onClick={() => zoomTo(scale * 1.4)}
            aria-label={t("Zoom in")}
            disabled={scale >= MAX}
          >
            <Plus size={18} />
          </button>
          <button
            type="button"
            className={ctrl}
            onClick={reset}
            aria-label={t("Reset zoom")}
          >
            <RotateCcw size={17} />
          </button>
          <button
            ref={closeRef}
            type="button"
            className={`${ctrl} ml-2`}
            onClick={onClose}
            aria-label={t("Close")}
          >
            <X size={20} />
          </button>
        </div>
      </div>
      <div
        className={`relative flex-1 touch-none select-none overflow-hidden ${scale > 1 ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in"}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={onWheel}
      >
        {!loaded && (
          <span className="absolute inset-0 flex items-center justify-center text-sm text-band-foreground/60">
            {t("Loading the full-size photograph…")}
          </span>
        )}
        <img
          src={src}
          alt={alt}
          draggable={false}
          onLoad={() => setLoaded(true)}
          className="absolute inset-0 m-auto max-h-full max-w-full object-contain p-2 transition-transform duration-75 will-change-transform md:p-6"
          style={{
            transform: `translate3d(${pos.x}px, ${pos.y}px, 0) scale(${scale})`,
          }}
        />
      </div>
      <p className="px-4 pb-3 text-center text-xs text-band-foreground/60 md:hidden">
        {t("Pinch to zoom · drag to move · double-tap to reset")}
      </p>
    </div>
  );
}
