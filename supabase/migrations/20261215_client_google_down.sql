-- Reverses 20261215_client_google.sql. Clients who signed in only with
-- Google will need a new invitation link to set a password.

begin;

drop index if exists client_accounts_google_sub_idx;
alter table if exists client_accounts
  drop column if exists google_sub,
  drop column if exists google_email;

commit;
