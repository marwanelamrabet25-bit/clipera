-- ════════════════════════════════════════════════════════════════════════════
-- Logique CRM en base : historique des statuts, dates de contact, relances,
-- vues de lecture, fonctions de recherche et de statistiques.
-- Toutes les fonctions sont « security invoker » (soumises à la RLS) sauf mention contraire.
-- ════════════════════════════════════════════════════════════════════════════

-- ─── Historique automatique des statuts ─────────────────────────────────────
create or replace function private.prospect_status_changed()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_from_label text;
  v_to_label   text;
  v_kind       text;
begin
  if tg_op = 'UPDATE' and new.status_id is not distinct from old.status_id then
    return new;
  end if;
  select label into v_to_label from public.prospect_statuses where id = new.status_id;
  if tg_op = 'UPDATE' then
    select label into v_from_label from public.prospect_statuses where id = old.status_id;
  end if;
  insert into public.prospect_status_history (prospect_id, user_id, from_status_id, to_status_id, from_label, to_label)
  values (new.id, new.user_id,
          case when tg_op = 'UPDATE' then old.status_id end, new.status_id,
          v_from_label, v_to_label);
  return new;
end $$;

create trigger prospects_status_history
  after insert or update of status_id on public.prospects
  for each row execute function private.prospect_status_changed();

-- Statut « Ne plus contacter » : opposition enregistrée, relances ouvertes annulées.
create or replace function private.prospect_block_on_status()
returns trigger language plpgsql set search_path = '' as $$
declare v_kind text;
begin
  select kind into v_kind from public.prospect_statuses where id = new.status_id;
  if v_kind = 'blocked' then
    new.do_not_contact := true;
  end if;
  return new;
end $$;

create trigger prospects_block_on_status
  before insert or update of status_id on public.prospects
  for each row execute function private.prospect_block_on_status();

create or replace function private.prospect_cancel_followups()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.do_not_contact and not coalesce(old.do_not_contact, false) then
    update public.follow_up_tasks
       set status = 'cancelled', notes = btrim(notes || E'\nAnnulée : contact opposé à la prospection.')
     where prospect_id = new.id and status = 'open';
  end if;
  return new;
end $$;

-- Sans liste de colonnes : do_not_contact peut être modifié par le trigger BEFORE sur status_id.
create trigger prospects_cancel_followups
  after update on public.prospects
  for each row execute function private.prospect_cancel_followups();

-- ─── Interactions : dernier contact et compteur ─────────────────────────────
create or replace function private.interaction_touch_prospect()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.type <> 'note' then
    update public.prospects
       set last_contact_at = greatest(coalesce(last_contact_at, new.occurred_at), new.occurred_at),
           contact_count = contact_count + case when coalesce(new.direction, 'outbound') = 'outbound' then 1 else 0 end
     where id = new.prospect_id;
  end if;
  return new;
end $$;

create trigger interactions_touch_prospect
  after insert on public.prospect_interactions
  for each row execute function private.interaction_touch_prospect();

-- ─── Relances : prochaine échéance du prospect ──────────────────────────────
create or replace function private.followups_refresh_prospect()
returns trigger language plpgsql set search_path = '' as $$
declare v_prospect uuid := coalesce(new.prospect_id, old.prospect_id);
begin
  update public.prospects p
     set next_follow_up_at = (
       select min(t.due_at) from public.follow_up_tasks t
        where t.prospect_id = v_prospect and t.status = 'open')
   where p.id = v_prospect;
  return null;
end $$;

create trigger follow_up_tasks_refresh_prospect
  after insert or update of due_at, status or delete on public.follow_up_tasks
  for each row execute function private.followups_refresh_prospect();

-- Aucune relance ne peut être programmée pour un contact opposé à la prospection.
create or replace function private.followups_guard()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status = 'open' and exists (
    select 1 from public.prospects p where p.id = new.prospect_id and p.do_not_contact
  ) then
    raise exception 'prospect_do_not_contact' using errcode = 'P0001';
  end if;
  return new;
end $$;

create trigger follow_up_tasks_guard
  before insert or update of status, due_at on public.follow_up_tasks
  for each row execute function private.followups_guard();

