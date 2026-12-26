-- IMMOPILOT — 1/5 : organisations, profils, membres, invitations, droits.
-- Toutes les données métier portent organization_id ; l'accès est décidé par la RLS à partir de organization_members.

create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists pgcrypto with schema extensions;

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

-- Texte normalisé (sans accents ni majuscules) pour la recherche et la détection de doublons.
create or replace function private.norm(t text) returns text
language sql immutable parallel safe set search_path = ''
as $$ select lower(extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(t, ''))) $$;

create or replace function private.digits(t text) returns text
language sql immutable parallel safe set search_path = ''
as $$ select regexp_replace(regexp_replace(coalesce(t, ''), '\D', '', 'g'), '^(0033|33)', '0') $$;

create or replace function private.eur(n numeric) returns text
language sql immutable parallel safe set search_path = ''
as $$ select replace(to_char(n, 'FM999,999,999,990'), ',', ' ') || ' €' $$;

-- ───────────── Tables ─────────────
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 120),
  is_personal boolean not null default false,
  siret text, professional_card text, address text, postal_code text, city text, phone text, email text, website text,
  retention_months int not null default 36 check (retention_months between 6 and 120),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text not null default '', last_name text not null default '',
  email text not null default '', phone text, job_title text,
  active_organization_id uuid references public.organizations(id) on delete set null,
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 80),
  created_at timestamptz not null default now(),
  unique (id, organization_id), unique (organization_id, name)
);

create table public.organization_members (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('proprietaire','administrateur','directeur','agent','assistant')),
  team_id uuid,
  created_at timestamptz not null default now(),
  primary key (organization_id, user_id),
  foreign key (team_id, organization_id) references public.teams(id, organization_id) on delete set null (team_id)
);
create index on public.organization_members(user_id);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  email text not null check (email = lower(btrim(email)) and email like '%_@_%'),
  role text not null check (role in ('administrateur','directeur','agent','assistant')),
  token_hash text not null unique,
  invited_by uuid default auth.uid() references auth.users(id) on delete set null,
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz, revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.invitations(organization_id);

-- ───────────── Droits ─────────────
-- Capacités : membre (tous) · metier (tous sauf assistant) · gestion (directeur et +) · admin (administrateur et +)
create or replace function private.orgs_with(cap text) returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select m.organization_id from public.organization_members m
  where m.user_id = (select auth.uid()) and case cap
    when 'membre' then true
    when 'metier' then m.role in ('proprietaire','administrateur','directeur','agent')
    when 'gestion' then m.role in ('proprietaire','administrateur','directeur')
    when 'admin' then m.role in ('proprietaire','administrateur')
    when 'proprietaire' then m.role = 'proprietaire'
    else false end
$$;

create or replace function private.has_cap(org uuid, cap text) returns boolean
language sql stable security definer set search_path = ''
as $$ select org in (select private.orgs_with(cap)) $$;

-- Mise à jour de updated_at + interdiction de déplacer une donnée vers une autre organisation.
create or replace function private.touch() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if to_jsonb(new) ? 'organization_id' and (to_jsonb(new)->>'organization_id') is distinct from (to_jsonb(old)->>'organization_id') then
    raise exception 'organization_change_forbidden' using errcode = '42501';
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger touch before update on public.organizations for each row execute function private.touch();
create trigger touch before update on public.profiles for each row execute function private.touch();

-- Garde-fous sur les rôles : toujours au moins un propriétaire ; seul un propriétaire touche à un propriétaire.
create or replace function private.guard_member() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare is_owner boolean;
begin
  if auth.uid() is null then return coalesce(new, old); end if; -- opérations serveur (service_role, cascade)
  is_owner := private.has_cap(old.organization_id, 'proprietaire');
  if tg_op = 'UPDATE' then
    if new.organization_id <> old.organization_id or new.user_id <> old.user_id then
      raise exception 'member_identity_immutable' using errcode = '42501';
    end if;
    if (old.role = 'proprietaire' or new.role = 'proprietaire') and new.role <> old.role and not is_owner then
      raise exception 'owner_only' using errcode = '42501';
    end if;
  elsif old.role = 'proprietaire' and not is_owner then
    raise exception 'owner_only' using errcode = '42501';
  end if;
  if old.role = 'proprietaire' and (tg_op = 'DELETE' or new.role <> 'proprietaire')
     and exists (select 1 from public.organizations o where o.id = old.organization_id)
     and not exists (select 1 from public.organization_members m
                     where m.organization_id = old.organization_id and m.role = 'proprietaire' and m.user_id <> old.user_id) then
    raise exception 'last_owner' using errcode = '42501';
  end if;
  return coalesce(new, old);
end $$;
create trigger guard_member before update or delete on public.organization_members
  for each row execute function private.guard_member();

-- Aperçu d'une invitation : le jeton (256 bits) fait office de secret, seule son empreinte est stockée.
create or replace function public.invitation_preview(p_token text)
returns table (organization_name text, email text, role text, state text)
language sql stable security definer set search_path = ''
as $$
  select o.name, i.email, i.role,
    case when i.accepted_at is not null then 'acceptee' when i.revoked_at is not null then 'revoquee'
         when i.expires_at < now() then 'expiree' else 'valide' end
  from public.invitations i join public.organizations o on o.id = i.organization_id
  where i.token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
$$;

create or replace function public.accept_invitation(p_token text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare inv public.invitations; my_email text;
begin
  select lower(u.email) into my_email from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null;
  if my_email is null then raise exception 'not_authenticated' using errcode = '42501'; end if;
  select * into inv from public.invitations where token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex') for update;
  if inv.id is null or inv.revoked_at is not null or inv.accepted_at is not null or inv.expires_at < now() then
    raise exception 'invitation_invalid';
  end if;
  if inv.email <> my_email then raise exception 'invitation_other_email'; end if;
  insert into public.organization_members(organization_id, user_id, role) values (inv.organization_id, auth.uid(), inv.role)
    on conflict do nothing;
  update public.invitations set accepted_at = now() where id = inv.id;
  update public.profiles set active_organization_id = inv.organization_id where id = auth.uid();
  return inv.organization_id;
end $$;

-- ───────────── RLS ─────────────
alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.teams enable row level security;
alter table public.organization_members enable row level security;
alter table public.invitations enable row level security;

create policy org_select on public.organizations for select to authenticated using (id in (select private.orgs_with('membre')));
create policy org_update on public.organizations for update to authenticated
  using (id in (select private.orgs_with('admin'))) with check (id in (select private.orgs_with('admin')));

create policy profile_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or id in (
    select m.user_id from public.organization_members m where m.organization_id in (select private.orgs_with('membre'))));
create policy profile_update on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()) and (active_organization_id is null or active_organization_id in (select private.orgs_with('membre'))));

create policy member_select on public.organization_members for select to authenticated using (organization_id in (select private.orgs_with('membre')));
create policy member_update on public.organization_members for update to authenticated
  using (organization_id in (select private.orgs_with('admin'))) with check (organization_id in (select private.orgs_with('admin')));
create policy member_delete on public.organization_members for delete to authenticated
  using (organization_id in (select private.orgs_with('admin')) or user_id = (select auth.uid()));

create policy team_select on public.teams for select to authenticated using (organization_id in (select private.orgs_with('membre')));
create policy team_write on public.teams for all to authenticated
  using (organization_id in (select private.orgs_with('admin'))) with check (organization_id in (select private.orgs_with('admin')));

create policy invitation_all on public.invitations for all to authenticated
  using (organization_id in (select private.orgs_with('admin'))) with check (organization_id in (select private.orgs_with('admin')));
