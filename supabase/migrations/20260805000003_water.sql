-- Optional water liters from local AI log estimates
alter table public.profiles
  add column if not exists water_liters numeric not null default 0;

comment on column public.profiles.water_liters is
  'Estimated liters from AI tokens (0.01 ml/tok base, cache read 0.1x). Source: local agent logs only.';
