import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Banknote,
  Check,
  ExternalLink,
  Loader2,
  Mail,
  MessageCircle,
  Phone,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { CURRENCIES, formatMoney, isCurrency } from "@/lib/currency";
import {
  ACTIVITY_KINDS,
  addActivity,
  CLIENT_KINDS,
  deleteActivity,
  getClientProfile,
  saveClient,
  saveCommission,
  setCommissionStage,
  STAGES,
  stageLabel,
  type ActivityRow,
  type ClientProfile,
  type ClientRow,
  type CommissionCard,
  type StageKey,
} from "@/lib/data/crm";
import { PortalPanel } from "./Portal";

/**
 * Shared pieces of the Studio's CRM: the bar across the top of the Studio
 * pages, the commission sheet, the client profile and the timeline.
 *
 * Built for speed on a phone in the studio: the last list seen is shown at
 * once from this browser's session and refreshed quietly behind it, every
 * choice is a tap, and the sheet slides over the board instead of leaving it.
 */

// ── Helpers ──────────────────────────────────────────────────────────────

export const money = (amount: number | null | undefined, code: string) =>
  amount == null
    ? "—"
    : formatMoney(Number(amount), isCurrency(code) ? code : "TZS");

export const shortDate = (iso: string | null | undefined) =>
  iso
    ? new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString(
        "en-GB",
        { day: "numeric", month: "short", year: "numeric" },
      )
    : "";

export const daysSince = (iso: string) =>
  Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 86_400_000));

const field =
  "w-full border-b border-ink/30 bg-transparent py-2 text-sm text-ink placeholder:text-ink/60 focus:border-ink focus:outline-none";
const chip = (on: boolean) =>
  `border px-3 py-1.5 text-sm transition-colors ${on ? "border-ink bg-ink text-canvas" : "border-ink/25 text-ink/85 hover:border-ink"}`;
export const primaryBtn =
  "inline-flex items-center gap-2 bg-gold px-4 py-2 text-sm font-medium text-on-gold transition-colors hover:bg-gold-soft disabled:opacity-50";

/**
 * Stale-while-revalidate for Studio lists: the last copy from this browser
 * session renders immediately, the fresh one replaces it when it arrives.
 */
export function useCachedLoad<T>(key: string, load: () => Promise<T>) {
  // Start empty on both server and client so hydration matches; the cached copy
  // is shown right after mount, then replaced by the fresh load.
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const loadRef = useRef(load);
  loadRef.current = load;
  const refresh = useCallback(async () => {
    setRefreshing(true);
    setError("");
    try {
      const fresh = await loadRef.current();
      setData(fresh);
      try {
        sessionStorage.setItem(key, JSON.stringify(fresh));
      } catch {
        // storage full or private mode — fine, it just won't be instant next time
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load.");
    } finally {
      setRefreshing(false);
    }
  }, [key]);
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(key);
      if (raw) setData(JSON.parse(raw) as T);
    } catch {
      // no cache — the fresh load below fills it
    }
    void refresh();
  }, [key, refresh]);
  return { data, error, refreshing, refresh, setData };
}

// ── Studio bar ───────────────────────────────────────────────────────────

export function StudioBar({
  current,
}: {
  current: "studio" | "commissions" | "clients" | "rooms" | "portfolio";
}) {
  const item = (key: typeof current, to: string, label: string) => (
    <Link
      to={to}
      aria-current={current === key ? "page" : undefined}
      className={`border-b py-1 text-[15px] ${current === key ? "border-gold text-ink" : "border-transparent text-ink/70 hover:text-ink"}`}
    >
      {label}
    </Link>
  );
  return (
    <div className="sticky top-0 z-40 border-b border-ink/15 bg-canvas/95 backdrop-blur">
      <nav className="mx-auto flex h-14 max-w-[90rem] items-center justify-between gap-6 px-4 md:px-8">
        <div className="flex min-w-0 items-center gap-4 overflow-x-auto whitespace-nowrap sm:gap-6">
          <span className="hidden font-brand text-sm font-bold uppercase sm:inline">
            Miller<span className="text-brand-accent">Artz</span>{" "}
            <span className="font-sans font-normal normal-case text-ink/60">
              Studio
            </span>
          </span>
          {item("studio", "/studio", "Site & content")}
          {item("commissions", "/studio/commissions", "Commissions")}
          {item("clients", "/studio/clients", "Clients")}
          {item("rooms", "/studio/rooms", "Viewing rooms")}
          {item("portfolio", "/studio/portfolio", "Portfolio")}
        </div>
        <a
          href="/"
          target="_blank"
          rel="noopener"
          className="hidden items-center gap-1 text-sm text-ink/70 hover:text-ink sm:inline-flex"
        >
          View site <ExternalLink size={13} />
        </a>
      </nav>
    </div>
  );
}

