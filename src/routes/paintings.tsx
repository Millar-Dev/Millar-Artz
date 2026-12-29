import { createFileRoute, Link } from "@tanstack/react-router";
import { sized, srcSetFor } from "@/lib/images";
import { Layout } from "@/components/site/Layout";
import {
  ArtworkCaption,
  ArtworkTile,
  btnPrimary,
  btnSecondary,
  container,
  DisciplineList,
  Section,
  StepsList,
  textLink,
} from "@/components/site/Editorial";
import {
  categories,
  commissionSteps,
  disciplines,
  fromArtworkRow,
} from "@/lib/gallery-data";
import { listArtworks } from "@/lib/data/artworks";
import { getSiteSettings, HERO_MOBILE_SLOTS } from "@/lib/data/site-settings";
import { getSiteImage } from "@/lib/data/site-images";
import artistPortraitFallback from "@/assets/me-portrait.jpg";
import { canonical, seoMeta } from "@/lib/seo";
import type { Artwork, ArtworkCategory } from "@/lib/gallery-data";
import { translator, langOf } from "@/lib/i18n";
import { useT } from "@/lib/i18n";
import { ArrowRight } from "lucide-react";

/** This page is the painting department, so it takes painting's colour. */
const painting = disciplines.find((d) => d.id === "painting")!;

export const Route = createFileRoute("/paintings")({
  loader: async () => {
    const [rows, settings, portrait] = await Promise.all([
      listArtworks(),
      getSiteSettings(),
      // Same record the About page uses, so replacing the portrait in the
      // Studio updates the artist message here too.
      getSiteImage({ data: "about_portrait" }),
    ]);
    return { artworks: rows.map(fromArtworkRow), settings, portrait };
  },
  head: ({ matches }) => {
    const lang = langOf(matches);
    const t = translator(lang);
    return {
      meta: seoMeta(
        t("Paintings by Miller S.K. — Tanzanian Artist | MillerArtz"),
        t(
          "Original paintings by Arusha-based Tanzanian artist Miller S.K. — hyperrealism, portraits, wildlife, murals and abstract art. Commissions open worldwide.",
        ),
        "/paintings",
        undefined,
        lang,
      ),
      links: [canonical("/paintings", lang)],
    };
  },
  component: Paintings,
});

const rows: { title: string; categories: ArtworkCategory[] }[] = [
  { title: "Wildlife", categories: ["wildlife"] },
  { title: "Hyperrealism", categories: ["hyperrealism"] },
  { title: "Portraits", categories: ["portraits"] },
  { title: "Traditional & Cultural", categories: ["traditional"] },
  {
    title: "Beyond the Expected",
    categories: ["abstract", "illusional", "modern", "cartoons"],
  },
];

/** How many pieces each category shows here before "See all". */
const PER_ROW = 4;

const quickCategories = categories.filter((c) =>
  ["wildlife", "hyperrealism", "traditional", "abstract"].includes(c.value),
);
/** Used when the Studio hasn't chosen its own phone/tablet picks yet. */
const DEFAULT_MOBILE_IDS = [
  "woman-of-the-savanna",
  "kindred-bee-eaters",
  "the-storyteller",
  "lion-roar",
  "golden-mane",
];

/** Used when the Studio hasn't chosen a hero selection yet. */
const DEFAULT_HERO_IDS = [
  "lion-roar",
  "kindred-bee-eaters",
  "woman-of-the-savanna",
  "the-storyteller",
  "golden-mane",
];

/**
 * The painting department.
 *
 * Opens like a gallery's artist page: the department's name and a short
 * statement on the left, one chosen piece hung on the right at its own
 * proportions with its label. The pieces chosen in the Studio follow as a
 * selection, then the artist's own note, then the work grouped by category —
 * four of each, whole and uncropped, with a link to the rest.
 */
