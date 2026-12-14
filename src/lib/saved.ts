import { useCallback, useEffect, useState } from "react";
import { syncSaved } from "@/lib/data/portal";

/**
 * Saved artworks, kept in the visitor's own browser.
 *
 * Browsing never needs an account, so saving shouldn't either: the list is a
 * handful of artwork ids in localStorage, shared across tabs through the
 * storage event and read after hydration so the server and the first client
 * render agree. Nothing is sent anywhere — unless the visitor has signed in
 * to a client account in this browser: then each change is also copied to
 * their account, so the list follows them to other devices.
 */
const KEY = "millerartz:saved";
const EVENT = "millerartz:saved-change";
/** Set while this browser has a signed-in client account. Only a hint for
 *  when to sync; the server checks the real session. */
const ACCOUNT_KEY = "millerartz:account";

export function markAccountSignedIn(on: boolean) {
  try {
    if (on) localStorage.setItem(ACCOUNT_KEY, "1");
    else localStorage.removeItem(ACCOUNT_KEY);
  } catch {
    // storage blocked — saving still works on this device
  }
}

/** Replaces this browser's list, e.g. with the account's merged list. */
export function replaceSaved(ids: string[]) {
  write(ids.slice(0, 200));
}

function hasAccount() {
  try {
    return localStorage.getItem(ACCOUNT_KEY) === "1";
  } catch {
    return false;
  }
}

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
    const removing = current.includes(id);
    write(removing ? current.filter((x) => x !== id) : [id, ...current]);
    if (hasAccount()) {
      syncSaved({
        data: removing ? { local: [], remove: [id] } : { local: [id] },
      }).catch(() => markAccountSignedIn(false));
    }
  }, []);

  const clear = useCallback(() => {
    const current = read();
    write([]);
    if (hasAccount() && current.length) {
      syncSaved({ data: { local: [], remove: current } }).catch(() =>
        markAccountSignedIn(false),
      );
    }
  }, []);

  return {
    ids,
    ready,
    isSaved: (id: string) => ids.includes(id),
    toggle,
    clear,
  };
}
