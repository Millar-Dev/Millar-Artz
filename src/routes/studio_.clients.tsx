import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { Check, Loader2, Search, UserPlus } from "lucide-react";
import { checkAdminSession } from "@/lib/data/admin-auth";
import { listArtworks } from "@/lib/data/artworks";
import { portalInbox } from "@/lib/data/portal-studio";
import {
  CLIENT_KINDS,
  listClients,
  saveClient,
  type ClientRow,
  type CommissionCard,
} from "@/lib/data/crm";
import {
  ClientProfilePanel,
  CommissionSheet,
  NotReady,
  primaryBtn,
  shortDate,
  Sheet,
  StudioBar,
  useCachedLoad,
} from "@/components/studio/Crm";

/**
 * Studio → Clients.
 *
 * Everyone the studio works with — collectors, commission clients,
 * businesses — with a profile for each: contact buttons, what they've been
 * quoted and paid, their commissions, the whole contact history, the
 * enquiries they sent from the website and the certificates issued to them.
 * Notes are studio-only.
 */
export const Route = createFileRoute("/studio_/clients")({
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
      { title: "Clients — MillerArtz Studio" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ClientsPage,
});

function ClientsPage() {
  const { isAdmin, artworks } = Route.useLoaderData();
  if (!isAdmin)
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
  return <Clients artworks={artworks} />;
}

function Clients({ artworks }: { artworks: { id: string; title: string }[] }) {
  const search = Route.useSearch();
  const { data, error, refresh } = useCachedLoad("studio:clients", () =>
    listClients(),
  );
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<string>("all");
  const [showArchived, setShowArchived] = useState(false);
  const [selected, setSelected] = useState<string | null>(search.open ?? null);
  const [adding, setAdding] = useState(false);
  const [commission, setCommission] = useState<{
    card?: CommissionCard;
    clients: ClientRow[];
    preset?: string;
  } | null>(null);
  const [profileKey, setProfileKey] = useState(0);
  // Clients with messages from their account that haven't been read yet.
  const [unread, setUnread] = useState<Map<string, number>>(new Map());
  useEffect(() => {
    portalInbox()
      .then((rows) => setUnread(new Map(rows.map((r) => [r.clientId, r.unread]))))
      .catch(() => undefined);
  }, [selected]);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.clients ?? []).filter(
      (c) =>
        (showArchived || !c.archived) &&
        (kind === "all" || c.kind === kind) &&
        (!q ||
          [c.name, c.email, c.phone, c.organisation, c.location]
            .join(" ")
            .toLowerCase()
            .includes(q)),
    );
  }, [data, query, kind, showArchived]);

  const chip = (on: boolean) =>
    `border px-3 py-1.5 text-sm ${on ? "border-ink bg-ink text-canvas" : "border-ink/25 hover:border-ink"}`;

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <StudioBar current="clients" />
      <main className="mx-auto max-w-[90rem] px-4 pb-16 pt-8 md:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="font-display text-5xl text-ink">Clients</h1>
          {data?.ready && (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className={primaryBtn}
            >
              <UserPlus size={15} /> New client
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
          <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
            <div>
              <label className="relative block">
                <Search
                  size={14}
                  className="absolute left-0 top-1/2 -translate-y-1/2 text-ink/60"
                />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Name, email, phone, place"
                  aria-label="Search clients"
                  className="w-full border-b border-ink/30 bg-transparent py-2 pl-6 text-sm focus:border-ink focus:outline-none"
                />
              </label>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setKind("all")}
                  aria-pressed={kind === "all"}
                  className={chip(kind === "all")}
                >
                  All
                </button>
                {CLIENT_KINDS.map((k) => (
                  <button
                    key={k.key}
                    type="button"
                    onClick={() => setKind(k.key)}
                    aria-pressed={kind === k.key}
                    className={chip(kind === k.key)}
                  >
                    {k.label}
                  </button>
                ))}
              </div>
              <label className="mt-3 flex items-center gap-2 text-sm text-ink/80">
                <input
                  type="checkbox"
                  checked={showArchived}
                  onChange={(e) => setShowArchived(e.target.checked)}
                  className="h-4 w-4 accent-[var(--color-gold)]"
                />
                Show archived
              </label>
              {list.length === 0 ? (
                <p className="mt-6 text-sm text-ink/70">
                  {data.clients.length === 0
                    ? 'No clients yet. Add one, or use "Track as commission" on an enquiry.'
                    : "No one matches."}
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
                  {list.map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => setSelected(c.id)}
                        aria-current={selected === c.id ? "true" : undefined}
                        className={`block w-full px-2 py-3 text-left ${selected === c.id ? "bg-paper" : "hover:bg-paper/60"}`}
                      >
                        <span className="flex items-baseline justify-between gap-3">
                          <span className="text-[15px] text-ink">
                            {c.name}
                            {(unread.get(c.id) ?? 0) > 0 && selected !== c.id && (
                              <span className="ml-2 rounded-full bg-gold px-1.5 py-0.5 text-[10px] font-semibold text-on-gold">
                                {unread.get(c.id)} new
                              </span>
                            )}
                          </span>
                          {c.active > 0 && (
                            <span className="text-xs text-gold">
                              {c.active} active
                            </span>
                          )}
                        </span>
                        <span className="block text-xs text-ink/70">
                          {CLIENT_KINDS.find((k) => k.key === c.kind)?.label}
                          {c.organisation ? ` · ${c.organisation}` : ""}
                          {c.last_contact
                            ? ` · last contact ${shortDate(c.last_contact)}`
                            : ""}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="min-w-0">
              {selected ? (
                <ClientProfilePanel
                  key={`${selected}-${profileKey}`}
                  clientId={selected}
                  onChanged={() => void refresh()}
                  onOpenCommission={(card, clients) =>
                    setCommission({ card, clients })
                  }
                  onNewCommission={(id) =>
                    setCommission({
                      clients: (data.clients as ClientRow[]) ?? [],
                      preset: id,
                    })
                  }
                />
              ) : (
                <div className="pattern-field flex min-h-[18rem] items-end bg-paper p-6">
                  <p className="bg-paper/90 p-3 text-sm text-ink/80">
                    Choose a client to see their commissions, history and notes.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {adding && (
        <NewClientSheet
          onClose={() => setAdding(false)}
          onCreated={async (c) => {
            setAdding(false);
            await refresh();
            setSelected(c.id);
          }}
        />
      )}
      {commission && (
        <CommissionSheet
          commission={commission.card}
          clients={commission.clients}
          presetClientId={commission.preset}
          artworks={artworks}
          onClose={() => setCommission(null)}
          onSaved={() => {
            void refresh();
            setProfileKey((k) => k + 1);
          }}
        />
      )}
    </div>
  );
}

function NewClientSheet({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (c: ClientRow) => void;
}) {
  const [f, setF] = useState({
    name: "",
    email: "",
    phone: "",
    kind: "commission",
    organisation: "",
    location: "",
    notes: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input =
    "w-full border-b border-ink/30 bg-transparent py-2 text-sm text-ink focus:border-ink focus:outline-none";
  async function save() {
    setBusy(true);
    setError("");
    try {
      onCreated(await saveClient({ data: f }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Sheet title="New client" onClose={onClose}>
      <div className="grid gap-4 sm:grid-cols-2">
        {(
          [
            ["name", "Name *"],
            ["email", "Email"],
            ["phone", "Phone / WhatsApp"],
            ["organisation", "Organisation (lodge, company…)"],
            ["location", "Location"],
          ] as const
        ).map(([k, label]) => (
          <label key={k} className="block">
            <span className="text-xs text-ink/70">{label}</span>
            <input
              value={f[k]}
              onChange={(e) => setF({ ...f, [k]: e.target.value })}
              className={input}
            />
          </label>
        ))}
        <div className="sm:col-span-2">
          <span className="text-xs text-ink/70">Kind</span>
          <div className="mt-1 flex flex-wrap gap-2">
            {CLIENT_KINDS.map((k) => (
              <button
                key={k.key}
                type="button"
                onClick={() => setF({ ...f, kind: k.key })}
                aria-pressed={f.kind === k.key}
                className={`border px-3 py-1.5 text-sm ${f.kind === k.key ? "border-ink bg-ink text-canvas" : "border-ink/25 hover:border-ink"}`}
              >
                {k.label}
              </button>
            ))}
          </div>
        </div>
        <label className="block sm:col-span-2">
          <span className="text-xs text-ink/70">Private notes</span>
          <textarea
            rows={3}
            value={f.notes}
            onChange={(e) => setF({ ...f, notes: e.target.value })}
            className={`${input} resize-y`}
          />
        </label>
      </div>
      {error && (
        <p role="alert" className="mt-4 text-sm text-gold">
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={save}
        disabled={busy || !f.name.trim()}
        className={`${primaryBtn} mt-6`}
      >
        {busy ? (
          <Loader2 size={14} className="animate-spin" />
        ) : (
          <Check size={14} />
        )}{" "}
        Add client
      </button>
    </Sheet>
  );
}
