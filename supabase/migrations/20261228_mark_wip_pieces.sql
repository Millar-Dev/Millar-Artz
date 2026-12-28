-- One-time data update (NOT a schema migration): mark the two unfinished
-- paintings as Work in Progress.
--
-- Run AFTER 20261228_work_in_progress.sql (which widens the status CHECK
-- constraint to allow 'work_in_progress'); otherwise this is rejected.
--
-- Everything else about each record is preserved — title, slug/URL, images,
-- description, dimensions, medium, saved-artwork links. The stored price stays
-- in the row but is now kept private (the server blanks it for any piece that
-- isn't "available"), ready to become public again if the piece is later
-- finished and set to Available.
--
-- Reverse with: set status back to 'available' (see the down file). Confirm a
-- price is present on each first, or the artworks_price_when_available
-- constraint will reject it (both already have one: golden-mane 365 USD,
-- the-herd 345 USD).

begin;

update public.artworks
   set status = 'work_in_progress',
       updated_at = now()
 where id in ('golden-mane', 'the-herd')
   and status <> 'work_in_progress';

commit;

-- Verify (optional):
--   select id, title, status, price, currency from public.artworks
--    where id in ('golden-mane', 'the-herd');
