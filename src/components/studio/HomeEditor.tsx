import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Monitor,
  Smartphone,
  Tablet,
  X,
} from "lucide-react";
import { sized } from "@/lib/images";
import type { Artwork } from "@/lib/gallery-data";
import {
  HOME_SECTIONS,
  homeSectionOrder,
  updateSiteSettings,
  type HomeSectionKey,
  type SiteSettings,
} from "@/lib/data/site-settings";
import { listMediaLibrary, type MediaFile } from "@/lib/data/media-library";

/**
 * Studio → Home page.
 *
 * Everything on the front page that changes from month to month, without
 * touching code: which sections show and in what order, the piece the page
 * opens on, its headline and paragraph in both languages, and the "Selected
 * works" wall. Saved into the same settings store as the contact details.
 *
 * The preview shows the live page at phone, tablet and desktop widths — it
 * reflects what is saved, so save first, then look.
 */
const MAX_SELECTED = 7;

export function HomePagePanel({
  initial,
  artworks,
}: {
  initial: SiteSettings;
  artworks: Artwork[];
}) {
  const savedOrder = homeSectionOrder(initial.home_sections);
  const [rows, setRows] = useState(() => [
    ...savedOrder.map((key) => ({ key, visible: true })),
    ...HOME_SECTIONS.filter((s) => !savedOrder.includes(s.key)).map((s) => ({
      key: s.key as HomeSectionKey,
      visible: false,
    })),
  ]);
  const [heroId, setHeroId] = useState(initial.home_hero_id || "");
  const [text, setText] = useState({
    home_hero_title: initial.home_hero_title || "",
    home_hero_text: initial.home_hero_text || "",
    home_hero_title_sw: initial.home_hero_title_sw || "",
    home_hero_text_sw: initial.home_hero_text_sw || "",
  });
  const [selected, setSelected] = useState<string[]>(() =>
    (initial.home_selected_ids || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  );
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<"" | "saved" | "error">("");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<0 | 390 | 820 | 1280>(0);
  const [previewKey, setPreviewKey] = useState(0);

  const label = (key: HomeSectionKey) =>
    HOME_SECTIONS.find((s) => s.key === key)?.label ?? key;
  const sizedWorks = useMemo(
    () =>
      artworks.filter((a) => a.category !== "mural" && a.widthCm && a.heightCm),
    [artworks],
  );

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= rows.length) return;
    setRows((r) => {
      const next = [...r];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
    setStatus("");
  };
  const toggle = (i: number) => {
    setRows((r) =>
      r.map((x, k) => (k === i ? { ...x, visible: !x.visible } : x)),
    );
    setStatus("");
  };
  const pick = (id: string) => {
    setSelected((s) =>
      s.includes(id)
        ? s.filter((x) => x !== id)
        : s.length >= MAX_SELECTED
          ? s
          : [...s, id],
    );
    setStatus("");
  };

  async function save() {
    setBusy(true);
    setStatus("");
    setError("");
    try {
      const visible = rows.filter((r) => r.visible).map((r) => r.key);
      await updateSiteSettings({
        data: {
          home_sections: visible.length ? visible.join(",") : "none",
          home_hero_id: heroId,
          home_selected_ids: selected.join(","),
          ...text,
        },
      });
      setStatus("saved");
      setPreviewKey((k) => k + 1);
    } catch (e) {
      setStatus("error");
      setError(e instanceof Error ? e.message : "Couldn't save.");
    } finally {
      setBusy(false);
    }
  }

  const input =
    "w-full border-b border-ink/25 bg-transparent py-2 text-sm text-ink placeholder:text-ink/60 focus:border-ink focus:outline-none";

  return (
    <section id="home-editor" className="mt-16 border-t border-ink/15 pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl text-ink">Home page</h2>
          <p className="mt-1 max-w-2xl text-sm text-ink/70">
            The opening piece and words, which sections show and in what order,
            and the Selected works wall. Changes go live when you save.
          </p>
        </div>
        <a
          href="/"
          target="_blank"
          rel="noopener"
          className="inline-flex items-center gap-1.5 text-sm text-ink/80 hover:text-ink"
        >
          Open the home page <ExternalLink size={14} />
        </a>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-2">
        {/* Opening */}
        <div className="space-y-5">
          <h3 className="text-sm font-semibold text-ink">Opening</h3>
          <label className="block">
            <span className="text-xs text-ink/70">
              The piece the page opens on
            </span>
            <div className="mt-2 flex items-center gap-3">
              <span className="flex h-20 w-16 shrink-0 items-center justify-center bg-paper">
                {heroId && artworks.find((a) => a.id === heroId) ? (
                  <img
                    src={sized(
                      artworks.find((a) => a.id === heroId)!.image,
                      160,
                    )}
                    alt=""
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <span className="px-1 text-center text-[10px] leading-tight text-ink/70">
                    Silenced
                  </span>
                )}
              </span>
              <select
                value={heroId}
                onChange={(e) => {
                  setHeroId(e.target.value);
                  setStatus("");
                }}
                className={input}
              >
                <option value="">
                  Silenced (default — loads fastest, includes the close-up)
                </option>
                {artworks.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title}
                  </option>
                ))}
              </select>
            </div>
          </label>
          {(
            [
              [
                "home_hero_title",
                "Headline (English)",
                "Drawn and painted by hand in Arusha.",
              ],
              [
                "home_hero_text",
                "Paragraph (English)",
                "I'm Miller S.K. Most of my work is charcoal and acrylic…",
              ],
              [
                "home_hero_title_sw",
                "Headline (Kiswahili)",
                "Imechorwa na kupakwa rangi kwa mkono, Arusha.",
              ],
              [
                "home_hero_text_sw",
                "Paragraph (Kiswahili)",
                "Mimi ni Miller S.K. …",
              ],
            ] as const
          ).map(([key, name, placeholder]) => (
            <label key={key} className="block">
              <span className="flex justify-between text-xs text-ink/70">
                {name}
                <span>{text[key].length}/500</span>
              </span>
              {key.includes("text") ? (
                <textarea
                  rows={3}
                  maxLength={500}
                  value={text[key]}
                  placeholder={`Leave empty for the default: ${placeholder}`}
                  onChange={(e) => {
                    setText((x) => ({ ...x, [key]: e.target.value }));
                    setStatus("");
                  }}
                  className={`${input} resize-y`}
                />
              ) : (
                <input
                  maxLength={500}
                  value={text[key]}
                  placeholder={`Leave empty for the default: ${placeholder}`}
                  onChange={(e) => {
                    setText((x) => ({ ...x, [key]: e.target.value }));
                    setStatus("");
                  }}
                  className={input}
                />
              )}
            </label>
          ))}
        </div>

        {/* Sections */}
        <div>
          <h3 className="text-sm font-semibold text-ink">
            Sections below the opening
          </h3>
          <ol className="mt-3 divide-y divide-ink/10 border-y border-ink/10">
            {rows.map((r, i) => (
              <li
                key={r.key}
                className={`flex items-center gap-3 py-2.5 ${r.visible ? "" : "opacity-55"}`}
              >
                <span className="w-6 text-right text-xs tabular-nums text-ink/70">
                  {i + 1}
                </span>
                <span className="flex-1 text-sm text-ink">{label(r.key)}</span>
                <button
                  type="button"
                  onClick={() => toggle(i)}
                  aria-pressed={r.visible}
                  aria-label={
                    r.visible ? `Hide ${label(r.key)}` : `Show ${label(r.key)}`
                  }
                  className="p-1.5 text-ink/70 hover:text-ink"
                >
                  {r.visible ? <Eye size={16} /> : <EyeOff size={16} />}
                </button>
                <button
                  type="button"
                  onClick={() => move(i, -1)}
                  disabled={i === 0}
                  aria-label={`Move ${label(r.key)} up`}
                  className="p-1.5 text-ink/70 hover:text-ink disabled:opacity-30"
                >
                  <ArrowUp size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => move(i, 1)}
                  disabled={i === rows.length - 1}
                  aria-label={`Move ${label(r.key)} down`}
                  className="p-1.5 text-ink/70 hover:text-ink disabled:opacity-30"
                >
                  <ArrowDown size={16} />
                </button>
              </li>
            ))}
          </ol>
          <p className="mt-2 text-xs text-ink/70">
            "Up close" only appears when the page opens on Silenced — it uses
            that drawing's detail.
          </p>
        </div>
      </div>

      {/* Selected works */}
      <div className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h3 className="text-sm font-semibold text-ink">
            Selected works{" "}
            <span className="font-normal text-ink/70">
              — tap up to {MAX_SELECTED}, in the order they should hang
            </span>
          </h3>
          {selected.length > 0 && (
            <button
              type="button"
              onClick={() => setSelected([])}
              className="text-xs text-ink/70 underline underline-offset-2 hover:text-ink"
            >
              Clear — choose automatically (for sale first, then featured)
            </button>
          )}
        </div>
        <ul className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-9">
          {sizedWorks.map((a) => {
            const n = selected.indexOf(a.id);
            return (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => pick(a.id)}
                  aria-pressed={n >= 0}
                  title={a.title}
                  className={`relative flex aspect-square w-full items-center justify-center bg-paper p-1 ${n >= 0 ? "outline outline-2 outline-gold" : "opacity-80 hover:opacity-100"}`}
                >
                  <img
                    src={sized(a.image, 160)}
                    alt={a.title}
                    className="h-full w-full object-contain"
                  />
                  {n >= 0 && (
                    <span className="absolute left-1 top-1 bg-gold px-1.5 text-xs text-on-gold">
                      {n + 1}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-xs text-ink/70">
          Only pieces with a recorded size are listed — the wall is drawn to
          scale.
        </p>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-4">
        <button
          onClick={save}
          disabled={busy}
          className="inline-flex items-center gap-2 bg-gold px-6 py-2.5 text-sm font-medium text-on-gold disabled:opacity-50"
        >
          {busy ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Check size={14} />
          )}{" "}
          Save home page
        </button>
        {status === "saved" && (
          <span className="text-sm text-ink">Saved — it's live.</span>
        )}
        {status === "error" && (
          <span role="alert" className="text-sm text-gold">
            {error}
          </span>
        )}
        <span className="ml-auto flex items-center gap-1 text-sm text-ink/70">
          Preview:
          {([390, 820, 1280] as const).map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setPreview(preview === w ? 0 : w)}
              aria-pressed={preview === w}
              className={`p-1.5 ${preview === w ? "text-ink" : "hover:text-ink"}`}
              aria-label={
                w === 390 ? "Phone" : w === 820 ? "Tablet" : "Desktop"
              }
            >
              {w === 390 ? (
                <Smartphone size={16} />
              ) : w === 820 ? (
                <Tablet size={16} />
              ) : (
                <Monitor size={16} />
              )}
            </button>
          ))}
        </span>
      </div>
      {preview > 0 && (
        <DevicePreview
          key={previewKey}
          width={preview}
          onClose={() => setPreview(0)}
        />
      )}
    </section>
  );
}

