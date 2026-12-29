import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import { Layout } from "@/components/site/Layout";
import { formatSizeShort } from "@/lib/artwork-size";
import {
  ArtworkCaption,
  container,
  textLink,
} from "@/components/site/Editorial";
import { disciplines, fromArtworkRow } from "@/lib/gallery-data";
import { listArtworks } from "@/lib/data/artworks";
import { fromLearnRow, listLearnPosts } from "@/lib/data/learn";
import { listAboutEntries, listMediaItems } from "@/lib/data/content";
import { sized, srcSetFor } from "@/lib/images";
import { canonical, seoMeta } from "@/lib/seo";
import { langOf, translator, useT } from "@/lib/i18n";

/**
 * The studio journal.
 *
 * Built only from things that already exist and are already edited in the
 * Studio — so it is never stale and never invented:
 * - new in the studio: the most recent pieces in the archive;
 * - notes from the studio: published Learn articles;
 * - from the departments: photographs and video added to a department;
 * - the record: exhibitions and press, once any are entered.
 * A section with nothing in it is left out rather than shown empty.
 */
export const Route = createFileRoute("/journal")({
  loader: async () => {
    const [rows, posts, media, record] = await Promise.all([
      listArtworks(),
      listLearnPosts(),
      listMediaItems(),
      listAboutEntries(),
    ]);
    const artworks = rows.map(fromArtworkRow);
    // Newest first: the year, then the order pieces were added in.
    const recent = [...artworks]
      .sort((a, b) => b.year - a.year || b.sortOrder - a.sortOrder)
      .slice(0, 7);
    return {
      recent,
      posts: posts.map(fromLearnRow),
      media: media.filter((m) => m.image_path).slice(0, 6),
      record: record.filter(
        (r) => r.kind === "exhibition" || r.kind === "press",
      ),
    };
  },
  head: ({ matches }) => {
    const lang = langOf(matches);
    const t = translator(lang);
    return {
      meta: seoMeta(
        t("Studio Journal — New Work, Notes & Projects | MillerArtz"),
        t(
          "What is new at the MillerArtz studio in Arusha: the latest paintings and murals by Miller S.K., notes on how the work is made, and news from the five departments.",
        ),
        "/journal",
        undefined,
        lang,
      ),
      links: [canonical("/journal", lang)],
    };
  },
  component: Journal,
});

