import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Eye } from "lucide-react";
import { ZoomViewer } from "./ZoomViewer";
import { useCurrency } from "./CurrencyProvider";
import type { Artwork } from "@/lib/gallery-data";
import { formatSizeShort } from "@/lib/artwork-size";
import { useT } from "@/lib/i18n";

/**
 * Pieces shared by the portfolio and its case studies.
 */

/** The owner looking at unpublished changes. Never seen by visitors: the
 *  server only honours ?preview for a signed-in Studio session. */
export function PreviewBar({ back = "/studio/portfolio" }: { back?: string }) {
  return (
    <div className="sticky top-0 z-[60] flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-ink px-4 py-2 text-center text-sm text-canvas print:hidden">
      <span className="inline-flex items-center gap-2">
        <Eye size={15} /> Preview of your draft — visitors still see the
        published portfolio.
      </span>
      <a href={back} className="underline underline-offset-4">
        Back to the Studio
      </a>
    </div>
  );
}

/** "Available · TSh 1,200,000", "Sold", "In a private collection". */
export function Availability({ artwork: a }: { artwork: Artwork }) {
  const t = useT();
  const { price } = useCurrency();
  if (a.status === "available" && a.price != null)
    return (
      <span>
        <span className="text-ink">{t("Available")}</span>
        <span className="text-ink/50"> · </span>
        <span className="text-ink">{price(a.price, a.currency).display}</span>
      </span>
    );
  if (a.status === "work_in_progress")
    return <span className="text-ink">{t("Work in Progress")}</span>;
  if (a.status === "reserved") return <span>{t("Reserved")}</span>;
  if (a.status === "sold")
    return <span>{t("Sold — in a private collection")}</span>;
  return <span>{t("Not for sale")}</span>;
}

/** Year · medium · size, the middle line of a wall label. */
export function WorkFacts({ artwork: a }: { artwork: Artwork }) {
  const t = useT();
  const size = formatSizeShort(a.widthCm, a.heightCm, t("cm"));
  return (
    <span>
      {a.year} · {t(a.medium)}
      {size && ` · ${size}`}
    </span>
  );
}

/**
 * Full-screen viewing that steps through a sequence: the zoom viewer the
 * artwork pages use, with previous / next (buttons, or the arrow keys).
 */
export function SequenceViewer({
  items,
  index,
  onIndex,
  onClose,
}: {
  items: { src: string; alt: string; caption: ReactNode }[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const t = useT();
  const n = items.length;
  const go = (d: number) => onIndex((index + d + n) % n);
  useEffect(() => {
    if (n < 2) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  const item = items[index];
  if (!item) return null;
  const btn =
    "inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/30 text-white hover:border-white";
  return (
    <ZoomViewer
      src={item.src}
      alt={item.alt}
      onClose={onClose}
      caption={
        <span className="flex flex-wrap items-center justify-center gap-4">
          {n > 1 && (
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label={t("Previous")}
              className={btn}
            >
              <ArrowLeft size={16} />
            </button>
          )}
          <span>
            {item.caption}
            {n > 1 && (
              <span className="ml-2 opacity-60">
                {index + 1} / {n}
              </span>
            )}
          </span>
          {n > 1 && (
            <button
              type="button"
              onClick={() => go(1)}
              aria-label={t("Next")}
              className={btn}
            >
              <ArrowRight size={16} />
            </button>
          )}
        </span>
      }
    />
  );
}

/** Which section is on screen, for the discreet index. */
export function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0] ?? "");
  const key = ids.join(",");
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const seen = new Map<string, number>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          seen.set(e.target.id, e.isIntersecting ? e.intersectionRatio : 0);
        const best = [...seen.entries()].sort((a, b) => b[1] - a[1])[0];
        if (best && best[1] > 0) setActive(best[0]);
      },
      { rootMargin: "-30% 0px -50% 0px", threshold: [0, 0.01, 0.2, 0.5] },
    );
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return active;
}

/** A plain-text block with paragraphs kept. */
export function Paragraphs({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  return (
    <div className={className}>
      {text
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p, i) => (
          <p key={i} className={i ? "mt-5" : ""}>
            {p}
          </p>
        ))}
    </div>
  );
}

export function SectionNumber({
  n,
  children,
}: {
  n: number;
  children: ReactNode;
}) {
  return (
    <p className="flex items-baseline gap-3 font-brand text-xs uppercase tracking-[0.22em] text-ink/60">
      <span className="text-gold">{String(n).padStart(2, "0")}</span>
      <span
        aria-hidden="true"
        className="h-px w-10 translate-y-[-3px] bg-ink/25"
      />
      {children}
    </p>
  );
}

export function BackToPortfolio({ preview = false }: { preview?: boolean }) {
  const t = useT();
  return (
    <Link
      to="/portfolio"
      hash="projects"
      search={preview ? { preview: true } : {}}
      className="inline-flex items-center gap-2 text-sm text-ink/70 hover:text-ink"
    >
      <ArrowLeft size={15} /> {t("Portfolio")}
    </Link>
  );
}
