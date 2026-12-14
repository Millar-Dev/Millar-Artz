-- "Continue with Google" for client accounts.
--
-- Run once in the Supabase SQL editor, after 20261214_client_portal.sql.
-- Safe to re-run. Reverse with 20261215_client_google_down.sql.
--
-- Adds two nullable columns to client_accounts; nothing existing changes.
-- - google_sub: Google's permanent id for the person's Google account,
--   recorded when a client accepts an invitation with Google, connects
--   Google from their settings, or first signs in with a Google address
--   that matches their account. One Google account per client account.
-- - google_email: the Google address, shown to the studio and the client.

begin;

alter table client_accounts
  add column if not exists google_sub text,
  add column if not exists google_email text not null default '';

create unique index if not exists client_accounts_google_sub_idx
  on client_accounts (google_sub)
  where google_sub is not null;

commit;
