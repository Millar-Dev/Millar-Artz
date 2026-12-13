import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus, RotateCcw, X } from "lucide-react";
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

const PATH = "/tools/mural-price-calculator";

export const Route = createFileRoute("/tools_/mural-price-calculator")({
  head: ({ matches }) => {
    const lang = langOf(matches);
    const t = translator(lang);
    const title = t(
      "Mural Price Calculator — How Much to Charge for a Mural | MillerArtz",
    );
    const description = t(
      "Free mural pricing calculator: wall size, days, team, paint, equipment, transport, profit and withholding tax. Get a price per square metre and a deposit to quote.",
    );
    return {
      meta: [
        {
          name: "keywords",
          content: t(
            "mural price calculator, how to price a mural, how much to charge for a mural, mural cost per square metre, mural pricing, wall painting price, mural quote, muralist rates, mural pricing Tanzania, mural pricing Kenya",
          ),
        },
        ...seoMeta(title, description, PATH, undefined, lang),
      ],
      links: [canonical(PATH, lang)],
      scripts: [
        jsonLd({
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: t("Mural price calculator"),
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
  component: MuralCalculator,
});

const EXAMPLES: Record<
  string,
  {
    artistDay: number;
    helperDay: number;
    litre: number;
    materials: number;
    equipment: number;
    transport: number;
  }
> = {
  TZS: {
    artistDay: 100_000,
    helperDay: 40_000,
    litre: 25_000,
    materials: 100_000,
    equipment: 100_000,
    transport: 50_000,
  },
  KES: {
    artistDay: 5_000,
    helperDay: 2_000,
    litre: 1_200,
    materials: 5_000,
    equipment: 5_000,
    transport: 2_500,
  },
  UGX: {
    artistDay: 150_000,
    helperDay: 60_000,
    litre: 35_000,
    materials: 150_000,
    equipment: 150_000,
    transport: 75_000,
  },
  RWF: {
    artistDay: 50_000,
    helperDay: 20_000,
    litre: 12_000,
    materials: 50_000,
    equipment: 50_000,
    transport: 25_000,
  },
  USD: {
    artistDay: 250,
    helperDay: 100,
    litre: 15,
    materials: 80,
    equipment: 100,
    transport: 50,
  },
  EUR: {
    artistDay: 250,
    helperDay: 100,
    litre: 15,
    materials: 75,
    equipment: 100,
    transport: 50,
  },
  GBP: {
    artistDay: 220,
    helperDay: 90,
    litre: 12,
    materials: 65,
    equipment: 90,
    transport: 40,
  },
  ZAR: {
    artistDay: 2_500,
    helperDay: 900,
    litre: 200,
    materials: 900,
    equipment: 1_000,
    transport: 500,
  },
};

type Wall = { w: number; h: number };

type State = {
  currency: CurrencyCode;
  walls: Wall[];
  detail: number; // m² painted per day
  days: number;
  artistDay: number;
  helpers: number;
  helperDay: number;
  coats: number;
  coverage: number; // m² per litre
  litre: number;
  materials: number;
  equipment: number;
  transport: number;
  margin: number;
  wht: number;
  deposit: number;
};

const START: State = {
  currency: "TZS",
  walls: [{ w: 4, h: 3 }],
  detail: 2.5,
  days: 5,
  ...EXAMPLES.TZS,
  helpers: 1,
  coats: 2,
  coverage: 10,
  margin: 30,
  wht: 0,
  deposit: 50,
};

const DETAIL = [
  { value: 8, label: "Simple shapes and lettering" },
  { value: 4, label: "Illustrated" },
  { value: 2.5, label: "Detailed" },
  { value: 1.5, label: "Realistic, highly detailed" },
];

const faqs = [
  {
    q: "How do you price a mural?",
    a: "Add up the labour (days × the day rates of you and your team), the paint, other materials, equipment hire such as scaffolding or ladders, and transport. Put your profit margin on top. If the client withholds tax from your payment, raise the price so what reaches you stays the same.",
  },
  {
    q: "How much paint does a mural need?",
    a: "Wall area × number of coats ÷ how many square metres a litre covers. Most wall paints cover around 8–12 m² per litre per coat on a smooth, primed wall; rough or porous walls take more. Check the tin.",
  },
  {
    q: "Should I charge per square metre or per day?",
    a: "Work it out by days and costs, then look at the price per square metre as a check. Detail changes how much wall you can paint in a day far more than size does, so a flat rate per square metre can leave you badly underpaid on detailed walls.",
  },
  {
    q: "What is the withholding tax box for?",
    a: "Some clients, especially companies and institutions, keep back a percentage of your fee as withholding tax and pay it to the tax authority. Enter that percentage and the calculator raises the quote so your take-home stays the same. Check the current rate that applies to you with your tax authority.",
  },
];

function MuralCalculator() {
  const t = useT();
  const fallback = useDefaultCalcCurrency();
  const [s, patch] = useStoredState<State>("mz-calc-mural", {
    ...START,
    currency: fallback,
    ...(EXAMPLES[fallback] ?? EXAMPLES.TZS),
  });
  const small = isSmallUnit(s.currency);
  const ex = EXAMPLES[s.currency] ?? EXAMPLES.TZS;
  const sym = currencyInfo(s.currency).symbol;
  const m = (n: number) => money(n, s.currency);

  const area = s.walls.reduce((sum, w) => sum + w.w * w.h, 0);
  const suggestedDays = Math.max(1, Math.ceil(area / s.detail));
  const labour = s.days * (s.artistDay + s.helpers * s.helperDay);
  const litres = s.coverage > 0 ? (area * s.coats) / s.coverage : 0;
  const paint = Math.ceil(litres) * s.litre;
  const cost = labour + paint + s.materials + s.equipment + s.transport;
  const profit = cost * (s.margin / 100);
  const net = cost + profit;
  const price = quoteRound(
    s.wht > 0 && s.wht < 100 ? net / (1 - s.wht / 100) : net,
  );
  const withheld = price * (s.wht / 100);
  const perM2 = area > 0 ? price / area : 0;
  const depositAmt = quoteRound(price * (s.deposit / 100));
  const balance = Math.max(0, price - depositAmt);

  // Changing the walls re-suggests the days for the chosen level of detail.
  const setWalls = (walls: Wall[]) => {
    const a = walls.reduce((sum, w) => sum + w.w * w.h, 0);
    patch({ walls, days: Math.max(1, Math.ceil(a / s.detail)) });
  };
  const setWall = (i: number, p: Partial<Wall>) =>
    setWalls(s.walls.map((w, j) => (j === i ? { ...w, ...p } : w)));

  const quote = [
    t("Mural quote"),
    `${t("Wall area")}: ${area.toFixed(1)} m²`,
    `${t("Time on site")}: ${s.days} ${t("days")}`,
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
            / {t("Mural price calculator")}
          </>
        }
        title={t("Mural price calculator")}
        intro={t(
          "How much should you charge for a mural? Measure the walls, choose the level of detail, add your team and costs, and get a price to quote — per job and per square metre.",
        )}
      />

      <div
        className={`${container} grid gap-6 pb-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-start`}
      >
        <div className="space-y-6">
          <Card className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle n={1}>{t("The walls")}</CardTitle>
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
            <div className="space-y-4">
              {s.walls.map((w, i) => (
                <div key={i} className="rounded-2xl border border-ink/10 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-sm font-semibold text-ink">
                      {t("Wall {n}", { n: i + 1 })}{" "}
                      <span className="font-normal text-ink/55">
                        · {(w.w * w.h).toFixed(1)} m²
                      </span>
                    </p>
                    {s.walls.length > 1 && (
                      <button
                        type="button"
                        aria-label={t("Remove wall {n}", { n: i + 1 })}
                        onClick={() =>
                          setWalls(s.walls.filter((_, j) => j !== i))
                        }
                        className="grid h-8 w-8 place-items-center rounded-full text-ink/60 hover:bg-ink/5 hover:text-ink"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <SliderField
                      label={t("Width")}
                      value={w.w}
                      onChange={(v) => setWall(i, { w: v })}
                      max={30}
                      step={0.1}
                      suffix="m"
                    />
                    <SliderField
                      label={t("Height")}
                      value={w.h}
                      onChange={(v) => setWall(i, { h: v })}
                      max={12}
                      step={0.1}
                      suffix="m"
                    />
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setWalls([...s.walls, { w: 3, h: 2.5 }])}
                className="inline-flex items-center gap-2 rounded-full border border-dashed border-ink/30 px-4 py-2.5 text-sm font-medium text-ink hover:border-gold"
              >
                <Plus className="h-4 w-4" />
                {t("Add another wall")}
              </button>
            </div>
          </Card>

          <Card className="space-y-6">
            <CardTitle n={2}>{t("Time and team")}</CardTitle>
            <Chips
              label={t("Level of detail")}
              value={s.detail}
              onChange={(v) =>
                patch({ detail: v, days: Math.max(1, Math.ceil(area / v)) })
              }
              options={DETAIL.map((d) => ({
                value: d.value,
                label: t(d.label),
              }))}
            />
            <SliderField
              label={t("Days on site")}
              hint={t(
                "Suggested for this detail: {n} days — change it if you know better",
                {
                  n: suggestedDays,
                },
              )}
              value={s.days}
              onChange={(v) => patch({ days: v })}
              min={1}
              max={60}
              suffix={t("days")}
            />
            <SliderField
              label={t("Your day rate")}
              value={s.artistDay}
              onChange={(v) => patch({ artistDay: v })}
              max={ex.artistDay * 5}
              step={small ? 5 : ex.artistDay / 20}
              prefix={sym}
            />
            <div className="grid gap-6 sm:grid-cols-2">
              <SliderField
                label={t("Assistants")}
                value={s.helpers}
                onChange={(v) => patch({ helpers: v })}
                max={10}
                suffix={t("people")}
              />
              <SliderField
                label={t("Day rate per assistant")}
                value={s.helperDay}
                onChange={(v) => patch({ helperDay: v })}
                max={ex.helperDay * 5}
                step={small ? 5 : ex.helperDay / 20}
                prefix={sym}
              />
            </div>
          </Card>

          <Card className="space-y-6">
            <CardTitle n={3}>{t("Paint and costs")}</CardTitle>
            <div className="grid gap-6 sm:grid-cols-3">
              <SliderField
                label={t("Coats")}
                value={s.coats}
                onChange={(v) => patch({ coats: v })}
                min={1}
                max={5}
              />
              <SliderField
                label={t("Coverage")}
                hint={t("m² per litre")}
                value={s.coverage}
                onChange={(v) => patch({ coverage: v })}
                min={1}
                max={16}
                step={0.5}
              />
              <SliderField
                label={t("Paint per litre")}
                value={s.litre}
                onChange={(v) => patch({ litre: v })}
                max={ex.litre * 5}
                step={small ? 1 : ex.litre / 25}
                prefix={sym}
              />
            </div>
            <SliderField
              label={t("Other materials")}
              hint={t("Primer, sealer or varnish, brushes, rollers, tape")}
              value={s.materials}
              onChange={(v) => patch({ materials: v })}
              max={ex.materials * 10}
              step={small ? 5 : ex.materials / 20}
              prefix={sym}
            />
            <div className="grid gap-6 sm:grid-cols-2">
              <SliderField
                label={t("Equipment hire")}
                hint={t("Scaffolding, ladders, lifts")}
                value={s.equipment}
                onChange={(v) => patch({ equipment: v })}
                max={ex.equipment * 10}
                step={small ? 5 : ex.equipment / 20}
                prefix={sym}
              />
              <SliderField
                label={t("Transport")}
                value={s.transport}
                onChange={(v) => patch({ transport: v })}
                max={ex.transport * 10}
                step={small ? 5 : ex.transport / 20}
                prefix={sym}
              />
            </div>
          </Card>

          <Card className="space-y-6">
            <CardTitle n={4}>{t("Profit and terms")}</CardTitle>
            <SliderField
              label={t("Profit margin")}
              hint={t("On top of your costs — this is what grows the studio")}
              value={s.margin}
              onChange={(v) => patch({ margin: v })}
              max={100}
              suffix="%"
            />
            <SliderField
              label={t("Withholding tax kept by the client")}
              hint={t("Leave at 0 if the client pays you in full")}
              value={s.wht}
              onChange={(v) => patch({ wht: Math.min(50, v) })}
              max={20}
              step={0.5}
              suffix="%"
            />
            <Chips
              label={t("Deposit to start")}
              value={s.deposit}
              onChange={(v) => patch({ deposit: v })}
              options={[30, 40, 50, 60].map((d) => ({
                value: d,
                label: `${d}%`,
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
              {t("{a} m² · about {n} per m²", {
                a: area.toFixed(1),
                n: m(perM2),
              })}
            </p>
            <div className="mt-6">
              <Line
                label={t("Labour ({d} days, {p} people)", {
                  d: s.days,
                  p: s.helpers + 1,
                })}
                value={m(labour)}
              />
              <Line
                label={t("Paint (about {l} litres)", { l: Math.ceil(litres) })}
                value={m(paint)}
              />
              <Line label={t("Other materials")} value={m(s.materials)} />
              <Line label={t("Equipment hire")} value={m(s.equipment)} />
              <Line label={t("Transport")} value={m(s.transport)} />
              <Line label={t("Cost of the job")} value={m(cost)} strong />
              <Line
                label={t("Profit ({p}%)", { p: s.margin })}
                value={m(profit)}
              />
              {s.wht > 0 && (
                <Line
                  label={t("Withholding tax the client keeps ({p}%)", {
                    p: s.wht,
                  })}
                  value={m(withheld)}
                />
              )}
              {price - net - withheld >= 1 && (
                <Line
                  label={t("Rounded up")}
                  value={m(price - net - withheld)}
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
        <EaselbookCta
          line={t(
            "Easelbook prices murals by walls, days, team rates and materials, keeps withholding tax separate from cash, and turns the quote into an invoice with instalments.",
          )}
        />
      </section>

      <section className={`${container} grid gap-10 pb-20 lg:grid-cols-2`}>
        <div>
          <h2 className="font-display text-3xl text-ink md:text-4xl">
            {t("Questions about mural pricing")}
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
                params={{ slug: "how-to-price-a-mural" }}
                className={textLink}
              >
                {t("How to price a mural: a step-by-step guide")}
              </Link>
            </li>
            <li>
              <Link
                to="/guides/$slug"
                params={{ slug: "how-to-write-an-artist-invoice" }}
                className={textLink}
              >
                {t("How to write an invoice as an artist")}
              </Link>
            </li>
            <li>
              <Link
                to="/tools/commission-price-calculator"
                className={textLink}
              >
                {t("Commission price calculator")}
              </Link>
            </li>
          </ul>
        </div>
      </section>
    </Layout>
  );
}
