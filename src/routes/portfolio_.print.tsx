import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { Printer } from "lucide-react";
import fallbackPortrait from "@/assets/me-portrait.jpg";
import { getPortfolio } from "@/lib/data/portfolio";
import { getSiteSettings } from "@/lib/data/site-settings";
import { listPublishedProjects } from "@/lib/data/portfolio";
import { formatSize } from "@/lib/artwork-size";
import { sized } from "@/lib/images";
import { STATUS_LABEL } from "@/lib/gallery-data";
import { SITE_URL } from "@/lib/seo";

/**
 * The portfolio as A4 pages, for "Save as PDF" in the browser's print dialog.
 *
 * This is how the downloadable PDF can be made without any extra service:
 * open this page, print to PDF, then upload the file in Studio → Portfolio.
 * The download on the public page only ever points at an uploaded file —
 * never at this page — so it can't change under a visitor or go missing.
 */
export const Route = createFileRoute("/portfolio_/print")({
  validateSearch: z.object({ preview: z.coerce.boolean().optional() }),
  loaderDeps: ({ search }) => ({ preview: Boolean(search.preview) }),
  loader: async ({ deps }) => {
    const [view, settings, projects] = await Promise.all([
      getPortfolio({ data: { preview: deps.preview } }),
      getSiteSettings(),
      listPublishedProjects(),
    ]);
    return {
      view,
      projects: view.preview ? view.projects : projects,
      contact: {
        email: settings.email,
        phone: settings.phone_primary,
        location: settings.location,
        instagram: settings.instagram_url,
      },
    };
  },
  head: () => ({
    meta: [
      { title: "Portfolio — print layout | MillerArtz" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: PrintPortfolio,
});

const css = `
@page { size: A4; margin: 0; }
.pf-root { counter-reset: pfpage; background: #e9e6df; color: #171512; font-family: Manrope, system-ui, sans-serif; }
.pf-sheet { width: 210mm; height: 297mm; margin: 10mm auto; background: #fff; padding: 18mm 18mm 16mm;
  display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 2px 20px rgba(0,0,0,.12); position: relative; }
.pf-sheet { counter-increment: pfpage; }
.pf-num::after { content: counter(pfpage); }
.pf-serif { font-family: "Cormorant Garamond", Georgia, serif; }
.pf-small { font-size: 8.5pt; letter-spacing: .18em; text-transform: uppercase; color: #6d675e; font-family: "Space Grotesk", sans-serif; }
.pf-foot { position: absolute; left: 18mm; right: 18mm; bottom: 9mm; display: flex; justify-content: space-between; font-size: 7.5pt; color: #8a8378; }
.pf-img { flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; background: #f4f2ee; padding: 8mm; }
.pf-img img { max-width: 100%; max-height: 100%; object-fit: contain; }
@media print {
  .pf-root { background: #fff; padding: 0 !important; min-height: 0 !important; }
  .pf-sheet { margin: 0; box-shadow: none; height: 296.5mm; break-after: page; }
  .pf-sheet:last-of-type { break-after: auto; }
  .pf-tools { display: none !important; }
}
`;

/** Page numbers come from a CSS counter, so they follow whichever pages show. */
const Foot = () => (
  <div className="pf-foot">
    <span>Miller S.K. — Portfolio</span>
    <span className="pf-num" />
  </div>
);

function PrintPortfolio() {
  const { view, projects, contact } = Route.useLoaderData();
  const d = view.data;
  const on = (k: string) => d.sections.find((s) => s.key === k)?.on !== false;
  const c = view.cover;
  const site = SITE_URL.replace(/^https?:\/\//, "");

  return (
    <div className="pf-root min-h-screen py-2">
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div className="pf-tools sticky top-0 z-10 mx-auto flex max-w-[210mm] flex-wrap items-center justify-between gap-3 bg-[#171512] px-4 py-3 text-sm text-white">
        <span>
          {view.preview ? "Draft" : "Published portfolio"} · A4 · choose{" "}
          <strong>Save as PDF</strong> in the print dialog, then upload it in
          the Studio.
        </span>
        <span className="flex gap-4">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 underline underline-offset-4"
          >
            <Printer size={15} /> Print / Save as PDF
          </button>
          <Link to="/portfolio" className="underline underline-offset-4">
            Back
          </Link>
        </span>
      </div>

      {/* Cover */}
      <section className="pf-sheet">
        <p className="pf-small">Portfolio</p>
        <h1 className="pf-serif mt-4 text-[54pt] leading-none">Miller S.K.</h1>
        <p className="pf-serif mt-2 text-[20pt] italic text-[#6d675e]">
          Selected works
        </p>
        {c && (
          <div className="pf-img mt-8">
            <img src={sized(c.image, 1600, 85)} alt={c.title} />
          </div>
        )}
        <div className="mt-6 flex items-end justify-between gap-6 text-[9.5pt] leading-relaxed text-[#4a453e]">
          <p className="max-w-[110mm]">
            {d.intro ||
              "A selection of paintings, drawings and murals from the Arusha studio of Tanzanian artist Miller Sunday Kitumi."}
          </p>
          <p className="text-right">
            MillerArtz studio
            <br />
            Arusha, Tanzania
          </p>
        </div>
      </section>

      {/* Statement */}
      {on("statement") && (
        <section className="pf-sheet">
          <p className="pf-small">Statement</p>
          <div className="mt-8 grid flex-1 grid-cols-[60mm_1fr] gap-10">
            <img
              src={sized(view.portrait?.image || fallbackPortrait, 900)}
              alt="Miller S.K."
              className="h-[80mm] w-full object-cover"
            />
            <div className="min-h-0 overflow-hidden">
              <div className="pf-serif whitespace-pre-line text-[14pt] leading-[1.45]">
                {d.statement ||
                  "Miller S.K. is a Tanzanian visual artist working from Arusha, in graphite, charcoal, acrylic and oil, and on walls."}
              </div>
              {[
                ["Philosophy", d.philosophy],
                ["Inspirations", d.inspirations],
                ["Vision", d.vision],
              ]
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} className="mt-6">
                    <p className="pf-small">{k}</p>
                    <p className="mt-2 whitespace-pre-line text-[9.5pt] leading-relaxed text-[#4a453e]">
                      {v}
                    </p>
                  </div>
                ))}
              {d.disciplines.length > 0 && (
                <p className="mt-6 text-[9pt] text-[#6d675e]">
                  {d.disciplines.join(" · ")}
                </p>
              )}
            </div>
          </div>
          <Foot />
        </section>
      )}

      {/* One work to a page */}
      {on("works") &&
        view.works.map(({ artwork: a, collection }) => {
          const col =
            d.collections.find((x) => x.key === collection)?.label ?? "";
          const size = formatSize(a.widthCm, a.heightCm);
          return (
            <section key={a.id} className="pf-sheet">
              <p className="pf-small">{col}</p>
              <div className="pf-img mt-6">
                <img src={sized(a.image, 1600, 85)} alt={a.title} />
              </div>
              <div className="mt-6 grid grid-cols-[1fr_55mm] gap-8 text-[9.5pt] leading-relaxed text-[#4a453e]">
                <div>
                  <h2 className="pf-serif text-[20pt] italic leading-tight text-[#171512]">
                    {a.title}
                  </h2>
                  <p className="mt-1">
                    {a.year} · {a.medium}
                    {size && ` · ${size}`}
                  </p>
                  {a.description && (
                    <p className="mt-3 line-clamp-5">{a.description}</p>
                  )}
                </div>
                <p className="text-right">
                  {STATUS_LABEL[a.status]}
                  <br />
                  <span className="text-[8pt] text-[#8a8378]">
                    {site}/gallery/{a.id}
                  </span>
                </p>
              </div>
              <Foot />
            </section>
          );
        })}

      {/* Projects */}
      {on("projects") &&
        projects.map((p) => (
          <section key={p.slug} className="pf-sheet">
            <p className="pf-small">Project</p>
            <h2 className="pf-serif mt-4 text-[30pt] leading-tight">
              {p.title}
            </h2>
            <p className="mt-1 text-[9.5pt] text-[#6d675e]">
              {[p.location, p.year].filter(Boolean).join(" · ")}
            </p>
            {p.cover && (
              <div className="mt-6 min-h-0 flex-1">
                <img
                  src={sized(p.cover, 1600, 85)}
                  alt={p.title}
                  className="h-full w-full object-cover"
                />
              </div>
            )}
            {p.summary && (
              <p className="mt-6 text-[10.5pt] leading-relaxed text-[#4a453e]">
                {p.summary}
              </p>
            )}
            <p className="mt-2 text-[8pt] text-[#8a8378]">
              {site}/portfolio/projects/{p.slug}
            </p>
            <Foot />
          </section>
        ))}

      {/* Record */}
      {on("record") &&
        view.record.filter((e) => e.kind !== "testimonial").length > 0 && (
          <section className="pf-sheet">
            <p className="pf-small">Record</p>
            <h2 className="pf-serif mt-4 text-[30pt]">
              Exhibitions & recognition
            </h2>
            <ul className="mt-8 border-t border-[#ddd8cf] text-[10pt]">
              {view.record
                .filter((e) => e.kind !== "testimonial")
                .map((e) => (
                  <li
                    key={e.id}
                    className="flex justify-between gap-6 border-b border-[#ddd8cf] py-3"
                  >
                    <span>
                      <span className="pf-serif text-[13pt]">
                        {e.title || e.name}
                      </span>
                      {(e.subtitle || e.place) && (
                        <span className="block text-[#6d675e]">
                          {e.subtitle || e.place}
                        </span>
                      )}
                    </span>
                    <span className="text-[#6d675e]">{e.date_text}</span>
                  </li>
                ))}
            </ul>
            <Foot />
          </section>
        )}

      {/* Contact */}
      <section className="pf-sheet justify-between">
        <div>
          <p className="pf-small">Contact</p>
          <h2 className="pf-serif mt-4 text-[34pt] leading-tight">
            Work with the studio
          </h2>
          <p className="mt-4 max-w-[130mm] text-[10.5pt] leading-relaxed text-[#4a453e]">
            Originals, commissions, murals, gallery representation and
            collaborations. Every enquiry is answered by Miller S.K. personally.
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-x-10 gap-y-6 border-t border-[#ddd8cf] pt-8 text-[10.5pt]">
          {[
            ["Website", site],
            ["Email", contact.email],
            ["Phone & WhatsApp", contact.phone],
            ["Studio", contact.location],
            [
              "Instagram",
              contact.instagram.replace(/^https?:\/\/(www\.)?/, ""),
            ],
          ]
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <div key={k}>
                <dt className="pf-small">{k}</dt>
                <dd className="mt-1">{v}</dd>
              </div>
            ))}
        </dl>
        <Foot />
      </section>
    </div>
  );
}
