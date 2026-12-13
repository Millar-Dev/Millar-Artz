-- Security hardening found in the 2026-12-13 audit.
--
-- Run once in the Supabase SQL editor. Safe to re-run.
-- Reverse with 20261213_security_hardening_down.sql.
--
-- 1. Anyone could LIST every file in the public "site-images" bucket —
--    including photographs that no page shows yet — because a SELECT policy
--    on storage.objects granted it to everyone. A public bucket already
--    serves each file at its public URL without that policy, so the site's
--    images keep working; only listing (and therefore discovering
--    unpublished files) stops. The site's server uses the service-role key,
--    which is not affected by policies, so the Studio keeps full access.
--
-- 2. public.rls_auto_enable() — the event-trigger helper that switches on
--    row-level security for new tables — was executable by the anonymous
--    and signed-in API roles. Called directly it does nothing (it only runs
--    as an event trigger), but nothing outside the database needs to call
--    it, so the API roles lose EXECUTE. The trigger itself is unchanged.

begin;

drop policy if exists "Public read access to site images" on storage.objects;

revoke execute on function public.rls_auto_enable() from anon, authenticated, public;

commit;
