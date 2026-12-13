-- Certificates of authenticity.
--
-- Run once in the Supabase SQL editor. Safe to re-run.
-- Reverse with 20261213_certificates_down.sql.
--
-- One row per certificate the studio issues. The artwork's details are
-- copied in at the moment of issue (title, year, medium, size, photograph),
-- so a certificate keeps saying exactly what it said on the day it was
-- signed even if the artwork's record is edited or renamed later.
--
-- Privacy: the collector's name and the notes are for the studio only. The
-- public verification page reads number, artwork details, edition, date and
-- status — never these two columns.
--
-- Security: row-level security is on with no policies, like every other
-- table here, so the public API can't read or write it; the site's server
-- uses the service-role key. Verifying needs the certificate number AND its
-- check code (printed on the certificate and inside its QR code), so
-- certificates can't be listed or guessed one number at a time.

begin;

create table if not exists certificates (
  id uuid primary key default gen_random_uuid(),
  -- "MA-2026-0001": studio prefix, year of issue, running number.
  number text not null unique,
  -- 10 characters from an unambiguous alphabet; required to verify.
  check_code text not null,
  -- The artwork it certifies. Follows a rename; if the artwork record is
  -- ever deleted the certificate stays valid on its own copy of the details.
  artwork_id text references artworks(id) on update cascade on delete set null,
  title text not null,
  year integer not null,
  medium text not null,
  width_cm numeric,
  height_cm numeric,
  image_path text not null,
  -- e.g. "Original — unique work", "Edition 3 of 25".
  edition text not null default 'Original — unique work',
  issued_on date not null default current_date,
  -- Whether the uploaded artist signature is printed on this certificate.
  signed boolean not null default false,
  -- Studio-only.
  collector_name text not null default '',
  notes text not null default '',
  status text not null default 'valid' check (status in ('valid', 'revoked')),
  revoked_on date,
  revoked_reason text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists certificates_artwork_idx on certificates (artwork_id);

alter table certificates enable row level security;

commit;
