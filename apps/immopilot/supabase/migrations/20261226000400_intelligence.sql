-- IMMOPILOT — 4/5 : recherche, rapprochement acheteurs/biens, alertes, statistiques, rappels.
-- Fonctions « security invoker » : la RLS de l'utilisateur s'applique à tout ce qu'elles lisent.

create or replace function public.global_search(p_org uuid, p_query text, p_limit int default 6)
returns table (category text, id uuid, title text, subtitle text, link text, rank real)
language sql stable security invoker set search_path = ''
as $$
  with q as (select private.norm(btrim(p_query)) as n, '%' || replace(replace(private.norm(btrim(p_query)), '%', ''), ' ', '%') || '%' as p,
                    nullif(private.digits(p_query), '') as d)
  select r.* from (
    select * from (select 'client'::text, c.id, c.display_name, concat_ws(' · ', nullif(c.phone, ''), nullif(c.city, ''), nullif(c.email, '')), '/clients/' || c.id, extensions.similarity(c.search_text, q.n)
      from public.contacts c, q where c.organization_id = p_org and c.anonymized_at is null
        and (c.search_text like q.p or (length(q.d) >= 4 and c.phone_digits like '%' || q.d || '%')) order by 6 desc limit p_limit) a
    union all select * from (select 'bien', p.id, coalesce(nullif(p.title, ''), initcap(replace(p.type, '_', ' ')) || ' — ' || p.city), concat_ws(' · ', p.reference, p.city, private.eur(p.price)), '/biens/' || p.id, extensions.similarity(p.search_text, q.n)
      from public.properties p, q where p.organization_id = p_org and p.search_text like q.p order by 6 desc limit p_limit) b
    union all select * from (select 'mandat', m.id, coalesce('Mandat n° ' || m.number, 'Mandat (brouillon)'), concat_ws(' · ', c.display_name, p.city), '/mandats/' || m.id, 0.5::real
      from q, public.mandates m join public.contacts c on c.id = m.contact_id left join public.properties p on p.id = m.property_id
      where m.organization_id = p_org and (m.number::text = q.n or c.search_text like q.p or p.search_text like q.p) order by m.created_at desc limit p_limit) c
    union all select * from (select 'visite', v.id, 'Visite du ' || private.fr_datetime(v.scheduled_at), concat_ws(' · ', c.display_name, p.city), '/visites/' || v.id, 0.4::real
      from q, public.visits v left join public.contacts c on c.id = v.contact_id left join public.properties p on p.id = v.property_id
      where v.organization_id = p_org and (c.search_text like q.p or p.search_text like q.p) order by v.scheduled_at desc limit p_limit) d
    union all select * from (select 'transaction', t.id, t.title, concat_ws(' · ', s.label, private.eur(t.price)), '/transactions/' || t.id, extensions.similarity(private.norm(t.title), q.n)
      from q, public.transactions t join public.pipeline_stages s on s.id = t.stage_id where t.organization_id = p_org and private.norm(t.title) like q.p order by 6 desc limit p_limit) e
    union all select * from (select 'document', d.id, d.name, to_char(d.created_at, 'DD/MM/YYYY'), '/documents?q=' || d.name, extensions.similarity(d.search_text, q.n)
      from public.documents d, q where d.organization_id = p_org and d.search_text like q.p order by 6 desc limit p_limit) f
    union all select * from (select 'tache', t.id, t.title, concat_ws(' · ', case t.status when 'terminee' then 'Terminée' else 'À faire' end, to_char(t.due_date, 'DD/MM/YYYY')), '/taches?ouvrir=' || t.id, extensions.similarity(private.norm(t.title), q.n)
      from public.tasks t, q where t.organization_id = p_org and t.status <> 'annulee' and private.norm(t.title) like q.p order by 6 desc limit p_limit) g
  ) r(category, id, title, subtitle, link, rank), q where length(q.n) >= 2
$$;

