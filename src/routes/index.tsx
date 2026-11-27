import { createFileRoute, Link } from "@tanstack/react-router";
import type { CSSProperties } from "react";
import { sized, srcSetFor } from "@/lib/images";
import { Layout } from "@/components/site/Layout";
import { useCurrency } from "@/components/site/CurrencyProvider";
import { ArchWindow, DisciplineMark } from "@/components/site/BrandLogo";
import { disciplineIcons } from "@/components/site/discipline-icons";
import {
  commissionSteps,
  disciplines,
  fromArtworkRow,
  STATUS_LABEL,
} from "@/lib/gallery-data";
import type { Artwork } from "@/lib/gallery-data";
import { formatSizeShort } from "@/lib/artwork-size";
import { listArtworks } from "@/lib/data/artworks";
import { canonical, seoMeta } from "@/lib/seo";
import { ArrowRight } from "lucide-react";
import { translator, langOf, useT } from "@/lib/i18n";
import silenced720 from "@/assets/home/silenced-720.webp";
import silenced1078 from "@/assets/home/silenced-1078.webp";
import silencedDetail from "@/assets/home/silenced-detail.webp";

/**
 * The front door.
 *
 * It opens on one finished piece rather than on the brand: Silenced, a
 * charcoal drawing, hung on the plum wall at full height with a label beside
 * it the way a gallery would hang it. The studio's own introduction is short
 * and in Miller's voice. Then the same piece seen close, inside the arch — the
 * one place the mark appears on the page at size — because hyperrealism is
 * work that is meant to survive close looking. After that: what is on the
 * wall to buy, hung to scale; a mural at the width of the page; the five
 * departments; and the way in to a commission.
 *
 * The charcoal is almost colourless, so the plum ground carries the brand
 * colour in the opening; the sections hung with colour paintings go back to
 * the ivory wall and let the paintings supply it.
 */
