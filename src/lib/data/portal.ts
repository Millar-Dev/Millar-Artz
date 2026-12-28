import { createServerFn } from "@tanstack/react-start";
import { isAdminRequest } from "./admin-session";
import { googleConfigured } from "./portal-google";
import { sendOwnerNotice } from "./enquiry-alerts";
import { clearFailures, lockedMinutes, recordFailure } from "./login-guard";
import {
  addrTag,
  audit,
  clearClientSession,
  clientIp,
  currentClient,
  fail,
  findInvite,
  hashPassword,
  keyedHash,
  normaliseCode,
  passwordProblem,
  pdb,
  readClientSession,
  requireClient,
  sha256,
  signPaths,
  text,
  verifyPassword,
  writeClientSession,
  type AccountRow,
  type ClientSessionData,
  type RoomGrant,
} from "./portal-core";

/**
 * Client accounts and private viewing rooms — everything a client or an
 * invited guest can call.
 *
 * - Accounts belong to clients in the studio's CRM and start only from an
 *   invitation the studio sends, so nobody can open someone else's account
 *   by typing their email address. Browsing the site never needs one.
 * - Every function checks the session on the server and reads only the
 *   signed-in client's own rows. Studio notes, the contact history's text
 *   and other clients never leave the server.
 * - Sign-in and room access codes are rate limited per connection (and per
 *   link for codes) by the same guard as the Studio password.
 * - Viewing rooms need a client account the studio added, or an invitation
 *   link plus its separate access code. The link alone opens nothing.
 */

// ── Shared shapes ────────────────────────────────────────────────────────

export interface PortalUpdate {
  id: string;
  title: string;
  body: string;
  image: string;
  needsApproval: boolean;
  approval: "none" | "pending" | "approved" | "changes";
  clientResponse: string;
  respondedAt: string | null;
  createdAt: string;
}

export interface PortalCommission {
  id: string;
  title: string;
  type: string;
  stage: string;
  dueDate: string | null;
  quoteAmount: number | null;
  quoteCurrency: string;
  quoteSentOn: string | null;
  depositAmount: number | null;
  paid: number;
  artworkId: string | null;
  createdAt: string;
  updates: PortalUpdate[];
}

export interface PortalMessage {
  id: string;
  sender: "client" | "studio";
  body: string;
  createdAt: string;
  commissionId: string | null;
}

export interface PortalPayment {
  id: string;
  commissionId: string;
  commissionTitle: string;
  amount: number;
  currency: string;
  date: string;
}

export interface PortalRoomCard {
  id: string;
  title: string;
  intro: string;
  kind: string;
  closesAt: string | null;
}

export interface PortalData {
  me: {
    name: string;
    email: string;
    phone: string;
    contactPref: string;
    notifyProgress: boolean;
    notifyRooms: boolean;
    notifyNews: boolean;
    lang: string;
    /** The Google address connected to the account, if any. */
    googleEmail: string;
    hasPassword: boolean;
  };
  commissions: PortalCommission[];
  messages: PortalMessage[];
  unread: number;
  payments: PortalPayment[];
  certificates: {
    number: string;
    title: string;
    issuedOn: string;
    status: string;
    checkCode: string;
  }[];
  saved: string[];
  rooms: PortalRoomCard[];
}

// ── Sign in and out ──────────────────────────────────────────────────────

export const portalStatus = createServerFn({ method: "GET" }).handler(
  async () => {
    if (!process.env.ADMIN_SESSION_SECRET)
      return { signedIn: false as const, name: "" };
    try {
      const account = await currentClient();
      if (!account) return { signedIn: false as const, name: "" };
      const { data } = await pdb()
        .from("clients")
        .select("name")
        .eq("id", account.client_id)
        .maybeSingle();
      return {
        signedIn: true as const,
        name: String((data as { name?: string } | null)?.name ?? ""),
      };
    } catch {
      return { signedIn: false as const, name: "" };
    }
  },
);

const GENERIC_SIGN_IN_ERROR = "That email and password don't match an account.";

