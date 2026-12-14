/**
 * What the server will store as a picture. The browser prepares every
 * upload first (src/lib/image-prep.ts), so anything else here means an old
 * page or a hand-made request. SVG is never stored: it can carry scripts.
 */
const STORED: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
};

export function checkedImage(file: unknown, maxMb = 15) {
  if (!(file instanceof File) || !file.size)
    throw new Error("No photo was attached.");
  const ext = STORED[file.type];
  if (!ext)
    throw new Error(
      "That picture couldn't be read. Reload the page and try again.",
    );
  if (file.size > maxMb * 1024 * 1024)
    throw new Error(`That picture is over ${maxMb} MB.`);
  return { file, ext, contentType: file.type };
}