export const Route = createFileRoute("/")({
  loader: async () => {
    const rows = await listArtworks();
    return { artworks: rows.map(fromArtworkRow) };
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

/** The piece the page opens on. Its photo ships with the site (cut to size
 *  for this page), so the opening never waits on the database; the record
 *  below is only a fallback for the label if the database is unreachable. */
const LEAD_ID = "silenced";
const LEAD_FALLBACK = {
  title: "Silenced",
  year: 2026,
  medium: "Charcoal on Canvas",
  widthCm: 35,
  heightCm: 50,
};

/** How many pieces hang in "On the wall now". */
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
  const { price } = useCurrency();
  const { artworks } = Route.useLoaderData();

  const leadRecord = artworks.find((a) => a.id === LEAD_ID);
  const lead = { ...LEAD_FALLBACK, ...(leadRecord ?? {}) };
  const leadSize = formatSizeShort(lead.widthCm, lead.heightCm, t("cm"));
  const leadStatus = leadRecord
    ? leadRecord.status === "available" && leadRecord.price != null
      ? `${t("Available")} · ${price(leadRecord.price, leadRecord.currency).display}`
      : t(STATUS_LABEL[leadRecord.status])
    : "";

  // The hang: pieces a visitor could take home today, then featured work,
  // then the rest — only ones with a recorded size, because they are drawn
  // to scale. Murals have their own section; the lead is already above.
  const sized_ = artworks.filter(
    (a) =>
      a.category !== "mural" && a.id !== LEAD_ID && a.widthCm && a.heightCm,
  );
  const rank = (a: Artwork) =>
    Number(a.status === "available") * 2 + Number(a.featured);
  const hang = [...sized_]
    .sort((a, b) => rank(b) - rank(a) || a.sortOrder - b.sortOrder)
    .slice(0, HANG_COUNT);
  const tallest = Math.max(0, ...hang.map((a) => a.heightCm ?? 0));
  const hangAvailable = hang.filter((a) => a.status === "available").length;

  // One wall, chosen for scale: a mural with its "before" photo first (the
  // murals page can then show the change), otherwise the largest.
  const mural = artworks
    .filter((a) => a.category === "mural")
    .sort(
      (a, b) =>
        Number(Boolean(b.beforeImage)) - Number(Boolean(a.beforeImage)) ||
        (b.widthCm ?? 0) * (b.heightCm ?? 0) -
          (a.widthCm ?? 0) * (a.heightCm ?? 0),
    )[0];

  return (
    <Layout splashes={false}>
      {/* ── The opening: one piece on the wall ──────────────────────────
          Phone and tablet: the drawing first, its label, then the words.
          Desktop: words on the left, the drawing at full height, its label
          to the right of it at the foot — where a gallery puts one. */}
      <section className="bg-band text-band-foreground">
        <div className="mx-auto grid max-w-[90rem] gap-x-10 px-4 pb-14 pt-4 md:px-8 md:pt-8 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[minmax(0,1fr)_auto_minmax(10rem,14rem)] lg:items-end lg:pb-10 lg:pt-10 xl:gap-x-14">
          <figure className="contents">
            <Link
              to="/gallery/$id"
              params={{ id: LEAD_ID }}
              className="block lg:col-start-2 lg:row-start-1"
            >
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
                className="mx-auto h-auto max-h-[78svh] w-auto max-w-full outline outline-1 -outline-offset-1 outline-white/10 md:max-h-[72svh] lg:max-h-[calc(100svh-9rem)]"
              />
            </Link>
            {/* The wall label. */}
            <figcaption className="mt-4 text-sm leading-relaxed text-band-foreground/75 md:text-center lg:col-start-3 lg:row-start-1 lg:mt-0 lg:self-end lg:text-left">
              <span className="block font-display text-lg font-semibold text-band-foreground">
                {t(lead.title)}, {lead.year}
              </span>
              <span className="block">{t(lead.medium)}</span>
              {leadSize && <span className="block">{leadSize}</span>}
              {leadStatus && (
                <span className="mt-2 block text-band-foreground/90">
                  {leadStatus}
                </span>
              )}
              {leadRecord && (
                <Link
                  to="/gallery/$id"
                  params={{ id: LEAD_ID }}
                  className="mt-3 inline-flex items-center gap-1.5 border-b border-gold/50 pb-0.5 text-gold transition-colors hover:border-gold"
                >
                  {t("About this piece")}
                  <ArrowRight size={14} />
                </Link>
              )}
            </figcaption>
          </figure>

          <div className="mt-12 max-w-xl lg:col-start-1 lg:row-start-1 lg:mt-0 lg:pb-1">
            <p className="text-sm text-band-foreground/65">
              {t("MillerArtz — Arusha, Tanzania")}
            </p>
            <h1 className="mt-4 font-display text-[2.15rem] font-semibold leading-[1.08] tracking-[-0.015em] md:text-5xl xl:text-[3.5rem]">
              {t("Drawn and painted by hand in Arusha.")}
            </h1>
            <p className="mt-6 max-w-md text-base leading-relaxed text-band-foreground/80 md:text-lg">
              {t(
                "I'm Miller S.K. Most of my work is charcoal and acrylic: faces close enough to show every tear, East African wildlife, and murals painted straight onto the wall.",
              )}
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
              <Link
                to="/contact"
                search={{ type: "commission" }}
                className="bg-gold px-6 py-3.5 text-sm font-semibold text-band transition-colors hover:bg-gold-soft"
              >
                {t("Commission a piece")}
              </Link>
              <Link
                to="/gallery"
                className="inline-flex items-center gap-2 border-b border-band-foreground/30 pb-0.5 text-sm font-medium text-band-foreground transition-colors hover:border-band-foreground"
              >
                {t("See all the work")}
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Up close ──────────────────────────────────────────────────
          The one place the arch appears at size: the studio's doorway with
          the same drawing standing in it, magnified to the eye and the tear.
          Cut from the full photo at close to one pixel per pixel, so the weave
          of the canvas shows through the charcoal. */}
      <section className="bg-canvas py-16 md:py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 md:grid-cols-[auto_minmax(0,1fr)] md:gap-16 md:px-8">
          <ArchWindow
            src={silencedDetail}
            alt={t(
              "Detail of Silenced: the eye, the tear and a fingertip, with the canvas weave visible through the charcoal",
            )}
            className="mx-auto h-auto w-[min(70vw,17rem)] text-ink md:w-[19rem] lg:w-[23rem]"
          />
          <div className="max-w-lg">
            <h2 className="font-display text-3xl font-semibold leading-tight tracking-[-0.01em] text-ink md:text-[2.6rem]">
              {t("The tear is charcoal.")}
            </h2>
            <p className="mt-5 text-base leading-relaxed text-ink/75 md:text-lg">
              {t(
                "So is every crease in those knuckles. Silenced is drawn by hand on canvas, built up stroke by stroke, and up close you can still see the weave of the canvas under the shading.",
              )}
            </p>
            <p className="mt-4 text-base leading-relaxed text-ink/75 md:text-lg">
              {t(
                "Commissioned portraits are made the same way, by the same hand.",
              )}
            </p>
            <Link
              to="/contact"
              search={{ type: "Portraits" }}
              className="mt-7 inline-flex items-center gap-2 border-b border-gold/50 pb-0.5 text-sm font-semibold text-gold transition-colors hover:border-gold"
            >
              {t("Ask about a portrait")}
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      {/* ── On the wall now: hung to scale ───────────────────────────
          Every size here is a real measurement, so the pieces are drawn at
          the same centimetres-to-pixels ratio and hung on one centre line. A
          visitor sees at a glance that The Herd is twice the width of the
          panther, which a grid of identical squares hides. Phones pan along
          the wall; wider screens hang it in rows. */}
      {hang.length > 0 && (
        <section className="border-t border-ink/10 bg-canvas py-16 md:py-24">
          <div className="mx-auto max-w-[90rem] px-4 md:px-8">
            <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
              <div className="max-w-xl">
                <h2 className="font-display text-3xl font-semibold tracking-[-0.01em] text-ink md:text-[2.6rem]">
                  {t("On the wall now")}
                </h2>
                <p className="mt-4 text-base leading-relaxed text-ink/70">
                  {hangAvailable === hang.length
                    ? t(
                        "Pieces you can take home, hung to scale with each other.",
                      )
                    : t("Recent pieces, hung to scale with each other.")}
                </p>
              </div>
              <Link
                to="/gallery"
                className="inline-flex items-center gap-2 border-b border-gold/50 pb-0.5 text-sm font-semibold text-gold transition-colors hover:border-gold"
              >
                {t("The full archive")}
                <ArrowRight size={15} />
              </Link>
            </div>

            <div className="no-scrollbar -mx-4 mt-12 overflow-x-auto px-4 [--cm:2.5px] md:mx-0 md:overflow-visible md:px-0 md:[--cm:3.3px] xl:[--cm:4px]">
              <ul className="flex w-max items-start gap-x-8 gap-y-14 md:w-auto md:flex-wrap md:justify-center md:gap-x-12">
                {hang.map((a) => (
                  <li key={a.id} className="min-w-[8.5rem]">
                    <Link
                      to="/gallery/$id"
                      params={{ id: a.id }}
                      className="group block"
                    >
                      {/* Fixed-height box, image centred in it: every piece
                          shares the same centre line. */}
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
                          className="block object-cover shadow-[0_10px_24px_-14px_rgba(46,22,32,0.55)] transition-transform duration-300 group-hover:-translate-y-1"
                          style={{
                            width: `calc(var(--cm) * ${a.widthCm})`,
                            height: `calc(var(--cm) * ${a.heightCm})`,
                          }}
                        />
                      </span>
                      <span className="mt-4 block max-w-[14rem] text-[13px] leading-snug text-ink/70">
                        <span className="block font-semibold text-ink group-hover:text-gold">
                          {t(a.title)}
                        </span>
                        <span className="block">{t(a.medium)}</span>
                        <span className="block">
                          {formatSizeShort(a.widthCm, a.heightCm, t("cm"))}
                          {" · "}
                          {a.status === "available" && a.price != null
                            ? price(a.price, a.currency).display
                            : t(STATUS_LABEL[a.status])}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Scale bar, so "to scale" means something. */}
            <div className="mt-10 flex items-center gap-3 text-xs text-ink/65 [--cm:2.5px] md:justify-center md:[--cm:3.3px] xl:[--cm:4px]">
              <span
                aria-hidden="true"
                className="block h-2 border-x border-b border-ink/50"
                style={{ width: "calc(var(--cm) * 50)" }}
              />
              <span>{t("50 cm")}</span>
              <span className="md:hidden">· {t("swipe along the wall")}</span>
            </div>
          </div>
        </section>
      )}

      {/* ── A wall ────────────────────────────────────────────────────
          A mural only makes sense at width, so it gets the whole page. Shown
          uncropped — the photo's own proportions — so nothing on the wall is
          cut off whatever shape the photograph is. */}
      {mural && (
        <section className="bg-paper py-16 md:py-24">
          <div className="mx-auto max-w-[90rem] px-4 md:px-8">
            <figure>
              <Link to="/murals" className="block">
                <img
                  src={sized(mural.image, 1600)}
                  srcSet={srcSetFor(mural.image, [640, 960, 1280, 1600, 2000])}
                  sizes="(min-width: 1440px) 1376px, 100vw"
                  alt={t(mural.title)}
                  loading="lazy"
                  className="block h-auto max-h-[85svh] w-full object-contain"
                />
              </Link>
              <figcaption className="mt-6 grid gap-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
                <div className="max-w-xl">
                  <h2 className="font-display text-3xl font-semibold tracking-[-0.01em] text-ink md:text-[2.6rem]">
                    {t("Murals, painted on site")}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-ink/70">
                    <span className="font-semibold text-ink">
                      {t(mural.title)}
                    </span>
                    , {mural.year}
                    {" · "}
                    {t(mural.medium)}
                    {wallSize(mural, t) && <> · {wallSize(mural, t)}</>}
                  </p>
                  <p className="mt-4 text-base leading-relaxed text-ink/75">
                    {t(
                      "Interior and exterior walls, painted by hand where they stand. Every mural is commissioned for the wall it lives on.",
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap gap-x-7 gap-y-3">
                  <Link
                    to="/murals"
                    className="inline-flex items-center gap-2 border-b border-ink/30 pb-0.5 text-sm font-semibold text-ink transition-colors hover:border-ink"
                  >
                    {mural.beforeImage
                      ? t("See the wall before and after")
                      : t("See the murals")}
                    <ArrowRight size={15} />
                  </Link>
                  <Link
                    to="/contact"
                    search={{ type: "Mural" }}
                    className="inline-flex items-center gap-2 border-b border-gold/50 pb-0.5 text-sm font-semibold text-gold transition-colors hover:border-gold"
                  >
                    {t("Commission a mural")}
                    <ArrowRight size={15} />
                  </Link>
                </div>
              </figcaption>
            </figure>
          </div>
        </section>
      )}

      {/* ── The five departments ──────────────────────────────────────
          A directory board, not a row of pills: each department on its own
          line with its mark, what it does, and whether there is an archive
          to browse yet or only a conversation to start. */}
      <section className="bg-canvas py-16 md:py-24">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 md:px-8 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-16">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-[-0.01em] text-ink md:text-[2.6rem]">
              {t("Not only paint")}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-ink/70">
              {t(
                "MillerArtz has five departments. Painting has the archive; music, dance, sculpture and acrobatics are taking commissions now.",
              )}
            </p>
          </div>
          <ul className="border-t border-ink/15">
            {disciplines.map((d) => {
              const Icon = disciplineIcons[d.id];
              return (
                <li key={d.id} className="border-b border-ink/15">
                  <Link
                    to={d.slug}
                    style={{
                      ["--dept" as string]: d.accent,
                      ["--dept-h" as string]: d.hue,
                    }}
                    className="dept-scope group grid grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-x-4 py-5 md:grid-cols-[2.75rem_minmax(0,12rem)_minmax(0,1fr)_auto] md:gap-x-6"
                  >
                    <DisciplineMark
                      icon={Icon}
                      accent={d.accent}
                      className="row-span-2 h-11 w-auto text-ink/85 md:row-span-1 md:h-14"
                      title=""
                    />
                    <span className="font-display text-xl font-semibold text-ink transition-colors group-hover:text-[var(--dept-on)] md:text-2xl">
                      {t(d.label)}
                    </span>
                    <span className="col-start-2 row-start-2 mt-1 text-sm leading-snug text-ink/65 md:col-start-3 md:row-start-1 md:mt-0">
                      {t(d.tagline)}
                      <span className="block text-xs text-ink/65">
                        {t(
                          d.status === "live"
                            ? "Archive online"
                            : "Taking commissions",
                        )}
                      </span>
                    </span>
                    <ArrowRight
                      size={18}
                      className="col-start-3 row-span-2 row-start-1 text-ink/40 transition-transform group-hover:translate-x-1 group-hover:text-[var(--dept-on)] md:col-start-4 md:row-span-1"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* ── Commission ────────────────────────────────────────────────
          Back to the plum wall the page opened on. */}
      <section className="bg-band py-16 text-band-foreground md:py-24">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 md:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-20">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-[-0.01em] md:text-[2.6rem]">
              {t("Commission a piece")}
            </h2>
            <p className="mt-5 max-w-md text-base leading-relaxed text-band-foreground/80 md:text-lg">
              {t(
                "Tell me what it's for, where it will hang and roughly how big. A quote and a timeline follow within a few days.",
              )}
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
              <Link
                to="/contact"
                search={{ type: "commission" }}
                className="bg-gold px-6 py-3.5 text-sm font-semibold text-band transition-colors hover:bg-gold-soft"
              >
                {t("Start a commission")}
              </Link>
              <Link
                to="/faq"
                className="inline-flex items-center gap-2 border-b border-band-foreground/30 pb-0.5 text-sm font-medium text-band-foreground transition-colors hover:border-band-foreground"
              >
                {t("Questions first? Read the FAQ")}
              </Link>
            </div>
          </div>
          <ol className="border-t border-band-foreground/15">
            {commissionSteps.map((s) => (
              <li
                key={s.step}
                className="grid grid-cols-[6rem_minmax(0,1fr)] gap-x-4 border-b border-band-foreground/15 py-5"
              >
                <span className="font-display text-lg font-semibold">
                  {t(s.title)}
                </span>
                <span className="text-sm leading-relaxed text-band-foreground/75">
                  {t(s.body)}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </Layout>
  );
}
