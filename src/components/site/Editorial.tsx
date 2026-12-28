import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ArrowRight, Heart } from "lucide-react";
import { useSavedArtworks } from "@/lib/saved";
import { DisciplineMark } from "./BrandLogo";
import { disciplineIcons } from "./discipline-icons";
import {
  disciplines,
  STATUS_LABEL,
  type Artwork,
  type Discipline,
} from "@/lib/gallery-data";
import {
  canShowPrice,
  isWorkInProgress,
  shouldBlurThumbnail,
} from "@/lib/artwork-availability";
import { formatSizeShort } from "@/lib/artwork-size";
import { sized, srcSetFor } from "@/lib/images";
import { useCurrency } from "./CurrencyProvider";
import { useT } from "@/lib/i18n";

/**
 * The handful of patterns every public page is built from, so the site reads
 * as one hand rather than a collection of templates:
 *
 * - a left-aligned page header (a breadcrumb line, a serif title, a short
 *   paragraph, actions) — never a centred stack;
 * - ruled lists instead of cards: a hairline above and below, no boxes,
 *   no shadows, no rounded corners;
 * - artwork captions in the order a gallery wall label uses — title in
 *   italic, then year, medium, size, then price or status.
 */

/** Solid forest pill. The one filled control on a page. */
export const btnPrimary =
  "inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3.5 text-[15px] font-medium text-on-gold transition-colors hover:bg-gold-soft";
/** Outlined pill. For the second action beside a primary one. */
export const btnSecondary =
  "inline-flex items-center gap-2 rounded-full border border-current px-6 py-3.5 text-[15px] font-medium transition-colors hover:bg-ink hover:text-canvas";
/** An underlined text link with an arrow. */
export const textLink =
  "inline-flex items-center gap-2 border-b border-current pb-0.5 text-[15px] font-medium transition-colors hover:text-gold";

/** Same width rules on every page. */
export const container = "mx-auto w-full max-w-[90rem] px-4 md:px-8";

export function PageHeader({
  trail,
  title,
  intro,
  children,
  aside,
}: {
  /** A short breadcrumb-style line above the title, e.g. "Work / Murals". */
  trail?: ReactNode;
  title: ReactNode;
  intro?: ReactNode;
  /** Actions under the intro. */
  children?: ReactNode;
  /** Optional right-hand column on wide screens. */
  aside?: ReactNode;
}) {
  return (
    <header className={`${container} pb-10 pt-10 md:pb-16 md:pt-16`}>
      <div
        className={
          aside
            ? "grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-end lg:gap-16"
            : ""
        }
      >
        <div className="max-w-3xl">
          {trail && <p className="text-sm text-ink/70">{trail}</p>}
          <h1 className="mt-3 font-display text-[2.75rem] leading-[1.02] text-ink md:text-7xl">
            {title}
          </h1>
          {intro && (
            <div className="mt-6 max-w-2xl text-lg leading-relaxed text-ink/75">
              {intro}
            </div>
          )}
          {children && (
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              {children}
            </div>
          )}
        </div>
        {aside}
      </div>
    </header>
  );
}

