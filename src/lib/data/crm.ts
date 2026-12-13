import { createServerFn } from "@tanstack/react-start";
import { requireAdmin } from "./admin-session";
import { getSupabaseAdmin, isSupabaseConfigured } from "./supabase";

/**
 * The studio's CRM: clients, their commissions, and the contact history.
 *
 * Studio-only from end to end: every function here starts with
 * requireAdmin(), the tables have row-level security with no public policy,
 * and nothing in this file is imported by a public page. Client notes are
 * never shown to clients — there is no client-facing view of any of it.
 *
 * Money is kept deliberately light: a commission carries its quotation and
 * the deposit asked for; payments are timeline entries with an amount; the
 * balance is the quotation less what has been recorded as paid. Invoices
 * and bookkeeping stay in Easelbook.
 *
 * Until supabase/migrations/20261213_crm.sql has been run, the Studio pages
 * say so instead of failing.
 */

export const STAGES = [
  { key: "new", label: "New inquiry" },
  { key: "review", label: "Under review" },
  { key: "consultation", label: "Consultation" },
  { key: "quoted", label: "Quotation sent" },
  { key: "awaiting_approval", label: "Awaiting approval" },
  { key: "deposit_received", label: "Deposit received" },
  { key: "in_progress", label: "In progress" },
  { key: "client_review", label: "Awaiting client approval" },
  { key: "completed", label: "Completed" },
  { key: "delivered", label: "Delivered" },
  { key: "archived", label: "Archived" },
] as const;
export type StageKey = (typeof STAGES)[number]["key"];
export const stageLabel = (k: string) =>
  STAGES.find((s) => s.key === k)?.label ?? k;
/** Stages that count as "active work" in the summaries. */
export const ACTIVE_STAGES: StageKey[] = [
  "new",
  "review",
  "consultation",
  "quoted",
  "awaiting_approval",
  "deposit_received",
  "in_progress",
  "client_review",
];

export const CLIENT_KINDS = [
  { key: "collector", label: "Collector" },
  { key: "commission", label: "Commission client" },
  { key: "business", label: "Business" },
  { key: "other", label: "Other" },
] as const;

export const ACTIVITY_KINDS = [
  { key: "note", label: "Note" },
  { key: "call", label: "Call" },
  { key: "whatsapp", label: "WhatsApp" },
  { key: "email", label: "Email" },
  { key: "meeting", label: "Meeting" },
  { key: "quote", label: "Quotation" },
  { key: "payment", label: "Payment received" },
] as const;

