begin; do $test$ declare a uuid:=gen_random_uuid();b uuid:=gen_random_uuid();n int;denied bool; begin
insert into auth.users(id) values(a),(b);perform set_config('request.jwt.claim.sub',a::text,true);execute 'set local role authenticated';
insert into public.courier_v17_saves(user_id,payload) values(a,'{"credits":123}');insert into public.courier_v17_profiles(user_id,nickname,deliveries) values(a,'QA-Courier-A',1);
update public.courier_v17_saves set payload='{"credits":124}' where user_id=a and revision=1;select count(*) into n from public.courier_v17_saves where user_id=a and revision=2;if n<>1 then raise exception 'revision failed';end if;
insert into public.courier_v17_chat(user_id,message) values(a,'QA message');denied:=false;begin insert into public.courier_v17_chat(user_id,message) values(a,'QA throttle');exception when others then denied:=true;end;if not denied then raise exception 'throttle failed';end if;
perform set_config('request.jwt.claim.sub',b::text,true);select count(*) into n from public.courier_v17_saves where user_id=a;if n<>0 then raise exception 'private save leaked';end if;
update public.courier_v17_saves set payload='{}' where user_id=a;get diagnostics n=row_count;if n<>0 then raise exception 'cross-user update';end if;
denied:=false;begin insert into public.courier_v17_chat(user_id,message) values(a,'spoof');exception when insufficient_privilege then denied:=true;end;if not denied then raise exception 'spoof not blocked';end if;
select count(*) into n from public.courier_v17_profiles where user_id=a;if n<>1 then raise exception 'leaderboard missing';end if;
select count(*) into n from public.courier_v17_chat where user_id=a;if n<>1 then raise exception 'chat missing';end if;
execute 'reset role';execute 'set local role anon';denied:=false;begin perform 1 from public.courier_v17_saves;exception when insufficient_privilege then denied:=true;end;if not denied then raise exception 'anon read not blocked';end if;execute 'reset role';
end $test$; rollback;
