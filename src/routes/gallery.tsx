import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { srcSetFor } from "@/lib/images";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { ArrowDownUp, Heart, Maximize2, Search, SlidersHorizontal, X, ZoomIn } from "lucide-react";
import { ZoomViewer } from "@/components/site/ZoomViewer";
import { useSavedArtworks } from "@/lib/saved";
import { convert, isCurrency } from "@/lib/currency";
import { Layout } from "@/components/site/Layout";
import {
  ArtworkCaption,
  ArtworkThumb,
  btnPrimary,
  btnSecondary,
  container,
  DisciplineList,
  SaveButton,
  Section,
  textLink,
  WipBadge,
} from "@/components/site/Editorial";
import { CurrencySelect, RateNote, useCurrency } from "@/components/site/CurrencyProvider";
import { BuyButton } from "@/components/site/BuyPanel";
import {
  categories,
  fromArtworkRow,
  STATUS_LABEL,
  type ArtworkCategory,
  type Artwork,
  type ArtworkStatus,
} from "@/lib/gallery-data";
import {
  canPurchase,
  canShowPrice,
  isWorkInProgress,
  WIP_DETAIL_TEXT,
} from "@/lib/artwork-availability";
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
  /** Free-text search, from the bar's search box. */
  q: z.string().max(80).optional(),
  /** Only pieces that can be bought today. Kept for links shared before the
   *  status filter existed. */
  available: z.boolean().optional(),
  /** Preselect the availability filter (e.g. a link to works in progress). */
  status: z
    .enum(["all", "available", "work_in_progress", "reserved", "sold"])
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

/** Media, read from the free-text medium the Studio records. A piece can
 *  match more than one ("Charcoal & Acrylic"). */
const MEDIA = [
  { key: "charcoal", label: "Charcoal & graphite", test: /charcoal|graphite|pencil/i },
  { key: "acrylic", label: "Acrylic", test: /acrylic/i },
  { key: "oil", label: "Oil", test: /\boil\b/i },
  { key: "wood", label: "On wood", test: /wood|log/i },
] as const;
type MediumKey = (typeof MEDIA)[number]["key"];

/** By the longest side, in centimetres. */
const SIZES = [
  { key: "small", label: "Small — up to 50 cm", test: (cm: number) => cm <= 50 },
  { key: "medium", label: "Medium — 51 to 90 cm", test: (cm: number) => cm > 50 && cm <= 90 },
  { key: "large", label: "Large — over 90 cm", test: (cm: number) => cm > 90 },
] as const;
type SizeKey = (typeof SIZES)[number]["key"];

/** Price bands in shillings (prices are compared after conversion, so
 *  shilling- and dollar-priced pieces sort together). */
const PRICE_BANDS = [
  { key: "lt500", max: 500_000 },
  { key: "500to1m", min: 500_000, max: 1_000_000 },
  { key: "gt1m", min: 1_000_000 },
] as const;
type PriceKey = (typeof PRICE_BANDS)[number]["key"];

/** The availability filter: "All works", then the statuses worth browsing by.
 *  not_for_sale pieces still appear under "All works". */
const STATUS_FILTERS = [
  { key: "all", label: "All works" },
  { key: "available", label: "Available" },
  { key: "work_in_progress", label: "Work in Progress" },
  { key: "reserved", label: "Reserved" },
  { key: "sold", label: "Sold" },
] as const;
type StatusFilterKey = (typeof STATUS_FILTERS)[number]["key"];

const SORTS = [
  { key: "curated", label: "Studio order" },
  { key: "newest", label: "Newest first" },
  { key: "price-asc", label: "Price — low to high" },
  { key: "price-desc", label: "Price — high to low" },
  { key: "size-desc", label: "Size — largest first" },
] as const;
type SortKey = (typeof SORTS)[number]["key"];

/**
 * The archive, laid out the way a gallery lists an artist's work: a plain
 * filter line (categories as words, a sort, a "for sale" switch, more filters
 * on request, search), then every piece whole and uncropped on a linen mat
 * with its wall label. A heart saves a piece to the visitor's own list; quick
 * view and full-screen zoom are a tap away without leaving the list.
 */
