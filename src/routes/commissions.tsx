import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { z } from "zod";
import { ArrowLeft, ArrowRight, Check, MessageCircle } from "lucide-react";
import { Layout } from "@/components/site/Layout";
import {
  btnPrimary,
  container,
  StepsList,
  textLink,
} from "@/components/site/Editorial";
import { useCurrency } from "@/components/site/CurrencyProvider";
import {
  commissionSteps,
  fromArtworkRow,
  type Artwork,
} from "@/lib/gallery-data";
import { listArtworks } from "@/lib/data/artworks";
import { getSiteSettings } from "@/lib/data/site-settings";
import { submitInquiry } from "@/lib/data/inquiries";
import { sized, srcSetFor } from "@/lib/images";
import { canonical, seoMeta } from "@/lib/seo";
import { langOf, translator, useT } from "@/lib/i18n";

/**
 * Commissions.
 *
 * A guided request rather than one long form: pick what you'd like made,
 * answer only the questions that apply to it, choose a budget and a
 * timeframe, leave a way to reply, check it, send. Every choice is a tap;
 * typing is kept to the description and contact details.
 *
 * The request lands in the same Studio inbox as the Contact page (the same
 * server function, the same email alert), so nothing about how enquiries
 * are handled changes. Reference photographs aren't uploaded here — after
 * sending, the visitor is offered WhatsApp with their request already
 * written, which is where the studio receives photos today.
 *
 * Nothing on this page is a price. A quotation follows from the studio.
 */
const searchSchema = z.object({
  type: z.string().max(40).optional(),
});

export const Route = createFileRoute("/commissions")({
  validateSearch: searchSchema,
  loader: async () => {
    const [rows, settings] = await Promise.all([
      listArtworks(),
      getSiteSettings(),
    ]);
    return { artworks: rows.map(fromArtworkRow), settings };
  },
  head: ({ matches }) => {
    const lang = langOf(matches);
    const t = translator(lang);
    return {
      meta: seoMeta(
        t("Commission Artwork — Portraits, Paintings & Murals | MillerArtz"),
        t(
          "Commission a portrait, wildlife painting or mural from Tanzanian artist Miller S.K. in Arusha. Describe your idea in a few steps; a quotation follows within a few days.",
        ),
        "/commissions",
        undefined,
        lang,
      ),
      links: [canonical("/commissions", lang)],
    };
  },
  component: Commissions,
});

type Kind = "painting" | "mural" | "discipline" | "other";
interface CommissionType {
  key: string;
  label: string;
  kind: Kind;
  /** What the studio reads in the Style column of the inbox. */
  style: string;
}

const TYPES: CommissionType[] = [
  { key: "portrait", label: "Portrait", kind: "painting", style: "Portraits" },
  {
    key: "wildlife",
    label: "Wildlife artwork",
    kind: "painting",
    style: "Wildlife",
  },
  {
    key: "painting",
    label: "Custom painting",
    kind: "painting",
    style: "Paintings",
  },
  {
    key: "mural-home",
    label: "Residential mural",
    kind: "mural",
    style: "Mural",
  },
  {
    key: "mural-business",
    label: "Commercial mural",
    kind: "mural",
    style: "Mural",
  },
  {
    key: "mural-lodge",
    label: "Hospitality & lodge mural",
    kind: "mural",
    style: "Mural",
  },
  { key: "music", label: "Music", kind: "discipline", style: "Music" },
  { key: "dance", label: "Dance", kind: "discipline", style: "Dance" },
  {
    key: "sculpture",
    label: "Sculpture",
    kind: "discipline",
    style: "Sculpting",
  },
  {
    key: "acrobatics",
    label: "Acrobatics",
    kind: "discipline",
    style: "Acrobatics",
  },
  {
    key: "other",
    label: "Something else",
    kind: "other",
    style: "Not sure yet",
  },
];

const SIZE_CHOICES = [
  "A4 or smaller",
  "Up to 50 cm",
  "50 – 90 cm",
  "Larger than 90 cm",
  "Not sure yet",
];
const MEDIUM_CHOICES = [
  "Charcoal & graphite",
  "Acrylic",
  "Oil",
  "Your recommendation",
];
const WALL_SETTING = ["Indoor wall", "Outdoor wall"];
const TIMELINES = [
  "Flexible",
  "Within a month",
  "Within 2 weeks",
  "Specific deadline",
];
const STEPS = ["What", "Details", "Budget & time", "Your details"] as const;

