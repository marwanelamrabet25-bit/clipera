-- ════════════════════════════════════════════════════════════════════════════
-- WEB LEADS INTELLIGENCE — Schéma principal
--
-- Deux familles de tables :
--   1. Catalogue des entreprises (données publiques, partagé par les membres de l'espace) :
--      companies, company_sources, company_contacts, company_social_links, digital_audits,
--      merge_candidates, api_cache, provider_health.
--   2. Données commerciales privées de chaque utilisateur (user_id = auth.uid()) :
--      prospects, prospect_statuses, prospect_status_history, prospect_lists, prospect_list_items,
--      prospect_interactions, follow_up_tasks, saved_searches, search_jobs, search_job_tasks,
--      search_results, ai_analyses, ai_messages, suppression_list, audit_logs, user_settings.
--
-- L'accès est réservé aux membres de l'espace (workspace_members), eux-mêmes autorisés par
-- la liste private.allowed_emails (voir 20261220000200_security.sql).
-- ════════════════════════════════════════════════════════════════════════════

create extension if not exists pg_trgm with schema extensions;

create schema if not exists private;
revoke all on schema private from public;

-- ─── Utilitaire : updated_at automatique ─────────────────────────────────────
create or replace function private.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ─── Membres de l'espace de travail ─────────────────────────────────────────
create table public.workspace_members (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  role       text not null default 'owner' check (role in ('owner', 'member')),
  created_at timestamptz not null default now()
);

-- E-mails autorisés à rejoindre l'espace (V1 : un seul administrateur).
-- Schéma « private » : jamais exposé par l'API REST.
create table private.allowed_emails (
  email      text primary key check (email = lower(email)),
  role       text not null default 'owner' check (role in ('owner', 'member')),
  created_at timestamptz not null default now()
);

-- ════════════════════════════════════════════════════════════════════════════
-- 1. CATALOGUE DES ENTREPRISES
-- ════════════════════════════════════════════════════════════════════════════

-- Un enregistrement = un établissement (SIRET quand il est connu, sinon un lieu OpenStreetMap).
create table public.companies (
  id                    uuid primary key default gen_random_uuid(),
  siret                 text unique check (siret ~ '^[0-9]{14}$'),
  siren                 text check (siren ~ '^[0-9]{9}$'),
  osm_id                text unique check (osm_id ~ '^(node|way|relation)/[0-9]+$'),

  name                  text not null check (length(name) between 1 and 300),
  legal_name            text,
  brand_name            text,
  name_normalized       text not null default '',

  naf_code              text check (naf_code ~ '^[0-9]{2}\.[0-9]{2}[A-Z]$'),
  naf_label             text,
  category_slug         text,
  category_label        text,
  osm_tags              text[] not null default '{}',

  address_line          text,
  postal_code           text check (postal_code ~ '^[0-9]{5}$'),
  city                  text,
  city_code             text check (city_code ~ '^[0-9][0-9AB][0-9]{3}$'),
  department_code       text check (department_code ~ '^([0-9]{2}|2A|2B|97[0-9])$'),
  region_code           text check (region_code ~ '^[0-9]{2}$'),
  address_normalized    text not null default '',
  latitude              double precision check (latitude between -90 and 90),
  longitude             double precision check (longitude between -180 and 180),

  admin_status          text not null default 'unknown' check (admin_status in ('active', 'closed', 'unknown')),
  creation_date         date,
  is_headquarters       boolean,
  employee_range        text,
  legal_form_code       text,
  is_sole_trader        boolean,
  -- Opposition à l'utilisation commerciale des données (registre SIRENE). Respectée par l'application.
  commercial_opposition boolean not null default false,

  -- Valeurs « meilleures connues », dénormalisées pour le filtrage. La provenance détaillée
  -- (source, date, confiance) est dans company_contacts / company_social_links.
  website_url           text,
  website_domain        text,
  -- unknown        : aucune source consultée ne permet de conclure
  -- none_found     : aucune source consultée ne mentionne de site (≠ absence prouvée)
  -- found          : un site est mentionné par une source, pas encore analysé
  -- reachable      : site analysé et joignable
  -- unreachable    : site mentionné mais inaccessible lors de la dernière analyse
  website_status        text not null default 'unknown'
                        check (website_status in ('unknown', 'none_found', 'found', 'reachable', 'unreachable')),
  phone                 text,
  email                 text,
  has_phone             boolean not null default false,
  has_email             boolean not null default false,
  social_count          smallint not null default 0,
  mobile_friendly       boolean,           -- null = non mesuré

  -- Score d'opportunité (0-100) et sous-scores. Explication détaillée dans score_details.
  score                 smallint check (score between 0 and 100),
  score_site_creation   smallint check (score_site_creation between 0 and 100),
  score_redesign        smallint check (score_redesign between 0 and 100),
  score_social          smallint check (score_social between 0 and 100),
  score_seo             smallint check (score_seo between 0 and 100),
  score_communication   smallint check (score_communication between 0 and 100),
  score_details         jsonb,
  score_version         smallint,
  scored_at             timestamptz,

  last_audit_at         timestamptz,
  last_enriched_at      timestamptz,
  first_seen_at         timestamptz not null default now(),
  last_seen_at          timestamptz not null default now(),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create index companies_siren_idx         on public.companies (siren);
create index companies_city_code_idx     on public.companies (city_code);
create index companies_postal_code_idx   on public.companies (postal_code);
create index companies_department_idx    on public.companies (department_code);
create index companies_region_idx        on public.companies (region_code);
create index companies_category_idx      on public.companies (category_slug);
create index companies_naf_idx           on public.companies (naf_code);
create index companies_score_idx         on public.companies (score desc nulls last);
create index companies_website_status_idx on public.companies (website_status);
create index companies_domain_idx        on public.companies (website_domain) where website_domain is not null;
create index companies_geo_idx           on public.companies (latitude, longitude) where latitude is not null;
create index companies_name_trgm_idx     on public.companies using gin (name_normalized extensions.gin_trgm_ops);
create index companies_updated_idx       on public.companies (updated_at desc);

create trigger companies_touch before update on public.companies
  for each row execute function private.touch_updated_at();

-- Identifiants de chaque source pour une entreprise (provenance).
create table public.company_sources (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null references public.companies (id) on delete cascade,
  provider         text not null check (provider in ('sirene', 'osm', 'website', 'insee', 'manual')),
  external_id      text not null,
  source_url       text,
  -- Extrait réduit de la réponse brute, conservé pour traçabilité (jamais de données sensibles).
  payload          jsonb,
  fetched_at       timestamptz not null default now(),
  last_verified_at timestamptz not null default now(),
  unique (provider, external_id)
);
create index company_sources_company_idx on public.company_sources (company_id);

-- Coordonnées avec provenance : une ligne par valeur et par entreprise.
create table public.company_contacts (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null references public.companies (id) on delete cascade,
  kind             text not null check (kind in ('phone', 'email', 'website', 'contact_page', 'contact_form')),
  value            text not null check (length(value) between 1 and 500),
  value_normalized text not null,
  label            text,
  source           text not null check (source in ('sirene', 'osm', 'website', 'insee', 'manual')),
  source_url       text,
  confidence       text not null default 'medium' check (confidence in ('high', 'medium', 'low')),
  status           text not null default 'unverified' check (status in ('verified', 'unverified', 'invalid', 'outdated')),
  first_seen_at    timestamptz not null default now(),
  last_verified_at timestamptz not null default now(),
  unique (company_id, kind, value_normalized)
);
create index company_contacts_company_idx on public.company_contacts (company_id);
create index company_contacts_value_idx   on public.company_contacts (kind, value_normalized);

create table public.company_social_links (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null references public.companies (id) on delete cascade,
  network          text not null check (network in ('facebook', 'instagram', 'linkedin', 'tiktok', 'youtube', 'x', 'pinterest', 'other')),
  url              text not null check (length(url) between 8 and 500),
  handle           text,
  source           text not null check (source in ('osm', 'website', 'manual')),
  source_url       text,
  confidence       text not null default 'medium' check (confidence in ('high', 'medium', 'low')),
  status           text not null default 'unverified' check (status in ('verified', 'unverified', 'invalid', 'outdated')),
  first_seen_at    timestamptz not null default now(),
  last_verified_at timestamptz not null default now(),
  unique (company_id, network, url)
);
create index company_social_company_idx on public.company_social_links (company_id);

-- Résultats mesurés de l'analyse d'un site (jamais d'estimation présentée comme une mesure).
create table public.digital_audits (
  id                 uuid primary key default gen_random_uuid(),
  company_id         uuid not null references public.companies (id) on delete cascade,
  url                text not null,
  final_url          text,
  analyzed_at        timestamptz not null default now(),
  outcome            text not null check (outcome in ('ok', 'unreachable', 'blocked_by_robots', 'error')),
  http_status        smallint,
  https              boolean,
  response_ms        integer,
  page_bytes         integer,
  title              text,
  meta_description   text,
  has_viewport       boolean,
  h1_count           smallint,
  has_contact_form   boolean,
  phones_found       smallint,
  emails_found       smallint,
  social_links_found smallint,
  has_local_info     boolean,
  cms                text,
  copyright_year     smallint,
  pages_analyzed     smallint not null default 0,
  positives          jsonb not null default '[]'::jsonb,   -- [{code, label}]
  issues             jsonb not null default '[]'::jsonb,   -- [{code, label, severity}]
  error_code         text,
  error_message      text,
  created_by         uuid references auth.users (id) on delete set null
);
create index digital_audits_company_idx on public.digital_audits (company_id, analyzed_at desc);

-- Rapprochements incertains : jamais fusionnés automatiquement, proposés à l'utilisateur.
create table public.merge_candidates (
  id           uuid primary key default gen_random_uuid(),
  company_id   uuid not null references public.companies (id) on delete cascade,
  candidate_id uuid not null references public.companies (id) on delete cascade,
  reason       text not null,
  similarity   real,
  distance_m   real,
  status       text not null default 'open' check (status in ('open', 'merged', 'dismissed')),
  created_at   timestamptz not null default now(),
  resolved_at  timestamptz,
  check (company_id <> candidate_id),
  unique (company_id, candidate_id)
);
create index merge_candidates_candidate_idx on public.merge_candidates (candidate_id);

-- Cache des réponses des fournisseurs (évite de solliciter inutilement les services publics).
create table public.api_cache (
  key        text primary key,
  provider   text not null,
  payload    jsonb not null,
  fetched_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index api_cache_expires_idx on public.api_cache (expires_at);

-- Santé des intégrations (mise à jour à chaque appel réel).
create table public.provider_health (
  provider             text primary key,
  last_success_at      timestamptz,
  last_error_at        timestamptz,
  last_error_code      text,
  last_error_message   text,
  consecutive_failures integer not null default 0,
  quota_reset_at       timestamptz,
  calls_today          integer not null default 0,
  calls_day            date not null default current_date,
  updated_at           timestamptz not null default now()
);

-- ════════════════════════════════════════════════════════════════════════════
-- 2. DONNÉES COMMERCIALES (privées à chaque utilisateur)
-- ════════════════════════════════════════════════════════════════════════════

create table public.user_settings (
  user_id            uuid primary key references auth.users (id) on delete cascade default auth.uid(),
  agency_name        text not null default '',
  sender_name        text not null default '',
  sender_role        text not null default '',
  sender_phone       text not null default '',
  sender_email       text not null default '',
  signature          text not null default '',
  default_service    text not null default 'site_vitrine',
  default_tone       text not null default 'professionnel',
  followup_max_count smallint not null default 3 check (followup_max_count between 1 and 10),
  retention_months   smallint not null default 36 check (retention_months between 6 and 120),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create trigger user_settings_touch before update on public.user_settings
  for each row execute function private.touch_updated_at();

create table public.prospect_statuses (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade default auth.uid(),
  key        text not null check (key ~ '^[a-z0-9_]{2,40}$'),
  label      text not null check (length(label) between 1 and 60),
  color      text not null default 'slate' check (color in ('slate', 'blue', 'sky', 'violet', 'amber', 'orange', 'green', 'emerald', 'red', 'rose', 'zinc')),
  position   smallint not null default 0,
  -- kind : open (en cours), won (client signé), lost (refus), blocked (ne plus contacter)
  kind       text not null default 'open' check (kind in ('open', 'won', 'lost', 'blocked')),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, key)
);
create index prospect_statuses_user_idx on public.prospect_statuses (user_id, position);

-- Prospect = entreprise réellement suivie commercialement par un utilisateur.
create table public.prospects (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users (id) on delete cascade default auth.uid(),
  company_id        uuid not null references public.companies (id) on delete cascade,
  status_id         uuid references public.prospect_statuses (id) on delete set null,
  is_favorite       boolean not null default false,
  priority          smallint not null default 0 check (priority between 0 and 3),
  target_service    text,
  notes             text not null default '',
  do_not_contact    boolean not null default false,
  last_contact_at   timestamptz,
  next_follow_up_at timestamptz,
  contact_count     integer not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (user_id, company_id)
);
create index prospects_user_status_idx   on public.prospects (user_id, status_id);
create index prospects_user_created_idx  on public.prospects (user_id, created_at desc);
create index prospects_user_fav_idx      on public.prospects (user_id) where is_favorite;
create index prospects_user_followup_idx on public.prospects (user_id, next_follow_up_at) where next_follow_up_at is not null;
create index prospects_company_idx       on public.prospects (company_id);
create trigger prospects_touch before update on public.prospects
  for each row execute function private.touch_updated_at();

create table public.prospect_status_history (
  id             uuid primary key default gen_random_uuid(),
  prospect_id    uuid not null references public.prospects (id) on delete cascade,
  user_id        uuid not null references auth.users (id) on delete cascade default auth.uid(),
  from_status_id uuid references public.prospect_statuses (id) on delete set null,
  to_status_id   uuid references public.prospect_statuses (id) on delete set null,
  from_label     text,
  to_label       text,
  changed_at     timestamptz not null default now()
);
create index prospect_status_history_idx on public.prospect_status_history (prospect_id, changed_at desc);
create index prospect_status_history_user_idx on public.prospect_status_history (user_id, changed_at desc);

create table public.prospect_lists (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade default auth.uid(),
  name        text not null check (length(btrim(name)) between 1 and 80),
  description text not null default '',
  color       text not null default 'blue' check (color in ('slate', 'blue', 'sky', 'violet', 'amber', 'orange', 'green', 'emerald', 'red', 'rose', 'zinc')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, name)
);
create index prospect_lists_user_idx on public.prospect_lists (user_id, created_at desc);
create trigger prospect_lists_touch before update on public.prospect_lists
  for each row execute function private.touch_updated_at();

-- Une entreprise (via son prospect) peut figurer dans plusieurs listes sans duplication.
create table public.prospect_list_items (
  list_id     uuid not null references public.prospect_lists (id) on delete cascade,
  prospect_id uuid not null references public.prospects (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade default auth.uid(),
  added_at    timestamptz not null default now(),
  primary key (list_id, prospect_id)
);
create index prospect_list_items_prospect_idx on public.prospect_list_items (prospect_id);
create index prospect_list_items_user_idx on public.prospect_list_items (user_id);

create table public.prospect_interactions (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users (id) on delete cascade default auth.uid(),
  prospect_id    uuid not null references public.prospects (id) on delete cascade,
  type           text not null check (type in ('call', 'email', 'instagram', 'facebook', 'linkedin', 'sms', 'meeting', 'proposal', 'reply', 'note', 'other')),
  direction      text check (direction in ('outbound', 'inbound')),
  occurred_at    timestamptz not null default now(),
  summary        text not null check (length(summary) between 1 and 300),
  outcome        text check (outcome in ('no_answer', 'reached', 'voicemail', 'interested', 'not_interested', 'callback', 'meeting_booked', 'replied', 'sent', 'other')),
  note           text not null default '',
  next_action    text,
  next_action_at timestamptz,
  ai_message_id  uuid,
  created_at     timestamptz not null default now()
);
create index prospect_interactions_prospect_idx on public.prospect_interactions (prospect_id, occurred_at desc);
create index prospect_interactions_user_idx on public.prospect_interactions (user_id, occurred_at desc);

create table public.follow_up_tasks (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade default auth.uid(),
  prospect_id  uuid not null references public.prospects (id) on delete cascade,
  type         text not null check (type in ('call', 'email', 'message', 'follow_up', 'meeting_prep', 'meeting')),
  title        text not null check (length(title) between 1 and 200),
  notes        text not null default '',
  due_at       timestamptz not null,
  status       text not null default 'open' check (status in ('open', 'done', 'cancelled')),
  completed_at timestamptz,
  sequence     smallint not null default 1,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index follow_up_tasks_user_due_idx on public.follow_up_tasks (user_id, status, due_at);
create index follow_up_tasks_prospect_idx on public.follow_up_tasks (prospect_id);
create trigger follow_up_tasks_touch before update on public.follow_up_tasks
  for each row execute function private.touch_updated_at();

-- ─── Recherches ──────────────────────────────────────────────────────────────
create table public.saved_searches (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade default auth.uid(),
  name         text not null check (length(btrim(name)) between 1 and 120),
  -- Paramètres validés par le schéma Zod `SearchParams` (zone, catégories, filtres, sources).
  params       jsonb not null,
  last_run_at  timestamptz,
  last_job_id  uuid,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index saved_searches_user_idx on public.saved_searches (user_id, updated_at desc);
create trigger saved_searches_touch before update on public.saved_searches
  for each row execute function private.touch_updated_at();

create table public.search_jobs (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users (id) on delete cascade default auth.uid(),
  saved_search_id  uuid references public.saved_searches (id) on delete set null,
  name             text not null,
  summary          text not null default '',
  params           jsonb not null,
  status           text not null default 'pending'
                   check (status in ('pending', 'running', 'partial', 'completed', 'interrupted', 'error')),
  providers        text[] not null default '{}',
  total_tasks      integer not null default 0,
  done_tasks       integer not null default 0,
  failed_tasks     integer not null default 0,
  results_count    integer not null default 0,
  raw_count        integer not null default 0,
  max_results      integer not null default 2000,
  capped           boolean not null default false,
  provider_stats   jsonb not null default '{}'::jsonb,  -- {provider: {requests, results, errors, cached}}
  limits           text[] not null default '{}',        -- limites connues affichées à l'utilisateur
  error_message    text,
  started_at       timestamptz,
  finished_at      timestamptz,
  last_activity_at timestamptz,
  created_at       timestamptz not null default now()
);
create index search_jobs_user_idx on public.search_jobs (user_id, created_at desc);

create table public.search_job_tasks (
  id              uuid primary key default gen_random_uuid(),
  job_id          uuid not null references public.search_jobs (id) on delete cascade,
  user_id         uuid not null references auth.users (id) on delete cascade default auth.uid(),
  provider        text not null check (provider in ('sirene', 'osm', 'website')),
  label           text not null,
  params          jsonb not null,
  status          text not null default 'pending' check (status in ('pending', 'running', 'done', 'error', 'skipped')),
  attempts        smallint not null default 0,
  next_attempt_at timestamptz not null default now(),
  locked_until    timestamptz,
  cursor          jsonb,          -- pagination en cours (page suivante, total)
  results_count   integer not null default 0,
  requests_count  integer not null default 0,
  last_error      text,
  started_at      timestamptz,
  finished_at     timestamptz,
  position        integer not null default 0
);
create index search_job_tasks_job_idx on public.search_job_tasks (job_id, status, next_attempt_at, position);
create index search_job_tasks_user_idx on public.search_job_tasks (user_id);

create table public.search_results (
  job_id         uuid not null references public.search_jobs (id) on delete cascade,
  company_id     uuid not null references public.companies (id) on delete cascade,
  user_id        uuid not null references auth.users (id) on delete cascade default auth.uid(),
  providers      text[] not null default '{}',
  distance_km    real,
  first_found_at timestamptz not null default now(),
  primary key (job_id, company_id)
);
create index search_results_company_user_idx on public.search_results (company_id, user_id);
create index search_results_user_idx on public.search_results (user_id, first_found_at desc);

-- ─── IA ──────────────────────────────────────────────────────────────────────
create table public.ai_analyses (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade default auth.uid(),
  company_id  uuid not null references public.companies (id) on delete cascade,
  prospect_id uuid references public.prospects (id) on delete set null,
  kind        text not null check (kind in ('analysis', 'needs', 'angle', 'meeting_prep', 'summary', 'chat')),
  prompt      text,
  output      text not null,
  facts       jsonb,                -- faits vérifiés transmis au modèle (traçabilité)
  provider    text not null,
  model       text not null,
  input_tokens  integer,
  output_tokens integer,
  created_at  timestamptz not null default now()
);
create index ai_analyses_company_idx on public.ai_analyses (user_id, company_id, created_at desc);

create table public.ai_messages (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade default auth.uid(),
  prospect_id uuid references public.prospects (id) on delete cascade,
  company_id  uuid not null references public.companies (id) on delete cascade,
  channel     text not null check (channel in ('email', 'phone', 'instagram', 'facebook', 'linkedin')),
  service     text not null,
  tone        text not null,
  length      text not null check (length in ('court', 'moyen', 'long')),
  objective   text not null,
  purpose     text not null default 'first_contact' check (purpose in ('first_contact', 'follow_up')),
  subject     text,
  body        text not null,
  generator   text not null check (generator in ('ai', 'template')),
  provider    text,
  model       text,
  status      text not null default 'draft' check (status in ('draft', 'saved', 'sent')),
  sent_at     timestamptz,
  parent_id   uuid references public.ai_messages (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index ai_messages_company_idx on public.ai_messages (user_id, company_id, created_at desc);
create trigger ai_messages_touch before update on public.ai_messages
  for each row execute function private.touch_updated_at();

alter table public.prospect_interactions
  add constraint prospect_interactions_ai_message_fk
  foreign key (ai_message_id) references public.ai_messages (id) on delete set null;

-- ─── RGPD ────────────────────────────────────────────────────────────────────
create table public.suppression_list (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade default auth.uid(),
  kind       text not null check (kind in ('siret', 'siren', 'email', 'phone', 'domain')),
  value      text not null check (length(value) between 3 and 320),
  reason     text not null default '',
  source     text not null default 'user' check (source in ('user', 'request', 'sirene_opposition')),
  created_at timestamptz not null default now(),
  unique (user_id, kind, value)
);

create table public.audit_logs (
  id          bigint generated always as identity primary key,
  user_id     uuid references auth.users (id) on delete set null default auth.uid(),
  action      text not null,
  entity_type text,
  entity_id   text,
  details     jsonb,
  created_at  timestamptz not null default now()
);
create index audit_logs_user_idx on public.audit_logs (user_id, created_at desc);