export interface ClientRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  kind: string;
  organisation: string;
  location: string;
  notes: string;
  archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface CommissionRow {
  id: string;
  client_id: string;
  title: string;
  type: string;
  description: string;
  stage: StageKey;
  stage_changed_at: string;
  budget: string;
  quote_amount: number | null;
  quote_currency: string;
  quote_sent_on: string | null;
  deposit_amount: number | null;
  due_date: string | null;
  inquiry_id: string | null;
  artwork_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ActivityRow {
  id: string;
  client_id: string;
  commission_id: string | null;
  kind: string;
  body: string;
  amount: number | null;
  occurred_at: string;
  created_at: string;
}

/** A commission as the board shows it: with its client's name and what has
 *  been paid so far. */
export interface CommissionCard extends CommissionRow {
  client_name: string;
  paid: number;
}

const NOT_READY =
  /relation .*(clients|commissions|client_activities).* does not exist|schema cache|column .*client_id/i;
const db = () => getSupabaseAdmin();
const num = (v: unknown) =>
  v == null || v === "" || Number.isNaN(Number(v)) ? null : Number(v);
const text = (v: unknown, max: number) =>
  String(v ?? "")
    .trim()
    .slice(0, max);
const isoDate = (v: unknown) =>
  /^\d{4}-\d{2}-\d{2}$/.test(String(v ?? "")) ? String(v) : null;
const isStage = (v: unknown): v is StageKey => STAGES.some((s) => s.key === v);

function fail(error: { message: string } | null) {
  if (!error) return;
  if (NOT_READY.test(error.message)) {
    throw new Error(
      "The CRM needs one database step first: run supabase/migrations/20261213_crm.sql in the Supabase SQL editor.",
    );
  }
  throw new Error(error.message);
}

async function paidByCommission(ids: string[]) {
  const paid = new Map<string, number>();
  if (!ids.length) return paid;
  const { data, error } = await db()
    .from("client_activities")
    .select("commission_id,amount")
    .eq("kind", "payment")
    .in("commission_id", ids);
  fail(error);
  for (const r of (data ?? []) as {
    commission_id: string | null;
    amount: number | null;
  }[]) {
    if (r.commission_id)
      paid.set(
        r.commission_id,
        (paid.get(r.commission_id) ?? 0) + Number(r.amount ?? 0),
      );
  }
  return paid;
}

// ── Board ────────────────────────────────────────────────────────────────

export const listCommissions = createServerFn({ method: "GET" }).handler(
  async (): Promise<{
    ready: boolean;
    commissions: CommissionCard[];
    clients: ClientRow[];
  }> => {
    await requireAdmin();
    if (!isSupabaseConfigured())
      return { ready: false, commissions: [], clients: [] };
    const [c, k] = await Promise.all([
      db()
        .from("commissions")
        .select("*")
        .order("stage_changed_at", { ascending: false }),
      db().from("clients").select("*").order("name"),
    ]);
    if (c.error && NOT_READY.test(c.error.message))
      return { ready: false, commissions: [], clients: [] };
    fail(c.error);
    fail(k.error);
    const clients = (k.data ?? []) as ClientRow[];
    const rows = (c.data ?? []) as CommissionRow[];
    const paid = await paidByCommission(rows.map((r) => r.id));
    const name = new Map(clients.map((x) => [x.id, x.name]));
    return {
      ready: true,
      clients,
      commissions: rows.map((r) => ({
        ...r,
        client_name: name.get(r.client_id) ?? "—",
        paid: paid.get(r.id) ?? 0,
      })),
    };
  },
);

// ── Clients ──────────────────────────────────────────────────────────────

export interface ClientSummary extends ClientRow {
  active: number;
  total: number;
  last_contact: string | null;
}

export const listClients = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ ready: boolean; clients: ClientSummary[] }> => {
    await requireAdmin();
    if (!isSupabaseConfigured()) return { ready: false, clients: [] };
    const [k, c, a] = await Promise.all([
      db().from("clients").select("*").order("name"),
      db().from("commissions").select("client_id,stage"),
      db()
        .from("client_activities")
        .select("client_id,occurred_at")
        .order("occurred_at", { ascending: false }),
    ]);
    if (k.error && NOT_READY.test(k.error.message))
      return { ready: false, clients: [] };
    fail(k.error);
    fail(c.error);
    fail(a.error);
    const comms = (c.data ?? []) as { client_id: string; stage: StageKey }[];
    const last = new Map<string, string>();
    for (const r of (a.data ?? []) as {
      client_id: string;
      occurred_at: string;
    }[])
      if (!last.has(r.client_id)) last.set(r.client_id, r.occurred_at);
    return {
      ready: true,
      clients: ((k.data ?? []) as ClientRow[]).map((x) => ({
        ...x,
        total: comms.filter((m) => m.client_id === x.id).length,
        active: comms.filter(
          (m) => m.client_id === x.id && ACTIVE_STAGES.includes(m.stage),
        ).length,
        last_contact: last.get(x.id) ?? null,
      })),
    };
  },
);

export interface ClientProfile {
  client: ClientRow;
  commissions: CommissionCard[];
  activities: ActivityRow[];
  /** Enquiries sent from the client's email address. */
  inquiries: {
    id: string;
    subject: string;
    style: string;
    created_at: string;
    handled: boolean;
  }[];
  certificates: {
    number: string;
    title: string;
    issued_on: string;
    status: string;
  }[];
}

export const getClientProfile = createServerFn({ method: "GET" })
  .validator((id: string) => String(id).slice(0, 60))
  .handler(async ({ data: id }): Promise<ClientProfile | null> => {
    await requireAdmin();
    const { data: client, error } = await db()
      .from("clients")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    fail(error);
    if (!client) return null;
    const email = (client as ClientRow).email.trim().toLowerCase();
    const [c, a, i, cert] = await Promise.all([
      db()
        .from("commissions")
        .select("*")
        .eq("client_id", id)
        .order("created_at", { ascending: false }),
      db()
        .from("client_activities")
        .select("*")
        .eq("client_id", id)
        .order("occurred_at", { ascending: false })
        .limit(300),
      email
        ? db()
            .from("inquiries")
            .select("id,subject,style,created_at,handled")
            .ilike("email", email)
            .order("created_at", { ascending: false })
        : Promise.resolve({ data: [], error: null }),
      db()
        .from("certificates")
        .select("number,title,issued_on,status")
        .eq("client_id", id)
        .order("issued_on", { ascending: false }),
    ]);
    fail(c.error);
    fail(a.error);
    fail(i.error);
    const rows = (c.data ?? []) as CommissionRow[];
    const paid = await paidByCommission(rows.map((r) => r.id));
    return {
      client: client as ClientRow,
      commissions: rows.map((r) => ({
        ...r,
        client_name: (client as ClientRow).name,
        paid: paid.get(r.id) ?? 0,
      })),
      activities: (a.data ?? []) as ActivityRow[],
      inquiries: (i.data ?? []) as ClientProfile["inquiries"],
      // Before the certificates migration this table may not exist yet.
      certificates: cert.error
        ? []
        : ((cert.data ?? []) as ClientProfile["certificates"]),
    };
  });

