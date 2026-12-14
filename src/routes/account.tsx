import {
  createFileRoute,
  Link,
  useNavigate,
  useRouter,
} from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";
import {
  Award,
  Brush,
  Check,
  DoorOpen,
  Heart,
  Loader2,
  LogOut,
  MessageCircle,
  Send,
  Settings,
  Wallet,
} from "lucide-react";
import { Layout } from "@/components/site/Layout";
import {
  ArtworkTile,
  btnPrimary,
  btnSecondary,
  container,
  textLink,
} from "@/components/site/Editorial";
import {
  card,
  fieldCls,
  GOOGLE_RESULT,
  GoogleButton,
  OrDivider,
  PasswordInput,
  pill,
  privateHeaders,
  privateMeta,
  useErrorText,
} from "@/components/site/AccountParts";
import { listArtworks } from "@/lib/data/artworks";
import {
  changePortalPassword,
  getPortal,
  markMessagesRead,
  portalSignIn,
  portalSignOut,
  respondToUpdate,
  savePortalSettings,
  sendClientMessage,
  signInOptions,
  signOutEverywhere,
  syncSaved,
  type PortalCommission,
  type PortalData,
  type PortalUpdate,
} from "@/lib/data/portal";
import { fromArtworkRow, type Artwork } from "@/lib/gallery-data";
import { formatMoney, isCurrency } from "@/lib/currency";
import {
  markAccountSignedIn,
  replaceSaved,
  useSavedArtworks,
} from "@/lib/saved";
import { langOf, translator, useLang, useT } from "@/lib/i18n";

/**
 * A client's own page: commissions and their progress, concepts to approve,
 * quotations and payments, certificates, saved works, private viewing rooms,
 * messages with the studio and their settings.
 *
 * Optional and by invitation — browsing never needs it. Everything on it is
 * read on the server for the signed-in client only; the page is never
 * cached by a shared cache and never indexed.
 */
const TABS = [
  "overview",
  "commissions",
  "messages",
  "payments",
  "certificates",
  "saved",
  "rooms",
  "settings",
] as const;
type Tab = (typeof TABS)[number];

export const Route = createFileRoute("/account")({
  validateSearch: z.object({
    tab: z.enum(TABS).optional(),
    next: z.string().max(200).optional(),
    google: z.string().max(20).optional(),
  }),
  loader: async () => {
    const [portal, options] = await Promise.all([
      getPortal().catch(() => null),
      signInOptions().catch(() => ({ google: false })),
    ]);
    const artworks = portal ? (await listArtworks()).map(fromArtworkRow) : [];
    return { portal, artworks, google: options.google };
  },
  // Always fresh: the page belongs to whoever is signed in right now.
  staleTime: 0,
  gcTime: 0,
  shouldReload: true,
  headers: privateHeaders,
  head: ({ matches }) => {
    const t = translator(langOf(matches));
    return {
      meta: [{ title: t("Your account | MillerArtz") }, ...privateMeta],
    };
  },
  component: AccountPage,
});

function AccountPage() {
  const { portal } = Route.useLoaderData();
  useEffect(() => {
    markAccountSignedIn(Boolean(portal));
  }, [portal]);
  return <Layout>{portal ? <Portal data={portal} /> : <SignIn />}</Layout>;
}

/** Where "Continue with Google" starts, keeping the language and the page
 *  to come back to. */
function useGoogleHref(extra: Record<string, string> = {}) {
  const lang = useLang();
  const params = new URLSearchParams(extra);
  if (lang === "sw") params.set("lang", "sw");
  const q = params.toString();
  return `/account/google${q ? `?${q}` : ""}`;
}

/** The note a `?google=` result leaves on the page, if any. */
function GoogleNote() {
  const t = useT();
  const { google } = Route.useSearch();
  const text = google ? GOOGLE_RESULT[google] : undefined;
  if (!text) return null;
  const good = google === "connected";
  return (
    <p
      role={good ? "status" : "alert"}
      className={`mb-5 rounded-xl px-4 py-3 text-sm text-ink ${good ? "bg-ink/5" : "bg-gold/10"}`}
    >
      {t(text)}
    </p>
  );
}

// ── Signed out ───────────────────────────────────────────────────────────

