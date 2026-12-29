begin;
alter table public.lesson_progress add column last_score smallint check(last_score between 0 and 100);
create table public.learning_days (
 user_id uuid not null references auth.users(id) on delete cascade,
 day date not null,
 primary key(user_id,day)
);
alter table public.learning_days enable row level security;
revoke all on public.learning_days from public,anon,authenticated;
grant select on public.learning_days to authenticated;
create policy private_days on public.learning_days for select to authenticated using(user_id=auth.uid());
create function public.record_activity() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.learning_days values(new.user_id,(now() at time zone 'Asia/Kolkata')::date) on conflict do nothing;
 return new;
end;$$;
revoke all on function public.record_activity() from public,anon,authenticated;
create trigger learning_activity after insert or update on public.lesson_progress for each row execute function public.record_activity();
commit;
