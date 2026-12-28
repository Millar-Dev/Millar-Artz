import {
  createFileRoute,
  Link,
  notFound,
  redirect,
} from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Frame,
  Link2,
  Maximize2,
  MessageCircle,
  Share2,
} from "lucide-react";
import { ZoomViewer } from "@/components/site/ZoomViewer";
import { ViewInYourSpace } from "@/components/site/ViewInYourSpace";
import { ArtworkStage } from "@/components/site/ArtworkStage";
import { SaveButton, WipBadge } from "@/components/site/Editorial";
import { Layout } from "@/components/site/Layout";
import { StatusPill } from "@/components/site/StatusPill";
import {
  canPurchase,
  canShowPrice,
  isWorkInProgress,
  WIP_DETAIL_TEXT,
} from "@/lib/artwork-availability";
import {
  CurrencySelect,
  RateNote,
  useCurrency,
} from "@/components/site/CurrencyProvider";
import { fromArtworkRow, type Artwork } from "@/lib/gallery-data";
import { formatSize, formatSizeShort } from "@/lib/artwork-size";
import { findArtworkRedirect, listArtworks } from "@/lib/data/artworks";
import {
  artworkGraph,
  artworkPath,
  absoluteUrl,
  canonical,
  jsonLd,
  seoMeta,
} from "@/lib/seo";
import { shareImage, sized, srcSetFor } from "@/lib/images";
import { BuyButton, PaymentNote } from "@/components/site/BuyPanel";
import { BeforeAfter } from "@/components/site/BeforeAfter";
import { localizePath, translator, useLang, useT, langOf } from "@/lib/i18n";

/**
 * A page for one painting.
 *
 * The gallery used to show every piece in a pop-up with no address of its
 * own, so a painting couldn't be shared, bookmarked or found in search on its
 * own. Each one now has a real URL, with its title and description in the
 * page head, the painting itself as the link preview, structured data naming
 * the artist, and a way straight to an enquiry about that piece.
 *
 * `gallery_.$id` — the trailing underscore keeps this page out of the gallery
 * route's layout while still living at /gallery/<id>.
 */
export const Route = createFileRoute("/gallery_/$id")({
  loader: async ({ params }) => {
    const all = (await listArtworks()).map(fromArtworkRow);
    const index = all.findIndex((a) => a.id === params.id);
    if (index === -1) {
      // A retired address (the painting was renamed): move permanently, so
      // shared links and search results carry over to the new page.
      const moved = await findArtworkRedirect({ data: params.id });
      if (moved)
        throw redirect({
          to: "/gallery/$id",
          params: { id: moved },
          statusCode: 301,
        });
      throw notFound();
    }
    const artwork = all[index];
    // Same category first, then anything else, so there are always a few to
    // browse on to.
    const others = all.filter((a) => a.id !== artwork.id);
    const sameFirst = [
      ...others.filter((a) => a.category === artwork.category),
      ...others.filter((a) => a.category !== artwork.category),
    ];
    const related = sameFirst.slice(0, 4);
    // A sold or not-for-sale piece is a dead end: whoever is looking at it
    // liked something about it, so offer what they could actually take home.
    const availableNow =
      artwork.status === "available"
        ? []
        : sameFirst.filter((a) => a.status === "available").slice(0, 3);
    return {
      artwork,
      related,
      availableNow,
      previous: all[index - 1] ?? null,
      next: all[index + 1] ?? null,
    };
  },
  head: ({ loaderData, matches }) => {
    if (!loaderData) return {};
    const lang = langOf(matches);
    const t = translator(lang);
    const { artwork: a } = loaderData;
    const medium = t(a.medium).trim();
    const title = t("{title} — {category} by Miller S.K. | MillerArtz", {
      title: a.title,
      category: t(a.categoryLabel),
    }).slice(0, 70);
    // The description is written in the Studio, in English; the Swahili page
    // keeps it and says the rest in Swahili.
    const summary = a.description?.trim()
      ? a.description.trim()
      : t("{medium} by Tanzanian artist Miller S.K.", { medium });
    const size = formatSizeShort(a.widthCm, a.heightCm, t("cm"));
    const description =
      `${summary} ${medium}${size ? `, ${size}` : ""}, ${a.year}. MillerArtz, Arusha, Tanzania.`
        .replace(/\s+/g, " ")
        .slice(0, 158);
    return {
      meta: seoMeta(
        title,
        description,
        artworkPath(a.id),
        {
          url: shareImage(a.image),
          alt: t("{title} — {medium} by Miller S.K.", {
            title: a.title,
            medium,
          }),
        },
        lang,
      ),
      links: [canonical(artworkPath(a.id), lang)],
      scripts: [jsonLd(artworkGraph(a))],
    };
  },
  component: ArtworkPage,
});

