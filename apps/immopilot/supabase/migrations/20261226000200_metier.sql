-- IMMOPILOT — 2/5 : tables métier.
-- Les clés étrangères composites (id, organization_id) rendent impossible tout lien entre deux organisations.

-- ───────────── Configuration par organisation ─────────────
create table public.property_statuses (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  label text not null check (length(btrim(label)) between 1 and 40),
  category text not null check (category in ('amont','marche','engage','clos')),
  position int not null default 0,
  unique (id, organization_id), unique (organization_id, label)
);

create table public.pipeline_stages (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  label text not null check (length(btrim(label)) between 1 and 40),
  kind text not null default 'ouvert' check (kind in ('ouvert','gagne','perdu')),
  position int not null default 0,
  unique (id, organization_id), unique (organization_id, label)
);

create table public.document_requirements (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  entity_type text not null check (entity_type in ('mandat','transaction')),
  category text not null, label text not null, position int not null default 0,
  unique (organization_id, entity_type, category)
);

create table public.automation_rules (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  rule text not null check (rule in ('visite_sans_compte_rendu','client_sans_reponse','tache_en_retard','mandat_echeance',
    'dossier_sans_action','dossier_stagnant','document_manquant','acheteur_correspondant')),
  enabled boolean not null default true,
  threshold int not null default 0 check (threshold between 0 and 365),
  priority int not null default 2 check (priority between 1 and 3),
  updated_at timestamptz not null default now(),
  primary key (organization_id, rule)
);

-- ───────────── CRM ─────────────
create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  civility text check (civility in ('M.','Mme')),
  first_name text not null default '', last_name text not null default '', company text,
  email text, phone text, phone_alt text, address text, postal_code text, city text,
  source text, status text not null default 'nouveau' check (status in ('nouveau','actif','en_attente','inactif')),
  assigned_to uuid, notes text, contact_preference text,
  last_contact_at timestamptz, archived_at timestamptz, anonymized_at timestamptz,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  display_name text generated always as (coalesce(nullif(btrim(first_name || ' ' || last_name), ''), company, 'Sans nom')) stored,
  sort_name text generated always as (private.norm(coalesce(nullif(btrim(last_name || ' ' || first_name), ''), company))) stored,
  phone_digits text generated always as (private.digits(phone)) stored,
  search_text text generated always as (private.norm(first_name || ' ' || last_name || ' ' || first_name || ' ' || coalesce(company,'') || ' ' ||
    coalesce(email,'') || ' ' || coalesce(phone,'') || ' ' || private.digits(phone) || ' ' || coalesce(city,''))) stored,
  check (btrim(first_name || last_name || coalesce(company, '')) <> ''),
  unique (id, organization_id),
  foreign key (organization_id, assigned_to) references public.organization_members(organization_id, user_id) on delete set null (assigned_to)
);
create index on public.contacts(organization_id, sort_name);
create index on public.contacts(organization_id, assigned_to);
create index on public.contacts(organization_id, lower(email));
create index on public.contacts(organization_id, phone_digits);
create index contacts_search on public.contacts using gin (search_text extensions.gin_trgm_ops);

create table public.contact_roles (
  organization_id uuid not null,
  contact_id uuid not null,
  role text not null check (role in ('acheteur','vendeur','proprietaire','acquereur','prospect','partenaire','autre')),
  primary key (contact_id, role),
  foreign key (contact_id, organization_id) references public.contacts(id, organization_id) on delete cascade
);
create index on public.contact_roles(organization_id, role);

create table public.buyer_criteria (
  contact_id uuid primary key,
  organization_id uuid not null,
  is_active boolean not null default true,
  budget_min numeric(12,0) check (budget_min >= 0), budget_max numeric(12,0) check (budget_max > 0),
  property_types text[] not null default '{}', cities text[] not null default '{}',
  surface_min numeric(8,1), rooms_min int, bedrooms_min int, land_min numeric(10,0),
  must_have text[] not null default '{}', nice_to_have text[] not null default '{}',
  notes text, updated_at timestamptz not null default now(),
  check (budget_min is null or budget_max is null or budget_min <= budget_max),
  unique (contact_id, organization_id), -- relation un-à-un visible par l'API
  foreign key (contact_id, organization_id) references public.contacts(id, organization_id) on delete cascade
);
create index on public.buyer_criteria(organization_id);

