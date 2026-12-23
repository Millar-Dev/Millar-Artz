-- The portfolio at /portfolio: a curated exhibition, managed in Studio → Portfolio.
--
-- Run once in the Supabase SQL editor. Safe to re-run.
-- Reverse with 20261223_portfolio_down.sql.
--
-- Two tables, nothing existing changes:
-- - portfolio_state: exactly two rows, 'draft' and 'published'. The Studio
--   edits the draft; "Publish" copies it over the published row, which is the
--   only one the public page reads. Artworks are referenced by id (the
--   artworks table stays the single record of every piece).
-- - portfolio_projects: case studies. Each keeps a draft copy the Studio edits
--   and a live copy (null until first published) the public pages read.
--
-- Both are reached only with the service role from the server, like every
-- other studio table: row level security is on and there are no policies.

begin;

create table if not exists portfolio_state (
  id text primary key check (id in ('draft', 'published')),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists portfolio_projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  draft jsonb not null default '{}'::jsonb,
  live jsonb,
  sort_order integer not null default 0,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists portfolio_projects_order_idx
  on portfolio_projects (sort_order);

alter table portfolio_state enable row level security;
alter table portfolio_projects enable row level security;

commit;
