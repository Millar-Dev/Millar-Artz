import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { ArrowLeft, ArrowRight, Maximize2 } from "lucide-react";
import { Layout } from "@/components/site/Layout";
import { BeforeAfter } from "@/components/site/BeforeAfter";
import {
  ArtworkTile,
  container,
  textLink,
  btnPrimary,
} from "@/components/site/Editorial";
import {
  BackToPortfolio,
  Paragraphs,
  PreviewBar,
  SequenceViewer,
} from "@/components/site/Portfolio";
import { getPortfolioProject } from "@/lib/data/portfolio";
import { projectPath, type PortfolioImage } from "@/lib/portfolio";
import { shareImage, sized, srcSetFor } from "@/lib/images";
import { youtubeEmbedUrl, youtubeId } from "@/lib/youtube";
import {
  absoluteUrl,
  artworkPath,
  canonical,
  jsonLd,
  seoMeta,
  SITE_URL,
} from "@/lib/seo";
import { langOf, translator, useT } from "@/lib/i18n";

/**
 * One project from the portfolio, on a page of its own so it can be sent to
 * the next lodge or hotel that asks "what have you done like this?".
 *
 * Only what the artist published in Studio → Portfolio appears; there is no
 * client name, contract or fee field to leak.
 */
export const Route = createFileRoute("/portfolio_/projects/$slug")({
  validateSearch: z.object({ preview: z.coerce.boolean().optional() }),
  loaderDeps: ({ search }) => ({ preview: Boolean(search.preview) }),
  loader: async ({ params, deps }) => {
    const view = await getPortfolioProject({
      data: { slug: params.slug, preview: deps.preview },
    });
    if (!view) throw notFound();
    return view;
  },
  head: ({ loaderData, matches }) => {
    if (!loaderData) return {};
    const lang = langOf(matches);
    const t = translator(lang);
    const p = loaderData.project;
    const path = projectPath(loaderData.slug);
    const title =
      `${p.title} — ${t("Project by Miller S.K.")} | MillerArtz`.slice(0, 80);
    const description = (
      p.summary ||
      p.description ||
      t("A project by Tanzanian artist Miller S.K., MillerArtz, Arusha.")
    )
      .replace(/\s+/g, " ")
      .slice(0, 158);
    const image = p.cover ?? p.after ?? p.finished[0]?.image ?? null;
    return {
      meta: [
        ...seoMeta(
          title,
          description,
          path,
          image ? { url: shareImage(image), alt: p.title } : undefined,
          lang,
        ),
        ...(loaderData.preview
          ? [{ name: "robots", content: "noindex, nofollow" }]
          : []),
      ],
      links: [canonical(path, lang)],
      scripts: [
        jsonLd({
          "@context": "https://schema.org",
          "@type": "CreativeWork",
          "@id": `${absoluteUrl(path)}#project`,
          name: p.title,
          description,
          url: absoluteUrl(path),
          image: image ?? undefined,
          dateCreated: /^\d{4}/.test(p.year) ? p.year.slice(0, 4) : undefined,
          locationCreated: p.location
            ? { "@type": "Place", name: p.location }
            : undefined,
          material: p.materials || undefined,
          creator: { "@id": `${SITE_URL}/#artist` },
          isPartOf: { "@id": `${SITE_URL}/portfolio#portfolio` },
          hasPart: loaderData.artworks.map((a) => ({
            "@type": "VisualArtwork",
            "@id": `${absoluteUrl(artworkPath(a.id))}#artwork`,
            name: a.title,
          })),
        }),
      ],
    };
  },
  component: ProjectPage,
});

