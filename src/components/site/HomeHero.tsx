import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { useT } from "@/lib/i18n";

/**
 * The opening of the home page.
 *
 * A painting stands in the brand's arch on the left, a hairline arch drawn
 * just behind it; a round window at its foot shows the same piece close up,
 * ringed with the studio's name. On the right: the headline in two voices
 * (serif capitals over sans capitals), a line of introduction, the two ways
 * in, and a small slider — 01 to 03 — that walks through a few works with
 * their title, particulars and price, and a button to open each one.
 *
 * Everything shown comes from the archive: no stock photography, no made-up
 * prices. A piece that isn't for sale shows its status instead of a price.
 */
export type HeroSlide = {
  id: string | null;
  title: string;
  /** Small serif line above the title — medium and year. */
  kicker: string;
  /** Particulars under the title — size, discipline. */
  detail: string;
  /** Price for a piece for sale, else its status. */
  priceLine: string;
  isPrice: boolean;
  image: string;
  srcSet?: string;
  /** A close-up for the round window; falls back to the image itself, zoomed. */
  closeUp?: string;
  alt: string;
};

const INTERVAL = 7000;

export function HomeHero({
  slides,
  title,
  text,
}: {
  slides: HeroSlide[];
  title: string;
  text: string;
}) {
  const t = useT();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const count = slides.length;
  const slide = slides[index] ?? slides[0];

  const go = useCallback(
    (step: number) => setIndex((i) => (i + step + count) % count),
    [count],
  );

  useEffect(() => {
    if (!playing || count < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setTimeout(() => go(1), INTERVAL);
    return () => window.clearTimeout(id);
  }, [playing, index, go, count]);

  // Two voices: the first half of the headline in serif capitals, the rest in
  // sans capitals underneath.
  const words = title.trim().split(/\s+/);
  const cut = words.length >= 3 ? Math.floor(words.length / 2) : words.length;
  const lineOne = words.slice(0, cut).join(" ");
  const lineTwo = words.slice(cut).join(" ");
  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <section className="relative">
      <div className="mx-auto grid max-w-[90rem] items-center gap-x-12 gap-y-12 px-4 pb-14 pt-8 md:px-8 lg:min-h-[calc(100svh-5rem)] lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)] lg:pb-12 lg:pt-6 xl:gap-x-20">
        {/* ── The arch ─────────────────────────────────────────────── */}
        <div className="relative mx-auto w-[min(82vw,26rem)] lg:mx-0 lg:w-full lg:max-w-[32rem]">
          <span
            aria-hidden="true"
            className="absolute inset-0 -translate-y-3 translate-x-3 rounded-t-[999px] border border-ink/25 md:-translate-y-4 md:translate-x-4"
          />
          <Link
            to={slide.id ? "/gallery/$id" : "/gallery"}
            params={slide.id ? { id: slide.id } : undefined}
            className="relative block aspect-[4/5.4] overflow-hidden rounded-t-[999px] bg-paper"
          >
            {slides.map((s, i) => (
              <img
                key={s.image}
                src={s.image}
                srcSet={s.srcSet}
                sizes="(min-width: 1024px) 32rem, 82vw"
                alt={i === index ? s.alt : ""}
                aria-hidden={i === index ? undefined : true}
                fetchPriority={i === 0 ? "high" : undefined}
                loading={i === 0 ? "eager" : "lazy"}
                className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-[1200ms] ease-out ${
                  i === index
                    ? "scale-100 opacity-100"
                    : "scale-[1.04] opacity-0"
                }`}
              />
            ))}
          </Link>

          {/* The round window: the same piece, close. */}
          <div className="absolute -bottom-6 -right-4 h-32 w-32 sm:h-40 sm:w-40 md:-right-10 lg:-right-14 lg:h-48 lg:w-48">
            <svg
              viewBox="0 0 200 200"
              aria-hidden="true"
              className="absolute inset-0 h-full w-full animate-[spin_60s_linear_infinite] text-ink/70 motion-reduce:animate-none"
            >
              <defs>
                <path
                  id="hero-ring"
                  d="M100,100 m-86,0 a86,86 0 1,1 172,0 a86,86 0 1,1 -172,0"
                />
              </defs>
              <text
                fontSize="11"
                letterSpacing="5"
                fill="currentColor"
                className="font-sans uppercase"
              >
                <textPath href="#hero-ring">
                  {`MillerArtz · Arusha · Tanzania · ${t("Drawn by hand")} ·`}
                </textPath>
              </text>
            </svg>
            <div className="absolute inset-[14%] overflow-hidden rounded-full border-[5px] border-canvas bg-paper shadow-[0_18px_40px_-16px_rgba(8,19,15,0.55)]">
              {slides.map((s, i) => (
                <img
                  key={s.image}
                  src={s.closeUp ?? s.image}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-[1200ms] ${
                    s.closeUp ? "" : "scale-[1.9]"
                  } ${i === index ? "opacity-100" : "opacity-0"}`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* ── The words and the slider ─────────────────────────────── */}
        <div className="min-w-0">
          <p className="text-sm text-ink/70">
            {t("MillerArtz — Arusha, Tanzania")}
          </p>
          <h1 className="mt-4 text-ink">
            <span className="block font-display text-[clamp(2.9rem,7.4vw,7.25rem)] font-medium uppercase leading-[0.88] tracking-[-0.01em]">
              {lineOne}
            </span>
            {lineTwo && (
              <span className="mt-2 block font-sans text-[clamp(1.9rem,4.6vw,4.4rem)] font-semibold uppercase leading-[0.95] tracking-[-0.03em]">
                {lineTwo}
              </span>
            )}
          </h1>
          <p className="mt-6 max-w-md text-base leading-relaxed text-ink/80 md:text-[17px]">
            {text}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Link
              to="/gallery"
              className="inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3.5 text-[15px] font-medium text-on-gold transition-colors hover:bg-gold-soft"
            >
              {t("Explore the collection")}
              <ArrowRight size={16} />
            </Link>
            <Link
              to="/commissions"
              className="border-b-2 border-ink pb-0.5 text-[15px] font-semibold text-ink transition-colors hover:border-gold hover:text-gold"
            >
              {t("Commission artwork")}
            </Link>
          </div>

          {count > 0 && (
            <div
              className="mt-12 lg:mt-16"
              aria-roledescription="carousel"
              aria-label={t("Selected works")}
            >
              <div className="flex items-center gap-4">
                <span className="text-xs font-semibold tabular-nums text-ink">
                  {pad(index + 1)}
                </span>
                <span className="relative h-px flex-1 bg-ink/20">
                  <span
                    className="absolute inset-y-0 left-0 bg-ink transition-[width] duration-700"
                    style={{ width: `${((index + 1) / count) * 100}%` }}
                  />
                </span>
                <span className="text-xs font-semibold tabular-nums text-ink/60">
                  {pad(count)}
                </span>
                {count > 1 && (
                  <div className="ml-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPlaying((p) => !p)}
                      aria-label={t(playing ? "Pause" : "Play")}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-ink/25 text-ink transition-colors hover:border-ink"
                    >
                      {playing ? <Pause size={14} /> : <Play size={14} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => go(-1)}
                      aria-label={t("Previous")}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-ink/25 text-ink transition-colors hover:border-ink"
                    >
                      <ArrowLeft size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => go(1)}
                      aria-label={t("Next")}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-ink/25 text-ink transition-colors hover:border-ink"
                    >
                      <ArrowRight size={15} />
                    </button>
                  </div>
                )}
              </div>

              <div
                className="mt-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-4"
                aria-live="polite"
              >
                <div className="min-w-0">
                  <p className="font-display text-lg italic text-brass-ink">
                    {slide.kicker}
                  </p>
                  <p className="mt-1 font-sans text-2xl font-semibold tracking-[-0.02em] text-ink md:text-3xl">
                    {slide.title}
                  </p>
                  {slide.detail && (
                    <p className="mt-1.5 text-sm text-ink/70">{slide.detail}</p>
                  )}
                </div>
                <div className="flex flex-col items-start gap-3 sm:items-end">
                  {slide.priceLine && (
                    <p
                      className={
                        slide.isPrice
                          ? "font-display text-3xl font-medium text-ink md:text-4xl"
                          : "text-sm font-medium text-ink/80"
                      }
                    >
                      {slide.priceLine}
                    </p>
                  )}
                  {slide.id && (
                    <Link
                      to="/gallery/$id"
                      params={{ id: slide.id }}
                      className="inline-flex items-center gap-2 rounded-full border border-ink/40 px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-ink hover:text-canvas"
                    >
                      {t("View the work")}
                      <ArrowRight size={14} />
                    </Link>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