-- ───────────── Biens ─────────────
create table public.properties (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  reference text not null,
  title text, type text not null check (type in ('maison','appartement','terrain','immeuble','local_commercial','parking','autre')),
  status_id uuid not null,
  address text, postal_code text, city text not null check (length(btrim(city)) > 0),
  price numeric(12,0) check (price >= 0), surface numeric(8,1) check (surface >= 0), land_surface numeric(10,0) check (land_surface >= 0),
  rooms int check (rooms between 0 and 200), bedrooms int check (bedrooms between 0 and 200), bathrooms int check (bathrooms between 0 and 100),
  floor int, year_built int check (year_built between 1000 and 2100), heating text,
  dpe text check (dpe in ('A','B','C','D','E','F','G','NC')), ges text check (ges in ('A','B','C','D','E','F','G','NC')),
  features text[] not null default '{}', description text, private_notes text,
  owner_id uuid, assigned_to uuid, listed_at date, archived_at timestamptz,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  search_text text generated always as (private.norm(reference || ' ' || coalesce(title,'') || ' ' || type || ' ' || coalesce(address,'') || ' ' ||
    coalesce(postal_code,'') || ' ' || city)) stored,
  unique (id, organization_id), unique (organization_id, reference),
  foreign key (status_id, organization_id) references public.property_statuses(id, organization_id),
  foreign key (owner_id, organization_id) references public.contacts(id, organization_id) on delete set null (owner_id),
  foreign key (organization_id, assigned_to) references public.organization_members(organization_id, user_id) on delete set null (assigned_to)
);
create index on public.properties(organization_id, status_id);
create index on public.properties(owner_id);
create index on public.properties(organization_id, assigned_to);
create index properties_search on public.properties using gin (search_text extensions.gin_trgm_ops);

create table public.property_photos (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null, property_id uuid not null,
  storage_path text not null unique, position int not null default 0,
  created_at timestamptz not null default now(),
  foreign key (property_id, organization_id) references public.properties(id, organization_id) on delete cascade,
  check (storage_path like organization_id::text || '/' || property_id::text || '/%')
);
create index on public.property_photos(property_id, position);

create table public.estimations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null, assigned_to uuid,
  status text not null default 'preparation' check (status in ('preparation','validee','remise')),
  comparables jsonb not null default '[]'::jsonb check (jsonb_typeof(comparables) = 'array'),
  strengths text, weaknesses text, notes text,
  price_low numeric(12,0), price_high numeric(12,0), price_advised numeric(12,0),
  validated_by uuid references auth.users(id) on delete set null, validated_at timestamptz,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (id, organization_id),
  check (status = 'preparation' or (validated_at is not null and price_advised is not null)),
  foreign key (property_id, organization_id) references public.properties(id, organization_id) on delete cascade,
  foreign key (organization_id, assigned_to) references public.organization_members(organization_id, user_id) on delete set null (assigned_to)
);
create index on public.estimations(organization_id);
create index on public.estimations(property_id);

-- ───────────── Mandats (registre : numérotation continue, inscription définitive) ─────────────
create table public.mandate_counters (
  organization_id uuid primary key references public.organizations(id) on delete cascade,
  last_number int not null default 0
);

create table public.mandates (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  number int, type text not null check (type in ('simple','exclusif','semi_exclusif','recherche')),
  status text not null default 'brouillon' check (status in ('brouillon','actif','vendu','resilie')),
  property_id uuid, contact_id uuid not null, assigned_to uuid,
  signed_at date, ends_at date, price numeric(12,0) check (price >= 0),
  fee_percent numeric(5,2) check (fee_percent between 0 and 100), fee_amount numeric(12,0) check (fee_amount >= 0),
  fee_payer text check (fee_payer in ('vendeur','acquereur')),
  off_premises boolean not null default false, notes text,
  registered_at timestamptz, register_snapshot jsonb, closed_at date, close_reason text,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (id, organization_id), unique (organization_id, number),
  check (ends_at is null or signed_at is null or ends_at > signed_at),
  check (status = 'brouillon' or (number is not null and signed_at is not null and ends_at is not null)),
  check (type = 'recherche' or property_id is not null),
  foreign key (property_id, organization_id) references public.properties(id, organization_id) on delete restrict,
  foreign key (contact_id, organization_id) references public.contacts(id, organization_id) on delete restrict,
  foreign key (organization_id, assigned_to) references public.organization_members(organization_id, user_id) on delete set null (assigned_to)
);
create index on public.mandates(organization_id, status, ends_at);
create index on public.mandates(property_id);
create index on public.mandates(contact_id);

