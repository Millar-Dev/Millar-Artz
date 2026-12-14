import { useEffect, useRef, useState } from "react";
import { Download, ImagePlus, RotateCw, Trash2, X } from "lucide-react";
import { sized } from "@/lib/images";
import { formatSizeShort } from "@/lib/artwork-size";
import type { Artwork } from "@/lib/gallery-data";
import { useT } from "@/lib/i18n";
import { IMAGE_ACCEPT, prepareImage, uploadErrorText } from "@/lib/image-prep";

/**
 * View in Your Space — a lightweight 2D preview.
 *
 * The visitor picks a photograph of their wall (or uses a plain sample wall),
 * then drags, resizes and turns the artwork on it. The photograph is read
 * straight from their device with an object URL: it is never uploaded, and
 * "Remove photo" releases it. Scale is by eye unless they enter the width of
 * the wall in the photo, in which case the piece is drawn from its real
 * measurements — and the page says which of the two they are looking at.
 * The preview can be downloaded as an image; nothing is stored by the site.
 */
interface Placement {
  /** Centre, as a fraction of the room image. */
  x: number;
  y: number;
  /** Width, as a fraction of the room image. */
  w: number;
  rot: number;
}

export function ViewInYourSpace({
  artwork,
  alternatives = [],
  onClose,
}: {
  artwork: Artwork;
  /** Other pieces the visitor can swap in to compare. */
  alternatives?: Artwork[];
  onClose: () => void;
}) {
  const t = useT();
  const [art, setArt] = useState<Artwork>(artwork);
  const [room, setRoom] = useState<{
    url: string;
    w: number;
    h: number;
    sample?: boolean;
  } | null>(null);
  const [place, setPlace] = useState<Placement>({
    x: 0.5,
    y: 0.42,
    w: 0.28,
    rot: 0,
  });
  const [wallMetres, setWallMetres] = useState("");
  const [artRatio, setArtRatio] = useState(
    artwork.widthCm && artwork.heightCm
      ? artwork.widthCm / artwork.heightCm
      : 0.75,
  );
  const [exportError, setExportError] = useState("");
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    sx: number;
    sy: number;
    px: number;
    py: number;
  } | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const metres = parseFloat(wallMetres.replace(",", "."));
  const calibrated = Boolean(room && metres > 0.3 && art.widthCm);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
      opener?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Release the photo when the preview closes.
  useEffect(
    () => () => void (room && !room.sample && URL.revokeObjectURL(room.url)),
    [room],
  );

  // With a wall width entered, the piece's width follows its measurements.
  useEffect(() => {
    if (calibrated)
      setPlace((p) => ({
        ...p,
        w: Math.min(0.95, art.widthCm! / 100 / metres),
      }));
  }, [calibrated, metres, art.widthCm]);

  useEffect(() => {
    setArtRatio(
      art.widthCm && art.heightCm ? art.widthCm / art.heightCm : 0.75,
    );
  }, [art]);

  const [photoError, setPhotoError] = useState("");
  async function pickPhoto(raw: File | undefined) {
    if (!raw) return;
    setPhotoError("");
    let file: File;
    try {
      // Opens iPhone HEIC and other formats; stays on this device.
      file = await prepareImage(raw, {
        maxEdge: 2400,
        maxBytes: 40 * 1024 * 1024,
      });
    } catch (e) {
      setPhotoError(t(uploadErrorText(e)));
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () =>
      setRoom({ url, w: img.naturalWidth, h: img.naturalHeight });
    img.src = url;
  }

  function useSample() {
    setRoom({ url: "", w: 1600, h: 1000, sample: true });
    setWallMetres("4");
  }

  function removePhoto() {
    if (room && !room.sample) URL.revokeObjectURL(room.url);
    setRoom(null);
    setWallMetres("");
  }

  const onDown = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    drag.current = { sx: e.clientX, sy: e.clientY, px: place.x, py: place.y };
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current || !stage.current) return;
    const r = stage.current.getBoundingClientRect();
    setPlace((p) => ({
      ...p,
      x: Math.min(
        1,
        Math.max(
          0,
          drag.current!.px + (e.clientX - drag.current!.sx) / r.width,
        ),
      ),
      y: Math.min(
        1,
        Math.max(
          0,
          drag.current!.py + (e.clientY - drag.current!.sy) / r.height,
        ),
      ),
    }));
  };
  const onUp = () => (drag.current = null);
  const nudge = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 0.05 : 0.01;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const m = moves[e.key];
    if (!m) return;
    e.preventDefault();
    setPlace((p) => ({
      ...p,
      x: Math.min(1, Math.max(0, p.x + m[0])),
      y: Math.min(1, Math.max(0, p.y + m[1])),
    }));
  };

  async function download() {
    if (!room) return;
    setExportError("");
    try {
      const W = Math.min(2000, room.w);
      const H = Math.round((W / room.w) * room.h);
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d")!;
      if (room.sample) {
        drawSampleWall(ctx, W, H);
      } else {
        const bg = await loadImage(room.url);
        ctx.drawImage(bg, 0, 0, W, H);
      }
      const pic = await loadImage(sized(art.image, 1280), true);
      const aw = place.w * W;
      const ah = aw / artRatio;
      ctx.save();
      ctx.translate(place.x * W, place.y * H);
      ctx.rotate((place.rot * Math.PI) / 180);
      ctx.shadowColor = "rgba(0,0,0,0.35)";
      ctx.shadowBlur = aw * 0.04;
      ctx.shadowOffsetY = aw * 0.02;
      ctx.drawImage(pic, -aw / 2, -ah / 2, aw, ah);
      ctx.restore();
      const a = document.createElement("a");
      a.download = `millerartz-${art.id}-in-your-space.jpg`;
      a.href = canvas.toDataURL("image/jpeg", 0.88);
      a.click();
    } catch {
      setExportError(
        t(
          "This browser couldn't save the preview — a screenshot works just as well.",
        ),
      );
    }
  }

  const size = formatSizeShort(art.widthCm, art.heightCm, t("cm"));
  const pieces = [
    artwork,
    ...alternatives.filter((x) => x.id !== artwork.id),
  ].slice(0, 8);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("View in your space")}
      className="fixed inset-0 z-[110] flex flex-col overflow-y-auto bg-canvas text-ink"
    >
      <div className="flex items-center justify-between gap-4 border-b border-ink/12 px-4 py-3 md:px-8">
        <p className="font-display text-2xl">{t("View in your space")}</p>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2 text-sm text-ink/80 hover:text-ink"
        >
          {t("Close")} <X size={18} />
        </button>
      </div>

      <div className="grid flex-1 gap-6 p-4 md:p-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-h-[50svh] items-center justify-center bg-paper">
          {!room ? (
            <div className="max-w-md p-8 text-center">
              <p className="font-display text-3xl">
                {t("Photograph your wall")}
              </p>
              <p className="mt-3 text-[15px] leading-relaxed text-ink/80">
                {t(
                  "Stand back and take a straight-on photo of the wall. It stays on this device — it is never uploaded.",
                )}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gold px-5 py-3 text-[15px] font-medium text-on-gold hover:bg-gold-soft">
                  <ImagePlus size={16} /> {t("Choose a photo")}
                  <input
                    type="file"
                    accept={IMAGE_ACCEPT}
                    className="sr-only"
                    onChange={(e) => void pickPhoto(e.target.files?.[0])}
                  />
                </label>
                <button
                  type="button"
                  onClick={useSample}
                  className="rounded-full border border-ink/30 px-5 py-3 text-[15px] hover:border-ink"
                >
                  {t("Try a plain wall")}
                </button>
              </div>
              {photoError && (
                <p role="alert" className="mt-4 text-sm text-gold">
                  {photoError}
                </p>
              )}
            </div>
          ) : (
            <div
              ref={stage}
              className="relative w-full touch-none select-none overflow-hidden"
              style={{
                aspectRatio: `${room.w} / ${room.h}`,
                maxHeight: "75svh",
                maxWidth: `calc(75svh * ${room.w / room.h})`,
              }}
            >
              {room.sample ? (
                <div
                  aria-hidden="true"
                  className="absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(#e9e3d8 0 78%, #b9a58a 78% 100%)",
                  }}
                />
              ) : (
                <img
                  src={room.url}
                  alt={t("Your wall")}
                  className="absolute inset-0 h-full w-full object-cover"
                  draggable={false}
                />
              )}
              <button
                type="button"
                aria-label={t("Move the artwork — drag, or use the arrow keys")}
                onPointerDown={onDown}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                onKeyDown={nudge}
                className="absolute cursor-grab active:cursor-grabbing focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
                style={{
                  left: `${place.x * 100}%`,
                  top: `${place.y * 100}%`,
                  width: `${place.w * 100}%`,
                  aspectRatio: String(artRatio),
                  transform: `translate(-50%, -50%) rotate(${place.rot}deg)`,
                  boxShadow: "0 18px 30px -16px rgba(0,0,0,0.55)",
                }}
              >
                <img
                  src={sized(art.image, 960)}
                  alt={t(art.title)}
                  draggable={false}
                  onLoad={(e) => {
                    if (!art.widthCm || !art.heightCm)
                      setArtRatio(
                        e.currentTarget.naturalWidth /
                          e.currentTarget.naturalHeight,
                      );
                  }}
                  className="h-full w-full object-cover"
                />
              </button>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div>
            <p className="font-display text-2xl italic">{t(art.title)}</p>
            <p className="text-sm text-ink/75">
              {[t(art.medium), size].filter(Boolean).join(" · ")}
            </p>
          </div>

          {room && (
            <>
              <label className="block">
                <span className="text-sm text-ink/75">
                  {t("Width of the wall in your photo (metres)")}
                </span>
                <input
                  inputMode="decimal"
                  value={wallMetres}
                  onChange={(e) =>
                    setWallMetres(
                      e.target.value.replace(/[^\d.,]/g, "").slice(0, 5),
                    )
                  }
                  placeholder={t("e.g. 3.5")}
                  className="mt-1 w-32 border-b border-ink/35 bg-transparent py-2 text-[16px] focus:border-ink focus:outline-none"
                />
              </label>
              <p
                className={`border-l-2 pl-3 text-sm ${calibrated ? "border-gold text-ink" : "border-ink/30 text-ink/75"}`}
              >
                {calibrated
                  ? t(
                      "Drawn from the piece's real measurements and the wall width you entered — still an approximation, as photos distort distance.",
                    )
                  : t(
                      "Not to scale — resize by eye, or enter the wall's width for an approximate real size.",
                    )}
              </p>
              <label className="block">
                <span className="text-sm text-ink/75">{t("Size")}</span>
                <input
                  type="range"
                  min={0.05}
                  max={0.95}
                  step={0.005}
                  value={place.w}
                  disabled={calibrated}
                  onChange={(e) =>
                    setPlace((p) => ({ ...p, w: Number(e.target.value) }))
                  }
                  className="mt-2 w-full accent-[var(--color-gold)] disabled:opacity-40"
                />
              </label>
              <label className="block">
                <span className="inline-flex items-center gap-2 text-sm text-ink/75">
                  <RotateCw size={14} /> {t("Turn")} {place.rot}°
                </span>
                <input
                  type="range"
                  min={-15}
                  max={15}
                  step={0.5}
                  value={place.rot}
                  onChange={(e) =>
                    setPlace((p) => ({ ...p, rot: Number(e.target.value) }))
                  }
                  className="mt-2 w-full accent-[var(--color-gold)]"
                />
              </label>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={download}
                  className="inline-flex items-center gap-2 rounded-full bg-gold px-4 py-2.5 text-sm font-medium text-on-gold hover:bg-gold-soft"
                >
                  <Download size={15} /> {t("Download preview")}
                </button>
                <button
                  type="button"
                  onClick={removePhoto}
                  className="inline-flex items-center gap-2 rounded-full border border-ink/30 px-4 py-2.5 text-sm hover:border-ink"
                >
                  <Trash2 size={15} /> {t("Remove photo")}
                </button>
              </div>
              {exportError && (
                <p role="alert" className="text-sm text-ink">
                  {exportError}
                </p>
              )}
            </>
          )}

          {pieces.length > 1 && (
            <div>
              <p className="text-sm text-ink/75">{t("Compare with")}</p>
              <ul className="mt-2 grid grid-cols-4 gap-2">
                {pieces.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => setArt(p)}
                      aria-pressed={art.id === p.id}
                      aria-label={t(p.title)}
                      title={t(p.title)}
                      className={`flex aspect-square w-full items-center justify-center bg-paper p-1 ${art.id === p.id ? "outline outline-2 outline-gold" : ""}`}
                    >
                      <img
                        src={sized(p.image, 160)}
                        alt=""
                        className="h-full w-full object-contain"
                      />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function loadImage(src: string, cors = false) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    if (cors) img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function drawSampleWall(ctx: CanvasRenderingContext2D, W: number, H: number) {
  ctx.fillStyle = "#e9e3d8";
  ctx.fillRect(0, 0, W, H * 0.78);
  ctx.fillStyle = "#b9a58a";
  ctx.fillRect(0, H * 0.78, W, H * 0.22);
}
