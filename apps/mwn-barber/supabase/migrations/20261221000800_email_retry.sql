-- ════════════════════════════════════════════════════════════════════════
-- MWN BARBER — Renvoi d'un e-mail en échec
-- Le lien de confirmation n'est jamais conservé après une tentative définitive (jeton effacé).
-- Réessayer un e-mail « demande acceptée » crée donc un nouveau lien (l'ancien devient invalide)
-- au lieu de remettre en file un message impossible à envoyer.
-- ════════════════════════════════════════════════════════════════════════

create or replace function public.admin_retry_email(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare e public.email_outbox;
begin
  perform private.assert_admin();
  select * into e from public.email_outbox o where o.id = p_id and o.status in ('failed', 'skipped') for update;
  if not found then raise exception 'not_found'; end if;

  if e.template = 'accepted' then
    perform public.admin_resend_confirmation(e.booking_id);
    update public.email_outbox
    set status = 'skipped', last_error = 'Remplacé par un nouvel envoi du lien de confirmation', locked_at = null
    where id = e.id;
    return;
  end if;

  update public.email_outbox
  set status = 'pending', next_attempt_at = now(), max_attempts = greatest(max_attempts, attempts + 3), locked_at = null
  where id = e.id;
end $$;

revoke all on function public.admin_retry_email(uuid) from public, anon;
grant execute on function public.admin_retry_email(uuid) to authenticated;
