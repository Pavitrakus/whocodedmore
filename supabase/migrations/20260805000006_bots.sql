-- Bots / demo board presence + GitHub login for profile links
alter table public.profiles
  add column if not exists is_bot boolean not null default false;

alter table public.profiles
  add column if not exists github_login text;

alter table public.profiles
  add column if not exists streak_best integer not null default 0;

create index if not exists profiles_is_bot_idx on public.profiles (is_bot)
  where is_bot = true;
