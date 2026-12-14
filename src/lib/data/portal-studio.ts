import { createServerFn } from "@tanstack/react-start";
import { requireAdmin } from "./admin-session";
import {
  audit,
  fail,
  keyedHash,
  newAccessCode,
  newToken,
  normaliseCode,
  pdb,
  removePrivateFile,
  sha256,
  signPaths,
  storePrivateImage,
  text,
} from "./portal-core";

/**
 * The Studio's side of client accounts and viewing rooms. Every function
 * starts with requireAdmin(). Invitation links and access codes are returned
 * once, when made; only their hashes are stored, so they can't be shown
 * again — a lost one is replaced by making a new one.
 */

const INVITE_DAYS = 7;

const uuid = (v: unknown) => {
  const s = text(v, 60);
  if (!/^[0-9a-f-]{36}$/i.test(s)) throw new Error("Not found.");
  return s;
};

// ── A client's account ───────────────────────────────────────────────────

export interface StudioUpdate {
  id: string;
  commission_id: string;
  title: string;
  body: string;
  image: string;
  needs_approval: boolean;
  approval: string;
  client_response: string;
  responded_at: string | null;
  created_at: string;
}

export interface ClientPortalInfo {
  account: {
    disabled: boolean;
    lastLoginAt: string | null;
    contactPref: string;
    notifyProgress: boolean;
    notifyRooms: boolean;
    notifyNews: boolean;
    lang: string;
    createdAt: string;
    /** The Google address the client signs in with, if connected. */
    googleEmail: string;
    hasPassword: boolean;
  } | null;
  openInvite: { createdAt: string; expiresAt: string } | null;
  messages: {
    id: string;
    sender: "client" | "studio";
    body: string;
    created_at: string;
    read_at: string | null;
  }[];
  updates: StudioUpdate[];
  rooms: { id: string; title: string }[];
}

export const getClientPortal = createServerFn({ method: "GET" })
  .validator((id: string) => String(id ?? "").slice(0, 60))
  .handler(async ({ data: rawId }): Promise<ClientPortalInfo> => {
    await requireAdmin();
    const id = uuid(rawId);
    const db = pdb();
    const [acct, invites, messages, commissions, members] = await Promise.all([
      db.from("client_accounts").select("*").eq("client_id", id).maybeSingle(),
      db
        .from("client_invites")
        .select("created_at,expires_at")
        .eq("client_id", id)
        .is("used_at", null)
        .is("revoked_at", null)
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false })
        .limit(1),
      db
        .from("client_messages")
        .select("id,sender,body,created_at,read_at")
        .eq("client_id", id)
        .order("created_at", { ascending: true })
        .limit(500),
      db.from("commissions").select("id").eq("client_id", id),
      db.from("viewing_room_members").select("room_id").eq("client_id", id),
    ]);
    fail(acct.error);
    fail(invites.error);
    fail(messages.error);
    fail(commissions.error);
    const ids = ((commissions.data ?? []) as { id: string }[]).map((c) => c.id);
    const { data: ups, error: upErr } = ids.length
      ? await db
          .from("commission_updates")
          .select("*")
          .in("commission_id", ids)
          .order("created_at", { ascending: false })
      : { data: [], error: null };
    fail(upErr);
    const updateRows = (ups ?? []) as (Omit<StudioUpdate, "image"> & {
      image_path: string;
    })[];
    const signed = await signPaths(updateRows.map((u) => u.image_path));
    const roomIds = ((members.data ?? []) as { room_id: string }[]).map(
      (m) => m.room_id,
    );
    const { data: rooms } = roomIds.length
      ? await db.from("viewing_rooms").select("id,title").in("id", roomIds)
      : { data: [] };
    const a = acct.data as {
      disabled: boolean;
      last_login_at: string | null;
      contact_pref: string;
      notify_progress: boolean;
      notify_rooms: boolean;
      notify_news: boolean;
      lang: string;
      created_at: string;
      password_hash: string;
      google_sub?: string | null;
      google_email?: string;
    } | null;
    const invite = (
      (invites.data ?? []) as { created_at: string; expires_at: string }[]
    )[0];
    return {
      account:
        a && (a.password_hash || a.google_sub)
          ? {
              disabled: a.disabled,
              lastLoginAt: a.last_login_at,
              contactPref: a.contact_pref,
              notifyProgress: a.notify_progress,
              notifyRooms: a.notify_rooms,
              notifyNews: a.notify_news,
              lang: a.lang,
              createdAt: a.created_at,
              googleEmail: a.google_sub ? a.google_email || "Google" : "",
              hasPassword: Boolean(a.password_hash),
            }
          : null,
      openInvite: invite
        ? { createdAt: invite.created_at, expiresAt: invite.expires_at }
        : null,
      messages: (messages.data ?? []) as ClientPortalInfo["messages"],
      updates: updateRows.map(({ image_path, ...u }) => ({
        ...u,
        image: image_path ? (signed.get(image_path) ?? "") : "",
      })),
      rooms: (rooms ?? []) as { id: string; title: string }[],
    };
  });

