-- PILOT IMMO : abonnements. Un abonnement par espace, toute l'équipe comprise.
-- La base décide seule de ce qui est ouvert : un espace dont l'accès est terminé se lit, s'exporte et se supprime, mais ne s'enrichit plus.

create table public.subscriptions (
  organization_id uuid primary key references public.organizations(id) on delete cascade,
  offered boolean not null default false,              -- accès offert, sans paiement
  status text,                                         -- état exact chez Stripe ; null : jamais abonné
  plan text check (plan in ('mensuel','annuel')),
  next_plan text check (next_plan in ('mensuel','annuel')),  -- changement de formule déjà programmé pour la prochaine échéance
  amount_cents int check (amount_cents >= 0),
  trial_end timestamptz, period_start timestamptz, period_end timestamptz,
  cancel_at timestamptz,                               -- date d'arrêt déjà demandée
  canceled_at timestamptz, ended_at timestamptz,
  access_until timestamptz,                            -- au-delà : lecture seule
  livemode boolean, stripe_customer_id text unique, stripe_subscription_id text unique,
  synced_at timestamptz,                               -- heure de la dernière lecture chez Stripe
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

-- Un seul essai par personne et par espace. L'espace n'est pas relié : le supprimer ne rend pas un second essai.
create table public.trial_uses (
  user_id uuid not null references auth.users(id) on delete cascade,
  organization_id uuid not null,
  started_at timestamptz not null default now(),
  primary key (user_id, organization_id)
);
create index on public.trial_uses(organization_id);

-- Messages de Stripe déjà traités, et emails déjà envoyés : un message reçu deux fois n'a d'effet qu'une fois.
create table public.stripe_events (id text primary key, type text not null, received_at timestamptz not null default now(), processed_at timestamptz);
create table public.sent_emails (
  key text primary key, organization_id uuid references public.organizations(id) on delete cascade, kind text not null,
  claimed_at timestamptz not null default now(), sent_at timestamptz
);

alter table public.subscriptions enable row level security;
alter table public.trial_uses enable row level security;
alter table public.stripe_events enable row level security;
alter table public.sent_emails enable row level security;
revoke all on public.subscriptions, public.trial_uses, public.stripe_events, public.sent_emails from anon, authenticated;
grant all on public.subscriptions, public.trial_uses, public.stripe_events, public.sent_emails to service_role;

-- L'équipe voit l'état de son abonnement. Personne ne l'écrit depuis le navigateur, et les identifiants Stripe restent côté serveur.
create policy lecture on public.subscriptions for select to authenticated using (organization_id in (select private.orgs_with('membre')));
grant select (organization_id, offered, status, plan, next_plan, amount_cents, trial_end, period_end, cancel_at, ended_at, access_until) on public.subscriptions to authenticated;

-- Les espaces ouverts avant les abonnements restent ouverts, sans paiement.
insert into public.subscriptions(organization_id, offered, access_until) select id, true, 'infinity' from public.organizations;

-- ───────────── Droit d'écrire ─────────────
create or replace function private.open_orgs() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select s.organization_id from public.subscriptions s
  where s.access_until > now() and s.organization_id in (select m.organization_id from public.organization_members m where m.user_id = (select auth.uid()))
$$;
revoke execute on function private.open_orgs() from public, anon;
grant execute on function private.open_orgs() to authenticated, service_role;

-- Règles « restrictives » : elles s'ajoutent aux droits de chaque rôle, sans jamais les élargir. La suppression reste possible (RGPD, départ).
do $$
declare t text;
begin
  foreach t in array array['property_statuses','pipeline_stages','document_requirements','automation_rules','objectives','contacts','contact_roles','buyer_criteria',
    'properties','property_photos','estimations','mandates','transactions','transaction_parties','appointments','visits','visit_reports','tasks','documents',
    'communications','message_templates','marketing_contents','invitations','teams'] loop
    execute format('create policy abonnement_ajout on public.%I as restrictive for insert to authenticated with check (organization_id in (select private.open_orgs()))', t);
    execute format('create policy abonnement_modif on public.%I as restrictive for update to authenticated using (organization_id in (select private.open_orgs())) with check (organization_id in (select private.open_orgs()))', t);
  end loop;
end $$;
create policy abonnement_ajout on storage.objects as restrictive for insert to authenticated
  with check (bucket_id not in ('photos','documents') or (storage.foldername(name))[1] in (select o::text from private.open_orgs() o));

-- ───────────── Écriture par le serveur, après lecture chez Stripe ─────────────
-- Deux messages peuvent arriver en même temps : seule la lecture la plus récente est gardée.
create or replace function public.sync_subscription(p_org uuid, p_read_at timestamptz, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare prev public.subscriptions; person uuid := nullif(p->>'user_id', '')::uuid;
begin
  if not exists (select 1 from public.organizations where id = p_org) then return null; end if;
  insert into public.subscriptions(organization_id) values (p_org) on conflict do nothing;
  select * into prev from public.subscriptions where organization_id = p_org for update;
  if prev.synced_at > p_read_at then return jsonb_build_object('applied', false, 'previous', to_jsonb(prev)); end if;
  update public.subscriptions set
    status = p->>'status', plan = p->>'plan', next_plan = p->>'next_plan', amount_cents = (p->>'amount_cents')::int,
    trial_end = (p->>'trial_end')::timestamptz, period_start = (p->>'period_start')::timestamptz, period_end = (p->>'period_end')::timestamptz,
    cancel_at = (p->>'cancel_at')::timestamptz, canceled_at = (p->>'canceled_at')::timestamptz, ended_at = (p->>'ended_at')::timestamptz,
    access_until = case when prev.offered then 'infinity'::timestamptz else (p->>'access_until')::timestamptz end,
    livemode = (p->>'livemode')::boolean, stripe_customer_id = p->>'customer', stripe_subscription_id = p->>'subscription', synced_at = p_read_at, updated_at = now()
    where organization_id = p_org;
  if p->>'trial_end' is not null and person is not null and exists (select 1 from auth.users where id = person) then
    insert into public.trial_uses(user_id, organization_id) values (person, p_org) on conflict do nothing;
  end if;
  return jsonb_build_object('applied', true, 'previous', to_jsonb(prev));
end $$;

/* Vrai : ce message de Stripe n'a pas encore été traité jusqu'au bout. */
create or replace function public.claim_stripe_event(p_id text, p_type text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.stripe_events(id, type) values (p_id, p_type) on conflict (id) do nothing;
  return (select processed_at is null from public.stripe_events where id = p_id);
end $$;

/* Vrai : cet email est à envoyer maintenant, par celui qui vient de le demander et par lui seul. */
create or replace function public.claim_email(p_key text, p_org uuid, p_kind text) returns boolean
language sql security definer set search_path = '' as $$
  with pris as (
    insert into public.sent_emails(key, organization_id, kind) values (p_key, p_org, p_kind)
    on conflict (key) do update set claimed_at = now() where sent_emails.sent_at is null and sent_emails.claimed_at < now() - interval '2 minutes'
    returning 1)
  select exists (select 1 from pris)
$$;
revoke execute on function public.sync_subscription(uuid, timestamptz, jsonb), public.claim_stripe_event(text, text), public.claim_email(text, uuid, text) from public, anon, authenticated;
grant execute on function public.sync_subscription(uuid, timestamptz, jsonb), public.claim_stripe_event(text, text), public.claim_email(text, uuid, text) to service_role;

-- ───────────── Rappels : seulement pour les espaces ouverts ─────────────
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
    and exists (select 1 from public.subscriptions s where s.organization_id = a.organization_id and s.access_until > now())
  on conflict (user_id, dedupe_key) do nothing;

  if local_now::time >= '07:30' and local_now::time < '20:00' then
    insert into public.notifications(organization_id, user_id, type, title, body, link, dedupe_key)
    select t.organization_id, t.assigned_to, 'resume', 'Vos tâches du jour',
      concat_ws(', ', nullif(count(*) filter (where t.due_date = local_now::date), 0) || ' à faire aujourd’hui', nullif(count(*) filter (where t.due_date < local_now::date), 0) || ' en retard') || '.',
      '/taches', 'resume:' || t.organization_id || ':' || local_now::date
    from public.tasks t join public.profiles p on p.id = t.assigned_to
    where t.status = 'a_faire' and t.due_date <= local_now::date and (p_user is null or t.assigned_to = p_user) and coalesce((p.preferences->>'resume')::boolean, true)
      and exists (select 1 from public.subscriptions s where s.organization_id = t.organization_id and s.access_until > now())
    group by t.organization_id, t.assigned_to
    on conflict (user_id, dedupe_key) do nothing;
  end if;
end $$;
