// Server-only helpers for client accounts and viewing rooms. Import this
// only from other src/lib/data/*.ts files, and call it only inside a
// createServerFn handler — never from a route or component.
import {
  getCookie,
  getRequestHeader,
  getRequestIP,
  getSession,
  useSession as openSession,
} from "@tanstack/react-start/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseAdmin } from "./supabase";

/**
 * The portal's tables are new (supabase/migrations/20261214_client_portal.sql)
 * and kept out of the typed schema in supabase.ts; every query here names
 * its columns and casts the rows it reads.
 */
export const pdb = () => getSupabaseAdmin() as unknown as SupabaseClient;

export const PRIVATE_BUCKET = "client-private";

const NOT_READY =
  /relation .*(client_accounts|client_invites|client_saved|client_messages|commission_updates|viewing_room|portal_audit|clients|commissions).* does not exist|schema cache|Bucket not found/i;

export function fail(error: { message: string } | null | undefined) {
  if (!error) return;
  if (NOT_READY.test(error.message)) {
    throw new Error(
      "Client accounts need one database step first: run supabase/migrations/20261214_client_portal.sql in the Supabase SQL editor.",
    );
  }
  throw new Error(error.message);
}

export const text = (v: unknown, max: number) =>
  String(v ?? "")
    .trim()
    .slice(0, max);

// ── Secrets and hashes ───────────────────────────────────────────────────

function secret() {
  const s = process.env.ADMIN_SESSION_SECRET;
  if (!s || s.length < 32) {
    throw new Error(
      "ADMIN_SESSION_SECRET must be set to a random string of at least 32 characters.",
    );
  }
  return s;
}

const enc = new TextEncoder();
const hex = (buf: ArrayBuffer) =>
  Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join(
    "",
  );
const b64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
const fromB64url = (s: string) =>
  Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) =>
    c.charCodeAt(0),
  );

export async function sha256(input: string) {
  return hex(await crypto.subtle.digest("SHA-256", enc.encode(input)));
}

/** A keyed hash, so a leaked table of hashes can't be checked offline. */
export async function keyedHash(input: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return hex(await crypto.subtle.sign("HMAC", key, enc.encode(input)));
}

/** 32 random bytes, URL-safe: the secret part of an invitation link. */
export function newToken() {
  return b64url(crypto.getRandomValues(new Uint8Array(32)));
}

/** An access code read aloud or typed from a message: no 0/O, 1/I/L. */
export function newAccessCode() {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join(
    "",
  );
  return `${chars.slice(0, 4)}-${chars.slice(4)}`;
}
export const normaliseCode = (code: string) =>
  String(code ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 16);

const PBKDF2_ROUNDS = 210_000;