create or replace function public.find_duplicate_contacts(p_org uuid, p_first text, p_last text, p_email text, p_phone text, p_exclude uuid default null)
returns table (id uuid, display_name text, email text, phone text, city text, reason text)
language sql stable security invoker set search_path = ''
as $$
  select c.id, c.display_name, c.email, c.phone, c.city,
    case when nullif(btrim(p_email), '') is not null and lower(c.email) = lower(btrim(p_email)) then 'même email'
         when length(private.digits(p_phone)) >= 6 and c.phone_digits = private.digits(p_phone) then 'même téléphone'
         else 'même nom' end
  from public.contacts c
  where c.organization_id = p_org and c.anonymized_at is null and c.id is distinct from p_exclude
    and ((nullif(btrim(p_email), '') is not null and lower(c.email) = lower(btrim(p_email)))
      or (length(private.digits(p_phone)) >= 6 and c.phone_digits = private.digits(p_phone))
      or (nullif(btrim(p_last), '') is not null and private.norm(btrim(c.last_name)) = private.norm(btrim(p_last))
          and (private.norm(btrim(c.first_name)) = private.norm(btrim(p_first)) or btrim(coalesce(p_first, '')) = '' or btrim(c.first_name) = '')))
  limit 5
$$;

-- Rapprochement : chaque critère renvoie ok / a_verifier / non, avec son explication. Un critère bloquant à « non » élimine le bien.
create or replace function public.match_buyers(p_org uuid, p_contact uuid default null, p_property uuid default null, p_min int default 50)
returns table (contact_id uuid, contact_name text, property_id uuid, property_title text, city text, price numeric, listed_at date, score int, reasons jsonb)
language sql stable security invoker set search_path = ''
as $$
  with paires as (
    select bc.*, ct.display_name, p.id as pid, coalesce(nullif(p.title, ''), initcap(replace(p.type, '_', ' ')) || ' — ' || p.city) as ptitle,
      p.type as ptype, p.city as pcity, p.postal_code as pcp, p.price as pprice, p.surface as psurface, p.land_surface as pland,
      p.rooms as prooms, p.bedrooms as pbedrooms, p.features as pfeatures, p.listed_at as plisted
    from public.buyer_criteria bc
    join public.contacts ct on ct.id = bc.contact_id and ct.archived_at is null and ct.status <> 'inactif'
    join public.properties p on p.organization_id = bc.organization_id and p.archived_at is null and p.owner_id is distinct from bc.contact_id
    join public.property_statuses s on s.id = p.status_id and (s.category = 'marche' or (p_property is not null and s.category = 'amont'))
    where bc.organization_id = p_org and bc.is_active and (p_contact is null or bc.contact_id = p_contact) and (p_property is null or p.id = p_property)
      and (bc.budget_max is not null or cardinality(bc.property_types) > 0 or cardinality(bc.cities) > 0)
  ), regles as (
    select x.contact_id, x.display_name, x.pid, x.ptitle, x.pcity, x.pprice, x.plisted, k.ord, k.label, k.state, k.weight, k.hard
    from paires x cross join lateral (
      select 1 as ord, 'Budget' as label, 30 as weight, true as hard,
        case when x.pprice is null then 'a_verifier' when x.pprice <= x.budget_max and x.pprice >= coalesce(x.budget_min, 0) then 'ok'
             when x.pprice > x.budget_max * 1.08 then 'non' else 'a_verifier' end as state where x.budget_max is not null
      union all select 2, 'Type de bien', 20, true, case when x.ptype = any(x.property_types) then 'ok' else 'non' end where cardinality(x.property_types) > 0
      union all select 3, 'Secteur', 25, true, case when exists (select 1 from unnest(x.cities) v where private.norm(btrim(v)) = private.norm(btrim(x.pcity)) or btrim(v) = x.pcp
             or (btrim(v) ~ '^\d{2}$' and x.pcp like btrim(v) || '%')) then 'ok' else 'non' end where cardinality(x.cities) > 0
      union all select 4, 'Surface', 10, false, case when x.psurface is null then 'a_verifier' when x.psurface >= x.surface_min then 'ok' when x.psurface >= x.surface_min * 0.9 then 'a_verifier' else 'non' end where x.surface_min is not null
      union all select 5, 'Chambres', 10, false, case when x.pbedrooms is null then 'a_verifier' when x.pbedrooms >= x.bedrooms_min then 'ok' else 'non' end where x.bedrooms_min is not null
      union all select 6, 'Pièces', 5, false, case when x.prooms is null then 'a_verifier' when x.prooms >= x.rooms_min then 'ok' else 'non' end where x.rooms_min is not null
      union all select 7, 'Terrain', 8, false, case when x.pland is null then 'a_verifier' when x.pland >= x.land_min then 'ok' else 'non' end where x.land_min is not null
      union all select 8, 'Indispensable : ' || m, 10, false, case when m = any(x.pfeatures) then 'ok' else 'a_verifier' end from unnest(x.must_have) m
      union all select 9, 'Souhaité : ' || m, 3, false, case when m = any(x.pfeatures) then 'ok' else 'a_verifier' end from unnest(x.nice_to_have) m
    ) k
  )
  select r.contact_id, r.display_name, r.pid, r.ptitle, r.pcity, r.pprice, r.plisted,
    round(100.0 * sum(case r.state when 'ok' then r.weight when 'a_verifier' then r.weight * 0.5 else 0 end) / sum(r.weight))::int as score,
    jsonb_agg(jsonb_build_object('label', r.label, 'etat', r.state) order by r.ord, r.label)
  from regles r group by 1, 2, 3, 4, 5, 6, 7
  having not bool_or(r.hard and r.state = 'non')
    and round(100.0 * sum(case r.state when 'ok' then r.weight when 'a_verifier' then r.weight * 0.5 else 0 end) / sum(r.weight)) >= p_min
  order by score desc, r.plisted desc nulls last
