import { createFileRoute, Link } from "@tanstack/react-router";
import { RotateCcw } from "lucide-react";
import { Layout } from "@/components/site/Layout";
import { container, PageHeader, textLink } from "@/components/site/Editorial";
import {
  Card,
  CardTitle,
  Chips,
  CurrencyChips,
  EaselbookCta,
  isSmallUnit,
  Line,
  money,
  quoteRound,
  ShareQuote,
  SliderField,
  useDefaultCalcCurrency,
  useStoredState,
} from "@/components/site/PriceTools";
import { currencyInfo, type CurrencyCode } from "@/lib/currency";
import { canonical, faqGraph, jsonLd, seoMeta, SITE_URL } from "@/lib/seo";
import { langOf, translator, useT } from "@/lib/i18n";

const PATH = "/tools/commission-price-calculator";

export const Route = createFileRoute("/tools_/commission-price-calculator")({
  head: ({ matches }) => {
    const lang = langOf(matches);
    const t = translator(lang);
    const title = t(
      "Commission Price Calculator for Artists — Free | MillerArtz",
    );
    const description = t(
      "Work out what to charge for a painting or art commission: time, materials, extras, profit, rush fee and deposit. Free calculator for artists, in shillings, dollars and more.",
    );
    return {
      meta: [
        {
          name: "keywords",
          content: t(
            "commission price calculator, art commission calculator, how to price a commission, how much to charge for a painting, art pricing calculator, painting price calculator, portrait commission price, artist hourly rate, pricing artwork, art commission prices Tanzania",
          ),
        },
        ...seoMeta(title, description, PATH, undefined, lang),
      ],
      links: [canonical(PATH, lang)],
      scripts: [
        jsonLd({
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: t("Commission price calculator"),
          url: `${SITE_URL}${PATH}`,
          applicationCategory: "BusinessApplication",
          operatingSystem: "Any",
          isAccessibleForFree: true,
          offers: { "@type": "Offer", price: "0", priceCurrency: "TZS" },
          description,
          publisher: { "@id": `${SITE_URL}/#studio` },
        }),
        jsonLd(faqGraph(faqs.map((f) => ({ q: t(f.q), a: t(f.a) })))),
      ],
    };
  },
  component: CommissionCalculator,
});

/** Example rates per currency, so the sliders start somewhere sensible. */
const EXAMPLES: Record<
  string,
  { rate: number; materials: number; extras: number }
> = {
  TZS: { rate: 10_000, materials: 80_000, extras: 20_000 },
  KES: { rate: 500, materials: 4_000, extras: 1_000 },
  UGX: { rate: 15_000, materials: 120_000, extras: 30_000 },
  RWF: { rate: 5_000, materials: 40_000, extras: 10_000 },
  USD: { rate: 25, materials: 60, extras: 15 },
  EUR: { rate: 25, materials: 55, extras: 15 },
  GBP: { rate: 20, materials: 50, extras: 12 },
  ZAR: { rate: 300, materials: 1_000, extras: 250 },
};

type State = {
  currency: CurrencyCode;
  unit: "cm" | "in";
  width: number;
  height: number;
  hours: number;
  rate: number;
  materials: number;
  extras: number;
  margin: number;
  rush: number;
  deposit: number;
};

const START: State = {
  currency: "TZS",
  unit: "cm",
  width: 50,
  height: 70,
  hours: 30,
  ...EXAMPLES.TZS,
  margin: 30,
  rush: 0,
  deposit: 50,
};

const faqs = [
  {
    q: "How is the price worked out?",
    a: "Your time (hours × your hourly rate) plus materials plus extras such as varnish, framing, packing and delivery gives your cost. Your profit margin goes on top, then any rush fee. The result is rounded up to a price you can say out loud.",
  },
  {
    q: "What hourly rate should I use?",
    a: "Start from what you need to earn in a month divided by the hours you actually spend making art. Raise it as your skill, demand and waiting list grow. Many artists start lower and review their rate every few months.",
  },
  {
    q: "Why show the price per square centimetre?",
    a: "It keeps your prices consistent. If two paintings of different sizes come out at very different prices per square centimetre, one of them is probably under- or over-priced.",
  },
  {
    q: "Is my information saved?",
    a: "Only in your own browser, so your rates are there next time. Nothing is sent to MillerArtz.",
  },
];