/** A fresh one-time invitation (or password-reset) link. Any older unused
 *  link for this client stops working. */
export const createClientInvite = createServerFn({ method: "POST" })
  .validator((id: string) => String(id ?? "").slice(0, 60))
  .handler(async ({ data: rawId }) => {
    await requireAdmin();
    const id = uuid(rawId);
    const db = pdb();
    const { data: client, error } = await db
      .from("clients")
      .select("id,email")
      .eq("id", id)
      .maybeSingle();
    fail(error);
    if (!client) throw new Error("Client not found.");
    if (!String((client as { email: string }).email).trim()) {
      throw new Error(
        "Add the client's email address first — it's what they sign in with.",
      );
    }
    const now = new Date().toISOString();
    await db
      .from("client_invites")
      .update({ revoked_at: now })
      .eq("client_id", id)
      .is("used_at", null)
      .is("revoked_at", null);
    const token = newToken();
    const expiresAt = new Date(
      Date.now() + INVITE_DAYS * 86_400_000,
    ).toISOString();
    const { error: e2 } = await db.from("client_invites").insert({
      client_id: id,
      token_hash: await sha256(token),
      expires_at: expiresAt,
    });
    fail(e2);
    await audit({ actor: "studio", action: "invite_created", clientId: id });
    return { path: `/account/join?t=${token}`, expiresAt };
  });

export const cancelClientInvites = createServerFn({ method: "POST" })
  .validator((id: string) => String(id ?? "").slice(0, 60))
  .handler(async ({ data: rawId }) => {
    await requireAdmin();
    const id = uuid(rawId);
    await pdb()
      .from("client_invites")
      .update({ revoked_at: new Date().toISOString() })
      .eq("client_id", id)
      .is("used_at", null)
      .is("revoked_at", null);
    await audit({ actor: "studio", action: "invites_cancelled", clientId: id });
    return { ok: true as const };
  });

/** Turning access off also ends every session the client has open. */
export const setClientAccess = createServerFn({ method: "POST" })
  .validator((d: { id: string; disabled: boolean }) => ({
    id: String(d?.id ?? ""),
    disabled: Boolean(d?.disabled),
  }))
  .handler(async ({ data }) => {
    await requireAdmin();
    const id = uuid(data.id);
    const db = pdb();
    const { data: acct } = await db
      .from("client_accounts")
      .select("session_version")
      .eq("client_id", id)
      .maybeSingle();
    if (!acct) throw new Error("This client hasn't set up an account yet.");
    const { error } = await db
      .from("client_accounts")
      .update({
        disabled: data.disabled,
        session_version:
          (acct as { session_version: number }).session_version + 1,
        updated_at: new Date().toISOString(),
      })
      .eq("client_id", id);
    fail(error);
    await audit({
      actor: "studio",
      action: data.disabled ? "access_disabled" : "access_enabled",
      clientId: id,
    });
    return { ok: true as const };
  });

export const studioReply = createServerFn({ method: "POST" })
  .validator((d: { clientId: string; body: string }) => ({
    clientId: String(d?.clientId ?? ""),
    body: text(d?.body, 4000),
  }))
  .handler(async ({ data }) => {
    await requireAdmin();
    const id = uuid(data.clientId);
    if (!data.body) throw new Error("Write a message first.");
    const db = pdb();
    // Answering marks the client's messages as read.
    await db
      .from("client_messages")
      .update({ read_at: new Date().toISOString() })
      .eq("client_id", id)
      .eq("sender", "client")
      .is("read_at", null);
    const { data: row, error } = await db
      .from("client_messages")
      .insert({ client_id: id, sender: "studio", body: data.body })
      .select("id,sender,body,created_at,read_at")
      .single();
    fail(error);
    return row as ClientPortalInfo["messages"][number];
  });

