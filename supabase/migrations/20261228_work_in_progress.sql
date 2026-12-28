-- Work in Progress: a reusable artwork status plus two optional columns.
--
-- Run once in the Supabase SQL editor. Safe to re-run.
-- Reverse with 20261228_work_in_progress_down.sql.
--
-- What changes, and why it is safe:
-- - The status CHECK constraint is widened from
--     available | sold | not_for_sale
--   to add  work_in_progress  and  reserved. No existing row changes; the old
--   three values stay valid, so every published piece keeps its status.
-- - blur_thumbnail: whether a work-in-progress piece's thumbnail is softly
--   blurred in grids (the detail page always reveals the clear photo).
--   Defaults to true; existing rows (none of them in progress yet) get true
--   harmlessly.
-- - studio_note: an optional public line the artist can show in place of the
--   standard work-in-progress wording. Null for every existing row.
--
-- The artworks_price_when_available constraint is left exactly as it is, so a
-- piece can only be "available" with a price — a work in progress may hold a
-- private future price with no public exposure (the server blanks the price
-- for any non-available piece before it reaches the browser).
--
-- Reached only with the service role from the server: row level security is
-- on and there are no policies.

begin;

alter table public.artworks
  drop constraint if exists artworks_status_check;

alter table public.artworks
  add constraint artworks_status_check
  check (status = any (array[
    'available',
    'work_in_progress',
    'reserved',
    'sold',
    'not_for_sale'
  ]::text[]));

alter table public.artworks
  add column if not exists blur_thumbnail boolean not null default true;

alter table public.artworks
  add column if not exists studio_note text;

commit;
