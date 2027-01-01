-- Isolated MVP telemetry. No account, Telegram ID, name, IP or free-text fields.
create table public.courier_mvp_events (
  session_id uuid not null,
  device_id uuid not null,
  event text not null check (event in ('open','loaded','play','order_start','pickup','order_complete','webgl_error','context_lost','runtime_error','active_15','active_30','active_60','active_120','active_300','active_600','active_900')),
  source text not null check (source in ('direct','threads_ru','threads_kk','tiktok','instagram','telegram','youtube','blogger','qa','other')),
  platform text not null check (platform in ('android','android_x','ios','tdesktop','macos','web','weba','webk','webcatalog','unknown')),
  version text not null check (version ~ '^[0-9]{1,2}\.[0-9]{1,3}$'),
  created_at timestamptz not null default now(),
  primary key (session_id,event)
);
alter table public.courier_mvp_events enable row level security;
revoke all on public.courier_mvp_events from public, anon, authenticated;
grant insert(session_id,device_id,event,source,platform,version) on public.courier_mvp_events to anon, authenticated;
create policy "courier_mvp_insert_only" on public.courier_mvp_events for insert to anon, authenticated with check (true);
create index courier_mvp_events_time_idx on public.courier_mvp_events (created_at);
create index courier_mvp_events_device_idx on public.courier_mvp_events (device_id,created_at);
