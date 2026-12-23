import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { z } from "zod";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Download,
  Maximize2,
} from "lucide-react";
import { Layout } from "@/components/site/Layout";
import {
  container,
  SaveButton,
  textLink,
  btnPrimary,
} from "@/components/site/Editorial";
import {
  Availability,
  Paragraphs,
  PreviewBar,
  SectionNumber,
  SequenceViewer,
  useActiveSection,
  WorkFacts,
} from "@/components/site/Portfolio";
import fallbackPortrait from "@/assets/me-portrait.jpg";
import { getPortfolio, type PortfolioView } from "@/lib/data/portfolio";
import type { AboutEntryRow } from "@/lib/data/content";
import type { Artwork } from "@/lib/gallery-data";
import { projectPath, type PortfolioSectionKey } from "@/lib/portfolio";
import { shareImage, sized, srcSetFor } from "@/lib/images";
import {
  absoluteUrl,
  artworkPath,
  canonical,
  jsonLd,
  seoMeta,
  SITE_URL,
} from "@/lib/seo";
import { langOf, translator, useLang, useT } from "@/lib/i18n";

/**
 * The portfolio: a curated exhibition, not the archive.
 *
 * The gallery holds every piece and sells them; About tells the story; Murals
 * sells a service. This page is what the artist would hand a gallerist, a
 * curator or a hotel's design team — a chosen sequence of works in
 * collections, the projects behind the large commissions, how the work is
 * made, and the record — laid out like a catalogue: big images, room around
 * them, the wall-label order for every caption.
 *
 * Everything here is chosen in Studio → Portfolio. Until the first publish
 * the page shows a selection from the public gallery and nothing written.
 */
export const Route = createFileRoute("/portfolio")({
  validateSearch: z.object({ preview: z.coerce.boolean().optional() }),
  loaderDeps: ({ search }) => ({ preview: Boolean(search.preview) }),
  loader: async ({ deps }) => getPortfolio({ data: { preview: deps.preview } }),
  staleTime: 60_000,
  head: ({ matches, loaderData }) => {
    const lang = langOf(matches);
    const t = translator(lang);
    const title = t("Portfolio — Selected Works by Miller S.K. | MillerArtz");
    const description = t(
      "The portfolio of Tanzanian artist Miller Sunday Kitumi (Miller S.K.): selected wildlife, hyperrealist, portrait and cultural works, mural projects and process, from the MillerArtz studio in Arusha.",
    );
    const cover = loaderData?.cover;
    return {
      meta: [
        ...seoMeta(
          title,
          description,
          "/portfolio",
          cover
            ? {
                url: shareImage(cover.image),
                alt: t("{title} — {medium} by Miller S.K.", {
                  title: cover.title,
                  medium: t(cover.medium),
                }),
              }
            : undefined,
          lang,
        ),
        ...(loaderData?.preview
          ? [{ name: "robots", content: "noindex, nofollow" }]
          : []),
      ],
      links: [canonical("/portfolio", lang)],
      scripts: loaderData
        ? [
            jsonLd({
              "@context": "https://schema.org",
              "@type": "CollectionPage",
              "@id": `${SITE_URL}/portfolio#portfolio`,
              name: title,
              description,
              url: `${SITE_URL}/portfolio`,
              isPartOf: { "@id": `${SITE_URL}/#website` },
              about: { "@id": `${SITE_URL}/#artist` },
              author: { "@id": `${SITE_URL}/#artist` },
              mainEntity: {
                "@type": "ItemList",
                numberOfItems: loaderData.works.length,
                itemListElement: loaderData.works.map(({ artwork: a }, i) => ({
                  "@type": "ListItem",
                  position: i + 1,
                  item: {
                    "@type": "VisualArtwork",
                    "@id": `${absoluteUrl(artworkPath(a.id))}#artwork`,
                    url: absoluteUrl(artworkPath(a.id)),
                    name: a.title,
                    image: a.image,
                    artMedium: a.medium,
                    dateCreated: String(a.year),
                    creator: { "@id": `${SITE_URL}/#artist` },
                  },
                })),
              },
              hasPart: loaderData.projects.map((p) => ({
                "@type": "CreativeWork",
                name: p.title,
                url: absoluteUrl(projectPath(p.slug)),
              })),
            }),
          ]
        : [],
    };
  },
  component: PortfolioPage,
});

