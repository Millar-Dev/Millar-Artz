// Server-only helpers for the portfolio tables. No server functions here, so
// other src/lib/data modules (artworks.ts) can import it without pulling the
// portfolio's endpoints along.
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseAdmin } from "./supabase";

/** The portfolio tables aren't in the typed schema; read them untyped. */
export const fdb = () => getSupabaseAdmin() as unknown as SupabaseClient;

export const PORTFOLIO_NOT_READY =
  /portfolio_(state|projects).*(does not exist|schema cache)|schema cache.*portfolio/i;

type Json = Record<string, unknown>;

/** Every place an artwork id is kept, in a portfolio state or a project. */
function renameInState(data: Json, from: string, to: string) {
  let changed = false;
  if (data.coverId === from) {
    data.coverId = to;
    changed = true;
  }
  for (const list of ["works", "process"] as const) {
    const items = Array.isArray(data[list]) ? (data[list] as Json[]) : [];
    for (const item of items) {
      const key = list === "works" ? "id" : "artworkId";
      if (item?.[key] === from) {
        item[key] = to;
        changed = true;
      }
    }
  }
  return changed;
}

function renameInProject(data: Json | null, from: string, to: string) {
  if (!data || !Array.isArray(data.artworkIds)) return false;
  const ids = data.artworkIds as string[];
  if (!ids.includes(from)) return false;
  data.artworkIds = ids.map((x) => (x === from ? to : x));
  return true;
}

/**
 * A renamed artwork moves to a new id. Follow it into the portfolio's draft,
 * its published copy and every project, so a rename never silently drops a
 * piece from the exhibition. Before the portfolio tables exist this is a
 * no-op. A deleted artwork needs nothing: readers skip ids that no longer
 * exist.
 */
export async function renamePortfolioArtwork(from: string, to: string) {
  const db = fdb();
  const now = new Date().toISOString();
  const { data: states, error } = await db
    .from("portfolio_state")
    .select("id,data");
  if (error) return;
  for (const row of (states ?? []) as { id: string; data: Json }[]) {
    const data = row.data ?? {};
    if (renameInState(data, from, to))
      await db
        .from("portfolio_state")
        .update({ data, updated_at: now })
        .eq("id", row.id);
  }
  const { data: projects } = await db
    .from("portfolio_projects")
    .select("id,draft,live");
  for (const p of (projects ?? []) as {
    id: string;
    draft: Json;
    live: Json | null;
  }[]) {
    const a = renameInProject(p.draft, from, to);
    const b = renameInProject(p.live, from, to);
    if (a || b)
      await db
        .from("portfolio_projects")
        .update({ draft: p.draft, live: p.live })
        .eq("id", p.id);
  }
}
