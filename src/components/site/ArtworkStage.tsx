import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, ArrowUpRight, Maximize2 } from "lucide-react";
import type { Artwork } from "@/lib/gallery-data";
import { sized, srcSetFor } from "@/lib/images";
import { useT } from "@/lib/i18n";

/**
 * The first thing seen when a painting is opened: the work alone on a dark
 * stage, lit from the middle, its title curving over it like a museum banner.
 * The pieces before and after it in the archive wait faintly on either side.
 *
 * Left: what it is, in small capitals, and a few lines about it with the way
 * back to its collection. Right: where it sits in the sequence and a round
 * button to the next work. Always dark, in both themes — it is a room for
 * looking, and the page below carries the details.
 */
export function ArtworkStage({
  artwork: a,
  previous,
  next,
  altText,
  onZoom,
}: {
  artwork: Artwork;
  previous: Artwork | null;
  next: Artwork | null;
  altText: string;
  onZoom: () => void;
}) {
  const t = useT();
  const title = t(a.title);
  // The banner shrinks for long titles so it always fits the arc.
  // Sized so the title fills a good part of the arc, as a banner would.
  const fontSize = Math.max(
    26,
    Math.min(84, Math.round(330 / (Math.max(title.length, 1) * 0.47))),
  );
  const lines = [t(a.categoryLabel), t(a.medium).trim(), String(a.year)].filter(
    Boolean,
  );
  const blurb = a.description?.trim();

  return (
    <section
      aria-label={title}
      className="relative isolate overflow-hidden text-[#e6eee9]"
      style={{
        background:
          "radial-gradient(70% 60% at 50% 42%, #173a32 0%, #0c1f1a 45%, #060f0c 100%)",
      }}
    >
      {/* Soft blue and green light at the corners. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(40rem 30rem at 100% 100%, rgb(22 110 84 / 0.28), transparent 60%), radial-gradient(36rem 28rem at 0% 0%, rgb(20 70 90 / 0.35), transparent 60%)",
        }}
      />

      <div className="mx-auto grid max-w-[90rem] gap-10 px-4 pb-12 pt-10 md:px-8 lg:min-h-[calc(100svh-5rem)] lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_minmax(0,12rem)] lg:items-stretch lg:gap-8 lg:pb-14 lg:pt-12">
        {/* ── Left: what it is ─────────────────────────────────────── */}
        <div className="order-2 flex flex-col justify-between gap-10 lg:order-1 lg:py-10">
          <p className="text-[13px] font-medium uppercase leading-relaxed tracking-[0.12em] text-[#e6eee9]/85">
            {lines.map((l, i) => (
              <span key={i} className="block">
                {l}
                {i === lines.length - 1 ? "." : ""}
              </span>
            ))}
          </p>
          <div>
            {blurb && (
              <p className="line-clamp-5 text-[15px] leading-relaxed text-[#e6eee9]/80">
                {blurb}
              </p>
            )}
            <div className="mt-5 flex items-center gap-3">
              <Link
                to="/gallery"
                search={{ category: a.category }}
                className="rounded-full border border-[#e6eee9]/40 px-4 py-2 text-sm text-[#e6eee9] transition-colors hover:bg-[#e6eee9] hover:text-[#08130f]"
              >
                {t("Explore the collection")}
              </Link>
              <a
                href="#details"
                aria-label={t("More about this piece")}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#e6eee9] text-[#08130f] transition-transform hover:translate-x-0.5"
              >
                <ArrowRight size={16} />
              </a>
            </div>
          </div>
        </div>

        {/* ── Centre: the work under its banner ────────────────────── */}
        <div className="relative order-1 flex flex-col items-center justify-center lg:order-2">
          {/* Neighbours waiting faintly on either side. */}
          {previous && (
            <img
              src={sized(previous.image, 480)}
              alt=""
              aria-hidden="true"
              loading="lazy"
              className="pointer-events-none absolute left-0 top-1/2 hidden max-h-[45%] w-auto max-w-[24%] -translate-y-1/2 opacity-20 blur-[2px] md:block"
            />
          )}
          {next && (
            <img
              src={sized(next.image, 480)}
              alt=""
              aria-hidden="true"
              loading="lazy"
              className="pointer-events-none absolute right-0 top-1/2 hidden max-h-[45%] w-auto max-w-[24%] -translate-y-1/2 opacity-20 blur-[2px] md:block"
            />
          )}

          <svg
            viewBox="0 0 600 190"
            className="relative z-10 -mb-8 w-[min(92vw,42rem)] overflow-visible drop-shadow-[0_4px_14px_rgba(0,0,0,0.55)] md:-mb-14"
            role="img"
            aria-label={title}
          >
            <defs>
              <path id="stage-arc" d="M 40,182 A 362,362 0 0,1 560,182" />
            </defs>
            <text
              fill="#f1f0e8"
              fontSize={fontSize}
              textAnchor="middle"
              className="font-display"
              style={{ fontWeight: 500, letterSpacing: "0.03em" }}
            >
              <textPath href="#stage-arc" startOffset="50%">
                {title}
              </textPath>
            </text>
          </svg>

          <button
            type="button"
            onClick={onZoom}
            className="group relative cursor-zoom-in"
            aria-label={t("View full screen and zoom")}
          >
            <img
              src={sized(a.image, 1280)}
              srcSet={srcSetFor(a.image, [480, 720, 960, 1280], 82)}
              sizes="(min-width: 1024px) 46vw, 90vw"
              alt={altText}
              fetchPriority="high"
              className="relative block max-h-[62svh] w-auto max-w-[min(88vw,40rem)] object-contain shadow-[0_30px_60px_-20px_rgba(0,0,0,0.75)] lg:max-h-[66svh]"
            />
            <span className="glass-dark absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-[#e6eee9] opacity-90 transition-opacity group-hover:opacity-100">
              <Maximize2 size={13} /> {t("Zoom")}
            </span>
          </button>
        </div>

        {/* ── Right: where it sits, and the next one ───────────────── */}
        <div className="order-3 flex items-center justify-between gap-6 lg:flex-col lg:items-end lg:justify-center lg:gap-10">
          <div className="flex items-center gap-2" aria-hidden="true">
            <span
              className={`h-1.5 w-1.5 rounded-full ${previous ? "bg-[#e6eee9]/35" : "bg-transparent"}`}
            />
            <span className="h-2.5 w-2.5 rounded-full border border-[#e6eee9] bg-[#e6eee9]" />
            <span
              className={`h-1.5 w-1.5 rounded-full ${next ? "bg-[#e6eee9]/35" : "bg-transparent"}`}
            />
          </div>
          <div className="flex items-center gap-5 lg:flex-col lg:items-end">
            {previous && (
              <Link
                to="/gallery/$id"
                params={{ id: previous.id }}
                className="inline-flex items-center gap-2 text-sm text-[#e6eee9]/75 hover:text-[#e6eee9]"
              >
                <ArrowLeft size={15} /> {t("Previous work")}
              </Link>
            )}
            {next && (
              <Link
                to="/gallery/$id"
                params={{ id: next.id }}
                className="group flex flex-col items-center gap-2 text-center"
              >
                <span className="relative inline-flex h-20 w-20 items-center justify-center rounded-full border border-[#e6eee9]/70 transition-colors group-hover:border-[#e6eee9]">
                  <span className="absolute h-14 w-14 overflow-hidden rounded-full opacity-80">
                    <img
                      src={sized(next.image, 160)}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </span>
                  <ArrowUpRight
                    size={30}
                    strokeWidth={2.25}
                    className="relative -translate-y-8 translate-x-8 text-[#e6eee9] transition-transform group-hover:-translate-y-9 group-hover:translate-x-9"
                  />
                </span>
                <span className="text-sm text-[#e6eee9] underline underline-offset-4">
                  {t("Next work")}
                </span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