$$;

-- Documents requis manquants pour un mandat actif ou une transaction ouverte.
create or replace function public.missing_documents(p_org uuid, p_mandate uuid default null, p_transaction uuid default null)
returns table (entity_type text, entity_id uuid, category text, label text)
language sql stable security invoker set search_path = ''
as $$
  select 'mandat', m.id, r.category, r.label from public.mandates m
    join public.document_requirements r on r.organization_id = m.organization_id and r.entity_type = 'mandat'
    where m.organization_id = p_org and p_transaction is null and (m.id = p_mandate or (p_mandate is null and m.status = 'actif'))
      and not exists (select 1 from public.documents d where d.organization_id = p_org and d.category = r.category
        and (d.mandate_id = m.id or d.property_id = m.property_id or (r.category = 'piece_identite' and d.contact_id = m.contact_id)))
  union all
  select 'transaction', t.id, r.category, r.label from public.transactions t
    join public.pipeline_stages s on s.id = t.stage_id
    join public.document_requirements r on r.organization_id = t.organization_id and r.entity_type = 'transaction'
    where t.organization_id = p_org and p_mandate is null and (t.id = p_transaction or (p_transaction is null and t.status = 'ouvert' and (t.compromis_date is not null or t.offer_date is not null)))
      and (p_transaction is not null or r.category = 'offre_signee' or t.compromis_date is not null)
      and not exists (select 1 from public.documents d where d.organization_id = p_org and d.category = r.category
        and (d.transaction_id = t.id or (d.property_id = t.property_id and r.category = 'diagnostics')))
$$;

-- Alertes : règles explicites, réglables, chacune avec sa raison. p_user null = toute l'équipe.
create or replace function public.get_alerts(p_org uuid, p_user uuid default null)
returns table (alert_key text, rule text, priority int, title text, reason text, link text, since timestamptz,
  contact_id uuid, property_id uuid, transaction_id uuid, mandate_id uuid, visit_id uuid, task_id uuid)
