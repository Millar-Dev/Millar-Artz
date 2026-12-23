import { createServerFn } from "@tanstack/react-start";
import { checkedImage } from "./upload-check";
import { isAdminRequest, requireAdmin } from "./admin-session";
import {
  ARTWORK_BUCKET,
  getSupabaseAdmin,
  isSupabaseConfigured,
} from "./supabase";
import { fdb, PORTFOLIO_NOT_READY } from "./portfolio-core";
import { listArtworks } from "./artworks";
import { listAboutEntries, type AboutEntryRow } from "./content";
import { getSiteImage } from "./site-images";
import { fromArtworkRow, type Artwork } from "../gallery-data";
import {
  cleanPortfolio,
  cleanProject,
  collectionFor,
  emptyPortfolio,
  projectSummary,
  type PortfolioData,
  type ProjectData,
  type ProjectSummary,
} from "../portfolio";
import { slugify } from "../slug";

/**
 * The portfolio at /portfolio and its case studies.
 *
 * Draft and published are separate rows: the Studio edits the draft, and the
 * public pages only ever read the published row (or, for a signed-in owner
 * asking for ?preview, the draft). Projects keep the same split in two
 * columns. Every artwork is resolved from the artworks table at read time, so
 * availability, price and title are always the gallery's own, and a piece
 * deleted from the gallery simply drops out.
 */

export interface PortfolioView {
  preview: boolean;
  /** False until the artist publishes for the first time; the page then shows
   *  a selection drawn from the public gallery and no written statement. */
  published: boolean;
  data: PortfolioData;
  cover: Artwork | null;
  works: { artwork: Artwork; collection: string }[];
  projects: ProjectSummary[];
  /** Titles of the pieces process photos refer to. */
  titles: Record<string, string>;
  record: AboutEntryRow[];
  portrait: { image: string; caption: string } | null;
}

export interface ProjectView {
  preview: boolean;
  slug: string;
  project: ProjectData;
  artworks: Artwork[];
  previous: ProjectSummary | null;
  next: ProjectSummary | null;
}

async function readState(
  id: "draft" | "published",
): Promise<PortfolioData | null> {
  if (!isSupabaseConfigured()) return null;
  const { data, error } = await fdb()
    .from("portfolio_state")
    .select("data")
    .eq("id", id)
    .maybeSingle();
  if (error || !data) return null;
  return cleanPortfolio((data as { data: unknown }).data);
}

interface ProjectRow {
  id: string;
  slug: string;
  draft: unknown;
  live: unknown | null;
  sort_order: number;
  published_at: string | null;
  updated_at: string;
}

async function readProjects(): Promise<ProjectRow[]> {
  if (!isSupabaseConfigured()) return [];
  const { data, error } = await fdb()
    .from("portfolio_projects")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) return [];
  return (data ?? []) as ProjectRow[];
}

/** Before the first publish: the gallery's own selection, nothing written. */
function fallbackData(all: Artwork[]): PortfolioData {
  const base = emptyPortfolio();
  const pool = all.filter((a) => a.category !== "mural");
  const ordered = [
    ...pool.filter((a) => a.featured),
    ...pool.filter((a) => !a.featured),
  ];
  const picked = ordered.slice(0, 12);
  return {
    ...base,
    coverId: picked[0]?.id ?? null,
    works: picked.map((a) => ({
      id: a.id,
      collection: collectionFor(a.category),
    })),
  };
}

