-- ════════════════════════════════════════════════════════════════════════
-- MWN BARBER — Synchronisation des agendas externes
-- ════════════════════════════════════════════════════════════════════════

-- Liste des calendriers découverts lors de la connexion (nom, adresse, couleur) : aucun événement.
alter table public.calendar_connections add column available_calendars jsonb not null default '[]';
grant select (available_calendars) on public.calendar_connections to authenticated;

-- Remplace d'un bloc les périodes occupées d'une connexion (aucun titre ni détail n'est transmis).
create or replace function public.replace_external_busy(p_connection uuid, p_ranges jsonb, p_from timestamptz, p_to timestamptz)
returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  delete from public.external_busy e
  where e.connection_id = p_connection and e.ends_at > p_from and e.starts_at < p_to;
  insert into public.external_busy (connection_id, starts_at, ends_at)
  select p_connection, (r ->> 'start')::timestamptz, (r ->> 'end')::timestamptz
  from jsonb_array_elements(coalesce(p_ranges, '[]')) r
  where (r ->> 'end')::timestamptz > (r ->> 'start')::timestamptz;
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.replace_external_busy(uuid, jsonb, timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.replace_external_busy(uuid, jsonb, timestamptz, timestamptz) to service_role;

-- Marque une réservation comme synchronisée, sauf si elle a changé entre-temps.
create or replace function public.mark_calendar_synced(p_booking uuid, p_seen_updated_at timestamptz)
returns boolean language sql security definer set search_path = '' as $$
  with u as (
    update public.bookings set calendar_sync_needed = false
    where id = p_booking and updated_at = p_seen_updated_at
    returning 1
  )
  select exists (select 1 from u);
$$;
revoke execute on function public.mark_calendar_synced(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.mark_calendar_synced(uuid, timestamptz) to service_role;
