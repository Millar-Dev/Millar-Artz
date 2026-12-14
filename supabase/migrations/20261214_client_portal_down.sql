-- Reverses 20261214_client_portal.sql. Deletes every client account,
-- message, commission update, viewing room and audit entry. Files in the
-- "client-private" bucket are left in place (Supabase won't drop a bucket
-- that still holds files); empty it in the dashboard first to remove it.

begin;

drop table if exists portal_audit;
drop table if exists viewing_room_links;
drop table if exists viewing_room_members;
drop table if exists viewing_room_items;
drop table if exists viewing_rooms;
drop table if exists commission_updates;
drop table if exists client_messages;
drop table if exists client_saved;
drop table if exists client_invites;
drop table if exists client_accounts;

delete from storage.buckets
where id = 'client-private'
  and not exists (select 1 from storage.objects where bucket_id = 'client-private');

commit;