/** A section with a ruled heading row: title left, optional link right. */
export function Section({
  title,
  intro,
  action,
  children,
  className = "",
  id,
}: {
  title?: ReactNode;
  intro?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={`${container} py-12 md:py-20 ${className}`}>
      {(title || action) && (
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-b border-ink/15 pb-4 md:mb-10">
          <div className="max-w-2xl">
            {title && (
              <h2 className="font-display text-[2.1rem] leading-tight text-ink md:text-5xl">
                {title}
              </h2>
            )}
            {intro && (
              <p className="mt-3 text-base leading-relaxed text-ink/70">
                {intro}
              </p>
            )}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/**
 * A small, sharp "Work in Progress" badge for the corner of a blurred
 * thumbnail. Translucent, in the brand's ink, so it reads over any image.
 */
export function WipBadge({ className = "" }: { className?: string }) {
  const t = useT();
  return (
    <span
      className={`glass pointer-events-none inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.12em] text-ink ${className}`}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-gold" />
      {t("Work in Progress")}
    </span>
  );
}

/**
 * A piece on its pale mat for a grid. A work in progress gets a soft blur on
 * the image only — the caption and the sharp badge sit outside it — and the
 * mat's fixed proportion keeps the row aligned whether blurred or not.
 */
export function ArtworkThumb({
  artwork,
  sizes = "(min-width: 1024px) 25vw, 50vw",
  eager = false,
  className = "",
}: {
  artwork: Artwork;
  sizes?: string;
  eager?: boolean;
  className?: string;
}) {
  const t = useT();
  const blur = shouldBlurThumbnail(artwork);
  return (
    <span
      className={`relative flex aspect-[4/5] items-center justify-center overflow-hidden bg-paper p-[7%] transition-colors group-hover:bg-ink/[0.07] ${className}`}
    >
      <img
        src={sized(artwork.image, 640)}
        srcSet={srcSetFor(artwork.image)}
        sizes={sizes}
        alt={t(artwork.title)}
        loading={eager ? "eager" : "lazy"}
        className="h-full w-full object-contain"
        // A gentle 5px blur, scaled a touch so the softened edge never shows
        // the mat through it. The image only — nothing else is filtered.
        style={blur ? { filter: "blur(5px)", transform: "scale(1.05)" } : undefined}
      />
      {blur && <WipBadge className="absolute bottom-2 left-2" />}
    </span>
  );
}

/** Title, year · medium · size · price-or-status, the way a wall label reads. */
export function ArtworkCaption({
  artwork,
  className = "",
  showPrice = true,
}: {
  artwork: Artwork;
  className?: string;
  showPrice?: boolean;
}) {
  const t = useT();
  const { price } = useCurrency();
  const size = formatSizeShort(artwork.widthCm, artwork.heightCm, t("cm"));
  return (
    <span className={`block text-sm leading-snug text-ink/70 ${className}`}>
      <span className="font-display text-[19px] italic text-ink">
        {t(artwork.title)}
      </span>
      <span>, {artwork.year}</span>
      <span className="block">
        {t(artwork.medium)}
        {size && ` · ${size}`}
      </span>
      {showPrice && (
        <span className="block">
          {canShowPrice(artwork) ? (
            <span className="text-ink">
              {price(artwork.price!, artwork.currency).display}
            </span>
          ) : (
            <span className={isWorkInProgress(artwork) ? "text-gold" : undefined}>
              {t(STATUS_LABEL[artwork.status])}
            </span>
          )}
        </span>
      )}
    </span>
  );
}

/**
 * The five departments as a directory board: one ruled row each, mark, name,
 * what it does, and whether there's an archive yet or only a conversation.
 */
export function DisciplineList({
  exclude,
  linkTo = "page",
}: {
  exclude?: Discipline["id"];
  /** "page" opens the department; "contact" starts an enquiry about it. */
  linkTo?: "page" | "contact";
}) {
  const t = useT();
  return (
    <ul className="border-t border-ink/15">
      {disciplines
        .filter((d) => d.id !== exclude)
        .map((d) => {
          const Icon = disciplineIcons[d.id];
          const body = (
            <>
              <DisciplineMark
                icon={Icon}
                accent={d.accent}
                className="row-span-2 h-11 w-auto text-ink/85 md:row-span-1 md:h-14"
                title=""
              />
              <span className="font-display text-xl text-ink transition-colors group-hover:text-[var(--dept-on)] md:text-2xl">
                {t(d.label)}
              </span>
              <span className="col-start-2 row-start-2 mt-1 text-sm leading-snug text-ink/70 md:col-start-3 md:row-start-1 md:mt-0">
                {t(d.blurb)}
              </span>
              <ArrowRight
                size={18}
                className="col-start-3 row-span-2 row-start-1 text-ink/70 transition-transform group-hover:translate-x-1 group-hover:text-[var(--dept-on)] md:col-start-4 md:row-span-1"
              />
            </>
          );
          const cls =
            "dept-scope group grid grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-x-4 py-5 md:grid-cols-[2.75rem_minmax(0,12rem)_minmax(0,1fr)_auto] md:gap-x-8";
          const style = {
            ["--dept" as string]: d.accent,
            ["--dept-h" as string]: d.hue,
          };
          return (
            <li key={d.id} className="border-b border-ink/15">
              {linkTo === "contact" ? (
                <Link
                  to="/commissions"
                  search={{ type: d.id }}
                  className={cls}
                  style={style}
                >
                  {body}
                </Link>
              ) : (
                <Link to={d.slug} className={cls} style={style}>
                  {body}
                </Link>
              )}
            </li>
          );
        })}
    </ul>
  );
}

/** The three commission steps as ruled rows: name on the left, what happens
 *  on the right. No oversized numerals. */
export function StepsList({
  steps,
  tone = "page",
}: {
  steps: { step: string; title: string; body: string }[];
  tone?: "page" | "band";
}) {
  const t = useT();
  const rule = tone === "band" ? "border-band-foreground/20" : "border-ink/15";
  const body = tone === "band" ? "text-band-foreground/75" : "text-ink/70";
  return (
    <ol className={`border-t ${rule}`}>
      {steps.map((s) => (
        <li
          key={s.step}
          className={`grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-4 border-b ${rule} py-5`}
        >
          <span className="font-display text-lg">{t(s.title)}</span>
          <span className={`text-[15px] leading-relaxed ${body}`}>
            {t(s.body)}
          </span>
        </li>
      ))}
    </ol>
  );
}

/**
 * A piece in a grid: the whole artwork, never cropped, on a pale mat of fixed
 * proportion so captions line up across a row the way frames do on a wall.
 */
export function ArtworkTile({
  artwork,
  sizes = "(min-width: 1024px) 25vw, 50vw",
  showPrice = true,
  eager = false,
}: {
  artwork: Artwork;
  sizes?: string;
  showPrice?: boolean;
  eager?: boolean;
}) {
  const t = useT();
  return (
    <div className="group relative">
      <Link to="/gallery/$id" params={{ id: artwork.id }} className="block">
        <ArtworkThumb artwork={artwork} sizes={sizes} eager={eager} />
        <ArtworkCaption
          artwork={artwork}
          showPrice={showPrice}
          className="mt-3"
        />
      </Link>
      {/* A sibling of the link, not inside it: a button nested in a link is
          invalid and confuses screen readers. */}
      <SaveButton
        id={artwork.id}
        title={t(artwork.title)}
        className="absolute right-2 top-2 md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100"
      />
    </div>
  );
}

/**
 * Save a piece to the visitor's own list (kept in their browser — see
 * lib/saved.ts). A heart on the image in grids; a labelled button on the
 * artwork page.
 */
export function SaveButton({
  id,
  title,
  variant = "icon",
  className = "",
  track,
}: {
  id: string;
  title: string;
  variant?: "icon" | "label";
  className?: string;
  /** Analytics name for a save made here (counted only when saving). */
  track?: string;
}) {
  const t = useT();
  const { isSaved, toggle, ready } = useSavedArtworks();
  const saved = ready && isSaved(id);
  const label = saved
    ? t("Remove {title} from saved", { title })
    : t("Save {title}", { title });
  if (variant === "label")
    return (
      <button
        type="button"
        onClick={() => toggle(id)}
        aria-pressed={saved}
        data-track={track}
        className={`inline-flex items-center gap-2 rounded-full border border-ink/30 px-4 py-3 text-[15px] text-ink transition-colors hover:border-ink ${className}`}
      >
        <Heart size={16} className={saved ? "fill-gold text-gold" : ""} />
        {saved ? t("Saved") : t("Save")}
      </button>
    );
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(id);
      }}
      aria-pressed={saved}
      data-track={track}
      aria-label={label}
      title={label}
      className={`flex h-9 w-9 items-center justify-center bg-canvas/90 text-ink transition-opacity hover:text-gold ${className}`}
    >
      <Heart size={16} className={saved ? "fill-gold text-gold" : ""} />
    </button>
  );
}
