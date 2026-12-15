/**
 * Turns any image a phone or computer produces into one every browser can
 * show, small enough to upload. Runs in the browser before each upload.
 *
 * - Opens JPEG, PNG, WebP, AVIF, GIF, BMP, ICO, SVG, iPhone HEIC/HEIF and
 *   TIFF, whatever the file name or reported type says. The type is read
 *   from the file's own first bytes, because phones and Windows often
 *   report HEIC as "" or "application/octet-stream".
 * - Keeps the photo the right way up (camera rotation is applied).
 * - Shrinks the long side to `maxEdge` and the file under `maxBytes`. The
 *   upload goes through a server function, and the host refuses request
 *   bodies over about 4.5 MB, so this is what keeps big phone photos from
 *   failing.
 * - Leaves a file alone when it is already a web format of the right size,
 *   so originals keep their exact quality (and GIFs their animation).
 * - Keeps transparency (PNG signatures, cut-outs): those become WebP, or
 *   PNG where the browser can't write WebP. Everything else becomes JPEG.
 *
 * The HEIC and TIFF decoders load only when such a file is chosen.
 */

/** For `<input type="file" accept=…>`. Plain "image/*" on purpose: phones
 *  open their photo gallery and camera only for a pure image type, and
 *  listing extensions (.heic, .tiff…) makes Android show a file browser
 *  instead. HEIC and TIFF still arrive under image/*, and the type is
 *  read from the file itself below. */
export const IMAGE_ACCEPT = "image/*";

export class ImagePrepError extends Error {}

/** What the server stores as is. Anything else is converted first. */
const WEB_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
]);

export interface PrepOptions {
  /** Longest side in pixels. Default 3200: sharp on large screens and zoom. */
  maxEdge?: number;
  /** Largest file. Default 3.8 MB, under the host's upload limit. */
  maxBytes?: number;
}

type Kind =
  | "jpeg"
  | "png"
  | "gif"
  | "webp"
  | "avif"
  | "heic"
  | "tiff"
  | "bmp"
  | "ico"
  | "svg"
  | "unknown";

async function sniff(file: File): Promise<Kind> {
  const b = new Uint8Array(await file.slice(0, 64).arrayBuffer());
  const ascii = (from: number, to: number) =>
    String.fromCharCode(...b.slice(from, to));
  if (b[0] === 0xff && b[1] === 0xd8) return "jpeg";
  if (b[0] === 0x89 && ascii(1, 4) === "PNG") return "png";
  if (ascii(0, 4) === "GIF8") return "gif";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
  if (ascii(0, 2) === "BM") return "bmp";
  if (
    (b[0] === 0x49 && b[1] === 0x49 && b[2] === 0x2a && b[3] === 0) ||
    (b[0] === 0x4d && b[1] === 0x4d && b[2] === 0 && b[3] === 0x2a)
  )
    return "tiff";
  if (b[0] === 0 && b[1] === 0 && b[2] === 1 && b[3] === 0) return "ico";
  if (ascii(4, 8) === "ftyp") {
    // The brand list sits in the first box; any AVIF brand wins over HEIF.
    const brands = ascii(8, Math.min(b.length, 40));
    if (/avi[fs]/.test(brands)) return "avif";
    if (/hei[cmsx]|hev[cmsx]|mif1|msf1|heif/.test(brands)) return "heic";
  }
  const head = new TextDecoder().decode(b).trimStart().toLowerCase();
  if (head.startsWith("<svg") || head.startsWith("<?xml")) return "svg";
  // Fall back to what the name or browser says.
  const name = file.name.toLowerCase();
  if (/\.(heic|heif|hif)$/.test(name) || /hei[cf]/.test(file.type))
    return "heic";
  if (/\.svg$/.test(name) || file.type === "image/svg+xml") return "svg";
  return "unknown";
}

const KIND_TYPE: Partial<Record<Kind, string>> = {
  jpeg: "image/jpeg",
  png: "image/png",
  gif: "image/gif",
  webp: "image/webp",
  avif: "image/avif",
};

type Drawable = {
  source: CanvasImageSource;
  width: number;
  height: number;
  close?: () => void;
};

function loadWithImg(blob: Blob, svg = false): Promise<Drawable> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      // SVGs without a set size report 0 (or a tiny default): give them room.
      let w = img.naturalWidth;
      let h = img.naturalHeight;
      if (svg && (!w || !h || Math.max(w, h) < 1000)) {
        const ratio = w && h ? w / h : 1;
        w = ratio >= 1 ? 2000 : Math.round(2000 * ratio);
        h = ratio >= 1 ? Math.round(2000 / ratio) : 2000;
      }
      resolve({
        source: img,
        width: w,
        height: h,
        close: () => URL.revokeObjectURL(url),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("decode failed"));
    };
    img.src = url;
  });
}

async function decodeNative(blob: Blob): Promise<Drawable> {
  if (typeof createImageBitmap === "function") {
    try {
      const bmp = await createImageBitmap(blob, {
        imageOrientation: "from-image",
      });
      return {
        source: bmp,
        width: bmp.width,
        height: bmp.height,
        close: () => bmp.close(),
      };
    } catch {
      // Some browsers decode through <img> what createImageBitmap refuses.
    }
  }
  return loadWithImg(blob);
}

