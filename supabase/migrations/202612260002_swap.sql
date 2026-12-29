begin;
create table public.swap_opt_in(
 user_id uuid primary key references public.profiles(user_id) on delete cascade
);
create table public.exchanges(
 id uuid primary key default gen_random_uuid(),
 sender uuid not null references public.profiles(user_id) on delete cascade,
 recipient uuid not null references public.profiles(user_id) on delete cascade,
 sender_name text not null, recipient_name text not null,
 offer text not null, wanted text not null,
 status text not null default 'pending' check(status in ('pending','accepted','declined','cancelled')),
 session_at timestamptz, created_at timestamptz default now() not null,
 check(sender<>recipient)
);
create unique index one_current_swap on public.exchanges(least(sender,recipient),greatest(sender,recipient)) where status in ('pending','accepted');
create table public.swap_messages(
 id uuid primary key default gen_random_uuid(),
 exchange_id uuid not null references public.exchanges(id) on delete cascade,
 author uuid not null default auth.uid() references public.profiles(user_id) on delete cascade,
 body text not null check(length(trim(body)) between 1 and 800),
 created_at timestamptz not null default now()
);
alter table public.swap_opt_in enable row level security;
alter table public.exchanges enable row level security;
alter table public.swap_messages enable row level security;
revoke all on public.swap_opt_in,public.exchanges,public.swap_messages from public,anon,authenticated;
grant select,insert,delete on public.swap_opt_in to authenticated;
grant select on public.exchanges,public.swap_messages to authenticated;
grant insert (exchange_id,body) on public.swap_messages to authenticated;
create policy own_opt_in on public.swap_opt_in for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy exchange_parties on public.exchanges for select to authenticated using(auth.uid() in (sender,recipient));
create policy read_chat on public.swap_messages for select to authenticated using(exists(select from public.exchanges e where e.id=exchange_id and e.status='accepted' and auth.uid() in (sender,recipient)));
create policy send_chat on public.swap_messages for insert to authenticated with check(author=auth.uid() and exists(select from public.exchanges e where e.id=exchange_id and e.status='accepted' and auth.uid() in (sender,recipient)));
create index swap_chat on public.swap_messages(exchange_id,created_at);

create function public.swap_matches() returns table(peer uuid,display_name text,language text,offer text,wanted text)
language sql stable security definer set search_path='' as $$
 with available as (
 select p.user_id,p.display_name,p.language,
 array(select distinct lower(trim(v)) from unnest(string_to_array(p.teach,',')) v where trim(v)<>'') teaches,
 array(select distinct lower(trim(v)) from unnest(string_to_array(p.learn,',')) v where trim(v)<>'') learns
 from public.profiles p join public.swap_opt_in o using(user_id)
 )
 select b.user_id,b.display_name,b.language,
 (select min(v) from unnest(a.teaches) v where v=any(b.learns)),
 (select min(v) from unnest(b.teaches) v where v=any(a.learns))
 from available a join available b on a.user_id<>b.user_id
 where a.user_id=auth.uid() and a.teaches && b.learns and a.learns && b.teaches
 and not exists(select from public.exchanges e where e.status in ('accepted','pending') and a.user_id in(e.sender,e.recipient) and b.user_id in(e.sender,e.recipient))
$$;
create function public.request_swap(target uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 insert into public.exchanges(sender,recipient,sender_name,recipient_name,offer,wanted)
 select p.user_id,m.peer,p.display_name,m.display_name,m.offer,m.wanted from public.profiles p cross join public.swap_matches() m
 where p.user_id=auth.uid() and m.peer=target;
 if not found then raise exception 'Match no longer available'; end if;
end; $$;
create function public.change_swap(exchange uuid,action text,starts timestamptz default null) returns void language plpgsql security definer set search_path='' as $$
begin
 update public.exchanges set status=case when action='schedule' then status else action end,
 session_at=case when action='schedule' then starts else null end
 where id=exchange and auth.uid() in(sender,recipient) and (
 (action in ('accepted','declined') and status='pending' and auth.uid()=recipient)
 or (action='cancelled' and ((status='pending' and auth.uid()=sender) or status='accepted'))
 or (action='schedule' and status='accepted' and starts>now()));
 if not found then raise exception 'Check permissions, request status and future date';end if;
end; $$;
revoke all on function public.swap_matches(),public.request_swap(uuid),public.change_swap(uuid,text,timestamptz) from public,anon;
grant execute on function public.swap_matches(),public.request_swap(uuid),public.change_swap(uuid,text,timestamptz) to authenticated;
commit;
