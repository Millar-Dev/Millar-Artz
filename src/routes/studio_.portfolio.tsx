import { createFileRoute, Link, useBlocker } from "@tanstack/react-router";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  ImagePlus,
  Images,
  Loader2,
  Plus,
  Printer,
  Search,
  Star,
  Trash2,
  Undo2,
  Upload,
  X,
} from "lucide-react";
import { checkAdminSession } from "@/lib/data/admin-auth";
import { listArtworks } from "@/lib/data/artworks";
import { listMediaLibrary, type MediaFile } from "@/lib/data/media-library";
import {
  confirmPdf,
  deleteProject,
  getPortfolioStudio,
  publishPortfolio,
  publishProject,
  reorderProjects,
  revertPortfolioDraft,
  savePortfolioDraft,
  saveProject,
  startPdfUpload,
  unpublishProject,
  uploadPortfolioImage,
  type PortfolioStudio,
  type StudioProject,
} from "@/lib/data/portfolio";
import {
  collectionFor,
  DISCIPLINE_CHOICES,
  emptyProject,
  MAX_PROCESS,
  MAX_PROJECT_ARTWORKS,
  MAX_PROJECT_PHOTOS,
  MAX_WORKS,
  PORTFOLIO_SECTIONS,
  projectPath,
  type PortfolioData,
  type PortfolioImage,
  type ProcessStep,
  type ProjectData,
} from "@/lib/portfolio";
import { fromArtworkRow, STATUS_LABEL, type Artwork } from "@/lib/gallery-data";
import { IMAGE_ACCEPT, imageFormData, uploadErrorText } from "@/lib/image-prep";
import { dropRing, useImageDrop } from "@/components/ImageDrop";
import {
  primaryBtn,
  Sheet,
  StudioBar,
  useCachedLoad,
} from "@/components/studio/Crm";
import { sized } from "@/lib/images";

/**
 * Studio → Portfolio.
 *
 * Everything on /portfolio, kept apart from the gallery's own "featured"
 * flag: which works, in which collections and order, the cover, the
 * statement, the projects, process photographs, the PDF and which sections
 * show. Changes are saved as a draft; Preview shows the draft on the real
 * page (only to this browser's Studio session); Publish makes it public.
 */
