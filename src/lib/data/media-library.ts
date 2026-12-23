import { createServerFn } from "@tanstack/react-start";
import { requireAdmin } from "./admin-session";
import {
  ARTWORK_BUCKET,
  getSupabaseAdmin,
  isSupabaseConfigured,
} from "./supabase";
import { fdb } from "./portfolio-core";
import { cleanPortfolio, cleanProject } from "../portfolio";

/**
 * The Studio's media library: every file in storage, and what uses it.
 *
 * Read-only on purpose. It answers "where is this photo used?" and "which
 * uploads aren't on the site yet?" — the audit on 2026-12-13 found 37 files
 * that no record points at (most are iPhone HEIC originals and photographs
 * that were replaced when artworks were renamed). Nothing here deletes or
 * moves a file; deciding what to do with an unused photo is the artist's.
 */
export interface MediaFile {
  path: string;
  url: string;
  sizeKb: number;
  mime: string;
  uploaded: string;
  /** "Artwork: Silenced", "About portrait", … — empty when unused. */
  usedBy: string[];
}

const FOLDERS = ["artworks", "site", "portfolio"];

export const listMediaLibrary = createServerFn({ method: "GET" }).handler(
  async (): Promise<MediaFile[]> => {
    await requireAdmin();
    if (!isSupabaseConfigured()) return [];
    const supabase = getSupabaseAdmin();
    const storage = supabase.storage.from(ARTWORK_BUCKET);

    const [artworks, siteImages, mediaItems, learnPosts, portfolio, projects] = await Promise.all([
      supabase.from("artworks").select("id,title,image_path,before_image_path"),
      supabase.from("site_images").select("id,image_path"),
      supabase.from("media_items").select("id,title,collection,image_path"),
      supabase.from("learn_posts").select("id,title,cover_path"),
      // Untyped: the portfolio tables aren't in the generated schema. Before
      // their migration runs these simply come back empty.
      fdb().from("portfolio_state").select("id,data"),
      fdb().from("portfolio_projects").select("slug,draft,live"),
    ]);

    // file path inside the bucket → descriptions of what uses it
    const uses = new Map<string, string[]>();
    const add = (url: string | null | undefined, what: string) => {
      if (!url) return;
      const marker = `/${ARTWORK_BUCKET}/`;
      const i = url.indexOf(marker);
      if (i < 0) return;
      const key = decodeURIComponent(
        url.slice(i + marker.length).split("?")[0],
      );
      uses.set(key, [...(uses.get(key) ?? []), what]);
    };
    for (const a of (artworks.data ?? []) as {
      title: string;
      image_path: string;
      before_image_path: string | null;
    }[]) {
      add(a.image_path, `Artwork: ${a.title}`);
      add(a.before_image_path, `Before photo: ${a.title}`);
    }
    for (const s of (siteImages.data ?? []) as {
      id: string;
      image_path: string;
    }[]) {
      add(
        s.image_path,
        s.id === "about_portrait"
          ? "About portrait"
          : s.id === "studio_photo"
            ? "Studio photo"
            : `Site image: ${s.id}`,
      );
    }
    for (const m of (mediaItems.data ?? []) as {
      title: string;
      collection: string;
      image_path: string | null;
    }[]) {
      add(
        m.image_path,
        `Department media (${m.collection.replace("dept:", "")}): ${m.title || "untitled"}`,
      );
    }
    for (const p of (learnPosts.data ?? []) as {
      title: string;
      cover_path: string | null;
    }[]) {
      add(p.cover_path, `Lesson cover: ${p.title}`);
    }

    for (const row of (portfolio.data ?? []) as { id: string; data: unknown }[]) {
      const p = cleanPortfolio(row.data);
      const tag = row.id === "draft" ? "Portfolio draft" : "Portfolio";
      for (const s of p.process) add(s.image, `${tag}: process photo`);
      add(p.pdf?.url, `${tag}: PDF`);
    }
    for (const row of (projects.data ?? []) as { slug: string; draft: unknown; live: unknown }[]) {
      const seen = new Set<string>();
      for (const src of [row.live, row.draft]) {
        if (!src) continue;
        const p = cleanProject(src);
        for (const url of [p.cover, p.before, p.after, ...p.finished.map((f) => f.image), ...p.behind.map((f) => f.image)]) {
          if (!url || seen.has(url)) continue;
          seen.add(url);
          add(url, `Project: ${p.title || row.slug}`);
        }
      }
    }

    const files: MediaFile[] = [];
    for (const folder of FOLDERS) {
      // Pages of 1000 are far beyond the current count, but keep reading.
      for (let offset = 0; ; offset += 1000) {
        const { data, error } = await storage.list(folder, {
          limit: 1000,
          offset,
          sortBy: { column: "created_at", order: "desc" },
        });
        if (error || !data?.length) break;
        for (const f of data) {
          if (!f.id) continue; // a sub-folder, not a file
          const path = `${folder}/${f.name}`;
          const meta = (f.metadata ?? {}) as {
            size?: number;
            mimetype?: string;
          };
          files.push({
            path,
            url: storage.getPublicUrl(path).data.publicUrl,
            sizeKb: Math.round((meta.size ?? 0) / 1024),
            mime: meta.mimetype ?? "",
            uploaded: (f.created_at ?? "").slice(0, 10),
            usedBy: uses.get(path) ?? [],
          });
        }
        if (data.length < 1000) break;
      }
    }
    return files;
  },
);