/** The live home page in a frame at a device width, scaled to fit. */
function DevicePreview({
  width,
  onClose,
}: {
  width: number;
  onClose: () => void;
}) {
  const [box, setBox] = useState(900);
  useEffect(() => {
    const r = () => setBox(Math.min(window.innerWidth - 48, 1100));
    r();
    window.addEventListener("resize", r);
    return () => window.removeEventListener("resize", r);
  }, []);
  const scale = Math.min(1, box / width);
  const height = 760;
  return (
    <div className="mt-6 border border-ink/15 bg-paper p-3">
      <div className="mb-2 flex items-center justify-between text-xs text-ink/70">
        <span>{width}px wide · showing what is saved</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close preview"
          className="p-1 hover:text-ink"
        >
          <X size={14} />
        </button>
      </div>
      <div
        className="mx-auto overflow-hidden bg-canvas"
        style={{ width: width * scale, height: height * scale }}
      >
        <iframe
          title={`Home page at ${width}px`}
          src="/"
          style={{
            width,
            height,
            transform: `scale(${scale})`,
            transformOrigin: "0 0",
            border: 0,
          }}
        />
      </div>
    </div>
  );
}

/**
 * Studio → Media library. Every file in storage with what uses it, so unused
 * uploads can be found and put to work (by attaching them to an artwork or a
 * department). Read-only — nothing here deletes a file.
 */