create or replace function private.guard_mandate() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare c public.contacts; p public.properties;
begin
  if tg_op = 'DELETE' then
    if old.number is not null and exists (select 1 from public.organizations where id = old.organization_id) then
      raise exception 'mandate_registered' using errcode = '42501';
    end if;
    return old;
  end if;
  if tg_op = 'UPDATE' and old.number is not null then
    if new.status = 'brouillon' or (new.number, new.type, new.property_id, new.contact_id, new.signed_at, new.registered_at, new.register_snapshot)
       is distinct from (old.number, old.type, old.property_id, old.contact_id, old.signed_at, old.registered_at, old.register_snapshot) then
      raise exception 'mandate_registered' using errcode = '42501';
    end if;
    return new;
  end if;
  new.number := null; new.registered_at := null; new.register_snapshot := null;
  if new.status <> 'brouillon' then
    if new.signed_at is null or new.ends_at is null then raise exception 'mandate_incomplete'; end if;
    if new.signed_at > (now() at time zone 'Europe/Paris')::date then raise exception 'mandate_future_signature'; end if;
    insert into public.mandate_counters as mc (organization_id, last_number) values (new.organization_id, 1)
      on conflict (organization_id) do update set last_number = mc.last_number + 1 returning last_number into new.number;
    new.registered_at := now();
    select * into c from public.contacts where id = new.contact_id;
    select * into p from public.properties where id = new.property_id;
    new.register_snapshot := jsonb_build_object('mandant', c.display_name,
      'adresse_mandant', nullif(concat_ws(' ', c.address, c.postal_code, c.city), ''),
      'nature', p.type, 'situation', nullif(concat_ws(' ', p.address, p.postal_code, p.city), ''));
  end if;
  return new;
end $$;
create trigger guard_mandate before insert or update or delete on public.mandates for each row execute function private.guard_mandate();

-- ───────────── Transactions ─────────────
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  title text not null check (length(btrim(title)) between 1 and 160),
  stage_id uuid not null, status text not null default 'ouvert' check (status in ('ouvert','gagne','perdu')),
  property_id uuid, mandate_id uuid, assigned_to uuid,
  price numeric(12,0) check (price >= 0), offer_amount numeric(12,0) check (offer_amount >= 0), fee_amount numeric(12,0) check (fee_amount >= 0),
  offer_date date, compromis_date date, loan_deadline date, deed_date date,
  lost_reason text, notes text, position double precision not null default 0,
  stage_changed_at timestamptz not null default now(), closed_at timestamptz,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (id, organization_id),
  foreign key (stage_id, organization_id) references public.pipeline_stages(id, organization_id),
  foreign key (property_id, organization_id) references public.properties(id, organization_id) on delete set null (property_id),
  foreign key (mandate_id, organization_id) references public.mandates(id, organization_id) on delete set null (mandate_id),
  foreign key (organization_id, assigned_to) references public.organization_members(organization_id, user_id) on delete set null (assigned_to)
);
create index on public.transactions(organization_id, status, stage_id);
create index on public.transactions(property_id);

create table public.transaction_parties (
  organization_id uuid not null, transaction_id uuid not null, contact_id uuid not null,
  role text not null check (role in ('vendeur','acquereur','notaire_vendeur','notaire_acquereur','courtier','autre')),
  primary key (transaction_id, contact_id, role),
  foreign key (transaction_id, organization_id) references public.transactions(id, organization_id) on delete cascade,
  foreign key (contact_id, organization_id) references public.contacts(id, organization_id) on delete cascade
);
create index on public.transaction_parties(contact_id);

