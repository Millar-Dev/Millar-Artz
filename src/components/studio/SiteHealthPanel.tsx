import { useEffect, useState } from "react";
import { Loader2, AlertTriangle, CheckCircle2 } from "lucide-react";
import { recentClientErrors } from "@/lib/data/client-errors";
import type { ClientErrorRow } from "@/lib/data/supabase";

/**
 * Site health: the errors visitors' browsers hit, reported by the site itself
 * (see ErrorReporter / logClientError). A quiet list here means the site is
 * behaving; a cluster of the same message points at something to fix.
 *
 * Read-only and self-loading, like the Visitors panel — it asks the server for
 * the most recent reports and shows them newest first, with the full stack
 * trace tucked behind a details toggle.
 */
const TZ = "Africa/Dar_es_Salaam";
function whenOf(iso: string) {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: TZ,
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function SiteHealthPanel() {
  const [rows, setRows] = useState<ClientErrorRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    setLoading(true);
    recentClientErrors({ data: { limit: 100 } })
      .then((r) => live && (setRows(r), setFailed(false)))
      .catch(() => live && setFailed(true))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, []);

  return (
    <section className="mt-10">
      <div>
        <h2 className="font-display text-2xl italic text-ink">Site health</h2>
        <p className="mt-1 text-xs text-ink/70">
          Errors visitors' browsers ran into, reported by the site. Your own
          visits and the Studio are not included. An empty list is good news.
        </p>
      </div>

      {loading && (
        <p className="mt-8 inline-flex items-center gap-2 text-sm text-ink/70">
          <Loader2 size={14} className="animate-spin" /> Loading error reports…
        </p>
      )}
      {failed && (
        <p className="mt-8 text-sm text-ink/70">
          Couldn't load error reports just now. Refresh to try again.
        </p>
      )}

      {rows && !loading && rows.length === 0 && (
        <p className="mt-8 inline-flex items-center gap-2 text-sm text-ink/70">
          <CheckCircle2 size={16} className="text-teal" /> No errors reported. The
          site is running cleanly for visitors.
        </p>
      )}

      {rows && rows.length > 0 && (
        <>
          <p className="mt-6 text-xs font-bold uppercase tracking-[0.12em] text-ink/60">
            {rows.length} recent {rows.length === 1 ? "report" : "reports"}
          </p>
          <ul className="mt-4 space-y-3">
            {rows.map((r) => (
              <li key={r.id} className="rounded-sm border border-ink/15 p-4">
                <div className="flex flex-wrap items-start gap-x-3 gap-y-1">
                  <AlertTriangle size={15} className="mt-0.5 shrink-0 text-coral" />
                  <span className="min-w-0 break-words font-medium text-ink">
                    {r.message}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink/65">
                  <span>{whenOf(r.created_at)}</span>
                  <span aria-hidden>·</span>
                  <span className="font-mono">{r.path}</span>
                  <span aria-hidden>·</span>
                  <span>
                    {[r.browser, r.device, r.country].filter(Boolean).join(" · ")}
                  </span>
                  {r.kind === "unhandledrejection" && (
                    <>
                      <span aria-hidden>·</span>
                      <span>promise</span>
                    </>
                  )}
                </div>
                {(r.source || r.stack) && (
                  <details className="mt-2">
                    <summary className="cursor-pointer text-xs text-ink/60 hover:text-ink">
                      Details
                    </summary>
                    {r.source && (
                      <p className="mt-1 break-all font-mono text-[11px] text-ink/60">
                        {r.source}
                        {r.line != null ? `:${r.line}` : ""}
                        {r.col != null ? `:${r.col}` : ""}
                      </p>
                    )}
                    {r.stack && (
                      <pre className="mt-1 overflow-x-auto whitespace-pre-wrap break-words rounded-sm bg-ink/5 p-2 font-mono text-[11px] leading-relaxed text-ink/70">
                        {r.stack}
                      </pre>
                    )}
                  </details>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
