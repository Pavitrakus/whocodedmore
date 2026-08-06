-- Temporary account suspensions (leaderboard + login + sync)
alter table public.profiles
  add column if not exists banned_until timestamptz,
  add column if not exists ban_reason text;

comment on column public.profiles.banned_until is
  'When set and in the future, account is suspended from sync/UI until this time.';
comment on column public.profiles.ban_reason is
  'Public-facing suspension notice shown to the banned user and on the board.';

-- Freeze competitive metrics while an account is banned (DB-level defense).
create or replace function public.reject_banned_profile_metric_writes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if NEW.banned_until is not null and NEW.banned_until > now() then
    if TG_OP = 'UPDATE' then
      NEW.total_lines := OLD.total_lines;
      NEW.languages := OLD.languages;
      NEW.top_language := OLD.top_language;
      NEW.commit_count := OLD.commit_count;
      NEW.ai_tokens := OLD.ai_tokens;
      NEW.ai_estimated_cost := OLD.ai_estimated_cost;
      NEW.water_liters := OLD.water_liters;
      NEW.ai_sources := OLD.ai_sources;
      NEW.last_synced_at := OLD.last_synced_at;
      NEW.streak_current := OLD.streak_current;
      NEW.streak_best := OLD.streak_best;
    end if;
  end if;
  return NEW;
end;
$$;

drop trigger if exists trg_reject_banned_profile_metric_writes on public.profiles;
create trigger trg_reject_banned_profile_metric_writes
  before update on public.profiles
  for each row
  execute function public.reject_banned_profile_metric_writes();

-- Seed the active suspension for the flagged account.
update public.profiles
set
  banned_until = '2026-08-13T23:59:59.000Z'::timestamptz,
  ban_reason = 'You are banned from using whocodedmore for 7 days due to suspicious activity from your side.'
where lower(handle) = 'codewithriza';
