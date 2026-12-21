-- ════════════════════════════════════════════════════════════════════════
-- MWN BARBER — Sécurité : RLS, droits, temps réel
-- Principe : le rôle anonyme n'a accès à rien. Le parcours public passe par
-- le serveur de l'application (clé secrète) qui applique anti-spam et
-- limitations avant d'appeler les fonctions publiques ci-dessus.
-- L'administrateur connecté accède aux tables via RLS (private.is_admin()).
-- ════════════════════════════════════════════════════════════════════════

-- RLS sur toutes les tables exposées.
alter table public.admins enable row level security;
alter table public.settings enable row level security;
alter table public.opening_hours enable row level security;
alter table public.time_blocks enable row level security;
alter table public.services enable row level security;
alter table public.promotions enable row level security;
alter table public.clients enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_events enable row level security;
alter table public.email_outbox enable row level security;
alter table public.email_attempts enable row level security;
alter table public.notifications enable row level security;
alter table public.calendar_connections enable row level security;
alter table public.calendar_event_links enable row level security;
alter table public.external_busy enable row level security;
alter table public.audit_log enable row level security;

-- Supabase accorde par défaut tous les droits aux rôles anon/authenticated : on les retire.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;

grant usage on schema private to authenticated, service_role;
grant execute on function private.is_admin() to authenticated, service_role;
grant all on all tables in schema private to service_role;

-- L'administrateur lit sa propre ligne (vérification de session).
grant select on public.admins to authenticated;
create policy admins_self_read on public.admins for select to authenticated
  using (user_id = (select auth.uid()));

-- Tables gérées directement par l'administrateur (droits par colonne sur les paramètres : voir plus bas).
create policy settings_admin on public.settings for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

grant select, insert, update, delete on public.opening_hours, public.time_blocks, public.services, public.promotions to authenticated;
create policy opening_hours_admin on public.opening_hours for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy time_blocks_admin on public.time_blocks for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy services_admin on public.services for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy promotions_admin on public.promotions for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

grant select, insert, update on public.clients to authenticated;
create policy clients_admin on public.clients for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Réservations : lecture seule en direct, toute modification passe par les fonctions admin_*.
grant select on public.bookings, public.booking_events, public.email_outbox, public.email_attempts, public.audit_log to authenticated;
create policy bookings_admin_read on public.bookings for select to authenticated using ((select private.is_admin()));
create policy booking_events_admin_read on public.booking_events for select to authenticated using ((select private.is_admin()));
create policy email_outbox_admin_read on public.email_outbox for select to authenticated using ((select private.is_admin()));
create policy email_attempts_admin_read on public.email_attempts for select to authenticated using ((select private.is_admin()));
create policy audit_log_admin_read on public.audit_log for select to authenticated using ((select private.is_admin()));

grant select, update on public.notifications to authenticated;
create policy notifications_admin on public.notifications for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Calendriers : le secret chiffré n'est jamais lisible depuis le navigateur.
grant select (id, provider, label, server_url, username, target_calendar_url, target_calendar_name, busy_calendar_urls,
              push_enabled, busy_enabled, status, last_sync_at, last_success_at, last_error, created_at, updated_at)
  on public.calendar_connections to authenticated;
grant update (label, target_calendar_url, target_calendar_name, busy_calendar_urls, push_enabled, busy_enabled)
  on public.calendar_connections to authenticated;
create policy calendar_connections_admin on public.calendar_connections for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
grant select on public.calendar_event_links, public.external_busy to authenticated;
create policy calendar_event_links_admin on public.calendar_event_links for select to authenticated using ((select private.is_admin()));
create policy external_busy_admin on public.external_busy for select to authenticated using ((select private.is_admin()));

-- Colonnes de paramètres sensibles masquées au navigateur.
grant select (id, business_name, admin_display_name, admin_notification_email, public_location_label, salon_address,
              base_latitude, base_longitude, timezone, booking_enabled, slot_interval_minutes, buffer_minutes,
              min_notice_minutes, max_advance_days, pending_hold_hours, confirmation_window_hours,
              client_cancel_cutoff_hours, max_active_requests_per_contact, home_service_enabled, travel_radius_km,
              travel_accepted_cities, travel_fee_cents, travel_minutes, request_receipt_enabled, reminders_enabled,
              reminder_hours_before, ics_feed_include_accepted, retention_months, updated_at)
  on public.settings to authenticated;
grant update (business_name, admin_display_name, admin_notification_email, public_location_label, salon_address,
              base_latitude, base_longitude, booking_enabled, slot_interval_minutes, buffer_minutes,
              min_notice_minutes, max_advance_days, pending_hold_hours, confirmation_window_hours,
              client_cancel_cutoff_hours, max_active_requests_per_contact, home_service_enabled, travel_radius_km,
              travel_accepted_cities, travel_fee_cents, travel_minutes, request_receipt_enabled, reminders_enabled,
              reminder_hours_before, ics_feed_include_accepted, retention_months)
  on public.settings to authenticated;

-- Fonctions d'administration : ouvertes aux utilisateurs connectés, qui doivent être administrateurs (vérifié dedans).
grant execute on function public.admin_accept_booking(uuid, boolean) to authenticated;
grant execute on function public.admin_resend_confirmation(uuid) to authenticated;
grant execute on function public.admin_refuse_booking(uuid, text, boolean) to authenticated;
grant execute on function public.admin_cancel_booking(uuid, text, boolean) to authenticated;
grant execute on function public.admin_complete_booking(uuid) to authenticated;
grant execute on function public.admin_reopen_booking(uuid) to authenticated;
grant execute on function public.admin_update_booking(uuid, jsonb, boolean, boolean) to authenticated;
grant execute on function public.admin_create_booking(jsonb) to authenticated;
grant execute on function public.admin_link_booking_client(uuid, uuid) to authenticated;
grant execute on function public.admin_merge_clients(uuid, uuid) to authenticated;
grant execute on function public.admin_delete_client(uuid) to authenticated;
grant execute on function public.admin_retry_email(uuid) to authenticated;
grant execute on function public.admin_stats(timestamptz, timestamptz, text) to authenticated;

-- Fonctions du serveur uniquement (clé secrète).
grant execute on function public.create_public_booking(jsonb) to service_role;
grant execute on function public.confirm_booking(text) to service_role;
grant execute on function public.client_cancel_booking(uuid) to service_role;
grant execute on function public.busy_ranges(timestamptz, timestamptz) to service_role;
grant execute on function public.check_rate_limit(text, int, int) to service_role;
grant execute on function public.run_maintenance() to service_role;
grant execute on function public.claim_emails(int) to service_role;

-- Les futures fonctions ne seront pas exécutables par défaut.
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- Temps réel : nouvelles notifications et réservations poussées au tableau de bord.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.notifications, public.bookings;
  end if;
end $$;
