-- ════════════════════════════════════════════════════════════════════════════
-- Accès : membres de l'espace uniquement (RLS sur toutes les tables).
-- ════════════════════════════════════════════════════════════════════════════

-- Membre = ligne dans workspace_members ET e-mail (confirmé) toujours présent dans la liste autorisée.
-- Retirer un e-mail de private.allowed_emails coupe l'accès immédiatement.
create or replace function private.is_member()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members m
    join auth.users u on u.id = m.user_id
    join private.allowed_emails a on a.email = lower(u.email)
    where m.user_id = (select auth.uid())
  )
$$;
revoke all on function private.is_member() from public;
grant usage on schema private to authenticated;
grant execute on function private.is_member() to authenticated;

-- Valeurs par défaut d'un nouveau membre : statuts du pipeline et réglages.
create or replace function private.seed_user_defaults(p_user uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.user_settings (user_id) values (p_user) on conflict do nothing;

  insert into public.prospect_statuses (user_id, key, label, color, position, kind, is_default)
  values
    (p_user, 'nouveau',             'Nouveau',             'slate',   1,  'open',    true),
    (p_user, 'a_contacter',         'À contacter',         'blue',    2,  'open',    false),
    (p_user, 'contacte',            'Contacté',            'sky',     3,  'open',    false),
    (p_user, 'appel_effectue',      'Appel effectué',      'sky',     4,  'open',    false),
    (p_user, 'email_envoye',        'E-mail envoyé',       'sky',     5,  'open',    false),
    (p_user, 'message_envoye',      'Message envoyé',      'sky',     6,  'open',    false),
    (p_user, 'en_attente',          'En attente',          'zinc',    7,  'open',    false),
    (p_user, 'relance_prevue',      'Relance prévue',      'amber',   8,  'open',    false),
    (p_user, 'interesse',           'Intéressé',           'emerald', 9,  'open',    false),
    (p_user, 'rendez_vous',         'Rendez-vous',         'violet',  10, 'open',    false),
    (p_user, 'proposition_envoyee', 'Proposition envoyée', 'orange',  11, 'open',    false),
    (p_user, 'client_signe',        'Client signé',        'green',   12, 'won',     false),
    (p_user, 'refuse',              'Refusé',              'red',     13, 'lost',    false),
    (p_user, 'a_recontacter',       'À recontacter',       'amber',   14, 'open',    false),
    (p_user, 'ne_plus_contacter',   'Ne plus contacter',   'rose',    15, 'blocked', false)
  on conflict (user_id, key) do nothing;
end $$;
revoke all on function private.seed_user_defaults(uuid) from public;

-- Appelée après chaque connexion : rattache l'utilisateur à l'espace si son e-mail (confirmé) est autorisé.
create or replace function public.ensure_membership()
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_email text;
  v_role  text;
begin
  if v_uid is null then
    return false;
  end if;

  select lower(u.email) into v_email
  from auth.users u
  where u.id = v_uid and u.email_confirmed_at is not null;

  select a.role into v_role from private.allowed_emails a where a.email = v_email;
  if v_role is null then
    insert into public.audit_logs (user_id, action, details)
    values (null, 'workspace.access_denied', jsonb_build_object('user_id', v_uid));
    return false;
  end if;

  if not exists (select 1 from public.workspace_members where user_id = v_uid) then
    insert into public.workspace_members (user_id, role) values (v_uid, v_role);
    insert into public.audit_logs (user_id, action) values (v_uid, 'workspace.joined');
  end if;
  perform private.seed_user_defaults(v_uid);
  return true;
end $$;
revoke all on function public.ensure_membership() from public, anon;
grant execute on function public.ensure_membership() to authenticated;

-- ─── Droits d'accès de base : rien pour anon, tout passe par la RLS pour authenticated ──
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- ─── RLS ─────────────────────────────────────────────────────────────────────
alter table public.workspace_members      enable row level security;
alter table public.companies              enable row level security;
alter table public.company_sources        enable row level security;
alter table public.company_contacts       enable row level security;
alter table public.company_social_links   enable row level security;
alter table public.digital_audits         enable row level security;
alter table public.merge_candidates       enable row level security;
alter table public.api_cache              enable row level security;
alter table public.provider_health        enable row level security;
alter table public.user_settings          enable row level security;
alter table public.prospect_statuses      enable row level security;
alter table public.prospects              enable row level security;
alter table public.prospect_status_history enable row level security;
alter table public.prospect_lists         enable row level security;
alter table public.prospect_list_items    enable row level security;
alter table public.prospect_interactions  enable row level security;
alter table public.follow_up_tasks        enable row level security;
alter table public.saved_searches         enable row level security;
alter table public.search_jobs            enable row level security;
alter table public.search_job_tasks       enable row level security;
alter table public.search_results         enable row level security;
alter table public.ai_analyses            enable row level security;
alter table public.ai_messages            enable row level security;
alter table public.suppression_list       enable row level security;
alter table public.audit_logs             enable row level security;

-- Membres : chacun voit sa propre ligne ; aucune écriture directe (ensure_membership uniquement).
create policy members_select_self on public.workspace_members
  for select to authenticated using (user_id = (select auth.uid()));

-- Catalogue partagé : lecture/écriture par les membres.
do $$
declare t text;
begin
  foreach t in array array['companies', 'company_sources', 'company_contacts', 'company_social_links',
                           'digital_audits', 'merge_candidates', 'api_cache', 'provider_health']
  loop
    execute format(
      'create policy %I on public.%I for all to authenticated using ((select private.is_member())) with check ((select private.is_member()))',
      t || '_members', t);
  end loop;
end $$;

-- Données privées : propriétaire uniquement, et seulement s'il est membre.
do $$
declare t text;
begin
  foreach t in array array['user_settings', 'prospect_statuses', 'prospect_lists', 'saved_searches',
                           'search_jobs', 'ai_analyses', 'suppression_list']
  loop
    execute format(
      'create policy %I on public.%I for all to authenticated
         using (user_id = (select auth.uid()) and (select private.is_member()))
         with check (user_id = (select auth.uid()) and (select private.is_member()))',
      t || '_owner', t);
  end loop;
end $$;

-- Tables rattachées à un prospect, une liste ou une recherche : l'objet parent doit aussi
-- appartenir à l'utilisateur (la RLS de la table parente filtre la sous-requête).
create policy prospects_owner on public.prospects for all to authenticated
  using (user_id = (select auth.uid()) and (select private.is_member()))
  with check (
    user_id = (select auth.uid()) and (select private.is_member())
    and (status_id is null or exists (select 1 from public.prospect_statuses s where s.id = status_id))
  );

create policy prospect_status_history_owner on public.prospect_status_history for all to authenticated
  using (user_id = (select auth.uid()) and (select private.is_member()))
  with check (user_id = (select auth.uid()) and (select private.is_member())
              and exists (select 1 from public.prospects p where p.id = prospect_id));

create policy prospect_list_items_owner on public.prospect_list_items for all to authenticated
  using (user_id = (select auth.uid()) and (select private.is_member()))
  with check (user_id = (select auth.uid()) and (select private.is_member())
              and exists (select 1 from public.prospects p where p.id = prospect_id)
              and exists (select 1 from public.prospect_lists l where l.id = list_id));

create policy prospect_interactions_owner on public.prospect_interactions for all to authenticated
  using (user_id = (select auth.uid()) and (select private.is_member()))
  with check (user_id = (select auth.uid()) and (select private.is_member())
              and exists (select 1 from public.prospects p where p.id = prospect_id));

create policy follow_up_tasks_owner on public.follow_up_tasks for all to authenticated
  using (user_id = (select auth.uid()) and (select private.is_member()))
  with check (user_id = (select auth.uid()) and (select private.is_member())
              and exists (select 1 from public.prospects p where p.id = prospect_id));

create policy search_job_tasks_owner on public.search_job_tasks for all to authenticated
  using (user_id = (select auth.uid()) and (select private.is_member()))
  with check (user_id = (select auth.uid()) and (select private.is_member())
              and exists (select 1 from public.search_jobs j where j.id = job_id));

create policy search_results_owner on public.search_results for all to authenticated
  using (user_id = (select auth.uid()) and (select private.is_member()))
  with check (user_id = (select auth.uid()) and (select private.is_member())
              and exists (select 1 from public.search_jobs j where j.id = job_id));

create policy ai_messages_owner on public.ai_messages for all to authenticated
  using (user_id = (select auth.uid()) and (select private.is_member()))
  with check (user_id = (select auth.uid()) and (select private.is_member())
              and (prospect_id is null or exists (select 1 from public.prospects p where p.id = prospect_id)));

-- Journal : lecture et ajout par le propriétaire ; jamais de modification ni de suppression.
create policy audit_logs_select on public.audit_logs for select to authenticated
  using (user_id = (select auth.uid()) and (select private.is_member()));
create policy audit_logs_insert on public.audit_logs for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.is_member()));
revoke update, delete on public.audit_logs from authenticated;