language sql stable security invoker set search_path = ''
as $$
  with r as (select * from public.automation_rules where organization_id = p_org and enabled),
  auj as (select (now() at time zone 'Europe/Paris')::date as d),
  a as (
    select r.rule, v.id as eid, r.priority, 'Compte rendu à faire' as title,
      'Visite du ' || private.fr_datetime(v.scheduled_at) || coalesce(' avec ' || c.display_name, '') || ' (' || p.city || '), aucun compte rendu enregistré.' as reason,
      '/visites/' || v.id as link, v.scheduled_at as since, v.contact_id, v.property_id, null::uuid as transaction_id, null::uuid as mandate_id, v.id as visit_id, null::uuid as task_id
    from r join public.visits v on r.rule = 'visite_sans_compte_rendu' and v.organization_id = p_org
      join public.properties p on p.id = v.property_id left join public.contacts c on c.id = v.contact_id
    where v.status <> 'annulee' and v.scheduled_at < now() - make_interval(hours => r.threshold) and v.scheduled_at > now() - interval '60 days'
      and not exists (select 1 from public.visit_reports vr where vr.visit_id = v.id) and (p_user is null or v.assigned_to = p_user)
    union all
    select r.rule, c.id, r.priority, c.display_name || ' : à recontacter',
      case when c.last_contact_at is null then 'Aucun échange enregistré depuis la création de la fiche, il y a ' else 'Dernier échange il y a ' end
        || extract(day from now() - coalesce(c.last_contact_at, c.created_at))::int || ' jours, aucune action prévue.',
      '/clients/' || c.id, coalesce(c.last_contact_at, c.created_at), c.id, null, null, null, null, null
    from r join public.contacts c on r.rule = 'client_sans_reponse' and c.organization_id = p_org
    where c.archived_at is null and c.status in ('nouveau','actif') and coalesce(c.last_contact_at, c.created_at) < now() - make_interval(days => greatest(r.threshold, 1))
      and exists (select 1 from public.contact_roles cr where cr.contact_id = c.id and cr.role in ('acheteur','vendeur','proprietaire','acquereur','prospect'))
      and not exists (select 1 from public.tasks t where t.contact_id = c.id and t.status = 'a_faire')
      and not exists (select 1 from public.appointments ap where ap.contact_id = c.id and ap.starts_at > now() and ap.status <> 'annule')
      and (p_user is null or c.assigned_to = p_user)
    union all
    select r.rule, t.id, r.priority, t.title, 'Échéance dépassée depuis ' || (auj.d - t.due_date) || case when auj.d - t.due_date > 1 then ' jours.' else ' jour.' end,
      '/taches?ouvrir=' || t.id, t.due_date::timestamptz, t.contact_id, t.property_id, t.transaction_id, t.mandate_id, null, t.id
    from auj, r join public.tasks t on r.rule = 'tache_en_retard' and t.organization_id = p_org
    where t.status = 'a_faire' and t.due_date < auj.d - r.threshold and (p_user is null or t.assigned_to = p_user)
    union all
    select r.rule, m.id, r.priority, 'Mandat n° ' || m.number || case when m.ends_at < auj.d then ' : échu' else ' : échéance proche' end,
      case when m.ends_at < auj.d then 'Arrivé à échéance le ' else 'Prend fin le ' end || to_char(m.ends_at, 'DD/MM/YYYY') || ' (' || c.display_name || coalesce(', ' || p.city, '') || ').',
      '/mandats/' || m.id, m.ends_at::timestamptz, m.contact_id, m.property_id, null, m.id, null, null
    from auj, r join public.mandates m on r.rule = 'mandat_echeance' and m.organization_id = p_org join public.contacts c on c.id = m.contact_id left join public.properties p on p.id = m.property_id
    where m.status = 'actif' and m.ends_at <= auj.d + r.threshold and (p_user is null or m.assigned_to = p_user)
    union all
    select r.rule, t.id, r.priority, t.title || ' : aucune prochaine action', 'Dossier à l’étape « ' || s.label || ' » sans tâche ni rendez-vous à venir.',
      '/transactions/' || t.id, t.updated_at, null, t.property_id, t.id, null, null, null
    from r join public.transactions t on r.rule = 'dossier_sans_action' and t.organization_id = p_org join public.pipeline_stages s on s.id = t.stage_id
    where t.status = 'ouvert' and not exists (select 1 from public.tasks k where k.transaction_id = t.id and k.status = 'a_faire')
      and not exists (select 1 from public.appointments ap where ap.transaction_id = t.id and ap.starts_at > now() and ap.status <> 'annule') and (p_user is null or t.assigned_to = p_user)
    union all
    select r.rule, t.id, r.priority, t.title || ' : dossier immobile', 'À l’étape « ' || s.label || ' » depuis ' || extract(day from now() - t.stage_changed_at)::int || ' jours.',
      '/transactions/' || t.id, t.stage_changed_at, null, t.property_id, t.id, null, null, null
    from r join public.transactions t on r.rule = 'dossier_stagnant' and t.organization_id = p_org join public.pipeline_stages s on s.id = t.stage_id
    where t.status = 'ouvert' and t.stage_changed_at < now() - make_interval(days => greatest(r.threshold, 1)) and (p_user is null or t.assigned_to = p_user)
    union all
    select r.rule, md.entity_id, r.priority, case md.entity_type when 'mandat' then 'Mandat n° ' || m.number else t.title end || ' : ' || md.n || case when md.n > 1 then ' documents manquants' else ' document manquant' end,
      md.labels || '.', case md.entity_type when 'mandat' then '/mandats/' else '/transactions/' end || md.entity_id, coalesce(m.registered_at, t.created_at),
      m.contact_id, coalesce(m.property_id, t.property_id), t.id, m.id, null, null
    from r join (select x.entity_type, x.entity_id, count(*) as n, string_agg(x.label, ', ' order by x.label) as labels from public.missing_documents(p_org) x group by 1, 2) md on r.rule = 'document_manquant'
      left join public.mandates m on md.entity_type = 'mandat' and m.id = md.entity_id left join public.transactions t on md.entity_type = 'transaction' and t.id = md.entity_id
    where p_user is null or coalesce(m.assigned_to, t.assigned_to) = p_user
    union all
    select r.rule, md5(x.contact_id::text || x.property_id::text)::uuid, r.priority, x.contact_name || ' : un bien correspond', x.property_title || ' (' || x.city || coalesce(', ' || private.eur(x.price), '') || '), compatible à ' || x.score || ' %.',
      '/clients/' || x.contact_id || '?onglet=recherche', x.listed_at::timestamptz, x.contact_id, x.property_id, null, null, null, null
    from auj, r join public.match_buyers(p_org, p_min => 75) x on r.rule = 'acheteur_correspondant' join public.contacts c on c.id = x.contact_id
    where x.listed_at >= auj.d - r.threshold and not exists (select 1 from public.visits v where v.contact_id = x.contact_id and v.property_id = x.property_id)
      and (p_user is null or c.assigned_to = p_user)
  )
  select a.rule || ':' || a.eid, a.rule, a.priority, a.title, a.reason, a.link, a.since, a.contact_id, a.property_id, a.transaction_id, a.mandate_id, a.visit_id, a.task_id
  from a where not exists (select 1 from public.alert_dismissals d where d.user_id = (select auth.uid()) and d.organization_id = p_org and d.alert_key = a.rule || ':' || a.eid and d.until > now())
  order by a.priority desc, a.since asc nulls last
