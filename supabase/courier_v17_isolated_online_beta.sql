-- Independent v9.17 tables: no migration or deletion of legacy users.
create table public.courier_v17_saves (
 user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
 payload jsonb not null check (jsonb_typeof(payload)='object' and pg_column_size(payload)<=65536),
 revision bigint not null default 1 check(revision>=1),
 updated_at timestamptz not null default now()
);
create table public.courier_v17_profiles (
 user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
 nickname text not null check (char_length(btrim(nickname)) between 2 and 24 and nickname=btrim(nickname)),
 deliveries integer not null default 0 check (deliveries between 0 and 1000000),
 races integer not null default 0 check(races between 0 and 1000000),
 level integer not null default 1 check(level between 1 and 30),
 updated_at timestamptz not null default now()
);
create index courier_v17_rank_idx on public.courier_v17_profiles(deliveries desc,races desc,level desc,user_id);
create table public.courier_v17_chat (
 id bigint generated always as identity primary key,
 user_id uuid not null default auth.uid() references public.courier_v17_profiles(user_id) on delete cascade,
 message text not null check(char_length(btrim(message)) between 1 and 240 and message=btrim(message)),
 created_at timestamptz not null default now()
);
create index courier_v17_chat_user_time_idx on public.courier_v17_chat(user_id,created_at desc);
alter table public.courier_v17_saves enable row level security;
alter table public.courier_v17_profiles enable row level security;
alter table public.courier_v17_chat enable row level security;
revoke all on public.courier_v17_saves,public.courier_v17_profiles,public.courier_v17_chat from public,anon,authenticated;
grant select on public.courier_v17_saves,public.courier_v17_profiles,public.courier_v17_chat to authenticated;
grant insert(user_id,payload),update(payload) on public.courier_v17_saves to authenticated;
grant insert(user_id,nickname,deliveries,races,level),update(nickname,deliveries,races,level) on public.courier_v17_profiles to authenticated;
grant insert(user_id,message) on public.courier_v17_chat to authenticated;
revoke all on sequence public.courier_v17_chat_id_seq from public,anon,authenticated;
grant usage on sequence public.courier_v17_chat_id_seq to authenticated;
create policy courier_v17_save_read on public.courier_v17_saves for select to authenticated using ((select auth.uid())=user_id);
create policy courier_v17_save_create on public.courier_v17_saves for insert to authenticated with check ((select auth.uid())=user_id);
create policy courier_v17_save_update on public.courier_v17_saves for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy courier_v17_profiles_read on public.courier_v17_profiles for select to authenticated using ((select auth.uid()) is not null);
create policy courier_v17_profiles_create on public.courier_v17_profiles for insert to authenticated with check ((select auth.uid())=user_id);
create policy courier_v17_profiles_update on public.courier_v17_profiles for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy courier_v17_chat_read on public.courier_v17_chat for select to authenticated using ((select auth.uid()) is not null);
create policy courier_v17_chat_write on public.courier_v17_chat for insert to authenticated with check ((select auth.uid())=user_id);
create schema if not exists courier_v17_internal;
revoke all on schema courier_v17_internal from public,anon,authenticated;
create function courier_v17_internal.bump_save_revision() returns trigger language plpgsql security invoker set search_path='' as $$
begin new.revision=old.revision+1;new.updated_at=now();return new;end; $$;
create trigger courier_v17_save_touch before update on public.courier_v17_saves for each row execute function courier_v17_internal.bump_save_revision();
create function courier_v17_internal.touch_profile() returns trigger language plpgsql security invoker set search_path='' as $$
begin new.updated_at=now();return new;end; $$;
create trigger courier_v17_profile_touch before update on public.courier_v17_profiles for each row execute function courier_v17_internal.touch_profile();
create function courier_v17_internal.limit_chat() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.user_id::text,0));
 if exists(select 1 from public.courier_v17_chat where user_id=new.user_id and created_at>now()-interval '3 seconds') then raise exception 'Please wait 3 seconds before sending another message'; end if;
 return new;
end; $$;
create trigger courier_v17_chat_throttle before insert on public.courier_v17_chat for each row execute function courier_v17_internal.limit_chat();
revoke all on function courier_v17_internal.bump_save_revision(),courier_v17_internal.touch_profile(),courier_v17_internal.limit_chat() from public,anon,authenticated;

create or replace function courier_v17_internal.limit_chat() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.user_id is distinct from auth.uid() then raise exception 'Invalid sender' using errcode='42501'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.user_id::text,0));
 if exists(select 1 from public.courier_v17_chat where user_id=new.user_id and created_at>now()-interval '3 seconds') then raise exception 'Please wait 3 seconds before sending another message'; end if;
 return new;
end; $$;