export const getPortfolio = createServerFn({ method: "GET" })
  .validator((input: { preview?: boolean } | undefined) => ({
    preview: Boolean(input?.preview),
  }))
  .handler(async ({ data: input }): Promise<PortfolioView> => {
    const preview = input.preview && (await isAdminRequest());
    const [rows, state, projectRows, record, portrait] = await Promise.all([
      listArtworks(),
      readState(preview ? "draft" : "published"),
      readProjects(),
      listAboutEntries(),
      getSiteImage({ data: "about_portrait" }),
    ]);
    const all = rows.map(fromArtworkRow);
    const byId = new Map(all.map((a) => [a.id, a]));
    const data = state ?? fallbackData(all);

    const works = data.works
      .map((w) => ({ artwork: byId.get(w.id), collection: w.collection }))
      .filter((w): w is { artwork: Artwork; collection: string } =>
        Boolean(w.artwork),
      );
    const cover =
      (data.coverId && byId.get(data.coverId)) || works[0]?.artwork || null;

    const projects = projectRows
      .map((p) => {
        const source = preview ? p.draft : p.live;
        if (!source) return null;
        const project = cleanProject(source);
        return project.title ? projectSummary(p.slug, project) : null;
      })
      .filter((p): p is ProjectSummary => Boolean(p));

    const titles: Record<string, string> = {};
    for (const s of data.process)
      if (s.artworkId && byId.has(s.artworkId))
        titles[s.artworkId] = byId.get(s.artworkId)!.title;

    return {
      preview,
      published: Boolean(state),
      data: {
        ...data,
        // Process photos tied to a deleted piece keep the photo, lose the link.
        process: data.process.map((s) => ({
          ...s,
          artworkId: s.artworkId && byId.has(s.artworkId) ? s.artworkId : null,
        })),
      },
      cover,
      works,
      projects,
      titles,
      record,
      portrait: portrait?.image_path
        ? { image: portrait.image_path, caption: portrait.caption ?? "" }
        : null,
    };
  });

export const getPortfolioProject = createServerFn({ method: "GET" })
  .validator((input: { slug: string; preview?: boolean }) => ({
    slug: String(input.slug ?? "").slice(0, 120),
    preview: Boolean(input.preview),
  }))
  .handler(async ({ data: input }): Promise<ProjectView | null> => {
    const preview = input.preview && (await isAdminRequest());
    const [rows, projectRows] = await Promise.all([
      listArtworks(),
      readProjects(),
    ]);
    const visible = projectRows
      .map((p) => ({ slug: p.slug, source: preview ? p.draft : p.live }))
      .filter((p) => p.source)
      .map((p) => ({ slug: p.slug, project: cleanProject(p.source) }))
      .filter((p) => p.project.title);
    const index = visible.findIndex((p) => p.slug === input.slug);
    if (index === -1) return null;
    const { project } = visible[index];
    const byId = new Map(rows.map(fromArtworkRow).map((a) => [a.id, a]));
    const summary = (i: number) =>
      visible[i] ? projectSummary(visible[i].slug, visible[i].project) : null;
    return {
      preview,
      slug: input.slug,
      project,
      artworks: project.artworkIds
        .map((id) => byId.get(id))
        .filter((a): a is Artwork => Boolean(a)),
      previous: summary(index - 1),
      next: summary(index + 1),
    };
  });

/** Published case studies, for the sitemap and the murals page, in the
 *  order the portfolio shows them. */
export const listPublishedProjects = createServerFn({ method: "GET" }).handler(
  async (): Promise<(ProjectSummary & { updatedAt: string })[]> =>
    (await readProjects())
      .filter((p) => p.live)
      .map((p) => ({
        ...projectSummary(p.slug, cleanProject(p.live)),
        updatedAt: p.updated_at,
      }))
      .filter((p) => p.title),
);

/**
 * Where the murals page's "case studies" link should go, or null for no link:
 * the Projects section of the portfolio when it is shown there, otherwise
 * the first published project's own page (each links to the next).
 */
export const getCaseStudyLink = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ count: number; slug: string | null } | null> => {
    const [projects, state] = await Promise.all([
      readProjects(),
      readState("published"),
    ]);
    const live = projects
      .filter((p) => p.live)
      .map((p) => ({ slug: p.slug, title: cleanProject(p.live).title }))
      .filter((p) => p.title);
    if (!live.length) return null;
    const sectionOn =
      state?.sections.find((x) => x.key === "projects")?.on !== false;
    return { count: live.length, slug: sectionOn ? null : live[0].slug };
  },
);

// ── Studio ─────────────────────────────────────────────────────────────────

export interface StudioProject {
  id: string;
  slug: string;
  draft: ProjectData;
  isLive: boolean;
  /** The draft differs from what visitors see. */
  changed: boolean;
  publishedAt: string | null;
}

export interface PortfolioStudio {
  ready: boolean;
  draft: PortfolioData;
  publishedAt: string | null;
  draftSavedAt: string | null;
  /** The draft differs from the published portfolio. */
  changed: boolean;
  projects: StudioProject[];
}

const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);