-- ─── Vues de lecture (security_invoker : la RLS des tables s'applique) ─────────
create or replace view public.company_overview with (security_invoker = true) as
select
  c.id, c.siret, c.siren, c.osm_id, c.name, c.legal_name, c.brand_name, c.name_normalized,
  c.naf_code, c.naf_label, c.category_slug, c.category_label,
  c.address_line, c.postal_code, c.city, c.city_code, c.department_code, c.region_code,
  c.latitude, c.longitude, c.admin_status, c.creation_date, c.is_headquarters, c.is_sole_trader,
  c.commercial_opposition, c.website_url, c.website_domain, c.website_status,
  c.phone, c.email, c.has_phone, c.has_email, c.social_count, c.mobile_friendly,
  c.score, c.score_site_creation, c.score_redesign, c.score_social, c.score_seo, c.score_communication,
  c.last_audit_at, c.first_seen_at, c.last_seen_at, c.updated_at,
  p.id                as prospect_id,
  p.status_id,
  s.key               as status_key,
  s.label             as status_label,
  s.color             as status_color,
  s.kind              as status_kind,
  coalesce(p.is_favorite, false)    as is_favorite,
  coalesce(p.do_not_contact, false) or c.commercial_opposition as do_not_contact,
  p.priority,
  p.last_contact_at,
  p.next_follow_up_at,
  p.contact_count,
  p.created_at        as saved_at
from public.companies c
left join public.prospects p on p.company_id = c.id and p.user_id = (select auth.uid())
left join public.prospect_statuses s on s.id = p.status_id;

grant select on public.company_overview to authenticated;

create or replace view public.search_result_overview with (security_invoker = true) as
select co.*, r.job_id, r.providers, r.distance_km, r.first_found_at
from public.search_results r
join public.company_overview co on co.id = r.company_id;

grant select on public.search_result_overview to authenticated;

create or replace view public.list_item_overview with (security_invoker = true) as
select co.*, li.list_id, li.added_at
from public.prospect_list_items li
join public.prospects p on p.id = li.prospect_id
join public.company_overview co on co.id = p.company_id;

grant select on public.list_item_overview to authenticated;

create or replace view public.list_overview with (security_invoker = true) as
select
  l.id, l.name, l.description, l.color, l.created_at, l.updated_at,
  count(li.prospect_id)::int                                                     as total,
  count(*) filter (where p.contact_count > 0)::int                               as contacted,
  count(*) filter (where s.kind = 'won')::int                                    as won,
  count(*) filter (where c.website_status in ('none_found', 'unknown'))::int     as without_website,
  round(avg(c.score))::int                                                       as avg_score,
  max(li.added_at)                                                               as last_added_at
from public.prospect_lists l
left join public.prospect_list_items li on li.list_id = l.id
left join public.prospects p on p.id = li.prospect_id
left join public.prospect_statuses s on s.id = p.status_id
left join public.companies c on c.id = p.company_id
group by l.id;

grant select on public.list_overview to authenticated;

-- ─── File de traitement des recherches ──────────────────────────────────────
-- Réserve des tâches prêtes (ou dont le verrou a expiré) sans conflit entre deux onglets.
create or replace function public.claim_search_tasks(p_job_id uuid, p_limit integer default 1, p_lock_seconds integer default 90)
returns setof public.search_job_tasks
language sql security invoker set search_path = ''
as $$
  with picked as materialized (
    select id from public.search_job_tasks
     where job_id = p_job_id
       and next_attempt_at <= now()
       and (status = 'pending' or (status = 'running' and locked_until < now()))
     order by position
     limit greatest(1, least(p_limit, 20))
     for update skip locked
  )
  update public.search_job_tasks t
     set status = 'running',
         locked_until = now() + make_interval(secs => p_lock_seconds),
         started_at = coalesce(t.started_at, now())
    from picked
   where t.id = picked.id
  returning t.*;
$$;
grant execute on function public.claim_search_tasks(uuid, integer, integer) to authenticated;

-- Recalcule les compteurs d'un job à partir de ses tâches et résultats.
create or replace function public.refresh_search_job(p_job_id uuid)
returns public.search_jobs
language plpgsql security invoker set search_path = ''
as $$
declare
  v_job public.search_jobs;
begin
  update public.search_jobs j set
    total_tasks   = s.total,
    done_tasks    = s.done,
    failed_tasks  = s.failed,
    results_count = (select count(*) from public.search_results r where r.job_id = j.id),
    last_activity_at = now()
  from (
    select count(*)::int as total,
           count(*) filter (where status in ('done', 'skipped'))::int as done,
           count(*) filter (where status = 'error')::int as failed
    from public.search_job_tasks where job_id = p_job_id
  ) s
  where j.id = p_job_id
  returning j.* into v_job;
  return v_job;
end $$;
grant execute on function public.refresh_search_job(uuid) to authenticated;

-- ─── Fusion manuelle de deux fiches (doublon confirmé par l'utilisateur) ───────
-- security definer : opère sur le catalogue partagé et sur les prospects de tous les membres,
-- après vérification de l'appartenance à l'espace.
create or replace function public.merge_companies(p_target uuid, p_source uuid)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  r record;
  v_src public.companies;
  v_target_prospect uuid;
begin
  if not private.is_member() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_target = p_source then
    raise exception 'same_company' using errcode = 'P0001';
  end if;
  perform 1 from public.companies where id in (p_target, p_source) for update;
  select * into v_src from public.companies where id = p_source;
  if v_src.id is null or not exists (select 1 from public.companies where id = p_target) then
    raise exception 'company_not_found' using errcode = 'P0002';
  end if;

  -- Les contraintes d'unicité siret/osm_id interdisent deux valeurs identiques : on libère la source d'abord.
  update public.companies set siret = null, osm_id = null where id = p_source;

  -- Champs vides de la cible complétés par la source (jamais d'écrasement).
  update public.companies t set
    siret           = coalesce(t.siret, v_src.siret),
    siren           = coalesce(t.siren, s.siren),
    osm_id          = coalesce(t.osm_id, v_src.osm_id),
    legal_name      = coalesce(t.legal_name, s.legal_name),
    brand_name      = coalesce(t.brand_name, s.brand_name),
    naf_code        = coalesce(t.naf_code, s.naf_code),
    naf_label       = coalesce(t.naf_label, s.naf_label),
    category_slug   = coalesce(t.category_slug, s.category_slug),
    category_label  = coalesce(t.category_label, s.category_label),
    address_line    = coalesce(t.address_line, s.address_line),
    postal_code     = coalesce(t.postal_code, s.postal_code),
    city            = coalesce(t.city, s.city),
    city_code       = coalesce(t.city_code, s.city_code),
    department_code = coalesce(t.department_code, s.department_code),
    region_code     = coalesce(t.region_code, s.region_code),
    latitude        = coalesce(t.latitude, s.latitude),
    longitude       = coalesce(t.longitude, s.longitude),
    creation_date   = coalesce(t.creation_date, s.creation_date),
    website_url     = coalesce(t.website_url, s.website_url),
    website_domain  = coalesce(t.website_domain, s.website_domain),
    phone           = coalesce(t.phone, s.phone),
    email           = coalesce(t.email, s.email),
    has_phone       = t.has_phone or s.has_phone,
    has_email       = t.has_email or s.has_email,
    commercial_opposition = t.commercial_opposition or s.commercial_opposition,
    osm_tags        = (select array(select distinct unnest(t.osm_tags || s.osm_tags))),
    first_seen_at   = least(t.first_seen_at, s.first_seen_at),
    scored_at       = null
  from public.companies s
  where t.id = p_target and s.id = p_source;

  update public.company_sources set company_id = p_target where company_id = p_source;

  insert into public.company_contacts (company_id, kind, value, value_normalized, label, source, source_url, confidence, status, first_seen_at, last_verified_at)
  select p_target, kind, value, value_normalized, label, source, source_url, confidence, status, first_seen_at, last_verified_at
  from public.company_contacts where company_id = p_source
  on conflict (company_id, kind, value_normalized) do nothing;

  insert into public.company_social_links (company_id, network, url, handle, source, source_url, confidence, status, first_seen_at, last_verified_at)
  select p_target, network, url, handle, source, source_url, confidence, status, first_seen_at, last_verified_at
  from public.company_social_links where company_id = p_source
  on conflict (company_id, network, url) do nothing;

  update public.digital_audits set company_id = p_target where company_id = p_source;

  insert into public.search_results (job_id, company_id, user_id, providers, distance_km, first_found_at)
  select job_id, p_target, user_id, providers, distance_km, first_found_at
  from public.search_results where company_id = p_source
  on conflict (job_id, company_id) do update
    set providers = (select array(select distinct unnest(public.search_results.providers || excluded.providers)));

  update public.ai_analyses set company_id = p_target where company_id = p_source;
  update public.ai_messages set company_id = p_target where company_id = p_source;

  -- Prospects : si l'utilisateur suivait déjà la cible, on rattache tout son historique à ce prospect.
  for r in select * from public.prospects where company_id = p_source loop
    select id into v_target_prospect from public.prospects where company_id = p_target and user_id = r.user_id;
    if v_target_prospect is null then
      update public.prospects set company_id = p_target where id = r.id;
    else
      update public.prospect_interactions set prospect_id = v_target_prospect where prospect_id = r.id;
      update public.follow_up_tasks set prospect_id = v_target_prospect where prospect_id = r.id;
      update public.prospect_status_history set prospect_id = v_target_prospect where prospect_id = r.id;
      update public.ai_messages set prospect_id = v_target_prospect where prospect_id = r.id;
      update public.ai_analyses set prospect_id = v_target_prospect where prospect_id = r.id;
      insert into public.prospect_list_items (list_id, prospect_id, user_id, added_at)
      select list_id, v_target_prospect, user_id, added_at from public.prospect_list_items where prospect_id = r.id
      on conflict do nothing;
      update public.prospects t set
        is_favorite = t.is_favorite or r.is_favorite,
        do_not_contact = t.do_not_contact or r.do_not_contact,
        notes = btrim(t.notes || case when r.notes <> '' then E'\n' || r.notes else '' end),
        contact_count = t.contact_count + r.contact_count,
        last_contact_at = greatest(t.last_contact_at, r.last_contact_at)
      where t.id = v_target_prospect;
      delete from public.prospects where id = r.id;
    end if;
  end loop;

  update public.merge_candidates set status = 'merged', resolved_at = now()
   where (company_id = p_target and candidate_id = p_source) or (company_id = p_source and candidate_id = p_target);

  delete from public.companies where id = p_source;

  insert into public.audit_logs (user_id, action, entity_type, entity_id, details)
  values (auth.uid(), 'company.merged', 'company', p_target::text, jsonb_build_object('merged_from', p_source));
  return p_target;
end $$;
revoke all on function public.merge_companies(uuid, uuid) from public, anon;
grant execute on function public.merge_companies(uuid, uuid) to authenticated;

-- ─── Tableau de bord : statistiques calculées sur les données réelles ─────────
create or replace function public.dashboard_stats(p_days integer default 30)
returns jsonb
language plpgsql stable security invoker set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_since timestamptz := now() - make_interval(days => greatest(1, least(p_days, 730)));
  v_today_start timestamptz := date_trunc('day', now());
  v_result jsonb;
begin
  with
  my_prospects as (
    select p.*, s.kind as status_kind, s.key as status_key
    from public.prospects p left join public.prospect_statuses s on s.id = p.status_id
    where p.user_id = v_uid
  ),
  my_interactions as (
    select * from public.prospect_interactions where user_id = v_uid and occurred_at >= v_since
  )
  select jsonb_build_object(
    'period_days', p_days,
    'discovered_total', (select count(distinct company_id) from public.search_results where user_id = v_uid),
    'discovered_period', (select count(distinct company_id) from public.search_results where user_id = v_uid and first_found_at >= v_since),
    'saved_total', (select count(*) from my_prospects),
    'saved_period', (select count(*) from my_prospects where created_at >= v_since),
    'contacted_total', (select count(*) from my_prospects where contact_count > 0),
    'calls_period', (select count(*) from my_interactions where type = 'call'),
    'messages_period', (select count(*) from my_interactions where type in ('email', 'instagram', 'facebook', 'linkedin', 'sms') and coalesce(direction, 'outbound') = 'outbound'),
    'replies_period', (select count(*) from my_interactions where type = 'reply' or direction = 'inbound' or outcome = 'replied'),
    'interested_total', (select count(*) from my_prospects where status_key in ('interesse', 'rendez_vous', 'proposition_envoyee')),
    'meetings_period', (select count(*) from my_interactions where type = 'meeting' or outcome = 'meeting_booked'),
    'won_total', (select count(*) from my_prospects where status_kind = 'won'),
    'followups_open', (select count(*) from public.follow_up_tasks where user_id = v_uid and status = 'open'),
    'followups_overdue', (select count(*) from public.follow_up_tasks where user_id = v_uid and status = 'open' and due_at < v_today_start),
    'followups_today', (select count(*) from public.follow_up_tasks where user_id = v_uid and status = 'open' and due_at >= v_today_start and due_at < v_today_start + interval '1 day'),
    'activity', coalesce((
      select jsonb_agg(jsonb_build_object('day', d.day, 'calls', d.calls, 'messages', d.messages, 'other', d.other) order by d.day)
      from (
        select g.day::date as day,
               count(i.id) filter (where i.type = 'call') as calls,
               count(i.id) filter (where i.type in ('email', 'instagram', 'facebook', 'linkedin', 'sms')) as messages,
               count(i.id) filter (where i.type not in ('call', 'email', 'instagram', 'facebook', 'linkedin', 'sms')) as other
        from generate_series(date_trunc('day', v_since), date_trunc('day', now()), interval '1 day') g(day)
        left join my_interactions i on date_trunc('day', i.occurred_at) = g.day
        group by g.day
      ) d), '[]'::jsonb),
    'pipeline', coalesce((
      select jsonb_agg(jsonb_build_object('key', s.key, 'label', s.label, 'color', s.color, 'kind', s.kind, 'count', coalesce(c.n, 0)) order by s.position)
      from public.prospect_statuses s
      left join (select status_id, count(*) as n from my_prospects group by status_id) c on c.status_id = s.id
      where s.user_id = v_uid), '[]'::jsonb),
    'by_sector', coalesce((
      select jsonb_agg(jsonb_build_object('label', x.label, 'count', x.n) order by x.n desc)
      from (
        select coalesce(c.category_label, c.naf_label, 'Non classé') as label, count(*) as n
        from my_prospects p join public.companies c on c.id = p.company_id
        group by 1 order by 2 desc limit 8
      ) x), '[]'::jsonb),
    'by_zone', coalesce((
      select jsonb_agg(jsonb_build_object('code', x.code, 'count', x.n) order by x.n desc)
      from (
        select coalesce(c.department_code, '??') as code, count(*) as n
        from my_prospects p join public.companies c on c.id = p.company_id
        group by 1 order by 2 desc limit 8
      ) x), '[]'::jsonb),
    'funnel', jsonb_build_object(
      'saved', (select count(*) from my_prospects),
      'contacted', (select count(*) from my_prospects where contact_count > 0),
      'replied', (select count(distinct prospect_id) from public.prospect_interactions where user_id = v_uid and (type = 'reply' or direction = 'inbound' or outcome = 'replied')),
      'meeting', (select count(distinct prospect_id) from public.prospect_interactions where user_id = v_uid and (type = 'meeting' or outcome = 'meeting_booked')),
      'won', (select count(*) from my_prospects where status_kind = 'won')
    )
  ) into v_result;
  return v_result;
end $$;
grant execute on function public.dashboard_stats(integer) to authenticated;

-- ─── Conservation des données (RGPD) ─────────────────────────────────────────
-- Supprime les résultats de recherche anciens et les fiches jamais suivies non revues depuis la durée choisie.
create or replace function public.apply_retention()
returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare
  v_months smallint;
  v_results int;
  v_companies int;
  v_cache int;
begin
  if not private.is_member() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select retention_months into v_months from public.user_settings where user_id = auth.uid();
  v_months := coalesce(v_months, 36);

  delete from public.search_results
   where user_id = auth.uid() and first_found_at < now() - make_interval(months => v_months);
  get diagnostics v_results = row_count;

  delete from public.companies c
   where c.last_seen_at < now() - make_interval(months => v_months)
     and not exists (select 1 from public.prospects p where p.company_id = c.id)
     and not exists (select 1 from public.search_results r where r.company_id = c.id);
  get diagnostics v_companies = row_count;

  delete from public.api_cache where expires_at < now();
  get diagnostics v_cache = row_count;

  insert into public.audit_logs (user_id, action, details)
  values (auth.uid(), 'retention.applied',
          jsonb_build_object('months', v_months, 'results', v_results, 'companies', v_companies, 'cache', v_cache));
  return jsonb_build_object('months', v_months, 'results', v_results, 'companies', v_companies, 'cache', v_cache);
end $$;
grant execute on function public.apply_retention() to authenticated;
