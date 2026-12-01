import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { sized, srcSetFor } from "@/lib/images";
import { useMemo, useState } from "react";
import { z } from "zod";
import { Search, X, ZoomIn } from "lucide-react";
import { Layout } from "@/components/site/Layout";
import {
  ArtworkCaption,
  btnPrimary,
  btnSecondary,
  container,
  DisciplineList,
  Section,
  textLink,
} from "@/components/site/Editorial";
import { CurrencySelect, RateNote, useCurrency } from "@/components/site/CurrencyProvider";
import { BuyButton } from "@/components/site/BuyPanel";
import {
  categories,
  fromArtworkRow,
  STATUS_LABEL,
  type ArtworkCategory,
  type Artwork,
} from "@/lib/gallery-data";
import { listArtworks } from "@/lib/data/artworks";
import { artworkListGraph, canonical, jsonLd, seoMeta } from "@/lib/seo";
import { translate, useT, langOf } from "@/lib/i18n";
import { formatSize } from "@/lib/artwork-size";

const gallerySearchSchema = z.object({
  category: z
    .enum([
      "all",
      "hyperrealism",
      "portraits",
      "wildlife",
      "traditional",
      "abstract",
      "illusional",
      "mural",
      "modern",
      "cartoons",
    ])
    .optional(),
});

export const Route = createFileRoute("/gallery")({
  validateSearch: gallerySearchSchema,
  // Murals moved to a page of their own; an old link to the mural filter
  // should land there rather than on an empty grid.
  beforeLoad: ({ search }) => {
    if (search.category === "mural") throw redirect({ to: "/murals" });
  },
  loader: async () => {
    const rows = await listArtworks();
    // Walls aren't browsed beside 30 × 45 cm portraits — see /murals.
    return { artworks: rows.map(fromArtworkRow).filter((a) => a.category !== "mural") };
  },
  head: ({ loaderData, matches }) => ({
    meta: seoMeta(
      translate(langOf(matches), "Art Gallery — Tanzanian Paintings & Portraits | MillerArtz"),
      translate(langOf(matches), "Browse the MillerArtz gallery: hyperrealistic portraits, wildlife paintings, murals and abstract works by Miller S.K., a Tanzanian artist in Arusha."),
      "/gallery",
      undefined,
      langOf(matches),
    ),
    links: [canonical("/gallery", langOf(matches))],
    // Each piece described as a VisualArtwork so the collection can surface
    // in image and rich results rather than as one opaque page.
    scripts: [jsonLd(artworkListGraph(loaderData?.artworks ?? []))],
  }),
  component: Gallery,
});

/** Everything except murals, which have their own page. */
const galleryCategories = categories.filter((c) => c.value !== "mural");

/**
 * The archive. Laid out the way a gallery lists an artist's available work:
 * a plain filter line (categories as words, a "for sale" switch, currency,
 * search), then every piece whole and uncropped on a pale mat, with its label
 * underneath. Quick view stays for a closer look without leaving the list.
 */