function ProjectPage() {
  const {
    project: p,
    artworks,
    previous,
    next,
    preview,
  } = Route.useLoaderData();
  const t = useT();
  const [viewing, setViewing] = useState<{
    list: PortfolioImage[];
    index: number;
  } | null>(null);
  const hero = p.cover ?? p.after ?? p.finished[0]?.image ?? null;
  const video = youtubeId(p.videoUrl);
  const facts = [
    { label: "Location", value: p.location },
    { label: "Year", value: p.year },
    { label: "Materials", value: p.materials },
    { label: "Scope", value: p.scope },
  ].filter((f) => f.value);

  return (
    <Layout>
      {preview && <PreviewBar />}
      <article>
        <header className={`${container} pt-8 md:pt-12`}>
          <BackToPortfolio preview={preview} />
          <div className="mt-8 grid gap-8 md:grid-cols-12 md:items-end">
            <div className="md:col-span-8">
              <p className="font-brand text-xs uppercase tracking-[0.24em] text-ink/60">
                {t("Project")}
              </p>
              <h1 className="mt-4 font-display text-[2.9rem] leading-[1] text-ink md:text-7xl">
                {p.title}
              </h1>
            </div>
            {p.summary && (
              <p className="text-lg leading-relaxed text-ink/75 md:col-span-4">
                {p.summary}
              </p>
            )}
          </div>
        </header>

        {hero && (
          <figure className="mx-auto mt-10 w-full max-w-[110rem] px-0 md:mt-14 md:px-8">
            <button
              type="button"
              onClick={() =>
                setViewing({
                  list: [{ image: hero, caption: p.title }],
                  index: 0,
                })
              }
              className="group relative block w-full cursor-zoom-in"
              aria-label={t("View {title} full screen", { title: p.title })}
            >
              <img
                src={sized(hero, 2000, 80)}
                srcSet={srcSetFor(hero, [800, 1200, 1600, 2400], 80)}
                sizes="100vw"
                alt={p.title}
                fetchPriority="high"
                className="max-h-[85vh] w-full object-cover"
              />
              <Maximize2
                size={18}
                className="absolute right-4 top-4 text-white/80 opacity-0 drop-shadow group-hover:opacity-100"
              />
            </button>
          </figure>
        )}

        <div
          className={`${container} grid gap-12 py-14 md:grid-cols-12 md:py-20`}
        >
          {facts.length > 0 && (
            <dl className="border-t border-ink/15 md:col-span-4">
              {facts.map((f) => (
                <div key={f.label} className="border-b border-ink/15 py-4">
                  <dt className="font-brand text-xs uppercase tracking-[0.2em] text-ink/55">
                    {t(f.label)}
                  </dt>
                  <dd className="mt-1 whitespace-pre-line text-ink">
                    {f.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          <div
            className={
              facts.length ? "md:col-span-7 md:col-start-6" : "md:col-span-8"
            }
          >
            {p.description && (
              <Paragraphs
                text={p.description}
                className="text-lg leading-relaxed text-ink/85"
              />
            )}
            {p.concept && (
              <div className="mt-12">
                <h2 className="font-display text-3xl text-ink">
                  {t("The concept")}
                </h2>
                <Paragraphs
                  text={p.concept}
                  className="mt-4 leading-relaxed text-ink/80"
                />
              </div>
            )}
          </div>
        </div>

        {p.before && (p.after || hero) && (
          <section className={`${container} pb-16 md:pb-24`}>
            <h2 className="mb-6 font-display text-3xl text-ink">
              {t("Before and after")}
            </h2>
            <BeforeAfter
              before={p.before}
              after={(p.after ?? hero)!}
              alt={p.title}
            />
            <p className="mt-3 text-sm text-ink/60">
              {t("Drag the handle, or use the arrow keys, to compare.")}
            </p>
          </section>
        )}

        <Gallery
          title="The finished work"
          list={p.finished}
          onView={(index) => setViewing({ list: p.finished, index })}
        />
        <Gallery
          title="Behind the scenes"
          list={p.behind}
          onView={(index) => setViewing({ list: p.behind, index })}
        />

        {video && (
          <section className={`${container} pb-16 md:pb-24`}>
            <h2 className="mb-6 font-display text-3xl text-ink">{t("Film")}</h2>
            <div className="aspect-video w-full bg-paper">
              <iframe
                src={youtubeEmbedUrl(video)}
                title={p.title}
                loading="lazy"
                allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
          </section>
        )}

        {artworks.length > 0 && (
          <section
            className={`${container} border-t border-ink/15 py-16 md:py-20`}
          >
            <h2 className="mb-8 font-display text-3xl text-ink">
              {t("Works from this project")}
            </h2>
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-4">
              {artworks.map((a) => (
                <ArtworkTile key={a.id} artwork={a} />
              ))}
            </div>
          </section>
        )}

        <section
          className={`${container} border-t border-ink/15 py-16 md:py-20`}
        >
          <div className="grid gap-8 md:grid-cols-12 md:items-end">
            <div className="md:col-span-7">
              <h2 className="font-display text-4xl leading-tight text-ink md:text-5xl">
                {t("A wall like this for your space?")}
              </h2>
              <p className="mt-4 max-w-xl leading-relaxed text-ink/70">
                {t(
                  "Tell the studio about the space, its size and what it is for — Miller S.K. will reply personally.",
                )}
              </p>
            </div>
            <div className="flex flex-wrap gap-x-8 gap-y-4 md:col-span-5 md:justify-end">
              <Link
                to="/contact"
                search={{ type: "Mural" }}
                data-track="portfolio_enquiry"
                className={btnPrimary}
              >
                {t("Start a conversation")} <ArrowRight size={16} />
              </Link>
              <Link to="/murals" className={textLink}>
                {t("All murals")}
              </Link>
            </div>
          </div>
        </section>

        {(previous || next) && (
          <nav
            aria-label={t("More projects")}
            className={`${container} grid grid-cols-2 gap-6 border-t border-ink/15 py-10`}
          >
            <div>
              {previous && (
                <Link
                  to="/portfolio/projects/$slug"
                  params={{ slug: previous.slug }}
                  search={preview ? { preview: true } : {}}
                  className="group inline-block"
                >
                  <span className="inline-flex items-center gap-2 text-sm text-ink/60">
                    <ArrowLeft size={14} /> {t("Previous project")}
                  </span>
                  <span className="mt-1 block font-display text-2xl text-ink group-hover:text-gold">
                    {previous.title}
                  </span>
                </Link>
              )}
            </div>
            <div className="text-right">
              {next && (
                <Link
                  to="/portfolio/projects/$slug"
                  params={{ slug: next.slug }}
                  search={preview ? { preview: true } : {}}
                  className="group inline-block"
                >
                  <span className="inline-flex items-center gap-2 text-sm text-ink/60">
                    {t("Next project")} <ArrowRight size={14} />
                  </span>
                  <span className="mt-1 block font-display text-2xl text-ink group-hover:text-gold">
                    {next.title}
                  </span>
                </Link>
              )}
            </div>
          </nav>
        )}
      </article>

      {viewing && (
        <SequenceViewer
          items={viewing.list.map((x) => ({
            src: x.image,
            alt: x.caption || p.title,
            caption: x.caption || p.title,
          }))}
          index={viewing.index}
          onIndex={(index) => setViewing({ ...viewing, index })}
          onClose={() => setViewing(null)}
        />
      )}
    </Layout>
  );
}

function Gallery({
  title,
  list,
  onView,
}: {
  title: string;
  list: PortfolioImage[];
  onView: (i: number) => void;
}) {
  const t = useT();
  if (!list.length) return null;
  return (
    <section className={`${container} pb-16 md:pb-24`}>
      <h2 className="mb-8 font-display text-3xl text-ink">{t(title)}</h2>
      <div className="columns-1 gap-6 sm:columns-2 lg:columns-3 [&>figure]:mb-6">
        {list.map((x, i) => (
          <figure key={x.image + i} className="break-inside-avoid">
            <button
              type="button"
              onClick={() => onView(i)}
              className="block w-full cursor-zoom-in"
            >
              <img
                src={sized(x.image, 900)}
                srcSet={srcSetFor(x.image, [480, 640, 900, 1300])}
                sizes="(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 100vw"
                alt={x.caption || t(title)}
                loading="lazy"
                className="w-full bg-paper"
              />
            </button>
            {x.caption && (
              <figcaption className="mt-2 text-sm text-ink/65">
                {x.caption}
              </figcaption>
            )}
          </figure>
        ))}
      </div>
    </section>
  );
}