export function MediaLibraryPanel() {
  const [files, setFiles] = useState<MediaFile[] | null>(null);
  const [filter, setFilter] = useState<"all" | "used" | "unused">("all");
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);

  async function load() {
    setError("");
    try {
      setFiles(await listMediaLibrary());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't read storage.");
    }
  }
  useEffect(() => {
    if (open && !files) void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const shown = (files ?? []).filter((f) =>
    filter === "all"
      ? true
      : filter === "used"
        ? f.usedBy.length > 0
        : f.usedBy.length === 0,
  );
  const unused = (files ?? []).filter((f) => f.usedBy.length === 0).length;
  const viewable = (f: MediaFile) =>
    /image\/(jpeg|png|webp|gif|avif)/.test(f.mime);

  return (
    <section id="media-library" className="mt-16 border-t border-ink/15 pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl text-ink">Media library</h2>
          <p className="mt-1 max-w-2xl text-sm text-ink/70">
            Every photo in storage and where it's used. Files nothing uses are
            kept, never deleted — attach them to an artwork or a department when
            you're ready.
          </p>
        </div>
        {!open && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="border border-ink/30 px-4 py-2 text-sm hover:border-ink"
          >
            Open the library
          </button>
        )}
      </div>
      {open && (
        <>
          {error && (
            <p role="alert" className="mt-4 text-sm text-gold">
              {error}
            </p>
          )}
          {!files && !error && (
            <p className="mt-4 inline-flex items-center gap-2 text-sm text-ink/70">
              <Loader2 size={14} className="animate-spin" /> Reading storage…
            </p>
          )}
          {files && (
            <>
              <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
                {(
                  [
                    ["all", `All (${files.length})`],
                    ["used", `In use (${files.length - unused})`],
                    ["unused", `Not used yet (${unused})`],
                  ] as const
                ).map(([k, l]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setFilter(k)}
                    aria-pressed={filter === k}
                    className={`border px-3 py-1.5 ${filter === k ? "border-ink bg-ink text-canvas" : "border-ink/25 hover:border-ink"}`}
                  >
                    {l}
                  </button>
                ))}
              </div>
              <ul className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {shown.map((f) => (
                  <li key={f.path} className="text-xs">
                    <a
                      href={f.url}
                      target="_blank"
                      rel="noopener"
                      className="flex aspect-square items-center justify-center bg-paper p-1"
                      title={f.path}
                    >
                      {viewable(f) ? (
                        <img
                          src={sized(f.url, 240)}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <span className="px-2 text-center text-ink/70">
                          {f.mime.split("/")[1]?.toUpperCase() || "FILE"} —
                          browsers can't preview this format; open to download
                        </span>
                      )}
                    </a>
                    <p className="mt-1.5 truncate text-ink/80" title={f.path}>
                      {f.path.split("/").pop()}
                    </p>
                    <p className="text-ink/70">
                      {f.uploaded} ·{" "}
                      {f.sizeKb >= 1024
                        ? `${(f.sizeKb / 1024).toFixed(1)} MB`
                        : `${f.sizeKb} KB`}
                    </p>
                    <p className={f.usedBy.length ? "text-ink" : "text-gold"}>
                      {f.usedBy.length
                        ? f.usedBy.join(" · ")
                        : "Not used on the site"}
                    </p>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </section>
  );
}