export interface ClientInput {
  id?: string;
  name: string;
  email?: string;
  phone?: string;
  kind?: string;
  organisation?: string;
  location?: string;
  notes?: string;
  archived?: boolean;
}

export const saveClient = createServerFn({ method: "POST" })
  .validator((input: ClientInput) => input)
  .handler(async ({ data: input }) => {
    await requireAdmin();
    const name = text(input.name, 160);
    if (!name) throw new Error("A client needs a name.");
    const email = text(input.email, 255).toLowerCase();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      throw new Error("That email address doesn't look right.");
    const row = {
      name,
      email,
      phone: text(input.phone, 60),
      kind: CLIENT_KINDS.some((k) => k.key === input.kind)
        ? (input.kind as string)
        : "commission",
      organisation: text(input.organisation, 160),
      location: text(input.location, 160),
      notes: text(input.notes, 5000),
      archived: Boolean(input.archived),
      updated_at: new Date().toISOString(),
    };
    const q = input.id
      ? db().from("clients").update(row).eq("id", input.id).select("*").single()
      : db().from("clients").insert(row).select("*").single();
    const { data, error } = await q;
    fail(error);
    return data as ClientRow;
  });

// ── Commissions ──────────────────────────────────────────────────────────

export interface CommissionInput {
  id?: string;
  client_id: string;
  title: string;
  type?: string;
  description?: string;
  budget?: string;
  quote_amount?: number | string | null;
  quote_currency?: string;
  quote_sent_on?: string | null;
  deposit_amount?: number | string | null;
  due_date?: string | null;
  artwork_id?: string | null;
  inquiry_id?: string | null;
}

export const saveCommission = createServerFn({ method: "POST" })
  .validator((input: CommissionInput) => input)
  .handler(async ({ data: input }) => {
    await requireAdmin();
    const title = text(input.title, 200);
    if (!title) throw new Error("Give the commission a short title.");
    if (!input.client_id) throw new Error("Choose the client.");
    const row = {
      client_id: input.client_id,
      title,
      type: text(input.type, 80),
      description: text(input.description, 5000),
      budget: text(input.budget, 160),
      quote_amount: num(input.quote_amount),
      quote_currency: text(input.quote_currency, 3).toUpperCase() || "TZS",
      quote_sent_on: isoDate(input.quote_sent_on),
      deposit_amount: num(input.deposit_amount),
      due_date: isoDate(input.due_date),
      artwork_id: text(input.artwork_id, 120) || null,
      updated_at: new Date().toISOString(),
    };
    if (input.id) {
      const { data, error } = await db()
        .from("commissions")
        .update(row)
        .eq("id", input.id)
        .select("*")
        .single();
      fail(error);
      return data as CommissionRow;
    }
    const { data, error } = await db()
      .from("commissions")
      .insert({ ...row, inquiry_id: input.inquiry_id || null })
      .select("*")
      .single();
    fail(error);
    await db()
      .from("client_activities")
      .insert({
        client_id: input.client_id,
        commission_id: (data as CommissionRow).id,
        kind: "stage",
        body: `Commission opened: ${title}`,
      });
    return data as CommissionRow;
  });