export const portalSignIn = createServerFn({ method: "POST" })
  .validator((d: { email: string; password: string }) => ({
    email: text(d?.email, 200).toLowerCase(),
    password: String(d?.password ?? "").slice(0, 200),
  }))
  .handler(async ({ data }) => {
    const guardKey = `portal:${clientIp()}`;
    const locked = await lockedMinutes(guardKey);
    if (locked) return { ok: false as const, error: "", lockedMinutes: locked };

    // Accounts are looked up by the client's email in the CRM. More than one
    // client can share an address (a couple, a business); try each account.
    const { data: clients, error } = await pdb()
      .from("clients")
      .select("id")
      .ilike("email", data.email.replace(/[%_\\]/g, "\\$&"))
      .eq("archived", false)
      .limit(5);
    fail(error);
    const ids = ((clients ?? []) as { id: string }[]).map((c) => c.id);
    let match: AccountRow | null = null;
    if (ids.length && data.email) {
      const { data: accounts, error: e2 } = await pdb()
        .from("client_accounts")
        .select("*")
        .in("client_id", ids)
        .eq("disabled", false);
      fail(e2);
      for (const a of (accounts ?? []) as AccountRow[]) {
        if (
          a.password_hash &&
          (await verifyPassword(data.password, a.password_hash))
        ) {
          match = a;
          break;
        }
      }
    } else {
      await verifyPassword(data.password, "");
    }

    if (!match) {
      const r = await recordFailure(guardKey);
      await audit({ actor: "anon", action: "sign_in_failed" });
      return {
        ok: false as const,
        error: GENERIC_SIGN_IN_ERROR,
        lockedMinutes: r.lockedMinutes,
      };
    }
    await clearFailures(guardKey);
    await writeClientSession({
      cid: match.client_id,
      sv: match.session_version,
    });
    await pdb()
      .from("client_accounts")
      .update({ last_login_at: new Date().toISOString() })
      .eq("client_id", match.client_id);
    await audit({
      actor: "client",
      action: "signed_in",
      clientId: match.client_id,
    });
    return { ok: true as const, error: "", lockedMinutes: 0 };
  });

export const portalSignOut = createServerFn({ method: "POST" }).handler(
  async () => {
    const s = await readClientSession().catch(() => ({}) as ClientSessionData);
    // Keep the cookie only while it still opens a viewing room.
    if ((s.rooms ?? []).some((g) => g.e > Date.now()))
      await writeClientSession({ cid: undefined, sv: undefined });
    else await clearClientSession();
    if (s.cid)
      await audit({ actor: "client", action: "signed_out", clientId: s.cid });
    return { ok: true as const };
  },
);

// ── Invitations ──────────────────────────────────────────────────────────

/** Which ways to sign in are switched on. */
export const signInOptions = createServerFn({ method: "GET" }).handler(
  async () => ({
    google: googleConfigured(),
  }),
);

export const checkInvite = createServerFn({ method: "GET" })
  .validator((token: string) => String(token ?? "").slice(0, 100))
  .handler(async ({ data: token }) => {
    const invite = await findInvite(token);
    if (!invite)
      return { valid: false as const, firstName: "", email: "", google: false };
    const { data } = await pdb()
      .from("clients")
      .select("name,email")
      .eq("id", invite.client_id)
      .maybeSingle();
    const c = (data ?? { name: "", email: "" }) as {
      name: string;
      email: string;
    };
    return {
      valid: true as const,
      firstName: c.name.split(/\s+/)[0] ?? "",
      email: c.email,
      google: googleConfigured(),
    };
  });

export const acceptInvite = createServerFn({ method: "POST" })
  .validator((d: { token: string; password: string }) => ({
    token: String(d?.token ?? "").slice(0, 100),
    password: String(d?.password ?? "").slice(0, 300),
  }))
  .handler(async ({ data }) => {
    const problem = passwordProblem(data.password);
    if (problem) return { ok: false as const, error: problem };
    const invite = await findInvite(data.token);
    if (!invite) {
      return {
        ok: false as const,
        error:
          "This invitation has expired or was already used. Ask the studio for a new one.",
      };
    }
    // Claim the invitation first, so the same link can't be used twice at once.
    const { data: claimed, error: claimError } = await pdb()
      .from("client_invites")
      .update({ used_at: new Date().toISOString() })
      .eq("id", invite.id)
      .is("used_at", null)
      .select("id");
    fail(claimError);
    if (!claimed?.length) {
      return {
        ok: false as const,
        error:
          "This invitation was already used. Ask the studio for a new one.",
      };
    }

    const { data: existing } = await pdb()
      .from("client_accounts")
      .select("session_version")
      .eq("client_id", invite.client_id)
      .maybeSingle();
    const version =
      ((existing as { session_version?: number } | null)?.session_version ??
        0) + 1;
    const { error } = await pdb()
      .from("client_accounts")
      .upsert(
        {
          client_id: invite.client_id,
          password_hash: await hashPassword(data.password),
          session_version: version,
          disabled: false,
          updated_at: new Date().toISOString(),
          last_login_at: new Date().toISOString(),
        },
        { onConflict: "client_id" },
      );
    fail(error);
    await writeClientSession({ cid: invite.client_id, sv: version });
    await audit({
      actor: "client",
      action: existing ? "password_reset_by_invite" : "account_created",
      clientId: invite.client_id,
    });
    return { ok: true as const, error: "" };
  });

// ── The portal ───────────────────────────────────────────────────────────