export const markClientMessagesRead = createServerFn({ method: "POST" })
  .validator((id: string) => String(id ?? "").slice(0, 60))
  .handler(async ({ data: rawId }) => {
    await requireAdmin();
    await pdb()
      .from("client_messages")
      .update({ read_at: new Date().toISOString() })
      .eq("client_id", uuid(rawId))
      .eq("sender", "client")
      .is("read_at", null);
    return { ok: true as const };
  });

/** Clients with messages the studio hasn't read yet. */
export const portalInbox = createServerFn({ method: "GET" }).handler(
  async () => {
    await requireAdmin();
    const { data, error } = await pdb()
      .from("client_messages")
      .select("client_id,created_at")
      .eq("sender", "client")
      .is("read_at", null)
      .order("created_at", { ascending: false })
      .limit(500);
    if (error)
      return [] as { clientId: string; unread: number; latest: string }[];
    const map = new Map<
      string,
      { clientId: string; unread: number; latest: string }
    >();
    for (const r of (data ?? []) as {
      client_id: string;
      created_at: string;
    }[]) {
      const e = map.get(r.client_id) ?? {
        clientId: r.client_id,
        unread: 0,
        latest: r.created_at,
      };
      e.unread += 1;
      map.set(r.client_id, e);
    }
    return [...map.values()];
  },
);

// ── Commission updates ───────────────────────────────────────────────────

/** Multipart form: commissionId, title, body, needsApproval ("1"), file?. */
export const addCommissionUpdate = createServerFn({ method: "POST" })
  .validator((fd: FormData) => fd)
  .handler(async ({ data: fd }) => {
    await requireAdmin();
    const commissionId = uuid(fd.get("commissionId"));
    const db = pdb();
    const { data: c, error } = await db
      .from("commissions")
      .select("id,client_id")
      .eq("id", commissionId)
      .maybeSingle();
    fail(error);
    if (!c) throw new Error("Commission not found.");
    const title = text(fd.get("title"), 200);
    const body = text(fd.get("body"), 4000);
    const file = fd.get("file");
    const hasFile = file instanceof File && file.size > 0;
    if (!title && !body && !hasFile)
      throw new Error("Add a photo, a title or a few words.");
    const imagePath = hasFile
      ? await storePrivateImage(file, `commissions/${commissionId}`)
      : "";
    const needsApproval = fd.get("needsApproval") === "1";
    const { data: row, error: e2 } = await db
      .from("commission_updates")
      .insert({
        commission_id: commissionId,
        title,
        body,
        image_path: imagePath,
        needs_approval: needsApproval,
        approval: needsApproval ? "pending" : "none",
      })
      .select("*")
      .single();
    fail(e2);
    await audit({
      actor: "studio",
      action: needsApproval ? "concept_shared" : "update_shared",
      clientId: (c as { client_id: string }).client_id,
      detail: commissionId,
    });
    const r = row as Omit<StudioUpdate, "image"> & { image_path: string };
    const signed = await signPaths([r.image_path]);
    const { image_path, ...rest } = r;
    return {
      ...rest,
      image: image_path ? (signed.get(image_path) ?? "") : "",
    } as StudioUpdate;
  });

export const deleteCommissionUpdate = createServerFn({ method: "POST" })
  .validator((id: string) => String(id ?? "").slice(0, 60))
  .handler(async ({ data: rawId }) => {
    await requireAdmin();
    const id = uuid(rawId);
    const db = pdb();
    const { data } = await db
      .from("commission_updates")
      .select("image_path")
      .eq("id", id)
      .maybeSingle();
    const { error } = await db.from("commission_updates").delete().eq("id", id);
    fail(error);
    if (data)
      await removePrivateFile((data as { image_path: string }).image_path);
    return { ok: true as const };
  });

// ── Viewing rooms ────────────────────────────────────────────────────────