export const getPortfolioStudio = createServerFn({ method: "GET" }).handler(
  async (): Promise<PortfolioStudio> => {
    await requireAdmin();
    const empty: PortfolioStudio = {
      ready: false,
      draft: emptyPortfolio(),
      publishedAt: null,
      draftSavedAt: null,
      changed: false,
      projects: [],
    };
    if (!isSupabaseConfigured()) return empty;
    const db = fdb();
    const { data: states, error } = await db
      .from("portfolio_state")
      .select("*");
    if (error) {
      if (PORTFOLIO_NOT_READY.test(error.message)) return empty;
      throw new Error(error.message);
    }
    const rows = (states ?? []) as {
      id: string;
      data: unknown;
      updated_at: string;
    }[];
    const draftRow = rows.find((r) => r.id === "draft");
    const pubRow = rows.find((r) => r.id === "published");
    const published = pubRow ? cleanPortfolio(pubRow.data) : null;
    let draft: PortfolioData;
    if (draftRow) draft = cleanPortfolio(draftRow.data);
    else if (published) draft = published;
    else draft = fallbackData((await listArtworks()).map(fromArtworkRow));

    const projects = (await readProjects()).map((p) => {
      const d = cleanProject(p.draft);
      const live = p.live ? cleanProject(p.live) : null;
      return {
        id: p.id,
        slug: p.slug,
        draft: d,
        isLive: Boolean(live),
        changed: live ? !same(live, d) : true,
        publishedAt: p.published_at,
      };
    });

    return {
      ready: true,
      draft,
      publishedAt: pubRow?.updated_at ?? null,
      draftSavedAt: draftRow?.updated_at ?? null,
      changed: published ? !same(published, draft) : true,
      projects,
    };
  },
);

function failOn(error: { message: string } | null) {
  if (!error) return;
  if (PORTFOLIO_NOT_READY.test(error.message))
    throw new Error(
      "The portfolio tables aren't set up yet. Run supabase/migrations/20261223_portfolio.sql in the Supabase SQL editor, then try again.",
    );
  throw new Error(error.message);
}

export const savePortfolioDraft = createServerFn({ method: "POST" })
  .validator((data: PortfolioData) => data)
  .handler(async ({ data }) => {
    await requireAdmin();
    const clean = cleanPortfolio(data);
    const { error } = await fdb().from("portfolio_state").upsert({
      id: "draft",
      data: clean,
      updated_at: new Date().toISOString(),
    });
    failOn(error);
    return { ok: true as const, draft: clean };
  });

/** Is the file at `url` really there? A download button must never 404. */
async function fileExists(url: string) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, { method: "HEAD" });
      if (res.ok) return true;
      // A definite "not there" needs no second try; anything else might be
      // a passing storage hiccup.
      if (res.status === 404 || res.status === 400) return false;
    } catch {
      // network blip: try once more
    }
  }
  return false;
}

export const publishPortfolio = createServerFn({ method: "POST" }).handler(
  async () => {
    await requireAdmin();
    const db = fdb();
    const { data: row, error } = await db
      .from("portfolio_state")
      .select("data")
      .eq("id", "draft")
      .maybeSingle();
    failOn(error);
    let draft: PortfolioData;
    if (row) draft = cleanPortfolio((row as { data: unknown }).data);
    else {
      // Never saved: publish what the Studio shows in that case, the
      // published copy if there is one, otherwise the automatic selection.
      const { data: pub } = await db
        .from("portfolio_state")
        .select("data")
        .eq("id", "published")
        .maybeSingle();
      draft = pub
        ? cleanPortfolio((pub as { data: unknown }).data)
        : fallbackData((await listArtworks()).map(fromArtworkRow));
    }
    // A download link must never 404, so a PDF that can't be reached stays
    // off the public copy. The draft keeps it, so the next publish retries
    // without uploading the file again.
    let pdfDropped = false;
    const live: PortfolioData = { ...draft };
    if (live.pdf && !(await fileExists(live.pdf.url))) {
      live.pdf = null;
      pdfDropped = true;
    }
    const now = new Date().toISOString();
    const { error: e2 } = await db.from("portfolio_state").upsert([
      { id: "published", data: live, updated_at: now },
      { id: "draft", data: draft, updated_at: now },
    ]);
    failOn(e2);
    return { ok: true as const, publishedAt: now, pdfDropped };
  },
);