export function NotReady() {
  return (
    <div className="mt-8 max-w-2xl border-l-2 border-gold bg-paper p-5 text-sm text-ink">
      <p className="font-medium">One database step first.</p>
      <p className="mt-1 text-ink/80">
        Open the Supabase SQL editor, paste the contents of{" "}
        <code>supabase/migrations/20261213_crm.sql</code> and run it. Then
        reload this page.
      </p>
    </div>
  );
}

// ── Side sheet ───────────────────────────────────────────────────────────

/** Open sheets, oldest first, so only the topmost answers Escape. */
const openSheets: object[] = [];

export function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  // Callers usually pass a new arrow function on every render. Keep the
  // latest in a ref so the effect below runs once per opening: re-running it
  // would pull focus back to Close while someone is typing.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const token = {};
    openSheets.push(token);
    closeRef.current?.focus();
    // A sheet can open over another (the media library over a project
    // editor). Escape closes only the one on top.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || openSheets[openSheets.length - 1] !== token)
        return;
      e.preventDefault();
      onCloseRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      const i = openSheets.indexOf(token);
      if (i !== -1) openSheets.splice(i, 1);
      opener?.focus?.();
    };
  }, []);
  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-band/40"
      />
      <div className="relative flex h-full w-full max-w-2xl flex-col overflow-y-auto bg-canvas shadow-[0_0_40px_rgba(46,22,32,0.25)]">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-ink/15 bg-canvas px-5 py-3">
          <p className="truncate font-display text-2xl text-ink">{title}</p>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-sm text-ink/80 hover:text-ink"
          >
            Close <X size={16} />
          </button>
        </div>
        <div className="flex-1 p-5">{children}</div>
      </div>
    </div>
  );
}

// ── Commission sheet ─────────────────────────────────────────────────────

const nextStage = (k: StageKey): StageKey | null => {
  const i = STAGES.findIndex((s) => s.key === k);
  return i >= 0 && i < STAGES.length - 1 ? STAGES[i + 1].key : null;
};

