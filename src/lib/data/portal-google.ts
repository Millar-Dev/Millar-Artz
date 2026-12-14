// Server-only: "Continue with Google" for client accounts. Used by the
// server route handlers in src/routes/account_.google*.tsx — never import
// it from a component.
import {
  getCookie,
  useSession as openSession,
} from "@tanstack/react-start/server";
import {
  audit,
  currentClient,
  fail,
  findInvite,
  pdb,
  writeClientSession,
  type AccountRow,
} from "./portal-core";

/**
 * Google sign-in (OpenID Connect, authorisation-code flow).
 *
 * - Switched on only when GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are set.
 * - A random `state` and `nonce` are kept in a short-lived signed cookie
 *   for the round trip, and both must come back unchanged.
 * - The ID token is taken straight from Google's token endpoint over TLS,
 *   in exchange for the code and the client secret, so it is Google's own
 *   answer; its issuer, audience, expiry, nonce and verified email are all
 *   checked before anything else happens.
 * - Google proves who the person is; it never decides what they may see.
 *   Someone gets in only if the studio invited them: with an open
 *   invitation link (which links their Google account to that client), or
 *   because the Google account — or its verified address — belongs to a
 *   client account that already exists and is switched on. A Google address
 *   that merely matches an enquiry or a CRM record without an account opens
 *   nothing.
 */

export function googleConfigured() {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
  );
}

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const ISSUERS = ["https://accounts.google.com", "accounts.google.com"];

interface OAuthState {
  state?: string;
  nonce?: string;
  invite?: string;
  next?: string;
  /** "link": connect Google to the account that is signed in now. */
  mode?: "signin" | "link";
}

const OAUTH_COOKIE = "miller_oauth";
function oauthConfig() {
  const s = process.env.ADMIN_SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("ADMIN_SESSION_SECRET is not set.");
  return {
    password: `${s}|google-oauth-v1`,
    name: OAUTH_COOKIE,
    maxAge: 10 * 60,
    cookie: {
      httpOnly: true,
      secure: true,
      sameSite: "lax" as const,
      path: "/account/google",
    },
  };
}

/** Pages a sign-in may return to. Anything else goes to the account page. */
export function safeNext(next: string | null | undefined) {
  const n = String(next ?? "");
  return /^\/(sw\/)?(account|rooms\/[0-9a-f-]{36})$/i.test(n) ? n : "";
}

const randomId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");

export function redirectUri(request: Request) {
  return `${new URL(request.url).origin}/account/google/callback`;
}

/** Step 1: send the visitor to Google. */
export async function startGoogle(request: Request) {
  const url = new URL(request.url);
  const lang = url.searchParams.get("lang") === "sw" ? "/sw" : "";
  if (!googleConfigured()) return redirect(`${lang}/account?google=off`);
  const state = randomId();
  const nonce = randomId();
  const session = await openSession<OAuthState>(oauthConfig());
  await session.update({
    state,
    nonce,
    invite: (url.searchParams.get("invite") ?? "").slice(0, 100),
    next: safeNext(url.searchParams.get("next")) || `${lang}/account`,
    mode: url.searchParams.get("mode") === "link" ? "link" : "signin",
  });
  const auth = new URL(AUTH_URL);
  auth.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: redirectUri(request),
    response_type: "code",
    scope: "openid email profile",
    state,
    nonce,
    prompt: "select_account",
  }).toString();
  return redirect(auth.toString());
}

interface IdClaims {
  iss: string;
  aud: string;
  exp: number;
  sub: string;
  email?: string;
  email_verified?: boolean | string;
  nonce?: string;
}