/** Moves a commission to another stage and writes it into the timeline. */
export const setCommissionStage = createServerFn({ method: "POST" })
  .validator((input: { id: string; stage: string }) => input)
  .handler(async ({ data }) => {
    await requireAdmin();
    if (!isStage(data.stage)) throw new Error("Unknown stage.");
    const { data: row, error } = await db()
      .from("commissions")
      .update({
        stage: data.stage,
        stage_changed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", data.id)
      .select("*")
      .single();
    fail(error);
    const c = row as CommissionRow;
    await db()
      .from("client_activities")
      .insert({
        client_id: c.client_id,
        commission_id: c.id,
        kind: "stage",
        body: `${c.title}: moved to “${stageLabel(c.stage)}”`,
      });
    return c;
  });

// ── Timeline ─────────────────────────────────────────────────────────────

export interface ActivityInput {
  client_id: string;
  commission_id?: string | null;
  kind: string;
  body: string;
  amount?: number | string | null;
  occurred_at?: string | null;
}

export const addActivity = createServerFn({ method: "POST" })
  .validator((input: ActivityInput) => input)
  .handler(async ({ data }) => {
    await requireAdmin();
    if (!ACTIVITY_KINDS.some((k) => k.key === data.kind))
      throw new Error("Unknown entry type.");
    const body = text(data.body, 4000);
    const amount = num(data.amount);
    if (!body && amount == null) throw new Error("Write what happened.");
    if (data.kind === "payment" && (amount == null || amount <= 0))
      throw new Error("A payment needs an amount.");
    if (data.kind === "payment" && !data.commission_id)
      throw new Error("Choose which commission the payment is for.");
    const occurred =
      data.occurred_at && !Number.isNaN(Date.parse(data.occurred_at))
        ? new Date(data.occurred_at).toISOString()
        : new Date().toISOString();
    const { data: row, error } = await db()
      .from("client_activities")
      .insert({
        client_id: data.client_id,
        commission_id: data.commission_id || null,
        kind: data.kind,
        body,
        amount,
        occurred_at: occurred,
      })
      .select("*")
      .single();
    fail(error);
    // A quotation entry with an amount also updates the commission's quote.
    if (data.kind === "quote" && data.commission_id && amount != null) {
      await db()
        .from("commissions")
        .update({
          quote_amount: amount,
          quote_sent_on: occurred.slice(0, 10),
          updated_at: new Date().toISOString(),
        })
        .eq("id", data.commission_id);
    }
    return row as ActivityRow;
  });

export const deleteActivity = createServerFn({ method: "POST" })
  .validator((id: string) => String(id))
  .handler(async ({ data: id }) => {
    await requireAdmin();
    // Stage changes are the record of the project and stay.
    const { error } = await db()
      .from("client_activities")
      .delete()
      .eq("id", id)
      .neq("kind", "stage");
    fail(error);
    return { ok: true as const };
  });

// ── From an enquiry ──────────────────────────────────────────────────────

/**
 * Turns an enquiry into a tracked commission: finds the client by email (or
 * creates one from the enquiry), opens a commission with the enquiry's
 * details, notes it on the timeline, and marks the enquiry handled.
 * Running it twice on the same enquiry returns the existing commission.
 */
export const convertInquiry = createServerFn({ method: "POST" })
  .validator((id: string) => String(id))
  .handler(async ({ data: id }) => {
    await requireAdmin();
    const { data: inq, error } = await db()
      .from("inquiries")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    fail(error);
    if (!inq) throw new Error("That enquiry no longer exists.");
    const { data: existing, error: exErr } = await db()
      .from("commissions")
      .select("*")
      .eq("inquiry_id", id)
      .maybeSingle();
    fail(exErr);
    if (existing) return existing as CommissionRow;

    const email = String(inq.email ?? "")
      .trim()
      .toLowerCase();
    let clientId: string | null = null;
    if (email) {
      const { data: found } = await db()
        .from("clients")
        .select("id")
        .ilike("email", email)
        .limit(1);
      clientId = (found?.[0] as { id: string } | undefined)?.id ?? null;
    }
    if (!clientId) {
      const { data: created, error: cErr } = await db()
        .from("clients")
        .insert({
          name: text(inq.full_name, 160) || email || "Unnamed client",
          email,
          phone: text(inq.phone, 60),
          kind: "commission",
        })
        .select("id")
        .single();
      fail(cErr);
      clientId = (created as { id: string }).id;
    }
    const subject = text(inq.subject, 200);
    const title =
      subject.replace(
        /^(Commission request|Commission inquiry)\s*[—-]\s*/i,
        "",
      ) ||
      text(inq.style, 80) ||
      "Commission";
    const { data: com, error: mErr } = await db()
      .from("commissions")
      .insert({
        client_id: clientId,
        title: title.slice(0, 200),
        type: text(inq.style, 80),
        description: text(inq.message, 5000),
        budget: [
          text(inq.budget, 160),
          text(inq.timeline, 160) && `Timeline: ${text(inq.timeline, 160)}`,
        ]
          .filter(Boolean)
          .join(" · "),
        inquiry_id: id,
      })
      .select("*")
      .single();
    fail(mErr);
    await db()
      .from("client_activities")
      .insert({
        client_id: clientId,
        commission_id: (com as CommissionRow).id,
        kind: "stage",
        body: `Opened from the website enquiry of ${String(inq.created_at).slice(0, 10)}`,
        occurred_at: inq.created_at as string,
      });
    await db().from("inquiries").update({ handled: true }).eq("id", id);
    return com as CommissionRow;
  });

/** For linking a certificate to a client in the Studio. */
export const listClientNames = createServerFn({ method: "GET" }).handler(
  async () => {
    await requireAdmin();
    if (!isSupabaseConfigured()) return [] as { id: string; name: string }[];
    const { data, error } = await db()
      .from("clients")
      .select("id,name")
      .eq("archived", false)
      .order("name");
    if (error) return [] as { id: string; name: string }[];
    return (data ?? []) as { id: string; name: string }[];
  },
);
