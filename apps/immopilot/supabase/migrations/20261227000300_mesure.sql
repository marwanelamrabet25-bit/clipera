-- PILOT IMMO : mesure de la conversion. Aucun nom, aucune adresse IP, aucun cookie. Effacé après treize mois par le passage quotidien.
create table public.events (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  event text not null check (event in ('page_vue','cta','tarifs_vus','formule_mensuelle','formule_annuelle','inscription_commencee',
    'inscription_terminee','carte_enregistree','essai_commence','abonnement_converti','resiliation','abonnement_termine','paiement_echoue')),
  visit uuid,                                          -- tiré au hasard par la page ouverte, perdu quand elle se ferme
  path text check (length(path) <= 120), place text check (length(place) <= 20), plan text check (plan in ('mensuel','annuel')), variant text check (length(variant) <= 40),
  subject text,                                        -- empreinte d'un abonnement, pour les événements du serveur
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