function decodeClaims(idToken: string): IdClaims | null {
  const part = idToken.split(".")[1];
  if (!part) return null;
  try {
    const json = atob(part.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(
      new TextDecoder().decode(Uint8Array.from(json, (c) => c.charCodeAt(0))),
    ) as IdClaims;
  } catch {
    return null;
  }
}

/** Step 2: Google sends the visitor back here. */
export async function finishGoogle(request: Request) {
  const url = new URL(request.url);
  let saved: OAuthState = {};
  if (getCookie(OAUTH_COOKIE)) {
    const session = await openSession<OAuthState>(oauthConfig());
    saved = { ...session.data };
    // One use only.
    await session.clear();
  }
  const next = saved.next || "/account";
  const lang = next.startsWith("/sw/") ? "/sw" : "";
  const back = (code: string) => redirect(`${lang}/account?google=${code}`);

  if (url.searchParams.get("error")) return back("cancelled");
  const code = url.searchParams.get("code");
  if (
    !googleConfigured() ||
    !code ||
    !saved.state ||
    url.searchParams.get("state") !== saved.state
  ) {
    return back("failed");
  }

  let claims: IdClaims | null = null;
  try {
    const res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: redirectUri(request),
        grant_type: "authorization_code",
      }),
    });
    const body = (await res.json()) as { id_token?: string };
    if (res.ok && body.id_token) claims = decodeClaims(body.id_token);
    else console.error("google token exchange failed:", res.status);
  } catch (e) {
    console.error("google token exchange failed:", e);
  }
  if (
    !claims ||
    !ISSUERS.includes(claims.iss) ||
    claims.aud !== process.env.GOOGLE_CLIENT_ID ||
    claims.exp * 1000 < Date.now() ||
    claims.nonce !== saved.nonce ||
    !claims.sub
  ) {
    return back("failed");
  }
  const verified =
    claims.email_verified === true || claims.email_verified === "true";
  const email = verified ? String(claims.email ?? "").toLowerCase() : "";
  const sub = claims.sub;
  const db = pdb();

  // Which client account does this Google account belong to?
  const { data: bySub, error: subError } = await db
    .from("client_accounts")
    .select("*")
    .eq("google_sub", sub)
    .maybeSingle();
  fail(subError);
  let account = bySub as AccountRow | null;

  // Connecting Google from the settings of the account signed in now.
  if (saved.mode === "link") {
    const current = await currentClient();
    if (!current) return back("failed");
    if (account && account.client_id !== current.client_id)
      return back("taken");
    const { error: linkError } = await db
      .from("client_accounts")
      .update({
        google_sub: sub,
        google_email: email,
        updated_at: new Date().toISOString(),
      })
      .eq("client_id", current.client_id);
    // The unique index catches a Google account connected elsewhere meanwhile.
    if (linkError) return back("taken");
    await audit({
      actor: "client",
      action: "google_connected",
      clientId: current.client_id,
    });
    return redirect(`${lang}/account?tab=settings&google=connected`);
  }

  // An open invitation: whoever holds it chose to accept with this Google account.
  if (saved.invite) {
    const invite = await findInvite(saved.invite);
    if (!invite) return back("expired");
    if (account && account.client_id !== invite.client_id) return back("taken");
    const { data: claimed } = await db
      .from("client_invites")
      .update({ used_at: new Date().toISOString() })
      .eq("id", invite.id)
      .is("used_at", null)
      .select("id");
    if (!claimed?.length) return back("expired");
    const { data: existing } = await db
      .from("client_accounts")
      .select("session_version,password_hash")
      .eq("client_id", invite.client_id)
      .maybeSingle();
    const prev = existing as {
      session_version: number;
      password_hash: string;
    } | null;
    const version = (prev?.session_version ?? 0) + 1;
    const { error } = await db.from("client_accounts").upsert(
      {
        client_id: invite.client_id,
        password_hash: prev?.password_hash ?? "",
        session_version: version,
        disabled: false,
        google_sub: sub,
        google_email: email,
        updated_at: new Date().toISOString(),
        last_login_at: new Date().toISOString(),
      },
      { onConflict: "client_id" },
    );
    fail(error);
    await signIn(invite.client_id, version);
    await audit({
      actor: "client",
      action: prev ? "google_linked_by_invite" : "account_created_google",
      clientId: invite.client_id,
    });
    return redirect(next);
  }

  // No invitation: an existing account whose client email is this verified
  // Google address may connect it on first use.
  if (!account && email) {
    const { data: clients } = await db
      .from("clients")
      .select("id")
      .ilike("email", email.replace(/[%_\\]/g, "\\$&"))
      .eq("archived", false)
      .limit(5);
    const ids = ((clients ?? []) as { id: string }[]).map((c) => c.id);
    if (ids.length) {
      const { data: accounts } = await db
        .from("client_accounts")
        .select("*")
        .in("client_id", ids)
        .is("google_sub", null)
        .eq("disabled", false);
      const usable = ((accounts ?? []) as AccountRow[]).filter(
        (a) => a.password_hash,
      );
      // Only when exactly one account fits, so a shared address can't pick
      // someone else's.
      if (usable.length === 1) {
        const { error: linkError } = await db
          .from("client_accounts")
          .update({ google_sub: sub, google_email: email })
          .eq("client_id", usable[0].client_id);
        if (!linkError) {
          account = usable[0];
          await audit({
            actor: "client",
            action: "google_linked_by_email",
            clientId: account.client_id,
          });
        }
      }
    }
  }

  if (!account || account.disabled) {
    await audit({ actor: "anon", action: "google_no_account" });
    return back("no-account");
  }
  await signIn(account.client_id, account.session_version);
  await audit({
    actor: "client",
    action: "signed_in_google",
    clientId: account.client_id,
  });
  return redirect(next);
}

async function signIn(clientId: string, version: number) {
  // Merges into the session, so viewing rooms this browser unlocked stay open.
  await writeClientSession({ cid: clientId, sv: version });
  await pdb()
    .from("client_accounts")
    .update({ last_login_at: new Date().toISOString() })
    .eq("client_id", clientId);
}

function redirect(location: string) {
  return new Response(null, {
    status: 302,
    headers: {
      Location: location,
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