export const ROOM_KINDS = [
  { key: "preview", label: "Unreleased preview" },
  { key: "exhibition", label: "Private exhibition" },
  { key: "commission", label: "Commission presentation" },
  { key: "other", label: "Other" },
] as const;

export interface RoomSummary {
  id: string;
  title: string;
  intro: string;
  kind: string;
  status: "draft" | "open" | "closed";
  opens_at: string | null;
  closes_at: string | null;
  show_prices: boolean;
  created_at: string;
  items: number;
  members: number;
  activeLinks: number;
  views: number;
}

export const listRooms = createServerFn({ method: "GET" }).handler(
  async (): Promise<RoomSummary[]> => {
    await requireAdmin();
    const db = pdb();
    const { data, error } = await db
      .from("viewing_rooms")
      .select("*")
      .order("created_at", { ascending: false });
    fail(error);
    const rooms = (data ?? []) as Omit<
      RoomSummary,
      "items" | "members" | "activeLinks" | "views"
    >[];
    if (!rooms.length) return [];
    const ids = rooms.map((r) => r.id);
    const now = new Date().toISOString();
    const [items, members, links, views] = await Promise.all([
      db.from("viewing_room_items").select("room_id").in("room_id", ids),
      db.from("viewing_room_members").select("room_id").in("room_id", ids),
      db
        .from("viewing_room_links")
        .select("room_id")
        .in("room_id", ids)
        .is("revoked_at", null)
        .gt("expires_at", now),
      db
        .from("portal_audit")
        .select("room_id")
        .in("room_id", ids)
        .eq("action", "room_viewed")
        .limit(5000),
    ]);
    const count = (rows: unknown) => {
      const m = new Map<string, number>();
      for (const r of (rows ?? []) as { room_id: string }[])
        m.set(r.room_id, (m.get(r.room_id) ?? 0) + 1);
      return m;
    };
    const [ic, mc, lc, vc] = [
      count(items.data),
      count(members.data),
      count(links.data),
      count(views.data),
    ];
    return rooms.map((r) => ({
      ...r,
      items: ic.get(r.id) ?? 0,
      members: mc.get(r.id) ?? 0,
      activeLinks: lc.get(r.id) ?? 0,
      views: vc.get(r.id) ?? 0,
    }));
  },
);

export interface RoomDetail {
  room: Omit<RoomSummary, "items" | "members" | "activeLinks" | "views">;
  items: {
    id: string;
    artwork_id: string | null;
    title: string;
    medium: string;
    year: number | null;
    width_cm: number | null;
    height_cm: number | null;
    price: number | null;
    currency: string;
    note: string;
    position: number;
    image: string;
    private: boolean;
  }[];
  members: { id: string; name: string; hasAccount: boolean }[];
  links: {
    id: string;
    label: string;
    expires_at: string;
    max_uses: number | null;
    uses: number;
    revoked_at: string | null;
    created_at: string;
  }[];
  activity: {
    id: number;
    actor: string;
    action: string;
    client: string;
    created_at: string;
  }[];
}

