-- ════════════════════════════════════════════════════════════════════════════
-- Inscriptions fermées au niveau de la base.
-- Un compte Supabase Auth ne peut être créé que pour une adresse déjà présente dans
-- private.allowed_emails : une inscription publique (API signup) échoue même si l'option
-- « Allow new users to sign up » est restée active dans le tableau de bord.
-- Pour ajouter un utilisateur : insérer d'abord son adresse dans private.allowed_emails.
-- ════════════════════════════════════════════════════════════════════════════

create or replace function private.guard_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.email is null or not exists (select 1 from private.allowed_emails a where a.email = lower(new.email)) then
    raise exception 'signup_closed: address not allowed' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function private.guard_new_user() from public;

drop trigger if exists guard_new_user on auth.users;
create trigger guard_new_user
  before insert on auth.users
  for each row execute function private.guard_new_user();