function Journal() {
  const t = useT();
  const { recent, posts, media, record } = Route.useLoaderData();
  const [lead, ...more] = recent;
  const deptLabel = (collection: string) =>
    disciplines.find((d) => `dept:${d.id}` === collection)?.label ?? "";

  return (
    <Layout>
      {/* ── The opening: a dark room, the newest piece lit on the right,
          its particulars called out along fine leader lines, and the next
          piece waiting in a glass card. ─────────────────────────────── */}
      <section
        className="relative isolate overflow-hidden text-[#e6eee9]"
        style={{
          background:
            "radial-gradient(60% 70% at 72% 45%, #173a32 0%, #0b1d18 50%, #050d0b 100%)",
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            background:
              "radial-gradient(42rem 30rem at 100% 100%, rgb(22 110 84 / 0.35), transparent 60%), radial-gradient(30rem 24rem at 0% 0%, rgb(20 70 90 / 0.3), transparent 60%)",
          }}
        />
        <div
          className={`${container} grid items-center gap-12 pb-14 pt-12 lg:min-h-[calc(92svh-5rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:pb-16`}
        >
          <div className="relative z-10">
            <p className="text-sm text-[#e6eee9]/70">{t("Journal")}</p>
            <h1 className="mt-4 bg-gradient-to-b from-[#f4f6f2] via-[#e6eee9] to-[#e6eee9]/45 bg-clip-text font-display text-[clamp(3.4rem,8vw,7.5rem)] font-medium leading-[0.9] text-transparent">
              {t("From the studio.")}
            </h1>
            <p className="mt-6 max-w-md text-base leading-relaxed text-[#e6eee9]/80 md:text-[17px]">
              {t(
                "New work as it leaves the easel, notes on how it is made, and what the other departments are up to.",
              )}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href={
                  posts.length > 0 ? "#notes" : more.length > 1 ? "#new" : "/gallery"
                }
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-b from-[#3f8f74] to-[#1f4a40] px-6 py-3 text-[15px] font-medium text-[#f1f0e8] shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_10px_24px_-12px_rgb(63_143_116/0.8)] transition-transform hover:-translate-y-0.5"
              >
                {t("Read the journal")}
                <ArrowDown size={16} />
              </a>
              <Link
                to="/gallery"
                className="inline-flex items-center gap-3 text-sm text-[#e6eee9]/85 hover:text-[#e6eee9]"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e6eee9]/40">
                  <ArrowRight size={15} />
                </span>
                {t("The full archive")}
              </Link>
            </div>

            {more[0] && (
              <Link
                to="/gallery/$id"
                params={{ id: more[0].id }}
                className="glass-dark group mt-12 flex w-full max-w-[17rem] items-center gap-4 rounded-2xl p-3 pr-5 transition-colors hover:border-[#e6eee9]/30"
              >
                <img
                  src={sized(more[0].image, 240)}
                  alt=""
                  loading="lazy"
                  className="h-20 w-20 shrink-0 rounded-xl object-cover"
                />
                <span className="min-w-0">
                  <span className="block text-xs text-[#e6eee9]/60">
                    {t("Also new")}
                  </span>
                  <span className="mt-0.5 block truncate font-display text-xl text-[#e6eee9]">
                    {t(more[0].title)}
                  </span>
                </span>
                <ArrowUpRight
                  size={16}
                  className="ml-auto shrink-0 text-[#e6eee9]/70 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                />
              </Link>
            )}
          </div>

          {lead && (
            <figure className="relative">
              <Link
                to="/gallery/$id"
                params={{ id: lead.id }}
                className="relative mx-auto block w-fit"
              >
                <img
                  src={sized(lead.image, 1100)}
                  srcSet={srcSetFor(lead.image, [640, 960, 1280])}
                  sizes="(min-width: 1024px) 45vw, 90vw"
                  alt={t(lead.title)}
                  className="block max-h-[68svh] w-auto max-w-full object-contain shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)]"
                />
              </Link>
              {/* Particulars on leader lines, the way a catalogue calls out details. */}
              <figcaption className="mt-6 flex flex-wrap gap-2 lg:absolute lg:-bottom-4 lg:right-0 lg:mt-0 lg:flex-col lg:items-end">
                {[
                  t(lead.title),
                  t(lead.medium).trim(),
                  [
                    formatSizeShort(lead.widthCm, lead.heightCm, t("cm")),
                    String(lead.year),
                  ]
                    .filter(Boolean)
                    .join(" · "),
                ]
                  .filter(Boolean)
                  .map((label, i) => (
                    <span key={i} className="flex items-center">
                      <span
                        aria-hidden="true"
                        className="hidden h-px w-10 bg-[#e6eee9]/40 lg:block"
                      />
                      <span
                        className={`glass-dark rounded-full px-4 py-1.5 text-[13px] text-[#e6eee9] ${
                          i === 0 ? "font-display text-base italic" : ""
                        }`}
                      >
                        {label}
                      </span>
                    </span>
                  ))}
              </figcaption>
            </figure>
          )}
        </div>
      </section>

      {/* ── New in the studio ─────────────────────────────────────── */}
      {more.length > 1 && (
        <section
          id="new"
          className={`${container} scroll-mt-24 py-14 md:py-20`}
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-display text-[2.1rem] leading-tight text-ink md:text-5xl">
              {t("New in the studio")}
            </h2>
            <span className="flex flex-wrap gap-x-6 gap-y-2">
              <Link to="/portfolio" className={`${textLink} text-ink`}>
                {t("The portfolio")}
              </Link>
              <Link to="/gallery" className={`${textLink} text-ink`}>
                {t("The full archive")}
              </Link>
            </span>
          </div>
          <ul className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6">
            {more.slice(1, 7).map((a) => (
              <li key={a.id}>
                <Link
                  to="/gallery/$id"
                  params={{ id: a.id }}
                  className="glass group block h-full rounded-3xl p-3 transition-transform hover:-translate-y-1 md:p-4"
                >
                  <span className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl bg-paper p-[6%]">
                    <img
                      src={sized(a.image, 640)}
                      srcSet={srcSetFor(a.image, [320, 480, 640])}
                      sizes="(min-width: 768px) 30vw, 45vw"
                      alt={t(a.title)}
                      loading="lazy"
                      className="h-full w-full object-contain"
                    />
                  </span>
                  <span className="mt-3 flex items-start justify-between gap-3 px-1">
                    <ArtworkCaption artwork={a} className="text-[13px]" />
                    <ArrowUpRight
                      size={16}
                      className="mt-1 shrink-0 text-ink/60 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ── Notes from the studio ─────────────────────────────────── */}
      {posts.length > 0 && (
        <section id="notes" className="scroll-mt-24">
          <div className={`${container} py-14 md:py-20`}>
            <h2 className="font-display text-[2.1rem] leading-tight text-ink md:text-5xl">
              {t("Notes from the studio")}
            </h2>
            <ul className="mt-8 grid gap-4 md:gap-6">
              {posts.map((p) => (
                <li key={p.id}>
                  <Link
                    to="/learn/$slug"
                    params={{ slug: p.id }}
                    className="glass group grid gap-4 rounded-3xl p-4 transition-transform hover:-translate-y-0.5 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-8 md:p-5"
                  >
                    {p.cover ? (
                      <img
                        src={sized(p.cover, 400)}
                        alt=""
                        loading="lazy"
                        className="aspect-[4/3] w-full rounded-2xl object-cover md:w-48"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="pattern-field hidden aspect-[4/3] w-48 rounded-2xl md:block"
                      />
                    )}
                    <span>
                      <span className="text-sm text-ink/70">
                        {t(
                          disciplines.find((d) => d.id === p.discipline)
                            ?.label ?? "",
                        )}
                      </span>
                      <span className="mt-1 block font-display text-3xl text-ink group-hover:text-gold">
                        {p.title}
                      </span>
                      {p.excerpt && (
                        <span className="mt-2 block max-w-2xl text-[15px] leading-relaxed text-ink/80">
                          {p.excerpt}
                        </span>
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ── From the departments ──────────────────────────────────── */}
      {media.length > 0 && (
        <section
          className={`${container} border-t border-ink/15 py-12 md:py-16`}
        >
          <h2 className="font-display text-[2.1rem] leading-tight text-ink md:text-5xl">
            {t("From the departments")}
          </h2>
          <ul className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {media.map((m) => (
              <li key={m.id}>
                <img
                  src={sized(m.image_path!, 640)}
                  srcSet={srcSetFor(m.image_path!)}
                  sizes="(min-width: 1024px) 30vw, 50vw"
                  alt={m.title || ""}
                  loading="lazy"
                  className="aspect-[4/3] w-full rounded-3xl object-cover"
                />
                <p className="mt-3 text-sm text-ink/70">
                  {t(deptLabel(m.collection))}
                </p>
                {m.title && (
                  <p className="font-display text-2xl text-ink">{m.title}</p>
                )}
                {m.caption && (
                  <p className="mt-1 text-[15px] leading-relaxed text-ink/80">
                    {m.caption}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ── The record ────────────────────────────────────────────── */}
      {record.length > 0 && (
        <section
          className={`${container} border-t border-ink/15 py-12 md:py-16`}
        >
          <h2 className="font-display text-[2.1rem] leading-tight text-ink md:text-5xl">
            {t("Exhibitions & press")}
          </h2>
          <ul className="mt-8 divide-y divide-ink/15 border-y border-ink/15">
            {record.map((r) => (
              <li
                key={r.id}
                className="grid gap-1 py-4 md:grid-cols-[10rem_minmax(0,1fr)] md:gap-8"
              >
                <span className="text-sm text-ink/70">{r.date_text}</span>
                <span>
                  {r.url ? (
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener"
                      className="font-display text-2xl text-ink hover:text-gold"
                    >
                      {r.title}
                    </a>
                  ) : (
                    <span className="font-display text-2xl text-ink">
                      {r.title}
                    </span>
                  )}
                  {r.subtitle && (
                    <span className="block text-[15px] text-ink/80">
                      {r.subtitle}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Layout>
  );
}
