-- ════════════════════════════════════════════════════════════════════════
-- MWN BARBER — Schéma principal
-- Toutes les dates sont stockées en timestamptz (UTC) ; l'affichage et les
-- horaires d'ouverture sont exprimés dans le fuseau configuré (Europe/Paris).
-- ════════════════════════════════════════════════════════════════════════

create schema if not exists private;
revoke all on schema private from public;

-- ── Types ────────────────────────────────────────────────────────────────
create type public.booking_status as enum (
  'pending',    -- demande publique, en attente de décision
  'accepted',   -- acceptée, en attente de confirmation du client
  'confirmed',  -- confirmée définitivement
  'refused',
  'cancelled',
  'expired',
  'completed'   -- prestation réalisée
);
create type public.booking_source as enum ('public', 'manual');
create type public.location_type as enum ('salon', 'home');
create type public.email_status as enum ('pending', 'sending', 'sent', 'failed', 'skipped');
create type public.block_kind as enum ('block', 'closure', 'vacation');
create type public.calendar_provider as enum ('caldav', 'ics');

-- ── Administrateurs ──────────────────────────────────────────────────────
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ── Paramètres (ligne unique) ────────────────────────────────────────────
create table public.settings (
  id smallint primary key default 1 check (id = 1),
  business_name text not null default 'MWN BARBER',
  admin_display_name text,
  admin_notification_email text,
  public_location_label text not null default 'Pierrefontaine-les-Varans · Doubs',
  -- Adresse du lieu de rendez-vous : jamais publique, communiquée après confirmation.
  salon_address text,
  -- Point de départ des déplacements (par défaut : centre de la commune, information publique).
  base_latitude double precision default 47.221205,
  base_longitude double precision default 6.537989,
  timezone text not null default 'Europe/Paris',
  booking_enabled boolean not null default true,
  slot_interval_minutes int not null default 15 check (slot_interval_minutes in (5, 10, 15, 20, 30, 60)),
  buffer_minutes int not null default 10 check (buffer_minutes between 0 and 180),
  min_notice_minutes int not null default 120 check (min_notice_minutes between 0 and 10080),
  max_advance_days int not null default 60 check (max_advance_days between 1 and 365),
  pending_hold_hours int not null default 48 check (pending_hold_hours between 1 and 336),
  confirmation_window_hours int not null default 24 check (confirmation_window_hours between 1 and 336),
  client_cancel_cutoff_hours int not null default 12 check (client_cancel_cutoff_hours between 0 and 336),
  max_active_requests_per_contact int not null default 2 check (max_active_requests_per_contact between 1 and 10),
  home_service_enabled boolean not null default true,
  travel_radius_km numeric(5, 1) check (travel_radius_km is null or travel_radius_km > 0),
  travel_accepted_cities text[] not null default '{}',
  travel_fee_cents int not null default 0 check (travel_fee_cents between 0 and 100000),
  travel_minutes int not null default 15 check (travel_minutes between 0 and 240),
  request_receipt_enabled boolean not null default true,
  reminders_enabled boolean not null default false,
  reminder_hours_before int not null default 24 check (reminder_hours_before between 1 and 168),
  ics_feed_token_hash text,
  ics_feed_token_encrypted text,
  ics_feed_include_accepted boolean not null default false,
  retention_months int not null default 36 check (retention_months between 6 and 120),
  updated_at timestamptz not null default now()
);

-- ── Horaires d'ouverture (plusieurs plages par jour : une pause = un trou) ─
create table public.opening_hours (
  id uuid primary key default gen_random_uuid(),
  weekday smallint not null check (weekday between 1 and 7), -- ISO : 1 = lundi … 7 = dimanche
  start_time time not null,
  end_time time not null,
  created_at timestamptz not null default now(),
  check (end_time > start_time)
);
create index opening_hours_weekday_idx on public.opening_hours (weekday, start_time);

