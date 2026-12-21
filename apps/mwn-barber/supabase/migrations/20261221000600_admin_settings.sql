-- ════════════════════════════════════════════════════════════════════════
-- MWN BARBER — Réglages d'administration (opérations atomiques)
-- ════════════════════════════════════════════════════════════════════════

-- Remplace d'un bloc les horaires d'ouverture de la semaine.
-- p = [{ "weekday": 2, "start": "09:00", "end": "12:30" }, …] ; une pause = deux plages.
create or replace function public.admin_set_opening_hours(p jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform private.assert_admin();
  if jsonb_typeof(p) <> 'array' then raise exception 'invalid_hours'; end if;
  -- Plages qui se chevauchent le même jour : refusées.
  if exists (
    select 1
    from jsonb_array_elements(p) with ordinality a(v, i), jsonb_array_elements(p) with ordinality b(v, i)
    where a.i < b.i and (a.v ->> 'weekday') = (b.v ->> 'weekday')
      and (a.v ->> 'start')::time < (b.v ->> 'end')::time and (b.v ->> 'start')::time < (a.v ->> 'end')::time
  ) then raise exception 'overlapping_hours'; end if;
  delete from public.opening_hours where true;
  insert into public.opening_hours (weekday, start_time, end_time)
  select (r ->> 'weekday')::smallint, (r ->> 'start')::time, (r ->> 'end')::time from jsonb_array_elements(p) r;
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.admin_set_opening_hours(jsonb) from public, anon;
grant execute on function public.admin_set_opening_hours(jsonb) to authenticated;

-- Rendez-vous actifs qui tombent dans une période (avertissement avant de bloquer).
create or replace function public.admin_bookings_in_range(p_from timestamptz, p_to timestamptz) returns int
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  return (
    select count(*)::int from public.bookings b
    where b.status in ('pending', 'accepted', 'confirmed')
      and tstzrange(b.starts_at, b.ends_at, '[)') && tstzrange(p_from, p_to, '[)')
  );
end $$;
revoke execute on function public.admin_bookings_in_range(timestamptz, timestamptz) from public, anon;
grant execute on function public.admin_bookings_in_range(timestamptz, timestamptz) to authenticated;

-- Statistiques : ajoute les annulations et le chiffre prévu (rendez-vous confirmés, pas encore terminés).
-- « Terminés » et « confirmés » restent strictement séparés.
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
    'manual', (select count(*) from public.bookings b where b.source = 'manual' and b.created_at >= p_from and b.created_at < p_to),
    'refused', (select count(*) from public.bookings b where b.status = 'refused' and b.refused_at >= p_from and b.refused_at < p_to),
    'cancelled', (select count(*) from public.bookings b where b.status = 'cancelled' and b.cancelled_at >= p_from and b.cancelled_at < p_to),
    'expired', (select count(*) from public.bookings b where b.status = 'expired' and b.expired_at >= p_from and b.expired_at < p_to),
    'new_clients', (select count(*) from public.clients c where c.created_at >= p_from and c.created_at < p_to),
    'revenue_cents', (select coalesce(sum(b.price_cents + b.travel_fee_cents), 0) from public.bookings b
                      where b.status = 'completed' and b.starts_at >= p_from and b.starts_at < p_to),
    'expected_cents', (select coalesce(sum(b.price_cents + b.travel_fee_cents), 0) from public.bookings b
                       where b.status = 'confirmed' and b.starts_at >= p_from and b.starts_at < p_to),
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
