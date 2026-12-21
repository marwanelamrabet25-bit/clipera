-- ════════════════════════════════════════════════════════════════════════
-- MWN BARBER — Règles métier côté base
-- Toutes les opérations sensibles passent par ces fonctions : vérification
-- des droits, verrou anti-concurrence, historique, notifications et e-mails
-- sont écrits dans la même transaction que le changement de statut.
-- ════════════════════════════════════════════════════════════════════════

-- Aucune fonction du schéma privé n'est exécutable par défaut.
alter default privileges in schema private revoke execute on functions from public;

-- ── Droits ───────────────────────────────────────────────────────────────
create or replace function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins a where a.user_id = (select auth.uid()));
$$;

create or replace function private.assert_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
end $$;

-- ── Utilitaires ──────────────────────────────────────────────────────────
create or replace function private.cfg() returns public.settings
language sql stable security definer set search_path = '' as $$
  select s from public.settings s where s.id = 1;
$$;

create or replace function private.new_token() returns text
language sql volatile set search_path = '' as $$
  -- gen_random_uuid() s'appuie sur le générateur aléatoire cryptographique de PostgreSQL (244 bits).
  select replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
$$;

create or replace function private.hash_token(p_token text) returns text
language sql immutable set search_path = '' as $$
  select encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
$$;

create or replace function private.new_reference() returns text
language plpgsql volatile set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  ref text;
begin
  loop
    ref := 'MWN-';
    for i in 1..6 loop
      ref := ref || substr(alphabet, 1 + floor(random() * 32)::int, 1);
    end loop;
    exit when not exists (select 1 from public.bookings b where b.reference = ref);
  end loop;
  return ref;
end $$;

create or replace function private.local_label(p_at timestamptz) returns text
language sql stable security definer set search_path = '' as $$
  select to_char(p_at at time zone (select s.timezone from public.settings s where s.id = 1), 'DD/MM/YYYY à HH24"h"MI');
$$;

create or replace function private.log_event(p_booking uuid, p_actor text, p_action text, p_details jsonb default '{}')
returns void language sql security definer set search_path = '' as $$
  insert into public.booking_events (booking_id, actor, actor_user_id, action, details)
  values (p_booking, p_actor, case when p_actor = 'admin' then (select auth.uid()) end, p_action, coalesce(p_details, '{}'));
$$;

create or replace function private.notify(p_type text, p_title text, p_body text, p_booking uuid, p_read boolean default false)
returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (type, title, body, booking_id, read_at)
  values (p_type, p_title, p_body, p_booking, case when p_read then now() end);
$$;