create or replace function private.sync_transaction() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.stage_id is distinct from old.stage_id then
    select s.kind into new.status from public.pipeline_stages s where s.id = new.stage_id;
    new.stage_changed_at := now();
    if new.status = 'ouvert' then new.closed_at := null;
    elsif tg_op = 'INSERT' or old.status is distinct from new.status then new.closed_at := now(); end if;
  else
    new.status := old.status;
  end if;
  return new;
end $$;
create trigger sync_transaction before insert or update on public.transactions for each row execute function private.sync_transaction();

-- ───────────── Agenda & visites ─────────────
create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  type text not null check (type in ('visite','estimation','rdv_vendeur','rdv_acheteur','appel','reunion','signature','autre')),
  title text not null check (length(btrim(title)) between 1 and 160),
  starts_at timestamptz not null, ends_at timestamptz not null,
  location text, notes text, status text not null default 'planifie' check (status in ('planifie','confirme','termine','annule')),
  reminder_minutes int check (reminder_minutes between 0 and 10080),
  assigned_to uuid, contact_id uuid, property_id uuid, transaction_id uuid,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (id, organization_id),
  check (ends_at > starts_at),
  check (type <> 'visite' or property_id is not null or status = 'annule'),
  foreign key (organization_id, assigned_to) references public.organization_members(organization_id, user_id) on delete set null (assigned_to),
  foreign key (contact_id, organization_id) references public.contacts(id, organization_id) on delete set null (contact_id),
  foreign key (property_id, organization_id) references public.properties(id, organization_id) on delete cascade,
  foreign key (transaction_id, organization_id) references public.transactions(id, organization_id) on delete set null (transaction_id)
);
create index on public.appointments(organization_id, starts_at);
create index on public.appointments(assigned_to, starts_at);
create index on public.appointments(contact_id);
create index on public.appointments(property_id);

create table public.visits (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null unique, organization_id uuid not null, -- cet ordre rend la relation un-à-un visible par l’API
  contact_id uuid, property_id uuid, assigned_to uuid,
  scheduled_at timestamptz not null,
  status text not null default 'planifiee' check (status in ('planifiee','en_cours','terminee','annulee')),
  started_at timestamptz, ended_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (id, organization_id), unique (appointment_id, organization_id),
  foreign key (appointment_id, organization_id) references public.appointments(id, organization_id) on delete cascade,
  foreign key (contact_id, organization_id) references public.contacts(id, organization_id) on delete set null (contact_id),
  foreign key (property_id, organization_id) references public.properties(id, organization_id) on delete cascade,
  foreign key (organization_id, assigned_to) references public.organization_members(organization_id, user_id) on delete set null (assigned_to)
);
create index on public.visits(organization_id, scheduled_at);
create index on public.visits(contact_id);
create index on public.visits(property_id);

create table public.visit_reports (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null unique, organization_id uuid not null,
  interest text check (interest in ('fort','moyen','faible','aucun')),
  positives text[] not null default '{}', negatives text[] not null default '{}',
  questions text, comments text, next_action text,
  source text not null default 'manuel' check (source in ('manuel','vocal','assistant')),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (visit_id, organization_id),
  foreign key (visit_id, organization_id) references public.visits(id, organization_id) on delete cascade
);
create index on public.visit_reports(organization_id);

-- Un rendez-vous de type « visite » possède toujours sa visite ; l'agenda reste la source des dates.
create or replace function private.sync_visit_from_appointment() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.type <> 'visite' then
    if tg_op = 'UPDATE' and old.type = 'visite' then
      if exists (select 1 from public.visit_reports r join public.visits v on v.id = r.visit_id where v.appointment_id = new.id) then
        raise exception 'visit_has_report';
      end if;
      delete from public.visits where appointment_id = new.id;
    end if;
    return null;
  end if;
  insert into public.visits as v (organization_id, appointment_id, contact_id, property_id, assigned_to, scheduled_at, status, ended_at)
  values (new.organization_id, new.id, new.contact_id, new.property_id, new.assigned_to, new.starts_at,
    case new.status when 'annule' then 'annulee' when 'termine' then 'terminee' else 'planifiee' end,
    case new.status when 'termine' then new.ends_at end)
  on conflict (appointment_id) do update set contact_id = excluded.contact_id, property_id = excluded.property_id,
    assigned_to = excluded.assigned_to, scheduled_at = excluded.scheduled_at,
    status = case when new.status = 'annule' then 'annulee' when new.status = 'termine' then 'terminee'
                  when v.status = 'annulee' then 'planifiee' else v.status end,
    ended_at = case when new.status = 'termine' then coalesce(v.ended_at, now()) else v.ended_at end;
  return null;
