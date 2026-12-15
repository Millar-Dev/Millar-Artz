/**
 * What the server will store as a picture. The browser prepares every
 * upload first (src/lib/image-prep.ts). The type is read from the file's
 * own first bytes, not from what the phone or browser called it, so a
 * mislabelled photo still goes through and a disguised file does not.
 * SVG is never stored: it can carry scripts.
 */
function kindOf(b: Uint8Array) {
  const ascii = (from: number, to: number) =>
    String.fromCharCode(...b.slice(from, to));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff)
    return { ext: "jpg", contentType: "image/jpeg" };
  if (b[0] === 0x89 && ascii(1, 4) === "PNG")
    return { ext: "png", contentType: "image/png" };
  if (ascii(0, 4) === "GIF8") return { ext: "gif", contentType: "image/gif" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP")
    return { ext: "webp", contentType: "image/webp" };
  if (ascii(4, 8) === "ftyp" && /avi[fs]/.test(ascii(8, 32)))
    return { ext: "avif", contentType: "image/avif" };
  return null;
}

export async function checkedImage(file: unknown, maxMb = 15) {
  if (!(file instanceof Blob) || !file.size)
    throw new Error("No photo was attached.");
  if (file.size > maxMb * 1024 * 1024)
    throw new Error(`That picture is over ${maxMb} MB.`);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = kindOf(bytes.subarray(0, 32));
  if (!kind)
    throw new Error(
      "That picture couldn't be read. Reload the page and try again.",
    );
  return { bytes, ...kind };
}
