-- Optional read-only catalog check for Supabase SQL Editor. Expect zero rows.
with expected(kind, name) as (values
 ('rls','profiles'), ('rls','lesson_progress'), ('rls','learning_days'),
 ('rls','swap_opt_in'), ('rls','exchanges'), ('rls','swap_messages'),
 ('rls','projects'), ('rls','project_members'), ('rls','project_items'),
 ('column','lesson_progress.last_score'),
 ('policy','own_profile'), ('policy','own_progress'), ('policy','private_days'),
 ('policy','own_opt_in'), ('policy','exchange_parties'), ('policy','read_chat'),
 ('policy','send_chat'), ('policy','discover'), ('policy','start_project'),
 ('policy','my_membership'), ('policy','join_project'), ('policy','leave_project'),
 ('policy','read_team'), ('policy','contribute'), ('policy','tick_task'),
 ('trigger','lesson_progress.learning_activity'), ('trigger','projects.auto_membership'),
 ('index','one_current_swap'), ('index','swap_chat'), ('index','member_projects'),
 ('index','project_activity'), ('function','swap_matches'), ('function','request_swap'),
 ('function','change_swap'), ('function','team_names'), ('function','join_creator'),
 ('function','record_activity')
), installed(kind,name) as (
 select 'rls',relname::text from pg_class where relnamespace='public'::regnamespace and relrowsecurity
 union all select 'column',table_name||'.'||column_name from information_schema.columns where table_schema='public'
 union all select 'policy',policyname from pg_policies where schemaname='public'
 union all select 'trigger',c.relname||'.'||t.tgname from pg_trigger t join pg_class c on c.oid=t.tgrelid
 where c.relnamespace='public'::regnamespace and t.tgenabled in ('O','A')
 union all select 'index',indexname from pg_indexes where schemaname='public'
 union all select 'function',proname from pg_proc where pronamespace='public'::regnamespace
)
select * from expected except select * from installed order by 1,2;
