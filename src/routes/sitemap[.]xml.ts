import { createFileRoute } from "@tanstack/react-router";
import { tutorialPath, tutorials } from "@/lib/data/tutorials";
import { guidePath, guides } from "@/lib/data/guides";
import type {} from "@tanstack/react-start";
import { disciplines } from "@/lib/gallery-data";
import { listArtworks } from "@/lib/data/artworks";
import { listLearnPosts } from "@/lib/data/learn";
import { getPortfolio, listPublishedProjects } from "@/lib/data/portfolio";
import { projectPath } from "@/lib/portfolio";
import { artworkPath, SITE_URL } from "@/lib/seo";
import { LANGS, localizePath } from "@/lib/i18n";

const escapeXml = (v: string) =>
  v
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** Sitemaps require fully-qualified absolute URLs — relative <loc> values are
 *  rejected by search engines. Built from SITE_URL rather than the request so
 *  every <loc> matches the canonical tag on the page it names: a sitemap that
 *  lists one host while the pages declare another sends search engines two
 *  conflicting answers about which address is real. */
interface SitemapEntry {
  path: string;
  /** Image URLs on the page, so the work can surface in Google Images. */
  images?: string[];
  changefreq?:
    "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const BASE_URL = SITE_URL;
        // The archive's images, attached to the pages that show them. People
        // searching for "Tanzanian painting" often start in image search.
        const [artworks, lessons, portfolio, projects] = await Promise.all([
          listArtworks(),
          listLearnPosts(),
          getPortfolio({ data: {} }),
          listPublishedProjects(),
        ]);
        const artworkImages = artworks
          .map((a) => a.image_path)
          .filter((u): u is string => Boolean(u))
          .slice(0, 1000);
        const entries: SitemapEntry[] = [
          { path: "/", changefreq: "weekly", priority: "1.0" },
          ...disciplines.map((d) => ({
            path: d.slug,
            images: d.status === "live" ? artworkImages : undefined,
            changefreq: "weekly" as const,
            priority: d.status === "live" ? "0.9" : "0.8",
          })),
          {
            path: "/gallery",
            changefreq: "weekly",
            priority: "0.8",
            images: artworkImages,
          },
          {
            path: "/portfolio",
            changefreq: "monthly",
            priority: "0.8",
            images: portfolio.works.map((w) => w.artwork.image),
          },
          ...projects.map((p) => ({
            path: projectPath(p.slug),
            changefreq: "monthly" as const,
            priority: "0.6",
            images: p.cover ? [p.cover] : undefined,
          })),
          {
            path: "/murals",
            changefreq: "monthly",
            priority: "0.8",
            images: artworks
              .filter((a) => a.category === "mural")
              .flatMap((a) => [a.image_path, a.before_image_path])
              .filter((u): u is string => Boolean(u)),
          },
          { path: "/commissions", changefreq: "monthly", priority: "0.8" },
          { path: "/journal", changefreq: "weekly", priority: "0.6" },
          { path: "/collectors", changefreq: "monthly", priority: "0.5" },
          { path: "/accessibility", changefreq: "yearly", priority: "0.3" },
          { path: "/verify", changefreq: "yearly", priority: "0.3" },
          { path: "/about", changefreq: "monthly", priority: "0.7" },
          { path: "/contact", changefreq: "monthly", priority: "0.7" },
          { path: "/faq", changefreq: "monthly", priority: "0.6" },
          { path: "/easelbook", changefreq: "weekly", priority: "0.9" },
          { path: "/easelbook/learn", changefreq: "weekly", priority: "0.8" },
          ...tutorials.map(({ slug }) => ({
            path: tutorialPath(slug),
            changefreq: "monthly" as const,
            priority: "0.7",
          })),
          { path: "/tools", changefreq: "monthly", priority: "0.8" },
          {
            path: "/tools/commission-price-calculator",
            changefreq: "monthly",
            priority: "0.8",
          },
          {
            path: "/tools/mural-price-calculator",
            changefreq: "monthly",
            priority: "0.8",
          },
          ...guides.map((g) => ({
            path: guidePath(g.slug),
            changefreq: "monthly" as const,
            priority: "0.7",
          })),
          { path: "/learn", changefreq: "monthly", priority: "0.7" },
          { path: "/learn/training", changefreq: "monthly", priority: "0.6" },
          ...lessons.map((l) => ({
            path: `/learn/${encodeURIComponent(l.id)}`,
            changefreq: "monthly" as const,
            priority: "0.6",
            images: l.cover_path ? [l.cover_path] : undefined,
          })),
          { path: "/subscription", changefreq: "monthly", priority: "0.6" },
          // One page per painting, each carrying its own image.
          ...artworks.map((a) => ({
            path: artworkPath(a.id),
            changefreq: "monthly" as const,
            priority: "0.7",
            images: a.image_path ? [a.image_path] : undefined,
          })),
        ];

        // Every page in both languages. Each entry names its twin, the
        // sitemap form of the hreflang links in the page head. Images are
        // listed once, on the English page, since they're the same files.
        const urls = entries.flatMap((e) => {
          const alternates = [
            ...LANGS.map(
              (l) =>
                `    <xhtml:link rel="alternate" hreflang="${l.code}" href="${BASE_URL}${localizePath(e.path, l.code)}"/>`,
            ),
            `    <xhtml:link rel="alternate" hreflang="x-default" href="${BASE_URL}${e.path}"/>`,
          ];
          return LANGS.map((l) =>
            [
              `  <url>`,
              `    <loc>${BASE_URL}${localizePath(e.path, l.code)}</loc>`,
              ...alternates,
              e.changefreq
                ? `    <changefreq>${e.changefreq}</changefreq>`
                : null,
              e.priority ? `    <priority>${e.priority}</priority>` : null,
              ...(l.code === "en" ? (e.images ?? []) : []).map(
                (src) =>
                  `    <image:image><image:loc>${escapeXml(src)}</image:loc></image:image>`,
              ),
              `  </url>`,
            ]
              .filter(Boolean)
              .join("\n"),
          );
        });

        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:xhtml="http://www.w3.org/1999/xhtml">`,
          ...urls,
          `</urlset>`,
        ].join("\n");

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