function CommissionCalculator() {
  const t = useT();
  const fallback = useDefaultCalcCurrency();
  const [s, patch] = useStoredState<State>("mz-calc-commission", {
    ...START,
    currency: fallback,
    ...(EXAMPLES[fallback] ?? EXAMPLES.TZS),
  });
  const small = isSmallUnit(s.currency);
  const ex = EXAMPLES[s.currency] ?? EXAMPLES.TZS;

  const labour = s.hours * s.rate;
  const cost = labour + s.materials + s.extras;
  const profit = cost * (s.margin / 100);
  const beforeRush = cost + profit;
  const rushFee = beforeRush * (s.rush / 100);
  const price = quoteRound(beforeRush + rushFee);
  const depositAmt = quoteRound(price * (s.deposit / 100));
  const balance = Math.max(0, price - depositAmt);
  const area = s.width * s.height;
  const perArea = area > 0 ? price / area : 0;
  const unitSq = s.unit === "cm" ? "cm²" : "in²";
  const m = (n: number) => money(n, s.currency);
  const sym = currencyInfo(s.currency).symbol;

  const quote = [
    t("Commission quote"),
    `${s.width} × ${s.height} ${s.unit}`,
    `${t("Price")}: ${m(price)}`,
    `${t("Deposit to start")} (${s.deposit}%): ${m(depositAmt)}`,
    `${t("Balance on completion")}: ${m(balance)}`,
  ].join("\n");

  return (
    <Layout>
      <PageHeader
        trail={
          <>
            <Link to="/tools" className="hover:text-gold">
              {t("Tools for artists")}
            </Link>{" "}
            / {t("Commission price calculator")}
          </>
        }
        title={t("Commission price calculator")}
        intro={t(
          "What should you charge for a painting or a commission? Put in your time, materials and the profit you want, and get a price you can quote — with the deposit worked out.",
        )}
      />

      <div
        className={`${container} grid gap-6 pb-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-start`}
      >
        <div className="space-y-6">
          <Card className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle n={1}>{t("The piece")}</CardTitle>
              <button
                type="button"
                onClick={() => patch({ ...START, currency: s.currency, ...ex })}
                className="inline-flex items-center gap-1.5 text-sm text-ink/60 hover:text-gold"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t("Reset to the example")}
              </button>
            </div>
            <CurrencyChips
              value={s.currency}
              onChange={(c) =>
                patch({ currency: c, ...(EXAMPLES[c] ?? EXAMPLES.TZS) })
              }
            />
            <Chips
              label={t("Measured in")}
              value={s.unit}
              onChange={(u) => patch({ unit: u })}
              options={[
                { value: "cm", label: t("Centimetres") },
                { value: "in", label: t("Inches") },
              ]}
            />
            <div className="grid gap-6 sm:grid-cols-2">
              <SliderField
                label={t("Width")}
                value={s.width}
                onChange={(v) => patch({ width: v })}
                max={s.unit === "cm" ? 200 : 80}
                suffix={s.unit}
              />
              <SliderField
                label={t("Height")}
                value={s.height}
                onChange={(v) => patch({ height: v })}
                max={s.unit === "cm" ? 200 : 80}
                suffix={s.unit}
              />
            </div>
          </Card>

          <Card className="space-y-6">
            <CardTitle n={2}>{t("Your time and costs")}</CardTitle>
            <SliderField
              label={t("Hours to make it")}
              hint={t("Sketching, painting, revisions and finishing")}
              value={s.hours}
              onChange={(v) => patch({ hours: v })}
              max={200}
              suffix={t("hrs")}
            />
            <SliderField
              label={t("Your hourly rate")}
              value={s.rate}
              onChange={(v) => patch({ rate: v })}
              max={ex.rate * 6}
              step={small ? 1 : ex.rate / 20}
              prefix={sym}
            />
            <SliderField
              label={t("Materials")}
              hint={t("Canvas or paper, paint, brushes used up")}
              value={s.materials}
              onChange={(v) => patch({ materials: v })}
              max={ex.materials * 8}
              step={small ? 1 : ex.materials / 40}
              prefix={sym}
            />
            <SliderField
              label={t("Extras")}
              hint={t(
                "Varnish, framing, packing, delivery, printing references",
              )}
              value={s.extras}
              onChange={(v) => patch({ extras: v })}
              max={ex.extras * 15}
              step={small ? 1 : ex.extras / 20}
              prefix={sym}
            />
          </Card>

          <Card className="space-y-6">
            <CardTitle n={3}>{t("Profit and terms")}</CardTitle>
            <SliderField
              label={t("Profit margin")}
              hint={t("On top of your costs — this is what grows the studio")}
              value={s.margin}
              onChange={(v) => patch({ margin: v })}
              max={100}
              suffix="%"
            />
            <Chips
              label={t("Rush fee")}
              value={s.rush}
              onChange={(v) => patch({ rush: v })}
              options={[
                { value: 0, label: t("None") },
                { value: 25, label: "+25%" },
                { value: 50, label: "+50%" },
              ]}
            />
            <Chips
              label={t("Deposit to start")}
              value={s.deposit}
              onChange={(v) => patch({ deposit: v })}
              options={[30, 40, 50, 60, 100].map((d) => ({
                value: d,
                label: d === 100 ? t("Full payment") : `${d}%`,
              }))}
            />
          </Card>
        </div>

        <aside className="lg:sticky lg:top-24">
          <Card>
            <p className="text-sm font-medium uppercase tracking-[0.14em] text-ink/60">
              {t("Price to quote")}
            </p>
            <p
              className="mt-2 whitespace-nowrap font-sans text-[clamp(1.75rem,2.6vw,2.9rem)] font-semibold leading-none tabular-nums text-ink"
              aria-live="polite"
            >
              {m(price)}
            </p>
            <p className="mt-2 text-sm text-ink/60">
              {t("About {n} per {u}", {
                n: money(perArea, s.currency),
                u: unitSq,
              })}
            </p>
            <div className="mt-6">
              <Line
                label={t("Your time ({h} hrs)", { h: s.hours })}
                value={m(labour)}
              />
              <Line label={t("Materials")} value={m(s.materials)} />
              <Line label={t("Extras")} value={m(s.extras)} />
              <Line label={t("Cost of the piece")} value={m(cost)} strong />
              <Line
                label={t("Profit ({p}%)", { p: s.margin })}
                value={m(profit)}
              />
              {s.rush > 0 && (
                <Line
                  label={t("Rush fee ({p}%)", { p: s.rush })}
                  value={m(rushFee)}
                />
              )}
              {price - beforeRush - rushFee >= 1 && (
                <Line
                  label={t("Rounded up")}
                  value={m(price - beforeRush - rushFee)}
                />
              )}
              <Line label={t("Price to quote")} value={m(price)} strong />
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-gold/10 p-4">
                <p className="text-xs text-ink/60">{t("Deposit to start")}</p>
                <p className="mt-1 font-sans text-lg font-semibold tabular-nums text-ink">
                  {m(depositAmt)}
                </p>
              </div>
              <div className="rounded-2xl bg-ink/5 p-4">
                <p className="text-xs text-ink/60">
                  {t("Balance on completion")}
                </p>
                <p className="mt-1 font-sans text-lg font-semibold tabular-nums text-ink">
                  {m(balance)}
                </p>
              </div>
            </div>
            <div className="mt-6">
              <ShareQuote text={quote} />
            </div>
          </Card>
        </aside>
      </div>

      <section className={`${container} pb-12`}>
        <EaselbookCta />
      </section>

      <section className={`${container} grid gap-10 pb-20 lg:grid-cols-2`}>
        <div>
          <h2 className="font-display text-3xl text-ink md:text-4xl">
            {t("Questions about pricing")}
          </h2>
          <div className="mt-6 space-y-6">
            {faqs.map((f) => (
              <div key={f.q}>
                <h3 className="font-semibold text-ink">{t(f.q)}</h3>
                <p className="mt-1.5 text-ink/75">{t(f.a)}</p>
              </div>
            ))}
          </div>
        </div>
        <div>
          <h2 className="font-display text-3xl text-ink md:text-4xl">
            {t("Read next")}
          </h2>
          <ul className="mt-6 space-y-4">
            <li>
              <Link
                to="/guides/$slug"
                params={{ slug: "how-to-price-a-commission" }}
                className={textLink}
              >
                {t("How to price a commission: a step-by-step guide")}
              </Link>
            </li>
            <li>
              <Link
                to="/guides/$slug"
                params={{ slug: "deposits-and-instalments-for-artists" }}
                className={textLink}
              >
                {t("Deposits and instalments: how to get paid for commissions")}
              </Link>
            </li>
            <li>
              <Link to="/tools/mural-price-calculator" className={textLink}>
                {t("Mural price calculator")}
              </Link>
            </li>
          </ul>
        </div>
      </section>
    </Layout>
  );
}
