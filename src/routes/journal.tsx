import { createFileRoute, Link } from "@tanstack/react-router";
import { Layout } from "@/components/site/Layout";
import {
  ArtworkCaption,
  ArtworkTile,
  container,
  PageHeader,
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
      <PageHeader
        trail={t("Journal")}
        title={t("From the studio.")}
        intro={t(
          "New work as it leaves the easel, notes on how it is made, and what the other departments are up to.",
        )}
      />

      {/* ── New in the studio ─────────────────────────────────────── */}
      {lead && (
        <section
          className={`${container} border-t border-ink/15 py-12 md:py-16`}
        >
          <h2 className="font-display text-[2.1rem] leading-tight text-ink md:text-5xl">
            {t("New in the studio")}
          </h2>
          <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-16">
            <figure>
              <Link
                to="/gallery/$id"
                params={{ id: lead.id }}
                className="flex items-center justify-center bg-paper p-[5%]"
              >
                <img
                  src={sized(lead.image, 1100)}
                  srcSet={srcSetFor(lead.image, [640, 960, 1280])}
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  alt={t(lead.title)}
                  className="max-h-[70svh] w-auto max-w-full object-contain"
                />
              </Link>
              <figcaption className="mt-4">
                <ArtworkCaption artwork={lead} />
                {lead.description && (
                  <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-ink/80">
                    {lead.description}
                  </p>
                )}
              </figcaption>
            </figure>
            <ul className="grid grid-cols-2 content-start gap-x-4 gap-y-10 md:gap-x-6">
              {more.slice(0, 6).map((a) => (
                <li key={a.id}>
                  <ArtworkTile
                    artwork={a}
                    sizes="(min-width: 1024px) 18vw, 45vw"
                  />
                </li>
              ))}
            </ul>
          </div>
          <Link to="/gallery" className={`${textLink} mt-10 text-ink`}>
            {t("The full archive")}
          </Link>
        </section>
      )}

      {/* ── Notes from the studio ─────────────────────────────────── */}
      {posts.length > 0 && (
        <section className="border-t border-ink/15 bg-paper">
          <div className={`${container} py-12 md:py-16`}>
            <h2 className="font-display text-[2.1rem] leading-tight text-ink md:text-5xl">
              {t("Notes from the studio")}
            </h2>
            <ul className="mt-8 divide-y divide-ink/15 border-y border-ink/15">
              {posts.map((p) => (
                <li key={p.id}>
                  <Link
                    to="/learn/$slug"
                    params={{ slug: p.id }}
                    className="group grid gap-4 py-6 md:grid-cols-[10rem_minmax(0,1fr)] md:gap-8"
                  >
                    {p.cover ? (
                      <img
                        src={sized(p.cover, 400)}
                        alt=""
                        loading="lazy"
                        className="aspect-[4/3] w-full object-cover md:w-40"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="pattern-field hidden aspect-[4/3] w-40 md:block"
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
                  className="aspect-[4/3] w-full object-cover"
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
