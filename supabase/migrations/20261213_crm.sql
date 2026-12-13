-- Clients and commissions: the studio's CRM.
--
-- Run once in the Supabase SQL editor. Safe to re-run.
-- Reverse with 20261213_crm_down.sql.
--
-- Three new tables and one new nullable column; nothing existing changes.
-- - clients: collectors, commission clients and businesses the studio deals
--   with. Notes are studio-only.
-- - commissions: one row per commissioned project, with its stage in the
--   lifecycle, the quotation, the deposit and the due date. Linked to the
--   enquiry it came from and, once made, to the artwork in the archive.
-- - client_activities: the contact history — calls, messages, meetings,
--   quotations, payments, notes, and every stage change — for a client and,
--   optionally, one of their commissions.
-- - certificates.client_id: which client a certificate was issued to (added
--   only when the certificates table exists).
--
-- Security: row-level security on, no policies — the public API can't read
-- or write any of it; only the site's server (service-role key) can, and
-- every server function that touches it requires the Studio sign-in.

begin;

create table if not exists clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null default '',
  phone text not null default '',
  kind text not null default 'commission'
    check (kind in ('collector', 'commission', 'business', 'other')),
  organisation text not null default '',
  location text not null default '',
  notes text not null default '',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists clients_email_idx on clients (lower(email));

create table if not exists commissions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete restrict,
  title text not null,
  -- What kind of commission: "Portrait", "Residential mural", …
  type text not null default '',
  description text not null default '',
  stage text not null default 'new' check (stage in (
    'new', 'review', 'consultation', 'quoted', 'awaiting_approval',
    'deposit_received', 'in_progress', 'client_review', 'completed',
    'delivered', 'archived'
  )),
  stage_changed_at timestamptz not null default now(),
  -- What the client said about budget (free text, as in the enquiry).
  budget text not null default '',
  quote_amount numeric,
  quote_currency text not null default 'TZS',
  quote_sent_on date,
  deposit_amount numeric,
  due_date date,
  inquiry_id uuid references inquiries(id) on delete set null,
  artwork_id text references artworks(id) on update cascade on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists commissions_client_idx on commissions (client_id);
create index if not exists commissions_stage_idx on commissions (stage);

create table if not exists client_activities (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  commission_id uuid references commissions(id) on delete cascade,
  kind text not null default 'note' check (kind in (
    'note', 'call', 'whatsapp', 'email', 'meeting', 'quote', 'payment', 'stage'
  )),
  body text not null default '',
  -- For quotes and payments; in the commission's quote currency.
  amount numeric,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists client_activities_client_idx on client_activities (client_id, occurred_at desc);
create index if not exists client_activities_commission_idx on client_activities (commission_id);

-- Only if certificates are set up (20261213_certificates.sql). If they aren't,
-- this is skipped; run this file again after the certificates one to add it.
do $$
begin
  if to_regclass('public.certificates') is not null then
    alter table public.certificates
      add column if not exists client_id uuid references public.clients(id) on delete set null;
  end if;
end $$;

alter table clients enable row level security;
alter table commissions enable row level security;
alter table client_activities enable row level security;

commit;