const SECTION_TITLES: Record<PortfolioSectionKey, string> = {
  statement: "Statement",
  works: "Selected works",
  projects: "Projects",
  process: "Process",
  record: "Record",
  contact: "Work with the studio",
};

function PortfolioPage() {
  const view = Route.useLoaderData();
  const t = useT();
  const { data } = view;

  // A section shows only when it's switched on and has something real in it.
  const has: Record<PortfolioSectionKey, boolean> = {
    statement: true,
    works: view.works.length > 0,
    projects: view.projects.length > 0,
    process: data.process.length > 0,
    record: view.record.length > 0,
    contact: true,
  };
  const sections = data.sections
    .filter((s) => s.on && has[s.key])
    .map((s) => s.key);
  const active = useActiveSection(sections);

  return (
    <Layout>
      {view.preview && <PreviewBar />}
      <Cover view={view} sections={sections} />

      {/* The discreet index: numbered, fixed at the edge on wide screens. */}
      {sections.length > 2 && (
        <nav
          aria-label={t("Portfolio sections")}
          className="fixed right-5 top-1/2 z-30 hidden -translate-y-1/2 2xl:block print:hidden"
        >
          <ol className="space-y-2 text-right font-brand text-[11px] uppercase tracking-[0.18em]">
            {sections.map((key, i) => (
              <li key={key}>
                <a
                  href={`#${key}`}
                  aria-current={active === key ? "true" : undefined}
                  className={`group inline-flex items-center gap-2 transition-colors ${active === key ? "text-ink" : "text-ink/45 hover:text-ink"}`}
                >
                  <span className="opacity-0 transition-opacity group-hover:opacity-100 group-aria-[current]:opacity-100">
                    {t(SECTION_TITLES[key])}
                  </span>
                  <span className={active === key ? "text-gold" : ""}>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
      )}

      {sections.map((key, i) => {
        const n = i + 1;
        switch (key) {
          case "statement":
            return <Statement key={key} n={n} view={view} />;
          case "works":
            return <Works key={key} n={n} view={view} />;
          case "projects":
            return <Projects key={key} n={n} view={view} />;
          case "process":
            return <Process key={key} n={n} view={view} />;
          case "record":
            return <Record key={key} n={n} entries={view.record} />;
          case "contact":
            return <Closing key={key} n={n} view={view} />;
        }
      })}
    </Layout>
  );
}

// ── A. Cover ────────────────────────────────────────────────────────────────

function PdfLink({
  view,
  className = "",
}: {
  view: PortfolioView;
  className?: string;
}) {
  const t = useT();
  const pdf = view.data.pdf;
  if (!pdf) return null;
  const mb = pdf.sizeKb
    ? ` · ${(pdf.sizeKb / 1024).toFixed(pdf.sizeKb > 10240 ? 0 : 1)} MB`
    : "";
  return (
    <a
      href={pdf.url}
      download={pdf.name}
      target="_blank"
      rel="noopener"
      data-track="portfolio_pdf"
      className={`${textLink} ${className}`}
    >
      <Download size={15} /> {t("Download the portfolio")}
      <span className="font-normal text-ink/60">(PDF{mb})</span>
    </a>
  );
}

function Cover({
  view,
  sections,
}: {
  view: PortfolioView;
  sections: PortfolioSectionKey[];
}) {
  const t = useT();
  const lang = useLang();
  const [zoom, setZoom] = useState(false);
  const c = view.cover;
  const years = view.works.map((w) => w.artwork.year).filter(Boolean);
  const span = years.length
    ? Math.min(...years) === Math.max(...years)
      ? String(Math.max(...years))
      : `${Math.min(...years)}–${Math.max(...years)}`
    : "";
  const intro =
    (lang === "sw" ? view.data.introSw || view.data.intro : view.data.intro) ||
    t(
      "A selection of paintings, drawings and murals from the Arusha studio of Tanzanian artist Miller Sunday Kitumi.",
    );
  const first = sections.find((s) => s !== "statement") ?? sections[0];

  return (
    <header className={`${container} pb-16 pt-10 md:pb-24 md:pt-14`}>
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="flex flex-col justify-between lg:col-span-5 lg:py-6">
          <div>
            <p className="font-brand text-xs uppercase tracking-[0.24em] text-ink/60">
              {t("Portfolio")}
              {span && <span className="text-ink/40"> · {span}</span>}
            </p>
            <h1 className="mt-6 font-display text-[3.4rem] leading-[0.95] text-ink md:text-[5.5rem]">
              Miller S.K.
            </h1>
            <p className="mt-3 font-display text-2xl italic text-ink/70 md:text-3xl">
              {t("Selected works")}
            </p>
            <p className="mt-8 max-w-md text-lg leading-relaxed text-ink/75">
              {intro}
            </p>
          </div>
          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
            {first && (
              <a href={`#${first}`} className={btnPrimary}>
                {t("Enter the exhibition")} <ArrowDown size={16} />
              </a>
            )}
            <PdfLink view={view} />
          </div>
          <p className="mt-10 text-sm text-ink/55">
            {t("MillerArtz studio · Arusha, Tanzania")}
          </p>
        </div>

        {c && (
          <figure className="lg:col-span-7">
            <button
              type="button"
              onClick={() => setZoom(true)}
              className="group relative block w-full cursor-zoom-in bg-paper p-[6%]"
              aria-label={t("View {title} full screen", { title: t(c.title) })}
            >
              <img
                src={sized(c.image, 1400, 80)}
                srcSet={srcSetFor(c.image, [640, 960, 1400, 2000], 80)}
                sizes="(min-width: 1024px) 58vw, 100vw"
                alt={t("{title} — {medium} by Miller S.K.", {
                  title: t(c.title),
                  medium: t(c.medium),
                })}
                className="mx-auto max-h-[78vh] w-auto object-contain motion-safe:animate-fade"
                fetchPriority="high"
              />
              <Maximize2
                size={18}
                className="absolute right-4 top-4 text-ink/50 opacity-0 transition-opacity group-hover:opacity-100"
              />
            </button>
            <figcaption className="mt-3 flex flex-wrap items-baseline justify-between gap-2 text-sm text-ink/65">
              <span>
                <span className="font-display text-lg italic text-ink">
                  {t(c.title)}
                </span>
                , <WorkFacts artwork={c} />
              </span>
              <Link
                to="/gallery/$id"
                params={{ id: c.id }}
                className="hover:text-ink"
              >
                {t("View the work")} →
              </Link>
            </figcaption>
            {zoom && (
              <SequenceViewer
                items={[{ src: c.image, alt: t(c.title), caption: t(c.title) }]}
                index={0}
                onIndex={() => {}}
                onClose={() => setZoom(false)}
              />
            )}
          </figure>
        )}
      </div>

      {/* The contents, for screens without the fixed index. */}
      {sections.length > 2 && (
        <nav
          aria-label={t("Contents")}
          className="mt-14 border-t border-ink/15 pt-4 2xl:hidden"
        >
          <ol className="flex flex-wrap gap-x-7 gap-y-2 text-sm text-ink/70">
            {sections.map((key, i) => (
              <li key={key}>
                <a href={`#${key}`} className="hover:text-ink">
                  <span className="mr-1.5 font-brand text-xs text-gold">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {t(SECTION_TITLES[key])}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      )}
    </header>
  );
}

// ── B. Statement ────────────────────────────────────────────────────────────

function Statement({ n, view }: { n: number; view: PortfolioView }) {
  const t = useT();
  const lang = useLang();
  const d = view.data;
  const statement = lang === "sw" ? d.statementSw || d.statement : d.statement;
  const thoughts = [
    { title: "Philosophy", body: d.philosophy },
    { title: "Inspirations", body: d.inspirations },
    { title: "Vision", body: d.vision },
  ].filter((x) => x.body);
  const portrait = view.portrait?.image || fallbackPortrait;

  return (
    <section
      id="statement"
      className={`${container} scroll-mt-24 border-t border-ink/15 py-16 md:py-24`}
    >
      <SectionNumber n={n}>{t("Statement")}</SectionNumber>
      <div className="mt-10 grid gap-10 md:grid-cols-12 md:gap-12">
        <figure className="md:col-span-4">
          <img
            src={sized(portrait, 800)}
            srcSet={srcSetFor(portrait, [480, 800, 1100])}
            sizes="(min-width: 768px) 30vw, 100vw"
            alt={t("Miller S.K. in the studio")}
            loading="lazy"
            className="aspect-[4/5] w-full object-cover"
          />
          <figcaption className="mt-3 text-sm text-ink/60">
            {t("Miller Sunday Kitumi — Miller S.K.")}
          </figcaption>
        </figure>
        <div className="md:col-span-7 md:col-start-6">
          {statement ? (
            <Paragraphs
              text={statement}
              className="font-display text-2xl leading-[1.45] text-ink md:text-[1.9rem]"
            />
          ) : (
            <p className="font-display text-2xl leading-[1.45] text-ink md:text-[1.9rem]">
              {t(
                "Miller S.K. is a Tanzanian visual artist working from Arusha, in graphite, charcoal, acrylic and oil, and on walls.",
              )}
            </p>
          )}
          {d.disciplines.length > 0 && (
            <ul className="mt-10 flex flex-wrap gap-x-5 gap-y-2 border-t border-ink/15 pt-4 text-sm text-ink/70">
              {d.disciplines.map((x) => (
                <li key={x}>{t(x)}</li>
              ))}
            </ul>
          )}
          <Link to="/about" className={`${textLink} mt-10`}>
            {t("Read the full biography")} <ArrowRight size={15} />
          </Link>
        </div>
      </div>
      {thoughts.length > 0 && (
        <div
          className={`mt-16 grid gap-10 border-t border-ink/15 pt-10 ${["", "md:grid-cols-1", "md:grid-cols-2", "md:grid-cols-3"][thoughts.length]}`}
        >
          {thoughts.map((x) => (
            <div key={x.title}>
              <h3 className="font-brand text-xs uppercase tracking-[0.2em] text-ink/60">
                {t(x.title)}
              </h3>
              <Paragraphs
                text={x.body}
                className="mt-4 leading-relaxed text-ink/80"
              />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

// ── C. Selected works ──────────────────────────────────────────────────────

type Placed = { artwork: Artwork; index: number };

function Works({ n, view }: { n: number; view: PortfolioView }) {
  const t = useT();
  const [filter, setFilter] = useState<string>("all");
  const [viewing, setViewing] = useState<number | null>(null);

  // Collections in the order the artist set, only those with works in them.
  const groups = useMemo(() => {
    const flat = view.works.map((w, index) => ({ ...w, index }));
    return view.data.collections
      .map((c) => ({ ...c, items: flat.filter((w) => w.collection === c.key) }))
      .filter((c) => c.items.length);
  }, [view]);
  const shown =
    filter === "all" ? groups : groups.filter((g) => g.key === filter);

  const sequence = view.works.map(({ artwork: a }) => ({
    src: a.image,
    alt: t("{title} — {medium} by Miller S.K.", {
      title: t(a.title),
      medium: t(a.medium),
    }),
    caption: (
      <>
        <em>{t(a.title)}</em>, {a.year}
      </>
    ),
  }));

  return (
    <section
      id="works"
      className="scroll-mt-24 border-t border-ink/15 py-16 md:py-24"
    >
      <div className={container}>
        <SectionNumber n={n}>{t("Selected works")}</SectionNumber>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
          <h2 className="max-w-2xl font-display text-4xl leading-tight text-ink md:text-6xl">
            {t("Selected works")}
          </h2>
          {groups.length > 1 && (
            <div
              role="group"
              aria-label={t("Show a collection")}
              className="flex flex-wrap gap-x-5 gap-y-2 text-sm"
            >
              {[
                { key: "all", label: "All", count: view.works.length },
                ...groups.map((g) => ({
                  key: g.key,
                  label: g.label,
                  count: g.items.length,
                })),
              ].map((g) => (
                <button
                  key={g.key}
                  type="button"
                  onClick={() => setFilter(g.key)}
                  aria-pressed={filter === g.key}
                  className={`border-b pb-0.5 transition-colors ${filter === g.key ? "border-ink text-ink" : "border-transparent text-ink/60 hover:text-ink"}`}
                >
                  {t(g.label)} <span className="text-ink/40">{g.count}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {shown.map((g, gi) => (
        <div
          key={g.key}
          id={`collection-${g.key}`}
          className="mt-16 scroll-mt-24 md:mt-24"
        >
          <div
            className={`${container} flex flex-wrap items-baseline gap-x-6 gap-y-2 border-b border-ink/15 pb-4`}
          >
            <span className="font-display text-2xl italic text-gold">
              {toRoman(groups.indexOf(g) + 1)}.
            </span>
            <h3 className="font-display text-3xl text-ink md:text-4xl">
              {t(g.label)}
            </h3>
            {g.blurb && (
              <p className="w-full max-w-2xl text-ink/70 md:ml-auto md:w-auto">
                {g.blurb}
              </p>
            )}
          </div>
          <Hang items={g.items} onView={setViewing} flip={gi % 2 === 1} />
        </div>
      ))}

      {viewing !== null && (
        <SequenceViewer
          items={sequence}
          index={viewing}
          onIndex={setViewing}
          onClose={() => setViewing(null)}
        />
      )}

      <div className={`${container} mt-16`}>
        <Link to="/gallery" className={textLink}>
          {t("See the whole archive in the gallery")} <ArrowRight size={15} />
        </Link>
      </div>
    </section>
  );
}

const toRoman = (n: number) =>
  ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"][
    n - 1
  ] ?? String(n);

/**
 * How a collection is hung: a large piece with its label beside it, then a
 * pair set at different heights, then a single piece pushed off-centre —
 * repeated. Like a wall, not a grid.
 */
function Hang({
  items,
  onView,
  flip,
}: {
  items: Placed[];
  onView: (i: number) => void;
  flip: boolean;
}) {
  const rows: { kind: "feature" | "pair" | "offset"; items: Placed[] }[] = [];
  const pattern: ("feature" | "pair" | "offset")[] = [
    "feature",
    "pair",
    "offset",
  ];
  let i = 0;
  let p = 0;
  while (i < items.length) {
    let kind = pattern[p % pattern.length];
    if (kind === "pair" && items.length - i < 2) kind = "offset";
    const take = kind === "pair" ? 2 : 1;
    rows.push({ kind, items: items.slice(i, i + take) });
    i += take;
    p++;
  }
  return (
    <div className={`${container} mt-10 space-y-20 md:mt-14 md:space-y-28`}>
      {rows.map((row, ri) => {
        const side = (ri + (flip ? 1 : 0)) % 2 === 1;
        if (row.kind === "feature")
          return (
            <div
              key={ri}
              className="grid gap-8 md:grid-cols-12 md:items-end md:gap-12"
            >
              <div className={`md:col-span-8 ${side ? "md:order-2" : ""}`}>
                <WorkImage
                  item={row.items[0]}
                  onView={onView}
                  sizes="(min-width: 768px) 62vw, 100vw"
                  large
                />
              </div>
              <div className={`md:col-span-4 ${side ? "md:order-1" : ""}`}>
                <WorkLabel artwork={row.items[0].artwork} long />
              </div>
            </div>
          );
        if (row.kind === "pair")
          return (
            <div key={ri} className="grid gap-16 md:grid-cols-12 md:gap-12">
              {row.items.map((item, k) => (
                <div
                  key={item.artwork.id}
                  className={
                    k === 0
                      ? `md:col-span-5 ${side ? "md:mt-32" : ""}`
                      : `md:col-span-5 md:col-start-8 ${side ? "" : "md:mt-32"}`
                  }
                >
                  <WorkImage
                    item={item}
                    onView={onView}
                    sizes="(min-width: 768px) 40vw, 100vw"
                  />
                  <WorkLabel artwork={item.artwork} className="mt-5" />
                </div>
              ))}
            </div>
          );
        return (
          <div key={ri} className="grid gap-8 md:grid-cols-12">
            <div
              className={
                side
                  ? "md:col-span-6 md:col-start-2"
                  : "md:col-span-6 md:col-start-6"
              }
            >
              <WorkImage
                item={row.items[0]}
                onView={onView}
                sizes="(min-width: 768px) 48vw, 100vw"
              />
              <WorkLabel artwork={row.items[0].artwork} className="mt-5" long />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function WorkImage({
  item,
  onView,
  sizes,
  large = false,
}: {
  item: Placed;
  onView: (i: number) => void;
  sizes: string;
  large?: boolean;
}) {
  const t = useT();
  const a = item.artwork;
  return (
    <div className="group relative">
      <button
        type="button"
        onClick={() => onView(item.index)}
        className="block w-full cursor-zoom-in bg-paper p-[6%] transition-colors hover:bg-ink/[0.06]"
        aria-label={t("View {title} full screen", { title: t(a.title) })}
      >
        <img
          src={sized(a.image, large ? 1400 : 960, 78)}
          srcSet={srcSetFor(a.image, [480, 640, 960, 1400, 2000], 78)}
          sizes={sizes}
          alt={t("{title} — {medium} by Miller S.K.", {
            title: t(a.title),
            medium: t(a.medium),
          })}
          loading="lazy"
          className={`mx-auto w-auto object-contain ${large ? "max-h-[80vh]" : "max-h-[70vh]"}`}
        />
      </button>
      <SaveButton
        id={a.id}
        title={t(a.title)}
        track="portfolio_save"
        className="absolute right-2 top-2 md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100"
      />
    </div>
  );
}

function WorkLabel({
  artwork: a,
  long = false,
  className = "",
}: {
  artwork: Artwork;
  long?: boolean;
  className?: string;
}) {
  const t = useT();
  return (
    <div className={`text-[15px] leading-relaxed text-ink/70 ${className}`}>
      <h4 className="font-display text-2xl italic leading-tight text-ink md:text-[1.7rem]">
        {t(a.title)}
      </h4>
      <p className="mt-1">
        <WorkFacts artwork={a} />
      </p>
      {a.description && (
        <p
          className={`mt-3 text-ink/75 ${long ? "line-clamp-6" : "line-clamp-3"}`}
        >
          {a.description}
        </p>
      )}
      <p className="mt-3 text-sm">
        <Availability artwork={a} />
      </p>
      <p className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <Link
          to="/gallery/$id"
          params={{ id: a.id }}
          className="border-b border-current pb-0.5 text-ink hover:text-gold"
        >
          {a.status === "available" ? t("View & buy") : t("View the work")}
        </Link>
        <Link
          to="/contact"
          search={{ piece: a.title }}
          data-track="portfolio_enquiry"
          className="text-ink/70 hover:text-ink"
        >
          {t("Enquire")}
        </Link>
      </p>
    </div>
  );
}

// ── D. Projects ────────────────────────────────────────────────────────────

/** While the owner previews, links between portfolio pages stay in preview
 *  (the server still checks it is the owner before showing drafts). */
const previewSearch = (preview: boolean) => (preview ? { preview: true } : {});

function Projects({ n, view }: { n: number; view: PortfolioView }) {
  const t = useT();
  const [lead, ...rest] = view.projects;
  return (
    <section
      id="projects"
      className={`${container} scroll-mt-24 border-t border-ink/15 py-16 md:py-24`}
    >
      <SectionNumber n={n}>{t("Projects")}</SectionNumber>
      <h2 className="mt-6 font-display text-4xl leading-tight text-ink md:text-6xl">
        {t("Projects & case studies")}
      </h2>

      <Link
        to="/portfolio/projects/$slug"
        params={{ slug: lead.slug }}
        search={previewSearch(view.preview)}
        className="group mt-12 grid gap-8 md:grid-cols-12 md:items-end md:gap-12"
      >
        {lead.cover && (
          <span className="block overflow-hidden md:col-span-8">
            <img
              src={sized(lead.cover, 1400, 78)}
              srcSet={srcSetFor(lead.cover, [640, 960, 1400, 2000], 78)}
              sizes="(min-width: 768px) 62vw, 100vw"
              alt={lead.title}
              loading="lazy"
              className="aspect-[3/2] w-full object-cover transition-transform duration-700 motion-safe:group-hover:scale-[1.02]"
            />
          </span>
        )}
        <span className={lead.cover ? "md:col-span-4" : "md:col-span-8"}>
          <span className="block text-sm text-ink/60">
            {[lead.location, lead.year].filter(Boolean).join(" · ")}
          </span>
          <span className="mt-2 block font-display text-3xl leading-tight text-ink md:text-4xl">
            {lead.title}
          </span>
          {lead.summary && (
            <span className="mt-4 block leading-relaxed text-ink/75">
              {lead.summary}
            </span>
          )}
          <span className={`${textLink} mt-6`}>
            {t("Read the case study")} <ArrowUpRight size={15} />
          </span>
        </span>
      </Link>

      {rest.length > 0 && (
        <ul className="mt-16 border-t border-ink/15">
          {rest.map((p) => (
            <li key={p.slug} className="border-b border-ink/15">
              <Link
                to="/portfolio/projects/$slug"
                params={{ slug: p.slug }}
                search={previewSearch(view.preview)}
                className="group grid grid-cols-[5rem_1fr_auto] items-center gap-5 py-5 md:grid-cols-[8rem_1fr_14rem_auto] md:gap-8"
              >
                {p.cover ? (
                  <img
                    src={sized(p.cover, 320)}
                    alt=""
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover"
                  />
                ) : (
                  <span className="aspect-[4/3] w-full bg-paper" />
                )}
                <span>
                  <span className="block font-display text-2xl text-ink group-hover:text-gold">
                    {p.title}
                  </span>
                  {p.summary && (
                    <span className="mt-1 line-clamp-2 block text-sm text-ink/65">
                      {p.summary}
                    </span>
                  )}
                </span>
                <span className="hidden text-sm text-ink/60 md:block">
                  {[p.location, p.year].filter(Boolean).join(" · ")}
                </span>
                <ArrowUpRight
                  size={18}
                  className="text-ink/50 group-hover:text-ink"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Link to="/murals" className={`${textLink} mt-12`}>
        {t("All murals")} <ArrowRight size={15} />
      </Link>
    </section>
  );
}

// ── E. Process ─────────────────────────────────────────────────────────────

function Process({ n, view }: { n: number; view: PortfolioView }) {
  const t = useT();
  const [viewing, setViewing] = useState<number | null>(null);
  const steps = view.data.process;
  return (
    <section
      id="process"
      className="scroll-mt-24 border-t border-ink/15 py-16 md:py-24"
    >
      <div className={container}>
        <SectionNumber n={n}>{t("Process")}</SectionNumber>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-4xl leading-tight text-ink md:text-6xl">
            {t("From the first line to the last")}
          </h2>
          <p className="text-sm text-ink/60">{t("Swipe or scroll →")}</p>
        </div>
      </div>
      <ol className="no-scrollbar mt-12 flex snap-x snap-mandatory gap-6 overflow-x-auto px-4 pb-4 md:gap-10 md:px-8 [&>li:last-child]:mr-4">
        {steps.map((s, i) => (
          <li
            key={i}
            className="w-[78vw] shrink-0 snap-start sm:w-[46vw] lg:w-[30vw]"
          >
            <button
              type="button"
              onClick={() => setViewing(i)}
              className="block w-full cursor-zoom-in"
              aria-label={t("View stage {n} full screen", { n: i + 1 })}
            >
              <img
                src={sized(s.image, 900)}
                srcSet={srcSetFor(s.image, [480, 640, 900, 1300])}
                sizes="(min-width: 1024px) 30vw, 78vw"
                alt={s.caption || t("Stage {n}", { n: i + 1 })}
                loading="lazy"
                className="aspect-[4/5] w-full bg-paper object-cover"
              />
            </button>
            <p className="mt-4 flex gap-3 text-[15px] leading-relaxed text-ink/75">
              <span className="font-brand text-xs leading-6 text-gold">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span>
                {s.caption}
                {s.artworkId && view.titles[s.artworkId] && (
                  <>
                    {s.caption ? " " : ""}
                    <Link
                      to="/gallery/$id"
                      params={{ id: s.artworkId }}
                      className="whitespace-nowrap text-ink underline underline-offset-4 hover:text-gold"
                    >
                      {t(view.titles[s.artworkId])}
                    </Link>
                  </>
                )}
              </span>
            </p>
          </li>
        ))}
      </ol>
      {viewing !== null && (
        <SequenceViewer
          items={steps.map((s, i) => ({
            src: s.image,
            alt: s.caption || t("Stage {n}", { n: i + 1 }),
            caption: s.caption || t("Stage {n}", { n: i + 1 }),
          }))}
          index={viewing}
          onIndex={setViewing}
          onClose={() => setViewing(null)}
        />
      )}
      <div className={`${container} mt-10`}>
        <Link to="/journal" className={textLink}>
          {t("More from the studio in the Journal")} <ArrowRight size={15} />
        </Link>
      </div>
    </section>
  );
}

// ── F. Record ──────────────────────────────────────────────────────────────

function Record({ n, entries }: { n: number; entries: AboutEntryRow[] }) {
  const t = useT();
  const groups = [
    { kind: "exhibition", title: "Exhibitions" },
    { kind: "press", title: "Press & publications" },
    { kind: "collector", title: "Collections" },
    { kind: "testimonial", title: "In their words" },
  ]
    .map((g) => ({ ...g, items: entries.filter((e) => e.kind === g.kind) }))
    .filter((g) => g.items.length);
  return (
    <section
      id="record"
      className={`${container} scroll-mt-24 border-t border-ink/15 py-16 md:py-24`}
    >
      <SectionNumber n={n}>{t("Record")}</SectionNumber>
      <h2 className="mt-6 font-display text-4xl leading-tight text-ink md:text-6xl">
        {t("Exhibitions & recognition")}
      </h2>
      <div className="mt-12 grid gap-14 md:grid-cols-2 md:gap-x-16">
        {groups.map((g) => (
          <div key={g.kind}>
            <h3 className="font-brand text-xs uppercase tracking-[0.2em] text-ink/60">
              {t(g.title)}
            </h3>
            <ul className="mt-4 border-t border-ink/15">
              {g.items.map((e) => (
                <li key={e.id} className="border-b border-ink/15 py-4">
                  {e.kind === "testimonial" ? (
                    <figure>
                      <blockquote className="font-display text-xl italic leading-snug text-ink">
                        “{e.quote}”
                      </blockquote>
                      <figcaption className="mt-2 text-sm text-ink/60">
                        {[e.name, e.place].filter(Boolean).join(", ")}
                      </figcaption>
                    </figure>
                  ) : (
                    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                      <span>
                        {e.url ? (
                          <a
                            href={e.url}
                            target="_blank"
                            rel="noopener"
                            className="font-display text-xl text-ink hover:text-gold"
                          >
                            {e.title || e.name}
                          </a>
                        ) : (
                          <span className="font-display text-xl text-ink">
                            {e.title || e.name}
                          </span>
                        )}
                        {(e.subtitle || e.place) && (
                          <span className="block text-sm text-ink/60">
                            {e.subtitle || e.place}
                          </span>
                        )}
                      </span>
                      {e.date_text && (
                        <span className="text-sm text-ink/60">
                          {e.date_text}
                        </span>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

// ── G. Closing ─────────────────────────────────────────────────────────────

function Closing({ n, view }: { n: number; view: PortfolioView }) {
  const t = useT();
  const rows: {
    label: string;
    note: string;
    to: string;
    search?: Record<string, string | boolean>;
    track?: boolean;
  }[] = [
    {
      label: "Buy an original",
      note: "Works available now, with prices.",
      to: "/gallery",
      search: { available: true },
    },
    {
      label: "Commission a piece",
      note: "A portrait, wildlife or cultural work, made for you.",
      to: "/commissions",
      track: true,
    },
    {
      label: "Commission a mural",
      note: "Lodges, hotels, homes and public walls.",
      to: "/contact",
      search: { type: "Mural" },
      track: true,
    },
    {
      label: "Gallery representation & exhibitions",
      note: "For galleries, curators and art fairs.",
      to: "/contact",
      search: { topic: "Gallery representation" },
      track: true,
    },
    {
      label: "Collaborations",
      note: "Brands, hospitality, design and community projects.",
      to: "/contact",
      search: { topic: "Collaboration" },
      track: true,
    },
    {
      label: "Join the Collector's Circle",
      note: "First sight of new work.",
      to: "/collectors",
    },
  ];
  return (
    <section
      id="contact"
      className={`${container} scroll-mt-24 border-t border-ink/15 py-16 md:py-24`}
    >
      <SectionNumber n={n}>{t("Work with the studio")}</SectionNumber>
      <div className="mt-6 grid gap-10 md:grid-cols-12">
        <div className="md:col-span-4">
          <h2 className="font-display text-4xl leading-tight text-ink md:text-5xl">
            {t("Work with the studio")}
          </h2>
          <p className="mt-5 leading-relaxed text-ink/70">
            {t(
              "Every enquiry is answered by Miller S.K. personally, usually within a day.",
            )}
          </p>
          <PdfLink view={view} className="mt-8" />
        </div>
        <ul className="border-t border-ink/15 md:col-span-7 md:col-start-6">
          {rows.map((r) => (
            <li key={r.label} className="border-b border-ink/15">
              <Link
                to={r.to}
                search={r.search as never}
                data-track={r.track ? "portfolio_enquiry" : undefined}
                className="group flex items-center justify-between gap-6 py-5"
              >
                <span>
                  <span className="block font-display text-2xl text-ink transition-colors group-hover:text-gold md:text-[1.7rem]">
                    {t(r.label)}
                  </span>
                  <span className="mt-1 block text-sm text-ink/60">
                    {t(r.note)}
                  </span>
                </span>
                <ArrowRight
                  size={20}
                  className="shrink-0 text-ink/40 transition-transform group-hover:translate-x-1 group-hover:text-ink"
                />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
