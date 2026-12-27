-- PILOT IMMO : mesure de la conversion. Aucun nom, aucune adresse IP, aucun cookie. Effacé après treize mois par le passage quotidien.
create table public.events (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  event text not null check (event in ('page_vue','cta','tarifs_clic','tarifs_vus','formule_mensuelle','formule_annuelle','inscription_commencee',
    'inscription_terminee','carte_enregistree','essai_commence','abonnement_converti','resiliation','abonnement_termine','paiement_echoue')),
  visit uuid,                                          -- tiré au hasard par la page ouverte, perdu quand elle se ferme
  path text check (length(path) <= 120), place text check (length(place) <= 20), plan text check (plan in ('mensuel','annuel')), variant text check (length(variant) <= 40),
  subject text,                                        -- empreinte d'un abonnement, pour les événements du serveur
  test boolean not null default false,                 -- constaté avec des clés de test de Stripe : jamais mélangé aux vrais chiffres
  key text unique                                      -- un événement du serveur ne compte qu'une fois
);
create index on public.events(event, at);
create index on public.events(at);
create index on public.events(subject) where subject is not null;

-- Les personnes qui pilotent PILOT IMMO lui-même. Aucun rapport avec les rôles d'une agence.
create table public.platform_admins (user_id uuid primary key references auth.users(id) on delete cascade, created_at timestamptz not null default now());

alter table public.events enable row level security;
alter table public.platform_admins enable row level security;
revoke all on public.events, public.platform_admins from anon, authenticated;
grant all on public.events, public.platform_admins to service_role;
create policy lecture on public.platform_admins for select to authenticated using (user_id = (select auth.uid()));
grant select on public.platform_admins to authenticated;

-- Le tableau de la page Pilotage. Ne renvoie que des totaux.
create or replace function public.measure_summary(p_since timestamptz, p_test boolean default false, p_experiment_since timestamptz default null)
returns jsonb language sql stable set search_path = ''
as $$
  with navigateur as (
    select event, count(distinct visit)::int as n from public.events where at >= p_since and visit is not null group by event
  ), serveur as (
    select event, count(*)::int as n from public.events where at >= p_since and visit is null and test = p_test group by event
  ), essais as ( -- essais arrivés à leur terme pendant la période. Un jour de marge : le paiement suit la fin de l'essai
    select exists (select 1 from public.events c where c.subject = e.subject and c.event = 'abonnement_converti') as converti
    from public.events e where e.event = 'essai_commence' and e.test = p_test and e.at + interval '31 days' >= p_since and e.at + interval '31 days' < now()
  ), abonnes as (
    select c.at as debut, (select min(f.at) from public.events f where f.subject = c.subject and f.event = 'abonnement_termine') as fin
    from public.events c where c.event = 'abonnement_converti' and c.test = p_test
  ), versions as (
    select variant as id, count(distinct visit) filter (where event = 'page_vue')::int as visites, count(distinct visit) filter (where event = 'cta')::int as clics,
      count(*) filter (where event = 'inscription_terminee' and test = p_test)::int as comptes
    from public.events where p_experiment_since is not null and at >= p_experiment_since and variant is not null group by variant
  )
  select jsonb_build_object(
    'depuis', (select min(at) from public.events where visit is not null),
    'visites', (select coalesce(jsonb_object_agg(event, n), '{}') from navigateur),
    'serveur', (select coalesce(jsonb_object_agg(event, n), '{}') from serveur),
    'essais', (select jsonb_build_object('finis', count(*), 'convertis', count(*) filter (where converti)) from essais),
    'retention', (select jsonb_agg(jsonb_build_object('mois', m,
        'abonnes', (select count(*) from abonnes where debut + make_interval(months => m) <= now()),
        'restes', (select count(*) from abonnes where debut + make_interval(months => m) <= now() and (fin is null or fin >= debut + make_interval(months => m)))) order by m) from unnest(array[1, 3, 6, 12]) m),
    'abonnements', (select coalesce(jsonb_agg(jsonb_build_object('etat', status, 'formule', plan, 'nombre', n)), '[]') from (
        select status, plan, count(*)::int as n from public.subscriptions where not offered and status is not null and coalesce(livemode, false) <> p_test group by status, plan) x),
    'lieux', (select coalesce(jsonb_agg(jsonb_build_object('nom', place, 'nombre', n) order by n desc, place), '[]') from (
        select place, count(distinct visit)::int as n from public.events where at >= p_since and event = 'cta' and place is not null group by place) x),
    'pages', (select coalesce(jsonb_agg(jsonb_build_object('nom', path, 'nombre', n) order by n desc, path), '[]') from (
        select path, count(distinct visit)::int as n from public.events where at >= p_since and event = 'page_vue' and path is not null group by path order by n desc, path limit 12) x),
    'versions', (select coalesce(jsonb_agg(to_jsonb(versions) order by id), '[]') from versions)
  )
$$;
revoke execute on function public.measure_summary(timestamptz, boolean, timestamptz) from public, anon, authenticated;
grant execute on function public.measure_summary(timestamptz, boolean, timestamptz) to service_role;
