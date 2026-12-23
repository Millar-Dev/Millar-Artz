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

/** Every place an artwork id is kept in a portfolio state. `to` null means
 *  the artwork was deleted: it leaves the selection, the cover and any
 *  process-photo link. */
function replaceInState(data: Json, from: string, to: string | null) {
  let changed = false;
  if (data.coverId === from) {
    data.coverId = to;
    changed = true;
  }
  if (Array.isArray(data.works)) {
    const works = data.works as Json[];
    if (works.some((w) => w?.id === from)) {
      data.works = to
        ? works.map((w) => (w?.id === from ? { ...w, id: to } : w))
        : works.filter((w) => w?.id !== from);
      changed = true;
    }
  }
  if (Array.isArray(data.process)) {
    for (const step of data.process as Json[]) {
      if (step?.artworkId === from) {
        step.artworkId = to;
        changed = true;
      }
    }
  }
  return changed;
}

function replaceInProject(data: Json | null, from: string, to: string | null) {
  if (!data || !Array.isArray(data.artworkIds)) return false;
  const ids = data.artworkIds as string[];
  if (!ids.includes(from)) return false;
  data.artworkIds = to
    ? ids.map((x) => (x === from ? to : x))
    : ids.filter((x) => x !== from);
  return true;
}

/**
 * Follow an artwork's id change into the portfolio's draft, its published
 * copy and every project. A rename (`to` set) keeps the piece in place; a
 * delete (`to` null) takes it out, so a later artwork that happens to reuse
 * the same id never appears in the exhibition uncurated.
 *
 * The published row's updated_at is left alone: the Studio shows it as the
 * time of the last publish, and nothing was published here. Before the
 * portfolio tables exist this is a no-op.
 */
async function replacePortfolioArtwork(from: string, to: string | null) {
  const db = fdb();
  const { data: states, error } = await db
    .from("portfolio_state")
    .select("id,data");
  if (error) return;
  for (const row of (states ?? []) as { id: string; data: Json }[]) {
    const data = row.data ?? {};
    if (replaceInState(data, from, to))
      await db
        .from("portfolio_state")
        .update(
          row.id === "draft"
            ? { data, updated_at: new Date().toISOString() }
            : { data },
        )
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
    const a = replaceInProject(p.draft, from, to);
    const b = replaceInProject(p.live, from, to);
    if (a || b)
      await db
        .from("portfolio_projects")
        .update({ draft: p.draft, live: p.live })
        .eq("id", p.id);
  }
}

/** A renamed artwork moves to a new id; it stays where it was. */
export const renamePortfolioArtwork = (from: string, to: string) =>
  replacePortfolioArtwork(from, to);

/** A deleted artwork leaves the portfolio and every project. */
export const removePortfolioArtwork = (id: string) =>
  replacePortfolioArtwork(id, null);
