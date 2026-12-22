-- Optional standalone table reference (app currently stores ui_mode inside existing store_config for zero-migration deployment).
create table if not exists public.site_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
drop policy if exists "public read ui_mode" on public.site_settings;
create policy "public read ui_mode" on public.site_settings for select using (key = 'ui_mode');
insert into public.site_settings (key, value) values ('ui_mode','classic') on conflict (key) do nothing;
