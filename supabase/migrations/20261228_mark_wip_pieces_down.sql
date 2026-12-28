-- Reverse of 20261228_mark_wip_pieces.sql: put the two paintings back to
-- Available (their price returns to public view). Both already have a price,
-- so the artworks_price_when_available constraint is satisfied.

begin;

update public.artworks
   set status = 'available',
       updated_at = now()
 where id in ('golden-mane', 'the-herd')
   and status = 'work_in_progress';

commit;