export const getRoomDetail = createServerFn({ method: "GET" })
  .validator((id: string) => String(id ?? "").slice(0, 60))
  .handler(async ({ data: rawId }): Promise<RoomDetail | null> => {
    await requireAdmin();
    const id = uuid(rawId);
    const db = pdb();
    const { data: room, error } = await db
      .from("viewing_rooms")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    fail(error);
    if (!room) return null;
    const [items, members, links, activity] = await Promise.all([
      db
        .from("viewing_room_items")
        .select("*")
        .eq("room_id", id)
        .order("position"),
      db.from("viewing_room_members").select("client_id").eq("room_id", id),
      db
        .from("viewing_room_links")
        .select("id,label,expires_at,max_uses,uses,revoked_at,created_at")
        .eq("room_id", id)
        .order("created_at", { ascending: false }),
      db
        .from("portal_audit")
        .select("id,actor,action,client_id,created_at")
        .eq("room_id", id)
        .order("created_at", { ascending: false })
        .limit(100),
    ]);
    fail(items.error);
    const itemRows = (items.data ?? []) as (Omit<
      RoomDetail["items"][number],
      "image" | "private"
    > & { image_path: string })[];
    const artIds = itemRows
      .map((r) => r.artwork_id)
      .filter((x): x is string => Boolean(x));
    const { data: arts } = artIds.length
      ? await db
          .from("artworks")
          .select("id,title,image_path,year,medium")
          .in("id", artIds)
      : { data: [] };
    const artMap = new Map(
      (
        (arts ?? []) as {
          id: string;
          title: string;
          image_path: string;
          year: number;
          medium: string;
        }[]
      ).map((a) => [a.id, a]),
    );
    const signed = await signPaths(itemRows.map((r) => r.image_path));
    const memberIds = ((members.data ?? []) as { client_id: string }[]).map(
      (m) => m.client_id,
    );
    const activityRows = (activity.data ?? []) as {
      id: number;
      actor: string;
      action: string;
      client_id: string | null;
      created_at: string;
    }[];
    const nameIds = [
      ...new Set([
        ...memberIds,
        ...activityRows
          .map((a) => a.client_id)
          .filter((x): x is string => Boolean(x)),
      ]),
    ];
    const [{ data: clients }, { data: accounts }] = nameIds.length
      ? await Promise.all([
          db.from("clients").select("id,name").in("id", nameIds),
          db.from("client_accounts").select("*").in("client_id", nameIds),
        ])
      : [{ data: [] }, { data: [] }];
    const names = new Map(
      ((clients ?? []) as { id: string; name: string }[]).map((c) => [
        c.id,
        c.name,
      ]),
    );
    const withAccount = new Set(
      (
        (accounts ?? []) as {
          client_id: string;
          password_hash: string;
          google_sub?: string | null;
          disabled: boolean;
        }[]
      )
        .filter((a) => (a.password_hash || a.google_sub) && !a.disabled)
        .map((a) => a.client_id),
    );
    return {
      room: room as RoomDetail["room"],
      items: itemRows.map(({ image_path, ...r }) => {
        const a = r.artwork_id ? artMap.get(r.artwork_id) : undefined;
        return {
          ...r,
          title: r.title || a?.title || "",
          medium: r.medium || a?.medium || "",
          year: r.year ?? a?.year ?? null,
          image: image_path
            ? (signed.get(image_path) ?? "")
            : (a?.image_path ?? ""),
          private: !r.artwork_id,
        };
      }),
      members: memberIds.map((m) => ({
        id: m,
        name: names.get(m) ?? "",
        hasAccount: withAccount.has(m),
      })),
      links: (links.data ?? []) as RoomDetail["links"],
      activity: activityRows.map((a) => ({
        id: a.id,
        actor: a.actor,
        action: a.action,
        client: a.client_id ? (names.get(a.client_id) ?? "") : "",
        created_at: a.created_at,
      })),
    };
  });

export interface RoomInput {
  id?: string;
  title: string;
  intro?: string;
  kind?: string;
  status?: string;
  opens_at?: string | null;
  closes_at?: string | null;
  show_prices?: boolean;
}

const isoOrNull = (v: unknown) => {
  const s = String(v ?? "").trim();
  if (!s) return null;
  const t = Date.parse(s);
  return Number.isNaN(t) ? null : new Date(t).toISOString();
};

export const saveRoom = createServerFn({ method: "POST" })
  .validator((d: RoomInput) => d)
  .handler(async ({ data }) => {
    await requireAdmin();
    const title = text(data.title, 200);
    if (!title) throw new Error("Give the room a title.");
    const row = {
      title,
      intro: text(data.intro, 4000),
      kind: ROOM_KINDS.some((k) => k.key === data.kind) ? data.kind : "preview",
      status: ["draft", "open", "closed"].includes(String(data.status))
        ? data.status
        : "draft",
      opens_at: isoOrNull(data.opens_at),
      closes_at: isoOrNull(data.closes_at),
      show_prices: data.show_prices !== false,
      updated_at: new Date().toISOString(),
    };
    if (row.opens_at && row.closes_at && row.closes_at <= row.opens_at) {
      throw new Error("The closing time must come after the opening time.");
    }
    const db = pdb();
    const q = data.id
      ? db
          .from("viewing_rooms")
          .update(row)
          .eq("id", uuid(data.id))
          .select("id")
          .single()
      : db.from("viewing_rooms").insert(row).select("id").single();
    const { data: saved, error } = await q;
    fail(error);
    const id = (saved as { id: string }).id;
    await audit({
      actor: "studio",
      action: data.id ? "room_saved" : "room_created",
      roomId: id,
      detail: String(row.status),
    });
    return { id };
  });

