import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { requireAdmin } from "./admin-session";
import { getSupabaseAdmin, isSupabaseConfigured, type ClientErrorRow } from "./supabase";

/**
 * Client-side error reporting. The browser reports uncaught errors and
 * unhandled promise rejections to `logClientError`; they are stored in the
 * studio's own database (never a third party), so a crash that only happens in
 * a visitor's browser is visible instead of silent. Server-side errors are
 * already captured by the host; this closes the browser-side gap.
 *
 * Privacy matches the analytics stance: no cookie, no IP, nothing the visitor
 * typed — only the error and coarse device/country context from the request.
 */

const BOT_UA =
  /bot|crawl|spider|slurp|mediapartners|facebookexternalhit|whatsapp\/|telegrambot|headless|lighthouse|pagespeed|pingdom|uptime|monitor|curl|wget|python|axios|node-fetch|go-http|java\/|preview/i;

function deviceOf(ua: string) {
  if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua)) return "tablet";
  if (/Mobi|iPhone|iPod|Android|BlackBerry|IEMobile|Opera Mini/i.test(ua)) return "mobile";
  return "desktop";
}

function browserOf(ua: string) {
  if (/Edg\//i.test(ua)) return "Edge";
  if (/OPR\/|Opera/i.test(ua)) return "Opera";
  if (/SamsungBrowser/i.test(ua)) return "Samsung Internet";
  if (/Chrome\//i.test(ua)) return "Chrome";
  if (/Firefox\//i.test(ua)) return "Firefox";
  if (/Safari\//i.test(ua)) return "Safari";
  return "Other";
}

function isMissingTable(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    /client_errors/.test(error.message ?? "")
  );
}

const clip = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");
const asInt = (v: unknown) =>
  typeof v === "number" && Number.isFinite(v) ? Math.trunc(v) : null;

interface ErrorInput {
  kind: "error" | "unhandledrejection";
  message: string;
  source?: string;
  line?: number;
  col?: number;
  stack?: string;
  path?: string;
}

/** Public — called by the browser's error reporter. Never throws. */
export const logClientError = createServerFn({ method: "POST" })
  .validator((input: ErrorInput) => input)
  .handler(async ({ data }) => {
    try {
      if (!isSupabaseConfigured()) return { ok: false as const };
      const ua = getRequestHeader("user-agent") ?? "";
      if (!ua || BOT_UA.test(ua)) return { ok: false as const };

      const message = clip(data.message, 1000);
      if (!message) return { ok: false as const };
      const path = clip(data.path, 200) || "/";
      // The studio and its API aren't visitor pages; errors there are the
      // owner's own and not what this log is for.
      if (path.startsWith("/studio") || path.startsWith("/api")) return { ok: false as const };

      const row: Omit<ClientErrorRow, "id" | "created_at"> = {
        kind: data.kind === "unhandledrejection" ? "unhandledrejection" : "error",
        message,
        source: clip(data.source, 300),
        line: asInt(data.line),
        col: asInt(data.col),
        stack: clip(data.stack, 4000),
        path,
        device: deviceOf(ua),
        browser: browserOf(ua),
        country: clip(getRequestHeader("x-vercel-ip-country"), 2).toUpperCase(),
        release: clip(process.env.VERCEL_GIT_COMMIT_SHA, 40),
      };
      const { error } = await getSupabaseAdmin().from("client_errors").insert(row);
      if (error && !isMissingTable(error)) {
        console.error("client error log insert failed:", error.message);
      }
      return { ok: !error };
    } catch (err) {
      console.error("client error log failed:", err);
      return { ok: false as const };
    }
  });

/** Admin — the most recent reported client errors, newest first. */
export const recentClientErrors = createServerFn({ method: "GET" })
  .validator((input: { limit?: number } | undefined) => input ?? {})
  .handler(async ({ data }): Promise<ClientErrorRow[]> => {
    await requireAdmin();
    if (!isSupabaseConfigured()) return [];
    const limit = Math.min(Math.max(data.limit ?? 100, 1), 500);
    const { data: rows, error } = await getSupabaseAdmin()
      .from("client_errors")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) {
      if (!isMissingTable(error)) console.error("client error read failed:", error.message);
      return [];
    }
    return rows ?? [];
  });