export function CommissionSheet({
  commission,
  clients,
  artworks,
  presetClientId,
  onClose,
  onSaved,
}: {
  /** Undefined for a new commission. */
  commission?: CommissionCard;
  clients: ClientRow[];
  artworks: { id: string; title: string }[];
  presetClientId?: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isNew = !commission;
  const [f, setF] = useState({
    client_id: commission?.client_id ?? presetClientId ?? "",
    title: commission?.title ?? "",
    type: commission?.type ?? "",
    description: commission?.description ?? "",
    budget: commission?.budget ?? "",
    quote_amount: commission?.quote_amount?.toString() ?? "",
    quote_currency: commission?.quote_currency ?? "TZS",
    quote_sent_on: commission?.quote_sent_on ?? "",
    deposit_amount: commission?.deposit_amount?.toString() ?? "",
    due_date: commission?.due_date ?? "",
    artwork_id: commission?.artwork_id ?? "",
  });
  const [stage, setStage] = useState<StageKey>(commission?.stage ?? "new");
  const [newClient, setNewClient] = useState<{
    name: string;
    email: string;
    phone: string;
  } | null>(clients.length ? null : { name: "", email: "", phone: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [profile, setProfile] = useState<ClientProfile | null>(null);
  const set = (k: keyof typeof f, v: string) => {
    setF((x) => ({ ...x, [k]: v }));
    setSaved(false);
  };

  const loadProfile = useCallback(async () => {
    if (commission)
      setProfile(
        await getClientProfile({ data: commission.client_id }).catch(
          () => null,
        ),
      );
  }, [commission]);
  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const current =
    profile?.commissions.find((c) => c.id === commission?.id) ?? commission;
  const paid = current?.paid ?? 0;
  const quote =
    current?.quote_amount ?? (f.quote_amount ? Number(f.quote_amount) : null);
  const balance = quote != null ? Math.max(0, quote - paid) : null;

  async function save() {
    setBusy(true);
    setError("");
    try {
      let clientId = f.client_id;
      if (newClient) {
        const c = await saveClient({
          data: {
            name: newClient.name,
            email: newClient.email,
            phone: newClient.phone,
            kind: "commission",
          },
        });
        clientId = c.id;
      }
      await saveCommission({
        data: { ...f, client_id: clientId, id: commission?.id },
      });
      setSaved(true);
      onSaved();
      if (isNew) onClose();
      else await loadProfile();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save.");
    } finally {
      setBusy(false);
    }
  }

  async function moveTo(s: StageKey) {
    if (!commission) return;
    setStage(s);
    setError("");
    try {
      await setCommissionStage({ data: { id: commission.id, stage: s } });
      onSaved();
      await loadProfile();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't change the stage.");
    }
  }

  const next = nextStage(stage);

  return (
    <Sheet
      title={isNew ? "New commission" : commission.title}
      onClose={onClose}
    >
      {!isNew && (
        <section aria-label="Stage" className="mb-6">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm">
              <span className="text-ink/70">Stage</span>
              <select
                value={stage}
                onChange={(e) => moveTo(e.target.value as StageKey)}
                className="border-b border-ink/30 bg-transparent py-1 text-sm text-ink focus:border-ink focus:outline-none"
              >
                {STAGES.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
            {next && (
              <button
                type="button"
                onClick={() => moveTo(next)}
                className={primaryBtn}
              >
                {stageLabel(next)} <ArrowRight size={14} />
              </button>
            )}
            <span className="text-xs text-ink/70">
              for{" "}
              {daysSince(current?.stage_changed_at ?? new Date().toISOString())}{" "}
              days
            </span>
          </div>
          {/* Where it is in the whole journey. */}
          <ol className="mt-3 flex gap-1" aria-hidden="true">
            {STAGES.map((s, i) => (
              <li
                key={s.key}
                className={`h-1.5 flex-1 ${i <= STAGES.findIndex((x) => x.key === stage) ? "bg-gold" : "bg-ink/15"}`}
                title={s.label}
              />
            ))}
          </ol>
        </section>
      )}

      {!isNew && (
        <section
          aria-label="Money"
          className="mb-6 grid grid-cols-3 gap-3 border-y border-ink/15 py-4 text-sm"
        >
          <div>
            <p className="text-xs text-ink/70">Quotation</p>
            <p className="mt-0.5 text-base text-ink">
              {money(quote, f.quote_currency)}
            </p>
          </div>
          <div>
            <p className="text-xs text-ink/70">Paid</p>
            <p className="mt-0.5 text-base text-ink">
              {money(paid, f.quote_currency)}
            </p>
          </div>
          <div>
            <p className="text-xs text-ink/70">Balance</p>
            <p
              className={`mt-0.5 text-base ${balance ? "text-gold" : "text-ink"}`}
            >
              {money(balance, f.quote_currency)}
            </p>
          </div>
        </section>
      )}

      <section aria-label="Details" className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <span className="text-xs text-ink/70">Client</span>
          {newClient ? (
            <div className="mt-1 grid gap-3 sm:grid-cols-3">
              <input
                value={newClient.name}
                onChange={(e) =>
                  setNewClient({ ...newClient, name: e.target.value })
                }
                placeholder="Name"
                aria-label="New client name"
                className={field}
              />
              <input
                value={newClient.email}
                onChange={(e) =>
                  setNewClient({ ...newClient, email: e.target.value })
                }
                placeholder="Email"
                aria-label="New client email"
                className={field}
              />
              <input
                value={newClient.phone}
                onChange={(e) =>
                  setNewClient({ ...newClient, phone: e.target.value })
                }
                placeholder="Phone / WhatsApp"
                aria-label="New client phone"
                className={field}
              />
              {clients.length > 0 && (
                <button
                  type="button"
                  onClick={() => setNewClient(null)}
                  className="text-left text-xs text-ink/70 underline underline-offset-2 sm:col-span-3"
                >
                  Choose an existing client instead
                </button>
              )}
            </div>
          ) : (
            <div className="mt-1 flex items-center gap-3">
              <select
                value={f.client_id}
                onChange={(e) => set("client_id", e.target.value)}
                aria-label="Client"
                className={field}
              >
                <option value="">Choose…</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.organisation ? ` — ${c.organisation}` : ""}
                  </option>
                ))}
              </select>
              {isNew && (
                <button
                  type="button"
                  onClick={() =>
                    setNewClient({ name: "", email: "", phone: "" })
                  }
                  className="inline-flex shrink-0 items-center gap-1 text-sm text-ink/80 hover:text-ink"
                >
                  <UserPlus size={14} /> New
                </button>
              )}
              {!isNew && (
                <Link
                  to="/studio/clients"
                  search={{ open: f.client_id }}
                  className="shrink-0 text-sm text-ink/80 underline underline-offset-2 hover:text-ink"
                >
                  Profile
                </Link>
              )}
            </div>
          )}
        </div>
        <label className="block sm:col-span-2">
          <span className="text-xs text-ink/70">Title</span>
          <input
            value={f.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder="e.g. Family portrait for the Mollels"
            className={field}
          />
        </label>
        <label className="block">
          <span className="text-xs text-ink/70">Type</span>
          <input
            value={f.type}
            onChange={(e) => set("type", e.target.value)}
            list="commission-types"
            placeholder="Portrait, Residential mural…"
            className={field}
          />
          <datalist id="commission-types">
            {[
              "Portrait",
              "Wildlife artwork",
              "Custom painting",
              "Residential mural",
              "Commercial mural",
              "Hospitality & lodge mural",
              "Music",
              "Dance",
              "Sculpture",
              "Acrobatics",
            ].map((x) => (
              <option key={x} value={x} />
            ))}
          </datalist>
        </label>
        <label className="block">
          <span className="text-xs text-ink/70">
            Client's budget (as they said it)
          </span>
          <input
            value={f.budget}
            onChange={(e) => set("budget", e.target.value)}
            className={field}
          />
        </label>
        <label className="block sm:col-span-2">
          <span className="text-xs text-ink/70">Brief</span>
          <textarea
            rows={4}
            value={f.description}
            onChange={(e) => set("description", e.target.value)}
            className={`${field} resize-y`}
          />
        </label>
        <div className="grid grid-cols-[1fr_auto] gap-3">
          <label className="block">
            <span className="text-xs text-ink/70">Quotation</span>
            <input
              inputMode="decimal"
              value={f.quote_amount}
              onChange={(e) =>
                set("quote_amount", e.target.value.replace(/[^\d.]/g, ""))
              }
              className={field}
            />
          </label>
          <label className="block">
            <span className="text-xs text-ink/70">Currency</span>
            <select
              value={f.quote_currency}
              onChange={(e) => set("quote_currency", e.target.value)}
              className={field}
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="block">
          <span className="text-xs text-ink/70">Quotation sent on</span>
          <input
            type="date"
            value={f.quote_sent_on ?? ""}
            onChange={(e) => set("quote_sent_on", e.target.value)}
            className={field}
          />
        </label>
        <label className="block">
          <span className="text-xs text-ink/70">Deposit asked for</span>
          <input
            inputMode="decimal"
            value={f.deposit_amount}
            onChange={(e) =>
              set("deposit_amount", e.target.value.replace(/[^\d.]/g, ""))
            }
            className={field}
          />
        </label>
        <label className="block">
          <span className="text-xs text-ink/70">Due date</span>
          <input
            type="date"
            value={f.due_date ?? ""}
            onChange={(e) => set("due_date", e.target.value)}
            className={field}
          />
        </label>
        <label className="block sm:col-span-2">
          <span className="text-xs text-ink/70">
            Finished artwork in the archive (once it's there)
          </span>
          <select
            value={f.artwork_id ?? ""}
            onChange={(e) => set("artwork_id", e.target.value)}
            className={field}
          >
            <option value="">Not linked</option>
            {artworks.map((a) => (
              <option key={a.id} value={a.id}>
                {a.title}
              </option>
            ))}
          </select>
        </label>
      </section>

      {error && (
        <p role="alert" className="mt-4 text-sm text-gold">
          {error}
        </p>
      )}
      <div className="mt-6 flex items-center gap-4">
        <button
          type="button"
          onClick={save}
          disabled={busy}
          className={primaryBtn}
        >
          {busy ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Check size={14} />
          )}{" "}
          {isNew ? "Open commission" : "Save changes"}
        </button>
        {saved && <span className="text-sm text-ink">Saved.</span>}
      </div>

      {!isNew && profile && (
        <section
          aria-label="Timeline"
          className="mt-10 border-t border-ink/15 pt-6"
        >
          <h3 className="font-display text-2xl text-ink">Timeline</h3>
          <AddEntry
            clientId={commission.client_id}
            commissionId={commission.id}
            currency={f.quote_currency}
            onAdded={async () => {
              onSaved();
              await loadProfile();
            }}
          />
          <Timeline
            items={profile.activities.filter(
              (a) => a.commission_id === commission.id,
            )}
            currency={f.quote_currency}
            onChanged={async () => {
              onSaved();
              await loadProfile();
            }}
          />
        </section>
      )}
    </Sheet>
  );
}

// ── Timeline ─────────────────────────────────────────────────────────────

const kindLabel = (k: string) =>
  k === "stage"
    ? "Stage"
    : (ACTIVITY_KINDS.find((x) => x.key === k)?.label ?? k);

export function AddEntry({
  clientId,
  commissionId,
  commissions,
  currency = "TZS",
  onAdded,
}: {
  clientId: string;
  commissionId?: string;
  /** Offered when adding from a client's profile. */
  commissions?: CommissionCard[];
  currency?: string;
  onAdded: () => void;
}) {
  const [kind, setKind] = useState<string>("note");
  const [body, setBody] = useState("");
  const [amount, setAmount] = useState("");
  const [when, setWhen] = useState("");
  const [forCommission, setForCommission] = useState(commissionId ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const needsAmount = kind === "payment" || kind === "quote";

  async function add() {
    setBusy(true);
    setError("");
    try {
      await addActivity({
        data: {
          client_id: clientId,
          commission_id: forCommission || null,
          kind,
          body,
          amount: needsAmount ? amount : null,
          occurred_at: when || null,
        },
      });
      setBody("");
      setAmount("");
      setWhen("");
      onAdded();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't add.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4 bg-paper p-4">
      <div className="flex flex-wrap gap-2">
        {ACTIVITY_KINDS.map((k) => (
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
      {commissions && commissions.length > 0 && (
        <label className="mt-3 block max-w-sm">
          <span className="text-xs text-ink/70">About</span>
          <select
            value={forCommission}
            onChange={(e) => setForCommission(e.target.value)}
            className={field}
          >
            <option value="">The client in general</option>
            {commissions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
        <input
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={
            kind === "payment" ? "e.g. Deposit by M-Pesa" : "What happened?"
          }
          aria-label="Entry"
          className={field}
        />
        {needsAmount && (
          <input
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
            placeholder={`Amount (${currency})`}
            aria-label="Amount"
            className={`${field} sm:w-36`}
          />
        )}
        <input
          type="datetime-local"
          value={when}
          onChange={(e) => setWhen(e.target.value)}
          aria-label="When (leave empty for now)"
          title="When — leave empty for now"
          className={`${field} sm:w-48`}
        />
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-gold">
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={add}
        disabled={busy}
        className={`${primaryBtn} mt-3`}
      >
        {busy ? (
          <Loader2 size={14} className="animate-spin" />
        ) : kind === "payment" ? (
          <Banknote size={14} />
        ) : (
          <Check size={14} />
        )}{" "}
        Add to timeline
      </button>
    </div>
  );
}

export function Timeline({
  items,
  currency,
  onChanged,
}: {
  items: ActivityRow[];
  currency: string;
  onChanged: () => void;
}) {
  if (items.length === 0)
    return <p className="mt-4 text-sm text-ink/70">Nothing recorded yet.</p>;
  return (
    <ol className="mt-5 border-l border-ink/20 pl-5">
      {items.map((a) => (
        <li key={a.id} className="relative pb-5">
          <span
            aria-hidden="true"
            className={`absolute -left-[1.6rem] top-1.5 h-2.5 w-2.5 ${a.kind === "payment" ? "bg-gold" : a.kind === "stage" ? "bg-ink" : "border border-ink/50 bg-canvas"}`}
          />
          <p className="text-xs text-ink/70">
            {kindLabel(a.kind)} · {shortDate(a.occurred_at)}
            {a.amount != null && (
              <span className="ml-2 text-ink">{money(a.amount, currency)}</span>
            )}
          </p>
          {a.body && (
            <p className="mt-0.5 whitespace-pre-line text-sm text-ink">
              {a.body}
            </p>
          )}
          {a.kind !== "stage" && (
            <button
              type="button"
              onClick={async () => {
                if (confirm("Delete this entry?")) {
                  await deleteActivity({ data: a.id });
                  onChanged();
                }
              }}
              aria-label="Delete entry"
              className="mt-1 text-xs text-ink/60 hover:text-gold"
            >
              <Trash2 size={12} className="inline" /> Delete
            </button>
          )}
        </li>
      ))}
    </ol>
  );
}

// ── Client profile ───────────────────────────────────────────────────────

export function ClientProfilePanel({
  clientId,
  onChanged,
  onOpenCommission,
  onNewCommission,
}: {
  clientId: string;
  onChanged: () => void;
  onOpenCommission: (c: CommissionCard, clients: ClientRow[]) => void;
  onNewCommission: (clientId: string) => void;
}) {
  const [p, setP] = useState<ClientProfile | null>(null);
  const [error, setError] = useState("");
  const [edit, setEdit] = useState<ClientRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const prof = await getClientProfile({ data: clientId });
      setP(prof);
      setEdit(prof?.client ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load the client.");
    }
  }, [clientId]);
  useEffect(() => {
    setP(null);
    void load();
  }, [load]);

  const totals = useMemo(() => {
    const by = new Map<string, { quote: number; paid: number }>();
    for (const c of p?.commissions ?? []) {
      if (c.quote_amount == null) continue;
      const t = by.get(c.quote_currency) ?? { quote: 0, paid: 0 };
      t.quote += Number(c.quote_amount);
      t.paid += c.paid;
      by.set(c.quote_currency, t);
    }
    return [...by.entries()];
  }, [p]);

  if (error)
    return (
      <p role="alert" className="text-sm text-gold">
        {error}
      </p>
    );
  if (!p || !edit)
    return (
      <p className="inline-flex items-center gap-2 text-sm text-ink/70">
        <Loader2 size={14} className="animate-spin" /> Loading…
      </p>
    );

  const c = p.client;
  const wa = c.phone.replace(/[^\d]/g, "");
  async function saveEdit() {
    if (!edit) return;
    setBusy(true);
    setSaved(false);
    try {
      await saveClient({ data: edit });
      setSaved(true);
      onChanged();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-4xl text-ink">{c.name}</h2>
          <p className="mt-1 text-sm text-ink/70">
            {CLIENT_KINDS.find((k) => k.key === c.kind)?.label}
            {c.organisation ? ` · ${c.organisation}` : ""}
            {c.location ? ` · ${c.location}` : ""}
            {c.archived ? " · archived" : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          {c.email && (
            <a
              href={`mailto:${c.email}`}
              className="inline-flex items-center gap-1.5 border border-ink/25 px-3 py-1.5 hover:border-ink"
            >
              <Mail size={14} /> Email
            </a>
          )}
          {c.phone && (
            <a
              href={`tel:${c.phone.replace(/\s/g, "")}`}
              className="inline-flex items-center gap-1.5 border border-ink/25 px-3 py-1.5 hover:border-ink"
            >
              <Phone size={14} /> Call
            </a>
          )}
          {wa.length >= 9 && (
            <a
              href={`https://wa.me/${wa}`}
              target="_blank"
              rel="noopener"
              className="inline-flex items-center gap-1.5 border border-ink/25 px-3 py-1.5 hover:border-ink"
            >
              <MessageCircle size={14} /> WhatsApp
            </a>
          )}
        </div>
      </div>

      {totals.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-6 border-y border-ink/15 py-3 text-sm">
          {totals.map(([cur, t]) => (
            <span key={cur}>
              <span className="text-ink/70">Quoted</span> {money(t.quote, cur)}{" "}
              · <span className="text-ink/70">paid</span> {money(t.paid, cur)} ·{" "}
              <span className="text-ink/70">balance</span>{" "}
              <span className={t.quote - t.paid > 0 ? "text-gold" : ""}>
                {money(Math.max(0, t.quote - t.paid), cur)}
              </span>
            </span>
          ))}
        </div>
      )}

      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-2xl text-ink">Commissions</h3>
          <button
            type="button"
            onClick={() => onNewCommission(c.id)}
            className="text-sm text-ink/80 underline underline-offset-2 hover:text-ink"
          >
            New commission
          </button>
        </div>
        {p.commissions.length === 0 ? (
          <p className="mt-2 text-sm text-ink/70">None yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-ink/10 border-y border-ink/10">
            {p.commissions.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => onOpenCommission(m, [c])}
                  className="flex w-full flex-wrap items-center justify-between gap-3 py-3 text-left hover:bg-paper"
                >
                  <span>
                    <span className="block text-sm text-ink">{m.title}</span>
                    <span className="block text-xs text-ink/70">
                      {m.type || "—"} · {stageLabel(m.stage)}
                      {m.due_date ? ` · due ${shortDate(m.due_date)}` : ""}
                    </span>
                  </span>
                  <span className="text-xs text-ink/70">
                    {m.quote_amount != null
                      ? `${money(m.quote_amount, m.quote_currency)} · paid ${money(m.paid, m.quote_currency)}`
                      : "no quotation yet"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <PortalPanel client={c} commissions={p.commissions} />

      <section className="mt-8">
        <h3 className="font-display text-2xl text-ink">Timeline</h3>
        <AddEntry
          clientId={c.id}
          commissions={p.commissions}
          onAdded={async () => {
            onChanged();
            await load();
          }}
        />
        <Timeline
          items={p.activities}
          currency={p.commissions[0]?.quote_currency ?? "TZS"}
          onChanged={async () => {
            onChanged();
            await load();
          }}
        />
      </section>

      {(p.inquiries.length > 0 || p.certificates.length > 0) && (
        <section className="mt-8 grid gap-8 sm:grid-cols-2">
          {p.inquiries.length > 0 && (
            <div>
              <h3 className="font-display text-xl text-ink">
                Website enquiries
              </h3>
              <ul className="mt-2 space-y-1.5 text-sm">
                {p.inquiries.map((i) => (
                  <li key={i.id} className="text-ink/85">
                    {shortDate(i.created_at)} ·{" "}
                    {i.subject || i.style || "Enquiry"}{" "}
                    {i.handled ? "" : <span className="text-gold">(open)</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {p.certificates.length > 0 && (
            <div>
              <h3 className="font-display text-xl text-ink">Certificates</h3>
              <ul className="mt-2 space-y-1.5 text-sm">
                {p.certificates.map((x) => (
                  <li key={x.number}>
                    <a
                      href={`/studio/certificate/${x.number}`}
                      target="_blank"
                      rel="noopener"
                      className="underline underline-offset-2 hover:text-gold"
                    >
                      {x.number}
                    </a>{" "}
                    · <em className="font-display">{x.title}</em> ·{" "}
                    {shortDate(x.issued_on)}
                    {x.status === "revoked" ? " · revoked" : ""}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      <section className="mt-10 border-t border-ink/15 pt-6">
        <h3 className="font-display text-2xl text-ink">Details</h3>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {(
            [
              ["name", "Name"],
              ["email", "Email"],
              ["phone", "Phone / WhatsApp"],
              ["organisation", "Organisation"],
              ["location", "Location"],
            ] as const
          ).map(([k, label]) => (
            <label key={k} className="block">
              <span className="text-xs text-ink/70">{label}</span>
              <input
                value={edit[k]}
                onChange={(e) => {
                  setEdit({ ...edit, [k]: e.target.value });
                  setSaved(false);
                }}
                className={field}
              />
            </label>
          ))}
          <div>
            <span className="text-xs text-ink/70">Kind</span>
            <div className="mt-1 flex flex-wrap gap-2">
              {CLIENT_KINDS.map((k) => (
                <button
                  key={k.key}
                  type="button"
                  onClick={() => setEdit({ ...edit, kind: k.key })}
                  aria-pressed={edit.kind === k.key}
                  className={chip(edit.kind === k.key)}
                >
                  {k.label}
                </button>
              ))}
            </div>
          </div>
          <label className="block sm:col-span-2">
            <span className="text-xs text-ink/70">
              Private notes (studio only — never shown to the client)
            </span>
            <textarea
              rows={4}
              value={edit.notes}
              onChange={(e) => {
                setEdit({ ...edit, notes: e.target.value });
                setSaved(false);
              }}
              className={`${field} resize-y`}
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-ink/80">
            <input
              type="checkbox"
              checked={edit.archived}
              onChange={(e) => setEdit({ ...edit, archived: e.target.checked })}
              className="h-4 w-4 accent-[var(--color-gold)]"
            />
            Archived (hidden from the list; nothing is deleted)
          </label>
        </div>
        <div className="mt-4 flex items-center gap-4">
          <button
            type="button"
            onClick={saveEdit}
            disabled={busy}
            className={primaryBtn}
          >
            {busy ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Check size={14} />
            )}{" "}
            Save details
          </button>
          {saved && <span className="text-sm text-ink">Saved.</span>}
        </div>
      </section>
    </div>
  );
}
