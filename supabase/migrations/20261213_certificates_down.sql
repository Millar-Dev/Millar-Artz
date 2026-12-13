-- Reverses 20261213_certificates.sql. Deletes every issued certificate —
-- export them from the Studio first if any have been issued.

begin;

drop table if exists certificates;

commit;
