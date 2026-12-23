import type { ArtworkCategory } from "./gallery-data";

/**
 * The portfolio's shape, shared by the public pages, the Studio manager and
 * the server. Everything the artist writes is plain text; every artwork is an
 * id that points at the artworks table, which stays the only record of a
 * piece (title, size, price and availability are never copied in here).
 */

export const PORTFOLIO_SECTIONS = [
  { key: "statement", label: "Statement" },
  { key: "works", label: "Selected works" },
  { key: "projects", label: "Projects" },
  { key: "process", label: "Process" },
  { key: "record", label: "Exhibitions & recognition" },
  { key: "contact", label: "Work with the studio" },
] as const;
export type PortfolioSectionKey = (typeof PORTFOLIO_SECTIONS)[number]["key"];

export interface PortfolioCollection {
  key: string;
  label: string;
  /** One or two sentences under the collection's title. Optional. */
  blurb: string;
}

export interface PortfolioWork {
  id: string;
  collection: string;
}

export interface PortfolioImage {
  image: string;
  caption: string;
}

export interface ProcessStep extends PortfolioImage {
  /** The finished piece this stage belongs to, when there is one. */
  artworkId: string | null;
}

export interface PortfolioPdf {
  url: string;
  name: string;
  sizeKb: number;
}

export interface PortfolioData {
  coverId: string | null;
  intro: string;
  introSw: string;
  statement: string;
  statementSw: string;
  philosophy: string;
  inspirations: string;
  vision: string;
  disciplines: string[];
  collections: PortfolioCollection[];
  works: PortfolioWork[];
  process: ProcessStep[];
  pdf: PortfolioPdf | null;
  sections: { key: PortfolioSectionKey; on: boolean }[];
}

export interface ProjectData {
  title: string;
  location: string;
  year: string;
  /** A sentence for the project list and link previews. */
  summary: string;
  description: string;
  concept: string;
  materials: string;
  scope: string;
  cover: string | null;
  before: string | null;
  after: string | null;
  finished: PortfolioImage[];
  behind: PortfolioImage[];
  artworkIds: string[];
  videoUrl: string;
}

export interface ProjectSummary {
  slug: string;
  title: string;
  location: string;
  year: string;
  summary: string;
  cover: string | null;
}

export const DEFAULT_COLLECTIONS: PortfolioCollection[] = [
  { key: "wildlife", label: "Wildlife", blurb: "" },
  { key: "hyperrealism", label: "Hyperrealism", blurb: "" },
  { key: "portraiture", label: "Portraiture", blurb: "" },
  { key: "heritage", label: "African culture & heritage", blurb: "" },
  { key: "other", label: "Other works", blurb: "" },
];

/** The collection a piece goes into when it is first added. */
export function collectionFor(category: ArtworkCategory | string): string {
  switch (category) {
    case "wildlife":
      return "wildlife";
    case "hyperrealism":
      return "hyperrealism";
    case "portraits":
      return "portraiture";
    case "traditional":
      return "heritage";
    default:
      return "other";
  }
}

export const DISCIPLINE_CHOICES = [
  "Hyperrealism",
  "Portraiture",
  "Wildlife",
  "Traditional & Cultural",
  "Abstract",
  "Illusional",
  "Mural",
  "Modern",
  "Cartoons & Character Illustration",
];

export const emptyPortfolio = (): PortfolioData => ({
  coverId: null,
  intro: "",
  introSw: "",
  statement: "",
  statementSw: "",
  philosophy: "",
  inspirations: "",
  vision: "",
  disciplines: [],
  collections: DEFAULT_COLLECTIONS.map((c) => ({ ...c })),
  works: [],
  process: [],
  pdf: null,
  sections: PORTFOLIO_SECTIONS.map((s) => ({ key: s.key, on: true })),
});

export const emptyProject = (): ProjectData => ({
  title: "",
  location: "",
  year: "",
  summary: "",
  description: "",
  concept: "",
  materials: "",
  scope: "",
  cover: null,
  before: null,
  after: null,
  finished: [],
  behind: [],
  artworkIds: [],
  videoUrl: "",
});

// ── Limits ────────────────────────────────────────────────────────────────
// Shared with the Studio so it stops at the same point the server does.

export const MAX_WORKS = 40;
export const MAX_COLLECTIONS = 12;
export const MAX_PROCESS = 12;
export const MAX_PROJECT_ARTWORKS = 20;
export const MAX_PROJECT_PHOTOS = 16;

// ── Cleaning what's stored ─────────────────────────────────────────────────
// Used on save (so nothing odd is written) and on read (so a row written by an
// older version, or edited by hand, still renders).

const str = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/\r\n/g, "\n").trim().slice(0, max) : "";

