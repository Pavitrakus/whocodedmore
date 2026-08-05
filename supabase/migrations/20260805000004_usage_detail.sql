-- Deep usage detail from the CLI: which agent burned what, and how the
-- line count was produced. Used by the account dashboard.
alter table public.profiles
  add column if not exists ai_sources jsonb not null default '[]'::jsonb,
  add column if not exists scan_files integer not null default 0,
  add column if not exists scan_skipped integer not null default 0,
  add column if not exists scan_integrity text;

comment on column public.profiles.ai_sources is
  'Per-agent breakdown [{source,tokens,costUsd,waterLiters,sessions,basis}] from local logs.';
comment on column public.profiles.scan_integrity is
  'Fingerprint of the local scan (no paths, no code) for audit/debug.';
