import { useEffect, useRef, useState } from "react";

/**
 * Lets a photo be dropped onto an upload area, or pasted (a screenshot,
 * an image copied from another app) while `paste` is on. Spread
 * `dropProps` on the element that already opens the file picker.
 */
export function useImageDrop(
  onFile: (file: File) => void,
  { paste = false }: { paste?: boolean } = {},
) {
  const [dragging, setDragging] = useState(false);
  const latest = useRef(onFile);
  useEffect(() => {
    latest.current = onFile;
  }, [onFile]);

  useEffect(() => {
    if (!paste) return;
    const onPaste = (e: ClipboardEvent) => {
      const file = Array.from(e.clipboardData?.files ?? [])[0];
      if (!file) return; // plain text pastes go where they were meant to
      e.preventDefault();
      latest.current(file);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [paste]);

  const hasFiles = (e: React.DragEvent) =>
    Array.from(e.dataTransfer.types).includes("Files");

  return {
    dragging,
    dropProps: {
      onDragOver: (e: React.DragEvent) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
        setDragging(true);
      },
      onDragLeave: () => setDragging(false),
      onDrop: (e: React.DragEvent) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        setDragging(false);
        const file = e.dataTransfer.files[0];
        if (file) latest.current(file);
      },
    },
  };
}

/** Outline shown while a file is dragged over an upload area. */
export const dropRing = (on: boolean) =>
  on ? "outline outline-2 outline-offset-2 outline-gold" : "";