$$;

-- Conflits d'agenda d'un collaborateur.
create or replace function public.appointment_conflicts(p_org uuid, p_user uuid, p_start timestamptz, p_end timestamptz, p_exclude uuid default null)
returns table (id uuid, title text, starts_at timestamptz, ends_at timestamptz)
language sql stable security invoker set search_path = ''
as $$
  select a.id, a.title, a.starts_at, a.ends_at from public.appointments a
  where a.organization_id = p_org and a.assigned_to = p_user and a.status in ('planifie','confirme') and a.id is distinct from p_exclude
    and a.starts_at < p_end and a.ends_at > p_start order by a.starts_at
$$;

-- Statistiques : uniquement des comptages sur les données réelles de la période.
create or replace function public.org_stats(p_org uuid, p_from date, p_to date, p_user uuid default null) returns jsonb
language sql stable security invoker set search_path = ''
as $$
  with b as (select p_from::timestamp at time zone 'Europe/Paris' as f, (p_to + 1)::timestamp at time zone 'Europe/Paris' as t),
  man as (select * from public.mandates where organization_id = p_org and number is not null and signed_at between p_from and p_to and (p_user is null or assigned_to = p_user)),
  vis as (select v.* from public.visits v, b where v.organization_id = p_org and v.status = 'terminee' and v.scheduled_at >= b.f and v.scheduled_at < b.t and (p_user is null or v.assigned_to = p_user)),
  tr as (select * from public.transactions where organization_id = p_org and (p_user is null or assigned_to = p_user)),
  -- Vente comptée à la date de l'acte, ou au jour de la clôture si l'acte n'était que prévu plus tard (least ignore les valeurs nulles).
  ven as (select tr.*, least(tr.deed_date, (tr.closed_at at time zone 'Europe/Paris')::date) as d from tr where status = 'gagne'),
  venp as (select * from ven where d between p_from and p_to),
  mois as (select generate_series(date_trunc('month', p_from::timestamp), date_trunc('month', p_to::timestamp), interval '1 month')::date as m)
  select jsonb_build_object(
    'mandats', (select count(*) from man),
    'mandats_exclusifs', (select count(*) from man where type in ('exclusif','semi_exclusif')),
    'biens_commercialises', (select count(*) from public.properties p join public.property_statuses s on s.id = p.status_id where p.organization_id = p_org and p.archived_at is null and s.category = 'marche' and (p_user is null or p.assigned_to = p_user)),
    'visites', (select count(*) from vis),
    'offres', (select count(*) from tr where offer_date between p_from and p_to),
    'ventes', (select count(*) from venp),
    'honoraires', (select coalesce(sum(fee_amount), 0) from venp),
    'volume', (select coalesce(sum(price), 0) from venp),
    'transactions_ouvertes', (select count(*) from tr where status = 'ouvert'),
    'honoraires_en_cours', (select coalesce(sum(fee_amount), 0) from tr where status = 'ouvert'),
    'perdues', (select count(*) from tr, b where status = 'perdu' and closed_at >= b.f and closed_at < b.t),
    'mensuel', (select coalesce(jsonb_agg(jsonb_build_object('mois', m, 'mandats', (select count(*) from man where date_trunc('month', signed_at::timestamp) = m),
        'visites', (select count(*) from vis where date_trunc('month', scheduled_at at time zone 'Europe/Paris') = m),
        'ventes', (select count(*) from venp where date_trunc('month', d::timestamp) = m),
        'honoraires', (select coalesce(sum(fee_amount), 0) from venp where date_trunc('month', d::timestamp) = m)) order by m), '[]') from mois),
    'agents', (select coalesce(jsonb_agg(jsonb_build_object('id', pr.id, 'nom', btrim(pr.first_name || ' ' || pr.last_name),
        'mandats', (select count(*) from man where assigned_to = pr.id), 'visites', (select count(*) from vis where assigned_to = pr.id),
        'offres', (select count(*) from tr where assigned_to = pr.id and offer_date between p_from and p_to),
        'ventes', (select count(*) from venp where assigned_to = pr.id), 'honoraires', (select coalesce(sum(fee_amount), 0) from venp where assigned_to = pr.id)) order by pr.last_name), '[]')
      from public.organization_members om join public.profiles pr on pr.id = om.user_id where om.organization_id = p_org and (p_user is null or om.user_id = p_user)))