export async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const bits = await pbkdf2(password, salt, PBKDF2_ROUNDS);
  return `pbkdf2$${PBKDF2_ROUNDS}$${b64url(salt)}$${b64url(bits)}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [scheme, rounds, salt, hash] = stored.split("$");
  if (scheme !== "pbkdf2" || !rounds || !salt || !hash) {
    // Spend the same time as a real check so timing doesn't tell.
    await pbkdf2(password, new Uint8Array(16), PBKDF2_ROUNDS);
    return false;
  }
  const bits = await pbkdf2(password, fromB64url(salt), Number(rounds));
  const expected = fromB64url(hash);
  if (bits.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < bits.length; i++) diff |= bits[i] ^ expected[i];
  return diff === 0;
}

async function pbkdf2(password: string, salt: Uint8Array, rounds: number) {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  return new Uint8Array(
    await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        hash: "SHA-256",
        salt: salt as BufferSource,
        iterations: rounds,
      },
      key,
      256,
    ),
  );
}

export const PASSWORD_MIN = 10;
export function passwordProblem(password: string) {
  if (password.length < PASSWORD_MIN)
    return `Use at least ${PASSWORD_MIN} characters.`;
  if (password.length > 200) return "That password is too long.";
  return "";
}

// ── Request details ──────────────────────────────────────────────────────

/** Vercel sets x-real-ip itself, so a visitor can't spoof it. */
export function clientIp() {
  return (
    getRequestHeader("x-real-ip") || getRequestIP({ xForwardedFor: true }) || ""
  );
}

/** A salted hash of the address, for the audit log — never the IP itself. */
export async function addrTag() {
  return (await keyedHash(`addr|${clientIp() || "unknown"}`)).slice(0, 16);
}

// ── Sessions ─────────────────────────────────────────────────────────────

export interface RoomGrant {
  /** The invitation link that opened it. */
  l: string;
  r: string;
  /** Expiry, ms since epoch: the link's own expiry. */
  e: number;
}
export interface ClientSessionData {
  cid?: string;
  /** Matches client_accounts.session_version while the session is valid. */
  sv?: number;
  rooms?: RoomGrant[];
}

const CLIENT_COOKIE = "miller_client";

export function clientSessionConfig() {
  return {
    // A different cookie and key from the Studio's, so neither session can
    // stand in for the other.
    password: `${secret()}|client-portal-v1`,
    name: CLIENT_COOKIE,
    maxAge: 60 * 60 * 24 * 30,
    cookie: {
      httpOnly: true,
      secure: true,
      sameSite: "lax" as const,
      path: "/",
    },
  };
}

export async function readClientSession(): Promise<ClientSessionData> {
  // Reading a session that doesn't exist yet would create one and set a
  // cookie; a visitor who hasn't signed in or opened a room gets none.
  if (!getCookie(CLIENT_COOKIE)) return {};
  const session = await getSession<ClientSessionData>(clientSessionConfig());
  return session.data;
}

/** Removes the session cookie altogether. */
export async function clearClientSession() {
  if (!getCookie(CLIENT_COOKIE)) return;
  const session = await openSession<ClientSessionData>(clientSessionConfig());
  await session.clear();
}

/** Merges into the session; pass a field as undefined to drop it. */
export async function writeClientSession(data: ClientSessionData) {
  // useSession() (not getSession()) returns the manager that can write.
  const session = await openSession<ClientSessionData>(clientSessionConfig());
  await session.update(data);
}

/** An invitation that can still be used, or null. */
export async function findInvite(token: string) {
  if (!token || token.length < 20 || token.length > 100) return null;
  const { data, error } = await pdb()
    .from("client_invites")
    .select("id,client_id,expires_at,used_at,revoked_at")
    .eq("token_hash", await sha256(token))
    .maybeSingle();
  fail(error);
  const row = data as {
    id: string;
    client_id: string;
    expires_at: string;
    used_at: string | null;
    revoked_at: string | null;
  } | null;
  if (
    !row ||
    row.used_at ||
    row.revoked_at ||
    Date.parse(row.expires_at) < Date.now()
  )
    return null;
  return row;
}

export interface AccountRow {
  client_id: string;
  password_hash: string;
  session_version: number;
  disabled: boolean;
  contact_pref: string;
  notify_progress: boolean;
  notify_rooms: boolean;
  notify_news: boolean;
  lang: string;
  last_login_at: string | null;
  /** Added by 20261215_client_google.sql; absent before it runs. */
  google_sub?: string | null;
  google_email?: string;
}

/** The signed-in client, or null. Checks the account on every call, so a
 *  disabled account or a changed password ends older sessions at once. */
export async function currentClient() {
  let data: ClientSessionData;
  try {
    data = await readClientSession();
  } catch {
    return null;
  }
  if (!data.cid) return null;
  const { data: acct, error } = await pdb()
    .from("client_accounts")
    .select("*")
    .eq("client_id", data.cid)
    .maybeSingle();
  if (error || !acct) return null;
  const account = acct as AccountRow;
  if (account.disabled || account.session_version !== data.sv) return null;
  return account;
}

export async function requireClient() {
  const account = await currentClient();
  if (!account) throw new Error("Please sign in again.");
  return account;
}

// ── Audit ────────────────────────────────────────────────────────────────

export async function audit(entry: {
  actor: "client" | "guest" | "studio" | "anon";
  action: string;
  clientId?: string | null;
  roomId?: string | null;
  detail?: string;
}) {
  try {
    await pdb()
      .from("portal_audit")
      .insert({
        actor: entry.actor,
        action: entry.action,
        client_id: entry.clientId ?? null,
        room_id: entry.roomId ?? null,
        detail: (entry.detail ?? "").slice(0, 300),
        addr: await addrTag(),
      });
  } catch (e) {
    // The log must never stop the action it records.
    console.error("portal audit failed:", e);
  }
}

// ── Private files ────────────────────────────────────────────────────────

const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

/** Stores an image in the private bucket and returns its storage path. */
export async function storePrivateImage(file: unknown, folder: string) {
  if (!(file instanceof File)) throw new Error("No photo was attached.");
  const ext = IMAGE_TYPES[file.type];
  if (!ext) throw new Error("Use a JPEG, PNG, WebP or AVIF photo.");
  if (file.size > 15 * 1024 * 1024)
    throw new Error("That photo is over 15 MB.");
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await pdb()
    .storage.from(PRIVATE_BUCKET)
    .upload(path, new Uint8Array(await file.arrayBuffer()), {
      contentType: file.type,
    });
  fail(error);
  return path;
}

/**
 * Short-lived links to private files. Paths that are already full URLs
 * (works from the public archive) pass through unchanged.
 */
export async function signPaths(paths: string[], seconds = 60 * 60) {
  const out = new Map<string, string>();
  const privatePaths = [
    ...new Set(
      paths.filter((p) => p && !/^https?:\/\//.test(p) && !p.startsWith("/")),
    ),
  ];
  for (const p of paths) if (p && !privatePaths.includes(p)) out.set(p, p);
  if (privatePaths.length) {
    const { data, error } = await pdb()
      .storage.from(PRIVATE_BUCKET)
      .createSignedUrls(privatePaths, seconds);
    if (error) console.error("signing private images failed:", error.message);
    for (const row of data ?? [])
      if (row.path && row.signedUrl) out.set(row.path, row.signedUrl);
  }
  return out;
}

export async function removePrivateFile(path: string) {
  if (!path || /^https?:\/\//.test(path) || path.startsWith("/")) return;
  await pdb().storage.from(PRIVATE_BUCKET).remove([path]);
}