export const deleteRoom = createServerFn({ method: "POST" })
  .validator((id: string) => String(id ?? "").slice(0, 60))
  .handler(async ({ data: rawId }) => {
    await requireAdmin();
    const id = uuid(rawId);
    const db = pdb();
    const { data: items } = await db
      .from("viewing_room_items")
      .select("image_path")
      .eq("room_id", id);
    const { error } = await db.from("viewing_rooms").delete().eq("id", id);
    fail(error);
    for (const i of (items ?? []) as { image_path: string }[])
      await removePrivateFile(i.image_path);
    await audit({ actor: "studio", action: "room_deleted", detail: id });
    return { ok: true as const };
  });

async function nextPosition(roomId: string) {
  const { data } = await pdb()
    .from("viewing_room_items")
    .select("position")
    .eq("room_id", roomId)
    .order("position", { ascending: false })
    .limit(1);
  return (((data ?? []) as { position: number }[])[0]?.position ?? -1) + 1;
}

export const addRoomArtworks = createServerFn({ method: "POST" })
  .validator((d: { roomId: string; artworkIds: string[] }) => ({
    roomId: String(d?.roomId ?? ""),
    artworkIds: (Array.isArray(d?.artworkIds) ? d.artworkIds : [])
      .map((x) => text(x, 120))
      .filter(Boolean)
      .slice(0, 100),
  }))
  .handler(async ({ data }) => {
    await requireAdmin();
    const roomId = uuid(data.roomId);
    const db = pdb();
    const { data: existing } = await db
      .from("viewing_room_items")
      .select("artwork_id")
      .eq("room_id", roomId);
    const have = new Set(
      ((existing ?? []) as { artwork_id: string | null }[]).map(
        (e) => e.artwork_id,
      ),
    );
    const fresh = data.artworkIds.filter((id) => !have.has(id));
    if (!fresh.length) return { added: 0 };
    let pos = await nextPosition(roomId);
    const { error } = await db.from("viewing_room_items").insert(
      fresh.map((artwork_id) => ({
        room_id: roomId,
        artwork_id,
        position: pos++,
      })),
    );
    fail(error);
    return { added: fresh.length };
  });

/** Multipart form: roomId, title, medium, year, width, height, price, currency, note, file. */
export const addRoomPrivatePiece = createServerFn({ method: "POST" })
  .validator((fd: FormData) => fd)
  .handler(async ({ data: fd }) => {
    await requireAdmin();
    const roomId = uuid(fd.get("roomId"));
    const title = text(fd.get("title"), 200);
    if (!title) throw new Error("Give the work a title.");
    const n = (k: string) => {
      const v = String(fd.get(k) ?? "").trim();
      return v === "" || Number.isNaN(Number(v)) ? null : Number(v);
    };
    const imagePath = await storePrivateImage(
      fd.get("file"),
      `rooms/${roomId}`,
    );
    const { error } = await pdb()
      .from("viewing_room_items")
      .insert({
        room_id: roomId,
        title,
        medium: text(fd.get("medium"), 200),
        year: n("year"),
        width_cm: n("width"),
        height_cm: n("height"),
        price: n("price"),
        currency: text(fd.get("currency"), 8) || "TZS",
        note: text(fd.get("note"), 2000),
        image_path: imagePath,
        position: await nextPosition(roomId),
      });
    fail(error);
    return { ok: true as const };
  });

export const updateRoomItem = createServerFn({ method: "POST" })
  .validator(
    (d: {
      id: string;
      note?: string;
      price?: number | null;
      currency?: string;
    }) => d,
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    const patch: Record<string, unknown> = {};
    if (typeof data.note === "string") patch.note = text(data.note, 2000);
    if (data.price === null || typeof data.price === "number")
      patch.price = data.price;
    if (typeof data.currency === "string")
      patch.currency = text(data.currency, 8) || "TZS";
    const { error } = await pdb()
      .from("viewing_room_items")
      .update(patch)
      .eq("id", uuid(data.id));
    fail(error);
    return { ok: true as const };
  });