-- '@admin' est résolu au moment de l'envoi (paramètres, sinon variable d'environnement).
create or replace function private.enqueue_email(p_booking uuid, p_template text, p_to text, p_payload jsonb, p_key text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if p_to is null or btrim(p_to) = '' then
    return null;
  end if;
  insert into public.email_outbox (booking_id, template, to_email, payload, idempotency_key)
  values (p_booking, p_template, p_to, coalesce(p_payload, '{}'), p_key)
  on conflict (idempotency_key) do nothing
  returning id into v_id;
  return v_id;
end $$;

create or replace function private.client_label(p_client uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((select c.first_name || ' ' || c.last_name from public.clients c where c.id = p_client), 'Client');
$$;

create or replace function private.client_email(p_client uuid) returns text
language sql stable security definer set search_path = '' as $$
  select c.email from public.clients c where c.id = p_client;
$$;

-- ── Tarifs : promotion applicable à une date donnée ──────────────────────
create or replace function private.price_for(p_service_id uuid, p_starts_at timestamptz, p_now timestamptz default now())
returns table (price_cents int, regular_price_cents int, price_kind text, promotion_id uuid, promotion_label text)
language sql stable security definer set search_path = '' as $$
  select coalesce(pr.price_cents, s.price_cents),
         s.price_cents,
         case when pr.id is null then 'regular' else 'promo' end,
         pr.id,
         pr.label
  from public.services s
  left join lateral (
    select p.id, p.price_cents, p.label
    from public.promotions p
    where p.service_id = s.id
      and p.active
      and (p.starts_at is null or p.starts_at <= case p.applies_on when 'request' then p_now else p_starts_at end)
      and (p.ends_at is null or p.ends_at > case p.applies_on when 'request' then p_now else p_starts_at end)
    order by p.price_cents asc
    limit 1
  ) pr on true
  where s.id = p_service_id;
$$;

-- ── Disponibilité ────────────────────────────────────────────────────────
create or replace function private.within_opening_hours(p_starts timestamptz, p_ends timestamptz)
returns boolean language sql stable security definer set search_path = '' as $$
  with tz as (select s.timezone as name from public.settings s where s.id = 1)
  select exists (
    select 1
    from public.opening_hours o, tz
    where o.weekday = extract(isodow from (p_starts at time zone tz.name))::int
      and (p_starts at time zone tz.name)::date = (p_ends at time zone tz.name)::date
      and o.start_time <= (p_starts at time zone tz.name)::time
      and o.end_time >= (p_ends at time zone tz.name)::time
  );
$$;

-- p_from/p_until : plage occupée (avec temps entre clients) comparée aux autres rendez-vous.
-- p_presence_from/p_presence_until : présence réelle (avec trajet) comparée aux blocages et agendas importés.
create or replace function private.find_conflict(
  p_from timestamptz, p_until timestamptz,
  p_presence_from timestamptz, p_presence_until timestamptz,
  p_exclude uuid default null
) returns text language sql stable security definer set search_path = '' as $$
  select case
    when exists (
      select 1 from public.bookings b
      where b.status in ('pending', 'accepted', 'confirmed', 'completed')
        and (p_exclude is null or b.id <> p_exclude)
        and tstzrange(b.blocked_from, b.blocked_until, '[)') && tstzrange(p_from, p_until, '[)')
    ) then 'booking'
    when exists (
      select 1 from public.time_blocks t
      where tstzrange(t.starts_at, t.ends_at, '[)') && tstzrange(p_presence_from, p_presence_until, '[)')
    ) then 'block'
    when exists (
      select 1 from public.external_busy e
      join public.calendar_connections c on c.id = e.connection_id and c.busy_enabled
      where tstzrange(e.starts_at, e.ends_at, '[)') && tstzrange(p_presence_from, p_presence_until, '[)')
    ) then 'busy'
  end;
$$;

-- Périodes occupées, sans aucun détail : utilisées pour calculer les créneaux publics.
create or replace function public.busy_ranges(p_from timestamptz, p_to timestamptz)
returns table (kind text, starts_at timestamptz, ends_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select 'booking', b.blocked_from, b.blocked_until
  from public.bookings b
  where b.status in ('pending', 'accepted', 'confirmed', 'completed')
    and b.blocked_until > p_from and b.blocked_from < p_to
    and not (b.status in ('pending', 'accepted') and b.expires_at is not null and b.expires_at <= now())
  union all
  select 'block', t.starts_at, t.ends_at
  from public.time_blocks t
  where t.ends_at > p_from and t.starts_at < p_to
  union all
  select 'busy', e.starts_at, e.ends_at
  from public.external_busy e
  join public.calendar_connections c on c.id = e.connection_id and c.busy_enabled
  where e.ends_at > p_from and e.starts_at < p_to;
$$;

-- ── Clients : rapprochement prudent (jamais sur le seul nom) ─────────────
-- Même prénom ET même nom ET (même e-mail OU même téléphone) : même personne.
-- Sinon une nouvelle fiche est créée ; les doublons possibles sont signalés dans l'interface.
create or replace function private.match_or_create_client(
  p_first text, p_last text, p_email text, p_phone text, p_source public.booking_source
) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  select c.id into v_id
  from public.clients c
  where lower(btrim(c.first_name)) = lower(btrim(p_first))
    and lower(btrim(c.last_name)) = lower(btrim(p_last))
    and ((p_email is not null and lower(c.email) = lower(p_email)) or (p_phone is not null and c.phone = p_phone))
  order by c.created_at
  limit 1;

  if v_id is null then
    insert into public.clients (first_name, last_name, email, phone, source)
    values (btrim(p_first), btrim(p_last), nullif(lower(btrim(p_email)), ''), nullif(btrim(p_phone), ''), p_source)
    returning id into v_id;
  else
    -- Complète uniquement les coordonnées manquantes, ne remplace jamais une donnée existante.
    update public.clients c
    set email = coalesce(c.email, nullif(lower(btrim(p_email)), '')),
        phone = coalesce(c.phone, nullif(btrim(p_phone), ''))
    where c.id = v_id;
  end if;
  return v_id;
end $$;

-- ── Expiration automatique ───────────────────────────────────────────────
create or replace function private.expire_stale() returns int
language plpgsql security definer set search_path = '' as $$
declare
  r record;
  n int := 0;
begin
  for r in
    select b.id, b.status, b.client_id, b.starts_at
    from public.bookings b
    where b.status in ('pending', 'accepted')
      and b.expires_at is not null
      and b.expires_at <= now()
    for update of b skip locked
  loop
    update public.bookings
    set status = 'expired', expired_at = now(), confirm_token_hash = null
    where id = r.id;
    perform private.log_event(r.id, 'system', 'expired', jsonb_build_object('previous_status', r.status));
    perform private.notify(
      'booking_expired',
      case r.status when 'pending' then 'Demande expirée sans réponse' else 'Confirmation non reçue : créneau libéré' end,
      private.client_label(r.client_id) || ' · ' || private.local_label(r.starts_at),
      r.id
    );
    perform private.enqueue_email(r.id, 'expired', private.client_email(r.client_id),
      jsonb_build_object('previous_status', r.status), 'expired:' || r.id);
    n := n + 1;
  end loop;
  return n;
end $$;

-- ── Limitation des tentatives (fenêtre fixe) ─────────────────────────────
create or replace function public.check_rate_limit(p_key text, p_max int, p_window_seconds int)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_window timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_hits int;
begin
  insert into private.rate_limits (key, window_start, hits)
  values (p_key, v_window, 1)
  on conflict (key, window_start) do update set hits = private.rate_limits.hits + 1
  returning hits into v_hits;
  return v_hits <= p_max;
end $$;

-- ════════════════════════════════════════════════════════════════════════
-- Parcours public (appelé uniquement par le serveur de l'application)
-- ════════════════════════════════════════════════════════════════════════
create or replace function public.create_public_booking(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  cfg public.settings;
  svc public.services;
  v_starts timestamptz := (p ->> 'starts_at')::timestamptz;
  v_ends timestamptz;
  v_loc public.location_type := (p ->> 'location_type')::public.location_type;
  v_travel int := 0;
  v_fee int := 0;
  v_email text := nullif(lower(btrim(p ->> 'email')), '');
  v_phone text := nullif(btrim(p ->> 'phone'), '');
  v_local timestamp;
  v_active int;
  v_client uuid;
  v_price record;
  v_id uuid;
  v_ref text;
  v_expires timestamptz;
begin
  perform pg_advisory_xact_lock(hashtext('mwn_booking_slots'));
  perform private.expire_stale();

  cfg := private.cfg();
  if not cfg.booking_enabled then raise exception 'booking_disabled'; end if;

  select * into svc from public.services s where s.id = (p ->> 'service_id')::uuid and s.active;
  if not found then raise exception 'service_unavailable'; end if;

  if v_email is null or v_phone is null then raise exception 'contact_required'; end if;

  if v_loc = 'home' then
    if not cfg.home_service_enabled then raise exception 'home_service_disabled'; end if;
    if coalesce(btrim(p ->> 'address_line'), '') = '' or coalesce(p ->> 'postal_code', '') = '' or coalesce(btrim(p ->> 'city'), '') = '' then
      raise exception 'address_required';
    end if;
    v_travel := cfg.travel_minutes;
    v_fee := cfg.travel_fee_cents;
  end if;

  v_ends := v_starts + make_interval(mins => svc.duration_minutes);
  v_local := v_starts at time zone cfg.timezone;

  if v_starts < now() + make_interval(mins => cfg.min_notice_minutes) then raise exception 'slot_too_soon'; end if;
  if v_starts > now() + make_interval(days => cfg.max_advance_days) then raise exception 'slot_too_far'; end if;
  if extract(second from v_local) <> 0
     or ((extract(hour from v_local) * 60 + extract(minute from v_local))::int % cfg.slot_interval_minutes) <> 0 then
    raise exception 'slot_unavailable';
  end if;
  if not private.within_opening_hours(v_starts, v_ends) then raise exception 'slot_unavailable'; end if;

  if private.find_conflict(
       v_starts - make_interval(mins => v_travel),
       v_ends + make_interval(mins => greatest(cfg.buffer_minutes, v_travel)),
       v_starts - make_interval(mins => v_travel),
       v_ends + make_interval(mins => v_travel)
     ) is not null then
    raise exception 'slot_unavailable';
  end if;

  select count(*) into v_active
  from public.bookings b
  join public.clients c on c.id = b.client_id
  where b.status in ('pending', 'accepted')
    and b.starts_at > now()
    and (lower(c.email) = v_email or c.phone = v_phone);
  if v_active >= cfg.max_active_requests_per_contact then raise exception 'too_many_requests'; end if;

  v_client := private.match_or_create_client(p ->> 'first_name', p ->> 'last_name', v_email, v_phone, 'public');
  select * into v_price from private.price_for(svc.id, v_starts, now());
  v_ref := private.new_reference();
  v_expires := least(now() + make_interval(hours => cfg.pending_hold_hours), v_starts);

  insert into public.bookings (
    reference, client_id, service_id, service_name, duration_minutes,
    starts_at, ends_at, blocked_from, blocked_until,
    location_type, address_line, postal_code, city, latitude, longitude, distance_km,
    price_cents, regular_price_cents, travel_fee_cents, price_kind, promotion_id, promotion_label,
    client_comment, status, source, expires_at
  ) values (
    v_ref, v_client, svc.id, svc.name, svc.duration_minutes,
    v_starts, v_ends,
    v_starts - make_interval(mins => v_travel),
    v_ends + make_interval(mins => greatest(cfg.buffer_minutes, v_travel)),
    v_loc,
    case when v_loc = 'home' then btrim(p ->> 'address_line') end,
    case when v_loc = 'home' then p ->> 'postal_code' end,
    case when v_loc = 'home' then btrim(p ->> 'city') end,
    case when v_loc = 'home' then (p ->> 'latitude')::double precision end,
    case when v_loc = 'home' then (p ->> 'longitude')::double precision end,
    case when v_loc = 'home' then (p ->> 'distance_km')::numeric end,
    v_price.price_cents, v_price.regular_price_cents, v_fee, v_price.price_kind, v_price.promotion_id, v_price.promotion_label,
    nullif(btrim(p ->> 'comment'), ''), 'pending', 'public', v_expires
  ) returning id into v_id;

  perform private.log_event(v_id, 'client', 'requested', jsonb_build_object('location_type', v_loc));
  perform private.notify('booking_requested', 'Nouvelle demande',
    private.client_label(v_client) || ' · ' || private.local_label(v_starts)
      || case when v_loc = 'home' then ' · À domicile' else '' end,
    v_id);
  perform private.enqueue_email(v_id, 'admin_new_request', '@admin', '{}', 'admin_new:' || v_id);
  if cfg.request_receipt_enabled then
    perform private.enqueue_email(v_id, 'request_received', v_email, '{}', 'receipt:' || v_id);
  end if;

  return jsonb_build_object(
    'id', v_id, 'reference', v_ref, 'status', 'pending', 'starts_at', v_starts,
    'price_cents', v_price.price_cents, 'travel_fee_cents', v_fee, 'expires_at', v_expires
  );
end $$;

-- Confirmation définitive par le client (lien sécurisé reçu par e-mail).
create or replace function public.confirm_booking(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare b public.bookings;
begin
  if p_token is null or length(p_token) < 32 then raise exception 'invalid_token'; end if;
  select * into b from public.bookings x where x.confirm_token_hash = private.hash_token(p_token) for update;
  if not found then raise exception 'invalid_token'; end if;

  if b.status = 'confirmed' then
    return jsonb_build_object('id', b.id, 'status', 'confirmed', 'already', true);
  end if;
  if b.status = 'accepted' and b.expires_at is not null and b.expires_at <= now() then
    perform private.expire_stale();
    raise exception 'expired';
  end if;
  if b.status <> 'accepted' then raise exception 'invalid_status:%', b.status; end if;

  update public.bookings set status = 'confirmed', confirmed_at = now(), expires_at = null where id = b.id;
  perform private.log_event(b.id, 'client', 'confirmed');
  perform private.notify('booking_confirmed', 'Rendez-vous confirmé par le client',
    private.client_label(b.client_id) || ' · ' || private.local_label(b.starts_at), b.id);
  perform private.enqueue_email(b.id, 'confirmed', private.client_email(b.client_id), '{}', 'confirmed:' || b.id);
  return jsonb_build_object('id', b.id, 'status', 'confirmed', 'already', false);
end $$;

-- Annulation par le client depuis son lien de suivi (le serveur a vérifié le lien signé).
create or replace function public.client_cancel_booking(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  b public.bookings;
  cfg public.settings := private.cfg();
begin
  select * into b from public.bookings x where x.id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if b.status not in ('pending', 'accepted', 'confirmed') then raise exception 'invalid_status:%', b.status; end if;
  if b.status in ('accepted', 'confirmed')
     and b.starts_at - make_interval(hours => cfg.client_cancel_cutoff_hours) < now() then
    raise exception 'too_late';
  end if;

  update public.bookings
  set status = 'cancelled', cancelled_at = now(), cancelled_by = 'client', confirm_token_hash = null, expires_at = null
  where id = b.id;
  perform private.log_event(b.id, 'client', 'cancelled');
  perform private.notify('booking_cancelled', 'Annulation par le client',
    private.client_label(b.client_id) || ' · ' || private.local_label(b.starts_at), b.id);
  perform private.enqueue_email(b.id, 'admin_client_cancelled', '@admin', '{}', 'admin_cancelled:' || b.id);
  perform private.enqueue_email(b.id, 'cancelled', private.client_email(b.client_id),
    jsonb_build_object('by', 'client'), 'cancelled:' || b.id);
  return jsonb_build_object('id', b.id, 'status', 'cancelled');
end $$;

-- ════════════════════════════════════════════════════════════════════════
-- Administration (vérifie que l'utilisateur connecté est administrateur)
-- ════════════════════════════════════════════════════════════════════════
create or replace function public.admin_accept_booking(p_id uuid, p_force boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  b public.bookings;
  cfg public.settings := private.cfg();
  v_token text := private.new_token();
  v_conflict text;
  v_email text;
begin
  perform private.assert_admin();
  perform pg_advisory_xact_lock(hashtext('mwn_booking_slots'));
  perform private.expire_stale();

  select * into b from public.bookings x where x.id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if b.status <> 'pending' then raise exception 'invalid_status:%', b.status; end if;
  if b.starts_at <= now() then raise exception 'slot_in_past'; end if;

  v_email := private.client_email(b.client_id);
  if v_email is null then raise exception 'email_required'; end if;

  v_conflict := private.find_conflict(b.blocked_from, b.blocked_until,
    b.blocked_from, b.ends_at + (b.starts_at - b.blocked_from), b.id);
  if v_conflict is not null and not (p_force and v_conflict <> 'booking') then
    raise exception 'conflict:%', v_conflict;
  end if;

  update public.bookings
  set status = 'accepted', accepted_at = now(),
      confirm_token_hash = private.hash_token(v_token),
      expires_at = least(now() + make_interval(hours => cfg.confirmation_window_hours), b.starts_at)
  where id = b.id;
  perform private.log_event(b.id, 'admin', 'accepted', jsonb_build_object('forced', p_force and v_conflict is not null));
  perform private.notify('booking_accepted', 'Demande acceptée',
    private.client_label(b.client_id) || ' · ' || private.local_label(b.starts_at), b.id, true);
  perform private.enqueue_email(b.id, 'accepted', v_email, jsonb_build_object('token', v_token),
    'accepted:' || b.id || ':' || floor(extract(epoch from clock_timestamp()) * 1000)::bigint);
  return jsonb_build_object('id', b.id, 'status', 'accepted');
end $$;

-- Renvoie un nouveau lien de confirmation (l'ancien devient invalide) et prolonge le délai.
create or replace function public.admin_resend_confirmation(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  b public.bookings;
  cfg public.settings := private.cfg();
  v_token text := private.new_token();
  v_email text;
begin
  perform private.assert_admin();
  select * into b from public.bookings x where x.id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if b.status <> 'accepted' then raise exception 'invalid_status:%', b.status; end if;
  v_email := private.client_email(b.client_id);
  if v_email is null then raise exception 'email_required'; end if;

  update public.bookings
  set confirm_token_hash = private.hash_token(v_token),
      expires_at = least(now() + make_interval(hours => cfg.confirmation_window_hours), b.starts_at)
  where id = b.id;
  perform private.log_event(b.id, 'admin', 'confirmation_link_resent');
  perform private.enqueue_email(b.id, 'accepted', v_email, jsonb_build_object('token', v_token, 'resent', true),
    'accepted:' || b.id || ':' || floor(extract(epoch from clock_timestamp()) * 1000)::bigint);
  return jsonb_build_object('id', b.id, 'status', 'accepted');
end $$;

create or replace function public.admin_refuse_booking(p_id uuid, p_reason text default null, p_notify boolean default true)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare b public.bookings;
begin
  perform private.assert_admin();
  select * into b from public.bookings x where x.id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if b.status not in ('pending', 'accepted') then raise exception 'invalid_status:%', b.status; end if;

  update public.bookings
  set status = 'refused', refused_at = now(), refusal_reason = nullif(btrim(p_reason), ''),
      confirm_token_hash = null, expires_at = null
  where id = b.id;
  perform private.log_event(b.id, 'admin', 'refused', jsonb_build_object('reason', nullif(btrim(p_reason), ''), 'notified', p_notify));
  if p_notify then
    perform private.enqueue_email(b.id, 'refused', private.client_email(b.client_id),
      jsonb_build_object('reason', nullif(btrim(p_reason), '')), 'refused:' || b.id);
  end if;
  return jsonb_build_object('id', b.id, 'status', 'refused');
end $$;

create or replace function public.admin_cancel_booking(p_id uuid, p_reason text default null, p_notify boolean default true)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare b public.bookings;
begin
  perform private.assert_admin();
  select * into b from public.bookings x where x.id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if b.status not in ('pending', 'accepted', 'confirmed') then raise exception 'invalid_status:%', b.status; end if;

  update public.bookings
  set status = 'cancelled', cancelled_at = now(), cancelled_by = 'admin',
      cancel_reason = nullif(btrim(p_reason), ''), confirm_token_hash = null, expires_at = null
  where id = b.id;
  perform private.log_event(b.id, 'admin', 'cancelled', jsonb_build_object('reason', nullif(btrim(p_reason), ''), 'notified', p_notify));
  perform private.notify('booking_cancelled', 'Rendez-vous annulé',
    private.client_label(b.client_id) || ' · ' || private.local_label(b.starts_at), b.id, true);
  if p_notify then
    perform private.enqueue_email(b.id, 'cancelled', private.client_email(b.client_id),
      jsonb_build_object('by', 'admin', 'reason', nullif(btrim(p_reason), '')), 'cancelled:' || b.id);
  end if;
  return jsonb_build_object('id', b.id, 'status', 'cancelled');
end $$;

create or replace function public.admin_complete_booking(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare b public.bookings;
begin
  perform private.assert_admin();
  select * into b from public.bookings x where x.id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if b.status <> 'confirmed' then raise exception 'invalid_status:%', b.status; end if;
  if b.starts_at > now() + interval '1 hour' then raise exception 'not_started'; end if;

  update public.bookings set status = 'completed', completed_at = now() where id = b.id;
  perform private.log_event(b.id, 'admin', 'completed');
  return jsonb_build_object('id', b.id, 'status', 'completed');
end $$;

-- Annule un « terminé » posé par erreur.
create or replace function public.admin_reopen_booking(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare b public.bookings;
begin
  perform private.assert_admin();
  select * into b from public.bookings x where x.id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if b.status <> 'completed' then raise exception 'invalid_status:%', b.status; end if;
  update public.bookings set status = 'confirmed', completed_at = null where id = b.id;
  perform private.log_event(b.id, 'admin', 'reopened');
  return jsonb_build_object('id', b.id, 'status', 'confirmed');
end $$;

-- Modification / déplacement. Champs acceptés : starts_at, duration_minutes, service_id,
-- price_cents, travel_fee_cents, location_type, address_line, postal_code, city, internal_note.
create or replace function public.admin_update_booking(
  p_id uuid, p jsonb, p_notify boolean default true, p_force boolean default false
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  b public.bookings;
  n public.bookings;
  cfg public.settings := private.cfg();
  svc public.services;
  v_travel int;
  v_conflict text;
  v_changes jsonb := '[]';
  v_material boolean := false;
begin
  perform private.assert_admin();
  perform pg_advisory_xact_lock(hashtext('mwn_booking_slots'));
  perform private.expire_stale();

  select * into b from public.bookings x where x.id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  n := b;

  if b.status in ('refused', 'cancelled', 'expired') then raise exception 'invalid_status:%', b.status; end if;
  -- Sur une prestation terminée, seuls le prix et la note interne restent modifiables.
  if b.status = 'completed' and (p ?| array['starts_at', 'duration_minutes', 'service_id', 'location_type', 'address_line', 'postal_code', 'city']) then
    raise exception 'invalid_status:%', b.status;
  end if;

  if p ? 'service_id' and (p ->> 'service_id')::uuid is distinct from b.service_id then
    select * into svc from public.services s where s.id = (p ->> 'service_id')::uuid;
    if not found then raise exception 'service_unavailable'; end if;
    n.service_id := svc.id;
    n.service_name := svc.name;
    if not p ? 'duration_minutes' then n.duration_minutes := svc.duration_minutes; end if;
  end if;
  if p ? 'starts_at' then n.starts_at := (p ->> 'starts_at')::timestamptz; end if;
  if p ? 'duration_minutes' then n.duration_minutes := (p ->> 'duration_minutes')::int; end if;
  if p ? 'location_type' then n.location_type := (p ->> 'location_type')::public.location_type; end if;
  if p ? 'address_line' then n.address_line := nullif(btrim(p ->> 'address_line'), ''); end if;
  if p ? 'postal_code' then n.postal_code := nullif(btrim(p ->> 'postal_code'), ''); end if;
  if p ? 'city' then n.city := nullif(btrim(p ->> 'city'), ''); end if;
  if p ? 'internal_note' then n.internal_note := nullif(btrim(p ->> 'internal_note'), ''); end if;
  if p ? 'price_cents' then
    n.price_cents := (p ->> 'price_cents')::int;
    if n.price_cents is distinct from b.price_cents then n.price_kind := 'custom'; end if;
  end if;
  if p ? 'travel_fee_cents' then n.travel_fee_cents := (p ->> 'travel_fee_cents')::int; end if;

  if n.location_type = 'salon' then
    n.address_line := null; n.postal_code := null; n.city := null;
    n.latitude := null; n.longitude := null; n.distance_km := null;
    if not p ? 'travel_fee_cents' then n.travel_fee_cents := 0; end if;
  elsif b.location_type = 'salon' and not p ? 'travel_fee_cents' then
    n.travel_fee_cents := cfg.travel_fee_cents;
  end if;
  if n.address_line is distinct from b.address_line or n.city is distinct from b.city or n.postal_code is distinct from b.postal_code then
    n.latitude := null; n.longitude := null; n.distance_km := null;
  end if;

  v_travel := case when n.location_type = 'home' then cfg.travel_minutes else 0 end;
  n.ends_at := n.starts_at + make_interval(mins => n.duration_minutes);
  n.blocked_from := n.starts_at - make_interval(mins => v_travel);
  n.blocked_until := n.ends_at + make_interval(mins => greatest(cfg.buffer_minutes, v_travel));

  if n.starts_at is distinct from b.starts_at or n.ends_at is distinct from b.ends_at or n.location_type is distinct from b.location_type then
    v_conflict := private.find_conflict(n.blocked_from, n.blocked_until, n.blocked_from, n.ends_at + make_interval(mins => v_travel), b.id);
    if v_conflict is not null and not (p_force and v_conflict <> 'booking') then
      raise exception 'conflict:%', v_conflict;
    end if;
  end if;

  if n.starts_at is distinct from b.starts_at then
    v_changes := v_changes || jsonb_build_object('field', 'starts_at', 'before', b.starts_at, 'after', n.starts_at);
    v_material := true;
    n.reminder_sent_at := null;
    if n.status = 'accepted' then n.expires_at := least(b.expires_at, n.starts_at); end if;
    if n.status = 'pending' then n.expires_at := least(b.expires_at, n.starts_at); end if;
  end if;
  if n.duration_minutes is distinct from b.duration_minutes then
    v_changes := v_changes || jsonb_build_object('field', 'duration_minutes', 'before', b.duration_minutes, 'after', n.duration_minutes);
    v_material := true;
  end if;
  if n.service_name is distinct from b.service_name then
    v_changes := v_changes || jsonb_build_object('field', 'service', 'before', b.service_name, 'after', n.service_name);
    v_material := true;
  end if;
  if n.location_type is distinct from b.location_type or n.address_line is distinct from b.address_line
     or n.postal_code is distinct from b.postal_code or n.city is distinct from b.city then
    v_changes := v_changes || jsonb_build_object('field', 'location',
      'before', jsonb_build_object('type', b.location_type, 'address', concat_ws(', ', b.address_line, b.postal_code || ' ' || b.city)),
      'after', jsonb_build_object('type', n.location_type, 'address', concat_ws(', ', n.address_line, n.postal_code || ' ' || n.city)));
    v_material := true;
  end if;
  if n.price_cents is distinct from b.price_cents or n.travel_fee_cents is distinct from b.travel_fee_cents then
    v_changes := v_changes || jsonb_build_object('field', 'price',
      'before', b.price_cents + b.travel_fee_cents, 'after', n.price_cents + n.travel_fee_cents);
    v_material := true;
  end if;
  if n.internal_note is distinct from b.internal_note then
    v_changes := v_changes || jsonb_build_object('field', 'internal_note');
  end if;

  if jsonb_array_length(v_changes) = 0 then
    return jsonb_build_object('id', b.id, 'status', b.status, 'changed', false);
  end if;

  update public.bookings set
    service_id = n.service_id, service_name = n.service_name, duration_minutes = n.duration_minutes,
    starts_at = n.starts_at, ends_at = n.ends_at, blocked_from = n.blocked_from, blocked_until = n.blocked_until,
    location_type = n.location_type, address_line = n.address_line, postal_code = n.postal_code, city = n.city,
    latitude = n.latitude, longitude = n.longitude, distance_km = n.distance_km,
    price_cents = n.price_cents, price_kind = n.price_kind, travel_fee_cents = n.travel_fee_cents,
    internal_note = n.internal_note, reminder_sent_at = n.reminder_sent_at, expires_at = n.expires_at
  where id = b.id;

  perform private.log_event(b.id, 'admin', 'updated',
    jsonb_build_object('changes', v_changes, 'notified', p_notify and v_material and b.status in ('pending', 'accepted', 'confirmed'),
                       'forced', p_force and v_conflict is not null));
  if p_notify and v_material and b.status in ('pending', 'accepted', 'confirmed') then
    perform private.enqueue_email(b.id, 'modified', private.client_email(b.client_id),
      jsonb_build_object('changes', v_changes),
      'modified:' || b.id || ':' || floor(extract(epoch from clock_timestamp()) * 1000)::bigint);
  end if;
  return jsonb_build_object('id', b.id, 'status', b.status, 'changed', true, 'changes', v_changes);
end $$;

-- Rendez-vous ajouté directement par l'administrateur.
create or replace function public.admin_create_booking(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  cfg public.settings := private.cfg();
  svc public.services;
  v_status public.booking_status := coalesce(nullif(p ->> 'status', ''), 'confirmed')::public.booking_status;
  v_send boolean := coalesce((p ->> 'send_email')::boolean, false);
  v_force boolean := coalesce((p ->> 'force')::boolean, false);
  v_loc public.location_type := coalesce(nullif(p ->> 'location_type', ''), 'salon')::public.location_type;
  v_starts timestamptz := (p ->> 'starts_at')::timestamptz;
  v_duration int;
  v_ends timestamptz;
  v_travel int;
  v_client uuid := nullif(p ->> 'client_id', '')::uuid;
  v_email text;
  v_price record;
  v_price_cents int;
  v_fee int;
  v_conflict text;
  v_token text;
  v_id uuid;
  v_ref text;
begin
  perform private.assert_admin();
  perform pg_advisory_xact_lock(hashtext('mwn_booking_slots'));
  perform private.expire_stale();

  if v_status not in ('confirmed', 'accepted', 'completed') then raise exception 'invalid_status:%', v_status; end if;
  select * into svc from public.services s where s.id = (p ->> 'service_id')::uuid;
  if not found then raise exception 'service_unavailable'; end if;

  v_duration := coalesce((p ->> 'duration_minutes')::int, svc.duration_minutes);
  v_ends := v_starts + make_interval(mins => v_duration);
  v_travel := case when v_loc = 'home' then cfg.travel_minutes else 0 end;
  if v_loc = 'home' and (coalesce(btrim(p ->> 'address_line'), '') = '' or coalesce(p ->> 'postal_code', '') = '' or coalesce(btrim(p ->> 'city'), '') = '') then
    raise exception 'address_required';
  end if;
  if v_status = 'completed' and v_starts > now() + interval '1 hour' then raise exception 'not_started'; end if;
  if v_status = 'accepted' and v_starts <= now() then raise exception 'slot_in_past'; end if;

  if v_client is null then
    v_client := private.match_or_create_client(p ->> 'first_name', p ->> 'last_name',
      nullif(lower(btrim(p ->> 'email')), ''), nullif(btrim(p ->> 'phone'), ''), 'manual');
  elsif not exists (select 1 from public.clients c where c.id = v_client) then
    raise exception 'client_not_found';
  end if;
  v_email := private.client_email(v_client);
  if v_status = 'accepted' and v_email is null then raise exception 'email_required'; end if;

  v_conflict := private.find_conflict(
    v_starts - make_interval(mins => v_travel),
    v_ends + make_interval(mins => greatest(cfg.buffer_minutes, v_travel)),
    v_starts - make_interval(mins => v_travel),
    v_ends + make_interval(mins => v_travel));
  if v_conflict is not null and not (v_force and v_conflict <> 'booking') then
    raise exception 'conflict:%', v_conflict;
  end if;

  select * into v_price from private.price_for(svc.id, v_starts, now());
  v_price_cents := coalesce((p ->> 'price_cents')::int, v_price.price_cents);
  v_fee := case when v_loc = 'home' then coalesce((p ->> 'travel_fee_cents')::int, cfg.travel_fee_cents) else 0 end;
  v_ref := private.new_reference();
  if v_status = 'accepted' then v_token := private.new_token(); end if;

  insert into public.bookings (
    reference, client_id, service_id, service_name, duration_minutes,
    starts_at, ends_at, blocked_from, blocked_until,
    location_type, address_line, postal_code, city,
    price_cents, regular_price_cents, travel_fee_cents, price_kind, promotion_id, promotion_label,
    internal_note, status, source,
    accepted_at, confirmed_at, completed_at, confirm_token_hash, expires_at
  ) values (
    v_ref, v_client, svc.id, svc.name, v_duration,
    v_starts, v_ends,
    v_starts - make_interval(mins => v_travel),
    v_ends + make_interval(mins => greatest(cfg.buffer_minutes, v_travel)),
    v_loc,
    case when v_loc = 'home' then btrim(p ->> 'address_line') end,
    case when v_loc = 'home' then btrim(p ->> 'postal_code') end,
    case when v_loc = 'home' then btrim(p ->> 'city') end,
    v_price_cents, v_price.regular_price_cents, v_fee,
    case when v_price_cents = v_price.price_cents then v_price.price_kind else 'custom' end,
    case when v_price_cents = v_price.price_cents then v_price.promotion_id end,
    case when v_price_cents = v_price.price_cents then v_price.promotion_label end,
    nullif(btrim(p ->> 'internal_note'), ''), v_status, 'manual',
    case when v_status in ('accepted', 'confirmed', 'completed') then now() end,
    case when v_status in ('confirmed', 'completed') then now() end,
    case when v_status = 'completed' then now() end,
    case when v_token is not null then private.hash_token(v_token) end,
    case when v_status = 'accepted' then least(now() + make_interval(hours => cfg.confirmation_window_hours), v_starts) end
  ) returning id into v_id;

  perform private.log_event(v_id, 'admin', 'created',
    jsonb_build_object('source', 'manual', 'status', v_status, 'email', v_send and v_email is not null,
                       'forced', v_force and v_conflict is not null));
  perform private.notify('manual_booking', 'Rendez-vous ajouté',
    private.client_label(v_client) || ' · ' || private.local_label(v_starts), v_id, true);

  if v_status = 'accepted' then
    perform private.enqueue_email(v_id, 'accepted', v_email, jsonb_build_object('token', v_token),
      'accepted:' || v_id || ':' || floor(extract(epoch from clock_timestamp()) * 1000)::bigint);
  elsif v_status = 'confirmed' and v_send then
    perform private.enqueue_email(v_id, 'confirmed', v_email, '{}', 'confirmed:' || v_id);
  end if;

  return jsonb_build_object('id', v_id, 'reference', v_ref, 'status', v_status);
end $$;

-- Rattache une réservation à une autre fiche client.
create or replace function public.admin_link_booking_client(p_booking uuid, p_client uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_old uuid;
begin
  perform private.assert_admin();
  if not exists (select 1 from public.clients c where c.id = p_client) then raise exception 'client_not_found'; end if;
  select client_id into v_old from public.bookings where id = p_booking for update;
  if not found then raise exception 'not_found'; end if;
  update public.bookings set client_id = p_client where id = p_booking;
  perform private.log_event(p_booking, 'admin', 'client_linked', jsonb_build_object('from', v_old, 'to', p_client));
end $$;

-- Fusion manuelle de deux fiches (jamais automatique).
create or replace function public.admin_merge_clients(p_keep uuid, p_remove uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare k public.clients; r public.clients;
begin
  perform private.assert_admin();
  if p_keep = p_remove then raise exception 'same_client'; end if;
  select * into k from public.clients where id = p_keep for update;
  if not found then raise exception 'client_not_found'; end if;
  select * into r from public.clients where id = p_remove for update;
  if not found then raise exception 'client_not_found'; end if;

  update public.bookings set client_id = p_keep where client_id = p_remove;
  update public.clients set
    email = coalesce(k.email, r.email),
    phone = coalesce(k.phone, r.phone),
    notes = nullif(concat_ws(E'\n', k.notes, r.notes), '')
  where id = p_keep;
  delete from public.clients where id = p_remove;
  insert into public.audit_log (actor_user_id, action, target, details)
  values ((select auth.uid()), 'clients.merge', p_keep::text, jsonb_build_object('removed', p_remove));
end $$;

-- Droit à l'effacement : la fiche est supprimée, les réservations sont anonymisées
-- (date, prestation et prix restent pour la comptabilité et les statistiques).
create or replace function public.admin_delete_client(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  if exists (select 1 from public.bookings b where b.client_id = p_id and b.status in ('pending', 'accepted', 'confirmed') and b.starts_at > now()) then
    raise exception 'client_has_upcoming_bookings';
  end if;
  update public.bookings set
    address_line = null, postal_code = null, city = null, latitude = null, longitude = null, distance_km = null,
    client_comment = null, internal_note = null, refusal_reason = null, cancel_reason = null, anonymized_at = now()
  where client_id = p_id;
  delete from public.email_outbox where booking_id in (select id from public.bookings where client_id = p_id) and status <> 'sending';
  delete from public.clients where id = p_id;
  insert into public.audit_log (actor_user_id, action, target) values ((select auth.uid()), 'clients.erase', p_id::text);
end $$;

create or replace function public.admin_retry_email(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  update public.email_outbox
  set status = 'pending', next_attempt_at = now(), max_attempts = greatest(max_attempts, attempts + 3), locked_at = null
  where id = p_id and status in ('failed', 'skipped');
  if not found then raise exception 'not_found'; end if;
end $$;

-- ── Statistiques (données réelles uniquement) ────────────────────────────
create or replace function public.admin_stats(p_from timestamptz, p_to timestamptz, p_bucket text default 'day')
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_tz text := (private.cfg()).timezone;
  v_result jsonb;
begin
  perform private.assert_admin();
  if p_bucket not in ('day', 'week', 'month') then raise exception 'invalid_bucket'; end if;

  select jsonb_build_object(
    'completed', (select count(*) from public.bookings b where b.status = 'completed' and b.starts_at >= p_from and b.starts_at < p_to),
    'confirmed', (select count(*) from public.bookings b where b.status = 'confirmed' and b.starts_at >= p_from and b.starts_at < p_to),
    'requests', (select count(*) from public.bookings b where b.source = 'public' and b.created_at >= p_from and b.created_at < p_to),
    'refused', (select count(*) from public.bookings b where b.status = 'refused' and b.refused_at >= p_from and b.refused_at < p_to),
    'new_clients', (select count(*) from public.clients c where c.created_at >= p_from and c.created_at < p_to),
    'revenue_cents', (select coalesce(sum(b.price_cents + b.travel_fee_cents), 0) from public.bookings b
                      where b.status = 'completed' and b.starts_at >= p_from and b.starts_at < p_to),
    'home', (select count(*) from public.bookings b where b.status in ('confirmed', 'completed') and b.location_type = 'home'
             and b.starts_at >= p_from and b.starts_at < p_to),
    'salon', (select count(*) from public.bookings b where b.status in ('confirmed', 'completed') and b.location_type = 'salon'
              and b.starts_at >= p_from and b.starts_at < p_to),
    'series', coalesce((
      select jsonb_agg(jsonb_build_object('bucket', s.bucket, 'completed', s.completed, 'revenue_cents', s.revenue) order by s.bucket)
      from (
        select to_char(date_trunc(p_bucket, b.starts_at at time zone v_tz), 'YYYY-MM-DD') as bucket,
               count(*) as completed,
               sum(b.price_cents + b.travel_fee_cents) as revenue
        from public.bookings b
        where b.status = 'completed' and b.starts_at >= p_from and b.starts_at < p_to
        group by 1
      ) s
    ), '[]')
  ) into v_result;
  return v_result;
end $$;

-- ── Tâches périodiques ───────────────────────────────────────────────────
create table private.job_state (name text primary key, last_run_at timestamptz not null);

create or replace function public.run_maintenance() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  cfg public.settings := private.cfg();
  v_expired int;
  v_reminders int := 0;
  v_purged int := 0;
  r record;
  v_last timestamptz;
begin
  v_expired := private.expire_stale();

  if cfg.reminders_enabled then
    for r in
      select b.id, b.starts_at, c.email
      from public.bookings b
      join public.clients c on c.id = b.client_id
      where b.status = 'confirmed'
        and b.reminder_sent_at is null
        and c.email is not null
        and b.starts_at > now()
        and b.starts_at <= now() + make_interval(hours => cfg.reminder_hours_before)
        and coalesce(b.confirmed_at, b.created_at) < b.starts_at - make_interval(hours => cfg.reminder_hours_before)
      for update of b skip locked
    loop
      perform private.enqueue_email(r.id, 'reminder', r.email, '{}',
        'reminder:' || r.id || ':' || floor(extract(epoch from r.starts_at))::bigint);
      update public.bookings set reminder_sent_at = now() where id = r.id;
      perform private.log_event(r.id, 'system', 'reminder_scheduled');
      v_reminders := v_reminders + 1;
    end loop;
  end if;

  -- Conservation des données : une fois par jour.
  select last_run_at into v_last from private.job_state where name = 'retention';
  if v_last is null or v_last < now() - interval '1 day' then
    insert into private.job_state (name, last_run_at) values ('retention', now())
    on conflict (name) do update set last_run_at = excluded.last_run_at;

    update public.bookings set
      address_line = null, postal_code = null, city = null, latitude = null, longitude = null, distance_km = null,
      client_comment = null, internal_note = null, refusal_reason = null, cancel_reason = null, anonymized_at = now()
    where anonymized_at is null and starts_at < now() - make_interval(months => cfg.retention_months);
    get diagnostics v_purged = row_count;

    delete from public.clients c
    where c.created_at < now() - make_interval(months => cfg.retention_months)
      and not exists (select 1 from public.bookings b where b.client_id = c.id
                      and b.starts_at >= now() - make_interval(months => cfg.retention_months));
    delete from public.email_outbox where created_at < now() - interval '6 months' and status in ('sent', 'failed', 'skipped');
    delete from public.notifications where created_at < now() - interval '6 months';
    delete from public.audit_log where at < now() - make_interval(months => cfg.retention_months);
    delete from private.rate_limits where window_start < now() - interval '2 days';
    delete from public.external_busy where ends_at < now() - interval '2 days';
  end if;

  return jsonb_build_object('expired', v_expired, 'reminders', v_reminders, 'anonymized', v_purged);
end $$;

-- File d'envoi : réserve un lot d'e-mails à traiter (deux traitements simultanés ne prennent jamais le même).
create or replace function public.claim_emails(p_limit int default 10) returns setof public.email_outbox
language sql security definer set search_path = '' as $$
  update public.email_outbox o
  set status = 'sending', locked_at = now(), attempts = o.attempts + 1
  where o.id in (
    select e.id from public.email_outbox e
    where (e.status = 'pending' and e.next_attempt_at <= now())
       or (e.status = 'sending' and e.locked_at < now() - interval '10 minutes')
    order by e.next_attempt_at
    limit p_limit
    for update skip locked
  )
  returning o.*;
$$;

-- ── Déclencheurs ─────────────────────────────────────────────────────────
create or replace function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger settings_touch before update on public.settings for each row execute function private.touch_updated_at();
create trigger services_touch before update on public.services for each row execute function private.touch_updated_at();
create trigger promotions_touch before update on public.promotions for each row execute function private.touch_updated_at();
create trigger clients_touch before update on public.clients for each row execute function private.touch_updated_at();
create trigger calendar_connections_touch before update on public.calendar_connections for each row execute function private.touch_updated_at();

create or replace function private.bookings_before_write() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.calendar_sync_needed := true;
    return new;
  end if;
  -- Simple marquage « synchronisé » : la date de modification ne bouge pas.
  if (to_jsonb(new) - 'calendar_sync_needed' - 'updated_at') = (to_jsonb(old) - 'calendar_sync_needed' - 'updated_at') then
    return new;
  end if;
  new.updated_at := now();
  if new.status is distinct from old.status
     or new.starts_at is distinct from old.starts_at or new.ends_at is distinct from old.ends_at
     or new.location_type is distinct from old.location_type or new.address_line is distinct from old.address_line
     or new.postal_code is distinct from old.postal_code or new.city is distinct from old.city
     or new.client_id is distinct from old.client_id or new.service_name is distinct from old.service_name
     or new.price_cents is distinct from old.price_cents or new.travel_fee_cents is distinct from old.travel_fee_cents
     or new.anonymized_at is distinct from old.anonymized_at then
    new.calendar_sync_needed := true;
  end if;
  return new;
end $$;
create trigger bookings_before_write before insert or update on public.bookings
for each row execute function private.bookings_before_write();

-- Un changement de nom ou de téléphone doit se refléter dans les agendas synchronisés.
create or replace function private.clients_after_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.first_name is distinct from old.first_name or new.last_name is distinct from old.last_name or new.phone is distinct from old.phone then
    update public.bookings set calendar_sync_needed = true
    where client_id = new.id and status in ('accepted', 'confirmed') and ends_at > now();
  end if;
  return null;
end $$;
create trigger clients_after_update after update on public.clients
for each row execute function private.clients_after_update();

-- Journal automatique des modifications de configuration (sans aucun secret).
create or replace function private.audit_row() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  strip constant text[] := array['secret_encrypted', 'ics_feed_token_encrypted', 'ics_feed_token_hash'];
  v_target text;
begin
  v_target := case when tg_op = 'DELETE' then to_jsonb(old) ->> 'id' else to_jsonb(new) ->> 'id' end;
  insert into public.audit_log (actor_user_id, action, target, details)
  values (
    (select auth.uid()),
    tg_table_name || '.' || lower(tg_op),
    v_target,
    case tg_op
      when 'UPDATE' then jsonb_build_object('before', to_jsonb(old) - strip, 'after', to_jsonb(new) - strip)
      when 'INSERT' then to_jsonb(new) - strip
      else to_jsonb(old) - strip
    end
  );
  return null;
end $$;

create trigger audit_settings after insert or update or delete on public.settings for each row execute function private.audit_row();
create trigger audit_services after insert or update or delete on public.services for each row execute function private.audit_row();
create trigger audit_promotions after insert or update or delete on public.promotions for each row execute function private.audit_row();
create trigger audit_opening_hours after insert or update or delete on public.opening_hours for each row execute function private.audit_row();
create trigger audit_time_blocks after insert or update or delete on public.time_blocks for each row execute function private.audit_row();
create trigger audit_calendar_connections
  after insert or delete or update of label, server_url, username, secret_encrypted, target_calendar_url, busy_calendar_urls, push_enabled, busy_enabled
  on public.calendar_connections for each row execute function private.audit_row();
create trigger audit_admins after insert or update or delete on public.admins for each row execute function private.audit_row();
