-- Daily AI usage for period boards (today / 7d / 30d / all-time).
-- Filled by the CLI when logs/API expose calendar dates (Cursor dashboard,
-- Claude JSONL timestamps, Cline/Roo ui_messages, …). Lifetime profile
-- columns remain the source of truth for all-time totals.

create table if not exists public.ai_daily (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  tokens bigint not null default 0,
  cost_usd numeric(14, 4) not null default 0,
  water_liters numeric(14, 6) not null default 0,
  updated_at timestamptz not null default now(),
  primary key (profile_id, day)
);

create index if not exists ai_daily_day_idx on public.ai_daily (day desc);
create index if not exists ai_daily_tokens_idx on public.ai_daily (tokens desc);

alter table public.ai_daily enable row level security;

create policy "Public can read ai_daily for public profiles"
  on public.ai_daily for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = ai_daily.profile_id and p.is_public = true
    )
  );

-- Keep richer source breakdown (models + notes) in profiles.ai_sources.
comment on table public.ai_daily is
  'Per-calendar-day AI tokens/cost/water synced from the CLI for period boards.';