export const removeRoomItem = createServerFn({ method: "POST" })
  .validator((id: string) => String(id ?? "").slice(0, 60))
  .handler(async ({ data: rawId }) => {
    await requireAdmin();
    const id = uuid(rawId);
    const db = pdb();
    const { data } = await db
      .from("viewing_room_items")
      .select("image_path")
      .eq("id", id)
      .maybeSingle();
    const { error } = await db.from("viewing_room_items").delete().eq("id", id);
    fail(error);
    if (data)
      await removePrivateFile((data as { image_path: string }).image_path);
    return { ok: true as const };
  });

export const reorderRoomItems = createServerFn({ method: "POST" })
  .validator((d: { roomId: string; ids: string[] }) => ({
    roomId: String(d?.roomId ?? ""),
    ids: (Array.isArray(d?.ids) ? d.ids : []).slice(0, 200).map(String),
  }))
  .handler(async ({ data }) => {
    await requireAdmin();
    const roomId = uuid(data.roomId);
    const db = pdb();
    await Promise.all(
      data.ids.map((id, position) =>
        db
          .from("viewing_room_items")
          .update({ position })
          .eq("id", uuid(id))
          .eq("room_id", roomId),
      ),
    );
    return { ok: true as const };
  });

export const setRoomMembers = createServerFn({ method: "POST" })
  .validator((d: { roomId: string; clientIds: string[] }) => ({
    roomId: String(d?.roomId ?? ""),
    clientIds: (Array.isArray(d?.clientIds) ? d.clientIds : [])
      .slice(0, 500)
      .map(String),
  }))
  .handler(async ({ data }) => {
    await requireAdmin();
    const roomId = uuid(data.roomId);
    const ids = [...new Set(data.clientIds.map(uuid))];
    const db = pdb();
    const { error } = await db
      .from("viewing_room_members")
      .delete()
      .eq("room_id", roomId);
    fail(error);
    if (ids.length) {
      const { error: e2 } = await db
        .from("viewing_room_members")
        .insert(ids.map((client_id) => ({ room_id: roomId, client_id })));
      fail(e2);
    }
    await audit({
      actor: "studio",
      action: "room_members_set",
      roomId,
      detail: `${ids.length} clients`,
    });
    return { ok: true as const };
  });

export const createRoomLink = createServerFn({ method: "POST" })
  .validator(
    (d: {
      roomId: string;
      label?: string;
      days?: number;
      maxUses?: number | null;
    }) => ({
      roomId: String(d?.roomId ?? ""),
      label: text(d?.label, 120),
      days: Math.min(90, Math.max(1, Math.round(Number(d?.days) || 7))),
      maxUses:
        d?.maxUses == null || !Number(d.maxUses)
          ? null
          : Math.min(1000, Math.max(1, Math.round(Number(d.maxUses)))),
    }),
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    const roomId = uuid(data.roomId);
    const token = newToken();
    const code = newAccessCode();
    const id = crypto.randomUUID();
    const expiresAt = new Date(
      Date.now() + data.days * 86_400_000,
    ).toISOString();
    const { error } = await pdb()
      .from("viewing_room_links")
      .insert({
        id,
        room_id: roomId,
        label: data.label,
        token_hash: await sha256(token),
        code_hash: await keyedHash(`room-code|${id}|${normaliseCode(code)}`),
        expires_at: expiresAt,
        max_uses: data.maxUses,
      });
    fail(error);
    await audit({
      actor: "studio",
      action: "room_link_created",
      roomId,
      detail: data.label,
    });
    return { path: `/rooms/${roomId}?k=${token}`, code, expiresAt };
  });

export const revokeRoomLink = createServerFn({ method: "POST" })
  .validator((id: string) => String(id ?? "").slice(0, 60))
  .handler(async ({ data: rawId }) => {
    await requireAdmin();
    const id = uuid(rawId);
    const { data, error } = await pdb()
      .from("viewing_room_links")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", id)
      .select("room_id")
      .maybeSingle();
    fail(error);
    await audit({
      actor: "studio",
      action: "room_link_revoked",
      roomId: (data as { room_id?: string } | null)?.room_id ?? null,
      detail: id,
    });
    return { ok: true as const };
  });