$$;

-- ───────────── Rappels ─────────────
-- Rappel avant rendez-vous, et un seul résumé par jour (jamais une notification par tâche).
create or replace function private.emit_reminders(p_user uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare local_now timestamp := now() at time zone 'Europe/Paris';
begin
  insert into public.notifications(organization_id, user_id, type, title, body, link, dedupe_key)
  select a.organization_id, a.assigned_to, 'rappel', a.title, private.appointment_label(a.type) || ' à ' || to_char(a.starts_at at time zone 'Europe/Paris', 'HH24"h"MI') || coalesce(' — ' || a.location, ''),
    '/agenda?date=' || to_char(a.starts_at at time zone 'Europe/Paris', 'YYYY-MM-DD'), 'rappel:' || a.id || ':' || extract(epoch from a.starts_at)
  from public.appointments a join public.profiles p on p.id = a.assigned_to
  where a.status in ('planifie','confirme') and a.reminder_minutes is not null and a.starts_at > now() and a.starts_at <= now() + make_interval(mins => a.reminder_minutes)
    and (p_user is null or a.assigned_to = p_user) and coalesce((p.preferences->>'rappels')::boolean, true)
  on conflict (user_id, dedupe_key) do nothing;

  if local_now::time >= '07:30' and local_now::time < '20:00' then
    insert into public.notifications(organization_id, user_id, type, title, body, link, dedupe_key)
    select t.organization_id, t.assigned_to, 'resume', 'Vos tâches du jour',
      concat_ws(', ', nullif(count(*) filter (where t.due_date = local_now::date), 0) || ' à faire aujourd’hui', nullif(count(*) filter (where t.due_date < local_now::date), 0) || ' en retard') || '.',
      '/taches', 'resume:' || t.organization_id || ':' || local_now::date
    from public.tasks t join public.profiles p on p.id = t.assigned_to
    where t.status = 'a_faire' and t.due_date <= local_now::date and (p_user is null or t.assigned_to = p_user) and coalesce((p.preferences->>'resume')::boolean, true)
    group by t.organization_id, t.assigned_to
    on conflict (user_id, dedupe_key) do nothing;
  end if;
end $$;

-- Appelée par l'application ouverte : les rappels fonctionnent même sans tâche planifiée côté base.
create or replace function public.refresh_notifications() returns int
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return 0; end if;
  perform private.emit_reminders(auth.uid());
  return (select count(*) from public.notifications where user_id = auth.uid() and read_at is null);
end $$;

do $$ begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('immopilot-rappels', '*/5 * * * *', 'select private.emit_reminders()');
  end if;
end $$;

revoke execute on function private.emit_reminders(uuid) from public, anon, authenticated;
revoke execute on function public.global_search(uuid, text, int), public.find_duplicate_contacts(uuid, text, text, text, text, uuid), public.match_buyers(uuid, uuid, uuid, int),
  public.missing_documents(uuid, uuid, uuid), public.get_alerts(uuid, uuid), public.appointment_conflicts(uuid, uuid, timestamptz, timestamptz, uuid),
  public.org_stats(uuid, date, date, uuid), public.refresh_notifications() from public, anon;
grant execute on function public.global_search(uuid, text, int), public.find_duplicate_contacts(uuid, text, text, text, text, uuid), public.match_buyers(uuid, uuid, uuid, int),
  public.missing_documents(uuid, uuid, uuid), public.get_alerts(uuid, uuid), public.appointment_conflicts(uuid, uuid, timestamptz, timestamptz, uuid),
  public.org_stats(uuid, date, date, uuid), public.refresh_notifications() to authenticated;
