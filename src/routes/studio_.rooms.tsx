import {
  IMAGE_ACCEPT,
  prepareImage,
  uploadErrorText,
} from "@/lib/image-prep";
import { dropRing, useImageDrop } from "@/components/ImageDrop";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  ExternalLink,
  ImagePlus,
  Link2,
  Loader2,
  Lock,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { checkAdminSession } from "@/lib/data/admin-auth";
import { listArtworks } from "@/lib/data/artworks";
import { listClientNames } from "@/lib/data/crm";
import {
  addRoomArtworks,
  addRoomPrivatePiece,
  createRoomLink,
  deleteRoom,
  getRoomDetail,
  listRooms,
  removeRoomItem,
  reorderRoomItems,
  revokeRoomLink,
  ROOM_KINDS,
  saveRoom,
  setRoomMembers,
  updateRoomItem,
  type RoomDetail,
  type RoomInput,
} from "@/lib/data/portal-studio";
import { primaryBtn, StudioBar, useCachedLoad } from "@/components/studio/Crm";
import { CURRENCIES } from "@/lib/currency";

/**
 * Studio → Viewing rooms.
 *
 * Private collections for chosen people: unreleased previews, private
 * exhibitions, commission presentations. A room opens to client accounts
 * the studio adds, or to an invitation link that also needs its own access
 * code. Rooms can be drafts, open between two dates, or closed; links
 * expire, can be limited in uses and withdrawn at any time. Every view,
 * unlock and wrong code is recorded below the room.
 */
