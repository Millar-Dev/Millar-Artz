import { useEffect } from "react";
import { logClientError } from "@/lib/data/client-errors";

/**
 * Reports uncaught browser errors and unhandled promise rejections to the
 * studio's own database (see logClientError), so a crash that only happens in
 * a visitor's browser doesn't go unseen. Renders nothing.
 *
 * Deliberately quiet and bounded: it never reports from localhost or the
 * Studio, de-duplicates identical errors, and stops after a handful per page
 * so a page stuck in an error loop can't flood the log or the network. A
 * failure to report is swallowed — error reporting must never cause an error.
 */
const MAX_PER_PAGE = 8;

export function ErrorReporter() {
  useEffect(() => {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") return;
    if (window.location.pathname.startsWith("/studio")) return;

    let sent = 0;
    const seen = new Set<string>();

    const report = (
      kind: "error" | "unhandledrejection",
      message: string,
      source?: string,
      line?: number,
      col?: number,
      stack?: string,
    ) => {
      if (sent >= MAX_PER_PAGE || !message) return;
      const key = `${kind}|${message}|${source ?? ""}|${line ?? ""}`;
      if (seen.has(key)) return;
      seen.add(key);
      sent++;
      // Fire and forget; a failed report must never surface to the visitor.
      logClientError({
        data: {
          kind,
          message: String(message).slice(0, 1000),
          source,
          line,
          col,
          stack: stack?.slice(0, 4000),
          // Without the /sw prefix so an error groups by page across languages.
          path: window.location.pathname.replace(/^\/sw(?=\/|$)/, "") || "/",
        },
      }).catch(() => {});
    };

    const onError = (e: ErrorEvent) => {
      report(
        "error",
        e.message || e.error?.message || "Unknown error",
        e.filename,
        e.lineno,
        e.colno,
        e.error?.stack,
      );
    };
    const onRejection = (e: PromiseRejectionEvent) => {
      const reason = e.reason;
      const message =
        (reason && (reason.message || String(reason))) || "Unhandled promise rejection";
      report("unhandledrejection", message, undefined, undefined, undefined, reason?.stack);
    };

    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  return null;
}