function SignIn() {
  const t = useT();
  const errorText = useErrorText();
  const router = useRouter();
  const navigate = useNavigate();
  const { next } = Route.useSearch();
  const { google } = Route.useLoaderData();
  const googleHref = useGoogleHref(next ? { next } : {});
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await portalSignIn({ data: { email, password } });
      if (!r.ok) {
        setError(
          r.lockedMinutes
            ? t("Too many tries. Please wait {n} minutes and try again.", {
                n: r.lockedMinutes,
              })
            : t(r.error),
        );
        return;
      }
      markAccountSignedIn(true);
      if (next && /^\/rooms\/[0-9a-f-]{36}$/i.test(next)) {
        window.location.assign(next);
        return;
      }
      await navigate({ to: "/account", search: {}, replace: true });
      await router.invalidate();
    } catch (err) {
      setError(errorText(err, "Something went wrong — please try again."));
    } finally {
      setBusy(false);
    }
  }

  const perks = [
    [
      Brush,
      "Follow your commission",
      "Progress photos from the studio, and concepts to approve with one tap.",
    ],
    [
      Wallet,
      "Quotations and payments",
      "What was quoted, what you've paid and what's left, in one place.",
    ],
    [
      Award,
      "Your certificates",
      "Every certificate of authenticity for the works you own.",
    ],
    [
      DoorOpen,
      "Private viewing rooms",
      "Unreleased works and private exhibitions, opened just for you.",
    ],
  ] as const;

  return (
    <section
      className={`${container} grid gap-10 py-12 md:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-20`}
    >
      <div className="max-w-2xl">
        <p className="text-sm text-ink/70">
          {t("Collectors & commission clients")}
        </p>
        <h1 className="mt-3 font-display text-[2.75rem] leading-[1.02] text-ink md:text-7xl">
          {t("Your MillerArtz account.")}
        </h1>
        <p className="mt-6 text-lg leading-relaxed text-ink/75">
          {t(
            "Accounts are by invitation: when you commission a work or buy a piece, the studio sends you a private link to set your password. Browsing the site and saving works never needs one.",
          )}
        </p>
        <ul className="mt-10 grid gap-5 sm:grid-cols-2">
          {perks.map(([Icon, title, body]) => (
            <li key={title} className="flex gap-3">
              <Icon
                size={20}
                className="mt-0.5 shrink-0 text-gold"
                aria-hidden="true"
              />
              <span>
                <span className="block font-medium text-ink">{t(title)}</span>
                <span className="mt-1 block text-[15px] leading-relaxed text-ink/75">
                  {t(body)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <form
        onSubmit={submit}
        className={`${card} self-start`}
        aria-label={t("Sign in")}
      >
        <h2 className="mb-6 font-display text-3xl text-ink">{t("Sign in")}</h2>
        <GoogleNote />
        {google && (
          <>
            <GoogleButton href={googleHref} label={t("Continue with Google")} />
            <OrDivider label={t("or with your email")} />
          </>
        )}
        <label className="block">
          <span className="text-sm text-ink/75">{t("Email")}</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
            className={`${fieldCls} mt-1.5`}
          />
        </label>
        <div className="mt-4">
          <PasswordInput
            label={t("Password")}
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
          />
        </div>
        {error && (
          <p role="alert" className="mt-4 text-sm text-gold">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className={`${btnPrimary} mt-6 w-full justify-center disabled:opacity-60`}
        >
          {busy && <Loader2 size={16} className="animate-spin" />}{" "}
          {t("Sign in")}
        </button>
        <p className="mt-5 text-sm leading-relaxed text-ink/70">
          {t("Forgotten your password, or haven't had an invitation?")}{" "}
          <Link
            to="/contact"
            className="underline underline-offset-2 hover:text-gold"
          >
            {t("Ask the studio for a new link.")}
          </Link>
        </p>
      </form>
    </section>
  );
}

// ── Signed in ────────────────────────────────────────────────────────────

const money = (n: number | null, code: string) =>
  n == null ? "—" : formatMoney(n, isCurrency(code) ? code : "TZS");

function useDates() {
  const lang = useLang();
  const locale = lang === "sw" ? "sw-TZ" : "en-GB";
  return {
    date: (iso: string | null) =>
      iso
        ? new Date(
            iso.length === 10 ? `${iso}T12:00:00` : iso,
          ).toLocaleDateString(locale, {
            day: "numeric",
            month: "long",
            year: "numeric",
          })
        : "",
    time: (iso: string) =>
      new Date(iso).toLocaleString(locale, {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }),
  };
}

function Portal({ data: initial }: { data: PortalData }) {
  const t = useT();
  const router = useRouter();
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [data, setData] = useState(initial);
  useEffect(() => setData(initial), [initial]);
  const tab: Tab = search.tab ?? (search.google ? "settings" : "overview");
  const setTab = (next: Tab) =>
    navigate({
      to: "/account",
      search: next === "overview" ? {} : { tab: next },
      replace: true,
      resetScroll: false,
    });

  const pending = data.commissions.flatMap((c) =>
    c.updates.filter((u) => u.approval === "pending"),
  );
  const first = data.me.name.split(/\s+/)[0] || data.me.name;

  const tabs: { key: Tab; label: string; badge?: number }[] = [
    { key: "overview", label: t("Overview") },
    { key: "commissions", label: t("Commissions"), badge: pending.length },
    { key: "messages", label: t("Messages"), badge: data.unread },
    { key: "payments", label: t("Quotes & payments") },
    { key: "certificates", label: t("Certificates") },
    { key: "saved", label: t("Saved") },
    { key: "rooms", label: t("Viewing rooms"), badge: data.rooms.length },
    { key: "settings", label: t("Settings") },
  ];

  async function signOut() {
    await portalSignOut();
    markAccountSignedIn(false);
    await router.invalidate();
  }

  return (
    <div className={`${container} pb-16 pt-10 md:pb-24 md:pt-14`}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-ink/70">{t("Your account")}</p>
          <h1 className="mt-2 font-display text-[2.6rem] leading-[1.02] text-ink md:text-6xl">
            {t("Karibu, {name}.", { name: first })}
          </h1>
        </div>
        <button
          type="button"
          onClick={signOut}
          className="inline-flex items-center gap-2 text-sm text-ink/75 hover:text-ink"
        >
          <LogOut size={15} /> {t("Sign out")}
        </button>
      </div>

      <nav
        aria-label={t("Account sections")}
        className="no-scrollbar -mx-4 mt-8 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0"
      >
        {tabs.map((x) => (
          <button
            key={x.key}
            type="button"
            onClick={() => setTab(x.key)}
            aria-current={tab === x.key ? "page" : undefined}
            className={`${pill(tab === x.key)} relative shrink-0 whitespace-nowrap`}
          >
            {x.label}
            {!!x.badge && (
              <span
                className={`ml-2 rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${tab === x.key ? "bg-canvas text-ink" : "bg-gold text-on-gold"}`}
              >
                {x.badge}
              </span>
            )}
          </button>
        ))}
      </nav>

      <div className="mt-8">
        {tab === "overview" && (
          <Overview data={data} pending={pending.length} go={setTab} />
        )}
        {tab === "commissions" && (
          <Commissions
            commissions={data.commissions}
            onAnswered={(id, patch) =>
              setData({
                ...data,
                commissions: data.commissions.map((c) => ({
                  ...c,
                  updates: c.updates.map((u) =>
                    u.id === id ? { ...u, ...patch } : u,
                  ),
                })),
              })
            }
          />
        )}
        {tab === "messages" && <Messages data={data} setData={setData} />}
        {tab === "payments" && <Payments data={data} />}
        {tab === "certificates" && <Certificates data={data} />}
        {tab === "saved" && <Saved serverIds={data.saved} />}
        {tab === "rooms" && <Rooms data={data} />}
        {tab === "settings" && (
          <SettingsTab data={data} onSignedOut={signOut} />
        )}
      </div>
    </div>
  );
}

function Overview({
  data,
  pending,
  go,
}: {
  data: PortalData;
  pending: number;
  go: (t: Tab) => void;
}) {
  const t = useT();
  const active = data.commissions.filter(
    (c) => !["completed", "delivered"].includes(c.stage),
  );
  const tiles: {
    tab: Tab;
    icon: typeof Brush;
    value: string | number;
    label: string;
    note?: string;
  }[] = [
    {
      tab: "commissions",
      icon: Brush,
      value: active.length,
      label: t("Commissions in progress"),
      note: pending ? t("{n} waiting for your approval", { n: pending }) : "",
    },
    {
      tab: "messages",
      icon: MessageCircle,
      value: data.unread,
      label: t("New messages"),
    },
    {
      tab: "rooms",
      icon: DoorOpen,
      value: data.rooms.length,
      label: t("Viewing rooms open to you"),
    },
    {
      tab: "certificates",
      icon: Award,
      value: data.certificates.length,
      label: t("Certificates"),
    },
  ];
  return (
    <div className="space-y-8">
      {pending > 0 && (
        <button
          type="button"
          onClick={() => go("commissions")}
          className={`${card} flex w-full items-center justify-between gap-4 text-left hover:border-gold`}
        >
          <span>
            <span className="block font-display text-2xl text-ink">
              {t("The studio is waiting for your go-ahead.")}
            </span>
            <span className="mt-1 block text-[15px] text-ink/75">
              {t(
                "Look at the concept and approve it, or say what you'd like changed.",
              )}
            </span>
          </span>
          <span className={btnPrimary}>{t("Review now")}</span>
        </button>
      )}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map(({ tab, icon: Icon, value, label, note }) => (
          <li key={tab}>
            <button
              type="button"
              onClick={() => go(tab)}
              className={`${card} block h-full w-full text-left transition hover:border-gold`}
            >
              <Icon size={20} className="text-gold" aria-hidden="true" />
              <span className="mt-4 block font-display text-5xl text-ink">
                {value}
              </span>
              <span className="mt-1 block text-[15px] text-ink/80">
                {label}
              </span>
              {note && (
                <span className="mt-1 block text-sm text-gold">{note}</span>
              )}
            </button>
          </li>
        ))}
      </ul>
      {active.length > 0 && (
        <div className="space-y-4">
          {active.slice(0, 3).map((c) => (
            <StageCard key={c.id} c={c} compact />
          ))}
        </div>
      )}
      {data.commissions.length === 0 && data.rooms.length === 0 && (
        <div className={card}>
          <p className="text-lg text-ink/85">
            {t(
              "Nothing here yet. When the studio starts a commission for you, its progress will appear here.",
            )}
          </p>
          <div className="mt-5 flex flex-wrap gap-4">
            <Link to="/commissions" className={btnPrimary}>
              {t("Commission a work")}
            </Link>
            <Link to="/gallery" className={btnSecondary}>
              {t("Browse the gallery")}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Commissions ──────────────────────────────────────────────────────────

const STEPS = [
  { label: "Request", stages: ["new", "review", "consultation"] },
  { label: "Quotation", stages: ["quoted", "awaiting_approval"] },
  { label: "Deposit", stages: ["deposit_received"] },
  { label: "In the studio", stages: ["in_progress"] },
  { label: "Your review", stages: ["client_review"] },
  { label: "Finished", stages: ["completed", "delivered"] },
];
const STAGE_NOTE: Record<string, string> = {
  new: "The studio has your request.",
  review: "Miller is looking at your request.",
  consultation: "Talking through the details with you.",
  quoted: "Your quotation has been sent.",
  awaiting_approval: "Waiting for your go-ahead on the quotation.",
  deposit_received: "Deposit received — your work is scheduled.",
  in_progress: "Being made in the studio.",
  client_review: "Ready for you to review.",
  completed: "Finished — delivery is being arranged.",
  delivered: "Delivered. Thank you!",
};

function StageCard({
  c,
  compact = false,
}: {
  c: PortalCommission;
  compact?: boolean;
}) {
  const t = useT();
  const { date } = useDates();
  const step = Math.max(
    0,
    STEPS.findIndex((s) => s.stages.includes(c.stage)),
  );
  return (
    <div className={card}>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h3 className="font-display text-3xl text-ink">{c.title}</h3>
        {c.dueDate && (
          <span className="text-sm text-ink/70">
            {t("Expected by {date}", { date: date(c.dueDate) })}
          </span>
        )}
      </div>
      <p className="mt-1 text-[15px] text-ink/80">
        {t(STAGE_NOTE[c.stage] ?? "")}
      </p>
      <ol className="mt-5 grid grid-cols-6 gap-1.5" aria-label={t("Progress")}>
        {STEPS.map((s, i) => (
          <li key={s.label} aria-current={i === step ? "step" : undefined}>
            <span
              className={`block h-1.5 rounded-full ${i <= step ? "bg-gold" : "bg-ink/15"}`}
            />
            <span
              className={`mt-2 hidden text-xs sm:block ${i === step ? "font-medium text-ink" : "text-ink/60"}`}
            >
              {t(s.label)}
            </span>
          </li>
        ))}
      </ol>
      {!compact && c.quoteAmount != null && (
        <p className="mt-5 text-sm text-ink/80">
          {t("Quoted")} {money(c.quoteAmount, c.quoteCurrency)} · {t("paid")}{" "}
          {money(c.paid, c.quoteCurrency)} · {t("balance")}{" "}
          <span className="font-medium text-ink">
            {money(Math.max(0, c.quoteAmount - c.paid), c.quoteCurrency)}
          </span>
        </p>
      )}
    </div>
  );
}

function Commissions({
  commissions,
  onAnswered,
}: {
  commissions: PortalCommission[];
  onAnswered: (id: string, patch: Partial<PortalUpdate>) => void;
}) {
  const t = useT();
  if (!commissions.length)
    return (
      <div className={card}>
        <p className="text-lg text-ink/85">{t("No commissions yet.")}</p>
        <Link to="/commissions" className={`${btnPrimary} mt-5`}>
          {t("Commission a work")}
        </Link>
      </div>
    );
  return (
    <div className="space-y-10">
      {commissions.map((c) => (
        <section key={c.id} aria-label={c.title}>
          <StageCard c={c} />
          {c.updates.length > 0 ? (
            <ol className="mt-5 space-y-5">
              {c.updates.map((u) => (
                <UpdateCard key={u.id} u={u} onAnswered={onAnswered} />
              ))}
            </ol>
          ) : (
            <p className="mt-4 text-[15px] text-ink/70">
              {t("Progress photos from the studio will appear here.")}
            </p>
          )}
        </section>
      ))}
    </div>
  );
}

function UpdateCard({
  u,
  onAnswered,
}: {
  u: PortalUpdate;
  onAnswered: (id: string, patch: Partial<PortalUpdate>) => void;
}) {
  const t = useT();
  const errorText = useErrorText();
  const { date } = useDates();
  const [mode, setMode] = useState<"" | "changes">("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function answer(decision: "approved" | "changes") {
    setBusy(true);
    setError("");
    try {
      const r = await respondToUpdate({
        data: { updateId: u.id, decision, note },
      });
      onAnswered(u.id, {
        approval: r.approval,
        respondedAt: r.respondedAt,
        clientResponse: note,
      });
    } catch (e) {
      setError(errorText(e, "Couldn't send — please try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <li
      className={`${card} grid gap-5 ${u.image ? "md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]" : ""}`}
    >
      {u.image && (
        <a
          href={u.image}
          target="_blank"
          rel="noopener noreferrer"
          className="block overflow-hidden rounded-2xl bg-paper"
        >
          <img
            src={u.image}
            alt={u.title || t("Progress photo")}
            className="max-h-[32rem] w-full object-contain"
            loading="lazy"
          />
        </a>
      )}
      <div>
        <p className="text-sm text-ink/65">{date(u.createdAt)}</p>
        {u.title && (
          <h4 className="mt-1 font-display text-2xl text-ink">{u.title}</h4>
        )}
        {u.body && (
          <p className="mt-2 whitespace-pre-wrap text-[15px] leading-relaxed text-ink/85">
            {u.body}
          </p>
        )}
        {u.approval === "pending" && (
          <div className="mt-5 rounded-2xl border border-gold/50 p-4">
            <p className="text-[15px] font-medium text-ink">
              {t("Are you happy with this?")}
            </p>
            {mode === "changes" ? (
              <>
                <textarea
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={t("What would you like changed?")}
                  aria-label={t("What would you like changed?")}
                  className={`${fieldCls} mt-3 resize-y`}
                  autoFocus
                />
                <div className="mt-3 flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={busy || !note.trim()}
                    onClick={() => answer("changes")}
                    className={`${btnPrimary} disabled:opacity-60`}
                  >
                    {busy && <Loader2 size={15} className="animate-spin" />}{" "}
                    {t("Send to the studio")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("")}
                    className="text-sm text-ink/75 hover:text-ink"
                  >
                    {t("Cancel")}
                  </button>
                </div>
              </>
            ) : (
              <div className="mt-3 flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => answer("approved")}
                  className={`${btnPrimary} disabled:opacity-60`}
                >
                  {busy ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Check size={15} />
                  )}{" "}
                  {t("Approve")}
                </button>
                <button
                  type="button"
                  onClick={() => setMode("changes")}
                  className={btnSecondary}
                >
                  {t("Ask for changes")}
                </button>
              </div>
            )}
            {error && (
              <p role="alert" className="mt-3 text-sm text-gold">
                {error}
              </p>
            )}
          </div>
        )}
        {u.approval === "approved" && (
          <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-gold px-3 py-1.5 text-sm font-medium text-on-gold">
            <Check size={14} /> {t("You approved this")}
          </p>
        )}
        {u.approval === "changes" && (
          <p className="mt-4 text-[15px] text-ink/80">
            <span className="font-medium text-ink">
              {t("You asked for changes:")}
            </span>{" "}
            {u.clientResponse}
          </p>
        )}
      </div>
    </li>
  );
}

// ── Messages ─────────────────────────────────────────────────────────────

function Messages({
  data,
  setData,
}: {
  data: PortalData;
  setData: (d: PortalData) => void;
}) {
  const t = useT();
  const errorText = useErrorText();
  const { time } = useDates();
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    if (data.unread) {
      void markMessagesRead().then(() => setData({ ...data, unread: 0 }));
    }
    // Only when the tab opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [data.messages.length]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim()) return;
    setBusy(true);
    setError("");
    try {
      const m = await sendClientMessage({ data: { body: draft } });
      setData({ ...data, messages: [...data.messages, m] });
      setDraft("");
    } catch (err) {
      setError(errorText(err, "Couldn't send — please try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`${card} max-w-3xl`}>
      <h2 className="font-display text-3xl text-ink">
        {t("Messages with the studio")}
      </h2>
      <p className="mt-1 text-[15px] text-ink/70">
        {t("Miller reads every message and usually replies within a day.")}
      </p>
      {data.messages.length === 0 ? (
        <p className="mt-6 text-[15px] text-ink/75">
          {t(
            "No messages yet. Ask anything about your commission, a work or a viewing.",
          )}
        </p>
      ) : (
        <ol
          ref={listRef}
          className="mt-6 max-h-[28rem] space-y-3 overflow-y-auto pr-1"
        >
          {data.messages.map((m) => (
            <li
              key={m.id}
              className={`flex ${m.sender === "client" ? "justify-end" : ""}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-[15px] ${m.sender === "client" ? "bg-gold text-on-gold" : "bg-paper text-ink"}`}
              >
                <p className="whitespace-pre-wrap">{m.body}</p>
                <p
                  className={`mt-1 text-xs ${m.sender === "client" ? "text-on-gold/75" : "text-ink/60"}`}
                >
                  {m.sender === "client" ? t("You") : "MillerArtz"} ·{" "}
                  {time(m.createdAt)}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
      <form onSubmit={send} className="mt-5 flex items-end gap-3">
        <textarea
          rows={2}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) void send(e);
          }}
          placeholder={t("Write a message…")}
          aria-label={t("Write a message…")}
          className={`${fieldCls} resize-y`}
        />
        <button
          type="submit"
          disabled={busy || !draft.trim()}
          aria-label={t("Send")}
          className={`${btnPrimary} shrink-0 !px-4 disabled:opacity-60`}
        >
          {busy ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Send size={16} />
          )}
        </button>
      </form>
      {error && (
        <p role="alert" className="mt-3 text-sm text-gold">
          {error}
        </p>
      )}
    </div>
  );
}

// ── Payments ─────────────────────────────────────────────────────────────

function Payments({ data }: { data: PortalData }) {
  const t = useT();
  const { date } = useDates();
  const quoted = data.commissions.filter((c) => c.quoteAmount != null);
  return (
    <div className="space-y-6">
      {quoted.length === 0 ? (
        <div className={card}>
          <p className="text-lg text-ink/85">{t("No quotations yet.")}</p>
        </div>
      ) : (
        quoted.map((c) => {
          const balance = Math.max(0, (c.quoteAmount ?? 0) - c.paid);
          const rows = data.payments.filter((p) => p.commissionId === c.id);
          return (
            <section key={c.id} className={card} aria-label={c.title}>
              <h3 className="font-display text-2xl text-ink">{c.title}</h3>
              <dl className="mt-4 divide-y divide-ink/10 border-y border-ink/10 text-[15px]">
                {(
                  [
                    [
                      t("Quotation"),
                      money(c.quoteAmount, c.quoteCurrency),
                      c.quoteSentOn
                        ? t("sent {date}", { date: date(c.quoteSentOn) })
                        : "",
                    ],
                    [
                      t("Deposit asked for"),
                      money(c.depositAmount, c.quoteCurrency),
                      "",
                    ],
                    [t("Paid so far"), money(c.paid, c.quoteCurrency), ""],
                    [
                      t("Balance"),
                      money(balance, c.quoteCurrency),
                      balance === 0 && c.paid > 0
                        ? t("Paid in full — thank you")
                        : "",
                    ],
                  ] as const
                ).map(([k, v, note]) => (
                  <div
                    key={k}
                    className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-2.5"
                  >
                    <dt className="text-ink/70">{k}</dt>
                    <dd className="text-right text-ink">
                      {v}
                      {note && (
                        <span className="ml-2 text-sm text-ink/60">{note}</span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
              {rows.length > 0 && (
                <>
                  <h4 className="mt-5 text-sm font-medium text-ink">
                    {t("Payments received")}
                  </h4>
                  <ul className="mt-2 space-y-1 text-[15px] text-ink/85">
                    {rows.map((p) => (
                      <li key={p.id} className="flex justify-between gap-4">
                        <span>{date(p.date)}</span>
                        <span>{money(p.amount, p.currency)}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          );
        })
      )}
      <p className="max-w-2xl text-sm text-ink/70">
        {t(
          "Formal invoices and receipts come from the studio. If you need a copy, ask in Messages.",
        )}
      </p>
    </div>
  );
}

// ── Certificates ─────────────────────────────────────────────────────────

function Certificates({ data }: { data: PortalData }) {
  const t = useT();
  const { date } = useDates();
  if (!data.certificates.length)
    return (
      <div className={card}>
        <p className="text-lg text-ink/85">
          {t(
            "Certificates of authenticity for works you own will appear here.",
          )}
        </p>
      </div>
    );
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {data.certificates.map((c) => (
        <li key={c.number} className={card}>
          <p className="font-brand text-sm uppercase tracking-[0.12em] text-ink/70">
            {c.number}
          </p>
          <h3 className="mt-2 font-display text-2xl italic text-ink">
            {c.title}
          </h3>
          <p className="mt-1 text-sm text-ink/70">
            {t("Issued {date}", { date: date(c.issuedOn) })}
            {c.status === "revoked" ? ` · ${t("Withdrawn")}` : ""}
          </p>
          <Link
            to="/verify"
            search={{ n: c.number, c: c.checkCode }}
            className={`${textLink} mt-4 text-ink`}
          >
            {t("View and verify")}
          </Link>
        </li>
      ))}
    </ul>
  );
}

// ── Saved ────────────────────────────────────────────────────────────────

function Saved({ serverIds }: { serverIds: string[] }) {
  const t = useT();
  const { artworks } = Route.useLoaderData();
  const { ids, ready } = useSavedArtworks();
  const [synced, setSynced] = useState(false);

  // Bring this browser's saved works into the account, then show the
  // combined list here and in the browser.
  useEffect(() => {
    if (!ready || synced) return;
    setSynced(true);
    syncSaved({ data: { local: ids } })
      .then((merged) => replaceSaved(merged))
      .catch(() => replaceSaved([...new Set([...ids, ...serverIds])]));
  }, [ready, synced, ids, serverIds]);

  const byId = useMemo(
    () => new Map(artworks.map((a: Artwork) => [a.id, a])),
    [artworks],
  );
  const list = (synced ? ids : serverIds)
    .map((id) => byId.get(id))
    .filter((a): a is Artwork => Boolean(a));
  if (!list.length)
    return (
      <div className={card}>
        <p className="text-lg text-ink/85">
          {t(
            "Tap the heart on any work in the gallery and it will be kept here, on every device you sign in on.",
          )}
        </p>
        <Link to="/gallery" className={`${btnPrimary} mt-5`}>
          <Heart size={16} /> {t("Browse the gallery")}
        </Link>
      </div>
    );
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 md:gap-x-8 xl:grid-cols-4">
      {list.map((a) => (
        <li key={a.id}>
          <ArtworkTile artwork={a} />
        </li>
      ))}
    </ul>
  );
}

// ── Viewing rooms ────────────────────────────────────────────────────────

const KIND_LABEL: Record<string, string> = {
  preview: "Private preview",
  exhibition: "Private exhibition",
  commission: "Commission presentation",
  other: "Private room",
};

function Rooms({ data }: { data: PortalData }) {
  const t = useT();
  const { date } = useDates();
  if (!data.rooms.length)
    return (
      <div className={card}>
        <p className="text-lg text-ink/85">
          {t(
            "When the studio opens a private viewing room for you, it will be here.",
          )}
        </p>
      </div>
    );
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {data.rooms.map((r) => (
        <li key={r.id}>
          <a
            href={`/rooms/${r.id}`}
            className={`${card} block h-full transition hover:border-gold`}
          >
            <p className="text-sm text-gold">
              {t(KIND_LABEL[r.kind] ?? "Private room")}
            </p>
            <h3 className="mt-2 font-display text-3xl text-ink">{r.title}</h3>
            {r.intro && (
              <p className="mt-2 line-clamp-3 text-[15px] text-ink/75">
                {r.intro}
              </p>
            )}
            {r.closesAt && (
              <p className="mt-3 text-sm text-ink/65">
                {t("Open until {date}", { date: date(r.closesAt) })}
              </p>
            )}
            <span className={`${textLink} mt-5 text-ink`}>
              {t("Enter the room")}
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

// ── Settings ─────────────────────────────────────────────────────────────

function SettingsTab({
  data,
  onSignedOut,
}: {
  data: PortalData;
  onSignedOut: () => Promise<void>;
}) {
  const t = useT();
  const errorText = useErrorText();
  const [s, setS] = useState({
    phone: data.me.phone,
    contactPref: data.me.contactPref,
    notifyProgress: data.me.notifyProgress,
    notifyRooms: data.me.notifyRooms,
    notifyNews: data.me.notifyNews,
    lang: data.me.lang,
  });
  const [state, setState] = useState<"" | "saving" | "saved">("");
  const [error, setError] = useState("");
  const [pw, setPw] = useState({ current: "", next: "" });
  const [pwState, setPwState] = useState("");
  const [pwBusy, setPwBusy] = useState(false);

  const set = (patch: Partial<typeof s>) => {
    setS({ ...s, ...patch });
    setState("");
  };

  async function save() {
    setState("saving");
    setError("");
    try {
      await savePortalSettings({ data: s });
      setState("saved");
    } catch (e) {
      setState("");
      setError(errorText(e, "Couldn't save — please try again."));
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwBusy(true);
    setPwState("");
    try {
      const r = await changePortalPassword({ data: pw });
      setPwState(
        r.ok
          ? t("Password changed. You've been signed out on other devices.")
          : t(r.error),
      );
      if (r.ok) setPw({ current: "", next: "" });
    } catch (err) {
      setPwState(errorText(err, "Couldn't change it — please try again."));
    } finally {
      setPwBusy(false);
    }
  }

  const toggle = (
    key: "notifyProgress" | "notifyRooms" | "notifyNews",
    label: string,
  ) => (
    <label className="flex items-center justify-between gap-4 py-3">
      <span className="text-[15px] text-ink">{t(label)}</span>
      <input
        type="checkbox"
        role="switch"
        checked={s[key]}
        onChange={(e) => set({ [key]: e.target.checked })}
        className="h-5 w-5 accent-[var(--color-gold)]"
      />
    </label>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className={card} aria-label={t("Contact and updates")}>
        <h2 className="font-display text-3xl text-ink">
          {t("Contact and updates")}
        </h2>
        <p className="mt-2 text-[15px] text-ink/75">
          {t("You sign in with {email}. To change it, ask the studio.", {
            email: data.me.email,
          })}
        </p>
        <label className="mt-5 block">
          <span className="text-sm text-ink/75">{t("Phone / WhatsApp")}</span>
          <input
            value={s.phone}
            onChange={(e) => set({ phone: e.target.value })}
            autoComplete="tel"
            inputMode="tel"
            className={`${fieldCls} mt-1.5`}
          />
        </label>
        <div className="mt-5">
          <span className="text-sm text-ink/75">
            {t("How should the studio reach you?")}
          </span>
          <div className="mt-2 flex flex-wrap gap-2">
            {(
              [
                ["whatsapp", "WhatsApp"],
                ["email", "Email"],
                ["phone", "Phone call"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                aria-pressed={s.contactPref === k}
                onClick={() => set({ contactPref: k })}
                className={pill(s.contactPref === k)}
              >
                {t(label)}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-5 divide-y divide-ink/10 border-y border-ink/10">
          {toggle("notifyProgress", "Tell me when my commission moves forward")}
          {toggle("notifyRooms", "Invite me to private viewing rooms")}
          {toggle("notifyNews", "Send me news of new works and exhibitions")}
        </div>
        <div className="mt-5">
          <span className="text-sm text-ink/75">
            {t("Language for messages")}
          </span>
          <div className="mt-2 flex gap-2">
            {(
              [
                ["en", "English"],
                ["sw", "Kiswahili"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                aria-pressed={s.lang === k}
                onClick={() => set({ lang: k })}
                className={pill(s.lang === k)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-6 flex items-center gap-4">
          <button
            type="button"
            onClick={save}
            disabled={state === "saving"}
            className={`${btnPrimary} disabled:opacity-60`}
          >
            {state === "saving" ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Settings size={16} />
            )}{" "}
            {t("Save settings")}
          </button>
          {state === "saved" && (
            <span className="text-sm text-ink">{t("Saved.")}</span>
          )}
        </div>
        {error && (
          <p role="alert" className="mt-3 text-sm text-gold">
            {error}
          </p>
        )}
      </section>

      <div className="space-y-6">
        <GoogleCard data={data} />
        {data.me.hasPassword && (
          <form
            onSubmit={changePassword}
            className={card}
            aria-label={t("Change password")}
          >
            <h2 className="font-display text-3xl text-ink">
              {t("Change password")}
            </h2>
            <div className="mt-5 space-y-4">
              <PasswordInput
                label={t("Current password")}
                value={pw.current}
                onChange={(v) => setPw({ ...pw, current: v })}
                autoComplete="current-password"
              />
              <PasswordInput
                label={t("New password (at least 10 characters)")}
                value={pw.next}
                onChange={(v) => setPw({ ...pw, next: v })}
                autoComplete="new-password"
              />
            </div>
            <button
              type="submit"
              disabled={pwBusy}
              className={`${btnPrimary} mt-5 disabled:opacity-60`}
            >
              {pwBusy && <Loader2 size={16} className="animate-spin" />}{" "}
              {t("Change password")}
            </button>
            {pwState && (
              <p role="status" className="mt-3 text-sm text-ink/85">
                {pwState}
              </p>
            )}
          </form>
        )}
        <section className={card} aria-label={t("Sign out everywhere")}>
          <h2 className="font-display text-2xl text-ink">
            {t("Sign out everywhere")}
          </h2>
          <p className="mt-2 text-[15px] text-ink/75">
            {t(
              "Ends your session on every phone and computer, including this one.",
            )}
          </p>
          <button
            type="button"
            onClick={async () => {
              await signOutEverywhere();
              await onSignedOut();
            }}
            className={`${btnSecondary} mt-4`}
          >
            <LogOut size={16} /> {t("Sign out everywhere")}
          </button>
        </section>
      </div>
    </div>
  );
}

function GoogleCard({ data }: { data: PortalData }) {
  const t = useT();
  const { google } = Route.useLoaderData();
  const href = useGoogleHref({ mode: "link" });
  if (!google && !data.me.googleEmail) return null;
  return (
    <section className={card} aria-label={t("Google sign-in")}>
      <GoogleNote />
      <h2 className="font-display text-2xl text-ink">{t("Google sign-in")}</h2>
      {data.me.googleEmail ? (
        <p className="mt-2 text-[15px] text-ink/75">
          {t("Connected to {email}. Tap Continue with Google to sign in.", {
            email: data.me.googleEmail,
          })}
        </p>
      ) : (
        <>
          <p className="mt-2 mb-4 text-[15px] text-ink/75">
            {t("Connect your Google account to sign in with one tap.")}
          </p>
          <GoogleButton href={href} label={t("Connect Google")} />
        </>
      )}
    </section>
  );
}
