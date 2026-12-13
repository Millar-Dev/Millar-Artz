import { useCallback, useEffect, useState } from "react";

/**
 * Saved artworks, kept in the visitor's own browser.
 *
 * Browsing never needs an account, so saving shouldn't either: the list is a
 * handful of artwork ids in localStorage, shared across tabs through the
 * storage event and read after hydration so the server and the first client
 * render agree. Nothing is sent anywhere.
 */
const KEY = "millerartz:saved";
const EVENT = "millerartz:saved-change";

function read(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    const ids = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(ids)
      ? ids.filter((x): x is string => typeof x === "string").slice(0, 200)
      : [];
  } catch {
    return [];
  }
}

function write(ids: string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    // Private mode or storage full: the heart still toggles for this visit.
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useSavedArtworks() {
  const [ids, setIds] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => setIds(read());
    sync();
    setReady(true);
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const toggle = useCallback((id: string) => {
    const current = read();
    write(
      current.includes(id) ? current.filter((x) => x !== id) : [id, ...current],
    );
  }, []);

  const clear = useCallback(() => write([]), []);

  return {
    ids,
    ready,
    isSaved: (id: string) => ids.includes(id),
    toggle,
    clear,
  };
}