/** Throw away unpublished changes. */
export const revertPortfolioDraft = createServerFn({ method: "POST" }).handler(
  async () => {
    await requireAdmin();
    const db = fdb();
    const { data: row, error } = await db
      .from("portfolio_state")
      .select("data")
      .eq("id", "published")
      .maybeSingle();
    failOn(error);
    if (!row) throw new Error("Nothing has been published yet.");
    const clean = cleanPortfolio((row as { data: unknown }).data);
    const { error: e2 } = await db.from("portfolio_state").upsert({
      id: "draft",
      data: clean,
      updated_at: new Date().toISOString(),
    });
    failOn(e2);
    return { ok: true as const, draft: clean };
  },
);

// ── Projects ───────────────────────────────────────────────────────────────

async function freeSlug(base: string, self?: string) {
  const { data } = await fdb()
    .from("portfolio_projects")
    .select("id,slug")
    .like("slug", `${base}%`);
  const taken = new Set(
    ((data ?? []) as { id: string; slug: string }[])
      .filter((r) => r.id !== self)
      .map((r) => r.slug),
  );
  if (!taken.has(base)) return base;
  for (let n = 2; ; n++) if (!taken.has(`${base}-${n}`)) return `${base}-${n}`;
}

export const saveProject = createServerFn({ method: "POST" })
  .validator(
    (input: { id?: string; slug?: string; data: ProjectData }) => input,
  )
  .handler(async ({ data: input }) => {
    await requireAdmin();
    const draft = cleanProject(input.data);
    if (!draft.title) throw new Error("Give the project a title.");
    const db = fdb();
    const wanted =
      slugify(input.slug?.trim() || draft.title)
        .slice(0, 80)
        .replace(/-+$/, "") || "project";
    const now = new Date().toISOString();
    if (!input.id) {
      const slug = await freeSlug(wanted);
      const { data: last } = await db
        .from("portfolio_projects")
        .select("sort_order")
        .order("sort_order", { ascending: false })
        .limit(1);
      const sort =
        ((last ?? [])[0] as { sort_order?: number } | undefined)?.sort_order ??
        -1;
      const { data, error } = await db
        .from("portfolio_projects")
        .insert({ slug, draft, sort_order: sort + 1, updated_at: now })
        .select("id")
        .single();
      failOn(error);
      return {
        ok: true as const,
        id: (data as { id: string }).id,
        slug,
        draft,
      };
    }
    const { data: current, error: e0 } = await db
      .from("portfolio_projects")
      .select("slug,live")
      .eq("id", input.id)
      .maybeSingle();
    failOn(e0);
    if (!current) throw new Error("That project no longer exists.");
    const cur = current as { slug: string; live: unknown };
    // While a project is published its address is what people have shared,
    // and a draft save must not change anything visitors see. It can only
    // change while the project is unpublished.
    const slug = cur.live ? cur.slug : await freeSlug(wanted, input.id);
    const { error } = await db
      .from("portfolio_projects")
      .update({ slug, draft, updated_at: now })
      .eq("id", input.id);
    failOn(error);
    return { ok: true as const, id: input.id, slug, draft };
  });

export const publishProject = createServerFn({ method: "POST" })
  .validator((id: string) => String(id))
  .handler(async ({ data: id }) => {
    await requireAdmin();
    const db = fdb();
    const { data: row, error } = await db
      .from("portfolio_projects")
      .select("draft,published_at")
      .eq("id", id)
      .maybeSingle();
    failOn(error);
    if (!row) throw new Error("That project no longer exists.");
    const r = row as { draft: unknown; published_at: string | null };
    const draft = cleanProject(r.draft);
    if (!draft.title)
      throw new Error("Give the project a title before publishing.");
    if (!draft.cover && !draft.after && !draft.finished.length)
      throw new Error(
        "Add at least one photograph of the finished work before publishing.",
      );
    const now = new Date().toISOString();
    const { error: e2 } = await db
      .from("portfolio_projects")
      .update({
        live: draft,
        published_at: r.published_at ?? now,
        updated_at: now,
      })
      .eq("id", id);
    failOn(e2);
    return { ok: true as const };
  });

export const unpublishProject = createServerFn({ method: "POST" })
  .validator((id: string) => String(id))
  .handler(async ({ data: id }) => {
    await requireAdmin();
    const { error } = await fdb()
      .from("portfolio_projects")
      .update({ live: null, updated_at: new Date().toISOString() })
      .eq("id", id);
    failOn(error);
    return { ok: true as const };
  });

