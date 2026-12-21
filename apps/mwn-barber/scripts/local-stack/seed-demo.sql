-- Données de DÉMONSTRATION pour la base locale uniquement (noms fictifs, domaine example.test).
-- Ne jamais exécuter sur la base de production.
--   psql "$PG/mwn_local" -v admin_email=admin@mwn-barber.test -f scripts/local-stack/seed-demo.sql
\set ON_ERROR_STOP on
begin;
select set_config('mwn.admin', (select id::text from auth.users where email = :'admin_email'), true);
select set_config('request.jwt.claims', json_build_object('sub', current_setting('mwn.admin'), 'role', 'authenticated')::text, true);

delete from public.opening_hours;
insert into public.opening_hours (weekday, start_time, end_time)
select d, t.s, t.e from generate_series(2, 6) d, (values (time '09:00', time '12:30'), (time '14:00', time '19:00')) t(s, e);
update public.settings set salon_address = '12 rue de l''Exemple, 25510 Pierrefontaine-les-Varans', admin_notification_email = 'admin@mwn-barber.test',
  home_service_enabled = true, travel_radius_km = 15, min_notice_minutes = 60 where id = 1;

create temp table seed_day as select (now() at time zone 'Europe/Paris')::date as today;

-- Demandes en ligne (en attente)
select public.create_public_booking(jsonb_build_object(
  'service_id', (select id from public.services limit 1),
  'starts_at', ((select today from seed_day) + d * interval '1 day' + h)::timestamp at time zone 'Europe/Paris',
  'location_type', loc, 'first_name', fn, 'last_name', ln, 'email', em, 'phone', ph, 'comment', cm,
  'address_line', case when loc = 'home' then '3 chemin des Essais' end, 'postal_code', case when loc = 'home' then '25510' end,
  'city', case when loc = 'home' then 'Pierrefontaine-les-Varans' end, 'latitude', null, 'longitude', null, 'distance_km', null))
from (values
  (2, interval '10:00', 'salon', 'Lucas', 'Exemple', 'lucas@example.test', '+33612340001', null),
  (2, interval '15:30', 'home', 'Hugo', 'Démo', 'hugo@example.test', '+33612340002', 'Interphone au nom de Démo.'),
  (4, interval '17:00', 'salon', 'Nathan', 'Fictif', 'nathan@example.test', '+33612340003', null)
) v(d, h, loc, fn, ln, em, ph, cm);

-- Rendez-vous ajoutés manuellement (confirmés), dont aujourd'hui
select public.admin_create_booking(jsonb_build_object(
  'first_name', fn, 'last_name', ln, 'phone', ph, 'email', em,
  'starts_at', ((select today from seed_day) + d * interval '1 day' + h)::timestamp at time zone 'Europe/Paris',
  'service_id', (select id from public.services limit 1), 'location_type', 'salon', 'status', 'confirmed', 'send_email', false, 'force', true))
from (values
  (0, interval '16:00', 'Théo', 'Exemple', '+33612340004', null),
  (0, interval '18:15', 'Jules', 'Test', '+33612340005', 'jules@example.test'),
  (1, interval '09:30', 'Arthur', 'Démo', '+33612340006', null),
  (3, interval '11:00', 'Louis', 'Fictif', '+33612340007', 'louis@example.test')
) v(d, h, fn, ln, ph, em);

-- Période bloquée de démonstration
insert into public.time_blocks (starts_at, ends_at, kind, label)
select ((select today from seed_day) + 2 + time '17:00')::timestamp at time zone 'Europe/Paris',
       ((select today from seed_day) + 2 + time '18:30')::timestamp at time zone 'Europe/Paris', 'block', 'Démo : indisponible';

-- Historique de démonstration : rendez-vous passés marqués terminés (statistiques locales uniquement)
select public.admin_create_booking(jsonb_build_object(
  'first_name', 'Client', 'last_name', 'Démo ' || n, 'phone', '+3361299' || lpad(n::text, 4, '0'),
  'starts_at', (day + h)::timestamp at time zone 'Europe/Paris',
  'service_id', (select id from public.services limit 1), 'location_type', case when n % 6 = 0 then 'home' else 'salon' end,
  'address_line', case when n % 6 = 0 then '3 chemin des Essais' end, 'postal_code', case when n % 6 = 0 then '25510' end,
  'city', case when n % 6 = 0 then 'Pierrefontaine-les-Varans' end,
  'status', 'completed', 'send_email', false, 'force', true))
from (
  select day, h, row_number() over (order by day, h) as n
  from (select ((select today from seed_day) - g)::date as day from generate_series(1, 80) g) days
  cross join lateral (values (interval '10:00', 0), (interval '11:00', 1), (interval '15:00', 2), (interval '16:30', 3)) slot(h, i)
  where extract(isodow from day) between 2 and 6
    and slot.i < (extract(doy from day)::int * 7) % 4
) past;
commit;