export const getPortal = createServerFn({ method: "GET" }).handler(
  async (): Promise<PortalData | null> => {
    const account = await currentClient();
    if (!account) return null;
    const id = account.client_id;
    const db = pdb();

    const [client, commissions, messages, certs, saved] = await Promise.all([
      db.from("clients").select("name,email,phone").eq("id", id).maybeSingle(),
      db
        .from("commissions")
        .select(
          "id,title,type,stage,due_date,quote_amount,quote_currency,quote_sent_on,deposit_amount,artwork_id,created_at",
        )
        .eq("client_id", id)
        .neq("stage", "archived")
        .order("created_at", { ascending: false }),
      db
        .from("client_messages")
        .select("id,sender,body,created_at,commission_id,read_at")
        .eq("client_id", id)
        .order("created_at", { ascending: true })
        .limit(500),
      db
        .from("certificates")
        .select("number,title,issued_on,status,check_code")
        .eq("client_id", id)
        .order("issued_on", { ascending: false }),
      db
        .from("client_saved")
        .select("artwork_id")
        .eq("client_id", id)
        .order("created_at", { ascending: false }),
    ]);
    fail(client.error);
    fail(commissions.error);
    fail(messages.error);
    fail(saved.error);

    const commissionRows = (commissions.data ?? []) as {
      id: string;
      title: string;
      type: string;
      stage: string;
      due_date: string | null;
      quote_amount: number | null;
      quote_currency: string;
      quote_sent_on: string | null;
      deposit_amount: number | null;
      artwork_id: string | null;
      created_at: string;
    }[];
    const commissionIds = commissionRows.map((c) => c.id);

    const [updates, payments] = commissionIds.length
      ? await Promise.all([
          db
            .from("commission_updates")
            .select("*")
            .in("commission_id", commissionIds)
            .order("created_at", { ascending: false }),
          // Payments show amount and date only — the studio's wording of the
          // entry stays in the Studio.
          db
            .from("client_activities")
            .select("id,commission_id,amount,occurred_at")
            .eq("client_id", id)
            .eq("kind", "payment")
            .in("commission_id", commissionIds)
            .order("occurred_at", { ascending: false }),
        ])
      : [
          { data: [], error: null },
          { data: [], error: null },
        ];
    fail(updates.error);
    fail(payments.error);

    const updateRows = (updates.data ?? []) as {
      id: string;
      commission_id: string;
      title: string;
      body: string;
      image_path: string;
      needs_approval: boolean;
      approval: PortalUpdate["approval"];
      client_response: string;
      responded_at: string | null;
      created_at: string;
    }[];
    const signed = await signPaths(updateRows.map((u) => u.image_path));
    const paymentRows = (payments.data ?? []) as {
      id: string;
      commission_id: string;
      amount: number | null;
      occurred_at: string;
    }[];
    const paid = new Map<string, number>();
    for (const p of paymentRows)
      paid.set(
        p.commission_id,
        (paid.get(p.commission_id) ?? 0) + Number(p.amount ?? 0),
      );
    const byId = new Map(commissionRows.map((c) => [c.id, c]));

    const messageRows = (messages.data ?? []) as {
      id: string;
      sender: "client" | "studio";
      body: string;
      created_at: string;
      commission_id: string | null;
      read_at: string | null;
    }[];

    // Rooms this client has been added to that are open now.
    const { data: memberRows, error: memberError } = await db
      .from("viewing_room_members")
      .select("room_id")
      .eq("client_id", id);
    fail(memberError);
    const roomIds = ((memberRows ?? []) as { room_id: string }[]).map(
      (r) => r.room_id,
    );
    let rooms: PortalRoomCard[] = [];
    if (roomIds.length) {
      const { data: roomRows, error: roomError } = await db
        .from("viewing_rooms")
        .select("id,title,intro,kind,status,opens_at,closes_at")
        .in("id", roomIds)
        .eq("status", "open");
      fail(roomError);
      rooms = ((roomRows ?? []) as RoomRow[])
        .filter((r) => roomIsOpen(r))
        .map((r) => ({
          id: r.id,
          title: r.title,
          intro: r.intro,
          kind: r.kind,
          closesAt: r.closes_at,
        }));
    }

    const c = (client.data ?? { name: "", email: "", phone: "" }) as {
      name: string;
      email: string;
      phone: string;
    };
    return {
      me: {
        name: c.name,
        email: c.email,
        phone: c.phone,
        contactPref: account.contact_pref,
        notifyProgress: account.notify_progress,
        notifyRooms: account.notify_rooms,
        notifyNews: account.notify_news,
        lang: account.lang,
        googleEmail: account.google_sub ? account.google_email || "Google" : "",
        hasPassword: Boolean(account.password_hash),
      },
      commissions: commissionRows.map((r) => ({
        id: r.id,
        title: r.title,
        type: r.type,
        stage: r.stage,
        dueDate: r.due_date,
        quoteAmount: r.quote_amount == null ? null : Number(r.quote_amount),
        quoteCurrency: r.quote_currency,
        quoteSentOn: r.quote_sent_on,
        depositAmount:
          r.deposit_amount == null ? null : Number(r.deposit_amount),
        paid: paid.get(r.id) ?? 0,
        artworkId: r.artwork_id,
        createdAt: r.created_at,
        updates: updateRows
          .filter((u) => u.commission_id === r.id)
          .map((u) => ({
            id: u.id,
            title: u.title,
            body: u.body,
            image: u.image_path ? (signed.get(u.image_path) ?? "") : "",
            needsApproval: u.needs_approval,
            approval: u.approval,
            clientResponse: u.client_response,
            respondedAt: u.responded_at,
            createdAt: u.created_at,
          })),
      })),
      messages: messageRows.map((m) => ({
        id: m.id,
        sender: m.sender,
        body: m.body,
        createdAt: m.created_at,
        commissionId: m.commission_id,
      })),
      unread: messageRows.filter((m) => m.sender === "studio" && !m.read_at)
        .length,
      payments: paymentRows.map((p) => ({
        id: p.id,
        commissionId: p.commission_id,
        commissionTitle: byId.get(p.commission_id)?.title ?? "",
        amount: Number(p.amount ?? 0),
        currency: byId.get(p.commission_id)?.quote_currency ?? "TZS",
        date: p.occurred_at,
      })),
      // Before the certificates migration this table may not exist yet.
      certificates: certs.error
        ? []
        : (
            (certs.data ?? []) as {
              number: string;
              title: string;
              issued_on: string;
              status: string;
              check_code: string;
            }[]
          ).map((x) => ({
            number: x.number,
            title: x.title,
            issuedOn: x.issued_on,
            status: x.status,
            checkCode: x.check_code,
          })),
      saved: ((saved.data ?? []) as { artwork_id: string }[]).map(
        (s) => s.artwork_id,
      ),
      rooms,
    };
  },
);