function Gallery() {
  const t = useT();
  const search = Route.useSearch();
  const { artworks } = Route.useLoaderData();
  const { price, rates } = useCurrency();
  const { ids: savedIds, ready: savedReady } = useSavedArtworks();
  const [category, setCategory] = useState<ArtworkCategory | "all">(search.category ?? "all");
  const [query, setQuery] = useState(search.q ?? "");
  const [statusFilter, setStatusFilter] = useState<StatusFilterKey>(
    search.status ?? (search.available ? "available" : "all"),
  );
  const [savedOnly, setSavedOnly] = useState(false);
  const [media, setMedia] = useState<MediumKey[]>([]);
  const [sizes, setSizes] = useState<SizeKey[]>([]);
  const [prices, setPrices] = useState<PriceKey[]>([]);
  const [sort, setSort] = useState<SortKey>("curated");
  const [moreOpen, setMoreOpen] = useState(false);
  const [viewing, setViewing] = useState<Artwork | null>(null);
  const [zooming, setZooming] = useState<Artwork | null>(null);

  // Arriving from the bar's search box or a "Available now" link updates
  // the filters even when the archive is already open.
  useEffect(() => {
    if (search.q !== undefined) setQuery(search.q);
    if (search.status !== undefined) setStatusFilter(search.status);
    else if (search.available !== undefined) setStatusFilter(search.available ? "available" : "all");
    if (search.category !== undefined) setCategory(search.category);
  }, [search.q, search.available, search.status, search.category]);

  const inShillings = (a: Artwork) =>
    a.price == null ? null : convert(a.price, isCurrency(a.currency) ? a.currency : "TZS", "TZS", rates);
  const longest = (a: Artwork) => Math.max(a.widthCm ?? 0, a.heightCm ?? 0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = artworks.filter((a) => {
      if (category !== "all" && a.category !== category) return false;
      if (q) {
        const hay = [a.title, a.categoryLabel, a.medium, a.description, t(a.categoryLabel), t(a.medium), String(a.year)]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (statusFilter !== "all" && a.status !== statusFilter) return false;
      if (savedOnly && !savedIds.includes(a.id)) return false;
      if (media.length && !media.some((m) => MEDIA.find((x) => x.key === m)!.test.test(a.medium))) return false;
      if (sizes.length) {
        const cm = longest(a);
        if (!cm || !sizes.some((k) => SIZES.find((x) => x.key === k)!.test(cm))) return false;
      }
      if (prices.length) {
        const tzs = canShowPrice(a) ? inShillings(a) : null;
        if (tzs == null) return false;
        if (
          !prices.some((k) => {
            const b = PRICE_BANDS.find((x) => x.key === k)! as { min?: number; max?: number };
            return (b.min === undefined || tzs >= b.min) && (b.max === undefined || tzs < b.max);
          })
        )
          return false;
      }
      return true;
    });
    const priced = (a: Artwork) => (canShowPrice(a) ? inShillings(a) : null);
    const byPrice = (dir: 1 | -1) => (a: Artwork, b: Artwork) => {
      const pa = priced(a);
      const pb = priced(b);
      if (pa == null && pb == null) return a.sortOrder - b.sortOrder;
      if (pa == null) return 1;
      if (pb == null) return -1;
      return (pa - pb) * dir;
    };
    const sorters: Record<SortKey, (a: Artwork, b: Artwork) => number> = {
      curated: (a, b) => a.sortOrder - b.sortOrder,
      newest: (a, b) => b.year - a.year || b.sortOrder - a.sortOrder,
      "price-asc": byPrice(1),
      "price-desc": byPrice(-1),
      "size-desc": (a, b) => longest(b) - longest(a),
    };
    return [...list].sort(sorters[sort]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [artworks, category, query, statusFilter, savedOnly, savedIds, media, sizes, prices, sort, rates, t]);

  const activeCategory = categories.find((c) => c.value === category);
  const extraFilters = media.length + sizes.length + prices.length + (savedOnly ? 1 : 0);
  const toggleIn = <K,>(list: K[], set: (v: K[]) => void, key: K) =>
    set(list.includes(key) ? list.filter((x) => x !== key) : [...list, key]);
  const clearAll = () => {
    setCategory("all");
    setQuery("");
    setStatusFilter("all");
    setSavedOnly(false);
    setMedia([]);
    setSizes([]);
    setPrices([]);
  };
  const priceLabel = (b: { min?: number; max?: number }) => {
    const f = (n: number) => price(n, "TZS").display.replace(/^≈\s*/, "");
    if (b.min === undefined) return t("Under {amount}", { amount: f(b.max!) });
    if (b.max === undefined) return t("Over {amount}", { amount: f(b.min) });
    return `${f(b.min)} – ${f(b.max)}`;
  };
  const chip = (on: boolean) =>
    `border px-3 py-1.5 text-sm transition-colors ${on ? "border-ink bg-ink text-canvas" : "border-ink/25 text-ink/80 hover:border-ink"}`;

  return (
    <Layout>
      <header className={`${container} pb-8 pt-10 md:pt-16`}>
        <p className="text-sm text-ink/70">{t("The Collection")}</p>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <h1 className="font-display text-[2.75rem] leading-[1.02] text-ink md:text-7xl">{t("The Gallery.")}</h1>
          <p className="text-sm text-ink/70" aria-live="polite">
            {t("{shown} of {total} works", { shown: filtered.length, total: artworks.length })}
          </p>
        </div>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink/75">
          {t(
            activeCategory?.value === "all"
              ? "The painting department's living archive — filter by category or search a title, medium or subject."
              : (activeCategory?.blurb ?? ""),
          )}
        </p>
        <Link to="/portfolio" className="mt-4 inline-block text-sm text-ink/70 underline-offset-4 hover:text-ink hover:underline">
          {t("Looking for a shorter, curated selection? See the portfolio →")}
        </Link>
      </header>

      {/* Filter line — sticks under the bar while scrolling the archive. */}
      <div className="sticky top-16 z-30 border-y border-ink/15 bg-canvas md:top-[4.5rem]">
        <div className={`${container} flex flex-col gap-3 py-3`}>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="no-scrollbar -mx-1 flex gap-x-5 overflow-x-auto px-1 text-[15px]">
              {galleryCategories.map((c) => (
                <button
                  key={c.value}
                  onClick={() => setCategory(c.value)}
                  aria-pressed={category === c.value}
                  className={`shrink-0 border-b py-1 transition-colors ${
                    category === c.value ? "border-gold text-ink" : "border-transparent text-ink/70 hover:text-ink"
                  }`}
                >
                  {t(c.label)}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <label className="flex items-center gap-2 text-ink/80">
                <span className="sr-only">{t("Availability")}</span>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as StatusFilterKey)}
                  aria-label={t("Availability")}
                  className="cursor-pointer bg-transparent py-1 text-sm text-ink focus:outline-none focus-visible:ring-1 focus-visible:ring-ink"
                >
                  {STATUS_FILTERS.map((o) => (
                    <option key={o.key} value={o.key}>
                      {t(o.label)}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                aria-expanded={moreOpen}
                aria-controls="more-filters"
                className="inline-flex items-center gap-1.5 text-ink/80 hover:text-ink"
              >
                <SlidersHorizontal size={15} />
                {t("Filters")}
                {extraFilters > 0 && <span className="rounded-full bg-gold px-1.5 text-xs text-on-gold">{extraFilters}</span>}
              </button>
              <label className="flex items-center gap-2 text-ink/80">
                <span className="sr-only">{t("Sort")}</span>
                <ArrowDownUp size={15} aria-hidden="true" />
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortKey)}
                  className="cursor-pointer bg-transparent py-1 text-sm text-ink focus:outline-none focus-visible:ring-1 focus-visible:ring-ink"
                >
                  {SORTS.map((o) => (
                    <option key={o.key} value={o.key}>
                      {t(o.label)}
                    </option>
                  ))}
                </select>
              </label>
              <div className="relative w-full sm:w-56">
                <Search size={14} className="absolute left-0 top-1/2 -translate-y-1/2 text-ink/70" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t("Search artworks...")}
                  aria-label={t("Search artworks...")}
                  className="w-full border-b border-ink/30 bg-transparent py-1.5 pl-6 pr-1 text-[15px] text-ink placeholder:text-ink/70 focus:border-ink focus:outline-none"
                />
              </div>
            </div>
          </div>

          {moreOpen && (
            <div id="more-filters" className="grid gap-5 border-t border-ink/12 pt-4 md:grid-cols-[1fr_1fr_1fr_auto]">
              <fieldset>
                <legend className="mb-2 text-sm text-ink/70">{t("Medium")}</legend>
                <div className="flex flex-wrap gap-2">
                  {MEDIA.map((m) => (
                    <button key={m.key} type="button" aria-pressed={media.includes(m.key)} onClick={() => toggleIn(media, setMedia, m.key)} className={chip(media.includes(m.key))}>
                      {t(m.label)}
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-sm text-ink/70">{t("Size")}</legend>
                <div className="flex flex-wrap gap-2">
                  {SIZES.map((m) => (
                    <button key={m.key} type="button" aria-pressed={sizes.includes(m.key)} onClick={() => toggleIn(sizes, setSizes, m.key)} className={chip(sizes.includes(m.key))}>
                      {t(m.label)}
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-sm text-ink/70">{t("Price (available works)")}</legend>
                <div className="flex flex-wrap gap-2">
                  {PRICE_BANDS.map((b) => (
                    <button key={b.key} type="button" aria-pressed={prices.includes(b.key)} onClick={() => toggleIn(prices, setPrices, b.key)} className={chip(prices.includes(b.key))}>
                      {priceLabel(b)}
                    </button>
                  ))}
                </div>
              </fieldset>
              <div className="flex flex-wrap items-start gap-2 md:flex-col">
                <button
                  type="button"
                  aria-pressed={savedOnly}
                  onClick={() => setSavedOnly((v) => !v)}
                  disabled={savedReady && savedIds.length === 0}
                  className={`${chip(savedOnly)} inline-flex items-center gap-2 disabled:opacity-50`}
                >
                  <Heart size={14} className={savedOnly ? "fill-current" : ""} />
                  {t("Saved ({n})", { n: savedReady ? savedIds.length : 0 })}
                </button>
                <button type="button" onClick={clearAll} className={`${textLink} text-sm text-ink`}>
                  {t("Clear filters")}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* The work */}
      <section className={`${container} py-10 md:py-14`}>
        {filtered.length === 0 ? (
          <div className="max-w-xl py-16">
            <p className="font-display text-4xl text-ink">
              {t(query ? "No works match your search." : "New pieces in this category are coming soon.")}
            </p>
            <p className="mt-3 text-[15px] text-ink/75">{t("Looking for something in this style? A commission can be arranged.")}</p>
            <div className="mt-6 flex flex-wrap gap-6">
              <button onClick={clearAll} className={`${textLink} text-ink`}>
                {t("Clear filters")}
              </button>
              <Link to="/commissions" className={`${textLink} text-gold`}>
                {t("Request this style")}
              </Link>
            </div>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 md:gap-x-8 xl:grid-cols-4">
            {filtered.map((a, i) => (
              <li key={a.id} className="group relative">
                {/* A real link, so each painting's page is reachable and
                    crawlable from the grid. */}
                <Link to="/gallery/$id" params={{ id: a.id }} className="block">
                  <ArtworkThumb
                    artwork={a}
                    sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 50vw"
                    eager={i < 4}
                  />
                </Link>
                {/* Controls sit beside the link, never inside it. Always
                    shown on touch screens, which have no hover. */}
                <div className="absolute right-2 top-2 flex flex-col gap-1.5 transition-opacity md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
                  <SaveButton id={a.id} title={t(a.title)} />
                  <button
                    type="button"
                    aria-label={t("Quick view of {title}", { title: a.title })}
                    onClick={() => setViewing(a)}
                    className="flex h-9 w-9 items-center justify-center bg-canvas/90 text-ink hover:text-gold"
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
            <p className="text-sm text-ink/70">{t("Looking for a wall?")}</p>
            <p className="mt-2 font-display text-3xl text-ink md:text-4xl">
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
            <span className="block text-sm text-ink/70">{t("Beyond the Canvas")}</span>
            {t("One threshold, five disciplines. Painting has a gallery here; the other four are open for commission and the conversation can start now.")}
          </>
        }
      >
        <DisciplineList linkTo="page" />
      </Section>

      {/* Custom Orders */}
      <section id="custom-orders" className="border-t border-ink/15 bg-paper text-ink">
        <div className={`${container} grid gap-8 py-14 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:py-20`}>
          <div className="max-w-2xl">
            <p className="text-sm text-ink/70">{t("Custom Orders")}</p>
            <h2 className="mt-2 font-display text-5xl leading-tight">{t("Commission a piece.")}</h2>
            <p className="mt-5 text-lg leading-relaxed text-ink/80">
              {t("Share your reference photos, describe the artwork you're imagining, and choose your preferred size and medium. We'll return with a quotation and timeline.")}
            </p>
          </div>
          <Link to="/commissions" className={btnPrimary}>
            {t("Start a commission")}
          </Link>
        </div>
      </section>

      {viewing && (
        <Lightbox
          artwork={viewing}
          onClose={() => setViewing(null)}
          onZoom={() => {
            setZooming(viewing);
            setViewing(null);
          }}
        />
      )}
      {zooming && (
        <ZoomViewer
          src={zooming.image}
          alt={t(zooming.title)}
          caption={
            <>
              <em className="font-display text-base not-italic">{t(zooming.title)}</em>, {zooming.year}
            </>
          }
          onClose={() => setZooming(null)}
        />
      )}
    </Layout>
  );
}

function Lightbox({
  artwork,
  onClose,
  onZoom,
}: {
  artwork: Artwork;
  onClose: () => void;
  onZoom: () => void;
}) {
  const { price } = useCurrency();
  const t = useT();
  // Close on Escape and lock the background from scrolling while the
  // full-screen Quick View is open (keyboard accessibility + scroll trap).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);
  const wip = isWorkInProgress(artwork);
  const showPrice = canShowPrice(artwork);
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
        <button type="button" onClick={onZoom} className="group/zoom relative mx-auto block cursor-zoom-in" aria-label={t("View full screen and zoom")}>
          <img
            src={artwork.image}
            srcSet={srcSetFor(artwork.image, [720, 960, 1280, 1600], 82)}
            sizes="(min-width: 768px) 70vw, 100vw"
            alt={t(artwork.title)}
            className="max-h-[84vh] w-auto max-w-full object-contain"
          />
          {wip && <WipBadge className="absolute left-3 top-3" />}
          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 bg-canvas/90 px-2.5 py-1.5 text-sm text-ink">
            <Maximize2 size={14} /> {t("Zoom")}
          </span>
        </button>
        <div className="text-ink">
          <p className="text-sm text-ink/70">{t(artwork.categoryLabel)}</p>
          <h3 className="mt-2 font-display text-4xl italic">{t(artwork.title)}</h3>
          <p className="mt-5 text-[15px] leading-relaxed text-ink/75">{artwork.description}</p>
          {wip && (
            <p className="mt-3 text-[15px] leading-relaxed text-ink/75">
              {artwork.studioNote || t(WIP_DETAIL_TEXT)}
            </p>
          )}
          <dl className="mt-6 border-t border-ink/15 text-sm">
            {rows.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-ink/15 py-2.5">
                <dt className="text-ink/70">{t(k)}</dt>
                <dd className="text-right">{v}</dd>
              </div>
            ))}
            {/* A price only where a piece is actually for sale — never a
                status repeated as if it were a price. */}
            {showPrice && (
              <div className="flex justify-between gap-4 border-b border-ink/15 py-2.5">
                <dt className="text-ink/70">{t("Price")}</dt>
                <dd className="text-right">
                  <span className="block text-base font-medium">
                    {price(artwork.price!, artwork.currency).display}
                  </span>
                  {price(artwork.price!, artwork.currency).approximate && (
                    <span className="block text-xs text-ink/70">
                      {price(artwork.price!, artwork.currency).original}
                    </span>
                  )}
                </dd>
              </div>
            )}
          </dl>
          {showPrice && <RateNote className="mt-3 text-ink/70" />}
          <div className="mt-6 flex flex-wrap gap-3">
            {canPurchase(artwork) && <BuyButton artwork={artwork} />}
            <Link
              to="/contact"
              search={{
                type: artwork.categoryLabel,
                piece: artwork.title,
                ...(wip ? { intent: "wip" as const } : {}),
              }}
              className={canPurchase(artwork) ? `${btnSecondary} text-ink` : btnPrimary}
            >
              {t(
                canPurchase(artwork)
                  ? "Enquire"
                  : wip
                    ? "Enquire about this artwork"
                    : "Commission something similar",
              )}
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
