import {
  createFileRoute,
  Link,
  useNavigate,
  useRouter,
} from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { Check, DoorClosed, Loader2, Lock, MessageCircle } from "lucide-react";
import { Layout } from "@/components/site/Layout";
import {
  btnPrimary,
  btnSecondary,
  container,
} from "@/components/site/Editorial";
import {
  card,
  fieldCls,
  privateHeaders,
  privateMeta,
  useErrorText,
} from "@/components/site/AccountParts";
import {
  askAboutRoomItem,
  getRoom,
  unlockRoom,
  type RoomItem,
  type RoomView,
} from "@/lib/data/portal";
import { formatSize } from "@/lib/artwork-size";
import { formatMoney, isCurrency } from "@/lib/currency";
import { sized } from "@/lib/images";
import { STATUS_LABEL, type ArtworkStatus } from "@/lib/gallery-data";
import { langOf, translator, useLang, useT } from "@/lib/i18n";

/**
 * A private viewing room.
 *
 * Opens only to a client account the studio has added, or to someone with
 * an invitation link AND its separate access code; the studio can also
 * preview it. Everything is checked on the server on every visit — closed,
 * expired or withdrawn access ends at once. Unreleased works' photos are
 * served through links that expire within the hour. Never indexed, never
 * cached by a shared cache.
 */
export const Route = createFileRoute("/rooms/$id")({
  validateSearch: z.object({ k: z.string().max(100).optional() }),
  loaderDeps: ({ search }) => ({ k: search.k ?? "" }),
  loader: async ({ params, deps }): Promise<RoomView> =>
    getRoom({ data: { id: params.id, k: deps.k } }).catch(() => ({
      state: "locked" as const,
      hasLink: Boolean(deps.k),
      linkProblem: "",
      signedIn: false,
      lockedMinutes: 0,
    })),
  staleTime: 0,
  gcTime: 0,
  shouldReload: true,
  headers: privateHeaders,
  head: ({ matches, loaderData }) => {
    const t = translator(langOf(matches));
    const title =
      loaderData?.state === "open"
        ? loaderData.room.title
        : t("Private viewing room");
    return { meta: [{ title: `${title} | MillerArtz` }, ...privateMeta] };
  },
  component: RoomPage,
});

const KIND_LABEL: Record<string, string> = {
  preview: "Private preview",
  exhibition: "Private exhibition",
  commission: "Commission presentation",
  other: "Private room",
};

function RoomPage() {
  const view = Route.useLoaderData();
  return (
    <Layout>
      {view.state === "open" ? (
        <OpenRoom view={view} />
      ) : (
        <Locked view={view} />
      )}
    </Layout>
  );
}