end $$;
create trigger sync_visit after insert or update on public.appointments for each row execute function private.sync_visit_from_appointment();

create or replace function private.sync_appointment_from_visit() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    update public.appointments a set status = case new.status when 'terminee' then 'termine' when 'annulee' then 'annule' else a.status end
    where a.id = new.appointment_id and a.status is distinct from (case new.status when 'terminee' then 'termine' when 'annulee' then 'annule' else a.status end);
  end if;
  return null;
end $$;
create trigger sync_appointment after update on public.visits for each row execute function private.sync_appointment_from_visit();

create or replace function private.finish_visit_on_report() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.visits set status = 'terminee', ended_at = coalesce(ended_at, now()), started_at = coalesce(started_at, scheduled_at)
  where id = new.visit_id and status <> 'terminee';
  return null;
end $$;
create trigger finish_visit after insert on public.visit_reports for each row execute function private.finish_visit_on_report();

-- ───────────── Tâches ─────────────
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  title text not null check (length(btrim(title)) between 1 and 200), description text,
  kind text not null default 'autre' check (kind in ('relance','appel','email','document','autre')),
  priority text not null default 'normale' check (priority in ('basse','normale','haute','urgente')),
  priority_rank int generated always as (case priority when 'urgente' then 0 when 'haute' then 1 when 'normale' then 2 else 3 end) stored,
  status text not null default 'a_faire' check (status in ('a_faire','terminee','annulee')),
  due_date date, due_time time, assigned_to uuid,
  contact_id uuid, property_id uuid, transaction_id uuid, mandate_id uuid,
  completed_at timestamptz,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (id, organization_id),
  foreign key (organization_id, assigned_to) references public.organization_members(organization_id, user_id) on delete set null (assigned_to),
  foreign key (contact_id, organization_id) references public.contacts(id, organization_id) on delete cascade,
  foreign key (property_id, organization_id) references public.properties(id, organization_id) on delete cascade,
  foreign key (transaction_id, organization_id) references public.transactions(id, organization_id) on delete cascade,
  foreign key (mandate_id, organization_id) references public.mandates(id, organization_id) on delete cascade
);
create index on public.tasks(organization_id, status, due_date);
create index on public.tasks(assigned_to, status);
create index on public.tasks(contact_id);
create index on public.tasks(property_id);
create index on public.tasks(transaction_id);

create or replace function private.sync_task() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.status = 'terminee' then new.completed_at := coalesce(new.completed_at, now()); else new.completed_at := null; end if;
  return new;
end $$;
create trigger sync_task before insert or update on public.tasks for each row execute function private.sync_task();

-- ───────────── Documents & communications ─────────────
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 200),
  category text not null default 'autre', storage_path text not null unique,
  mime_type text not null, size_bytes bigint not null check (size_bytes >= 0),
  visibility text not null default 'organisation' check (visibility in ('organisation','restreint')),
  contact_id uuid, property_id uuid, mandate_id uuid, transaction_id uuid,
  uploaded_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  search_text text generated always as (private.norm(name || ' ' || category)) stored,
  check (storage_path like organization_id::text || '/%'),
  foreign key (contact_id, organization_id) references public.contacts(id, organization_id) on delete set null (contact_id),
  foreign key (property_id, organization_id) references public.properties(id, organization_id) on delete set null (property_id),
  foreign key (mandate_id, organization_id) references public.mandates(id, organization_id) on delete set null (mandate_id),
  foreign key (transaction_id, organization_id) references public.transactions(id, organization_id) on delete set null (transaction_id)
);
create index on public.documents(organization_id, created_at desc);
create index on public.documents(contact_id);
create index on public.documents(property_id);
create index on public.documents(mandate_id);
create index on public.documents(transaction_id);

