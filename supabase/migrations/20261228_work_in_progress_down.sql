-- Reverse of 20261228_work_in_progress.sql.
--
-- IMPORTANT: narrowing the status CHECK constraint back to the original three
-- values will FAIL if any row still uses 'work_in_progress' or 'reserved'.
-- Move those pieces back to a legacy status first, e.g.:
--
--   update public.artworks
--      set status = 'not_for_sale'
--    where status in ('work_in_progress', 'reserved');
--
-- (Or set the two unfinished pieces back to 'available' if you intend to undo
-- the whole change — but then confirm each has a price, or the
-- artworks_price_when_available constraint will reject it.)

begin;

alter table public.artworks
  drop constraint if exists artworks_status_check;

alter table public.artworks
  add constraint artworks_status_check
  check (status = any (array[
    'available',
    'sold',
    'not_for_sale'
  ]::text[]));

alter table public.artworks drop column if exists studio_note;
alter table public.artworks drop column if exists blur_thumbnail;

commit;
