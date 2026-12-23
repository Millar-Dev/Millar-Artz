import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, MapPin, Ruler } from "lucide-react";
import { Layout } from "@/components/site/Layout";
import { StepsList } from "@/components/site/Editorial";
import { BeforeAfter } from "@/components/site/BeforeAfter";
import { disciplines, fromArtworkRow, type Artwork } from "@/lib/gallery-data";
import { listArtworks } from "@/lib/data/artworks";
import { getCaseStudyLink } from "@/lib/data/portfolio";
import { formatSize } from "@/lib/artwork-size";
import { sized, srcSetFor } from "@/lib/images";
import { absoluteUrl, artworkPath, canonical, jsonLd, seoMeta, SITE_URL } from "@/lib/seo";
import { langOf, translator, useT } from "@/lib/i18n";

/**
 * Murals, on their own terms.
 *
 * A mural is not a canvas: it is the size of a room, it belongs to somebody's
 * wall, and what it replaced is half the story. Shown in the gallery grid
 * among 30×45cm portraits, the scale disappeared and the only question a
 * client actually has — what would this do to my wall? — went unanswered.
 *
 * So each one gets the full width of the page, the wall before it where a
 * photograph exists, and the size in metres. Nothing here is for sale: a
 * mural is commissioned, and every call to action says so.
 */
export const Route = createFileRoute("/murals")({
  loader: async () => {
    const [rows, caseStudies] = await Promise.all([
      listArtworks(),
      getCaseStudyLink().catch(() => null),
    ]);
    const murals = rows.map(fromArtworkRow).filter((a) => a.category === "mural");
    return { murals, caseStudies };
  },
  head: ({ matches, loaderData }) => {
    const lang = langOf(matches);
    const t = translator(lang);
    return {
      meta: seoMeta(
        t("Murals — Wall Painting by Miller S.K. | MillerArtz"),
        t("Hand-painted murals by Tanzanian artist Miller S.K. in Arusha — interior and exterior walls, painted on site at any scale. See the wall before and after."),
        "/murals",
        undefined,
        lang,
      ),
      links: [canonical("/murals", lang)],
      scripts: [
        jsonLd({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          "@id": `${SITE_URL}/murals#murals`,
          name: t("Murals — Wall Painting by Miller S.K. | MillerArtz"),
          url: `${SITE_URL}/murals`,
          isPartOf: { "@id": `${SITE_URL}/#website` },
          about: { "@type": "Service", name: "Mural painting", provider: { "@id": `${SITE_URL}/#studio` } },
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: loaderData?.murals.length ?? 0,
            itemListElement: (loaderData?.murals ?? []).map((m, i) => ({
              "@type": "ListItem",
              position: i + 1,
              item: {
                "@type": "VisualArtwork",
                "@id": `${absoluteUrl(artworkPath(m.id))}#artwork`,
                url: absoluteUrl(artworkPath(m.id)),
                name: m.title,
                image: m.image,
                artMedium: m.medium,
                dateCreated: String(m.year),
                creator: { "@id": `${SITE_URL}/#artist` },
              },
            })),
          },
        }),
      ],
    };
  },
  component: Murals,
});

/** Walls are measured in metres; 523 × 212 cm means nothing on a building. */
function wallSize(a: Artwork, t: (s: string, v?: Record<string, string | number>) => string) {
  if (!a.widthCm || !a.heightCm) return "";
  if (a.widthCm < 200 && a.heightCm < 200) return formatSize(a.widthCm, a.heightCm, { cm: t("cm"), in: t("in") });
  const m = (n: number) => String(Math.round(n) / 100);
  return t("{width} × {height} m of wall", { width: m(a.widthCm), height: m(a.heightCm) });
}

