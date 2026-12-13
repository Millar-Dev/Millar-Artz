import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowUpRight, Calculator } from "lucide-react";
import { Layout } from "@/components/site/Layout";
import { container, textLink } from "@/components/site/Editorial";
import { Prose } from "@/components/site/Prose";
import { EaselbookCta } from "@/components/site/PriceTools";
import { guideBySlug, guidePath, guides } from "@/lib/data/guides";
import {
  absoluteUrl,
  canonical,
  faqGraph,
  jsonLd,
  seoMeta,
  SITE_URL,
} from "@/lib/seo";
import { langOf, translator, useLang, useT } from "@/lib/i18n";

export const Route = createFileRoute("/guides_/$slug")({
  loader: ({ params }) => {
    const guide = guideBySlug(params.slug);
    if (!guide) throw notFound();
    return { slug: guide.slug };
  },
  head: ({ matches, loaderData }) => {
    const guide = loaderData && guideBySlug(loaderData.slug);
    if (!guide) return {};
    const lang = langOf(matches);
    const t = translator(lang);
    const path = guidePath(guide.slug);
    const url = absoluteUrl(path);
    return {
      meta: [
        { name: "keywords", content: guide.keywords[lang] },
        ...seoMeta(
          `${guide.title[lang]} | MillerArtz`,
          guide.description[lang],
          path,
          undefined,
          lang,
        ),
      ],
      links: [canonical(path, lang)],
      scripts: [
        jsonLd({
          "@context": "https://schema.org",
          "@type": "Article",
          "@id": `${url}#article`,
          headline: guide.title[lang].slice(0, 110),
          description: guide.description[lang],
          inLanguage: lang,
          url,
          mainEntityOfPage: url,
          dateModified: guide.updated,
          datePublished: guide.updated,
          author: { "@id": `${SITE_URL}/#artist` },
          publisher: { "@id": `${SITE_URL}/#studio` },
          isPartOf: { "@id": `${SITE_URL}/#website` },
          about: { "@id": `${SITE_URL}/easelbook#app` },
        }),
        jsonLd({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: "MillerArtz",
              item: SITE_URL,
            },
            {
              "@type": "ListItem",
              position: 2,
              name: t("Tools for artists"),
              item: absoluteUrl("/tools"),
            },
            {
              "@type": "ListItem",
              position: 3,
              name: guide.title[lang],
              item: url,
            },
          ],
        }),
        jsonLd(
          faqGraph(guide.faqs.map((f) => ({ q: f.q[lang], a: f.a[lang] }))),
        ),
      ],
    };
  },
  component: GuidePage,
});

const TOOLS = {
  commission: {
    to: "/tools/commission-price-calculator",
    label: "Commission price calculator",
  },
  mural: {
    to: "/tools/mural-price-calculator",
    label: "Mural price calculator",
  },
} as const;

function GuidePage() {
  const { slug } = Route.useLoaderData();
  const guide = guideBySlug(slug)!;
  const lang = useLang();
  const t = useT();
  const tool = guide.tool ? TOOLS[guide.tool] : null;
  const others = guides.filter((g) => g.slug !== guide.slug);
  const updated = new Date(guide.updated).toLocaleDateString(
    lang === "sw" ? "sw-TZ" : "en-GB",
    {
      day: "numeric",
      month: "long",
      year: "numeric",
    },
  );

  const ToolCard = tool ? (
    <Link
      to={tool.to}
      className="glass group flex items-center gap-4 rounded-3xl p-5 transition hover:border-gold"
    >
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gold text-on-gold">
        <Calculator className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs uppercase tracking-[0.14em] text-ink/55">
          {t("Free tool")}
        </span>
        <span className="block font-display text-xl text-ink">
          {t(tool.label)}
        </span>
      </span>
      <ArrowUpRight className="h-5 w-5 text-ink/50 transition group-hover:text-gold" />
    </Link>
  ) : null;

  return (
    <Layout>
      <article>
        <header className={`${container} pb-8 pt-10 md:pt-16`}>
          <div className="max-w-3xl">
            <p className="text-sm text-ink/70">
              <Link to="/tools" className="hover:text-gold">
                {t("Tools for artists")}
              </Link>{" "}
              / {t("Guide")}
            </p>
            <h1 className="mt-3 font-display text-[2.4rem] leading-[1.05] text-ink md:text-6xl">
              {guide.title[lang]}
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-ink/75">
              {guide.description[lang]}
            </p>
            <p className="mt-4 text-sm text-ink/55">
              {t("By Miller S.K., MillerArtz · Updated {d}", { d: updated })}
            </p>
          </div>
        </header>

        <div
          className={`${container} grid gap-10 pb-12 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-16`}
        >
          <div className="glass max-w-3xl rounded-3xl p-6 md:p-10">
            <Prose
              body={guide.body[lang]}
              className="text-[17px] leading-relaxed text-ink/85"
            />
          </div>
          <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
            {ToolCard}
            <Link
              to="/easelbook"
              hash="download"
              className="glass-dark group flex items-center gap-4 rounded-3xl p-5 text-[#e6eee9]"
            >
              <img
                src="/easelbook/icon.svg"
                alt=""
                width={48}
                height={48}
                className="h-12 w-12"
              />
              <span className="min-w-0 flex-1">
                <span className="block text-xs uppercase tracking-[0.14em] text-[#e6eee9]/60">
                  {t("Free app")}
                </span>
                <span className="block font-display text-xl text-white">
                  {t("Download Easelbook")}
                </span>
              </span>
              <ArrowUpRight className="h-5 w-5 text-[#e6eee9]/60" />
            </Link>
          </aside>
        </div>

        <section className={`${container} pb-12`}>
          <div className="max-w-3xl">
            <h2 className="font-display text-3xl text-ink md:text-4xl">
              {t("Quick answers")}
            </h2>
            <div className="mt-6 space-y-6">
              {guide.faqs.map((f) => (
                <div key={f.q.en}>
                  <h3 className="font-semibold text-ink">{f.q[lang]}</h3>
                  <p className="mt-1.5 text-ink/75">{f.a[lang]}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className={`${container} pb-12`}>
          <EaselbookCta />
        </section>

        <section className={`${container} pb-20`}>
          <h2 className="font-display text-3xl text-ink md:text-4xl">
            {t("More guides for artists")}
          </h2>
          <ul className="mt-6 grid gap-4 md:grid-cols-2">
            {others.map((g) => (
              <li key={g.slug}>
                <Link
                  to="/guides/$slug"
                  params={{ slug: g.slug }}
                  className={textLink}
                >
                  {g.title[lang]}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </article>
    </Layout>
  );
}
