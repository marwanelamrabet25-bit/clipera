-- ════════════════════════════════════════════════════════════════════════
-- MWN BARBER — Calendriers connectés : opérations d'administration
-- Le chiffrement des secrets est fait côté serveur (Node) ; la base ne voit jamais un secret en clair.
-- Passer par ces fonctions garde l'auteur de chaque action dans le journal (audit_log).
-- ════════════════════════════════════════════════════════════════════════

-- Ajoute une connexion. p = { provider, label, server_url, username, secret_encrypted, available_calendars,
--                             target_calendar_url, target_calendar_name, busy_calendar_urls, push_enabled, busy_enabled }
create or replace function public.admin_create_calendar_connection(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  perform private.assert_admin();
  if coalesce(p ->> 'secret_encrypted', '') = '' then raise exception 'invalid_input'; end if;
  -- Un seul calendrier Apple (CalDAV) : il porte l'écriture des rendez-vous ; plusieurs créeraient des doublons.
  if (p ->> 'provider') = 'caldav' and exists (select 1 from public.calendar_connections where provider = 'caldav') then
    raise exception 'caldav_exists';
  end if;
  insert into public.calendar_connections (
    provider, label, server_url, username, secret_encrypted, available_calendars,
    target_calendar_url, target_calendar_name, busy_calendar_urls, push_enabled, busy_enabled, status
  ) values (
    (p ->> 'provider')::public.calendar_provider,
    nullif(left(p ->> 'label', 80), ''),
    nullif(p ->> 'server_url', ''),
    nullif(p ->> 'username', ''),
    p ->> 'secret_encrypted',
    coalesce(p -> 'available_calendars', '[]'),
    nullif(p ->> 'target_calendar_url', ''),
    nullif(p ->> 'target_calendar_name', ''),
    coalesce((select array_agg(x) from jsonb_array_elements_text(p -> 'busy_calendar_urls') x), '{}'),
    coalesce((p ->> 'push_enabled')::boolean, (p ->> 'provider') = 'caldav'),
    coalesce((p ->> 'busy_enabled')::boolean, true),
    'pending'
  ) returning id into v_id;
  return v_id;
end $$;

-- Supprime une connexion : ses périodes occupées importées et ses liens d'événements partent avec elle.
create or replace function public.admin_delete_calendar_connection(p_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  delete from public.calendar_connections where id = p_id;
  return found;
end $$;

-- Lien d'abonnement (export ICS) : seule l'empreinte sert à vérifier ; la version chiffrée permet de le réafficher.
create or replace function public.admin_set_ics_feed(p_hash text, p_encrypted text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  if (p_hash is null) <> (p_encrypted is null) then raise exception 'invalid_input'; end if;
  if p_hash is not null and p_hash !~ '^[0-9a-f]{64}$' then raise exception 'invalid_input'; end if;
  update public.settings set ics_feed_token_hash = p_hash, ics_feed_token_encrypted = p_encrypted where id = 1;
end $$;

-- Après un changement de calendrier cible : les rendez-vous confirmés (récents et à venir) sont recopiés.
create or replace function public.admin_flag_calendar_resync() returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform private.assert_admin();
  update public.bookings set calendar_sync_needed = true
  where status in ('confirmed', 'completed') and anonymized_at is null and ends_at > now() - interval '30 days'
    and not calendar_sync_needed;
  get diagnostics n = row_count;
  return n;
end $$;

revoke execute on function public.admin_create_calendar_connection(jsonb) from public, anon;
revoke execute on function public.admin_delete_calendar_connection(uuid) from public, anon;
revoke execute on function public.admin_set_ics_feed(text, text) from public, anon;
revoke execute on function public.admin_flag_calendar_resync() from public, anon;
grant execute on function public.admin_create_calendar_connection(jsonb) to authenticated;
grant execute on function public.admin_delete_calendar_connection(uuid) to authenticated;
grant execute on function public.admin_set_ics_feed(text, text) to authenticated;
grant execute on function public.admin_flag_calendar_resync() to authenticated;
