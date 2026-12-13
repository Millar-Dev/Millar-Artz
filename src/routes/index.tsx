import { createFileRoute, Link, useLoaderData } from "@tanstack/react-router";
import type { CSSProperties, ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { sized, srcSetFor } from "@/lib/images";
import { Layout } from "@/components/site/Layout";
import { useCurrency } from "@/components/site/CurrencyProvider";
import { ArchWindow, BrandMark } from "@/components/site/BrandLogo";
import { BeforeAfter } from "@/components/site/BeforeAfter";
import {
  ArtworkCaption,
  btnPrimary,
  btnSecondary,
  container,
  DisciplineList,
  SaveButton,
  StepsList,
  textLink,
} from "@/components/site/Editorial";
import {
  categories,
  commissionSteps,
  fromArtworkRow,
  STATUS_LABEL,
} from "@/lib/gallery-data";
import type { Artwork, ArtworkCategory } from "@/lib/gallery-data";
import { formatSizeShort } from "@/lib/artwork-size";
import { listArtworks } from "@/lib/data/artworks";
import { fromLearnRow, listLearnPosts } from "@/lib/data/learn";
import { getSiteImage } from "@/lib/data/site-images";
import {
  homeSectionOrder,
  SETTING_DEFAULTS,
  type HomeSectionKey,
  type SiteSettings,
} from "@/lib/data/site-settings";
import { canonical, seoMeta } from "@/lib/seo";
import { translator, langOf, useLang, useT } from "@/lib/i18n";
import silenced720 from "@/assets/home/silenced-720.webp";
import silenced1078 from "@/assets/home/silenced-1078.webp";
import silencedDetail from "@/assets/home/silenced-detail.webp";
import portraitFallback from "@/assets/me-portrait.jpg";

/**
 * The front door: an exhibition, not a directory.
 *
 * It opens on one finished piece hung on the ivory wall with its label beside
 * it, and the studio introducing itself in a few lines. Below that, in the
 * order (and with the sections) chosen in the Studio: the same piece seen
 * close inside the arch; selected works hung to scale; the collections; a
 * mural, before and after; the five departments; the artist; the journal;
 * the Collector's Circle; and the way in to a commission.
 *
 * Everything shown is real: artworks, their measurements and prices come from
 * the archive, the portrait from the About page, the journal from published
 * notes. A section with nothing to show is left out rather than faked.
 */
export const Route = createFileRoute("/")({
  loader: async () => {
    const [rows, posts, portrait] = await Promise.all([
      listArtworks(),
      listLearnPosts(),
      getSiteImage({ data: "about_portrait" }),
    ]);
    return {
      artworks: rows.map(fromArtworkRow),
      posts: posts.map(fromLearnRow).slice(0, 3),
      portrait: portrait?.image_path || null,
    };
  },
  head: ({ matches }) => {
    const lang = langOf(matches);
    const t = translator(lang);
    return {
      meta: seoMeta(
        t("MillerArtz — Miller S.K., Tanzanian Artist in Arusha"),
        t(
          "The Arusha studio of Tanzanian artist Miller S.K. (Miller Sunday Kitumi) — hyperrealistic paintings, portraits and wildlife art for collectors worldwide.",
        ),
        "/",
        undefined,
        lang,
      ),
      links: [canonical("/", lang)],
    };
  },
  component: Home,
});

/** The default opening piece. Its photograph ships with the site (cut to
 *  size, plus the detail used inside the arch), so the opening never waits on
 *  the database; the record is only a fallback for its label. */
const SILENCED = "silenced";
const SILENCED_FALLBACK = {
  title: "Silenced",
  year: 2026,
  medium: "Charcoal on Canvas",
  widthCm: 35,
  heightCm: 50,
};

/** How many pieces hang in "Selected works". */
const HANG_COUNT = 7;

/** Walls are measured in metres; 500 × 300 cm means nothing on a building. */
function wallSize(a: Artwork, t: ReturnType<typeof useT>) {
  if (!a.widthCm || !a.heightCm) return "";
  const m = (n: number) => String(Math.round(n) / 100);
  return t("{width} × {height} m of wall", {
    width: m(a.widthCm),
    height: m(a.heightCm),
  });
}

function Home() {
  const t = useT();
  const lang = useLang();
  const { price } = useCurrency();
  const { artworks, posts, portrait } = Route.useLoaderData();
  const settings = (useLoaderData({
    from: "__root__",
    structuralSharing: false,
  }) ?? SETTING_DEFAULTS) as SiteSettings;
  const byId = (id: string) => artworks.find((a) => a.id === id);

  // ── The opening piece ──────────────────────────────────────────────────
  const chosen = settings.home_hero_id
    ? byId(settings.home_hero_id)
    : undefined;
  const silencedRecord = byId(SILENCED);
  const heroIsSilenced = !chosen || chosen.id === SILENCED;
  const heroRecord = heroIsSilenced ? silencedRecord : chosen;
  const hero = heroIsSilenced
    ? { ...SILENCED_FALLBACK, ...(silencedRecord ?? {}) }
    : chosen!;
  const heroSize = formatSizeShort(hero.widthCm, hero.heightCm, t("cm"));
  const heroStatus = heroRecord
    ? heroRecord.status === "available" && heroRecord.price != null
      ? `${t("Available")} · ${price(heroRecord.price, heroRecord.currency).display}`
      : t(STATUS_LABEL[heroRecord.status])
    : "";
  const custom = (en: string, sw: string) => (lang === "sw" ? sw || en : en);
  const heroTitle =
    custom(settings.home_hero_title, settings.home_hero_title_sw) ||
    t("Drawn and painted by hand in Arusha.");
  const heroText =
    custom(settings.home_hero_text, settings.home_hero_text_sw) ||
    t(
      "I'm Miller S.K. Most of my work is charcoal and acrylic: faces close enough to show every tear, East African wildlife, and murals painted straight onto the wall.",
    );

  // ── Selected works: the Studio's choice, or pieces for sale then featured.
  const chosenIds = (settings.home_selected_ids ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const rank = (a: Artwork) =>
    Number(a.status === "available") * 2 + Number(a.featured);
  const selected = (
    chosenIds.length
      ? chosenIds.map(byId).filter((a): a is Artwork => Boolean(a))
      : [...artworks]
          .filter((a) => a.category !== "mural" && a.id !== heroRecord?.id)
          .sort((a, b) => rank(b) - rank(a) || a.sortOrder - b.sortOrder)
  )
    .filter((a) => a.widthCm && a.heightCm)
    .slice(0, HANG_COUNT);
  const tallest = Math.max(0, ...selected.map((a) => a.heightCm ?? 0));

  // ── Collections that actually have work in them ─────────────────────────
  const collections = categories
    .filter((c) => c.value !== "all" && c.value !== "mural")
    .map((c) => ({
      ...c,
      works: artworks.filter((a) => a.category === c.value),
    }))
    .filter((c) => c.works.length >= 2)
    .sort((a, b) => b.works.length - a.works.length)
    .slice(0, 5);

  // ── One wall: a mural with its "before" photo first, else the largest. ──
  const murals = artworks.filter((a) => a.category === "mural");
  const mural = [...murals].sort(
    (a, b) =>
      Number(Boolean(b.beforeImage)) - Number(Boolean(a.beforeImage)) ||
      (b.widthCm ?? 0) * (b.heightCm ?? 0) -
        (a.widthCm ?? 0) * (a.heightCm ?? 0),
  )[0];

  const sections: Record<HomeSectionKey, () => ReactNode> = {
    closeup: () =>
      heroIsSilenced ? (
        <section
          key="closeup"
          className="border-t border-ink/15 bg-paper py-16 md:py-24"
        >
          <div
            className={`${container} grid max-w-6xl items-center gap-10 md:grid-cols-[auto_minmax(0,1fr)] md:gap-16`}
          >
            <ArchWindow
              src={silencedDetail}
              alt={t(
                "Detail of Silenced: the eye, the tear and a fingertip, with the canvas weave visible through the charcoal",
              )}
              className="mx-auto h-auto w-[min(70vw,17rem)] text-ink md:w-[19rem] lg:w-[23rem]"
            />
            <div className="max-w-lg">
              <h2 className="font-display text-[2.4rem] leading-tight text-ink md:text-6xl">
                {t("The tear is charcoal.")}
              </h2>
              <p className="mt-5 text-base leading-relaxed text-ink/80 md:text-lg">
                {t(
                  "So is every crease in those knuckles. Silenced is drawn by hand on canvas, built up stroke by stroke, and up close you can still see the weave of the canvas under the shading.",
                )}
              </p>
              <p className="mt-4 text-base leading-relaxed text-ink/80 md:text-lg">
                {t(
                  "Commissioned portraits are made the same way, by the same hand.",
                )}
              </p>
              <Link
                to="/commissions"
                search={{ type: "portrait" }}
                className={`${textLink} mt-7 text-gold`}
              >
                {t("Ask about a portrait")}
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </section>
      ) : null,

    selected: () =>
      selected.length > 0 ? (
        <section
          key="selected"
          className="border-t border-ink/15 py-16 md:py-24"
        >
          <div className={container}>
            <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
              <div className="max-w-xl">
                <h2 className="font-display text-[2.4rem] leading-tight text-ink md:text-6xl">
                  {t("Selected works")}
                </h2>
                <p className="mt-4 text-base leading-relaxed text-ink/75">
                  {t(
                    "Hung to scale with each other: every size is a real measurement, so a 90 cm canvas is drawn twice as wide as a 45 cm one.",
                  )}
                </p>
              </div>
              <Link to="/gallery" className={`${textLink} text-gold`}>
                {t("Explore the collection")}
                <ArrowRight size={15} />
              </Link>
            </div>
            <div className="no-scrollbar -mx-4 mt-12 overflow-x-auto px-4 [--cm:2.5px] md:mx-0 md:overflow-visible md:px-0 md:[--cm:3.3px] xl:[--cm:4px]">
              <ul className="flex w-max items-start gap-x-8 gap-y-14 md:w-auto md:flex-wrap md:justify-center md:gap-x-12">
                {selected.map((a) => (
                  <li key={a.id} className="group relative min-w-[8.5rem]">
                    <Link
                      to="/gallery/$id"
                      params={{ id: a.id }}
                      className="block"
                    >
                      {/* Fixed-height box, image centred in it: one centre line. */}
                      <span
                        className="flex items-center justify-center"
                        style={
                          {
                            height: `calc(var(--cm) * ${tallest})`,
                          } as CSSProperties
                        }
                      >
                        <img
                          src={sized(a.image, 640)}
                          srcSet={srcSetFor(a.image, [320, 480, 640, 960])}
                          sizes="(min-width: 1280px) 360px, (min-width: 768px) 300px, 230px"
                          alt={t(a.title)}
                          loading="lazy"
                          className="block object-cover shadow-[0_14px_28px_-18px_rgba(46,22,32,0.55)]"
                          style={{
                            width: `calc(var(--cm) * ${a.widthCm})`,
                            height: `calc(var(--cm) * ${a.heightCm})`,
                          }}
                        />
                      </span>
                      <ArtworkCaption
                        artwork={a}
                        className="mt-4 max-w-[15rem] text-[13px]"
                      />
                    </Link>
                    <SaveButton
                      id={a.id}
                      title={t(a.title)}
                      className="absolute right-1 top-1 md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100"
                    />
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-10 flex items-center gap-3 text-xs text-ink/70 [--cm:2.5px] md:justify-center md:[--cm:3.3px] xl:[--cm:4px]">
              <span
                aria-hidden="true"
                className="block h-2 border-x border-b border-ink/60"
                style={{ width: "calc(var(--cm) * 50)" }}
              />
              <span>{t("50 cm")}</span>
              <span className="md:hidden">· {t("swipe along the wall")}</span>
            </div>
          </div>
        </section>
      ) : null,

    collections: () =>
      collections.length > 0 ? (
        <section
          key="collections"
          className="border-t border-ink/15 bg-paper py-16 md:py-24"
        >
          <div className={container}>
            <h2 className="font-display text-[2.4rem] leading-tight text-ink md:text-6xl">
              {t("Collections")}
            </h2>
            {/* One large door and smaller ones beside it — not a row of equal cards. */}
            <ul className="mt-10 grid gap-x-6 gap-y-10 md:grid-cols-4 md:grid-rows-2">
              {collections.map((c, i) => {
                const cover =
                  c.works.find((w) => w.featured) ??
                  c.works.find((w) => w.status === "available") ??
                  c.works[0];
                return (
                  <li
                    key={c.value}
                    className={i === 0 ? "md:col-span-2 md:row-span-2" : ""}
                  >
                    <Link
                      to="/gallery"
                      search={{ category: c.value as ArtworkCategory }}
                      className="group block"
                    >
                      <span
                        className={`flex items-center justify-center bg-canvas p-[6%] ${i === 0 ? "aspect-[4/5] md:aspect-auto md:h-[min(78svh,44rem)]" : "aspect-[4/3]"}`}
                      >
                        <img
                          src={sized(cover.image, i === 0 ? 960 : 520)}
                          srcSet={srcSetFor(
                            cover.image,
                            i === 0 ? [640, 960, 1280] : [320, 520, 780],
                          )}
                          sizes={
                            i === 0
                              ? "(min-width: 768px) 45vw, 100vw"
                              : "(min-width: 768px) 22vw, 100vw"
                          }
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-[1.02]"
                        />
                      </span>
                      <span className="mt-3 flex items-baseline justify-between gap-4">
                        <span
                          className={`font-display text-ink group-hover:text-gold ${i === 0 ? "text-4xl" : "text-2xl"}`}
                        >
                          {t(c.label)}
                        </span>
                        <span className="text-sm text-ink/70">
                          {t("{n} works", { n: c.works.length })}
                        </span>
                      </span>
                      {i === 0 && (
                        <span className="mt-1 block max-w-md text-[15px] text-ink/80">
                          {t(c.blurb)}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      ) : null,

    murals: () =>
      mural ? (
        <section key="murals" className="border-t border-ink/15 py-16 md:py-24">
          <div className={container}>
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-end lg:gap-14">
              <figure>
                {/* Before and after where the wall was photographed first; the
                    finished wall at its own proportions otherwise. */}
                {mural.beforeImage ? (
                  <div
                    style={{
                      maxWidth:
                        mural.widthCm && mural.heightCm
                          ? `calc(80svh * ${mural.widthCm / mural.heightCm})`
                          : undefined,
                    }}
                  >
                    <BeforeAfter
                      before={mural.beforeImage}
                      after={mural.image}
                      alt={t("{title} — mural by Miller S.K.", {
                        title: mural.title,
                      })}
                      aspectRatio={
                        mural.widthCm && mural.heightCm
                          ? mural.widthCm / mural.heightCm
                          : undefined
                      }
                    />
                  </div>
                ) : (
                  <Link to="/murals" className="block">
                    <img
                      src={sized(mural.image, 1600)}
                      srcSet={srcSetFor(
                        mural.image,
                        [640, 960, 1280, 1600, 2000],
                      )}
                      sizes="(min-width: 1024px) 65vw, 100vw"
                      alt={t("{title} — mural by Miller S.K.", {
                        title: mural.title,
                      })}
                      loading="lazy"
                      className="block h-auto max-h-[80svh] w-full object-contain"
                      style={
                        mural.widthCm && mural.heightCm
                          ? {
                              aspectRatio: `${mural.widthCm} / ${mural.heightCm}`,
                              maxWidth: `calc(80svh * ${mural.widthCm / mural.heightCm})`,
                            }
                          : undefined
                      }
                    />
                  </Link>
                )}
              </figure>
              <div className="border-t border-ink/15 pt-5">
                <h2 className="font-display text-[2.4rem] leading-tight text-ink md:text-5xl">
                  {t("Murals, painted on site")}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-ink/75">
                  <em className="font-display text-base">{t(mural.title)}</em>,{" "}
                  {mural.year}
                  {" · "}
                  {t(mural.medium)}
                  {wallSize(mural, t) && <> · {wallSize(mural, t)}</>}
                </p>
                <p className="mt-4 text-[15px] leading-relaxed text-ink/80">
                  {t(
                    "Interior and exterior walls, painted by hand where they stand. Every mural is commissioned for the wall it lives on.",
                  )}
                </p>
                <div className="mt-6 flex flex-col items-start gap-3">
                  <Link to="/murals" className={`${textLink} text-ink`}>
                    {t("See {n} walls, before and after", { n: murals.length })}
                    <ArrowRight size={15} />
                  </Link>
                  <Link
                    to="/commissions"
                    search={{ type: "mural-home" }}
                    className={`${textLink} text-gold`}
                  >
                    {t("Commission a mural")}
                    <ArrowRight size={15} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : null,

    disciplines: () => (
      <section
        key="disciplines"
        className="border-t border-ink/15 py-16 md:py-24"
      >
        <div
          className={`${container} grid gap-10 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-16`}
        >
          <div>
            <div aria-hidden="true" className="pattern-field mb-6 h-16 w-40" />
            <h2 className="font-display text-[2.4rem] leading-tight text-ink md:text-6xl">
              {t("Beyond the canvas")}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-ink/80">
              {t(
                "MillerArtz has five departments. Painting has the archive; music, dance, sculpture and acrobatics are taking commissions now.",
              )}
            </p>
          </div>
          <DisciplineList />
        </div>
      </section>
    ),

    artist: () => (
      <section
        key="artist"
        className="border-t border-ink/15 bg-band text-band-foreground"
      >
        <div
          className={`${container} grid gap-10 py-16 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] md:items-center md:gap-16 md:py-24`}
        >
          <img
            src={portrait ? sized(portrait, 640) : portraitFallback}
            alt={t("Miller S.K., founding artist of MillerArtz")}
            loading="lazy"
            className="aspect-[4/5] w-full max-w-xs object-cover"
          />
          <div className="max-w-2xl">
            <p className="text-sm text-band-foreground/70">
              {t("Meet the artist")}
            </p>
            <h2 className="mt-2 font-display text-[2.4rem] leading-tight md:text-6xl">
              Miller S.K.
            </h2>
            <p className="mt-6 text-lg leading-relaxed text-band-foreground/85">
              {t(
                "MillerArtz is the Arusha studio of Tanzanian artist Miller Sunday Kitumi — Miller S.K. — built around one artist's hand: hyperrealistic graphite and charcoal work developed over hundreds of hours of observation, acrylic and oil wildlife painting rooted in East Africa, and commissioned portraits and cultural scenes for clients and community organisations.",
              )}
            </p>
            <p className="mt-5 font-display text-2xl italic text-band-foreground">
              {t("At MillerArtz, every masterpiece begins with imagination.")}
            </p>
            <Link to="/about" className={`${textLink} mt-8 text-gold`}>
              {t("About the studio")}
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>
    ),

    journal: () => {
      // Published notes if there are any; otherwise the newest pieces.
      const newest = [...artworks]
        .sort((a, b) => b.year - a.year || b.sortOrder - a.sortOrder)
        .slice(0, 3);
      if (posts.length === 0 && newest.length === 0) return null;
      return (
        <section
          key="journal"
          className="border-t border-ink/15 py-16 md:py-24"
        >
          <div className={container}>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="font-display text-[2.4rem] leading-tight text-ink md:text-6xl">
                {t("From the journal")}
              </h2>
              <Link to="/journal" className={`${textLink} text-gold`}>
                {t("The studio journal")}
                <ArrowRight size={15} />
              </Link>
            </div>
            <ul className="mt-10 grid gap-10 md:grid-cols-3 md:gap-8">
              {posts.length > 0
                ? posts.map((p) => (
                    <li key={p.id}>
                      <Link
                        to="/learn/$slug"
                        params={{ slug: p.id }}
                        className="group block"
                      >
                        {p.cover ? (
                          <img
                            src={sized(p.cover, 640)}
                            alt=""
                            loading="lazy"
                            className="aspect-[4/3] w-full object-cover"
                          />
                        ) : (
                          <span
                            aria-hidden="true"
                            className="pattern-field block aspect-[4/3] w-full bg-paper"
                          />
                        )}
                        <span className="mt-4 block text-sm text-ink/70">
                          {t("Notes from the studio")}
                        </span>
                        <span className="mt-1 block font-display text-3xl leading-tight text-ink group-hover:text-gold">
                          {p.title}
                        </span>
                        {p.excerpt && (
                          <span className="mt-2 block text-[15px] leading-relaxed text-ink/80">
                            {p.excerpt}
                          </span>
                        )}
                      </Link>
                    </li>
                  ))
                : newest.map((a) => (
                    <li key={a.id}>
                      <Link
                        to="/gallery/$id"
                        params={{ id: a.id }}
                        className="group block"
                      >
                        <span className="flex aspect-[4/3] items-center justify-center bg-paper p-[6%]">
                          <img
                            src={sized(a.image, 640)}
                            alt={t(a.title)}
                            loading="lazy"
                            className="h-full w-full object-contain"
                          />
                        </span>
                        <span className="mt-4 block text-sm text-ink/70">
                          {t("New in the studio")}
                        </span>
                        <ArtworkCaption artwork={a} className="mt-1" />
                      </Link>
                    </li>
                  ))}
            </ul>
          </div>
        </section>
      );
    },

    circle: () => (
      <section key="circle" className="border-t border-ink/15 bg-paper">
        <div
          className={`${container} grid gap-10 py-14 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:py-20`}
        >
          <div className="flex items-start gap-6">
            <div
              className="pattern-doorways hidden h-28 w-24 shrink-0 sm:block"
              aria-hidden="true"
            />
            <div className="max-w-xl">
              <h2 className="font-display text-[2.4rem] leading-tight text-ink md:text-5xl">
                {t("The Collector's Circle")}
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-ink/80">
                {t(
                  "Early previews of new work, studio stories and invitations — by email, only when there's something worth showing.",
                )}
              </p>
            </div>
          </div>
          <Link to="/collectors" className={`${btnSecondary} text-ink`}>
            {t("Join the Collector's Circle")}
          </Link>
        </div>
      </section>
    ),

    commission: () => (
      <section
        key="commission"
        className="border-t border-ink/15 py-16 md:py-24"
      >
        <div className={`${container} grid gap-12 lg:grid-cols-2 lg:gap-20`}>
          <div>
            <h2 className="font-display text-[2.4rem] leading-tight text-ink md:text-6xl">
              {t("Commission a piece")}
            </h2>
            <p className="mt-5 max-w-md text-base leading-relaxed text-ink/80 md:text-lg">
              {t(
                "Tell me what it's for, where it will hang and roughly how big. A quote and a timeline follow within a few days.",
              )}
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
              <Link to="/commissions" className={btnPrimary}>
                {t("Start a commission")}
              </Link>
              <Link to="/faq" className={`${textLink} text-ink`}>
                {t("Questions first? Read the FAQ")}
              </Link>
            </div>
          </div>
          <StepsList steps={commissionSteps} />
        </div>
      </section>
    ),
  };

  return (
    <Layout>
      {/* ── The opening: one piece on the wall ──────────────────────────
          Phone and tablet: the work first, its label, then the words.
          Desktop: words on the left, the work at full height, its label to
          the right of it at the foot — where a gallery puts one. */}
      <section className="bg-canvas text-ink">
        <div className="mx-auto grid max-w-[90rem] gap-x-10 px-4 pb-14 pt-4 md:px-8 md:pt-8 lg:min-h-[calc(100svh-4.5rem)] lg:grid-cols-[minmax(0,1fr)_auto_minmax(10rem,14rem)] lg:items-end lg:pb-10 lg:pt-10 xl:gap-x-14">
          <figure className="contents">
            <Link
              to={heroRecord ? "/gallery/$id" : "/gallery"}
              params={heroRecord ? { id: heroRecord.id } : undefined}
              className="block lg:col-start-2 lg:row-start-1"
            >
              {heroIsSilenced ? (
                <img
                  src={silenced1078}
                  srcSet={`${silenced720} 720w, ${silenced1078} 1078w`}
                  sizes="(min-width: 1024px) 44vw, (min-width: 768px) 70vw, 100vw"
                  width={1078}
                  height={1480}
                  fetchPriority="high"
                  alt={t(
                    "Silenced by Miller S.K. — a charcoal drawing of a young face in tears, two hands pressed over the mouth",
                  )}
                  className="mx-auto h-auto max-h-[78svh] w-auto max-w-full md:max-h-[72svh] lg:max-h-[calc(100svh-10rem)]"
                />
              ) : (
                <img
                  src={sized(hero.image as string, 1280)}
                  srcSet={srcSetFor(
                    hero.image as string,
                    [640, 960, 1280, 1600],
                  )}
                  sizes="(min-width: 1024px) 44vw, (min-width: 768px) 70vw, 100vw"
                  fetchPriority="high"
                  alt={t(hero.title)}
                  className="mx-auto h-auto max-h-[78svh] w-auto max-w-full md:max-h-[72svh] lg:max-h-[calc(100svh-10rem)]"
                />
              )}
            </Link>
            <figcaption className="mt-4 text-sm leading-relaxed text-ink/75 md:text-center lg:col-start-3 lg:row-start-1 lg:mt-0 lg:self-end lg:text-left">
              <span className="block text-ink">
                <span className="font-display text-xl italic">
                  {t(hero.title)}
                </span>
                , {hero.year}
              </span>
              <span className="block">{t(hero.medium)}</span>
              {heroSize && <span className="block">{heroSize}</span>}
              {heroStatus && (
                <span className="mt-2 block text-ink/90">{heroStatus}</span>
              )}
              {heroRecord && (
                <Link
                  to="/gallery/$id"
                  params={{ id: heroRecord.id }}
                  className={`${textLink} mt-3 text-sm text-gold`}
                >
                  {t("About this piece")}
                  <ArrowRight size={14} />
                </Link>
              )}
            </figcaption>
          </figure>

          <div className="mt-12 max-w-xl lg:col-start-1 lg:row-start-1 lg:mt-0 lg:pb-1">
            <BrandMark className="h-10 w-auto text-ink" title="" />
            <p className="mt-6 text-sm text-ink/70">
              {t("MillerArtz — Arusha, Tanzania")}
            </p>
            <h1 className="mt-3 font-display text-[2.6rem] font-medium leading-[1.02] tracking-[-0.01em] md:text-6xl xl:text-[4.5rem]">
              {heroTitle}
            </h1>
            <p className="mt-6 max-w-md text-base leading-relaxed text-ink/80 md:text-lg">
              {heroText}
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
              <Link to="/gallery" className={btnPrimary}>
                {t("Explore the collection")}
              </Link>
              <Link to="/commissions" className={`${textLink} text-ink`}>
                {t("Commission artwork")}
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {homeSectionOrder(settings.home_sections).map((key) => sections[key]())}
    </Layout>
  );
}