function Gallery() {
  const t = useT();
  const search = Route.useSearch();
  const { artworks } = Route.useLoaderData();
  const [category, setCategory] = useState<ArtworkCategory | "all">(
    search.category ?? "all",
  );
  const [query, setQuery] = useState("");
  const [forSaleOnly, setForSaleOnly] = useState(false);
  const [viewing, setViewing] = useState<Artwork | null>(null);

  const filtered = useMemo(() => {
    return artworks.filter((a) => {
      const matchesCat = category === "all" || a.category === category;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.categoryLabel.toLowerCase().includes(q) ||
        a.medium.toLowerCase().includes(q) ||
        t(a.categoryLabel).toLowerCase().includes(q) ||
        t(a.medium).toLowerCase().includes(q);
      const matchesSale = !forSaleOnly || a.status === "available";
      return matchesCat && matchesQuery && matchesSale;
    });
  }, [artworks, category, query, forSaleOnly, t]);

  const activeCategory = categories.find((c) => c.value === category);

  return (
    <Layout>
      <header className={`${container} pb-8 pt-10 md:pt-16`}>
        <p className="text-sm text-ink/60">{t("The Collection")}</p>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <h1 className="font-display text-[2.6rem] leading-[1.05] text-ink md:text-7xl">
            {t("The Gallery.")}
          </h1>
          <p className="text-sm text-ink/60">
            {filtered.length} / {artworks.length}
          </p>
        </div>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink/75">
          {t(
            activeCategory?.value === "all"
              ? "The painting department's living archive — filter by category or search a title, medium or subject."
              : (activeCategory?.blurb ?? ""),
          )}
        </p>
      </header>

      {/* Filter line — sticks under the bar while scrolling the archive. */}
      <div className="sticky top-16 z-30 border-y border-ink/15 bg-canvas">
        <div className={`${container} flex flex-col gap-3 py-3 lg:flex-row lg:items-center lg:justify-between`}>
          <div className="no-scrollbar -mx-1 flex gap-x-5 overflow-x-auto px-1 text-[15px]">
            {galleryCategories.map((c) => (
              <button
                key={c.value}
                onClick={() => setCategory(c.value)}
                aria-pressed={category === c.value}
                className={`shrink-0 border-b py-1 transition-colors ${
                  category === c.value
                    ? "border-ink text-ink"
                    : "border-transparent text-ink/60 hover:text-ink"
                }`}
              >
                {t(c.label)}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <label className="flex cursor-pointer items-center gap-2 text-ink/80">
              <input
                type="checkbox"
                checked={forSaleOnly}
                onChange={() => setForSaleOnly((v) => !v)}
                className="h-4 w-4 accent-[var(--color-gold)]"
              />
              {t("Available to buy")}
            </label>
            <CurrencySelect />
            <div className="relative w-full sm:w-56">
              <Search size={14} className="absolute left-0 top-1/2 -translate-y-1/2 text-ink/60" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("Search artworks...")}
                aria-label={t("Search artworks...")}
                className="w-full border-b border-ink/30 bg-transparent py-1.5 pl-6 pr-1 text-[15px] text-ink placeholder:text-ink/50 focus:border-ink focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* The work */}
      <section className={`${container} py-10 md:py-14`}>
        {filtered.length === 0 ? (
          <div className="max-w-xl py-16">
            <p className="font-display text-3xl text-ink">
              {t(
                query
                  ? "No works match your search."
                  : "New pieces in this category are coming soon.",
              )}
            </p>
            <p className="mt-3 text-[15px] text-ink/70">
              {t("Looking for something in this style? A commission can be arranged.")}
            </p>
            <div className="mt-6 flex flex-wrap gap-6">
              <button
                onClick={() => {
                  setCategory("all");
                  setQuery("");
                }}
                className={`${textLink} text-ink`}
              >
                {t("Clear filters")}
              </button>
              <Link
                to="/contact"
                search={{
                  type: activeCategory?.value !== "all" ? activeCategory?.value : undefined,
                }}
                className={`${textLink} text-gold`}
              >
                {t("Request this style")}
              </Link>
            </div>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 md:gap-x-8 xl:grid-cols-4">
            {filtered.map((a) => (
              <li key={a.id} className="group">
                <div className="relative">
                  {/* A real link, so each painting's page is reachable and
                      crawlable from the grid. */}
                  <Link
                    to="/gallery/$id"
                    params={{ id: a.id }}
                    className="flex aspect-[4/5] items-center justify-center bg-paper p-[7%] transition-colors hover:bg-ink/[0.07]"
                  >
                    <img
                      src={sized(a.image, 640)}
                      srcSet={srcSetFor(a.image)}
                      sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 50vw"
                      alt={t(a.title)}
                      loading="lazy"
                      className="max-h-full max-w-full object-contain"
                    />
                  </Link>
                  {/* Quick view without leaving the list. Always shown on
                      touch screens, which have no hover. */}
                  <button
                    type="button"
                    aria-label={t("Quick view of {title}", { title: a.title })}
                    onClick={() => setViewing(a)}
                    className="absolute bottom-2 right-2 bg-canvas p-2 text-ink transition-opacity md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100"
                  >
                    <ZoomIn size={16} />
                  </button>
                </div>
                <Link to="/gallery/$id" params={{ id: a.id }} className="mt-3 block hover:[&_.font-display]:text-gold">
                  <ArtworkCaption artwork={a} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Murals are a different proposition — scale, a client's wall, a
          quotation — so they get a door of their own rather than a tile. */}
      <section className="border-y border-ink/15 bg-paper">
        <div className={`${container} flex flex-wrap items-end justify-between gap-6 py-10`}>
          <div>
            <p className="text-sm text-ink/60">{t("Looking for a wall?")}</p>
            <p className="mt-2 font-display text-2xl text-ink md:text-3xl">
              {t("Murals have a page of their own — with the wall before and after.")}
            </p>
          </div>
          <Link to="/murals" className={`${btnSecondary} text-ink`}>
            {t("See the murals")}
          </Link>
        </div>
      </section>

      <Section
        title={t("One threshold, five disciplines.")}
        intro={
          <>
            <span className="block text-sm text-ink/60">{t("Beyond the Canvas")}</span>
            {t("One threshold, five disciplines. Painting has a gallery here; the other four are open for commission and the conversation can start now.")}
          </>
        }
      >
        <DisciplineList linkTo="contact" />
      </Section>

      {/* Custom Orders */}
      <section id="custom-orders" className="border-t border-ink/15 bg-paper text-ink">
        <div className={`${container} grid gap-8 py-14 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:py-20`}>
          <div className="max-w-2xl">
            <p className="text-sm text-ink/60">{t("Custom Orders")}</p>
            <h2 className="mt-2 font-display text-4xl leading-tight md:text-5xl">
              {t("Commission a piece.")}
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-ink/80">
              {t("Share your reference photos, describe the artwork you're imagining, and choose your preferred size and medium. We'll return with a quotation and timeline.")}
            </p>
          </div>
          <Link to="/contact" search={{ type: "commission" }} className={btnPrimary}>
            {t("Start a commission")}
          </Link>
        </div>
      </section>

      {viewing && <Lightbox artwork={viewing} onClose={() => setViewing(null)} />}
    </Layout>
  );
}

function Lightbox({
  artwork,
  onClose,
}: {
  artwork: Artwork;
  onClose: () => void;
}) {
  const { price } = useCurrency();
  const t = useT();
  const rows: [string, React.ReactNode][] = [
    ["Medium", t(artwork.medium)],
    ...(artwork.widthCm
      ? ([["Dimensions", formatSize(artwork.widthCm, artwork.heightCm, { cm: t("cm"), in: t("in") })]] as [string, React.ReactNode][])
      : []),
    ["Year", artwork.year],
    ["Status", t(STATUS_LABEL[artwork.status])],
  ];
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={artwork.title}
      className="fixed inset-0 z-[100] overflow-auto bg-canvas"
      onClick={onClose}
    >
      <button
        onClick={onClose}
        className="fixed right-4 top-4 z-10 flex items-center gap-2 bg-canvas px-3 py-2 text-sm text-ink md:right-8 md:top-6"
      >
        {t("Close")} <X size={18} />
      </button>
      <div
        className="mx-auto grid min-h-full w-full max-w-[90rem] gap-8 px-4 py-16 md:grid-cols-[minmax(0,1fr)_20rem] md:items-center md:px-8"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={artwork.image}
          srcSet={srcSetFor(artwork.image, [720, 960, 1280, 1600], 82)}
          sizes="(min-width: 768px) 70vw, 100vw"
          alt={t(artwork.title)}
          className="mx-auto max-h-[84vh] w-auto max-w-full object-contain"
        />
        <div className="text-ink">
          <p className="text-sm text-ink/60">{t(artwork.categoryLabel)}</p>
          <h3 className="mt-2 font-display text-4xl italic">{t(artwork.title)}</h3>
          <p className="mt-5 text-[15px] leading-relaxed text-ink/75">{artwork.description}</p>
          <dl className="mt-6 border-t border-ink/15 text-sm">
            {rows.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-ink/15 py-2.5">
                <dt className="text-ink/60">{t(k)}</dt>
                <dd className="text-right">{v}</dd>
              </div>
            ))}
            <div className="flex justify-between gap-4 border-b border-ink/15 py-2.5">
              <dt className="text-ink/60">{t("Price")}</dt>
              <dd className="text-right">
                {artwork.status !== "available" || artwork.price == null ? (
                  t(STATUS_LABEL[artwork.status])
                ) : (
                  <>
                    <span className="block text-base font-medium">
                      {price(artwork.price, artwork.currency).display}
                    </span>
                    {/* The set price stays visible beside any conversion. */}
                    {price(artwork.price, artwork.currency).approximate && (
                      <span className="block text-xs text-ink/60">
                        {price(artwork.price, artwork.currency).original}
                      </span>
                    )}
                  </>
                )}
              </dd>
            </div>
          </dl>
          {artwork.status === "available" && artwork.price != null && (
            <RateNote className="mt-3 text-ink/60" />
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            {artwork.status === "available" && <BuyButton artwork={artwork} />}
            <Link
              to="/contact"
              search={{ type: artwork.categoryLabel, piece: artwork.title }}
              className={artwork.status === "available" ? `${btnSecondary} text-ink` : btnPrimary}
            >
              {t(artwork.status === "available" ? "Enquire" : "Commission something similar")}
            </Link>
            <Link to="/gallery/$id" params={{ id: artwork.id }} className={`${textLink} self-center text-ink`}>
              {t("View full page")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