export const markMessagesRead = createServerFn({ method: "POST" }).handler(
  async () => {
    const account = await requireClient();
    await pdb()
      .from("client_messages")
      .update({ read_at: new Date().toISOString() })
      .eq("client_id", account.client_id)
      .eq("sender", "studio")
      .is("read_at", null);
    return { ok: true as const };
  },
);

export const sendClientMessage = createServerFn({ method: "POST" })
  .validator((d: { body: string; commissionId?: string | null }) => ({
    body: text(d?.body, 4000),
    commissionId: d?.commissionId ? text(d.commissionId, 60) : null,
  }))
  .handler(async ({ data }) => {
    const account = await requireClient();
    if (!data.body) throw new Error("Write a message first.");
    const db = pdb();
    // A gentle cap so a stuck script can't flood the studio.
    const since = new Date(Date.now() - 60 * 60_000).toISOString();
    const { count } = await db
      .from("client_messages")
      .select("id", { count: "exact", head: true })
      .eq("client_id", account.client_id)
      .eq("sender", "client")
      .gte("created_at", since);
    if ((count ?? 0) >= 30)
      throw new Error(
        "That's a lot of messages in an hour — please try again a little later.",
      );

    let commissionId: string | null = null;
    if (data.commissionId) {
      const { data: own } = await db
        .from("commissions")
        .select("id")
        .eq("id", data.commissionId)
        .eq("client_id", account.client_id)
        .maybeSingle();
      commissionId = own ? data.commissionId : null;
    }
    const { data: row, error } = await db
      .from("client_messages")
      .insert({
        client_id: account.client_id,
        commission_id: commissionId,
        sender: "client",
        body: data.body,
      })
      .select("id,sender,body,created_at,commission_id")
      .single();
    fail(error);
    const name = await clientName(account.client_id);
    await sendOwnerNotice(
      `New message from ${name || "a client"} in their MillerArtz account`,
      [
        `${name || "A client"} wrote:`,
        data.body,
        "Reply from Studio → Clients.",
      ],
    );
    await audit({
      actor: "client",
      action: "message_sent",
      clientId: account.client_id,
    });
    const m = row as {
      id: string;
      sender: "client";
      body: string;
      created_at: string;
      commission_id: string | null;
    };
    return {
      id: m.id,
      sender: m.sender,
      body: m.body,
      createdAt: m.created_at,
      commissionId: m.commission_id,
    } as PortalMessage;
  });