export const Route = createFileRoute("/studio_/rooms")({
  validateSearch: z.object({ open: z.string().max(60).optional() }),
  loader: async () => {
    const { isAdmin } = await checkAdminSession();
    if (!isAdmin)
      return { isAdmin: false as const, artworks: [] as ArtworkPick[] };
    const rows = await listArtworks();
    return {
      isAdmin: true as const,
      artworks: rows.map((r) => ({
        id: r.id,
        title: r.title.trim(),
        image: r.image_path,
        year: r.year,
      })),
    };
  },
  head: () => ({
    meta: [
      { title: "Viewing rooms — MillerArtz Studio" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: RoomsPage,
});

interface ArtworkPick {
  id: string;
  title: string;
  image: string;
  year: number;
}

const field =
  "w-full border-b border-ink/30 bg-transparent py-2 text-sm text-ink placeholder:text-ink/60 focus:border-ink focus:outline-none";
const chip = (on: boolean) =>
  `border px-3 py-1.5 text-sm transition-colors ${on ? "border-ink bg-ink text-canvas" : "border-ink/25 text-ink/85 hover:border-ink"}`;
const quiet =
  "inline-flex items-center gap-1.5 border border-ink/25 px-3 py-1.5 text-sm hover:border-ink disabled:opacity-50";
const when = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";
/** ISO → the value a datetime-local input expects, in local time. */
const toLocalInput = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const STATUS_LABEL = {
  draft: "Draft",
  open: "Open",
  closed: "Closed",
} as const;

const ACTION_LABEL: Record<string, string> = {
  room_viewed: "opened the room",
  room_unlocked: "unlocked it with a link and code",
  room_code_failed: "entered a wrong code",
  room_enquiry: "asked about a work",
  room_created: "Room created",
  room_saved: "Room details saved",
  room_members_set: "Accounts updated",
  room_link_created: "Invitation link made",
  room_link_revoked: "Invitation link withdrawn",
};

function RoomsPage() {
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
  return <Rooms artworks={artworks} />;
}

function Rooms({ artworks }: { artworks: ArtworkPick[] }) {
  const search = Route.useSearch();
  const { data, error, refresh } = useCachedLoad("studio:rooms", () =>
    listRooms(),
  );
  const [selected, setSelected] = useState<string | null>(search.open ?? null);
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [createError, setCreateError] = useState("");

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setCreateError("");
    try {
      const { id } = await saveRoom({
        data: { title: newTitle, status: "draft" },
      });
      setNewTitle("");
      setCreating(false);
      await refresh();
      setSelected(id);
    } catch (err) {
      setCreateError(
        err instanceof Error ? err.message : "Couldn't create the room.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <StudioBar current="rooms" />
      <main className="mx-auto max-w-[90rem] px-4 pb-16 pt-8 md:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-5xl text-ink">Viewing rooms</h1>
            <p className="mt-2 max-w-2xl text-sm text-ink/75">
              Private collections for the people you choose — unreleased works,
              private exhibitions, commission presentations. Never listed on the
              site or in search engines.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCreating(true)}
            className={primaryBtn}
          >
            <Plus size={15} /> New room
          </button>
        </div>

        {creating && (
          <form
            onSubmit={create}
            className="mt-6 flex max-w-xl flex-wrap items-end gap-3 bg-paper p-4"
          >
            <label className="min-w-0 flex-1">
              <span className="text-xs text-ink/70">Room title</span>
              <input
                autoFocus
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. New paintings — preview for collectors"
                className={field}
              />
            </label>
            <button
              type="submit"
              disabled={busy || !newTitle.trim()}
              className={primaryBtn}
            >
              {busy ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Check size={14} />
              )}{" "}
              Create
            </button>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="text-sm text-ink/75 hover:text-ink"
            >
              Cancel
            </button>
            {createError && (
              <p role="alert" className="w-full text-sm text-gold">
                {createError}
              </p>
            )}
          </form>
        )}

        {error && (
          <p role="alert" className="mt-4 text-sm text-gold">
            {error}
          </p>
        )}
        {!data && !error && (
          <p className="mt-8 inline-flex items-center gap-2 text-sm text-ink/70">
            <Loader2 size={14} className="animate-spin" /> Loading…
          </p>
        )}

        {data && (
          <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
            <div>
              {data.length === 0 ? (
                <p className="text-sm text-ink/70">
                  No rooms yet. Make one, add works, then invite people.
                </p>
              ) : (
                <ul className="divide-y divide-ink/10 border-y border-ink/10">
                  {data.map((r) => (
                    <li key={r.id}>
                      <button
                        type="button"
                        onClick={() => setSelected(r.id)}
                        aria-current={selected === r.id ? "true" : undefined}
                        className={`block w-full px-2 py-3 text-left ${selected === r.id ? "bg-paper" : "hover:bg-paper/60"}`}
                      >
                        <span className="flex items-baseline justify-between gap-3">
                          <span className="text-[15px] text-ink">
                            {r.title}
                          </span>
                          <span
                            className={`text-xs ${r.status === "open" ? "text-gold" : "text-ink/60"}`}
                          >
                            {STATUS_LABEL[r.status]}
                          </span>
                        </span>
                        <span className="block text-xs text-ink/70">
                          {ROOM_KINDS.find((k) => k.key === r.kind)?.label} ·{" "}
                          {r.items} works · {r.members} accounts ·{" "}
                          {r.activeLinks} live links · {r.views} views
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="min-w-0">
              {selected ? (
                <RoomEditor
                  key={selected}
                  roomId={selected}
                  artworks={artworks}
                  onChanged={() => void refresh()}
                  onDeleted={() => {
                    setSelected(null);
                    void refresh();
                  }}
                />
              ) : (
                <p className="text-sm text-ink/70">Choose a room to edit it.</p>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function RoomEditor({
  roomId,
  artworks,
  onChanged,
  onDeleted,
}: {
  roomId: string;
  artworks: ArtworkPick[];
  onChanged: () => void;
  onDeleted: () => void;
}) {
  const [d, setD] = useState<RoomDetail | null>(null);
  const [draft, setDraft] = useState<RoomInput | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [saved, setSaved] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const next = await getRoomDetail({ data: roomId });
      setD(next);
      if (next)
        setDraft({
          id: next.room.id,
          title: next.room.title,
          intro: next.room.intro,
          kind: next.room.kind,
          status: next.room.status,
          opens_at: toLocalInput(next.room.opens_at),
          closes_at: toLocalInput(next.room.closes_at),
          show_prices: next.room.show_prices,
        });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load the room.");
    }
  }, [roomId]);
  useEffect(() => {
    void load();
  }, [load]);

  async function run(key: string, fn: () => Promise<unknown>) {
    setBusy(key);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy("");
    }
  }

  if (error && !d)
    return (
      <p role="alert" className="text-sm text-gold">
        {error}
      </p>
    );
  if (!d || !draft)
    return (
      <p className="inline-flex items-center gap-2 text-sm text-ink/70">
        <Loader2 size={14} className="animate-spin" /> Loading…
      </p>
    );

  const save = () =>
    run("save", async () => {
      setSaved(false);
      await saveRoom({
        data: {
          ...draft,
          // datetime-local is local time; send it as an absolute time.
          opens_at: draft.opens_at
            ? new Date(draft.opens_at).toISOString()
            : null,
          closes_at: draft.closes_at
            ? new Date(draft.closes_at).toISOString()
            : null,
        },
      });
      setSaved(true);
      onChanged();
      await load();
    });

  const set = (patch: Partial<RoomInput>) => {
    setDraft({ ...draft, ...patch });
    setSaved(false);
  };

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h2 className="font-display text-4xl text-ink">{d.room.title}</h2>
        <a
          href={`/rooms/${d.room.id}`}
          target="_blank"
          rel="noopener"
          className={quiet}
        >
          Preview the room <ExternalLink size={13} />
        </a>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-gold">
          {error}
        </p>
      )}

      <section className="mt-6 space-y-4">
        <label className="block">
          <span className="text-xs text-ink/70">Title</span>
          <input
            value={draft.title}
            onChange={(e) => set({ title: e.target.value })}
            className={field}
          />
        </label>
        <label className="block">
          <span className="text-xs text-ink/70">
            Welcome note (shown at the top of the room)
          </span>
          <textarea
            rows={3}
            value={draft.intro ?? ""}
            onChange={(e) => set({ intro: e.target.value })}
            className={`${field} resize-y`}
          />
        </label>
        <div>
          <span className="text-xs text-ink/70">Kind of room</span>
          <div className="mt-1 flex flex-wrap gap-2">
            {ROOM_KINDS.map((k) => (
              <button
                key={k.key}
                type="button"
                aria-pressed={draft.kind === k.key}
                onClick={() => set({ kind: k.key })}
                className={chip(draft.kind === k.key)}
              >
                {k.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="text-xs text-ink/70">Status</span>
          <div className="mt-1 flex flex-wrap gap-2">
            {(["draft", "open", "closed"] as const).map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={draft.status === s}
                onClick={() => set({ status: s })}
                className={chip(draft.status === s)}
              >
                {STATUS_LABEL[s]}
              </button>
            ))}
          </div>
          <p className="mt-1 text-xs text-ink/65">
            Only an open room can be seen, and only between the dates below if
            you set them.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs text-ink/70">Opens (optional)</span>
            <input
              type="datetime-local"
              value={draft.opens_at ?? ""}
              onChange={(e) => set({ opens_at: e.target.value })}
              className={field}
            />
          </label>
          <label className="block">
            <span className="text-xs text-ink/70">Closes (optional)</span>
            <input
              type="datetime-local"
              value={draft.closes_at ?? ""}
              onChange={(e) => set({ closes_at: e.target.value })}
              className={field}
            />
          </label>
        </div>
        <label className="flex items-center gap-2 text-sm text-ink/85">
          <input
            type="checkbox"
            checked={draft.show_prices !== false}
            onChange={(e) => set({ show_prices: e.target.checked })}
            className="h-4 w-4 accent-[var(--color-gold)]"
          />
          Show prices in this room
        </label>
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={save}
            disabled={busy === "save"}
            className={primaryBtn}
          >
            {busy === "save" ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Check size={14} />
            )}{" "}
            Save room
          </button>
          {saved && <span className="text-sm">Saved.</span>}
        </div>
      </section>

      <Works d={d} artworks={artworks} reload={load} onChanged={onChanged} />
      <Members d={d} reload={load} onChanged={onChanged} />
      <Links d={d} reload={load} onChanged={onChanged} />

      <section className="mt-10 border-t border-ink/15 pt-6">
        <h3 className="font-display text-2xl text-ink">Activity</h3>
        {d.activity.length === 0 ? (
          <p className="mt-2 text-sm text-ink/70">Nothing yet.</p>
        ) : (
          <ul className="mt-3 max-h-72 space-y-1 overflow-y-auto text-sm">
            {d.activity.map((a) => (
              <li key={a.id} className="text-ink/85">
                <span className="text-ink/60">{when(a.created_at)}</span> ·{" "}
                {a.actor === "studio"
                  ? (ACTION_LABEL[a.action] ?? a.action)
                  : `${a.client || (a.actor === "guest" ? "A guest with a link" : "Someone")} ${ACTION_LABEL[a.action] ?? a.action}`}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10 border-t border-ink/15 pt-6">
        <button
          type="button"
          disabled={busy === "delete"}
          onClick={() =>
            run("delete", async () => {
              if (
                !window.confirm(
                  `Delete "${d.room.title}"? Its links stop working and its private photos are removed. Works from the archive are not affected.`,
                )
              )
                return;
              await deleteRoom({ data: d.room.id });
              onDeleted();
            })
          }
          className="inline-flex items-center gap-1.5 text-sm text-ink/70 hover:text-gold"
        >
          <Trash2 size={14} /> Delete this room
        </button>
      </section>
    </div>
  );
}

function Works({
  d,
  artworks,
  reload,
  onChanged,
}: {
  d: RoomDetail;
  artworks: ArtworkPick[];
  reload: () => Promise<void>;
  onChanged: () => void;
}) {
  const [mode, setMode] = useState<"" | "archive" | "private">("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  async function move(index: number, dir: -1 | 1) {
    const next = [...d.items];
    const t = index + dir;
    if (t < 0 || t >= next.length) return;
    [next[index], next[t]] = [next[t], next[index]];
    setBusy("order");
    try {
      await reorderRoomItems({
        data: { roomId: d.room.id, ids: next.map((i) => i.id) },
      });
      await reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't reorder.");
    } finally {
      setBusy("");
    }
  }

  return (
    <section className="mt-10 border-t border-ink/15 pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-display text-2xl text-ink">Works in the room</h3>
        <div className="flex gap-2">
          <button
            type="button"
            className={chip(mode === "archive")}
            onClick={() => setMode(mode === "archive" ? "" : "archive")}
          >
            Add from the archive
          </button>
          <button
            type="button"
            className={chip(mode === "private")}
            onClick={() => setMode(mode === "private" ? "" : "private")}
          >
            <Lock size={13} className="mr-1 inline" /> Add an unreleased work
          </button>
        </div>
      </div>
      {mode === "archive" && (
        <ArchivePicker
          artworks={artworks}
          already={
            new Set(
              d.items
                .map((i) => i.artwork_id)
                .filter((x): x is string => Boolean(x)),
            )
          }
          onAdd={async (ids) => {
            await addRoomArtworks({
              data: { roomId: d.room.id, artworkIds: ids },
            });
            setMode("");
            onChanged();
            await reload();
          }}
        />
      )}
      {mode === "private" && (
        <PrivatePieceForm
          roomId={d.room.id}
          onAdded={async () => {
            setMode("");
            onChanged();
            await reload();
          }}
        />
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-gold">
          {error}
        </p>
      )}
      {d.items.length === 0 ? (
        <p className="mt-3 text-sm text-ink/70">No works yet.</p>
      ) : (
        <ul className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
          {d.items.map((it, i) => (
            <li key={it.id} className="flex gap-3 py-3">
              {it.image ? (
                <img
                  src={it.image}
                  alt=""
                  className="h-16 w-16 shrink-0 object-cover"
                  loading="lazy"
                />
              ) : (
                <span className="h-16 w-16 shrink-0 bg-paper" />
              )}
              <div className="min-w-0 flex-1 text-sm">
                <p className="text-ink">
                  <em className="font-display text-base">{it.title}</em>
                  {it.year ? `, ${it.year}` : ""}{" "}
                  {it.private && (
                    <span className="ml-1 text-xs text-gold">
                      unreleased · private photo
                    </span>
                  )}
                </p>
                <ItemNote item={it} onSaved={reload} />
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <div className="flex gap-1">
                  <button
                    type="button"
                    aria-label="Move up"
                    disabled={i === 0 || busy === "order"}
                    onClick={() => move(i, -1)}
                    className="p-1 text-ink/70 hover:text-ink disabled:opacity-30"
                  >
                    <ArrowUp size={15} />
                  </button>
                  <button
                    type="button"
                    aria-label="Move down"
                    disabled={i === d.items.length - 1 || busy === "order"}
                    onClick={() => move(i, 1)}
                    className="p-1 text-ink/70 hover:text-ink disabled:opacity-30"
                  >
                    <ArrowDown size={15} />
                  </button>
                  <button
                    type="button"
                    aria-label="Remove from the room"
                    onClick={async () => {
                      if (
                        !window.confirm(`Remove "${it.title}" from this room?`)
                      )
                        return;
                      try {
                        await removeRoomItem({ data: it.id });
                        onChanged();
                        await reload();
                      } catch (e) {
                        setError(
                          e instanceof Error ? e.message : "Couldn't remove.",
                        );
                      }
                    }}
                    className="p-1 text-ink/70 hover:text-gold"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ItemNote({
  item,
  onSaved,
}: {
  item: RoomDetail["items"][number];
  onSaved: () => Promise<void>;
}) {
  const [note, setNote] = useState(item.note);
  const [state, setState] = useState<"" | "saving" | "saved">("");
  const dirty = note !== item.note;
  return (
    <div className="mt-1 flex items-end gap-2">
      <input
        value={note}
        onChange={(e) => {
          setNote(e.target.value);
          setState("");
        }}
        placeholder="A note for viewers (optional)"
        aria-label={`Note for ${item.title}`}
        className={`${field} py-1 text-xs`}
      />
      {(dirty || state) && (
        <button
          type="button"
          className="shrink-0 text-xs underline underline-offset-2"
          disabled={state === "saving"}
          onClick={async () => {
            setState("saving");
            await updateRoomItem({ data: { id: item.id, note } });
            setState("saved");
            await onSaved();
          }}
        >
          {state === "saving"
            ? "Saving…"
            : state === "saved" && !dirty
              ? "Saved"
              : "Save note"}
        </button>
      )}
    </div>
  );
}

function ArchivePicker({
  artworks,
  already,
  onAdd,
}: {
  artworks: ArtworkPick[];
  already: Set<string>;
  onAdd: (ids: string[]) => Promise<void>;
}) {
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return artworks
      .filter(
        (a) => !already.has(a.id) && (!s || a.title.toLowerCase().includes(s)),
      )
      .slice(0, 60);
  }, [artworks, already, q]);
  return (
    <div className="mt-4 bg-paper p-4">
      <label className="relative block">
        <Search
          size={14}
          className="absolute left-0 top-1/2 -translate-y-1/2 text-ink/60"
        />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Find a work"
          aria-label="Find a work"
          className={`${field} pl-6`}
        />
      </label>
      <ul className="mt-3 grid max-h-80 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4 md:grid-cols-6">
        {list.map((a) => {
          const on = picked.includes(a.id);
          return (
            <li key={a.id}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() =>
                  setPicked(
                    on ? picked.filter((x) => x !== a.id) : [...picked, a.id],
                  )
                }
                className={`relative block w-full text-left ${on ? "ring-2 ring-gold" : ""}`}
              >
                <img
                  src={a.image}
                  alt=""
                  className="aspect-square w-full object-cover"
                  loading="lazy"
                />
                {on && (
                  <span className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-gold text-on-gold">
                    <Check size={12} />
                  </span>
                )}
                <span className="mt-1 block truncate text-xs text-ink/85">
                  {a.title}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        disabled={!picked.length || busy}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            await onAdd(picked);
          } catch (e) {
            setError(e instanceof Error ? e.message : "Couldn't add.");
            setBusy(false);
          }
        }}
        className={`${primaryBtn} mt-3`}
      >
        {busy ? (
          <Loader2 size={14} className="animate-spin" />
        ) : (
          <Plus size={14} />
        )}{" "}
        Add {picked.length || ""} {picked.length === 1 ? "work" : "works"}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-gold">
          {error}
        </p>
      )}
    </div>
  );
}

function PrivatePieceForm({
  roomId,
  onAdded,
}: {
  roomId: string;
  onAdded: () => Promise<void>;
}) {
  const [f, setF] = useState({
    title: "",
    medium: "",
    year: String(new Date().getFullYear()),
    width: "",
    height: "",
    price: "",
    currency: "TZS",
    note: "",
  });
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  const [preparing, setPreparing] = useState(false);
  async function pick(raw: File | null | undefined) {
    if (!raw) return;
    setPreparing(true);
    setError("");
    try {
      setFile(await prepareImage(raw));
    } catch (e) {
      setError(uploadErrorText(e));
    } finally {
      setPreparing(false);
    }
  }
  const drop = useImageDrop((f) => void pick(f), { paste: true });
  useEffect(() => {
    if (!file) return setPreview("");
    const u = URL.createObjectURL(file);
    setPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return setError("Add a photo of the work.");
    setBusy(true);
    setError("");
    try {
      const fd = new FormData();
      fd.set("roomId", roomId);
      for (const [k, v] of Object.entries(f)) fd.set(k, v);
      fd.set("file", file);
      await addRoomPrivatePiece({ data: fd });
      await onAdded();
    } catch (err) {
      setError(uploadErrorText(err));
    } finally {
      setBusy(false);
    }
  }
  const input = (
    k: keyof typeof f,
    label: string,
    extra: React.InputHTMLAttributes<HTMLInputElement> = {},
  ) => (
    <label className="block">
      <span className="text-xs text-ink/70">{label}</span>
      <input
        value={f[k]}
        onChange={(e) => setF({ ...f, [k]: e.target.value })}
        className={field}
        {...extra}
      />
    </label>
  );
  return (
    <form onSubmit={submit} className="mt-4 bg-paper p-4">
      <p className="text-sm text-ink/75">
        For works not in the public archive. The photo is stored privately and
        only shown inside this room.
      </p>
      <div className="mt-3 flex flex-wrap gap-4">
        <button
          type="button"
          onClick={() => ref.current?.click()}
          {...drop.dropProps}
          className={`grid h-32 w-32 shrink-0 place-items-center overflow-hidden border border-dashed border-ink/40 text-ink/70 hover:border-ink ${dropRing(drop.dragging)}`}
          aria-label={file ? "Change photo" : "Add a photo"}
        >
          {preparing ? (
            <Loader2 size={20} className="animate-spin" />
          ) : preview ? (
            <img src={preview} alt="" className="h-full w-full object-cover" />
          ) : (
            <ImagePlus size={22} />
          )}
        </button>
        <input
          ref={ref}
          type="file"
          accept={IMAGE_ACCEPT}
          className="hidden"
          onChange={(e) => void pick(e.target.files?.[0])}
        />
        <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-2">
          {input("title", "Title")}
          {input("medium", "Medium", { placeholder: "Oil on canvas" })}
          {input("year", "Year", { inputMode: "numeric" })}
          <div className="grid grid-cols-2 gap-2">
            {input("width", "Width cm", { inputMode: "decimal" })}
            {input("height", "Height cm", { inputMode: "decimal" })}
          </div>
          {input("price", "Price (optional)", { inputMode: "decimal" })}
          <div>
            <span className="text-xs text-ink/70">Currency</span>
            <div className="mt-1 flex flex-wrap gap-1">
              {CURRENCIES.slice(0, 4).map((c) => (
                <button
                  key={c.code}
                  type="button"
                  aria-pressed={f.currency === c.code}
                  onClick={() => setF({ ...f, currency: c.code })}
                  className={chip(f.currency === c.code)}
                >
                  {c.code}
                </button>
              ))}
            </div>
          </div>
          <div className="sm:col-span-2">
            {input("note", "Note for viewers (optional)")}
          </div>
        </div>
      </div>
      <button
        type="submit"
        disabled={busy || !f.title.trim()}
        className={`${primaryBtn} mt-4`}
      >
        {busy ? (
          <Loader2 size={14} className="animate-spin" />
        ) : (
          <Plus size={14} />
        )}{" "}
        Add to the room
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-gold">
          {error}
        </p>
      )}
    </form>
  );
}

function Members({
  d,
  reload,
  onChanged,
}: {
  d: RoomDetail;
  reload: () => Promise<void>;
  onChanged: () => void;
}) {
  const [clients, setClients] = useState<{ id: string; name: string }[] | null>(
    null,
  );
  const [picked, setPicked] = useState<string[]>(d.members.map((m) => m.id));
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState("");
  useEffect(() => {
    listClientNames()
      .then(setClients)
      .catch(() => setClients([]));
  }, []);
  const dirty =
    picked.slice().sort().join() !==
    d.members
      .map((m) => m.id)
      .sort()
      .join();
  const list = (clients ?? []).filter(
    (c) => !q.trim() || c.name.toLowerCase().includes(q.trim().toLowerCase()),
  );
  return (
    <section className="mt-10 border-t border-ink/15 pt-6">
      <h3 className="font-display text-2xl text-ink">
        Client accounts with access
      </h3>
      <p className="mt-1 text-sm text-ink/70">
        They'll find the room on their account page while it's open. A client
        needs to have set up their account (Studio → Clients → Invite to an
        account).
      </p>
      {d.members.length > 0 && (
        <p className="mt-2 text-sm text-ink/85">
          {d.members.map((m, i) => (
            <span key={m.id}>
              {i > 0 && ", "}
              {m.name}
              {!m.hasAccount && (
                <span className="text-xs text-gold"> (no account yet)</span>
              )}
            </span>
          ))}
        </p>
      )}
      <label className="relative mt-3 block max-w-sm">
        <Search
          size={14}
          className="absolute left-0 top-1/2 -translate-y-1/2 text-ink/60"
        />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Find a client"
          aria-label="Find a client"
          className={`${field} pl-6`}
        />
      </label>
      {clients === null ? (
        <p className="mt-3 text-sm text-ink/70">Loading…</p>
      ) : (
        <div className="mt-3 flex max-h-48 flex-wrap gap-2 overflow-y-auto">
          {list.map((c) => {
            const on = picked.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={on}
                onClick={() =>
                  setPicked(
                    on ? picked.filter((x) => x !== c.id) : [...picked, c.id],
                  )
                }
                className={chip(on)}
              >
                {on && <Check size={12} className="mr-1 inline" />}
                {c.name}
              </button>
            );
          })}
          {list.length === 0 && (
            <p className="text-sm text-ink/70">No clients match.</p>
          )}
        </div>
      )}
      {(dirty || state) && (
        <div className="mt-3 flex items-center gap-3">
          <button
            type="button"
            disabled={busy || !dirty}
            onClick={async () => {
              setBusy(true);
              setState("");
              try {
                await setRoomMembers({
                  data: { roomId: d.room.id, clientIds: picked },
                });
                setState("Saved.");
                onChanged();
                await reload();
              } catch (e) {
                setState(e instanceof Error ? e.message : "Couldn't save.");
              } finally {
                setBusy(false);
              }
            }}
            className={primaryBtn}
          >
            {busy ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Check size={14} />
            )}{" "}
            Save access
          </button>
          {state && <span className="text-sm">{state}</span>}
        </div>
      )}
    </section>
  );
}

function Links({
  d,
  reload,
  onChanged,
}: {
  d: RoomDetail;
  reload: () => Promise<void>;
  onChanged: () => void;
}) {
  const [label, setLabel] = useState("");
  const [days, setDays] = useState(7);
  const [maxUses, setMaxUses] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [made, setMade] = useState<{
    url: string;
    code: string;
    expiresAt: string;
  } | null>(null);
  const [copied, setCopied] = useState("");

  async function make(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await createRoomLink({
        data: {
          roomId: d.room.id,
          label,
          days,
          maxUses: maxUses ? Number(maxUses) : null,
        },
      });
      setMade({
        url: `${window.location.origin}${r.path}`,
        code: r.code,
        expiresAt: r.expiresAt,
      });
      setLabel("");
      setMaxUses("");
      onChanged();
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't make the link.");
    } finally {
      setBusy(false);
    }
  }
  const copy = async (what: string, value: string) => {
    await navigator.clipboard.writeText(value).catch(() => undefined);
    setCopied(what);
  };
  const now = Date.now();

  return (
    <section className="mt-10 border-t border-ink/15 pt-6">
      <h3 className="font-display text-2xl text-ink">Invitation links</h3>
      <p className="mt-1 text-sm text-ink/70">
        For people without an account. Each link needs its own access code as
        well, so a forwarded link alone opens nothing. Send the link and the
        code separately — for example the link by email and the code on
        WhatsApp.
      </p>
      <form onSubmit={make} className="mt-4 space-y-3 bg-paper p-4">
        <label className="block max-w-md">
          <span className="text-xs text-ink/70">
            Who it's for (only you see this)
          </span>
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. Mr & Mrs Mollel"
            className={field}
          />
        </label>
        <div>
          <span className="text-xs text-ink/70">Expires after</span>
          <div className="mt-1 flex flex-wrap gap-2">
            {[1, 3, 7, 14, 30, 90].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={days === n}
                onClick={() => setDays(n)}
                className={chip(days === n)}
              >
                {n === 1 ? "1 day" : `${n} days`}
              </button>
            ))}
          </div>
        </div>
        <label className="block max-w-[12rem]">
          <span className="text-xs text-ink/70">
            Times it can be opened (blank = no limit)
          </span>
          <input
            value={maxUses}
            onChange={(e) => setMaxUses(e.target.value.replace(/\D/g, ""))}
            inputMode="numeric"
            className={field}
          />
        </label>
        <button type="submit" disabled={busy} className={primaryBtn}>
          {busy ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Link2 size={14} />
          )}{" "}
          Make an invitation link
        </button>
        {error && (
          <p role="alert" className="text-sm text-gold">
            {error}
          </p>
        )}
      </form>

      {made && (
        <div className="mt-4 border-l-2 border-gold bg-paper p-4 text-sm">
          <div className="flex items-start justify-between gap-3">
            <p className="font-medium text-ink">
              Copy these now — they can't be shown again.
            </p>
            <button
              type="button"
              aria-label="Hide"
              onClick={() => setMade(null)}
              className="text-ink/60 hover:text-ink"
            >
              <X size={16} />
            </button>
          </div>
          <p className="mt-1 text-ink/75">Expires {when(made.expiresAt)}.</p>
          <div className="mt-3 flex items-center gap-2">
            <input
              readOnly
              value={made.url}
              onFocus={(e) => e.currentTarget.select()}
              aria-label="Invitation link"
              className={`${field} font-mono text-xs`}
            />
            <button
              type="button"
              className={quiet}
              onClick={() => copy("url", made.url)}
            >
              {copied === "url" ? <Check size={14} /> : <Copy size={14} />} Link
            </button>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <span className="font-mono text-2xl tracking-[0.2em] text-ink">
              {made.code}
            </span>
            <button
              type="button"
              className={quiet}
              onClick={() => copy("code", made.code)}
            >
              {copied === "code" ? <Check size={14} /> : <Copy size={14} />}{" "}
              Code
            </button>
          </div>
        </div>
      )}

      {d.links.length > 0 && (
        <ul className="mt-4 divide-y divide-ink/10 border-y border-ink/10 text-sm">
          {d.links.map((l) => {
            const expired = Date.parse(l.expires_at) < now;
            const used = l.max_uses != null && l.uses >= l.max_uses;
            const live = !l.revoked_at && !expired;
            return (
              <li
                key={l.id}
                className="flex flex-wrap items-center justify-between gap-3 py-2.5"
              >
                <span>
                  <span className="text-ink">{l.label || "Untitled link"}</span>
                  <span className="block text-xs text-ink/65">
                    Made {when(l.created_at)} · opened {l.uses}
                    {l.max_uses != null ? ` of ${l.max_uses}` : ""} times ·{" "}
                    {l.revoked_at
                      ? `withdrawn ${when(l.revoked_at)}`
                      : expired
                        ? `expired ${when(l.expires_at)}`
                        : `expires ${when(l.expires_at)}`}
                    {used && live ? " · no uses left" : ""}
                  </span>
                </span>
                {live && (
                  <button
                    type="button"
                    className={quiet}
                    onClick={async () => {
                      if (
                        !window.confirm(
                          "Withdraw this link? Anyone who opened the room with it loses access straight away.",
                        )
                      )
                        return;
                      try {
                        await revokeRoomLink({ data: l.id });
                        onChanged();
                        await reload();
                      } catch (e) {
                        setError(
                          e instanceof Error ? e.message : "Couldn't withdraw.",
                        );
                      }
                    }}
                  >
                    Withdraw
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
