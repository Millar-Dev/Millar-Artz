-- Reverses 20261213_security_hardening.sql.

begin;

create policy "Public read access to site images"
  on storage.objects for select
  to public
  using (bucket_id = 'site-images');

grant execute on function public.rls_auto_enable() to anon, authenticated;

commit;