export const respondToUpdate = createServerFn({ method: "POST" })
  .validator(
    (d: {
      updateId: string;
      decision: "approved" | "changes";
      note?: string;
    }) => ({
      updateId: text(d?.updateId, 60),
      decision:
        d?.decision === "approved"
          ? ("approved" as const)
          : ("changes" as const),
      note: text(d?.note, 2000),
    }),
  )
  .handler(async ({ data }) => {
    const account = await requireClient();
    const db = pdb();
    const { data: u, error } = await db
      .from("commission_updates")
      .select("id,title,commission_id,approval")
      .eq("id", data.updateId)
      .maybeSingle();
    fail(error);
    const update = u as {
      id: string;
      title: string;
      commission_id: string;
      approval: string;
    } | null;
    if (!update) throw new Error("That update isn't available.");
    const { data: own } = await db
      .from("commissions")
      .select("id,title")
      .eq("id", update.commission_id)
      .eq("client_id", account.client_id)
      .maybeSingle();
    if (!own) throw new Error("That update isn't available.");
    if (update.approval !== "pending")
      throw new Error("This one has already been answered.");
    if (data.decision === "changes" && !data.note)
      throw new Error("Say what you'd like changed.");

    const now = new Date().toISOString();
    const { error: e2 } = await db
      .from("commission_updates")
      .update({
        approval: data.decision,
        client_response: data.note,
        responded_at: now,
      })
      .eq("id", update.id)
      .eq("approval", "pending");
    fail(e2);
    const title = (own as { title: string }).title;
    const verdict =
      data.decision === "approved" ? "approved" : "asked for changes to";
    // Into the studio's timeline for this commission, too.
    await db.from("client_activities").insert({
      client_id: account.client_id,
      commission_id: update.commission_id,
      kind: "note",
      body: `Client ${verdict} "${update.title || "the update"}" in their account.${data.note ? ` Their words: ${data.note}` : ""}`,
      occurred_at: now,
    });
    const name = await clientName(account.client_id);
    await sendOwnerNotice(
      `${name || "A client"} ${verdict} an update on "${title}"`,
      [
        `${name || "The client"} ${verdict} "${update.title || "the update"}" on the commission "${title}".`,
        ...(data.note ? [`Their words: ${data.note}`] : []),
      ],
    );
    await audit({
      actor: "client",
      action: `update_${data.decision}`,
      clientId: account.client_id,
      detail: update.id,
    });
    return { approval: data.decision, respondedAt: now };
  });

async function clientName(id: string) {
  const { data } = await pdb()
    .from("clients")
    .select("name")
    .eq("id", id)
    .maybeSingle();
  return String((data as { name?: string } | null)?.name ?? "");
}

// ── Saved works ──────────────────────────────────────────────────────────

/** Merges the works saved in this browser into the account and returns the
 *  combined list, newest first. */
export const syncSaved = createServerFn({ method: "POST" })
  .validator((d: { local: string[]; remove?: string[] }) => ({
    local: (Array.isArray(d?.local) ? d.local : [])
      .map((x) => text(x, 120))
      .filter(Boolean)
      .slice(0, 200),
    remove: (Array.isArray(d?.remove) ? d.remove : [])
      .map((x) => text(x, 120))
      .filter(Boolean)
      .slice(0, 200),
  }))
  .handler(async ({ data }) => {
    const account = await requireClient();
    const db = pdb();
    if (data.remove.length) {
      await db
        .from("client_saved")
        .delete()
        .eq("client_id", account.client_id)
        .in("artwork_id", data.remove);
    }
    if (data.local.length) {
      const { data: known } = await db
        .from("artworks")
        .select("id")
        .in("id", data.local);
      const ids = ((known ?? []) as { id: string }[])
        .map((k) => k.id)
        .filter((x) => !data.remove.includes(x));
      if (ids.length) {
        await db.from("client_saved").upsert(
          ids.map((artwork_id) => ({
            client_id: account.client_id,
            artwork_id,
          })),
          { onConflict: "client_id,artwork_id", ignoreDuplicates: true },
        );
      }
    }
    const { data: rows, error } = await db
      .from("client_saved")
      .select("artwork_id")
      .eq("client_id", account.client_id)
      .order("created_at", { ascending: false });
    fail(error);
    return ((rows ?? []) as { artwork_id: string }[]).map((r) => r.artwork_id);
  });

// ── Settings ─────────────────────────────────────────────────────────────

export const savePortalSettings = createServerFn({ method: "POST" })
  .validator(
    (d: {
      phone?: string;
      contactPref?: string;
      notifyProgress?: boolean;
      notifyRooms?: boolean;
      notifyNews?: boolean;
      lang?: string;
    }) => d ?? {},
  )
  .handler(async ({ data }) => {
    const account = await requireClient();
    const db = pdb();
    const patch: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (
      data.contactPref &&
      ["whatsapp", "email", "phone"].includes(data.contactPref)
    )
      patch.contact_pref = data.contactPref;
    if (typeof data.notifyProgress === "boolean")
      patch.notify_progress = data.notifyProgress;
    if (typeof data.notifyRooms === "boolean")
      patch.notify_rooms = data.notifyRooms;
    if (typeof data.notifyNews === "boolean")
      patch.notify_news = data.notifyNews;
    if (data.lang === "en" || data.lang === "sw") patch.lang = data.lang;
    const { error } = await db
      .from("client_accounts")
      .update(patch)
      .eq("client_id", account.client_id);
    fail(error);
    if (typeof data.phone === "string") {
      const { error: e2 } = await db
        .from("clients")
        .update({
          phone: text(data.phone, 40),
          updated_at: new Date().toISOString(),
        })
        .eq("id", account.client_id);
      fail(e2);
    }
    await audit({
      actor: "client",
      action: "settings_saved",
      clientId: account.client_id,
    });
    return { ok: true as const };
  });