-- ── Périodes bloquées (indisponibilités, fermetures, congés) ─────────────
create table public.time_blocks (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  kind public.block_kind not null default 'block',
  label text check (char_length(label) <= 200),
  all_day boolean not null default false,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index time_blocks_range_idx on public.time_blocks using gist (tstzrange(starts_at, ends_at, '[)'));

-- ── Prestations et promotions ────────────────────────────────────────────
create table public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  description text check (char_length(description) <= 300),
  duration_minutes int not null check (duration_minutes between 5 and 480),
  price_cents int not null check (price_cents between 0 and 100000),
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.promotions (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 80),
  price_cents int not null check (price_cents between 0 and 100000),
  starts_at timestamptz,            -- null : dès maintenant
  ends_at timestamptz,              -- null : sans fin
  active boolean not null default true,
  -- Date qui détermine si la promotion s'applique : celle du rendez-vous ou celle de la demande.
  applies_on text not null default 'appointment' check (applies_on in ('appointment', 'request')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);
create index promotions_service_idx on public.promotions (service_id) where active;

-- ── Clients ──────────────────────────────────────────────────────────────
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  first_name text not null check (char_length(first_name) between 1 and 60),
  last_name text not null check (char_length(last_name) between 1 and 60),
  email text check (email is null or (char_length(email) <= 254 and email like '%_@_%')),
  phone text check (phone is null or phone ~ '^\+[1-9][0-9]{6,14}$'), -- format international E.164
  notes text check (char_length(notes) <= 2000),
  source public.booking_source not null default 'public',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index clients_email_idx on public.clients (lower(email));
create index clients_phone_idx on public.clients (phone);
create index clients_name_idx on public.clients (lower(last_name), lower(first_name));

-- ── Réservations ─────────────────────────────────────────────────────────
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  client_id uuid references public.clients (id) on delete set null,
  service_id uuid references public.services (id) on delete set null,
  service_name text not null,
  duration_minutes int not null check (duration_minutes between 5 and 600),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  -- Plage réellement occupée : rendez-vous + temps entre clients + trajet éventuel.
  blocked_from timestamptz not null,
  blocked_until timestamptz not null,
  location_type public.location_type not null,
  address_line text check (char_length(address_line) <= 200),
  postal_code text check (postal_code is null or postal_code ~ '^[0-9]{5}$'),
  city text check (char_length(city) <= 100),
  latitude double precision,
  longitude double precision,
  distance_km numeric(6, 1),
  price_cents int not null check (price_cents between 0 and 100000),
  regular_price_cents int not null check (regular_price_cents between 0 and 100000),
  travel_fee_cents int not null default 0 check (travel_fee_cents between 0 and 100000),
  price_kind text not null check (price_kind in ('promo', 'regular', 'custom')),
  promotion_id uuid references public.promotions (id) on delete set null,
  promotion_label text,
  client_comment text check (char_length(client_comment) <= 1000),
  internal_note text check (char_length(internal_note) <= 2000),
  status public.booking_status not null,
  source public.booking_source not null,
  expires_at timestamptz,
  confirm_token_hash text unique,
  accepted_at timestamptz,
  confirmed_at timestamptz,
  refused_at timestamptz,
  refusal_reason text check (char_length(refusal_reason) <= 500),
  cancelled_at timestamptz,
  cancel_reason text check (char_length(cancel_reason) <= 500),
  cancelled_by text check (cancelled_by in ('admin', 'client')),
  completed_at timestamptz,
  expired_at timestamptz,
  reminder_sent_at timestamptz,
  calendar_sync_needed boolean not null default false,
  anonymized_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bookings_times_check check (ends_at > starts_at and blocked_from <= starts_at and blocked_until >= ends_at),
  constraint bookings_home_address_check check (
    location_type <> 'home' or anonymized_at is not null
    or (address_line is not null and postal_code is not null and city is not null)
  ),
  -- Garantie ultime contre la double réservation, quelles que soient les courses entre requêtes.
  constraint bookings_no_overlap exclude using gist (
    tstzrange(blocked_from, blocked_until, '[)') with &&
  ) where (status in ('pending', 'accepted', 'confirmed', 'completed'))
);
create index bookings_starts_idx on public.bookings (starts_at);
create index bookings_status_idx on public.bookings (status, starts_at);
create index bookings_client_idx on public.bookings (client_id, starts_at desc);
create index bookings_expiry_idx on public.bookings (expires_at) where status in ('pending', 'accepted');
create index bookings_sync_idx on public.bookings (updated_at) where calendar_sync_needed;
create index bookings_created_idx on public.bookings (created_at desc);

