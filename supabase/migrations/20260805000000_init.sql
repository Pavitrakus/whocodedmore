-- whocodedmore initial schema

create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  github_id text unique,
  handle text unique not null,
  avatar_url text,
  display_name text,
  total_lines integer not null default 0,
  commit_count integer not null default 0,
  languages jsonb not null default '{}'::jsonb,
  top_language text,
  last_synced_at timestamptz,
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.syncs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  total_lines integer not null default 0,
  languages jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists profiles_total_lines_idx on public.profiles (total_lines desc);
create index if not exists profiles_top_language_idx on public.profiles (top_language);
create index if not exists profiles_handle_idx on public.profiles (handle);
create index if not exists syncs_user_id_idx on public.syncs (user_id);

alter table public.profiles enable row level security;
alter table public.syncs enable row level security;

create policy "Public profiles are readable"
  on public.profiles for select
  using (is_public = true or auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Own syncs readable"
  on public.syncs for select
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.profiles p
      where p.id = syncs.user_id and p.is_public = true
    )
  );

create policy "Users can insert own syncs"
  on public.syncs for insert
  with check (auth.uid() = user_id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  gh_handle text;
  gh_avatar text;
  gh_name text;
  gh_id text;
begin
  gh_handle := coalesce(
    new.raw_user_meta_data->>'user_name',
    new.raw_user_meta_data->>'preferred_username',
    split_part(new.email, '@', 1)
  );
  gh_avatar := new.raw_user_meta_data->>'avatar_url';
  gh_name := coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', gh_handle);
  gh_id := coalesce(new.raw_user_meta_data->>'provider_id', new.raw_user_meta_data->>'sub');

  insert into public.profiles (id, github_id, handle, avatar_url, display_name)
  values (new.id, gh_id, lower(gh_handle), gh_avatar, gh_name)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Rank helper
create or replace function public.profile_rank(p_id uuid)
returns integer
language sql
stable
as $$
  select 1 + count(*)::integer
  from public.profiles
  where is_public = true
    and total_lines > (select total_lines from public.profiles where id = p_id);
$$;