export const changePortalPassword = createServerFn({ method: "POST" })
  .validator((d: { current: string; next: string }) => ({
    current: String(d?.current ?? "").slice(0, 300),
    next: String(d?.next ?? "").slice(0, 300),
  }))
  .handler(async ({ data }) => {
    const account = await requireClient();
    const guardKey = `portal:${clientIp()}`;
    const locked = await lockedMinutes(guardKey);
    if (locked)
      return {
        ok: false as const,
        error: `Too many tries. Wait ${locked} minutes.`,
      };
    if (!(await verifyPassword(data.current, account.password_hash))) {
      await recordFailure(guardKey);
      return {
        ok: false as const,
        error: "Your current password isn't right.",
      };
    }
    const problem = passwordProblem(data.next);
    if (problem) return { ok: false as const, error: problem };
    const version = account.session_version + 1;
    const { error } = await pdb()
      .from("client_accounts")
      .update({
        password_hash: await hashPassword(data.next),
        session_version: version,
        updated_at: new Date().toISOString(),
      })
      .eq("client_id", account.client_id);
    fail(error);
    // Every other session ends; this one carries on.
    await writeClientSession({ cid: account.client_id, sv: version });
    await audit({
      actor: "client",
      action: "password_changed",
      clientId: account.client_id,
    });
    return { ok: true as const, error: "" };
  });

export const signOutEverywhere = createServerFn({ method: "POST" }).handler(
  async () => {
    const account = await requireClient();
    await pdb()
      .from("client_accounts")
      .update({
        session_version: account.session_version + 1,
        updated_at: new Date().toISOString(),
      })
      .eq("client_id", account.client_id);
    await clearClientSession();
    await audit({
      actor: "client",
      action: "signed_out_everywhere",
      clientId: account.client_id,
    });
    return { ok: true as const };
  },
);

// ── Viewing rooms ────────────────────────────────────────────────────────

interface RoomRow {
  id: string;
  title: string;
  intro: string;
  kind: string;
  status: string;
  opens_at: string | null;
  closes_at: string | null;
  show_prices?: boolean;
}

function roomIsOpen(r: RoomRow) {
  const now = Date.now();
  return (
    r.status === "open" &&
    (!r.opens_at || Date.parse(r.opens_at) <= now) &&
    (!r.closes_at || Date.parse(r.closes_at) > now)
  );
}

export interface RoomItem {
  id: string;
  artworkId: string | null;
  title: string;
  medium: string;
  year: number | null;
  widthCm: number | null;
  heightCm: number | null;
  price: number | null;
  currency: string;
  image: string;
  note: string;
  status: string | null;
}

export type RoomView =
  | {
      state: "open";
      via: "account" | "link" | "studio";
      room: {
        id: string;
        title: string;
        intro: string;
        kind: string;
        closesAt: string | null;
        showPrices: boolean;
      };
      items: RoomItem[];
      /** Only set for a Studio preview of a room that isn't open to guests. */
      notice: string;
    }
  | {
      state: "locked";
      hasLink: boolean;
      linkProblem: string;
      signedIn: boolean;
      lockedMinutes: number;
    };

async function loadLink(token: string) {
  if (!token || token.length < 20 || token.length > 100) return null;
  const { data } = await pdb()
    .from("viewing_room_links")
    .select("id,room_id,code_hash,expires_at,max_uses,uses,revoked_at")
    .eq("token_hash", await sha256(token))
    .maybeSingle();
  return data as {
    id: string;
    room_id: string;
    code_hash: string;
    expires_at: string;
    max_uses: number | null;
    uses: number;
    revoked_at: string | null;
  } | null;
}

/** Which way, if any, the current visitor may see this room. */
async function roomAccess(roomId: string): Promise<{
  room: RoomRow | null;
  via: "account" | "link" | "studio" | null;
}> {
  const { data, error } = await pdb()
    .from("viewing_rooms")
    .select("id,title,intro,kind,status,opens_at,closes_at,show_prices")
    .eq("id", roomId)
    .maybeSingle();
  fail(error);
  const room = data as RoomRow | null;
  if (!room) return { room: null, via: null };
  if (await isAdminRequest()) return { room, via: "studio" };
  if (!roomIsOpen(room)) return { room, via: null };

  const account = await currentClient();
  if (account) {
    const { data: member } = await pdb()
      .from("viewing_room_members")
      .select("room_id")
      .eq("room_id", roomId)
      .eq("client_id", account.client_id)
      .maybeSingle();
    if (member) return { room, via: "account" };
  }

  const session = await readClientSession().catch(
    () => ({}) as { rooms?: RoomGrant[] },
  );
  const grants = (session.rooms ?? []).filter(
    (g) => g.r === roomId && g.e > Date.now(),
  );
  if (grants.length) {
    const { data: links } = await pdb()
      .from("viewing_room_links")
      .select("id,expires_at,revoked_at")
      .in(
        "id",
        grants.map((g) => g.l),
      )
      .eq("room_id", roomId);
    const live = (
      (links ?? []) as {
        id: string;
        expires_at: string;
        revoked_at: string | null;
      }[]
    ).some((l) => !l.revoked_at && Date.parse(l.expires_at) > Date.now());
    if (live) return { room, via: "link" };
  }
  return { room, via: null };
}

