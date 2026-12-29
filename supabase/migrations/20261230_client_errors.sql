-- Client-side error log. The browser reports uncaught errors and unhandled
-- promise rejections here so a crash that only happens in a visitor's browser
-- is visible to the studio, instead of being silent. No cookie, no IP, nothing
-- the visitor typed is stored — only the error itself and coarse device/country
-- context, in keeping with the site's analytics privacy stance.
create table if not exists public.client_errors (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  kind       text not null default 'error',
  message    text not null default '',
  source     text not null default '',
  line       integer,
  col        integer,
  stack      text not null default '',
  path       text not null default '',
  device     text not null default '',
  browser    text not null default '',
  country    text not null default '',
  release    text not null default ''
);

-- Reviewed newest-first, and periodically pruned, so index the time column.
create index if not exists client_errors_created_at_idx
  on public.client_errors (created_at desc);
