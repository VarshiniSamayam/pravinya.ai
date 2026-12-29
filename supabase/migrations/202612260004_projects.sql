begin;
create table public.projects(
 id uuid primary key default gen_random_uuid(),
 creator uuid not null default auth.uid() references public.profiles(user_id) on delete cascade,
 title text not null check(length(trim(title)) between 1 and 80),
 goal text not null check(length(trim(goal)) between 1 and 500),
 created_at timestamptz not null default now()
);
create table public.project_members(
 project_id uuid references public.projects(id) on delete cascade,
 user_id uuid default auth.uid() references public.profiles(user_id) on delete cascade,
 primary key(project_id,user_id)
);
create table public.project_items(
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null references public.projects(id) on delete cascade,
 author uuid default auth.uid() references public.profiles(user_id) on delete set null,
 kind text not null check(kind in ('task','update')),
 body text not null check(length(trim(body)) between 1 and 800),
 done boolean not null default false,
 created_at timestamptz not null default now(),
 check(kind='task' or not done)
);
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.project_items enable row level security;
revoke all on public.projects,public.project_members,public.project_items from public,anon,authenticated;
grant select on public.projects,public.project_members,public.project_items to authenticated;
grant insert(title,goal) on public.projects to authenticated;
grant insert(project_id),delete on public.project_members to authenticated;
grant insert(project_id,kind,body),update(done) on public.project_items to authenticated;
create policy discover on public.projects for select to authenticated using(true);
create policy start_project on public.projects for insert to authenticated with check(creator=auth.uid());
create policy my_membership on public.project_members for select to authenticated using(user_id=auth.uid());
create policy join_project on public.project_members for insert to authenticated with check(user_id=auth.uid());
create policy leave_project on public.project_members for delete to authenticated using(user_id=auth.uid());
create function public.join_creator() returns trigger language plpgsql security definer set search_path='' as $$
begin insert into public.project_members(project_id,user_id) values(new.id,new.creator);return new;end;$$;
revoke all on function public.join_creator() from public,anon,authenticated;
create trigger auto_membership after insert on public.projects for each row execute function public.join_creator();
create function public.team_names() returns table(project_id uuid,user_id uuid,display_name text)
language sql stable security definer set search_path='' as $$
 select m.project_id,m.user_id,p.display_name from public.project_members m join public.profiles p on p.user_id=m.user_id
 where exists(select from public.project_members me where me.project_id=m.project_id and me.user_id=auth.uid())
$$;
revoke all on function public.team_names() from public,anon;
grant execute on function public.team_names() to authenticated;
create policy read_team on public.project_items for select to authenticated using(exists(select from public.project_members m where m.project_id=project_items.project_id and m.user_id=auth.uid()));
create policy contribute on public.project_items for insert to authenticated with check(author=auth.uid() and exists(select from public.project_members m where m.project_id=project_items.project_id and m.user_id=auth.uid()));
create policy tick_task on public.project_items for update to authenticated using(kind='task' and exists(select from public.project_members m where m.project_id=project_items.project_id and m.user_id=auth.uid()));
create index member_projects on public.project_members(user_id,project_id);
create index project_activity on public.project_items(project_id,created_at);
commit;
