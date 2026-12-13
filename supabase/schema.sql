-- qpay ledger: coins launched through qpay, fees credited to identities,
-- payouts claimed in SOL, and every event as an ML-DSA-65 signed record.
-- Run once in the Supabase SQL editor. Only the server (service role) touches these tables.

create table if not exists coins (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  symbol text not null,
  description text,
  image_url text,
  recipient_email text not null,               -- normalised (lowercase, trimmed)
  recipient_provider text not null check (recipient_provider in ('google','email','apple')),
  creator_pubkey text not null unique,         -- qpay-held creator wallet that pump.fun pays fees to
  creator_secret_enc text not null,            -- AES-256-GCM, key only in QPAY_VAULT_KEY
  metadata_uri text,
  last_collect_at timestamptz,
  mint text unique,
  mint_secret_enc text,
  status text not null default 'awaiting_funding' check (status in ('awaiting_funding','launching','live','failed')),
  launch_sig text,
  launched_by text,                            -- launcher wallet (public)
  error text
);

create table if not exists credits (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  coin_id uuid not null references coins(id),
  lamports bigint not null check (lamports > 0),
  collect_sig text not null unique,            -- one credit per on-chain collect
  record_id uuid
);

create table if not exists claimants (
  email text primary key,                      -- normalised recipient email
  provider text not null,
  provider_sub text not null,                  -- stable account id: the claim binds to this, not to the address
  bound_at timestamptz not null default now(),
  unique (provider, provider_sub)
);

create table if not exists payouts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  email text not null,
  coin_id uuid not null references coins(id),
  lamports bigint not null check (lamports > 0),
  destination text not null,
  status text not null default 'pending' check (status in ('pending','sent','failed')),
  sig text,
  record_id uuid,
  error text
);
-- at most one payout in flight per recipient: blocks double claims and replays
create unique index if not exists one_pending_payout on payouts (email) where status = 'pending';

create table if not exists records (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('launch','credit','payout')),
  payload jsonb not null,                      -- canonical fields that were signed
  signature text not null,                     -- ML-DSA-65, base64
  key_fp text not null                         -- fingerprint of the signing key
);

alter table coins enable row level security;
alter table credits enable row level security;
alter table claimants enable row level security;
alter table payouts enable row level security;
alter table records enable row level security;
-- no policies: anon/authenticated roles get nothing; the server uses the service role.

-- public view for Explore: no emails, no secrets
create or replace view public_coins as
  select id, created_at, name, symbol, image_url, mint, status,
         recipient_provider,
         regexp_replace(recipient_email, '^(.).*(@.*)$', '\1•••\2') as recipient_masked
  from coins where status = 'live';