create table public.communications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null, contact_id uuid not null, property_id uuid,
  channel text not null check (channel in ('appel','email','sms','courrier','note')),
  direction text not null default 'sortant' check (direction in ('entrant','sortant','interne')),
  subject text, body text, occurred_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (contact_id, organization_id) references public.contacts(id, organization_id) on delete cascade,
  foreign key (property_id, organization_id) references public.properties(id, organization_id) on delete set null (property_id)
);
create index on public.communications(contact_id, occurred_at desc);
create index on public.communications(organization_id, occurred_at desc);

create table public.message_templates (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 80), subject text, body text not null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on public.message_templates(organization_id);

create table public.marketing_contents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null, property_id uuid not null,
  kind text not null check (kind in ('annonce','email','facebook','instagram')),
  title text, body text not null, origin text not null default 'manuel' check (origin in ('manuel','modele','ia')),
  status text not null default 'brouillon' check (status in ('brouillon','valide')),
  validated_by uuid references auth.users(id) on delete set null, validated_at timestamptz,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check ((status = 'valide') = (validated_at is not null)),
  foreign key (property_id, organization_id) references public.properties(id, organization_id) on delete cascade
);
create index on public.marketing_contents(organization_id, created_at desc);
create index on public.marketing_contents(property_id);

create table public.objectives (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid, month date not null check (extract(day from month) = 1),
  metric text not null check (metric in ('mandats','visites','ventes','honoraires')),
  target numeric(12,0) not null check (target > 0),
  unique nulls not distinct (organization_id, user_id, month, metric),
  foreign key (organization_id, user_id) references public.organization_members(organization_id, user_id) on delete cascade
);

-- ───────────── Notifications, IA, journaux ─────────────
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null, title text not null, body text, link text, dedupe_key text,
  read_at timestamptz, created_at timestamptz not null default now(),
  unique (user_id, dedupe_key)
);
create index on public.notifications(user_id, created_at desc);

create table public.alert_dismissals (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  alert_key text not null, until timestamptz not null,
  primary key (user_id, organization_id, alert_key)
);

create table public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  title text not null default 'Nouvelle conversation',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (id, organization_id)
);
create index on public.ai_conversations(user_id, updated_at desc);

create table public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null, conversation_id uuid not null,
  role text not null check (role in ('user','assistant')),
  content text not null default '', input_mode text not null default 'texte' check (input_mode in ('texte','voix')),
  cards jsonb not null default '[]'::jsonb, context jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default clock_timestamp(),
  foreign key (conversation_id, organization_id) references public.ai_conversations(id, organization_id) on delete cascade
);
create index on public.ai_messages(conversation_id, created_at);

create table public.ai_action_proposals (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null, conversation_id uuid not null,
  message_id uuid references public.ai_messages(id) on delete set null,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  action text not null, payload jsonb not null, summary text not null,
  status text not null default 'proposee' check (status in ('proposee','executee','echouee','annulee')),
  result jsonb, error text, decided_at timestamptz,
  created_at timestamptz not null default clock_timestamp(),
  foreign key (conversation_id, organization_id) references public.ai_conversations(id, organization_id) on delete cascade
);
create index on public.ai_action_proposals(conversation_id, created_at);

create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  kind text not null, summary text not null, details jsonb not null default '{}'::jsonb,
  contact_id uuid references public.contacts(id) on delete cascade,
  property_id uuid references public.properties(id) on delete cascade,
  transaction_id uuid references public.transactions(id) on delete cascade,
  mandate_id uuid references public.mandates(id) on delete cascade,
  visit_id uuid references public.visits(id) on delete cascade,
  occurred_at timestamptz not null default clock_timestamp()
);
create index on public.activity_logs(organization_id, occurred_at desc);
create index on public.activity_logs(contact_id, occurred_at desc);
create index on public.activity_logs(property_id, occurred_at desc);
create index on public.activity_logs(transaction_id, occurred_at desc);
create index on public.activity_logs(mandate_id);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  actor_id uuid, action text not null, entity_type text, entity_id uuid,
  details jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
create index on public.audit_logs(organization_id, created_at desc);

do $$ declare t text; begin
  foreach t in array array['contacts','buyer_criteria','properties','estimations','mandates','transactions','appointments','visits',
    'visit_reports','tasks','documents','message_templates','marketing_contents','ai_conversations','automation_rules'] loop
    execute format('create trigger touch before update on public.%I for each row execute function private.touch()', t);
  end loop;
end $$;