/** Only web addresses: never `javascript:` or `data:`. */
export const safeUrl = (v: unknown): string | null => {
  const s = str(v, 2000);
  return /^https?:\/\/[^\s"'<>]+$/i.test(s) ? s : null;
};

/** "youtu.be/abc" or "www.youtube.com/…" as typed: add the https:// a
 *  pasted link often lacks, instead of throwing the link away. */
const withScheme = (v: unknown) => {
  const s = str(v, 2000);
  return s &&
    !/^[a-z][a-z0-9+.-]*:/i.test(s) &&
    /^[\w-]+(\.[\w-]+)+(\/|$)/.test(s)
    ? `https://${s}`
    : s;
};

const id = (v: unknown) => {
  const s = str(v, 200);
  return s && /^[\w-]+$/.test(s) ? s : null;
};

const images = (v: unknown, max: number): PortfolioImage[] =>
  (Array.isArray(v) ? v : [])
    .map((x) => ({ image: safeUrl(x?.image), caption: str(x?.caption, 300) }))
    .filter((x): x is PortfolioImage => Boolean(x.image))
    .slice(0, max);

export function cleanPortfolio(raw: unknown): PortfolioData {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  const base = emptyPortfolio();

  const collections: PortfolioCollection[] = [];
  for (const c of Array.isArray(r.collections) ? r.collections : []) {
    const key = str(c?.key, 40)
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "");
    // A blank name is kept (under a placeholder) rather than dropped: dropping
    // it would silently move its works into another collection.
    const label = str(c?.label, 80) || "Untitled collection";
    if (!key || collections.some((x) => x.key === key)) continue;
    collections.push({ key, label, blurb: str(c?.blurb, 400) });
  }
  const cols = collections.length
    ? collections.slice(0, MAX_COLLECTIONS)
    : base.collections;
  const fallbackCol = cols[cols.length - 1].key;

  const works: PortfolioWork[] = [];
  for (const w of Array.isArray(r.works) ? r.works : []) {
    const wid = id(w?.id);
    if (!wid || works.some((x) => x.id === wid)) continue;
    const col = str(w?.collection, 40);
    works.push({
      id: wid,
      collection: cols.some((c) => c.key === col) ? col : fallbackCol,
    });
  }

  const sections: PortfolioData["sections"] = [];
  for (const s of Array.isArray(r.sections) ? r.sections : []) {
    const key = PORTFOLIO_SECTIONS.find((p) => p.key === s?.key)?.key;
    if (key && !sections.some((x) => x.key === key))
      sections.push({ key, on: s?.on !== false });
  }
  for (const p of PORTFOLIO_SECTIONS)
    if (!sections.some((x) => x.key === p.key))
      sections.push({ key: p.key, on: true });

  const pdfRaw = r.pdf as Record<string, unknown> | null | undefined;
  const pdfUrl = safeUrl(pdfRaw?.url);

  return {
    coverId: id(r.coverId),
    intro: str(r.intro, 600),
    introSw: str(r.introSw, 600),
    statement: str(r.statement, 4000),
    statementSw: str(r.statementSw, 4000),
    philosophy: str(r.philosophy, 1500),
    inspirations: str(r.inspirations, 1500),
    vision: str(r.vision, 1500),
    disciplines: (Array.isArray(r.disciplines) ? r.disciplines : [])
      .map((d) => str(d, 60))
      .filter((d) => DISCIPLINE_CHOICES.includes(d)),
    collections: cols,
    works: works.slice(0, MAX_WORKS),
    process: (Array.isArray(r.process) ? r.process : [])
      .map((x) => ({
        image: safeUrl(x?.image),
        caption: str(x?.caption, 300),
        artworkId: id(x?.artworkId),
      }))
      .filter((x): x is ProcessStep => Boolean(x.image))
      .slice(0, MAX_PROCESS),
    pdf: pdfUrl
      ? {
          url: pdfUrl,
          name: str(pdfRaw?.name, 120) || "MillerArtz portfolio.pdf",
          sizeKb: Math.max(0, Math.round(Number(pdfRaw?.sizeKb) || 0)),
        }
      : null,
    sections,
  };
}

export function cleanProject(raw: unknown): ProjectData {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  const ids: string[] = [];
  for (const a of Array.isArray(r.artworkIds) ? r.artworkIds : []) {
    const v = id(a);
    if (v && !ids.includes(v)) ids.push(v);
  }
  return {
    title: str(r.title, 140),
    location: str(r.location, 140),
    year: str(r.year, 20),
    summary: str(r.summary, 300),
    description: str(r.description, 5000),
    concept: str(r.concept, 3000),
    materials: str(r.materials, 1000),
    scope: str(r.scope, 1000),
    cover: safeUrl(r.cover),
    before: safeUrl(r.before),
    after: safeUrl(r.after),
    finished: images(r.finished, MAX_PROJECT_PHOTOS),
    behind: images(r.behind, MAX_PROJECT_PHOTOS),
    artworkIds: ids.slice(0, MAX_PROJECT_ARTWORKS),
    videoUrl: safeUrl(withScheme(r.videoUrl)) ?? "",
  };
}

export const projectSummary = (
  slug: string,
  p: ProjectData,
): ProjectSummary => ({
  slug,
  title: p.title,
  location: p.location,
  year: p.year,
  summary: p.summary,
  cover: p.cover ?? p.after ?? p.finished[0]?.image ?? null,
});

export const projectPath = (slug: string) =>
  `/portfolio/projects/${encodeURIComponent(slug)}`;