-- Historique complet de chaque réservation.
create table public.booking_events (
  id bigint generated always as identity primary key,
  booking_id uuid not null references public.bookings (id) on delete cascade,
  at timestamptz not null default now(),
  actor text not null check (actor in ('admin', 'client', 'system')),
  actor_user_id uuid references auth.users (id) on delete set null,
  action text not null,
  details jsonb not null default '{}'
);
create index booking_events_booking_idx on public.booking_events (booking_id, at);

-- ── E-mails : file d'envoi fiable ────────────────────────────────────────
create table public.email_outbox (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references public.bookings (id) on delete cascade,
  template text not null,
  to_email text not null,
  payload jsonb not null default '{}',
  idempotency_key text not null unique,
  status public.email_status not null default 'pending',
  attempts int not null default 0,
  max_attempts int not null default 6,
  next_attempt_at timestamptz not null default now(),
  locked_at timestamptz,
  last_error text,
  provider_message_id text,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index email_outbox_due_idx on public.email_outbox (next_attempt_at) where status in ('pending', 'sending');
create index email_outbox_booking_idx on public.email_outbox (booking_id, created_at);

create table public.email_attempts (
  id bigint generated always as identity primary key,
  email_id uuid not null references public.email_outbox (id) on delete cascade,
  at timestamptz not null default now(),
  ok boolean not null,
  http_status int,
  error text,
  provider_message_id text
);
create index email_attempts_email_idx on public.email_attempts (email_id, at);

-- ── Notifications de l'administrateur ────────────────────────────────────
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  title text not null,
  body text,
  booking_id uuid references public.bookings (id) on delete cascade,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_unread_idx on public.notifications (created_at desc) where read_at is null;
create index notifications_created_idx on public.notifications (created_at desc);

-- ── Calendriers externes ─────────────────────────────────────────────────
create table public.calendar_connections (
  id uuid primary key default gen_random_uuid(),
  provider public.calendar_provider not null,
  label text,
  server_url text,
  username text,
  -- CalDAV : mot de passe spécifique à l'app ; ICS : adresse privée du calendrier. Toujours chiffré.
  secret_encrypted text not null,
  target_calendar_url text,
  target_calendar_name text,
  busy_calendar_urls text[] not null default '{}',
  push_enabled boolean not null default true,
  busy_enabled boolean not null default true,
  status text not null default 'pending' check (status in ('pending', 'connected', 'error')),
  last_sync_at timestamptz,
  last_success_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.calendar_event_links (
  booking_id uuid not null references public.bookings (id) on delete cascade,
  connection_id uuid not null references public.calendar_connections (id) on delete cascade,
  object_url text not null,
  etag text,
  synced_at timestamptz not null default now(),
  primary key (booking_id, connection_id)
);

-- Périodes occupées importées : aucune information (titre, lieu, notes) n'est conservée.
create table public.external_busy (
  id bigint generated always as identity primary key,
  connection_id uuid not null references public.calendar_connections (id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  fetched_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index external_busy_range_idx on public.external_busy using gist (tstzrange(starts_at, ends_at, '[)'));

-- ── Journal des actions et limitation des tentatives ─────────────────────
create table public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_user_id uuid,
  action text not null,
  target text,
  details jsonb not null default '{}'
);
create index audit_log_at_idx on public.audit_log (at desc);

create table private.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits int not null default 0,
  primary key (key, window_start)
);
