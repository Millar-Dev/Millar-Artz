-- Client accounts and private viewing rooms.
--
-- Run once in the Supabase SQL editor. Safe to re-run.
-- Reverse with 20261214_client_portal_down.sql.
--
-- Builds on the CRM (20261213_crm.sql must have been run first). Nothing
-- existing changes; these are new tables and one private storage bucket.
--
-- - client_accounts: a sign-in for a CRM client. Accounts are created only
--   from an invitation the studio issues, so nobody can claim another
--   person's commissions by typing their email address. Passwords are kept
--   as salted PBKDF2 hashes. session_version is raised on a password change
--   or "sign out everywhere", which ends every older session.
-- - client_invites: one-time invitation links that let a client set their
--   password. Only a SHA-256 hash of each link's secret is stored.
-- - client_saved: artworks a signed-in client has saved.
-- - client_messages: the thread between a client and the studio.
-- - commission_updates: progress photos and concepts the studio shares with
--   a client, with the client's approval or requested changes.
-- - viewing_rooms, viewing_room_items, viewing_room_members,
--   viewing_room_links: private collections. A room is seen either by a
--   client account the studio has added, or through an invitation link that
--   ALSO needs a separate access code, expires, can be revoked and can be
--   limited in uses. Rooms themselves can open and close on set dates.
-- - portal_audit: who signed in, opened a room, used a link, approved a
--   concept, and what the studio changed. Addresses are stored as salted
--   hashes, never as IPs.
-- - storage bucket "client-private": progress photos and unreleased works.
--   Not public: files are only served through short-lived signed links the
--   server makes after checking who is asking.
--
-- Security: row-level security on, no policies — the public API can't read
-- or write any of it; only the site's server (service-role key) can, and it
-- checks the client's or the studio's session on every call.

begin;

create table if not exists client_accounts (
  client_id uuid primary key references clients(id) on delete cascade,
  password_hash text not null default '',
  session_version integer not null default 1,
  disabled boolean not null default false,
  contact_pref text not null default 'whatsapp'
    check (contact_pref in ('whatsapp', 'email', 'phone')),
  notify_progress boolean not null default true,
  notify_rooms boolean not null default true,
  notify_news boolean not null default false,
  lang text not null default 'en' check (lang in ('en', 'sw')),
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists client_invites (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists client_invites_client_idx on client_invites (client_id);

create table if not exists client_saved (
  client_id uuid not null references clients(id) on delete cascade,
  artwork_id text not null references artworks(id) on update cascade on delete cascade,
  created_at timestamptz not null default now(),
  primary key (client_id, artwork_id)
);

create table if not exists client_messages (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  commission_id uuid references commissions(id) on delete set null,
  sender text not null check (sender in ('client', 'studio')),
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists client_messages_client_idx on client_messages (client_id, created_at desc);

create table if not exists commission_updates (
  id uuid primary key default gen_random_uuid(),
  commission_id uuid not null references commissions(id) on delete cascade,
  title text not null default '',
  body text not null default '',
  image_path text not null default '',
  needs_approval boolean not null default false,
  approval text not null default 'none'
    check (approval in ('none', 'pending', 'approved', 'changes')),
  client_response text not null default '',
  responded_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists commission_updates_commission_idx on commission_updates (commission_id, created_at desc);

create table if not exists viewing_rooms (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  intro text not null default '',
  kind text not null default 'preview'
    check (kind in ('preview', 'exhibition', 'commission', 'other')),
  status text not null default 'draft' check (status in ('draft', 'open', 'closed')),
  opens_at timestamptz,
  closes_at timestamptz,
  show_prices boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists viewing_room_items (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references viewing_rooms(id) on delete cascade,
  -- Either a work from the archive, or a private piece described here.
  artwork_id text references artworks(id) on update cascade on delete cascade,
  title text not null default '',
  medium text not null default '',
  year integer,
  width_cm numeric,
  height_cm numeric,
  price numeric,
  currency text not null default 'TZS',
  image_path text not null default '',
  note text not null default '',
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists viewing_room_items_room_idx on viewing_room_items (room_id, position);

create table if not exists viewing_room_members (
  room_id uuid not null references viewing_rooms(id) on delete cascade,
  client_id uuid not null references clients(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (room_id, client_id)
);

create table if not exists viewing_room_links (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references viewing_rooms(id) on delete cascade,
  label text not null default '',
  token_hash text not null unique,
  code_hash text not null,
  expires_at timestamptz not null,
  max_uses integer,
  uses integer not null default 0,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists viewing_room_links_room_idx on viewing_room_links (room_id);

create table if not exists portal_audit (
  id bigint generated always as identity primary key,
  actor text not null check (actor in ('client', 'guest', 'studio', 'anon')),
  client_id uuid references clients(id) on delete set null,
  room_id uuid references viewing_rooms(id) on delete set null,
  action text not null,
  detail text not null default '',
  addr text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists portal_audit_created_idx on portal_audit (created_at desc);
create index if not exists portal_audit_room_idx on portal_audit (room_id, created_at desc);

alter table client_accounts enable row level security;
alter table client_invites enable row level security;
alter table client_saved enable row level security;
alter table client_messages enable row level security;
alter table commission_updates enable row level security;
alter table viewing_rooms enable row level security;
alter table viewing_room_items enable row level security;
alter table viewing_room_members enable row level security;
alter table viewing_room_links enable row level security;
alter table portal_audit enable row level security;

insert into storage.buckets (id, name, public)
values ('client-private', 'client-private', false)
on conflict (id) do update set public = false;

commit;
