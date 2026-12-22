-- ════════════════════════════════════════════════════════════════════════
-- MWN BARBER — Coordonnées propres à chaque réservation
-- Une demande est rattachée à une fiche client existante quand le nom et le téléphone
-- (ou l'e-mail) correspondent. La fiche garde ses coordonnées d'origine : elles ne sont jamais
-- remplacées par ce qu'un visiteur saisit (sinon n'importe qui connaissant un nom et un numéro
-- pourrait détourner les e-mails d'un autre client).
-- Avant ce correctif, l'accusé de réception partait à l'adresse saisie, mais les e-mails
-- suivants (acceptée, confirmée, annulée…) partaient à l'adresse de la fiche.
-- Désormais, l'adresse et le téléphone saisis pour une réservation sont conservés sur la
-- réservation quand ils diffèrent de la fiche, et tous les e-mails de cette réservation y partent.
-- ════════════════════════════════════════════════════════════════════════

alter table public.bookings
  add column contact_email text,
  add column contact_phone text;

comment on column public.bookings.contact_email is
  'E-mail saisi pour cette réservation quand il diffère de la fiche client. Prioritaire pour les e-mails de la réservation.';
comment on column public.bookings.contact_phone is
  'Téléphone saisi pour cette réservation quand il diffère de la fiche client.';

-- Adresse à utiliser pour les e-mails d'une réservation.
create or replace function private.booking_email(p_booking uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce(b.contact_email, c.email)
  from public.bookings b
  left join public.clients c on c.id = b.client_id
  where b.id = p_booking;
$$;
revoke execute on function private.booking_email(uuid) from public, anon, authenticated;

-- Réservations déjà enregistrées : l'adresse réellement saisie est celle de l'accusé de réception.
update public.bookings b
set contact_email = r.to_email
from (
  select distinct on (o.booking_id) o.booking_id, lower(o.to_email) as to_email
  from public.email_outbox o
  where o.template = 'request_received'
  order by o.booking_id, o.created_at
) r
where r.booking_id = b.id
  and b.anonymized_at is null
  and b.contact_email is null
  and r.to_email is distinct from (select lower(c.email) from public.clients c where c.id = b.client_id);

CREATE OR REPLACE FUNCTION private.expire_stale()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
    perform private.enqueue_email(r.id, 'expired', private.booking_email(r.id),
      jsonb_build_object('previous_status', r.status), 'expired:' || r.id);
    n := n + 1;
  end loop;
  return n;
end $function$;


CREATE OR REPLACE FUNCTION public.confirm_booking(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  perform private.enqueue_email(b.id, 'confirmed', private.booking_email(b.id), '{}', 'confirmed:' || b.id);
  return jsonb_build_object('id', b.id, 'status', 'confirmed', 'already', false);
end $function$;


CREATE OR REPLACE FUNCTION public.client_cancel_booking(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  perform private.enqueue_email(b.id, 'cancelled', private.booking_email(b.id),
    jsonb_build_object('by', 'client'), 'cancelled:' || b.id);
  return jsonb_build_object('id', b.id, 'status', 'cancelled');
end $function$;


CREATE OR REPLACE FUNCTION public.admin_accept_booking(p_id uuid, p_force boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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

  v_email := private.booking_email(b.id);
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
end $function$;


CREATE OR REPLACE FUNCTION public.admin_resend_confirmation(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  v_email := private.booking_email(b.id);
  if v_email is null then raise exception 'email_required'; end if;

  update public.bookings
  set confirm_token_hash = private.hash_token(v_token),
      expires_at = least(now() + make_interval(hours => cfg.confirmation_window_hours), b.starts_at)
  where id = b.id;
  perform private.log_event(b.id, 'admin', 'confirmation_link_resent');
  perform private.enqueue_email(b.id, 'accepted', v_email, jsonb_build_object('token', v_token, 'resent', true),
    'accepted:' || b.id || ':' || floor(extract(epoch from clock_timestamp()) * 1000)::bigint);
  return jsonb_build_object('id', b.id, 'status', 'accepted');
end $function$;


CREATE OR REPLACE FUNCTION public.admin_refuse_booking(p_id uuid, p_reason text DEFAULT NULL::text, p_notify boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
    perform private.enqueue_email(b.id, 'refused', private.booking_email(b.id),
      jsonb_build_object('reason', nullif(btrim(p_reason), '')), 'refused:' || b.id);
  end if;
  return jsonb_build_object('id', b.id, 'status', 'refused');
end $function$;


CREATE OR REPLACE FUNCTION public.admin_cancel_booking(p_id uuid, p_reason text DEFAULT NULL::text, p_notify boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
    perform private.enqueue_email(b.id, 'cancelled', private.booking_email(b.id),
      jsonb_build_object('by', 'admin', 'reason', nullif(btrim(p_reason), '')), 'cancelled:' || b.id);
  end if;
  return jsonb_build_object('id', b.id, 'status', 'cancelled');
end $function$;


CREATE OR REPLACE FUNCTION public.admin_update_booking(p_id uuid, p jsonb, p_notify boolean DEFAULT true, p_force boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
    perform private.enqueue_email(b.id, 'modified', private.booking_email(b.id),
      jsonb_build_object('changes', v_changes),
      'modified:' || b.id || ':' || floor(extract(epoch from clock_timestamp()) * 1000)::bigint);
  end if;
  return jsonb_build_object('id', b.id, 'status', b.status, 'changed', true, 'changes', v_changes);
end $function$;


CREATE OR REPLACE FUNCTION public.create_public_booking(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  v_contact_email text;
  v_contact_phone text;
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
    and (lower(c.email) = v_email or c.phone = v_phone
         or lower(b.contact_email) = v_email or b.contact_phone = v_phone);
  if v_active >= cfg.max_active_requests_per_contact then raise exception 'too_many_requests'; end if;

  v_client := private.match_or_create_client(p ->> 'first_name', p ->> 'last_name', v_email, v_phone, 'public');
  select case when v_email is distinct from lower(c.email) then v_email end,
         case when v_phone is distinct from c.phone then v_phone end
    into v_contact_email, v_contact_phone
  from public.clients c where c.id = v_client;
  select * into v_price from private.price_for(svc.id, v_starts, now());
  v_ref := private.new_reference();
  v_expires := least(now() + make_interval(hours => cfg.pending_hold_hours), v_starts);

  insert into public.bookings (
    reference, client_id, service_id, service_name, duration_minutes,
    starts_at, ends_at, blocked_from, blocked_until,
    location_type, address_line, postal_code, city, latitude, longitude, distance_km,
    price_cents, regular_price_cents, travel_fee_cents, price_kind, promotion_id, promotion_label,
    client_comment, status, source, expires_at, contact_email, contact_phone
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
    nullif(btrim(p ->> 'comment'), ''), 'pending', 'public', v_expires, v_contact_email, v_contact_phone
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
end $function$;


CREATE OR REPLACE FUNCTION public.admin_create_booking(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  v_phone text := nullif(btrim(p ->> 'phone'), '');
  v_contact_email text;
  v_contact_phone text;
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
  select coalesce(nullif(lower(btrim(p ->> 'email')), ''), lower(c.email)),
         case when nullif(lower(btrim(p ->> 'email')), '') is distinct from lower(c.email)
              then nullif(lower(btrim(p ->> 'email')), '') end,
         case when v_phone is distinct from c.phone then v_phone end
    into v_email, v_contact_email, v_contact_phone
  from public.clients c where c.id = v_client;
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
    accepted_at, confirmed_at, completed_at, confirm_token_hash, expires_at,
    contact_email, contact_phone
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
    case when v_status = 'accepted' then least(now() + make_interval(hours => cfg.confirmation_window_hours), v_starts) end,
    v_contact_email, v_contact_phone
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
end $function$;


CREATE OR REPLACE FUNCTION public.admin_delete_client(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  perform private.assert_admin();
  if exists (select 1 from public.bookings b where b.client_id = p_id and b.status in ('pending', 'accepted', 'confirmed') and b.starts_at > now()) then
    raise exception 'client_has_upcoming_bookings';
  end if;
  update public.bookings set
    address_line = null, postal_code = null, city = null, latitude = null, longitude = null, distance_km = null,
    client_comment = null, internal_note = null, refusal_reason = null, cancel_reason = null,
    contact_email = null, contact_phone = null, anonymized_at = now()
  where client_id = p_id;
  delete from public.email_outbox where booking_id in (select id from public.bookings where client_id = p_id) and status <> 'sending';
  delete from public.clients where id = p_id;
  insert into public.audit_log (actor_user_id, action, target) values ((select auth.uid()), 'clients.erase', p_id::text);
end $function$;


CREATE OR REPLACE FUNCTION public.run_maintenance()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
      select b.id, b.starts_at, coalesce(b.contact_email, c.email) as email
      from public.bookings b
      join public.clients c on c.id = b.client_id
      where b.status = 'confirmed'
        and b.reminder_sent_at is null
        and coalesce(b.contact_email, c.email) is not null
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
      client_comment = null, internal_note = null, refusal_reason = null, cancel_reason = null,
      contact_email = null, contact_phone = null, anonymized_at = now()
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
end $function$;