/** Old Contact-page type names still land on the right choice. */
function typeFromSearch(type?: string) {
  if (!type) return null;
  const v = type.toLowerCase();
  return (
    TYPES.find((x) => x.key === v) ??
    (v.includes("portrait")
      ? TYPES[0]
      : v.includes("wildlife")
        ? TYPES[1]
        : v.includes("mural")
          ? TYPES[3]
          : null) ??
    TYPES.find((x) => x.style.toLowerCase() === v) ??
    null
  );
}

function Commissions() {
  const t = useT();
  const search = Route.useSearch();
  const { artworks, settings } = Route.useLoaderData();
  const { budgets, currency } = useCurrency();
  const formTop = useRef<HTMLDivElement>(null);

  const [step, setStep] = useState(0);
  const [type, setType] = useState<CommissionType | null>(() =>
    typeFromSearch(search.type),
  );
  const [d, setD] = useState({
    description: "",
    size: "",
    medium: "",
    wallSetting: "",
    wallWidth: "",
    wallHeight: "",
    location: "",
    date: "",
    budget: "",
    timeline: "",
    deadline: "",
    fullName: "",
    email: "",
    phone: "",
  });
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const set = (k: keyof typeof d, v: string) => setD((x) => ({ ...x, [k]: v }));

  // Real pieces to show what each kind of commission looks like.
  const example = (cat: Artwork["category"]) =>
    artworks.find((a) => a.category === cat);
  const examples = [
    { label: "Portraits", art: example("portraits"), type: "portrait" },
    { label: "Wildlife", art: example("wildlife"), type: "wildlife" },
    {
      label: "Murals",
      art:
        artworks.find((a) => a.category === "mural" && a.beforeImage) ??
        example("mural"),
      type: "mural-home",
    },
  ].filter((x) => x.art);

  const goTo = (n: number) => {
    setStep(n);
    setError("");
    requestAnimationFrame(() =>
      formTop.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };

  const budgetText = () =>
    !d.budget
      ? ""
      : currency !== "TZS" && d.budget !== "Let's discuss"
        ? `${d.budget} (client viewing prices in ${currency})`
        : d.budget;

  /** What the studio reads — kept in English, like the Contact page. */
  const summary = useMemo(() => {
    if (!type) return [] as [string, string][];
    const rows: [string, string][] = [["Commission", type.label]];
    if (type.kind === "painting") {
      if (d.size) rows.push(["Size", d.size]);
      if (d.medium) rows.push(["Medium", d.medium]);
    }
    if (type.kind === "mural") {
      if (d.wallSetting) rows.push(["Wall", d.wallSetting]);
      if (d.wallWidth || d.wallHeight)
        rows.push([
          "Wall size (m)",
          `${d.wallWidth || "?"} × ${d.wallHeight || "?"}`,
        ]);
    }
    if ((type.kind === "mural" || type.kind === "discipline") && d.location)
      rows.push(["Location", d.location]);
    if (type.kind === "discipline" && d.date) rows.push(["Date", d.date]);
    if (d.budget) rows.push(["Budget", budgetText()]);
    if (d.timeline)
      rows.push([
        "Timeline",
        d.timeline === "Specific deadline" && d.deadline
          ? `By ${d.deadline}`
          : d.timeline,
      ]);
    return rows;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, d, currency]);

  const message = () =>
    [
      summary.map(([k, v]) => `${k}: ${v}`).join("\n"),
      "",
      d.description.trim(),
    ].join("\n");

  const canNext = [
    Boolean(type),
    d.description.trim().length >= 10,
    true,
    d.fullName.trim().length > 1 &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim()),
  ];

  async function send() {
    if (!type) return;
    setStatus("sending");
    setError("");
    try {
      await submitInquiry({
        data: {
          fullName: d.fullName,
          email: d.email,
          phone: d.phone,
          style: type.style,
          budget: budgetText(),
          timeline:
            d.timeline === "Specific deadline" && d.deadline
              ? `By ${d.deadline}`
              : d.timeline,
          subject: `Commission request — ${type.label}`,
          message: message(),
        },
      });
      setStatus("sent");
    } catch (err) {
      setStatus("idle");
      setError(
        err instanceof Error
          ? err.message
          : t("Couldn't reach the studio inbox — please use WhatsApp instead."),
      );
    }
  }

  const whatsappHref = () =>
    `https://wa.me/${settings.whatsapp_number}?text=${encodeURIComponent(
      `${t(
        "Hello MillerArtz,\n\nMy name is {name} and I'd like to inquire about: {subject}.",
        {
          name: d.fullName || "...",
          subject: type ? t(type.label) : t("an artwork"),
        },
      )}\n\n${message()}\n\n${t("I'll send reference photos here.")}`,
    )}`;

  const tile = (on: boolean) =>
    `flex min-h-[3.25rem] items-center justify-between gap-3 border px-4 py-3 text-left text-[15px] transition-colors ${
      on
        ? "border-gold bg-gold/[0.07] text-ink"
        : "border-ink/20 text-ink/85 hover:border-ink"
    }`;
  const chip = (on: boolean) =>
    `border px-3.5 py-2 text-sm transition-colors ${on ? "border-ink bg-ink text-canvas" : "border-ink/25 text-ink/85 hover:border-ink"}`;
  const input =
    "w-full border-b border-ink/35 bg-transparent py-2.5 text-[16px] text-ink placeholder:text-ink/70 focus:border-ink focus:outline-none";

  return (
    <Layout>
      {/* ── Opening ─────────────────────────────────────────────────── */}
      <section
        className={`${container} grid gap-10 pb-12 pt-10 md:pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-end lg:gap-16`}
      >
        <div className="max-w-xl">
          <p className="text-sm text-ink/70">{t("Commissions")}</p>
          <h1 className="mt-3 font-display text-[2.75rem] leading-[1.02] text-ink md:text-7xl">
            {t("Made for you, by hand.")}
          </h1>
          <p className="mt-6 text-lg leading-relaxed text-ink/80">
            {t(
              "Portraits, wildlife, paintings for a particular room, and murals painted on site. Tell me what you have in mind — it takes a few minutes — and a quotation and timeline follow within a few days.",
            )}
          </p>
          <a href="#request" className={`${btnPrimary} mt-8`}>
            {t("Start your request")}
            <ArrowRight size={16} />
          </a>
        </div>
        {examples.length > 0 && (
          <ul className="grid grid-cols-3 gap-3 md:gap-5">
            {examples.map((x) => (
              <li key={x.label}>
                <button
                  type="button"
                  onClick={() => {
                    setType(TYPES.find((tp) => tp.key === x.type) ?? null);
                    goTo(1);
                  }}
                  className="group block w-full text-left"
                >
                  <span className="flex aspect-[3/4] items-center justify-center bg-paper p-[6%]">
                    <img
                      src={sized(x.art!.image, 480)}
                      srcSet={srcSetFor(x.art!.image, [320, 480, 640])}
                      sizes="(min-width: 1024px) 15vw, 30vw"
                      alt={t(x.art!.title)}
                      className="h-full w-full object-contain"
                    />
                  </span>
                  <span className="mt-2 block font-display text-xl text-ink group-hover:text-gold">
                    {t(x.label)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ── The request ─────────────────────────────────────────────── */}
      <section
        id="request"
        className="scroll-mt-20 border-y border-ink/15 bg-paper"
      >
        <div
          ref={formTop}
          className={`${container} grid scroll-mt-24 gap-10 py-12 md:py-16 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16`}
        >
          {/* Progress: where you are, and what's left. */}
          <ol
            className="flex gap-4 overflow-x-auto text-sm lg:block lg:space-y-4"
            aria-label={t("Steps")}
          >
            {STEPS.map((label, i) => (
              <li key={label} className="shrink-0">
                <button
                  type="button"
                  disabled={i > step || status === "sent"}
                  onClick={() => goTo(i)}
                  aria-current={i === step ? "step" : undefined}
                  className={`flex items-center gap-3 ${i === step ? "text-ink" : i < step ? "text-ink/75 hover:text-ink" : "text-ink/70"}`}
                >
                  <span
                    className={`flex h-7 w-7 items-center justify-center border text-xs ${
                      i < step || status === "sent"
                        ? "border-gold bg-gold text-on-gold"
                        : i === step
                          ? "border-ink"
                          : "border-ink/30"
                    }`}
                  >
                    {i < step || status === "sent" ? (
                      <Check size={14} />
                    ) : (
                      i + 1
                    )}
                  </span>
                  {t(label)}
                </button>
              </li>
            ))}
          </ol>

          <div className="max-w-2xl">
            {status === "sent" ? (
              <div role="status">
                <h2 className="font-display text-5xl text-ink">
                  {t("Thank you — your request is with the studio.")}
                </h2>
                <p className="mt-4 text-lg leading-relaxed text-ink/80">
                  {t(
                    "You'll hear back by email within a few days with questions or a quotation. If you have reference photos or pictures of the wall, send them on WhatsApp — your request is already written there.",
                  )}
                </p>
                <div className="mt-8 flex flex-wrap gap-4">
                  {settings.whatsapp_number && (
                    <a
                      href={whatsappHref()}
                      target="_blank"
                      rel="noopener"
                      className={btnPrimary}
                    >
                      <MessageCircle size={16} /> {t("Send photos on WhatsApp")}
                    </a>
                  )}
                  <Link
                    to="/gallery"
                    className={`${textLink} self-center text-ink`}
                  >
                    {t("Keep exploring the gallery")}
                  </Link>
                </div>
              </div>
            ) : (
              <>
                {step === 0 && (
                  <fieldset>
                    <legend className="font-display text-4xl text-ink md:text-5xl">
                      {t("What would you like made?")}
                    </legend>
                    <div className="mt-8 grid gap-2.5 sm:grid-cols-2">
                      {TYPES.map((tp) => (
                        <button
                          key={tp.key}
                          type="button"
                          aria-pressed={type?.key === tp.key}
                          onClick={() => {
                            setType(tp);
                            goTo(1);
                          }}
                          className={tile(type?.key === tp.key)}
                        >
                          {t(tp.label)}
                          {type?.key === tp.key ? (
                            <Check size={16} className="text-gold" />
                          ) : (
                            <ArrowRight size={15} className="text-ink/70" />
                          )}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                )}

                {step === 1 && type && (
                  <div className="space-y-9">
                    <h2 className="font-display text-4xl text-ink md:text-5xl">
                      {t(type.label)}
                    </h2>
                    <label className="block">
                      <span className="text-sm text-ink/75">
                        {t(
                          type.kind === "mural"
                            ? "Describe the wall and what you'd like on it"
                            : type.kind === "discipline"
                              ? "Describe the event or project"
                              : "Describe the piece — who or what, and where it will hang",
                        )}
                      </span>
                      <textarea
                        rows={5}
                        value={d.description}
                        onChange={(e) => set("description", e.target.value)}
                        maxLength={3000}
                        className={`${input} mt-2 resize-y`}
                        placeholder={t("A few sentences is plenty.")}
                      />
                    </label>

                    {type.kind === "painting" && (
                      <>
                        <fieldset>
                          <legend className="mb-3 text-sm text-ink/75">
                            {t("Size")}
                          </legend>
                          <div className="flex flex-wrap gap-2">
                            {SIZE_CHOICES.map((c) => (
                              <button
                                key={c}
                                type="button"
                                aria-pressed={d.size === c}
                                onClick={() =>
                                  set("size", d.size === c ? "" : c)
                                }
                                className={chip(d.size === c)}
                              >
                                {t(c)}
                              </button>
                            ))}
                          </div>
                        </fieldset>
                        <fieldset>
                          <legend className="mb-3 text-sm text-ink/75">
                            {t("Medium")}
                          </legend>
                          <div className="flex flex-wrap gap-2">
                            {MEDIUM_CHOICES.map((c) => (
                              <button
                                key={c}
                                type="button"
                                aria-pressed={d.medium === c}
                                onClick={() =>
                                  set("medium", d.medium === c ? "" : c)
                                }
                                className={chip(d.medium === c)}
                              >
                                {t(c)}
                              </button>
                            ))}
                          </div>
                        </fieldset>
                      </>
                    )}

                    {type.kind === "mural" && (
                      <>
                        <fieldset>
                          <legend className="mb-3 text-sm text-ink/75">
                            {t("Where is the wall?")}
                          </legend>
                          <div className="flex flex-wrap gap-2">
                            {WALL_SETTING.map((c) => (
                              <button
                                key={c}
                                type="button"
                                aria-pressed={d.wallSetting === c}
                                onClick={() =>
                                  set(
                                    "wallSetting",
                                    d.wallSetting === c ? "" : c,
                                  )
                                }
                                className={chip(d.wallSetting === c)}
                              >
                                {t(c)}
                              </button>
                            ))}
                          </div>
                        </fieldset>
                        <fieldset>
                          <legend className="mb-1 text-sm text-ink/75">
                            {t(
                              "Approximate wall size, in metres (leave blank if you haven't measured)",
                            )}
                          </legend>
                          <div className="flex items-end gap-4">
                            <label className="block w-28">
                              <span className="sr-only">{t("Width")}</span>
                              <input
                                inputMode="decimal"
                                value={d.wallWidth}
                                onChange={(e) =>
                                  set(
                                    "wallWidth",
                                    e.target.value
                                      .replace(/[^\d.,]/g, "")
                                      .slice(0, 6),
                                  )
                                }
                                placeholder={t("Width")}
                                className={input}
                              />
                            </label>
                            <span className="pb-3 text-ink/70">×</span>
                            <label className="block w-28">
                              <span className="sr-only">{t("Height")}</span>
                              <input
                                inputMode="decimal"
                                value={d.wallHeight}
                                onChange={(e) =>
                                  set(
                                    "wallHeight",
                                    e.target.value
                                      .replace(/[^\d.,]/g, "")
                                      .slice(0, 6),
                                  )
                                }
                                placeholder={t("Height")}
                                className={input}
                              />
                            </label>
                          </div>
                        </fieldset>
                      </>
                    )}

                    {(type.kind === "mural" || type.kind === "discipline") && (
                      <label className="block max-w-md">
                        <span className="text-sm text-ink/75">
                          {t("Location (town or city)")}
                        </span>
                        <input
                          value={d.location}
                          onChange={(e) =>
                            set("location", e.target.value.slice(0, 120))
                          }
                          className={`${input} mt-1`}
                        />
                      </label>
                    )}
                    {type.kind === "discipline" && (
                      <label className="block max-w-xs">
                        <span className="text-sm text-ink/75">
                          {t("Date, if there is one")}
                        </span>
                        <input
                          type="date"
                          value={d.date}
                          onChange={(e) => set("date", e.target.value)}
                          className={`${input} mt-1`}
                        />
                      </label>
                    )}
                    <p className="text-sm text-ink/70">
                      {t(
                        "Reference photos? You'll be able to send them on WhatsApp right after this request.",
                      )}
                    </p>
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-9">
                    <h2 className="font-display text-4xl text-ink md:text-5xl">
                      {t("Budget and timing")}
                    </h2>
                    <fieldset>
                      <legend className="mb-3 text-sm text-ink/75">
                        {t("Budget range")}
                      </legend>
                      <div className="flex flex-wrap gap-2">
                        {budgets().map((b) => (
                          <button
                            key={b.value}
                            type="button"
                            aria-pressed={d.budget === b.value}
                            onClick={() =>
                              set("budget", d.budget === b.value ? "" : b.value)
                            }
                            className={chip(d.budget === b.value)}
                          >
                            {b.label
                              .replace(/\bUnder\b/g, t("Under"))
                              .replace(/\bOver\b/g, t("Over"))
                              .replace("Let's discuss", t("Let's discuss"))}
                          </button>
                        ))}
                      </div>
                    </fieldset>
                    <fieldset>
                      <legend className="mb-3 text-sm text-ink/75">
                        {t("Timeline")}
                      </legend>
                      <div className="flex flex-wrap gap-2">
                        {TIMELINES.map((c) => (
                          <button
                            key={c}
                            type="button"
                            aria-pressed={d.timeline === c}
                            onClick={() =>
                              set("timeline", d.timeline === c ? "" : c)
                            }
                            className={chip(d.timeline === c)}
                          >
                            {t(c)}
                          </button>
                        ))}
                      </div>
                      {d.timeline === "Specific deadline" && (
                        <label className="mt-4 block max-w-xs">
                          <span className="text-sm text-ink/75">
                            {t("Needed by")}
                          </span>
                          <input
                            type="date"
                            value={d.deadline}
                            onChange={(e) => set("deadline", e.target.value)}
                            className={`${input} mt-1`}
                          />
                        </label>
                      )}
                    </fieldset>
                    <p className="text-sm text-ink/70">
                      {t(
                        "Both are optional — they help the quotation, they don't bind you to anything.",
                      )}
                    </p>
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-8">
                    <h2 className="font-display text-4xl text-ink md:text-5xl">
                      {t("Where should the reply go?")}
                    </h2>
                    <div className="grid gap-6 sm:grid-cols-2">
                      <label className="block">
                        <span className="text-sm text-ink/75">
                          {t("Full Name")} *
                        </span>
                        <input
                          autoComplete="name"
                          value={d.fullName}
                          onChange={(e) =>
                            set("fullName", e.target.value.slice(0, 120))
                          }
                          className={`${input} mt-1`}
                        />
                      </label>
                      <label className="block">
                        <span className="text-sm text-ink/75">
                          {t("Email")} *
                        </span>
                        <input
                          type="email"
                          autoComplete="email"
                          value={d.email}
                          onChange={(e) =>
                            set("email", e.target.value.slice(0, 255))
                          }
                          className={`${input} mt-1`}
                        />
                      </label>
                      <label className="block sm:col-span-2 sm:max-w-sm">
                        <span className="text-sm text-ink/75">
                          {t("Phone or WhatsApp (optional)")}
                        </span>
                        <input
                          type="tel"
                          autoComplete="tel"
                          value={d.phone}
                          onChange={(e) =>
                            set("phone", e.target.value.slice(0, 40))
                          }
                          className={`${input} mt-1`}
                        />
                      </label>
                    </div>
                    {/* Review before sending. */}
                    <div className="border-t border-ink/15 pt-6">
                      <p className="text-sm text-ink/70">{t("Your request")}</p>
                      <dl className="mt-3 divide-y divide-ink/12 border-y border-ink/12 text-[15px]">
                        {summary.map(([k, v]) => (
                          <div
                            key={k}
                            className="flex justify-between gap-6 py-2.5"
                          >
                            <dt className="text-ink/70">{t(k)}</dt>
                            <dd className="text-right text-ink">{t(v)}</dd>
                          </div>
                        ))}
                      </dl>
                      <p className="mt-3 line-clamp-4 whitespace-pre-line text-[15px] text-ink/80">
                        {d.description}
                      </p>
                    </div>
                  </div>
                )}

                {error && (
                  <div
                    role="alert"
                    className="mt-8 border-l-2 border-gold pl-4 text-[15px] text-ink"
                  >
                    <p>{error}</p>
                    {type && settings.whatsapp_number && (
                      <a
                        href={whatsappHref()}
                        target="_blank"
                        rel="noopener"
                        className={`${textLink} mt-2 text-gold`}
                      >
                        {t("Send it on WhatsApp instead")}
                      </a>
                    )}
                  </div>
                )}

                {step > 0 && (
                  <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-ink/15 pt-6">
                    <button
                      type="button"
                      onClick={() => goTo(step - 1)}
                      className="inline-flex items-center gap-2 text-[15px] text-ink/80 hover:text-ink"
                    >
                      <ArrowLeft size={16} /> {t("Back")}
                    </button>
                    {step < 3 ? (
                      <button
                        type="button"
                        disabled={!canNext[step]}
                        onClick={() => goTo(step + 1)}
                        className={`${btnPrimary} disabled:cursor-not-allowed disabled:opacity-50`}
                      >
                        {t("Continue")} <ArrowRight size={16} />
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canNext[3] || status === "sending"}
                        onClick={send}
                        className={`${btnPrimary} disabled:cursor-not-allowed disabled:opacity-50`}
                      >
                        {status === "sending"
                          ? t("Sending…")
                          : t("Send request")}
                      </button>
                    )}
                  </div>
                )}
                {step === 1 && !canNext[1] && (
                  <p className="mt-3 text-right text-sm text-ink/70">
                    {t(
                      "A short description (a sentence or two) lets you continue.",
                    )}
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      {/* ── How it works ───────────────────────────────────────────── */}
      <section
        className={`${container} grid gap-10 py-14 md:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-20`}
      >
        <div>
          <h2 className="font-display text-[2.1rem] leading-tight text-ink md:text-5xl">
            {t("How a commission works")}
          </h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-ink/75">
            {t("Questions about prices, payment or delivery?")}{" "}
            <Link
              to="/faq"
              className="underline underline-offset-4 hover:text-gold"
            >
              {t("Read the FAQ")}
            </Link>
          </p>
        </div>
        <StepsList steps={commissionSteps} />
      </section>
    </Layout>
  );
}