function Locked({ view }: { view: Extract<RoomView, { state: "locked" }> }) {
  const t = useT();
  const errorText = useErrorText();
  const router = useRouter();
  const navigate = useNavigate();
  const { id } = Route.useParams();
  const search = Route.useSearch();
  const token = search.k ?? "";
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(
    view.lockedMinutes
      ? t("Too many tries. Please wait {n} minutes and try again.", {
          n: view.lockedMinutes,
        })
      : "",
  );

  async function unlock(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await unlockRoom({ data: { id, k: token, code } });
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
      await navigate({
        to: "/rooms/$id",
        params: { id },
        search: {},
        replace: true,
      });
      await router.invalidate();
    } catch (err) {
      setError(errorText(err, "Something went wrong — please try again."));
    } finally {
      setBusy(false);
    }
  }

  const formatCode = (v: string) => {
    const raw = v
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 8);
    return raw.length > 4 ? `${raw.slice(0, 4)}-${raw.slice(4)}` : raw;
  };

  return (
    <section className={`${container} grid place-items-center py-14 md:py-24`}>
      <div className={`${card} w-full max-w-md`}>
        {view.hasLink && !view.linkProblem ? (
          <form onSubmit={unlock}>
            <Lock size={24} className="text-gold" aria-hidden="true" />
            <h1 className="mt-4 font-display text-4xl leading-tight text-ink">
              {t("A private viewing room.")}
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-ink/75">
              {t(
                "Enter the access code the studio sent you separately from this link.",
              )}
            </p>
            <label className="mt-6 block">
              <span className="text-sm text-ink/75">{t("Access code")}</span>
              <input
                value={code}
                onChange={(e) => setCode(formatCode(e.target.value))}
                autoComplete="one-time-code"
                autoCapitalize="characters"
                spellCheck={false}
                placeholder="XXXX-XXXX"
                required
                autoFocus
                className={`${fieldCls} mt-1.5 text-center font-brand text-2xl uppercase tracking-[0.3em]`}
              />
            </label>
            {error && (
              <p role="alert" className="mt-4 text-sm text-gold">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={busy || code.replace(/-/g, "").length < 8}
              className={`${btnPrimary} mt-6 w-full justify-center disabled:opacity-60`}
            >
              {busy && <Loader2 size={16} className="animate-spin" />}{" "}
              {t("Enter the room")}
            </button>
          </form>
        ) : (
          <>
            <DoorClosed size={24} className="text-gold" aria-hidden="true" />
            <h1 className="mt-4 font-display text-4xl leading-tight text-ink">
              {t("This room is private.")}
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-ink/75">
              {view.linkProblem
                ? t(view.linkProblem)
                : view.signedIn
                  ? t(
                      "Your account doesn't have access to this room, or it isn't open right now.",
                    )
                  : t(
                      "If you've been invited, sign in to your account or open the invitation link the studio sent you.",
                    )}
            </p>
            <div className="mt-6 flex flex-wrap gap-4">
              {!view.signedIn && (
                <Link
                  to="/account"
                  search={{ next: `/rooms/${id}` }}
                  className={btnPrimary}
                >
                  {t("Sign in")}
                </Link>
              )}
              <Link to="/contact" className={btnSecondary}>
                {t("Contact the studio")}
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

function OpenRoom({ view }: { view: Extract<RoomView, { state: "open" }> }) {
  const t = useT();
  const lang = useLang();
  const closes = view.room.closesAt
    ? new Date(view.room.closesAt).toLocaleDateString(
        lang === "sw" ? "sw-TZ" : "en-GB",
        { day: "numeric", month: "long", year: "numeric" },
      )
    : "";
  return (
    <div className="pb-20">
      {view.notice && (
        <p className="bg-gold px-4 py-2 text-center text-sm font-medium text-on-gold">
          {view.notice}
        </p>
      )}
      <header className={`${container} pb-10 pt-12 md:pb-16 md:pt-20`}>
        <p className="inline-flex items-center gap-2 text-sm text-gold">
          <Lock size={14} aria-hidden="true" />{" "}
          {t(KIND_LABEL[view.room.kind] ?? "Private room")}
          {closes && (
            <span className="text-ink/65">
              · {t("Open until {date}", { date: closes })}
            </span>
          )}
        </p>
        <h1 className="mt-4 max-w-4xl font-display text-[2.75rem] leading-[1.02] text-ink md:text-7xl">
          {view.room.title}
        </h1>
        {view.room.intro && (
          <p className="mt-6 max-w-2xl whitespace-pre-wrap text-lg leading-relaxed text-ink/75">
            {view.room.intro}
          </p>
        )}
        <p className="mt-6 text-sm text-ink/60">
          {t("Shared with you privately. Please don't forward this page.")}
        </p>
      </header>

      {view.items.length === 0 ? (
        <p className={`${container} text-ink/75`}>
          {t("The works for this room are still being hung. Come back soon.")}
        </p>
      ) : (
        <ol className={`${container} space-y-20 md:space-y-28`}>
          {view.items.map((item, i) => (
            <RoomWork
              key={item.id}
              item={item}
              index={i}
              roomId={view.room.id}
              signedIn={view.via === "account"}
              studio={view.via === "studio"}
            />
          ))}
        </ol>
      )}
    </div>
  );
}

function RoomWork({
  item,
  index,
  roomId,
  signedIn,
  studio,
}: {
  item: RoomItem;
  index: number;
  roomId: string;
  signedIn: boolean;
  studio: boolean;
}) {
  const t = useT();
  const errorText = useErrorText();
  const [asking, setAsking] = useState(false);
  const [f, setF] = useState({ name: "", contact: "", message: "" });
  const [state, setState] = useState<"" | "sending" | "sent">("");
  const [error, setError] = useState("");
  const size = formatSize(item.widthCm, item.heightCm, {
    cm: t("cm"),
    in: t("in"),
  });
  const status =
    item.status && item.status in STATUS_LABEL
      ? t(STATUS_LABEL[item.status as ArtworkStatus])
      : "";

  async function ask(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    setError("");
    try {
      await askAboutRoomItem({ data: { roomId, itemId: item.id, ...f } });
      setState("sent");
    } catch (err) {
      setState("");
      setError(errorText(err, "Couldn't send — please try again."));
    }
  }

  return (
    <li
      className={`grid items-center gap-8 md:gap-14 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] ${index % 2 ? "lg:[&>*:first-child]:order-2" : ""}`}
    >
      <div className="flex items-center justify-center rounded-3xl bg-paper p-[5%]">
        {item.image ? (
          <img
            src={sized(item.image, 1400)}
            alt={item.title}
            loading={index < 2 ? "eager" : "lazy"}
            draggable={false}
            onContextMenu={(e) => e.preventDefault()}
            className="max-h-[78vh] w-auto max-w-full object-contain shadow-[0_18px_40px_rgba(0,0,0,0.18)]"
          />
        ) : (
          <span className="block aspect-[4/5] w-full" />
        )}
      </div>
      <div>
        <p className="text-sm text-ink/60">
          {String(index + 1).padStart(2, "0")}
        </p>
        <h2 className="mt-2 font-display text-4xl italic leading-tight text-ink md:text-5xl">
          {item.title}
        </h2>
        <p className="mt-3 text-[15px] leading-relaxed text-ink/80">
          {[item.year, item.medium ? t(item.medium) : "", size]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <p className="mt-2 text-lg text-ink">
          {item.price != null
            ? formatMoney(
                item.price,
                isCurrency(item.currency) ? item.currency : "TZS",
              )
            : status}
        </p>
        {item.note && (
          <p className="mt-5 whitespace-pre-wrap text-[15px] leading-relaxed text-ink/80">
            {item.note}
          </p>
        )}

        {!studio &&
          (state === "sent" ? (
            <p className="mt-6 inline-flex items-center gap-2 text-[15px] text-ink">
              <Check size={16} className="text-gold" />{" "}
              {t("Sent. The studio will be in touch.")}
            </p>
          ) : asking ? (
            <form onSubmit={ask} className="mt-6 space-y-3">
              {!signedIn && (
                <>
                  <input
                    value={f.name}
                    onChange={(e) => setF({ ...f, name: e.target.value })}
                    placeholder={t("Your name")}
                    aria-label={t("Your name")}
                    autoComplete="name"
                    className={fieldCls}
                  />
                  <input
                    value={f.contact}
                    onChange={(e) => setF({ ...f, contact: e.target.value })}
                    placeholder={t("Phone or email for the reply")}
                    aria-label={t("Phone or email for the reply")}
                    required
                    className={fieldCls}
                  />
                </>
              )}
              <textarea
                rows={3}
                value={f.message}
                onChange={(e) => setF({ ...f, message: e.target.value })}
                placeholder={t("Your question (optional)")}
                aria-label={t("Your question (optional)")}
                className={`${fieldCls} resize-y`}
              />
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="submit"
                  disabled={state === "sending"}
                  className={`${btnPrimary} disabled:opacity-60`}
                >
                  {state === "sending" && (
                    <Loader2 size={16} className="animate-spin" />
                  )}{" "}
                  {t("Send to the studio")}
                </button>
                <button
                  type="button"
                  onClick={() => setAsking(false)}
                  className="text-sm text-ink/75 hover:text-ink"
                >
                  {t("Cancel")}
                </button>
              </div>
              {error && (
                <p role="alert" className="text-sm text-gold">
                  {error}
                </p>
              )}
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setAsking(true)}
              className={`${btnSecondary} mt-6`}
            >
              <MessageCircle size={16} /> {t("Ask about this work")}
            </button>
          ))}
      </div>
    </li>
  );
}
