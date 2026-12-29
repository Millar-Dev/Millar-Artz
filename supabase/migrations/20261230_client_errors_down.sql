-- Reverses 20261230_client_errors.sql.
drop index if exists public.client_errors_created_at_idx;
drop table if exists public.client_errors;