async function decodeHeic(file: File): Promise<Drawable> {
  // Safari opens HEIC by itself; elsewhere, the decoder.
  try {
    return await decodeNative(file);
  } catch {
    const { heicTo } = await import("heic-to");
    const bmp = await heicTo({ blob: file, type: "bitmap" });
    return {
      source: bmp,
      width: bmp.width,
      height: bmp.height,
      close: () => bmp.close(),
    };
  }
}

async function decodeTiff(file: File): Promise<Drawable> {
  try {
    return await decodeNative(file);
  } catch {
    const UTIF = (await import("utif2")).default;
    const buf = await file.arrayBuffer();
    const ifds = UTIF.decode(buf);
    // The largest page is the photo; small ones are thumbnails.
    let best = ifds[0];
    let bestArea = 0;
    for (const ifd of ifds) {
      UTIF.decodeImage(buf, ifd);
      const area = (ifd.width ?? 0) * (ifd.height ?? 0);
      if (area > bestArea) {
        best = ifd;
        bestArea = area;
      }
    }
    if (!best || !bestArea) throw new Error("decode failed");
    const rgba = UTIF.toRGBA8(best);
    const w = best.width as number;
    const h = best.height as number;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas
      .getContext("2d")!
      .putImageData(new ImageData(new Uint8ClampedArray(rgba), w, h), 0, 0);
    return { source: canvas, width: w, height: h };
  }
}

async function decode(file: File, kind: Kind): Promise<Drawable> {
  try {
    if (kind === "heic") return await decodeHeic(file);
    if (kind === "tiff") return await decodeTiff(file);
    if (kind === "svg") return await loadWithImg(file, true);
    return await decodeNative(file);
  } catch {
    throw new ImagePrepError(
      "This file couldn't be opened as a picture. Try saving it as a JPEG or PNG, then upload it again.",
    );
  }
}

function hasTransparency(d: Drawable) {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(d.source, 0, 0, size, size);
  const px = ctx.getImageData(0, 0, size, size).data;
  for (let i = 3; i < px.length; i += 4) if (px[i] < 250) return true;
  return false;
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, type, quality),
  );
}

const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
};

function renamed(file: File, type: string) {
  const base = file.name.replace(/\.[^.]*$/, "") || "photo";
  return `${base}.${EXT[type]}`;
}

/** Ready-to-upload version of `file`. Throws ImagePrepError with a
 *  plain message when the file isn't a picture we can open. */
export async function prepareImage(
  file: File,
  { maxEdge = 3200, maxBytes = 3.8 * 1024 * 1024 }: PrepOptions = {},
): Promise<File> {
  if (!file || !file.size)
    throw new ImagePrepError("That file is empty. Choose another picture.");
  const kind = await sniff(file);
  const webType = KIND_TYPE[kind];

  // Animated GIFs would lose their movement on a canvas: keep them as they
  // are when they fit.
  if (kind === "gif" && file.size <= maxBytes)
    return new File([file], renamed(file, "image/gif"), { type: "image/gif" });

  const d = await decode(file, kind);
  try {
    const scale = Math.min(1, maxEdge / Math.max(d.width, d.height));
    // Already fine for the web: upload the original untouched.
    if (
      webType &&
      WEB_TYPES.has(webType) &&
      scale === 1 &&
      file.size <= maxBytes
    )
      return new File([file], renamed(file, webType), { type: webType });

    const alpha = kind !== "jpeg" && hasTransparency(d);
    let w = Math.max(1, Math.round(d.width * scale));
    let h = Math.max(1, Math.round(d.height * scale));
    const qualities = [0.9, 0.82, 0.74];

    for (let round = 0; round < 6; round++) {
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d")!;
      ctx.imageSmoothingQuality = "high";
      if (!alpha) {
        // JPEG has no transparency: put see-through parts on white.
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, w, h);
      }
      ctx.drawImage(d.source, 0, 0, w, h);

      for (const q of qualities) {
        let blob = alpha
          ? await toBlob(canvas, "image/webp", q)
          : await toBlob(canvas, "image/jpeg", q);
        // Browsers that can't write WebP hand back PNG instead.
        if (alpha && blob && blob.type !== "image/webp")
          blob = await toBlob(canvas, "image/png");
        if (blob && blob.size <= maxBytes) {
          const type = blob.type || "image/jpeg";
          return new File([blob], renamed(file, type), { type });
        }
        if (alpha && blob?.type === "image/png") break; // quality won't help
      }
      w = Math.max(1, Math.round(w * 0.8));
      h = Math.max(1, Math.round(h * 0.8));
    }
    throw new ImagePrepError(
      "This picture is too large to upload, even after shrinking it.",
    );
  } finally {
    d.close?.();
  }
}

/** Plain-language text for any error from preparing or uploading. */
export function uploadErrorText(e: unknown) {
  if (e instanceof ImagePrepError) return e.message;
  const msg = e instanceof Error ? e.message : "";
  if (/failed to fetch|networkerror|load failed|network/i.test(msg))
    return "The upload didn't reach the server — check your connection and try again.";
  if (/payload|too large|413/i.test(msg))
    return "That picture is too large to upload.";
  return msg || "Upload failed — please try again.";
}

/** `file`, prepared, in the form the upload server functions take. */
export async function imageFormData(file: File, opts?: PrepOptions) {
  const ready = await prepareImage(file, opts);
  const fd = new FormData();
  fd.set("file", ready);
  return fd;
}