/** Removes the project's text only. Its photographs stay in storage and in
 *  the media library. */
export const deleteProject = createServerFn({ method: "POST" })
  .validator((id: string) => String(id))
  .handler(async ({ data: id }) => {
    await requireAdmin();
    const { error } = await fdb()
      .from("portfolio_projects")
      .delete()
      .eq("id", id);
    failOn(error);
    return { ok: true as const };
  });

export const reorderProjects = createServerFn({ method: "POST" })
  .validator((ids: string[]) =>
    Array.isArray(ids) ? ids.map(String).slice(0, 100) : [],
  )
  .handler(async ({ data: ids }) => {
    await requireAdmin();
    const db = fdb();
    await Promise.all(
      ids.map((id, i) =>
        db.from("portfolio_projects").update({ sort_order: i }).eq("id", id),
      ),
    );
    return { ok: true as const };
  });

// ── Files ──────────────────────────────────────────────────────────────────

/** Project and process photographs. Same checks as every other upload. */
export const uploadPortfolioImage = createServerFn({ method: "POST" })
  .validator((formData: FormData) => formData)
  .handler(async ({ data: formData }) => {
    await requireAdmin();
    const { bytes, ext, contentType } = await checkedImage(
      formData.get("file"),
    );
    const path = `portfolio/${crypto.randomUUID()}.${ext}`;
    const storage = getSupabaseAdmin().storage.from(ARTWORK_BUCKET);
    const { error } = await storage.upload(path, bytes, { contentType });
    if (error) throw new Error(error.message);
    return { url: storage.getPublicUrl(path).data.publicUrl };
  });

const MAX_PDF_MB = 45;

/**
 * A portfolio PDF is usually far larger than a request to the site may be
 * (about 4.5 MB on Vercel), so the browser sends it straight to storage with
 * a one-time upload address made here. Only the owner can ask for one, and
 * it only accepts a file at the path chosen here.
 */
export const startPdfUpload = createServerFn({ method: "POST" })
  .validator((input: { name: string; size: number }) => ({
    name: String(input?.name ?? "").slice(0, 160),
    size: Number(input?.size) || 0,
  }))
  .handler(async ({ data: input }) => {
    await requireAdmin();
    if (!/\.pdf$/i.test(input.name)) throw new Error("Choose a PDF file.");
    if (input.size <= 0) throw new Error("That file is empty.");
    if (input.size > MAX_PDF_MB * 1024 * 1024)
      throw new Error(
        `That PDF is over ${MAX_PDF_MB} MB. Export it at a smaller image quality and try again.`,
      );
    const path = `portfolio/${crypto.randomUUID()}.pdf`;
    const storage = getSupabaseAdmin().storage.from(ARTWORK_BUCKET);
    const { data, error } = await storage.createSignedUploadUrl(path);
    if (error || !data)
      throw new Error(error?.message ?? "Couldn't prepare the upload.");
    return {
      uploadUrl: data.signedUrl,
      publicUrl: storage.getPublicUrl(path).data.publicUrl,
    };
  });

/** After the browser's upload: confirm the file arrived and is a PDF. */
export const confirmPdf = createServerFn({ method: "POST" })
  .validator((url: string) => String(url).slice(0, 2000))
  .handler(async ({ data: url }) => {
    await requireAdmin();
    const prefix = getSupabaseAdmin()
      .storage.from(ARTWORK_BUCKET)
      .getPublicUrl("portfolio/").data.publicUrl;
    if (!url.startsWith(prefix) || !/\.pdf$/.test(url))
      throw new Error("That isn't a portfolio upload.");
    // Read the first bytes only: a portfolio PDF can be tens of megabytes.
    let res: Response;
    try {
      res = await fetch(url, {
        headers: { Range: "bytes=0-4" },
        cache: "no-store",
      });
    } catch {
      throw new Error("The PDF didn't arrive. Try the upload again.");
    }
    if (!res.ok)
      throw new Error("The PDF didn't arrive. Try the upload again.");
    const head = new Uint8Array(await res.arrayBuffer()).slice(0, 5);
    if (String.fromCharCode(...head) !== "%PDF-")
      throw new Error("That file isn't a PDF.");
    // "bytes 0-4/123456" — the total size after the slash.
    const total = Number(res.headers.get("content-range")?.split("/")[1]) || 0;
    return { sizeKb: Math.round(total / 1024) };
  });
