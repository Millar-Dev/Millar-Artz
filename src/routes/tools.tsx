import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, Calculator, PaintRoller } from "lucide-react";
import { Layout } from "@/components/site/Layout";
import { container, PageHeader } from "@/components/site/Editorial";
import { EaselbookCta } from "@/components/site/PriceTools";
import { guides } from "@/lib/data/guides";
import { absoluteUrl, canonical, jsonLd, seoMeta, SITE_URL } from "@/lib/seo";
import { langOf, translator, useLang, useT } from "@/lib/i18n";

/**
 * Free business tools and guides for artists. The hub that ties the pricing
 * calculators, the guides and Easelbook together, so search engines read
 * them as one topic.
 */
export const Route = createFileRoute("/tools")({
  head: ({ matches }) => {
    const lang = langOf(matches);
    const t = translator(lang);
    const title = t(
      "Free Tools for Artists: Pricing Calculators & Business Guides | MillerArtz",
    );
    const description = t(
      "Free commission and mural price calculators, plus practical guides on pricing, invoices, deposits and tracking profit — for artists running their art as a business.",
    );
    return {
      meta: [
        {
          name: "keywords",
          content: t(
            "tools for artists, art business tools, art pricing calculator, commission price calculator, mural price calculator, art business guide, how to price art, invoices for artists, artist business tips",
          ),
        },
        ...seoMeta(title, description, "/tools", undefined, lang),
      ],
      links: [canonical("/tools", lang)],
      scripts: [
        jsonLd({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: t("Tools for artists"),
          url: absoluteUrl("/tools"),
          description,
          isPartOf: { "@id": `${SITE_URL}/#website` },
          hasPart: [
            absoluteUrl("/tools/commission-price-calculator"),
            absoluteUrl("/tools/mural-price-calculator"),
            ...guides.map((g) => absoluteUrl(`/guides/${g.slug}`)),
          ],
        }),
      ],
    };
  },
  component: ToolsPage,
});

function ToolsPage() {
  const t = useT();
  const lang = useLang();
  const tools = [
    {
      to: "/tools/commission-price-calculator" as const,
      icon: <Calculator className="h-6 w-6" />,
      title: t("Commission price calculator"),
      body: t(
        "Time, materials, extras and profit — get a price to quote for a painting or commission, with the deposit.",
      ),
    },
    {
      to: "/tools/mural-price-calculator" as const,
      icon: <PaintRoller className="h-6 w-6" />,
      title: t("Mural price calculator"),
      body: t(
        "Walls, days, team, paint, scaffolding, transport and withholding tax — price a mural per job and per m².",
      ),
    },
  ];

  return (
    <Layout>
      <PageHeader
        trail={t("Tools for artists")}
        title={t("Run your art like a business.")}
        intro={t(
          "Free calculators and plain guides for the business side of art: what to charge, how to invoice, how to get paid and how to see your profit. Made by MillerArtz, the studio behind Easelbook.",
        )}
      />

      <section className={`${container} grid gap-6 pb-14 md:grid-cols-2`}>
        {tools.map((x) => (
          <Link
            key={x.to}
            to={x.to}
            className="glass group flex flex-col rounded-3xl p-6 transition hover:border-gold md:p-8"
          >
            <span className="grid h-12 w-12 place-items-center rounded-full bg-gold text-on-gold">
              {x.icon}
            </span>
            <h2 className="mt-6 font-display text-3xl text-ink">{x.title}</h2>
            <p className="mt-3 text-ink/75">{x.body}</p>
            <span className="mt-6 inline-flex items-center gap-2 font-medium text-ink group-hover:text-gold">
              {t("Open the calculator")}
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </Link>
        ))}
      </section>

      <section id="guides" className={`${container} scroll-mt-24 pb-14`}>
        <h2 className="border-b border-ink/15 pb-4 font-display text-[2.1rem] text-ink md:text-5xl">
          {t("Guides")}
        </h2>
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {guides.map((g) => (
            <Link
              key={g.slug}
              to="/guides/$slug"
              params={{ slug: g.slug }}
              className="glass group flex flex-col rounded-3xl p-6 transition hover:border-gold"
            >
              <h3 className="font-display text-2xl leading-snug text-ink">
                {g.title[lang]}
              </h3>
              <p className="mt-3 flex-1 text-sm text-ink/70">
                {g.summary[lang]}
              </p>
              <span className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-ink group-hover:text-gold">
                {t("Read the guide")}
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className={`${container} pb-20`}>
        <EaselbookCta />
        <Link
          to="/easelbook/learn"
          className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-ink hover:underline"
        >
          {t("Easelbook tutorials")}
          <ArrowUpRight className="size-4" />
        </Link>
      </section>
    </Layout>
  );
}
