-- cli_auth_codes (also applied remotely)

create table if not exists public.cli_auth_codes (
  code text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  access_token text not null,
  refresh_token text not null,
  expires_at timestamptz not null default (now() + interval '10 minutes'),
  used_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.cli_auth_codes enable row level security;