export const getRoom = createServerFn({ method: "GET" })
  .validator((d: { id: string; k?: string }) => ({
    id: text(d?.id, 60),
    k: text(d?.k, 100),
  }))
  .handler(async ({ data }): Promise<RoomView> => {
    const signedIn = Boolean(await currentClient().catch(() => null));
    const locked = {
      state: "locked" as const,
      hasLink: Boolean(data.k),
      linkProblem: "",
      signedIn,
      lockedMinutes: 0,
    };
    if (!/^[0-9a-f-]{36}$/i.test(data.id)) return locked;
    const { room, via } = await roomAccess(data.id);
    if (!room || !via) {
      if (data.k) {
        const link = await loadLink(data.k);
        const problem =
          !link || link.room_id !== data.id || !room || !roomIsOpen(room)
            ? "This invitation isn't valid, or the room is closed."
            : link.revoked_at
              ? "This invitation has been withdrawn."
              : Date.parse(link.expires_at) < Date.now()
                ? "This invitation has expired."
                : link.max_uses != null && link.uses >= link.max_uses
                  ? "This invitation has been used as many times as allowed."
                  : "";
        return { ...locked, linkProblem: problem };
      }
      return locked;
    }

    const { data: itemRows, error } = await pdb()
      .from("viewing_room_items")
      .select("*")
      .eq("room_id", room.id)
      .order("position", { ascending: true });
    fail(error);
    const rows = (itemRows ?? []) as {
      id: string;
      artwork_id: string | null;
      title: string;
      medium: string;
      year: number | null;
      width_cm: number | null;
      height_cm: number | null;
      price: number | null;
      currency: string;
      image_path: string;
      note: string;
    }[];
    const artIds = rows
      .map((r) => r.artwork_id)
      .filter((x): x is string => Boolean(x));
    const { data: arts } = artIds.length
      ? await pdb()
          .from("artworks")
          .select(
            "id,title,medium,year,width_cm,height_cm,price,currency,image_path,status",
          )
          .in("id", artIds)
      : { data: [] };
    const artMap = new Map(
      (
        (arts ?? []) as {
          id: string;
          title: string;
          medium: string;
          year: number;
          width_cm: number | null;
          height_cm: number | null;
          price: number | null;
          currency: string | null;
          image_path: string;
          status: string;
        }[]
      ).map((a) => [a.id, a]),
    );
    const signed = await signPaths(rows.map((r) => r.image_path));
    const showPrices = room.show_prices !== false;
    const items: RoomItem[] = rows.map((r) => {
      const a = r.artwork_id ? artMap.get(r.artwork_id) : undefined;
      // A room may set its own price for a piece; otherwise it inherits the
      // catalogue price — but only from a piece that is actually for sale, so
      // a work in progress never leaks its private future price into a room.
      const price = r.price ?? (a?.status === "available" ? a.price : null) ?? null;
      return {
        id: r.id,
        artworkId: r.artwork_id,
        title: r.title || a?.title || "",
        medium: r.medium || a?.medium || "",
        year: r.year ?? a?.year ?? null,
        widthCm: r.width_cm ?? a?.width_cm ?? null,
        heightCm: r.height_cm ?? a?.height_cm ?? null,
        price: showPrices && price != null ? Number(price) : null,
        currency:
          r.price != null ? r.currency : (a?.currency ?? r.currency ?? "TZS"),
        image: r.image_path
          ? (signed.get(r.image_path) ?? "")
          : (a?.image_path ?? ""),
        note: r.note,
        status: a?.status ?? null,
      };
    });

    if (via !== "studio") {
      const s = await readClientSession().catch(() => ({}) as { cid?: string });
      await audit({
        actor: via === "account" ? "client" : "guest",
        action: "room_viewed",
        roomId: room.id,
        clientId: s.cid ?? null,
      });
    }
    return {
      state: "open",
      via,
      room: {
        id: room.id,
        title: room.title,
        intro: room.intro,
        kind: room.kind,
        closesAt: room.closes_at,
        showPrices,
      },
      items,
      notice:
        via === "studio" && !roomIsOpen(room)
          ? "Studio preview — guests can't see this room right now (it's a draft, closed, or outside its dates)."
          : via === "studio"
            ? "Studio preview."
            : "",
    };
  });