function Murals() {
  const t = useT();
  const { murals, caseStudies } = Route.useLoaderData();
  const painting = disciplines.find((d) => d.id === "painting")!;

  return (
    <Layout dept={{ accent: painting.accent, hue: painting.hue }}>
      <section className="grain relative pt-16 pb-10">
        <div className="relative mx-auto w-full max-w-[90rem] px-4 md:px-8">
          <Link
            to="/paintings"
            className="text-sm font-semibold text-ink/70 hover:text-ink"
          >
            {t("Paintings")}
          </Link>
          <h1 className="mt-6 max-w-3xl font-display text-5xl leading-[1.05] text-ink md:text-6xl">
            {t("Walls, painted by hand.")}
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-ink/70">
            {t("Murals are painted where they live — a shop front, a stairwell, a child's room, a compound wall. The work is quoted per wall, painted on site, and sealed to survive the weather it will stand in.")}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/commissions"
              search={{ type: "mural-home" }}
              className="inline-flex items-center gap-2 rounded-full bg-gold px-7 py-3.5 text-[15px] font-medium text-on-gold hover:bg-gold-soft"
            >
              {t("Commission a mural")}
              <ArrowRight size={15} />
            </Link>
            <Link
              to="/faq"
              hash="payment"
              className="rounded-full border border-ink/15 px-6 py-3.5 text-[15px] font-medium text-ink/70 hover:text-ink"
            >
              {t("How commissions work")}
            </Link>
            {/* Only once a case study is published, so the link never
                lands on a page without one. */}
            {caseStudies &&
              (caseStudies.slug ? (
                <Link
                  to="/portfolio/projects/$slug"
                  params={{ slug: caseStudies.slug }}
                  className="rounded-full border border-ink/15 px-6 py-3.5 text-[15px] font-medium text-ink/70 hover:text-ink"
                >
                  {t(caseStudies.count > 1 ? "Mural case studies" : "Mural case study")}
                </Link>
              ) : (
                <Link
                  to="/portfolio"
                  hash="projects"
                  className="rounded-full border border-ink/15 px-6 py-3.5 text-[15px] font-medium text-ink/70 hover:text-ink"
                >
                  {t(caseStudies.count > 1 ? "Mural case studies" : "Mural case study")}
                </Link>
              ))}
          </div>
        </div>
      </section>

      {/* One wall per row: the photograph at its own proportions, never
          taller than the screen, with its label beside it on wide screens. */}
      <section className="border-t border-ink/15 py-10 md:py-16">
        <div className="mx-auto w-full max-w-[90rem] space-y-16 px-4 md:space-y-24 md:px-8">
          {murals.length === 0 ? (
            <p className="py-16 font-display text-2xl text-ink/70">
              {t("Photographs of the walls are on their way.")}
            </p>
          ) : (
            murals.map((m: Artwork) => {
              const ratio = m.widthCm && m.heightCm ? m.widthCm / m.heightCm : undefined;
              return (
                <article key={m.id} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-end lg:gap-12">
                  {/* Never taller than the screen: a portrait wall gets
                      narrower instead of running on for three screens. */}
                  <div className="w-full" style={{ maxWidth: ratio ? `calc(78svh * ${ratio})` : undefined }}>
                  {m.beforeImage ? (
                    <BeforeAfter
                      before={m.beforeImage}
                      after={m.image}
                      alt={t("{title} — mural by Miller S.K.", { title: m.title })}
                      aspectRatio={ratio}
                    />
                  ) : (
                    <div
                      className="overflow-hidden bg-paper"
                      style={{ aspectRatio: ratio ?? 3 / 2 }}
                    >
                      <img
                        src={sized(m.image, 1280)}
                        srcSet={srcSetFor(m.image, [480, 720, 960, 1280], 80)}
                        sizes="(min-width: 1024px) 70vw, 100vw"
                        alt={t("{title} — mural by Miller S.K.", { title: m.title })}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                  </div>

                  <div className="border-t border-ink/15 pt-4 lg:pb-1">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h2 className="font-display text-3xl italic text-ink">
                        <Link to="/gallery/$id" params={{ id: m.id }} className="hover:text-gold">
                          {m.title}
                        </Link>
                      </h2>
                      <p className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-ink/70">
                        <span className="inline-flex items-center gap-2">
                          <MapPin size={14} className="text-ink/70" />
                          {t(m.medium)}
                        </span>
                        {wallSize(m, t) && (
                          <span className="inline-flex items-center gap-2">
                            <Ruler size={14} className="text-ink/70" />
                            {wallSize(m, t)}
                          </span>
                        )}
                        <span>{m.year}</span>
                      </p>
                    </div>
                    <span className="shrink-0 text-sm text-ink/70">{t("Past commission")}</span>
                  </div>

                  {m.description && (
                    <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink/75">
                      {m.description}
                    </p>
                  )}

                  <div className="mt-5 flex flex-wrap gap-3">
                    <Link
                      to="/contact"
                      search={{ type: "Mural", piece: m.title }}
                      className="rounded-full bg-gold px-6 py-3 text-[15px] font-medium text-on-gold hover:bg-gold-soft"
                    >
                      {t("Commission a wall like this")}
                    </Link>
                    <Link
                      to="/gallery/$id"
                      params={{ id: m.id }}
                      className="border border-ink px-5 py-3 text-[15px] font-medium text-ink hover:bg-ink hover:text-canvas"
                    >
                      {t("Details")}
                    </Link>
                  </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>

      {/* What a client actually wants to know before they ask. */}
      <section className="border-t border-ink/15 bg-paper py-14 md:py-20">
        <div className="mx-auto grid w-full max-w-[90rem] gap-10 px-4 md:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-20">
          <div>
          <h2 className="font-display text-3xl text-ink md:text-[2.5rem]">{t("How a mural happens")}</h2>
          <Link
            to="/commissions"
            search={{ type: "mural-home" }}
            className="mt-8 inline-block rounded-full bg-gold px-8 py-3.5 text-[15px] font-medium text-on-gold hover:bg-gold-soft"
          >
            {t("Tell us about your wall")}
          </Link>
          </div>
          <StepsList
            steps={[
              { step: "1", title: "We look at the wall", body: "Together, in person where that's possible: the surface, the size, the light it gets, and whose permission is needed." },
              { step: "2", title: "A design, then a quotation", body: "Sketches for the wall as it is, agreed before anything is bought. The price covers paint, preparation, days on site and sealing." },
              { step: "3", title: "Painted on site", body: "Prepared, primed and painted where it stands, then sealed for the weather it will live in." },
            ]}
          />
        </div>
      </section>
    </Layout>
  );
}
