import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { z } from "zod";
import { ArrowRight, CalendarClock, Loader2, Plus, Search } from "lucide-react";
import { checkAdminSession } from "@/lib/data/admin-auth";
import { listArtworks } from "@/lib/data/artworks";
import {
  ACTIVE_STAGES,
  listCommissions,
  setCommissionStage,
  STAGES,
  stageLabel,
  type CommissionCard,
  type StageKey,
} from "@/lib/data/crm";
import {
  CommissionSheet,
  daysSince,
  money,
  NotReady,
  primaryBtn,
  shortDate,
  StudioBar,
  useCachedLoad,
} from "@/components/studio/Crm";

/**
 * Studio → Commissions: the pipeline.
 *
 * One column per stage, from new enquiry to delivered (archived on request),
 * each card showing the client, what's due when, and the money still owed.
 * A tap opens the commission sheet over the board; "next stage" moves a card
 * on without opening it. The figures at the top are counted from the records
 * — nothing estimated.
 */
export const Route = createFileRoute("/studio_/commissions")({
  validateSearch: z.object({ open: z.string().max(60).optional() }),
  loader: async () => {
    const { isAdmin } = await checkAdminSession();
    if (!isAdmin)
      return {
        isAdmin: false as const,
        artworks: [] as { id: string; title: string }[],
      };
    const rows = await listArtworks();
    return {
      isAdmin: true as const,
      artworks: rows.map((r) => ({ id: r.id, title: r.title.trim() })),
    };
  },
  head: () => ({
    meta: [
      { title: "Commissions — MillerArtz Studio" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: CommissionsBoard,
});

function CommissionsBoard() {
  const { isAdmin, artworks } = Route.useLoaderData();
  if (!isAdmin) return <SignInFirst />;
  return <Board artworks={artworks} />;
}

export function SignInFirst() {
  return (
    <main className="mx-auto max-w-md px-6 py-24">
      <p className="font-display text-3xl text-ink">
        Sign in to the Studio first.
      </p>
      <Link
        to="/studio"
        className="mt-6 inline-block underline underline-offset-4"
      >
        Go to the Studio
      </Link>
    </main>
  );
}

function Board({ artworks }: { artworks: { id: string; title: string }[] }) {
  const search = Route.useSearch();
  const { data, error, refreshing, refresh } = useCachedLoad(
    "studio:commissions",
    () => listCommissions(),
  );
  const [query, setQuery] = useState("");
  const [showClosed, setShowClosed] = useState(false);
  const [openId, setOpenId] = useState<string | null>(search.open ?? null);
  const [creating, setCreating] = useState(false);
  const [moving, setMoving] = useState<string | null>(null);

  const all = useMemo(() => data?.commissions ?? [], [data]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter(
      (c) =>
        !q ||
        [c.title, c.client_name, c.type, c.description]
          .join(" ")
          .toLowerCase()
          .includes(q),
    );
  }, [all, query]);

  const columns = STAGES.filter((s) => showClosed || s.key !== "archived");
  const active = all.filter((c) => ACTIVE_STAGES.includes(c.stage));
  const awaitingDeposit = all.filter(
    (c) => c.stage === "quoted" || c.stage === "awaiting_approval",
  );
  const soon = all.filter(
    (c) =>
      c.due_date &&
      !["delivered", "archived"].includes(c.stage) &&
      (Date.parse(c.due_date) - Date.now()) / 86_400_000 <= 14,
  );
  const outstanding = new Map<string, number>();
  for (const c of all) {
    if (c.stage === "archived" || c.quote_amount == null) continue;
    const owed = Number(c.quote_amount) - c.paid;
    if (owed > 0)
      outstanding.set(
        c.quote_currency,
        (outstanding.get(c.quote_currency) ?? 0) + owed,
      );
  }
  const open = all.find((c) => c.id === openId);

  async function advance(c: CommissionCard) {
    const i = STAGES.findIndex((s) => s.key === c.stage);
    const next = STAGES[i + 1]?.key as StageKey | undefined;
    if (!next) return;
    setMoving(c.id);
    try {
      await setCommissionStage({ data: { id: c.id, stage: next } });
      await refresh();
    } finally {
      setMoving(null);
    }
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <StudioBar current="commissions" />
      <main className="mx-auto max-w-[90rem] px-4 pb-16 pt-8 md:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-5xl text-ink">Commissions</h1>
            <p className="mt-1 text-sm text-ink/70">
              {refreshing && data
                ? "Refreshing…"
                : "Every commission from first enquiry to delivery."}
            </p>
          </div>
          {data?.ready && (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className={primaryBtn}
            >
              <Plus size={15} /> New commission
            </button>
          )}
        </div>

        {error && (
          <p role="alert" className="mt-4 text-sm text-gold">
            {error}
          </p>
        )}
        {!data && !error && (
          <p className="mt-8 inline-flex items-center gap-2 text-sm text-ink/70">
            <Loader2 size={14} className="animate-spin" /> Loading…
          </p>
        )}
        {data && !data.ready && <NotReady />}

        {data?.ready && (
          <>
            <dl className="mt-8 grid grid-cols-2 gap-px border border-ink/15 bg-ink/15 md:grid-cols-4">
              {(
                [
                  ["Active", String(active.length)],
                  [
                    "Waiting on a yes or a deposit",
                    String(awaitingDeposit.length),
                  ],
                  ["Due within 14 days", String(soon.length)],
                  [
                    "Outstanding",
                    outstanding.size
                      ? [...outstanding.entries()]
                          .map(([cur, v]) => money(v, cur))
                          .join(" · ")
                      : "—",
                  ],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="bg-canvas p-4">
                  <dt className="text-xs text-ink/70">{k}</dt>
                  <dd className="mt-1 font-sans text-2xl font-medium tabular-nums text-ink">
                    {v}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <label className="relative block w-full max-w-xs">
                <Search
                  size={14}
                  className="absolute left-0 top-1/2 -translate-y-1/2 text-ink/60"
                />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search title, client, brief"
                  aria-label="Search commissions"
                  className="w-full border-b border-ink/30 bg-transparent py-2 pl-6 text-sm focus:border-ink focus:outline-none"
                />
              </label>
              <label className="flex items-center gap-2 text-sm text-ink/80">
                <input
                  type="checkbox"
                  checked={showClosed}
                  onChange={(e) => setShowClosed(e.target.checked)}
                  className="h-4 w-4 accent-[var(--color-gold)]"
                />
                Show archived
              </label>
            </div>

            {all.length === 0 ? (
              <div className="mt-10 max-w-xl">
                <p className="font-display text-3xl text-ink">
                  No commissions yet.
                </p>
                <p className="mt-2 text-sm text-ink/80">
                  Open one here, or use "Track as commission" on any enquiry in
                  the Studio inbox — the client and the brief come across with
                  it.
                </p>
              </div>
            ) : (
              <div className="no-scrollbar -mx-4 mt-6 flex gap-4 overflow-x-auto px-4 pb-4 md:-mx-8 md:px-8">
                {columns.map((s) => {
                  const cards = shown.filter((c) => c.stage === s.key);
                  return (
                    <section
                      key={s.key}
                      aria-label={s.label}
                      className="w-72 shrink-0"
                    >
                      <h2 className="flex items-baseline justify-between border-b border-ink/20 pb-2 text-sm text-ink">
                        {s.label}
                        <span className="text-xs text-ink/70">
                          {cards.length}
                        </span>
                      </h2>
                      <ul className="mt-3 space-y-3">
                        {cards.map((c) => {
                          const owed =
                            c.quote_amount != null
                              ? Number(c.quote_amount) - c.paid
                              : null;
                          const overdue =
                            c.due_date &&
                            Date.parse(c.due_date) < Date.now() &&
                            !["delivered", "archived", "completed"].includes(
                              c.stage,
                            );
                          return (
                            <li
                              key={c.id}
                              className="border border-ink/15 bg-paper"
                            >
                              <button
                                type="button"
                                onClick={() => setOpenId(c.id)}
                                className="block w-full p-3 text-left hover:bg-ink/[0.04]"
                              >
                                <span className="block text-[15px] leading-snug text-ink">
                                  {c.title}
                                </span>
                                <span className="mt-0.5 block text-xs text-ink/70">
                                  {c.client_name}
                                  {c.type ? ` · ${c.type}` : ""}
                                </span>
                                <span className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink/75">
                                  {c.due_date && (
                                    <span
                                      className={`inline-flex items-center gap-1 ${overdue ? "text-gold" : ""}`}
                                    >
                                      <CalendarClock size={12} />{" "}
                                      {overdue ? "overdue · " : ""}
                                      {shortDate(c.due_date)}
                                    </span>
                                  )}
                                  {owed != null && (
                                    <span>
                                      {owed > 0
                                        ? `owes ${money(owed, c.quote_currency)}`
                                        : "paid in full"}
                                    </span>
                                  )}
                                  <span>
                                    {daysSince(c.stage_changed_at)}d here
                                  </span>
                                </span>
                              </button>
                              {s.key !== "archived" && (
                                <button
                                  type="button"
                                  onClick={() => advance(c)}
                                  disabled={moving === c.id}
                                  className="flex w-full items-center justify-end gap-1 border-t border-ink/10 px-3 py-1.5 text-xs text-ink/75 hover:text-ink disabled:opacity-50"
                                >
                                  {moving === c.id ? (
                                    <Loader2
                                      size={12}
                                      className="animate-spin"
                                    />
                                  ) : null}
                                  {stageLabel(
                                    STAGES[
                                      STAGES.findIndex((x) => x.key === s.key) +
                                        1
                                    ]?.key ?? s.key,
                                  )}{" "}
                                  <ArrowRight size={12} />
                                </button>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>

      {open && data && (
        <CommissionSheet
          key={open.id}
          commission={open}
          clients={data.clients}
          artworks={artworks}
          onClose={() => setOpenId(null)}
          onSaved={() => void refresh()}
        />
      )}
      {creating && data && (
        <CommissionSheet
          clients={data.clients}
          artworks={artworks}
          onClose={() => setCreating(false)}
          onSaved={() => void refresh()}
        />
      )}
    </div>
  );
}
