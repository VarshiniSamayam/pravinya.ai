begin;
create table public.profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null check(length(trim(display_name)) between 1 and 48),
 language text not null check(language in ('en-IN','ta-IN','hi-IN','te-IN')),
 teach text not null check(length(teach)<=300),
 learn text not null check(length(trim(learn)) between 1 and 300)
);
create table public.lesson_progress (
 user_id uuid references auth.users(id) on delete cascade,
 lesson_id text check(length(lesson_id) between 1 and 80),
 step int not null check(step between 0 and 999),
 completed boolean not null default false,
 primary key(user_id,lesson_id)
);
alter table public.profiles enable row level security;
alter table public.lesson_progress enable row level security;
revoke all on public.profiles, public.lesson_progress from public, anon, authenticated;
grant select,insert,update on public.profiles,public.lesson_progress to authenticated;
create policy own_profile on public.profiles for all to authenticated
 using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy own_progress on public.lesson_progress for all to authenticated
 using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
commit;