export const Route = createFileRoute("/studio_/portfolio")({
  loader: async () => {
    const { isAdmin } = await checkAdminSession();
    if (!isAdmin) return { isAdmin: false as const, artworks: [] as Artwork[] };
    return {
      isAdmin: true as const,
      artworks: (await listArtworks()).map(fromArtworkRow),
    };
  },
  head: () => ({
    meta: [
      { title: "Portfolio — MillerArtz Studio" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: PortfolioManagerPage,
});

const field =
  "w-full border-b border-ink/30 bg-transparent py-2 text-sm text-ink placeholder:text-ink/55 focus:border-ink focus:outline-none";
const area =
  "w-full border border-ink/20 bg-transparent p-3 text-sm leading-relaxed text-ink placeholder:text-ink/55 focus:border-ink focus:outline-none";
const quiet =
  "inline-flex items-center gap-1.5 border border-ink/25 px-3 py-1.5 text-sm text-ink hover:border-ink disabled:opacity-50";
const iconBtn =
  "rounded-sm p-1.5 text-ink/70 hover:bg-ink/5 hover:text-ink disabled:pointer-events-none disabled:opacity-25";
const label =
  "block text-xs font-medium uppercase tracking-[0.14em] text-ink/60";
const when = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

function move<T>(list: T[], i: number, d: -1 | 1) {
  const j = i + d;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

function PortfolioManagerPage() {
  const { isAdmin, artworks } = Route.useLoaderData();
  if (!isAdmin)
    return (
      <main className="mx-auto max-w-md px-6 py-24">
        <p className="font-display text-3xl text-ink">
          Sign in to the Studio first.
        </p>
        <Link
          to="/studio"
          className="mt-6 inline-block underline underline-offset-4"
        >
          Go to the Studio
        </Link>
      </main>
    );
  return <Manager artworks={artworks} />;
}

type Tab = "works" | "words" | "projects" | "process" | "pdf" | "sections";
const TABS: { key: Tab; label: string }[] = [
  { key: "works", label: "Works & collections" },
  { key: "words", label: "Cover & statement" },
  { key: "projects", label: "Projects" },
  { key: "process", label: "Process" },
  { key: "pdf", label: "PDF" },
  { key: "sections", label: "Sections" },
];

function Manager({ artworks }: { artworks: Artwork[] }) {
  const { data, error, refresh, setData } = useCachedLoad<PortfolioStudio>(
    "studio:portfolio",
    () => getPortfolioStudio(),
  );
  const [draft, setDraft] = useState<PortfolioData | null>(null);
  const [dirty, setDirty] = useState(false);
  const [tab, setTab] = useState<Tab>("works");
  const [busy, setBusy] = useState<"" | "save" | "publish" | "revert">("");
  const [note, setNote] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);

  // Take the loaded draft — unless there are unsaved edits on screen.
  useEffect(() => {
    if (data && !dirty) setDraft(data.draft);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  // Unsaved edits: ask before leaving, whether by closing the tab or by a
  // link inside the site (the Studio bar).
  useBlocker({
    shouldBlockFn: () =>
      !window.confirm("Leave without saving your portfolio changes?"),
    enableBeforeUnload: true,
    disabled: !dirty,
  });

  // Counts edits, so a save that was in flight while more was typed doesn't
  // replace those newer edits with its older copy.
  const revision = useRef(0);
  const edit = useCallback((fn: (d: PortfolioData) => PortfolioData) => {
    revision.current += 1;
    setDraft((d) => (d ? fn(d) : d));
    setDirty(true);
    setNote(null);
  }, []);

  const byId = useMemo(
    () => new Map(artworks.map((a) => [a.id, a])),
    [artworks],
  );

  async function save(quietly = false) {
    if (!draft) return false;
    setBusy("save");
    const sent = revision.current;
    try {
      const res = await savePortfolioDraft({ data: draft });
      if (revision.current === sent) {
        setDraft(res.draft);
        setDirty(false);
      }
      if (!quietly)
        setNote({
          kind: "ok",
          text: "Draft saved. Visitors still see the published portfolio.",
        });
      await refresh();
      return true;
    } catch (e) {
      setNote({
        kind: "error",
        text: e instanceof Error ? e.message : "Couldn't save.",
      });
      return false;
    } finally {
      setBusy("");
    }
  }

  // Never saved yet (a fresh start shows the automatic selection): save it
  // first, so Preview and Publish have a draft to work from.
  const needsSave = dirty || !data?.draftSavedAt;

  async function preview() {
    const w = window.open("about:blank", "_blank");
    if (needsSave && !(await save(true))) {
      w?.close();
      return;
    }
    if (w) w.location.href = "/portfolio?preview=true";
  }

  async function publish() {
    if (needsSave && !(await save(true))) return;
    setBusy("publish");
    try {
      const res = await publishPortfolio();
      setNote({
        kind: res.pdfDropped ? "error" : "ok",
        text: res.pdfDropped
          ? "Published — but the PDF file couldn't be found, so the download was left off. Upload it again on the PDF tab."
          : "Published. The portfolio is live.",
      });
      await refresh();
    } catch (e) {
      setNote({
        kind: "error",
        text: e instanceof Error ? e.message : "Couldn't publish.",
      });
    } finally {
      setBusy("");
    }
  }

  async function revert() {
    if (!confirm("Throw away every change since the last publish?")) return;
    setBusy("revert");
    try {
      const res = await revertPortfolioDraft();
      setDraft(res.draft);
      setDirty(false);
      setNote({ kind: "ok", text: "Back to the published version." });
      await refresh();
    } catch (e) {
      setNote({
        kind: "error",
        text: e instanceof Error ? e.message : "Couldn't revert.",
      });
    } finally {
      setBusy("");
    }
  }

  const status = !data
    ? ""
    : !data.publishedAt
      ? "Not published yet — /portfolio shows an automatic selection from the gallery until you publish."
      : `Published ${when(data.publishedAt)}${dirty ? " · unsaved changes" : data.changed ? " · draft has changes that aren't live" : " · draft matches what's live"}`;

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <StudioBar current="portfolio" />
      <main className="mx-auto max-w-[90rem] px-4 pb-24 pt-8 md:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-5xl text-ink">Portfolio</h1>
            <p className="mt-2 max-w-2xl text-sm text-ink/75">
              The curated exhibition at{" "}
              <a
                href="/portfolio"
                target="_blank"
                rel="noopener"
                className="underline underline-offset-4"
              >
                /portfolio
              </a>
              . Separate from “featured” in the gallery — choosing a work here
              changes nothing else.
            </p>
            {status && <p className="mt-2 text-sm text-ink/60">{status}</p>}
          </div>
          {data?.ready && draft && (
            <div className="flex flex-wrap items-center gap-2">
              {data.publishedAt && (data.changed || dirty) && (
                <button
                  type="button"
                  onClick={revert}
                  disabled={!!busy}
                  className={quiet}
                >
                  {busy === "revert" ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Undo2 size={14} />
                  )}{" "}
                  Revert
                </button>
              )}
              <button
                type="button"
                onClick={() => save()}
                disabled={!!busy || !needsSave}
                className={quiet}
              >
                {busy === "save" ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Check size={14} />
                )}{" "}
                Save draft
              </button>
              <button
                type="button"
                onClick={preview}
                disabled={!!busy}
                className={quiet}
              >
                <Eye size={14} /> Preview
              </button>
              <button
                type="button"
                onClick={publish}
                disabled={
                  !!busy || (!dirty && !data.changed && !!data.publishedAt)
                }
                className={primaryBtn}
              >
                {busy === "publish" && (
                  <Loader2 size={14} className="animate-spin" />
                )}{" "}
                Publish
              </button>
            </div>
          )}
        </div>

        {note && (
          <p
            role="status"
            className={`mt-4 border-l-2 px-4 py-2 text-sm ${note.kind === "ok" ? "border-gold bg-paper" : "border-red-500 bg-red-500/5 text-red-700 dark:text-red-300"}`}
          >
            {note.text}
          </p>
        )}
        {error && !data && <p className="mt-6 text-sm text-red-600">{error}</p>}
        {!data && !error && (
          <p className="mt-10 inline-flex items-center gap-2 text-sm text-ink/60">
            <Loader2 size={15} className="animate-spin" /> Loading…
          </p>
        )}
        {data && !data.ready && (
          <div className="mt-8 max-w-2xl border-l-2 border-gold bg-paper p-5 text-sm text-ink">
            <p className="font-medium">One database step first.</p>
            <p className="mt-1 text-ink/80">
              Open the Supabase SQL editor, paste the contents of{" "}
              <code>supabase/migrations/20261223_portfolio.sql</code> and run
              it. Then reload this page.
            </p>
          </div>
        )}

        {data?.ready && draft && (
          <>
            <div
              role="tablist"
              className="no-scrollbar mt-8 flex gap-6 overflow-x-auto border-b border-ink/15"
            >
              {TABS.map((x) => (
                <button
                  key={x.key}
                  role="tab"
                  type="button"
                  aria-selected={tab === x.key}
                  onClick={() => setTab(x.key)}
                  className={`-mb-px whitespace-nowrap border-b-2 py-3 text-[15px] ${tab === x.key ? "border-gold text-ink" : "border-transparent text-ink/60 hover:text-ink"}`}
                >
                  {x.label}
                </button>
              ))}
            </div>
            <div className="pt-8">
              {tab === "works" && (
                <WorksTab
                  draft={draft}
                  edit={edit}
                  artworks={artworks}
                  byId={byId}
                />
              )}
              {tab === "words" && (
                <WordsTab
                  draft={draft}
                  edit={edit}
                  artworks={artworks}
                  byId={byId}
                />
              )}
              {tab === "projects" && (
                <ProjectsTab
                  projects={data.projects}
                  artworks={artworks}
                  onChanged={refresh}
                  setProjects={(projects) => setData({ ...data, projects })}
                />
              )}
              {tab === "process" && (
                <ProcessTab draft={draft} edit={edit} artworks={artworks} />
              )}
              {tab === "pdf" && <PdfTab draft={draft} edit={edit} />}
              {tab === "sections" && <SectionsTab draft={draft} edit={edit} />}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

type EditFn = (fn: (d: PortfolioData) => PortfolioData) => void;

// ── Works & collections ────────────────────────────────────────────────────

function WorksTab({
  draft,
  edit,
  artworks,
  byId,
}: {
  draft: PortfolioData;
  edit: EditFn;
  artworks: Artwork[];
  byId: Map<string, Artwork>;
}) {
  const [q, setQ] = useState("");
  const chosen = new Set(draft.works.map((w) => w.id));
  const missing = draft.works.filter((w) => !byId.has(w.id));
  const pool = artworks.filter(
    (a) =>
      !q ||
      `${a.title} ${a.categoryLabel} ${a.medium} ${a.year}`
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  // Same limit the server keeps, so nothing is quietly cut off on save.
  const full = draft.works.length >= MAX_WORKS;
  const toggle = (a: Artwork) =>
    edit((d) =>
      !chosen.has(a.id) && d.works.length >= MAX_WORKS
        ? d
        : chosen.has(a.id)
          ? {
              ...d,
              works: d.works.filter((w) => w.id !== a.id),
              coverId: d.coverId === a.id ? null : d.coverId,
            }
          : {
              ...d,
              works: [
                ...d.works,
                {
                  id: a.id,
                  collection: d.collections.some(
                    (c) => c.key === collectionFor(a.category),
                  )
                    ? collectionFor(a.category)
                    : d.collections[d.collections.length - 1].key,
                },
              ],
            },
    );
  const count = draft.works.filter((w) => byId.has(w.id)).length;

  return (
    <div className="grid gap-12 xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="font-display text-3xl">In the portfolio</h2>
          <p
            className={`text-sm ${count < 10 || count > 15 ? "text-ink/70" : "text-ink/50"}`}
          >
            {count} {count === 1 ? "work" : "works"} · 10–15 reads best
          </p>
        </div>
        {missing.length > 0 && (
          <p className="mt-3 text-sm text-ink/60">
            {missing.length} chosen{" "}
            {missing.length === 1
              ? "work no longer exists"
              : "works no longer exist"}{" "}
            in the gallery and {missing.length === 1 ? "is" : "are"} skipped.{" "}
            <button
              type="button"
              className="underline"
              onClick={() =>
                edit((d) => ({
                  ...d,
                  works: d.works.filter((w) => byId.has(w.id)),
                }))
              }
            >
              Remove from the list
            </button>
          </p>
        )}
        <ol className="mt-5 space-y-2">
          {draft.works.map((w, i) => {
            const a = byId.get(w.id);
            if (!a) return null;
            const isCover = draft.coverId === a.id;
            return (
              <li
                key={w.id}
                className="flex items-center gap-3 border border-ink/10 bg-paper p-2.5"
              >
                <div className="flex flex-col">
                  <button
                    type="button"
                    className={iconBtn}
                    disabled={i === 0}
                    aria-label={`Move ${a.title} up`}
                    onClick={() =>
                      edit((d) => ({ ...d, works: move(d.works, i, -1) }))
                    }
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    className={iconBtn}
                    disabled={i === draft.works.length - 1}
                    aria-label={`Move ${a.title} down`}
                    onClick={() =>
                      edit((d) => ({ ...d, works: move(d.works, i, 1) }))
                    }
                  >
                    <ArrowDown size={14} />
                  </button>
                </div>
                <img
                  src={sized(a.image, 120)}
                  alt=""
                  className="h-14 w-12 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-lg leading-tight">
                    {a.title}
                  </p>
                  <p className="truncate text-xs text-ink/60">
                    {a.year} · {a.medium} · {STATUS_LABEL[a.status]}
                  </p>
                </div>
                <select
                  value={w.collection}
                  aria-label={`Collection for ${a.title}`}
                  onChange={(e) =>
                    edit((d) => ({
                      ...d,
                      works: d.works.map((x) =>
                        x.id === w.id
                          ? { ...x, collection: e.target.value }
                          : x,
                      ),
                    }))
                  }
                  className="hidden max-w-[11rem] border-b border-ink/25 bg-transparent py-1 text-sm sm:block"
                >
                  {draft.collections.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() =>
                    edit((d) => ({ ...d, coverId: isCover ? null : a.id }))
                  }
                  aria-pressed={isCover}
                  title={isCover ? "This is the cover" : "Use as the cover"}
                  aria-label={
                    isCover
                      ? `${a.title} is the cover`
                      : `Use ${a.title} as the cover`
                  }
                  className={iconBtn}
                >
                  <Star
                    size={16}
                    className={isCover ? "fill-gold text-gold" : ""}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => toggle(a)}
                  aria-label={`Remove ${a.title}`}
                  className={iconBtn}
                >
                  <X size={16} />
                </button>
              </li>
            );
          })}
        </ol>
        {count === 0 && (
          <p className="mt-4 text-sm text-ink/60">
            Nothing chosen yet — pick works on the right.
          </p>
        )}
        <p className="mt-3 text-xs text-ink/55">
          ★ marks the cover. Without one, the first work is used. Sold and
          not-for-sale pieces show as such.
        </p>

        <Collections draft={draft} edit={edit} />
      </div>

      <aside>
        <h2 className="font-display text-3xl">Add works</h2>
        {full && (
          <p className="mt-2 text-sm text-ink/70">
            The portfolio holds up to {MAX_WORKS} works. Remove one to add
            another.
          </p>
        )}
        <label className="mt-4 flex items-center gap-2 border-b border-ink/30 py-1">
          <Search size={15} className="text-ink/50" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search the gallery"
            className="w-full bg-transparent py-1 text-sm focus:outline-none"
          />
        </label>
        <ul className="mt-4 grid max-h-[70vh] grid-cols-3 gap-2 overflow-y-auto pr-1">
          {pool.map((a) => {
            const on = chosen.has(a.id);
            return (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => toggle(a)}
                  aria-pressed={on}
                  disabled={!on && full}
                  title={`${a.title} (${a.year})`}
                  className={`relative block w-full border-2 disabled:cursor-not-allowed disabled:opacity-40 ${on ? "border-gold" : "border-transparent hover:border-ink/30"}`}
                >
                  <img
                    src={sized(a.image, 240)}
                    alt={a.title}
                    loading="lazy"
                    className="aspect-square w-full object-cover"
                  />
                  {on && (
                    <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-gold text-on-gold">
                      <Check size={12} />
                    </span>
                  )}
                  <span className="block truncate px-0.5 py-1 text-left text-[11px] text-ink/70">
                    {a.title}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </aside>
    </div>
  );
}

function Collections({ draft, edit }: { draft: PortfolioData; edit: EditFn }) {
  const used = (key: string) =>
    draft.works.filter((w) => w.collection === key).length;
  const set = (
    i: number,
    patch: Partial<PortfolioData["collections"][number]>,
  ) =>
    edit((d) => ({
      ...d,
      collections: d.collections.map((c, k) =>
        k === i ? { ...c, ...patch } : c,
      ),
    }));
  return (
    <div className="mt-14 border-t border-ink/15 pt-8">
      <h2 className="font-display text-3xl">Collections</h2>
      <p className="mt-1 text-sm text-ink/65">
        Works are grouped under these, in this order. A collection with no works
        doesn&apos;t appear on the page.
      </p>
      <ol className="mt-5 space-y-4">
        {draft.collections.map((c, i) => (
          <li
            key={c.key}
            className="grid grid-cols-[auto_1fr_auto] items-start gap-3 border-b border-ink/10 pb-4"
          >
            <div className="flex flex-col">
              <button
                type="button"
                className={iconBtn}
                disabled={i === 0}
                aria-label={`Move ${c.label} up`}
                onClick={() =>
                  edit((d) => ({
                    ...d,
                    collections: move(d.collections, i, -1),
                  }))
                }
              >
                <ArrowUp size={14} />
              </button>
              <button
                type="button"
                className={iconBtn}
                disabled={i === draft.collections.length - 1}
                aria-label={`Move ${c.label} down`}
                onClick={() =>
                  edit((d) => ({
                    ...d,
                    collections: move(d.collections, i, 1),
                  }))
                }
              >
                <ArrowDown size={14} />
              </button>
            </div>
            <div className="space-y-2">
              <input
                value={c.label}
                onChange={(e) => set(i, { label: e.target.value })}
                aria-label="Collection name"
                className={`${field} font-display text-lg`}
              />
              <input
                value={c.blurb}
                onChange={(e) => set(i, { blurb: e.target.value })}
                placeholder="A sentence about this collection (optional)"
                aria-label={`About ${c.label}`}
                className={field}
              />
              <p className="text-xs text-ink/50">
                {used(c.key)} in the portfolio
              </p>
            </div>
            <button
              type="button"
              disabled={draft.collections.length <= 1}
              onClick={() => {
                const n = used(c.key);
                if (
                  n &&
                  !confirm(
                    `Remove “${c.label}”? Its ${n} works move to the last collection.`,
                  )
                )
                  return;
                edit((d) => {
                  const collections = d.collections.filter((_, k) => k !== i);
                  const to = collections[collections.length - 1].key;
                  return {
                    ...d,
                    collections,
                    works: d.works.map((w) =>
                      w.collection === c.key ? { ...w, collection: to } : w,
                    ),
                  };
                });
              }}
              aria-label={`Remove ${c.label}`}
              className={iconBtn}
            >
              <Trash2 size={15} />
            </button>
          </li>
        ))}
      </ol>
      <button
        type="button"
        className={`${quiet} mt-4`}
        disabled={draft.collections.length >= 12}
        onClick={() =>
          edit((d) => ({
            ...d,
            collections: [
              ...d.collections,
              {
                key: `c${Date.now().toString(36)}`,
                label: "New collection",
                blurb: "",
              },
            ],
          }))
        }
      >
        <Plus size={14} /> Add a collection
      </button>
    </div>
  );
}

// ── Cover & statement ──────────────────────────────────────────────────────

function Field({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <span className={label}>{title}</span>
      {hint && <span className="mt-1 block text-xs text-ink/55">{hint}</span>}
      <div className="mt-2">{children}</div>
    </div>
  );
}

function WordsTab({
  draft,
  edit,
  artworks,
  byId,
}: {
  draft: PortfolioData;
  edit: EditFn;
  artworks: Artwork[];
  byId: Map<string, Artwork>;
}) {
  const text = (key: keyof PortfolioData) => ({
    value: draft[key] as string,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      edit((d) => ({ ...d, [key]: e.target.value })),
  });
  const cover = draft.coverId ? byId.get(draft.coverId) : null;
  return (
    <div className="grid max-w-5xl gap-10">
      <div className="grid gap-6 md:grid-cols-[10rem_1fr] md:items-center">
        {cover ? (
          <img
            src={sized(cover.image, 320)}
            alt=""
            className="aspect-[4/5] w-40 bg-paper object-contain"
          />
        ) : (
          <div className="flex aspect-[4/5] w-40 items-center justify-center bg-paper text-xs text-ink/50">
            No cover
          </div>
        )}
        <Field
          title="Cover artwork"
          hint="The signature piece the portfolio opens on. Any work from the gallery."
        >
          <select
            value={draft.coverId ?? ""}
            onChange={(e) =>
              edit((d) => ({ ...d, coverId: e.target.value || null }))
            }
            className={field}
          >
            <option value="">The first work in the portfolio</option>
            {artworks.map((a) => (
              <option key={a.id} value={a.id}>
                {a.title} ({a.year})
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <Field
          title="Introduction"
          hint="One or two sentences under your name on the cover."
        >
          <textarea
            rows={3}
            maxLength={600}
            {...text("intro")}
            className={area}
          />
        </Field>
        <Field
          title="Introduction — Kiswahili"
          hint="Optional. The Swahili page uses the English if this is empty."
        >
          <textarea
            rows={3}
            maxLength={600}
            {...text("introSw")}
            className={area}
          />
        </Field>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <Field
          title="Artist statement"
          hint="Separate from the About page biography. Leave a blank line between paragraphs."
        >
          <textarea
            rows={10}
            maxLength={4000}
            {...text("statement")}
            className={area}
          />
        </Field>
        <Field title="Artist statement — Kiswahili" hint="Optional.">
          <textarea
            rows={10}
            maxLength={4000}
            {...text("statementSw")}
            className={area}
          />
        </Field>
      </div>
      <div className="grid gap-6 md:grid-cols-3">
        <Field title="Philosophy" hint="Optional.">
          <textarea
            rows={6}
            maxLength={1500}
            {...text("philosophy")}
            className={area}
          />
        </Field>
        <Field title="Inspirations" hint="Optional.">
          <textarea
            rows={6}
            maxLength={1500}
            {...text("inspirations")}
            className={area}
          />
        </Field>
        <Field title="Vision" hint="Optional.">
          <textarea
            rows={6}
            maxLength={1500}
            {...text("vision")}
            className={area}
          />
        </Field>
      </div>
      <Field title="Disciplines" hint="Listed under the statement.">
        <div className="flex flex-wrap gap-2">
          {DISCIPLINE_CHOICES.map((x) => {
            const on = draft.disciplines.includes(x);
            return (
              <button
                key={x}
                type="button"
                aria-pressed={on}
                onClick={() =>
                  edit((d) => ({
                    ...d,
                    disciplines: on
                      ? d.disciplines.filter((y) => y !== x)
                      : DISCIPLINE_CHOICES.filter(
                          (y) => y === x || d.disciplines.includes(y),
                        ),
                  }))
                }
                className={`border px-3 py-1.5 text-sm ${on ? "border-ink bg-ink text-canvas" : "border-ink/25 text-ink/80 hover:border-ink"}`}
              >
                {x}
              </button>
            );
          })}
        </div>
      </Field>
      <p className="text-sm text-ink/60">
        The portrait beside the statement is the About page portrait — change it
        on the{" "}
        <a href="/studio" className="underline underline-offset-4">
          main Studio page
        </a>
        . Exhibitions and press come from the About page record there too.
      </p>
    </div>
  );
}

// ── Image picking ──────────────────────────────────────────────────────────

/** Upload a photo (any format, prepared in the browser) or choose one already
 *  in storage from the media library. */
const noRoomNote = (over: number) =>
  `${over} photo${over === 1 ? " wasn't" : "s weren't"} added: there's no room for more here.`;

function useUpload() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const send = useCallback(
    async (file: File): Promise<{ url: string } | { error: string }> => {
      try {
        const { url } = await uploadPortfolioImage({
          data: await imageFormData(file),
        });
        return { url };
      } catch (e) {
        return { error: uploadErrorText(e) };
      }
    },
    [],
  );
  const upload = useCallback(
    async (file: File) => {
      setBusy(true);
      setError("");
      const r = await send(file);
      setBusy(false);
      if ("error" in r) {
        setError(r.error);
        return null;
      }
      return r.url;
    },
    [send],
  );
  /** Several photos, one after another. Every one that fails is reported,
   *  not only the last, and so is any that didn't fit under the limit. */
  // Batches run one after another (a photo dropped mid-upload waits its
  // turn), each working out the room left when it starts, and each adding
  // its notes to the message rather than replacing an earlier batch's.
  const queue = useRef<Promise<void>>(Promise.resolve());
  const pending = useRef(0);
  const uploadMany = useCallback(
    (files: File[], room: () => number, onEach: (url: string) => void) => {
      if (pending.current === 0) setError("");
      pending.current += 1;
      setBusy(true);
      const run = async () => {
        const fits = Math.max(0, room());
        const failed: string[] = [];
        let reason = "";
        for (const f of files.slice(0, fits)) {
          const r = await send(f);
          if ("error" in r) {
            failed.push(f.name || "a photo");
            reason = r.error;
          } else onEach(r.url);
        }
        const notes: string[] = [];
        if (failed.length)
          notes.push(
            files.length === 1
              ? reason
              : `${failed.length} of ${files.length} photos couldn't be added (${failed.join(", ")}): ${reason}`,
          );
        const over = files.length - fits;
        if (over > 0) notes.push(noRoomNote(over));
        if (notes.length)
          setError((prev) => [prev, ...notes].filter(Boolean).join(" "));
      };
      queue.current = queue.current.then(run).finally(() => {
        pending.current -= 1;
        if (pending.current === 0) setBusy(false);
      });
      return queue.current;
    },
    [send],
  );
  return { busy, error, setError, upload, uploadMany };
}

function LibraryPicker({
  onPick,
  onClose,
  multiple = false,
}: {
  onPick: (urls: string[]) => void;
  onClose: () => void;
  multiple?: boolean;
}) {
  const { data, error } = useCachedLoad<MediaFile[]>("studio:media", () =>
    listMediaLibrary(),
  );
  const [chosen, setChosen] = useState<string[]>([]);
  const images = (data ?? []).filter(
    (f) => f.mime.startsWith("image/") && !/hei[cf]|tiff/.test(f.mime),
  );
  return (
    <Sheet title="Choose from the media library" onClose={onClose}>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {!data && !error && <Loader2 size={16} className="animate-spin" />}
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {images.map((f) => {
          const on = chosen.includes(f.url);
          return (
            <li key={f.path}>
              <button
                type="button"
                aria-pressed={on}
                title={f.usedBy.join(", ") || "Not used yet"}
                onClick={() => {
                  if (!multiple) {
                    onPick([f.url]);
                    onClose();
                  } else
                    setChosen((c) =>
                      on ? c.filter((x) => x !== f.url) : [...c, f.url],
                    );
                }}
                className={`relative block w-full border-2 ${on ? "border-gold" : "border-transparent hover:border-ink/30"}`}
              >
                <img
                  src={sized(f.url, 240)}
                  alt=""
                  loading="lazy"
                  className="aspect-square w-full object-cover"
                />
                {!f.usedBy.length && (
                  <span className="absolute left-1 top-1 bg-canvas/90 px-1 text-[10px]">
                    unused
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {multiple && (
        <button
          type="button"
          disabled={!chosen.length}
          onClick={() => {
            onPick(chosen);
            onClose();
          }}
          className={`${primaryBtn} sticky bottom-0 mt-6`}
        >
          Add {chosen.length || ""} {chosen.length === 1 ? "photo" : "photos"}
        </button>
      )}
    </Sheet>
  );
}

function ImageField({
  title,
  value,
  onChange,
}: {
  title: string;
  value: string | null;
  onChange: (url: string | null) => void;
}) {
  const { busy, error, upload } = useUpload();
  const [library, setLibrary] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const pick = async (file: File) => {
    const url = await upload(file);
    if (url) onChange(url);
  };
  const { dragging, dropProps } = useImageDrop(pick);
  return (
    <div
      {...dropProps}
      className={`border border-ink/15 p-3 ${dropRing(dragging)}`}
    >
      <span className={label}>{title}</span>
      <div className="mt-2 flex items-center gap-3">
        {value ? (
          <img
            src={sized(value, 240)}
            alt=""
            className="h-20 w-24 bg-paper object-cover"
          />
        ) : (
          <span className="flex h-20 w-24 items-center justify-center bg-paper text-ink/40">
            <ImagePlus size={20} />
          </span>
        )}
        <div className="flex flex-col items-start gap-1.5 text-sm">
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={busy}
            className="inline-flex items-center gap-1.5 underline-offset-4 hover:underline"
          >
            {busy ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Upload size={14} />
            )}{" "}
            {busy ? "Preparing & uploading…" : "Upload or drop"}
          </button>
          <button
            type="button"
            onClick={() => setLibrary(true)}
            className="inline-flex items-center gap-1.5 underline-offset-4 hover:underline"
          >
            <Images size={14} /> From the library
          </button>
          {value && (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="text-ink/60 hover:text-ink"
            >
              Remove
            </button>
          )}
        </div>
      </div>
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
      <input
        ref={input}
        type="file"
        accept={IMAGE_ACCEPT}
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void pick(f);
        }}
      />
      {library && (
        <LibraryPicker
          onPick={(u) => onChange(u[0])}
          onClose={() => setLibrary(false)}
        />
      )}
    </div>
  );
}

/** A list of captioned photos: upload several, pick from the library, order, caption. */
function ImageList({
  title,
  list,
  onChange,
  max = MAX_PROJECT_PHOTOS,
}: {
  title: string;
  list: PortfolioImage[];
  onChange: (l: PortfolioImage[]) => void;
  max?: number;
}) {
  const { busy, error, setError, uploadMany } = useUpload();
  const [library, setLibrary] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const latest = useRef(list);
  latest.current = list;
  const addFiles = (files: File[]) =>
    uploadMany(
      files,
      () => max - latest.current.length,
      (url) => {
        const next = [...latest.current, { image: url, caption: "" }];
        latest.current = next;
        onChange(next);
      },
    );
  const { dragging, dropProps } = useImageDrop((f) => void addFiles([f]));
  return (
    <div
      {...dropProps}
      className={`border border-ink/15 p-3 ${dropRing(dragging)}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={label}>{title}</span>
        <span className="flex gap-3 text-sm">
          <button
            type="button"
            disabled={busy || list.length >= max}
            onClick={() => input.current?.click()}
            className="inline-flex items-center gap-1.5 hover:underline disabled:opacity-50"
          >
            {busy ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Upload size={14} />
            )}{" "}
            Upload
          </button>
          <button
            type="button"
            disabled={list.length >= max}
            onClick={() => setLibrary(true)}
            className="inline-flex items-center gap-1.5 hover:underline disabled:opacity-50"
          >
            <Images size={14} /> Library
          </button>
        </span>
      </div>
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
      <ol className="mt-3 space-y-2">
        {list.map((x, i) => (
          <li key={x.image + i} className="flex items-center gap-2">
            <div className="flex flex-col">
              <button
                type="button"
                className={iconBtn}
                disabled={i === 0}
                aria-label="Move up"
                onClick={() => onChange(move(list, i, -1))}
              >
                <ArrowUp size={13} />
              </button>
              <button
                type="button"
                className={iconBtn}
                disabled={i === list.length - 1}
                aria-label="Move down"
                onClick={() => onChange(move(list, i, 1))}
              >
                <ArrowDown size={13} />
              </button>
            </div>
            <img
              src={sized(x.image, 160)}
              alt=""
              className="h-14 w-16 bg-paper object-cover"
            />
            <input
              value={x.caption}
              maxLength={300}
              placeholder="Caption (optional)"
              onChange={(e) =>
                onChange(
                  list.map((y, k) =>
                    k === i ? { ...y, caption: e.target.value } : y,
                  ),
                )
              }
              className={field}
            />
            <button
              type="button"
              className={iconBtn}
              aria-label="Remove photo"
              onClick={() => onChange(list.filter((_, k) => k !== i))}
            >
              <X size={15} />
            </button>
          </li>
        ))}
      </ol>
      {!list.length && (
        <p className="mt-2 text-xs text-ink/50">
          None yet — upload, drop or choose from the library.
        </p>
      )}
      <input
        ref={input}
        type="file"
        accept={IMAGE_ACCEPT}
        multiple
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          void addFiles(files);
        }}
      />
      {library && (
        <LibraryPicker
          multiple
          onPick={(urls) => {
            const room = Math.max(0, max - latest.current.length);
            const next = [
              ...latest.current,
              ...urls.slice(0, room).map((image) => ({ image, caption: "" })),
            ];
            latest.current = next;
            onChange(next);
            setError(urls.length > room ? noRoomNote(urls.length - room) : "");
          }}
          onClose={() => setLibrary(false)}
        />
      )}
    </div>
  );
}

// ── Projects ───────────────────────────────────────────────────────────────

function ProjectsTab({
  projects,
  artworks,
  onChanged,
  setProjects,
}: {
  projects: StudioProject[];
  artworks: Artwork[];
  onChanged: () => Promise<void>;
  setProjects: (p: StudioProject[]) => void;
}) {
  const [editing, setEditing] = useState<StudioProject | "new" | null>(null);
  const reorder = async (i: number, d: -1 | 1) => {
    const next = move(projects, i, d);
    setProjects(next);
    await reorderProjects({ data: next.map((p) => p.id) });
  };
  return (
    <div className="max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl">Projects & case studies</h2>
          <p className="mt-1 max-w-2xl text-sm text-ink/65">
            Each published project gets its own page to share, and appears in
            the portfolio in this order. Projects publish on their own — the
            Publish button at the top is for the rest of the portfolio. Keep
            client names, contracts and fees out unless the client has agreed.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing("new")}
          className={primaryBtn}
        >
          <Plus size={15} /> New project
        </button>
      </div>
      <ol className="mt-6 space-y-2">
        {projects.map((p, i) => {
          const cover =
            p.draft.cover ?? p.draft.after ?? p.draft.finished[0]?.image;
          return (
            <li
              key={p.id}
              className="flex items-center gap-3 border border-ink/10 bg-paper p-2.5"
            >
              <div className="flex flex-col">
                <button
                  type="button"
                  className={iconBtn}
                  disabled={i === 0}
                  aria-label={`Move ${p.draft.title} up`}
                  onClick={() => reorder(i, -1)}
                >
                  <ArrowUp size={14} />
                </button>
                <button
                  type="button"
                  className={iconBtn}
                  disabled={i === projects.length - 1}
                  aria-label={`Move ${p.draft.title} down`}
                  onClick={() => reorder(i, 1)}
                >
                  <ArrowDown size={14} />
                </button>
              </div>
              {cover ? (
                <img
                  src={sized(cover, 160)}
                  alt=""
                  className="h-14 w-20 object-cover"
                />
              ) : (
                <span className="h-14 w-20 bg-ink/5" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-lg">{p.draft.title}</p>
                <p className="text-xs text-ink/60">
                  {p.isLive
                    ? p.changed
                      ? "Published · draft has changes that aren't live"
                      : "Published"
                    : "Draft — not on the site"}
                  {" · "}
                  {[p.draft.location, p.draft.year].filter(Boolean).join(" · ")}
                </p>
              </div>
              {p.isLive && (
                <a
                  href={projectPath(p.slug)}
                  target="_blank"
                  rel="noopener"
                  className={iconBtn}
                  aria-label="Open the live page"
                >
                  <ExternalLink size={15} />
                </a>
              )}
              <button
                type="button"
                onClick={() => setEditing(p)}
                className={quiet}
              >
                Edit
              </button>
            </li>
          );
        })}
      </ol>
      {!projects.length && (
        <p className="mt-6 text-sm text-ink/60">
          No projects yet. The Projects section stays hidden on the portfolio
          until one is published.
        </p>
      )}
      {editing && (
        <ProjectEditor
          project={editing === "new" ? null : editing}
          artworks={artworks}
          onClose={() => setEditing(null)}
          onChanged={onChanged}
        />
      )}
    </div>
  );
}

function ProjectEditor({
  project,
  artworks,
  onClose,
  onChanged,
}: {
  project: StudioProject | null;
  artworks: Artwork[];
  onClose: () => void;
  onChanged: () => Promise<void>;
}) {
  const [id, setId] = useState(project?.id);
  const [slug, setSlug] = useState(project?.slug ?? "");
  const [d, setD] = useState<ProjectData>(project?.draft ?? emptyProject());
  const [isLive, setIsLive] = useState(project?.isLive ?? false);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(
    null,
  );
  const [q, setQ] = useState("");
  // Unsaved changes in this editor, and a count of edits so a save that was
  // in flight doesn't overwrite what was typed meanwhile.
  const [dirty, setDirty] = useState(false);
  const revision = useRef(0);
  const touched = () => {
    revision.current += 1;
    setDirty(true);
    setMsg(null);
  };
  const set = (patch: Partial<ProjectData>) => {
    setD((x) => ({ ...x, ...patch }));
    touched();
  };
  const close = () => {
    if (dirty && !confirm("Close without saving this project's changes?"))
      return;
    onClose();
  };
  // …and the same for leaving the page while the editor is open.
  useBlocker({
    shouldBlockFn: () =>
      !window.confirm("Leave without saving this project's changes?"),
    enableBeforeUnload: true,
    disabled: !dirty,
  });
  const text = (key: keyof ProjectData) => ({
    value: d[key] as string,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      set({ [key]: e.target.value }),
  });

  async function run(kind: string, fn: () => Promise<void>, ok: string) {
    setBusy(kind);
    setMsg(null);
    try {
      await fn();
      setMsg({ kind: "ok", text: ok });
      await onChanged();
    } catch (e) {
      setMsg({
        kind: "error",
        text: e instanceof Error ? e.message : "Something went wrong.",
      });
    } finally {
      setBusy("");
    }
  }
  const saveDraft = async () => {
    const sent = revision.current;
    const sentSlug = slug;
    const res = await saveProject({ data: { id, slug, data: d } });
    setId(res.id);
    // Keep an address typed while the save was in flight.
    setSlug((cur) => (cur === sentSlug ? res.slug : cur));
    if (revision.current === sent) {
      // Show what was stored (a link the server couldn't use is cleared,
      // a pasted youtu.be link gains its https://), not what was typed.
      setD(res.draft);
      setDirty(false);
    }
    return res;
  };
  const linkedFull = d.artworkIds.length >= MAX_PROJECT_ARTWORKS;

  return (
    <Sheet
      title={project ? d.title || "Project" : "New project"}
      onClose={close}
    >
      <div className="space-y-6">
        <Field title="Title">
          <input
            {...text("title")}
            maxLength={140}
            className={`${field} font-display text-xl`}
            placeholder="e.g. Tarangire lodge mural"
          />
        </Field>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field title="Location">
            <input {...text("location")} maxLength={140} className={field} />
          </Field>
          <Field title="Year">
            <input
              {...text("year")}
              maxLength={20}
              className={field}
              placeholder="2025"
            />
          </Field>
        </div>
        <Field
          title="Page address"
          hint={
            isLive
              ? "Fixed while the project is published, so links already shared keep working. Unpublish to change it."
              : "Made from the title if left empty."
          }
        >
          <div className="flex items-baseline gap-1 text-sm text-ink/60">
            /portfolio/projects/
            <input
              value={slug}
              readOnly={isLive}
              aria-readonly={isLive}
              onChange={(e) => {
                setSlug(e.target.value);
                touched();
              }}
              className={`${field} ${isLive ? "cursor-not-allowed opacity-60" : ""}`}
            />
          </div>
        </Field>
        <Field
          title="Summary"
          hint="A sentence for the list and link previews."
        >
          <textarea
            rows={2}
            maxLength={300}
            {...text("summary")}
            className={area}
          />
        </Field>
        <Field title="Description">
          <textarea
            rows={7}
            maxLength={5000}
            {...text("description")}
            className={area}
          />
        </Field>
        <Field title="Concept" hint="Optional — the idea behind it.">
          <textarea
            rows={4}
            maxLength={3000}
            {...text("concept")}
            className={area}
          />
        </Field>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field title="Materials" hint="Optional.">
            <textarea
              rows={2}
              maxLength={1000}
              {...text("materials")}
              className={area}
            />
          </Field>
          <Field title="Scope & dimensions" hint="Optional.">
            <textarea
              rows={2}
              maxLength={1000}
              {...text("scope")}
              className={area}
            />
          </Field>
        </div>
        <ImageField
          title="Main photograph"
          value={d.cover}
          onChange={(cover) => set({ cover })}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <ImageField
            title="Before (optional)"
            value={d.before}
            onChange={(before) => set({ before })}
          />
          <ImageField
            title="After (optional)"
            value={d.after}
            onChange={(after) => set({ after })}
          />
        </div>
        <ImageList
          title="Finished work"
          list={d.finished}
          onChange={(finished) => set({ finished })}
        />
        <ImageList
          title="Behind the scenes"
          list={d.behind}
          onChange={(behind) => set({ behind })}
        />
        <Field title="Video (optional)" hint="A YouTube link.">
          <input
            {...text("videoUrl")}
            className={field}
            placeholder="https://youtu.be/…"
          />
        </Field>
        <Field
          title="Linked artworks"
          hint={
            linkedFull
              ? `Gallery pieces that belong to this project — up to ${MAX_PROJECT_ARTWORKS}. Remove one to add another.`
              : "Gallery pieces that belong to this project."
          }
        >
          <label className="flex items-center gap-2 border-b border-ink/30 py-1">
            <Search size={14} className="text-ink/50" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search"
              className="w-full bg-transparent py-1 text-sm focus:outline-none"
            />
          </label>
          <ul className="mt-3 grid max-h-64 grid-cols-4 gap-2 overflow-y-auto">
            {artworks
              .filter(
                (a) =>
                  d.artworkIds.includes(a.id) ||
                  !q ||
                  a.title.toLowerCase().includes(q.toLowerCase()),
              )
              .map((a) => {
                const on = d.artworkIds.includes(a.id);
                return (
                  <li key={a.id}>
                    <button
                      type="button"
                      aria-pressed={on}
                      disabled={!on && linkedFull}
                      title={a.title}
                      onClick={() =>
                        set({
                          artworkIds: on
                            ? d.artworkIds.filter((x) => x !== a.id)
                            : [...d.artworkIds, a.id],
                        })
                      }
                      className={`block w-full border-2 disabled:cursor-not-allowed disabled:opacity-40 ${on ? "border-gold" : "border-transparent hover:border-ink/30"}`}
                    >
                      <img
                        src={sized(a.image, 160)}
                        alt={a.title}
                        loading="lazy"
                        className="aspect-square w-full object-cover"
                      />
                    </button>
                  </li>
                );
              })}
          </ul>
        </Field>

        {msg && (
          <p
            role="status"
            className={`text-sm ${msg.kind === "ok" ? "text-ink/80" : "text-red-600"}`}
          >
            {msg.text}
          </p>
        )}
        <div className="sticky bottom-0 -mx-5 flex flex-wrap gap-2 border-t border-ink/15 bg-canvas px-5 py-3">
          <button
            type="button"
            disabled={!!busy}
            className={quiet}
            onClick={() =>
              run("save", async () => void (await saveDraft()), "Draft saved.")
            }
          >
            {busy === "save" ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Check size={14} />
            )}{" "}
            Save draft
          </button>
          <button
            type="button"
            disabled={!!busy}
            className={quiet}
            onClick={async () => {
              // Opened before the save so the browser doesn't block it as a
              // pop-up; busy keeps a second click from creating the project
              // twice.
              const w = window.open("about:blank", "_blank");
              setBusy("preview");
              try {
                const res = await saveDraft();
                await onChanged();
                if (w)
                  w.location.href = `${projectPath(res.slug)}?preview=true`;
              } catch (e) {
                w?.close();
                setMsg({
                  kind: "error",
                  text: e instanceof Error ? e.message : "Couldn't save.",
                });
              } finally {
                setBusy("");
              }
            }}
          >
            {busy === "preview" ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Eye size={14} />
            )}{" "}
            Preview
          </button>
          <button
            type="button"
            disabled={!!busy}
            className={primaryBtn}
            onClick={() =>
              run(
                "publish",
                async () => {
                  const res = await saveDraft();
                  await publishProject({ data: res.id });
                  setIsLive(true);
                  // Now fixed: show the address that is actually live.
                  setSlug(res.slug);
                },
                "Published — the project page is live.",
              )
            }
          >
            {busy === "publish" && (
              <Loader2 size={14} className="animate-spin" />
            )}{" "}
            {isLive ? "Publish changes" : "Publish"}
          </button>
          {isLive && id && (
            <button
              type="button"
              disabled={!!busy}
              className={quiet}
              onClick={() =>
                run(
                  "unpublish",
                  async () => {
                    await unpublishProject({ data: id });
                    setIsLive(false);
                  },
                  "Taken off the site. The draft is kept.",
                )
              }
            >
              <EyeOff size={14} /> Unpublish
            </button>
          )}
          {id && (
            <button
              type="button"
              disabled={!!busy}
              className={`${quiet} ml-auto text-red-600`}
              onClick={async () => {
                if (
                  !confirm(
                    "Delete this project? Its photographs stay in the media library.",
                  )
                )
                  return;
                setBusy("delete");
                try {
                  await deleteProject({ data: id });
                  await onChanged();
                  onClose();
                } catch (e) {
                  setMsg({
                    kind: "error",
                    text: e instanceof Error ? e.message : "Couldn't delete.",
                  });
                  setBusy("");
                }
              }}
            >
              <Trash2 size={14} /> Delete
            </button>
          )}
        </div>
      </div>
    </Sheet>
  );
}

// ── Process ────────────────────────────────────────────────────────────────

function ProcessTab({
  draft,
  edit,
  artworks,
}: {
  draft: PortfolioData;
  edit: EditFn;
  artworks: Artwork[];
}) {
  return (
    <div className="max-w-4xl">
      <h2 className="font-display text-3xl">Process</h2>
      <p className="mt-1 max-w-2xl text-sm text-ink/65">
        Stages of a work, from the first sketch to the finished piece, in order.
        The section is hidden until there&apos;s at least one photograph.
      </p>
      <div className="mt-6">
        <ImageList
          title="Stages"
          max={MAX_PROCESS}
          list={draft.process}
          onChange={(list) =>
            edit((d) => ({
              ...d,
              // The list hands back each stage with its own fields (moves and
              // caption edits keep them), so its link stays with it, even
              // when the same photograph is used twice. New ones have none.
              process: list.map((x) => ({
                ...x,
                artworkId: (x as Partial<ProcessStep>).artworkId ?? null,
              })),
            }))
          }
        />
      </div>
      {draft.process.length > 0 && (
        <div className="mt-6 space-y-3">
          <p className={label}>
            The finished piece each stage belongs to (optional)
          </p>
          {draft.process.map((s, i) => (
            <div key={s.image + i} className="flex items-center gap-3">
              <img
                src={sized(s.image, 120)}
                alt=""
                className="h-10 w-12 object-cover"
              />
              <select
                value={s.artworkId ?? ""}
                onChange={(e) =>
                  edit((d) => ({
                    ...d,
                    process: d.process.map((x, k) =>
                      k === i ? { ...x, artworkId: e.target.value || null } : x,
                    ),
                  }))
                }
                className={field}
              >
                <option value="">None</option>
                {artworks.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title} ({a.year})
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── PDF ────────────────────────────────────────────────────────────────────

function PdfTab({ draft, edit }: { draft: PortfolioData; edit: EditFn }) {
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);

  async function upload(file: File) {
    setError("");
    setProgress(0);
    try {
      const { uploadUrl, publicUrl } = await startPdfUpload({
        data: { name: file.name, size: file.size },
      });
      // Straight to storage, with progress: a portfolio PDF is often 10–30 MB.
      await new Promise<void>((resolve, reject) => {
        const body = new FormData();
        body.append("cacheControl", "3600");
        body.append("", file);
        const xhr = new XMLHttpRequest();
        xhr.open("PUT", uploadUrl);
        xhr.setRequestHeader("x-upsert", "false");
        xhr.upload.onprogress = (e) =>
          e.lengthComputable &&
          setProgress(Math.round((e.loaded / e.total) * 100));
        xhr.onload = () =>
          xhr.status < 300
            ? resolve()
            : reject(new Error(`Upload failed (${xhr.status}).`));
        xhr.onerror = () =>
          reject(
            new Error("The connection dropped during the upload. Try again."),
          );
        xhr.send(body);
      });
      const { sizeKb } = await confirmPdf({ data: publicUrl });
      edit((d) => ({
        ...d,
        pdf: {
          url: publicUrl,
          name: file.name.replace(/[^\w .()-]/g, "") || "portfolio.pdf",
          sizeKb,
        },
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't upload the PDF.");
    } finally {
      setProgress(null);
    }
  }

  return (
    <div className="max-w-3xl">
      <h2 className="font-display text-3xl">Downloadable PDF</h2>
      <p className="mt-1 text-sm text-ink/65">
        Upload the approved portfolio PDF (about 14–18 pages). The “Download the
        portfolio” link appears only when a PDF is attached and published —
        never before, so it can&apos;t lead to a missing file.
      </p>

      <div className="mt-6 border border-ink/15 p-5">
        {draft.pdf ? (
          <div className="flex flex-wrap items-center gap-4">
            <FileText size={28} className="text-ink/60" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{draft.pdf.name}</p>
              <p className="text-xs text-ink/60">
                {draft.pdf.sizeKb
                  ? `${(draft.pdf.sizeKb / 1024).toFixed(1)} MB`
                  : ""}
              </p>
            </div>
            <a
              href={draft.pdf.url}
              target="_blank"
              rel="noopener"
              className={quiet}
            >
              <ExternalLink size={14} /> Open
            </a>
            <button
              type="button"
              className={quiet}
              onClick={() => edit((d) => ({ ...d, pdf: null }))}
            >
              <X size={14} /> Detach
            </button>
          </div>
        ) : (
          <p className="text-sm text-ink/60">No PDF attached.</p>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={progress !== null}
            className={primaryBtn}
          >
            {progress !== null ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Upload size={14} />
            )}
            {progress !== null
              ? `Uploading… ${progress}%`
              : draft.pdf
                ? "Replace the PDF"
                : "Upload a PDF"}
          </button>
          <span className="text-xs text-ink/55">
            Up to 45 MB. Saved into the draft — publish to make it live.
          </span>
        </div>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        <input
          ref={input}
          type="file"
          accept="application/pdf,.pdf"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void upload(f);
          }}
        />
      </div>

      <div className="mt-8 border-l-2 border-gold bg-paper p-5 text-sm">
        <p className="font-medium">No PDF yet? Make one from the site.</p>
        <p className="mt-1 text-ink/75">
          The print layout lays the portfolio out as A4 pages — cover,
          statement, one work to a page, projects, record and contact. Save the
          draft, open it, choose <em>Save as PDF</em> in the print dialog, check
          it, then upload it here.
        </p>
        <a
          href="/portfolio/print?preview=true"
          target="_blank"
          rel="noopener"
          className={`${quiet} mt-3`}
        >
          <Printer size={14} /> Open the print layout
        </a>
      </div>
    </div>
  );
}

// ── Sections ───────────────────────────────────────────────────────────────

function SectionsTab({ draft, edit }: { draft: PortfolioData; edit: EditFn }) {
  const name = (k: string) =>
    PORTFOLIO_SECTIONS.find((s) => s.key === k)?.label ?? k;
  return (
    <div className="max-w-xl">
      <h2 className="font-display text-3xl">Sections</h2>
      <p className="mt-1 text-sm text-ink/65">
        The order of the page after the cover, and which parts show. A section
        with nothing in it stays hidden whatever is set here.
      </p>
      <ol className="mt-6 space-y-2">
        {draft.sections.map((s, i) => (
          <li
            key={s.key}
            className={`flex items-center gap-3 border border-ink/10 bg-paper p-2.5 ${s.on ? "" : "opacity-60"}`}
          >
            <div className="flex flex-col">
              <button
                type="button"
                className={iconBtn}
                disabled={i === 0}
                aria-label={`Move ${name(s.key)} up`}
                onClick={() =>
                  edit((d) => ({ ...d, sections: move(d.sections, i, -1) }))
                }
              >
                <ArrowUp size={14} />
              </button>
              <button
                type="button"
                className={iconBtn}
                disabled={i === draft.sections.length - 1}
                aria-label={`Move ${name(s.key)} down`}
                onClick={() =>
                  edit((d) => ({ ...d, sections: move(d.sections, i, 1) }))
                }
              >
                <ArrowDown size={14} />
              </button>
            </div>
            <span className="flex-1">{name(s.key)}</span>
            <button
              type="button"
              aria-pressed={s.on}
              onClick={() =>
                edit((d) => ({
                  ...d,
                  sections: d.sections.map((x, k) =>
                    k === i ? { ...x, on: !x.on } : x,
                  ),
                }))
              }
              className={quiet}
            >
              {s.on ? <Eye size={14} /> : <EyeOff size={14} />}{" "}
              {s.on ? "Shown" : "Hidden"}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