function Paintings() {
  const t = useT();
  const { artworks, settings, portrait } = Route.useLoaderData();
  const byId = (id: string) => artworks.find((a) => a.id === id);
  const artistPortrait = portrait?.image_path || artistPortraitFallback;

  // Studio-chosen pieces, falling back to the defaults (and skipping any id
  // that no longer exists, so deleting an artwork can't blank the page).
  const resolve = (saved: string, fallback: string[], limit: number) => {
    const ids = saved
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    return (ids.length ? ids : fallback)
      .map(byId)
      .filter((a): a is Artwork => Boolean(a))
      // The department opens on finished work; a piece still in the studio is
      // shown (blurred, badged) in the category grids below, not as the hero.
      .filter((a) => a.status !== "work_in_progress")
      .slice(0, limit);
  };
  const heroPieces = resolve(
    settings.hero_collage_ids || "",
    DEFAULT_HERO_IDS,
    5,
  );
  // Phones get their own selection, chosen separately in the Studio.
  const mobilePieces = resolve(
    settings.hero_mobile_ids || "",
    DEFAULT_MOBILE_IDS,
    HERO_MOBILE_SLOTS,
  );
  const [lead, ...selection] = heroPieces;

  return (
    <Layout dept={{ accent: painting.accent, hue: painting.hue }}>
      {/* ── Opening: statement left, one piece right ─────────────────── */}
      <section
        className={`${container} grid gap-10 pb-12 pt-10 md:pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end lg:gap-16 lg:pb-20`}
      >
        <div className="max-w-xl lg:pb-2">
          <p className="text-sm text-ink/70">
            <Link to="/" className="hover:text-ink">
              MillerArtz
            </Link>
            {" / "}
            {t("Paintings")}
          </p>
          <h1 className="mt-3 font-display text-[2.6rem] leading-[1.05] text-ink md:text-7xl">
            {t("Made by hand, always.")}
          </h1>
          <p className="mt-6 text-lg leading-relaxed text-ink/75">
            {t(
              "Hyperrealism, wildlife, portraiture, traditional and cultural work, murals and more — the department with an archive you can browse today.",
            )}
          </p>
          <p className="mt-6 text-[15px] text-ink/70">
            {quickCategories.map((c, i) => (
              <span key={c.value}>
                {i > 0 && <span className="px-2 text-ink/30">/</span>}
                <Link
                  to="/gallery"
                  search={{ category: c.value }}
                  className="underline decoration-ink/30 underline-offset-4 hover:text-ink hover:decoration-ink"
                >
                  {t(c.label)}
                </Link>
              </span>
            ))}
          </p>
          <div className="mt-9 flex flex-wrap gap-4">
            <Link to="/gallery" className={btnPrimary}>
              {t("View Gallery")}
            </Link>
            <Link
              to="/commissions"
              className={`${btnSecondary} text-ink`}
            >
              {t("Custom Orders")}
            </Link>
          </div>
        </div>

        {lead && (
          <figure className="lg:justify-self-end">
            <Link to="/gallery/$id" params={{ id: lead.id }} className="block">
              <img
                src={sized(lead.image, 960)}
                srcSet={srcSetFor(lead.image, [480, 720, 960, 1280])}
                sizes="(min-width: 1024px) 45vw, 100vw"
                alt={t(lead.title)}
                fetchPriority="high"
                className="h-auto max-h-[78svh] w-auto max-w-full"
              />
            </Link>
            <figcaption className="mt-3">
              <ArtworkCaption artwork={lead} />
            </figcaption>
          </figure>
        )}
      </section>

      {/* ── The Studio's selection ─────────────────────────────────────
          Wide screens: the rest of the desktop picks in a row. Phones: their
          own picks, panned sideways. */}
      {selection.length > 0 && (
        <section className={`${container} hidden pb-16 lg:block`}>
          <ul className="grid grid-cols-4 gap-8 border-t border-ink/15 pt-8">
            {selection.map((a) => (
              <li key={a.id}>
                <ArtworkTile artwork={a} sizes="22vw" />
              </li>
            ))}
          </ul>
        </section>
      )}
      {mobilePieces.length > 0 && (
        <section className="pb-12 lg:hidden">
          <ul className="no-scrollbar flex gap-4 overflow-x-auto border-t border-ink/15 px-4 pt-6 md:px-8">
            {mobilePieces.map((a) => (
              <li key={a.id} className="w-[62vw] max-w-[17rem] shrink-0">
                <ArtworkTile artwork={a} sizes="62vw" />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ── A note from the artist ─────────────────────────────────── */}
      <section className="border-y border-ink/15 bg-paper">
        <figure
          className={`${container} grid gap-6 py-12 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-10 md:py-16`}
        >
          <img
            src={sized(artistPortrait, 320)}
            alt={t("Miller S.K., founder of MillerArtz")}
            loading="lazy"
            className="aspect-[4/5] w-28 object-cover sm:w-36"
          />
          <figcaption className="max-w-2xl">
            <p className="text-sm text-ink/70">Miller S.K.</p>
            <blockquote className="mt-3 font-display text-xl leading-relaxed text-ink md:text-2xl">
              {t(
                "I'm Miller S.K. — founder and creative director of MillerArtz. What started as graphite portraits and wildlife studies has grown into a studio across five disciplines, based here in Arusha and built one commission at a time — for collectors at home and abroad.",
              )}
            </blockquote>
            <Link to="/about" className={`${textLink} mt-6 text-ink`}>
              {t("More about me →")}
            </Link>
          </figcaption>
        </figure>
      </section>

      {/* ── The work, by category ──────────────────────────────────── */}
      {rows.map((row) => {
        const items = artworks.filter((a) =>
          row.categories.includes(a.category),
        );
        if (items.length === 0) return null;
        return (
          <Section
            key={row.title}
            title={t(row.title)}
            className="!pb-0"
            action={
              <Link
                to="/gallery"
                search={{
                  category:
                    row.categories.length === 1 ? row.categories[0] : "all",
                }}
                className={`${textLink} text-ink`}
              >
                {t("See all →")}
                {/* Only show the count when the link filters to exactly this
                    set. A multi-category row links to the whole gallery (there
                    is no multi-category filter), so a count there would promise
                    a number the destination doesn't honour. */}
                {row.categories.length === 1 && (
                  <span className="text-ink/70">({items.length})</span>
                )}
              </Link>
            }
          >
            <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-8">
              {items.slice(0, PER_ROW).map((a) => (
                <li key={a.id}>
                  <ArtworkTile artwork={a} />
                </li>
              ))}
            </ul>
          </Section>
        );
      })}

      {/* ── Commissions ────────────────────────────────────────────── */}
      <section className="mt-16 bg-band text-band-foreground md:mt-24">
        <div
          className={`${container} grid gap-12 py-14 md:py-20 lg:grid-cols-2 lg:gap-20`}
        >
          <div>
            <p className="text-sm text-band-foreground/60">
              {t("Bespoke Commissions")}
            </p>
            <h2 className="mt-3 font-display text-4xl leading-tight md:text-5xl">
              {t("Your Vision, Our Brush.")}
            </h2>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-band-foreground/80">
              {t(
                "Whether it's a cherished family portrait, a wildlife piece, a mural for a wall that needs one, or something outside the usual — we specialise in commissions built around what you actually want.",
              )}
            </p>
            <ul className="mt-8 space-y-2 text-[15px] text-band-foreground/85">
              {[
                "Hyperrealistic portraiture from reference photos",
                "Custom sizes ranging from A4 to full exterior murals",
                "Five disciplines to choose from, plus room for new ideas",
              ].map((item) => (
                <li key={item} className="flex gap-3">
                  <span aria-hidden="true" className="text-gold">
                    —
                  </span>
                  {t(item)}
                </li>
              ))}
            </ul>
            <Link
              to="/commissions"
              className={`${btnPrimary} mt-10`}
            >
              {t("Request a Quotation")}
            </Link>
          </div>
          <div className="lg:pt-12">
            <StepsList steps={commissionSteps} tone="band" />
          </div>
        </div>
      </section>

      {/* ── The five departments ───────────────────────────────────── */}
      <Section
        title={t("One threshold, five disciplines.")}
        intro={t("The Departments")}
        action={
          <Link to="/gallery" className={`${textLink} text-ink`}>
            {t("See the full studio scope →")}
          </Link>
        }
      >
        <DisciplineList linkTo="contact" />
      </Section>

      {/* ── Newsletter ─────────────────────────────────────────────── */}
      <section className="border-t border-ink/15">
        <div
          className={`${container} grid gap-6 py-12 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:py-16`}
        >
          <div className="max-w-2xl">
            <p className="text-sm text-ink/70">{t("Newsletter")}</p>
            <h2 className="mt-2 font-display text-3xl text-ink md:text-4xl">
              {t("Join the Collector's Circle")}
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-ink/70">
              {t(
                "Early access to new collections, studio notes, and exclusive artwork previews — delivered when there's something worth sharing.",
              )}
            </p>
          </div>
          <Link to="/subscription" className={`${btnSecondary} text-ink`}>
            {t("Subscribe now")}
            <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </Layout>
  );
}
