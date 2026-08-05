-- Social + streaks (also applied remotely)

alter table public.profiles
  add column if not exists streak_current integer not null default 0,
  add column if not exists streak_best integer not null default 0,
  add column if not exists onboarded_at timestamptz,
  add column if not exists ai_tokens bigint not null default 0,
  add column if not exists ai_estimated_cost numeric(12,2) not null default 0,
  add column if not exists bio text;

create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references public.profiles(id) on delete cascade,
  to_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) > 0 and char_length(body) <= 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  check (from_id <> to_id)
);

create index if not exists messages_to_id_idx on public.messages (to_id, created_at desc);
create index if not exists messages_from_id_idx on public.messages (from_id, created_at desc);
create index if not exists follows_following_id_idx on public.follows (following_id);

alter table public.follows enable row level security;
alter table public.messages enable row level security;