export const unlockRoom = createServerFn({ method: "POST" })
  .validator((d: { id: string; k: string; code: string }) => ({
    id: text(d?.id, 60),
    k: text(d?.k, 100),
    code: normaliseCode(d?.code ?? ""),
  }))
  .handler(async ({ data }) => {
    const ipKey = `room:${clientIp()}`;
    const ipLocked = await lockedMinutes(ipKey);
    if (ipLocked)
      return { ok: false as const, error: "", lockedMinutes: ipLocked };
    const link = await loadLink(data.k);
    const linkKey = link ? `roomlink:${link.id}` : "";
    if (linkKey) {
      const l = await lockedMinutes(linkKey);
      if (l) return { ok: false as const, error: "", lockedMinutes: l };
    }

    const { data: roomData } = await pdb()
      .from("viewing_rooms")
      .select("id,title,intro,kind,status,opens_at,closes_at")
      .eq("id", data.id)
      .maybeSingle();
    const room = roomData as RoomRow | null;
    const usable =
      link &&
      room &&
      link.room_id === room.id &&
      roomIsOpen(room) &&
      !link.revoked_at &&
      Date.parse(link.expires_at) > Date.now() &&
      (link.max_uses == null || link.uses < link.max_uses);
    const codeOk =
      usable &&
      (await keyedHash(`room-code|${link.id}|${data.code}`)) === link.code_hash;

    if (!usable || !codeOk) {
      const r = await recordFailure(ipKey);
      if (linkKey) await recordFailure(linkKey);
      await audit({
        actor: "anon",
        action: "room_code_failed",
        roomId: room?.id ?? null,
      });
      return {
        ok: false as const,
        error: usable
          ? "That access code isn't right."
          : "This invitation can't be used any more.",
        lockedMinutes: r.lockedMinutes,
      };
    }
    await clearFailures(ipKey);
    await pdb()
      .from("viewing_room_links")
      .update({ uses: link.uses + 1 })
      .eq("id", link.id)
      .eq("uses", link.uses);
    const session = await readClientSession().catch(
      () => ({}) as { rooms?: RoomGrant[] },
    );
    const grants = (session.rooms ?? [])
      .filter((g) => g.e > Date.now() && g.r !== room.id)
      .slice(-15);
    grants.push({ l: link.id, r: room.id, e: Date.parse(link.expires_at) });
    await writeClientSession({ rooms: grants });
    await audit({
      actor: "guest",
      action: "room_unlocked",
      roomId: room.id,
      detail: link.id,
    });
    return { ok: true as const, error: "", lockedMinutes: 0 };
  });

/** A guest or client asks about a work in a room; goes to the studio. */
export const askAboutRoomItem = createServerFn({ method: "POST" })
  .validator(
    (d: {
      roomId: string;
      itemId: string;
      name: string;
      contact: string;
      message: string;
    }) => ({
      roomId: text(d?.roomId, 60),
      itemId: text(d?.itemId, 60),
      name: text(d?.name, 120),
      contact: text(d?.contact, 160),
      message: text(d?.message, 2000),
    }),
  )
  .handler(async ({ data }) => {
    const { room, via } = await roomAccess(data.roomId);
    if (!room || !via) throw new Error("This room isn't open to you.");
    const { data: item } = await pdb()
      .from("viewing_room_items")
      .select("id,title,artwork_id")
      .eq("id", data.itemId)
      .eq("room_id", room.id)
      .maybeSingle();
    const it = item as { title: string; artwork_id: string | null } | null;
    if (!it) throw new Error("That work isn't in this room.");
    const account = await currentClient();
    const { count } = await pdb()
      .from("portal_audit")
      .select("id", { count: "exact", head: true })
      .eq("action", "room_enquiry")
      .eq("addr", await addrTag())
      .gte("created_at", new Date(Date.now() - 60 * 60_000).toISOString());
    if ((count ?? 0) >= 10)
      throw new Error(
        "That's a lot of questions in an hour — please try again a little later.",
      );
    const title = it.title || it.artwork_id || "a work";
    if (account) {
      await pdb()
        .from("client_messages")
        .insert({
          client_id: account.client_id,
          sender: "client",
          body: `About "${title}" in the viewing room "${room.title}": ${data.message || "I'm interested in this work."}`,
        });
    } else if (!data.contact) {
      throw new Error("Leave a phone number or email so the studio can reply.");
    }
    const who = account
      ? await clientName(account.client_id)
      : data.name || "A guest";
    await sendOwnerNotice(
      `${who} asked about "${title}" in the viewing room "${room.title}"`,
      [
        `${who} asked about "${title}" in the private viewing room "${room.title}".`,
        ...(data.contact && !account ? [`Reply to: ${data.contact}`] : []),
        ...(data.message ? [`Message: ${data.message}`] : []),
      ],
    );
    await audit({
      actor: account ? "client" : "guest",
      action: "room_enquiry",
      roomId: room.id,
      clientId: account?.client_id ?? null,
      detail: data.itemId,
    });
    return { ok: true as const };
  });