function ArtworkPage() {
  const {
    artwork: a,
    related,
    availableNow,
    previous,
    next,
  } = Route.useLoaderData();
  const t = useT();
  const { price } = useCurrency();
  // Only a piece that can be bought shows a price.
  const view = canShowPrice(a) ? price(a.price!, a.currency) : null;
  const wip = isWorkInProgress(a);
  const [zooming, setZooming] = useState(false);
  const [placing, setPlacing] = useState(false);
  const altText = t("{title} — {medium} by Miller S.K.", {
    title: a.title,
    medium: t(a.medium).trim(),
  });

  return (
    <Layout>
      <ArtworkStage
        artwork={a}
        previous={previous}
        next={next}
        altText={altText}
        onZoom={() => setZooming(true)}
      />

      <section
        id="details"
        className="mx-auto w-full max-w-[90rem] scroll-mt-24 px-4 pb-14 pt-10 md:px-8 md:pb-20 md:pt-14"
      >
        <nav
          aria-label="Breadcrumb"
          className="text-sm font-semibold text-ink/70"
        >
          <Link to="/gallery" className="hover:text-ink">
            {t("Gallery")}
          </Link>
          <span className="mx-2 text-ink/30">/</span>
          <Link
            to="/gallery"
            search={{ category: a.category }}
            className="hover:text-ink"
          >
            {t(a.categoryLabel)}
          </Link>
        </nav>

        <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-7">
            {a.beforeImage && (
              <BeforeAfter
                before={a.beforeImage}
                after={a.image}
                alt={altText}
                aspectRatio={
                  a.widthCm && a.heightCm ? a.widthCm / a.heightCm : undefined
                }
              />
            )}
            {/* The full painting, uncropped, on a quiet mat — the stage above
                is for looking; this is for checking the whole edge. */}
            {!a.beforeImage && (
              <button
                type="button"
                onClick={() => setZooming(true)}
                className="group relative block w-full cursor-zoom-in overflow-hidden rounded-2xl bg-paper p-[5%]"
                aria-label={t("View full screen and zoom")}
              >
                <img
                  src={a.image}
                  srcSet={srcSetFor(a.image, [480, 720, 960, 1280], 82)}
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  alt={altText}
                  loading="lazy"
                  className="mx-auto block max-h-[70svh] w-auto max-w-full object-contain shadow-[0_18px_40px_-22px_rgba(8,19,15,0.6)]"
                />
                <span className="glass absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-ink">
                  <Maximize2 size={14} /> {t("Zoom")}
                </span>
              </button>
            )}
            {a.category !== "mural" && (
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setPlacing(true)}
                  className="inline-flex items-center gap-2 rounded-full border border-ink/30 px-4 py-3 text-[15px] text-ink transition-colors hover:border-ink"
                >
                  <Frame size={16} /> {t("View in your space")}
                </button>
                <SaveButton id={a.id} title={t(a.title)} variant="label" />
              </div>
            )}
            {a.category === "mural" && (
              <Link
                to="/murals"
                className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-gold hover:underline"
              >
                {t("See all the murals")} →
              </Link>
            )}
          </div>

          <div className="lg:col-span-5">
            <div className="glass rounded-3xl p-6 md:p-8 lg:sticky lg:top-28">
              <p className="text-sm text-ink/70">{t(a.categoryLabel)}</p>
              <h1 className="mt-3 font-display text-4xl italic leading-tight text-ink md:text-5xl">
                {a.title}
              </h1>
              <p className="mt-2 text-sm text-ink/70">
                {t("by Miller S.K., Arusha, Tanzania")}
              </p>

              {wip && <WipBadge className="mt-4" />}

              {a.description && (
                <p className="mt-6 text-base leading-relaxed text-ink/75">
                  {a.description}
                </p>
              )}

              {/* What a work in progress is, in the artist's own words if set,
                  promising nothing about dates, prices or availability. */}
              {wip && (
                <p className="mt-4 text-base leading-relaxed text-ink/75">
                  {a.studioNote || t(WIP_DETAIL_TEXT)}
                </p>
              )}

              <dl className="mt-8 space-y-3 text-sm text-ink/75">
                <Row label={t("Medium")} value={t(a.medium)} />
                {a.widthCm && (
                  <Row
                    label={t("Dimensions")}
                    value={formatSize(a.widthCm, a.heightCm, {
                      cm: t("cm"),
                      in: t("in"),
                    })}
                  />
                )}
                <Row label={t("Year")} value={String(a.year)} />
                <div className="flex items-center justify-between border-t border-ink/15 pt-3">
                  <dt className="text-sm text-ink/70">{t("Status")}</dt>
                  <dd>
                    <StatusPill status={a.status} />
                  </dd>
                </div>
                {/* A price only when the piece is for sale; a wall is quoted,
                    not priced off a shelf. Otherwise the Status row above
                    already says where the piece stands — no repeating it as
                    a price. */}
                {(view || a.category === "mural") && (
                  <div className="flex items-start justify-between border-t border-ink/15 pt-3">
                    <dt className="text-sm text-ink/70">{t("Price")}</dt>
                    <dd className="text-right">
                      {!view ? (
                        <span className="text-lg font-medium text-ink">
                          {t("Quoted per wall")}
                        </span>
                      ) : (
                        <>
                          <span className="block text-lg font-medium text-ink">
                            {view.display}
                          </span>
                          {view.approximate && (
                            <span className="block text-xs text-ink/70">
                              {view.original}
                            </span>
                          )}
                        </>
                      )}
                    </dd>
                  </div>
                )}
              </dl>

              {view && (
                <div className="mt-4 space-y-2">
                  <CurrencySelect />
                  <RateNote />
                </div>
              )}

              <div className="mt-8 flex flex-wrap gap-3">
                {canPurchase(a) ? (
                  <>
                    <BuyButton artwork={a} />
                    {/* Still there for questions before buying, but no longer
                        the main way forward. */}
                    <Link
                      to="/contact"
                      search={{ type: a.categoryLabel, piece: a.title }}
                      className="rounded-full border border-ink/15 px-5 py-3.5 text-[15px] font-medium text-ink/70 hover:text-ink"
                    >
                      {t("Enquire")}
                    </Link>
                  </>
                ) : wip ? (
                  // A work in progress: enquire about it, no purchase.
                  <Link
                    to="/contact"
                    search={{ type: a.categoryLabel, piece: a.title, intent: "wip" }}
                    className="rounded-full bg-gold px-6 py-3.5 text-[15px] font-medium text-on-gold hover:bg-gold-soft"
                  >
                    {t("Enquire about this artwork")}
                  </Link>
                ) : (
                  <Link
                    to="/contact"
                    search={{ type: a.categoryLabel, piece: a.title }}
                    className="rounded-full bg-gold px-6 py-3.5 text-[15px] font-medium text-on-gold hover:bg-gold-soft"
                  >
                    {t(
                      a.category === "mural"
                        ? "Commission a wall like this"
                        : a.status === "reserved"
                          ? "Enquire about this artwork"
                          : "Commission something similar",
                    )}
                  </Link>
                )}
                <ShareButtons artwork={a} />
              </div>
              {canPurchase(a) && <PaymentNote className="mt-6" />}
            </div>
          </div>
        </div>
      </section>

      {availableNow.length > 0 && (
        <section className="border-t border-ink/15 bg-gallery py-12 md:py-16">
          <div className="mx-auto w-full max-w-[90rem] px-4 md:px-8">
            <h2 className="font-display text-2xl text-ink md:text-3xl">
              {t("Available now")}
            </h2>
            <p className="mt-2 text-sm text-ink/70">
              {t(
                "This one isn't for sale — these are, and they come from the same hand.",
              )}
            </p>
            <div className="mt-8 grid grid-cols-2 gap-5 lg:grid-cols-3">
              {availableNow.map((r: Artwork) => (
                <Link
                  key={r.id}
                  to="/gallery/$id"
                  params={{ id: r.id }}
                  className="group block"
                >
                  <div
                    className="overflow-hidden"
                    style={{
                      aspectRatio:
                        r.widthCm && r.heightCm
                          ? r.widthCm / r.heightCm
                          : 3 / 4,
                    }}
                  >
                    <img
                      src={sized(r.image, 480)}
                      srcSet={srcSetFor(r.image, [320, 480, 640])}
                      sizes="(min-width: 1024px) 30vw, 45vw"
                      alt={r.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500"
                    />
                  </div>
                  <p className="mt-3 truncate font-display text-base italic text-ink">
                    {r.title}
                  </p>
                  {r.price != null && (
                    <p className="truncate text-sm text-ink/70">
                      {price(r.price, r.currency).display}
                    </p>
                  )}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="border-t border-ink/15 bg-paper py-12 md:py-16">
          <div className="mx-auto w-full max-w-[90rem] px-4 md:px-8">
            <h2 className="font-display text-2xl text-ink md:text-3xl">
              {t("More to see")}
            </h2>
            <div className="mt-8 grid grid-cols-2 gap-5 lg:grid-cols-4">
              {related.map((r: Artwork) => (
                <Link
                  key={r.id}
                  to="/gallery/$id"
                  params={{ id: r.id }}
                  className="group block"
                >
                  <div
                    className="overflow-hidden"
                    style={{
                      aspectRatio:
                        r.widthCm && r.heightCm
                          ? r.widthCm / r.heightCm
                          : 3 / 4,
                    }}
                  >
                    <img
                      src={sized(r.image, 480)}
                      srcSet={srcSetFor(r.image, [320, 480, 640])}
                      sizes="(min-width: 1024px) 22vw, 45vw"
                      alt={r.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500"
                    />
                  </div>
                  <p className="mt-3 truncate font-display text-base italic text-ink">
                    {r.title}
                  </p>
                  <p className="truncate text-xs text-ink/70">
                    {t(r.categoryLabel)}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
      {zooming && (
        <ZoomViewer
          src={a.image}
          alt={altText}
          caption={
            <>
              <em className="font-display text-base">{t(a.title)}</em>, {a.year}
            </>
          }
          onClose={() => setZooming(false)}
        />
      )}
      {placing && (
        <ViewInYourSpace
          artwork={a}
          alternatives={[...availableNow, ...related]}
          onClose={() => setPlacing(false)}
        />
      )}
    </Layout>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-t border-ink/15 pt-3">
      <dt className="text-sm text-ink/70">{label}</dt>
      <dd className="text-right">{value}</dd>
    </div>
  );
}

/**
 * Share on WhatsApp — the channel most local clients use — plus the phone's
 * own share sheet where there is one, and copy-link everywhere else.
 */
function ShareButtons({ artwork: a }: { artwork: Artwork }) {
  const [copied, setCopied] = useState(false);
  const lang = useLang();
  const t = translator(lang);
  // Shared in the language it was viewed in.
  const url = absoluteUrl(localizePath(artworkPath(a.id), lang));
  const byline = t("{title} by Miller S.K.", { title: a.title });
  const text = `${byline} — ${url}`;
  // Decided after load: the server can't know, and guessing during render
  // would make the button change as the page hydrates.
  const [canShare, setCanShare] = useState(false);
  useEffect(() => setCanShare(typeof navigator.share === "function"), []);

  async function share() {
    try {
      await navigator.share({
        title: `${a.title} — MillerArtz`,
        text: byline,
        url,
      });
    } catch {
      /* dismissed */
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked */
    }
  }

  const btn =
    "inline-flex items-center gap-2 rounded-full border border-ink/15 px-4 py-3 text-sm font-medium text-ink/75 hover:text-ink";
  return (
    <>
      <a
        href={`https://wa.me/?text=${encodeURIComponent(text)}`}
        target="_blank"
        rel="noopener"
        className={btn}
        aria-label={t("Share on WhatsApp")}
      >
        <MessageCircle size={14} /> {t("Share")}
      </a>
      {canShare ? (
        <button
          type="button"
          onClick={share}
          className={btn}
          aria-label={t("More ways to share")}
        >
          <Share2 size={14} />
        </button>
      ) : (
        <button
          type="button"
          onClick={copy}
          className={btn}
          aria-label={t("Copy link")}
        >
          {copied ? <Check size={14} /> : <Link2 size={14} />}
          {copied ? t("Copied") : ""}
        </button>
      )}
    </>
  );
}
