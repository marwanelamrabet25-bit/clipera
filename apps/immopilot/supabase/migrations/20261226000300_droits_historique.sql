-- IMMOPILOT — 3/5 : RLS métier, historique automatique (timeline), journal d'audit, création des espaces de travail.

-- ───────────── RLS ─────────────
do $$
declare t text;
begin
  foreach t in array array['property_statuses','pipeline_stages','document_requirements','automation_rules','contacts','contact_roles','buyer_criteria',
    'properties','property_photos','estimations','mandate_counters','mandates','transactions','transaction_parties','appointments','visits','visit_reports',
    'tasks','documents','communications','message_templates','marketing_contents','objectives','notifications','alert_dismissals',
    'ai_conversations','ai_messages','ai_action_proposals','activity_logs','audit_logs'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;

  -- Lecture : tous les membres de l'organisation.
  foreach t in array array['property_statuses','pipeline_stages','document_requirements','automation_rules','contacts','contact_roles','buyer_criteria',
    'properties','property_photos','estimations','mandates','transactions','transaction_parties','appointments','visits','visit_reports',
    'tasks','communications','message_templates','marketing_contents','objectives'] loop
    execute format('create policy lecture on public.%I for select to authenticated using (organization_id in (select private.orgs_with(''membre'')))', t);
  end loop;

  -- Configuration : direction uniquement.
  foreach t in array array['property_statuses','pipeline_stages','document_requirements','automation_rules','objectives'] loop
    execute format('create policy ajout on public.%I for insert to authenticated with check (organization_id in (select private.orgs_with(''gestion'')))', t);
    execute format('create policy modif on public.%I for update to authenticated using (organization_id in (select private.orgs_with(''gestion''))) with check (organization_id in (select private.orgs_with(''gestion'')))', t);
    execute format('create policy suppr on public.%I for delete to authenticated using (organization_id in (select private.orgs_with(''gestion'')))', t);
  end loop;

  -- Travail quotidien : tous les membres, assistants compris.
  foreach t in array array['contacts','contact_roles','buyer_criteria','appointments','tasks','communications','visit_reports','message_templates','marketing_contents'] loop
    execute format('create policy ajout on public.%I for insert to authenticated with check (organization_id in (select private.orgs_with(''membre'')))', t);
    execute format('create policy modif on public.%I for update to authenticated using (organization_id in (select private.orgs_with(''membre''))) with check (organization_id in (select private.orgs_with(''membre'')))', t);
  end loop;

  -- Cœur commercial : pas les assistants.
  foreach t in array array['properties','property_photos','estimations','mandates','transactions','transaction_parties'] loop
    execute format('create policy ajout on public.%I for insert to authenticated with check (organization_id in (select private.orgs_with(''metier'')))', t);
    execute format('create policy modif on public.%I for update to authenticated using (organization_id in (select private.orgs_with(''metier''))) with check (organization_id in (select private.orgs_with(''metier'')))', t);
  end loop;

  -- Sous-éléments d'une fiche : suppression par quiconque peut modifier la fiche.
  foreach t in array array['contact_roles','buyer_criteria','message_templates'] loop
    execute format('create policy suppr on public.%I for delete to authenticated using (organization_id in (select private.orgs_with(''membre'')))', t);
  end loop;
  foreach t in array array['property_photos','transaction_parties'] loop
    execute format('create policy suppr on public.%I for delete to authenticated using (organization_id in (select private.orgs_with(''metier'')))', t);
  end loop;

  -- Suppression d'une fiche : la direction, ou l'auteur de la fiche.
  foreach t in array array['contacts','properties','estimations','mandates','transactions'] loop
    execute format('create policy suppr on public.%I for delete to authenticated using (organization_id in (select private.orgs_with(''gestion'')) or (created_by = (select auth.uid()) and organization_id in (select private.orgs_with(''metier''))))', t);
  end loop;
  foreach t in array array['appointments','tasks','communications','marketing_contents'] loop
    execute format('create policy suppr on public.%I for delete to authenticated using (organization_id in (select private.orgs_with(''gestion'')) or (created_by = (select auth.uid()) and organization_id in (select private.orgs_with(''membre''))))', t);
  end loop;
end $$;

create policy modif on public.visits for update to authenticated
  using (organization_id in (select private.orgs_with('membre'))) with check (organization_id in (select private.orgs_with('membre')));

-- Documents : les documents « restreints » ne sont visibles que de la direction et de leur auteur.
create policy lecture on public.documents for select to authenticated using (
  (visibility = 'organisation' and organization_id in (select private.orgs_with('membre')))
  or organization_id in (select private.orgs_with('gestion'))
  or (uploaded_by = (select auth.uid()) and organization_id in (select private.orgs_with('membre'))));
create policy ajout on public.documents for insert to authenticated
  with check (organization_id in (select private.orgs_with('membre')) and uploaded_by = (select auth.uid()));
create policy modif on public.documents for update to authenticated
  using (organization_id in (select private.orgs_with('gestion')) or (uploaded_by = (select auth.uid()) and organization_id in (select private.orgs_with('membre'))))
  with check (organization_id in (select private.orgs_with('membre')));
create policy suppr on public.documents for delete to authenticated
  using (organization_id in (select private.orgs_with('gestion')) or (uploaded_by = (select auth.uid()) and organization_id in (select private.orgs_with('membre'))));

-- Données strictement personnelles.
create policy lecture on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy modif on public.notifications for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy suppr on public.notifications for delete to authenticated using (user_id = (select auth.uid()));
create policy perso on public.alert_dismissals for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and organization_id in (select private.orgs_with('membre')));
create policy perso on public.ai_conversations for all to authenticated
  using (user_id = (select auth.uid()) and organization_id in (select private.orgs_with('membre')))
  with check (user_id = (select auth.uid()) and organization_id in (select private.orgs_with('membre')));
create policy lecture on public.ai_messages for select to authenticated using (conversation_id in (select id from public.ai_conversations));
create policy ajout on public.ai_messages for insert to authenticated with check (conversation_id in (select id from public.ai_conversations));
create policy modif on public.ai_messages for update to authenticated
  using (conversation_id in (select id from public.ai_conversations)) with check (conversation_id in (select id from public.ai_conversations));
create policy perso on public.ai_action_proposals for all to authenticated
  using (user_id = (select auth.uid()) and conversation_id in (select id from public.ai_conversations))
  with check (user_id = (select auth.uid()) and conversation_id in (select id from public.ai_conversations));

-- Journaux : écrits par la base uniquement, jamais modifiables.
create policy lecture on public.activity_logs for select to authenticated using (organization_id in (select private.orgs_with('membre')));
create policy lecture on public.audit_logs for select to authenticated using (organization_id in (select private.orgs_with('admin')));

-- ───────────── Historique automatique ─────────────
create or replace function private.log_activity(org uuid, k text, s text, contact uuid default null, property uuid default null,
  transaction uuid default null, mandate uuid default null, visit uuid default null, d jsonb default '{}'::jsonb, at timestamptz default null) returns void
language sql security definer set search_path = ''
as $$
  insert into public.activity_logs(organization_id, actor_id, kind, summary, contact_id, property_id, transaction_id, mandate_id, visit_id, details, occurred_at)
  values (org, (select id from public.profiles where id = auth.uid()), k, s, contact, property, transaction, mandate, visit, d, coalesce(at, clock_timestamp()))
$$;

create or replace function private.audit(org uuid, a text, etype text, eid uuid, d jsonb default '{}'::jsonb) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  -- Pendant la suppression complète d'une organisation, il n'y a plus de journal où écrire.
  if exists (select 1 from public.organizations where id = org) then
    insert into public.audit_logs(organization_id, actor_id, action, entity_type, entity_id, details) values (org, auth.uid(), a, etype, eid, d);
  end if;
end $$;

create or replace function private.log_contact() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then perform private.log_activity(new.organization_id, 'contact', 'Fiche client créée', new.id);
  elsif tg_op = 'DELETE' then perform private.audit(old.organization_id, 'contact.suppression', 'contact', old.id); return null;
  else
    if new.anonymized_at is not null then return null; end if;
    if new.status is distinct from old.status then
      perform private.log_activity(new.organization_id, 'contact', 'Statut du client : ' || replace(new.status, '_', ' '), new.id); end if;
    if new.assigned_to is distinct from old.assigned_to and new.assigned_to is not null then
      perform private.log_activity(new.organization_id, 'contact', 'Client confié à ' || (select btrim(first_name || ' ' || last_name) from public.profiles where id = new.assigned_to), new.id); end if;
    if new.contact_preference is distinct from old.contact_preference and new.contact_preference is not null then
      perform private.log_activity(new.organization_id, 'contact', 'Préférence de contact : ' || new.contact_preference, new.id); end if;
    if (new.archived_at is null) <> (old.archived_at is null) then
      perform private.log_activity(new.organization_id, 'contact', case when new.archived_at is null then 'Fiche client réactivée' else 'Fiche client archivée' end, new.id); end if;
  end if;
  return null;
end $$;
create trigger journal after insert or update or delete on public.contacts for each row execute function private.log_contact();

create or replace function private.log_property() returns trigger language plpgsql security definer set search_path = '' as $$
declare cat text;
begin
  if tg_op = 'INSERT' then
    perform private.log_activity(new.organization_id, 'bien', 'Bien ajouté au portefeuille', new.owner_id, new.id);
  elsif tg_op = 'DELETE' then
    perform private.audit(old.organization_id, 'bien.suppression', 'bien', old.id, jsonb_build_object('reference', old.reference)); return null;
  else
    if new.price is distinct from old.price then
      perform private.log_activity(new.organization_id, 'prix', 'Prix modifié : ' || coalesce(private.eur(old.price), 'non renseigné') || ' → ' || coalesce(private.eur(new.price), 'non renseigné'),
        new.owner_id, new.id, d => jsonb_build_object('avant', old.price, 'apres', new.price));
      perform private.audit(new.organization_id, 'bien.prix', 'bien', new.id, jsonb_build_object('avant', old.price, 'apres', new.price));
    end if;
    if new.status_id is distinct from old.status_id then
      perform private.log_activity(new.organization_id, 'bien', 'Statut du bien : ' || (select label from public.property_statuses where id = new.status_id), new.owner_id, new.id); end if;
    if (new.archived_at is null) <> (old.archived_at is null) then
      perform private.log_activity(new.organization_id, 'bien', case when new.archived_at is null then 'Bien réactivé' else 'Bien archivé' end, new.owner_id, new.id); end if;
  end if;
  return null;
end $$;
create trigger journal after insert or update or delete on public.properties for each row execute function private.log_property();

create or replace function private.stamp_listing() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.listed_at is null and exists (select 1 from public.property_statuses s where s.id = new.status_id and s.category = 'marche') then
    new.listed_at := (now() at time zone 'Europe/Paris')::date;
  end if;
  return new;
end $$;
create trigger stamp_listing before insert or update on public.properties for each row execute function private.stamp_listing();

create or replace function private.log_estimation() returns trigger language plpgsql security definer set search_path = '' as $$
declare o uuid := (select owner_id from public.properties where id = new.property_id);
begin
  if tg_op = 'INSERT' then perform private.log_activity(new.organization_id, 'estimation', 'Estimation préparée', o, new.property_id);
  elsif new.status is distinct from old.status and new.status = 'validee' then
    perform private.log_activity(new.organization_id, 'estimation', 'Estimation validée : ' || private.eur(new.price_advised), o, new.property_id);
  elsif new.status is distinct from old.status and new.status = 'remise' then
    perform private.log_activity(new.organization_id, 'estimation', 'Estimation remise au propriétaire', o, new.property_id); end if;
  return null;
end $$;
create trigger journal after insert or update on public.estimations for each row execute function private.log_estimation();

create or replace function private.log_mandate() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    if new.status = 'brouillon' then perform private.log_activity(new.organization_id, 'mandat', 'Mandat préparé (brouillon)', new.contact_id, new.property_id, mandate => new.id);
    elsif new.status = 'actif' then
      perform private.log_activity(new.organization_id, 'mandat', 'Mandat n° ' || new.number || ' inscrit au registre', new.contact_id, new.property_id, mandate => new.id);
      perform private.audit(new.organization_id, 'mandat.inscription', 'mandat', new.id, jsonb_build_object('numero', new.number));
    else
      perform private.log_activity(new.organization_id, 'mandat', 'Mandat n° ' || new.number || case new.status when 'vendu' then ' clôturé : bien vendu' else ' résilié' end, new.contact_id, new.property_id, mandate => new.id);
      perform private.audit(new.organization_id, 'mandat.cloture', 'mandat', new.id, jsonb_build_object('numero', new.number, 'statut', new.status));
    end if;
  elsif new.ends_at is distinct from old.ends_at and new.status = 'actif' then
    perform private.log_activity(new.organization_id, 'mandat', 'Échéance du mandat n° ' || new.number || ' portée au ' || to_char(new.ends_at, 'DD/MM/YYYY'), new.contact_id, new.property_id, mandate => new.id);
    perform private.audit(new.organization_id, 'mandat.echeance', 'mandat', new.id, jsonb_build_object('avant', old.ends_at, 'apres', new.ends_at));
  end if;
  return null;
end $$;
create trigger journal after insert or update on public.mandates for each row execute function private.log_mandate();

create or replace function private.log_transaction() returns trigger language plpgsql security definer set search_path = '' as $$
declare s text;
begin
  if tg_op = 'DELETE' then perform private.audit(old.organization_id, 'transaction.suppression', 'transaction', old.id, jsonb_build_object('titre', old.title)); return null; end if;
  select label into s from public.pipeline_stages where id = new.stage_id;
  if tg_op = 'INSERT' then perform private.log_activity(new.organization_id, 'transaction', 'Dossier ouvert à l’étape « ' || s || ' »', null, new.property_id, new.id);
  else
    if new.stage_id is distinct from old.stage_id then
      perform private.log_activity(new.organization_id, 'transaction', 'Dossier passé à « ' || s || ' »', null, new.property_id, new.id); end if;
    if new.offer_amount is distinct from old.offer_amount and new.offer_amount is not null then
      perform private.log_activity(new.organization_id, 'transaction', 'Offre enregistrée : ' || private.eur(new.offer_amount), null, new.property_id, new.id); end if;
  end if;
  return null;
end $$;
create trigger journal after insert or update or delete on public.transactions for each row execute function private.log_transaction();

create or replace function private.fr_datetime(t timestamptz) returns text language sql stable set search_path = '' as $$
  select to_char(t at time zone 'Europe/Paris', 'DD/MM/YYYY "à" HH24"h"MI') $$;

create or replace function private.appointment_label(t text) returns text language sql immutable set search_path = '' as $$
  select case t when 'visite' then 'Visite' when 'estimation' then 'Rendez-vous d’estimation' when 'rdv_vendeur' then 'Rendez-vous vendeur'
    when 'rdv_acheteur' then 'Rendez-vous acheteur' when 'appel' then 'Appel' when 'reunion' then 'Réunion' when 'signature' then 'Signature' else 'Rendez-vous' end $$;

create or replace function private.notify(org uuid, target uuid, t text, ttl text, b text, l text, k text) returns void
language sql security definer set search_path = '' as $$
  insert into public.notifications(organization_id, user_id, type, title, body, link, dedupe_key) values (org, target, t, ttl, b, l, k)
  on conflict (user_id, dedupe_key) do nothing $$;

create or replace function private.log_appointment() returns trigger language plpgsql security definer set search_path = '' as $$
declare lbl text := private.appointment_label(new.type); v uuid := (select id from public.visits where appointment_id = new.id);
begin
  if tg_op = 'INSERT' then
    perform private.log_activity(new.organization_id, case when new.type = 'visite' then 'visite' else 'rendez_vous' end,
      lbl || ' — ' || private.fr_datetime(new.starts_at) || case when new.type = 'visite' then '' else ' : ' || new.title end,
      new.contact_id, new.property_id, new.transaction_id, visit => v);
  elsif new.status = 'annule' and old.status <> 'annule' then
    perform private.log_activity(new.organization_id, 'rendez_vous', lbl || ' du ' || private.fr_datetime(new.starts_at) || ' : annulation', new.contact_id, new.property_id, new.transaction_id, visit => v);
  elsif new.starts_at is distinct from old.starts_at then
    perform private.log_activity(new.organization_id, 'rendez_vous', lbl || ' : nouvel horaire, ' || private.fr_datetime(new.starts_at), new.contact_id, new.property_id, new.transaction_id, visit => v);
  end if;
  if new.assigned_to is not null and new.assigned_to is distinct from auth.uid() and new.status <> 'annule' and auth.uid() is not null
     and (tg_op = 'INSERT' or new.assigned_to is distinct from old.assigned_to or new.starts_at is distinct from old.starts_at) then
    perform private.notify(new.organization_id, new.assigned_to, 'agenda', new.title, private.fr_datetime(new.starts_at), '/agenda?date=' || to_char(new.starts_at at time zone 'Europe/Paris', 'YYYY-MM-DD'),
      'rdv:' || new.id || ':' || extract(epoch from new.starts_at));
  end if;
  return null;
end $$;
create trigger journal after insert or update on public.appointments for each row execute function private.log_appointment();

create or replace function private.log_visit_report() returns trigger language plpgsql security definer set search_path = '' as $$
declare v public.visits;
begin
  select * into v from public.visits where id = new.visit_id;
  perform private.log_activity(new.organization_id, 'compte_rendu',
    'Compte rendu de visite' || case new.interest when 'fort' then ' — intérêt fort' when 'moyen' then ' — intérêt moyen' when 'faible' then ' — intérêt faible' when 'aucun' then ' — pas d’intérêt' else '' end,
    v.contact_id, v.property_id, visit => v.id,
    d => jsonb_build_object('positifs', new.positives, 'negatifs', new.negatives, 'commentaires', new.comments, 'suite', new.next_action));
  if v.contact_id is not null then
    update public.contacts set last_contact_at = greatest(coalesce(last_contact_at, v.scheduled_at), v.scheduled_at) where id = v.contact_id and v.scheduled_at <= now(); end if;
  return null;
end $$;
create trigger journal after insert on public.visit_reports for each row execute function private.log_visit_report();

create or replace function private.log_task() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.status = 'terminee' and old.status <> 'terminee' then
    perform private.log_activity(new.organization_id, 'tache', 'Tâche terminée : ' || new.title, new.contact_id, new.property_id, new.transaction_id, new.mandate_id);
    if new.contact_id is not null and new.kind in ('relance','appel','email') then
      update public.contacts set last_contact_at = now() where id = new.contact_id; end if;
  elsif tg_op = 'INSERT' and new.status = 'a_faire' and (new.contact_id is not null or new.property_id is not null or new.transaction_id is not null) then
    perform private.log_activity(new.organization_id, 'tache', 'À faire' || coalesce(' le ' || to_char(new.due_date, 'DD/MM/YYYY'), '') || ' : ' || new.title, new.contact_id, new.property_id, new.transaction_id, new.mandate_id);
  end if;
  if new.assigned_to is not null and auth.uid() is not null and new.assigned_to <> auth.uid() and new.status = 'a_faire'
     and (tg_op = 'INSERT' or new.assigned_to is distinct from old.assigned_to) then
    perform private.notify(new.organization_id, new.assigned_to, 'tache', 'Nouvelle tâche : ' || new.title,
      (select btrim(first_name || ' ' || last_name) || ' vous l’a confiée' from public.profiles where id = auth.uid()), '/taches', 'tache:' || new.id || ':' || new.assigned_to);
  end if;
  return null;
end $$;
create trigger journal after insert or update on public.tasks for each row execute function private.log_task();

create or replace function private.log_document() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then perform private.audit(old.organization_id, 'document.suppression', 'document', old.id, jsonb_build_object('nom', old.name)); return null; end if;
  if new.visibility = 'organisation' then
    perform private.log_activity(new.organization_id, 'document', 'Document ajouté : ' || new.name, new.contact_id, new.property_id, new.transaction_id, new.mandate_id); end if;
  return null;
end $$;
create trigger journal after insert or delete on public.documents for each row execute function private.log_document();

create or replace function private.log_communication() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.log_activity(new.organization_id, case when new.channel = 'note' then 'note' else 'echange' end,
    case new.channel when 'note' then 'Note' when 'appel' then case new.direction when 'entrant' then 'Appel reçu' else 'Appel passé' end
      when 'email' then case new.direction when 'entrant' then 'Email reçu' else 'Email envoyé' end
      when 'sms' then case new.direction when 'entrant' then 'SMS reçu' else 'SMS envoyé' end else 'Courrier' end
      || coalesce(' : ' || nullif(btrim(new.subject), ''), ''),
    new.contact_id, new.property_id, d => jsonb_strip_nulls(jsonb_build_object('texte', new.body)), at => new.occurred_at);
  if new.channel <> 'note' then
    update public.contacts set last_contact_at = greatest(coalesce(last_contact_at, new.occurred_at), new.occurred_at) where id = new.contact_id; end if;
  return null;
end $$;
create trigger journal after insert on public.communications for each row execute function private.log_communication();

create or replace function private.log_member() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then perform private.audit(new.organization_id, 'membre.arrivee', 'membre', new.user_id, jsonb_build_object('role', new.role));
  elsif tg_op = 'DELETE' then
    update public.profiles set active_organization_id = null where id = old.user_id and active_organization_id = old.organization_id;
    perform private.audit(old.organization_id, 'membre.depart', 'membre', old.user_id);
  elsif new.role <> old.role then perform private.audit(new.organization_id, 'membre.role', 'membre', new.user_id, jsonb_build_object('avant', old.role, 'apres', new.role)); end if;
  return null;
end $$;
create trigger journal after insert or update or delete on public.organization_members for each row execute function private.log_member();

-- Exports : consignés par l'application juste avant l'envoi du fichier.
create or replace function public.log_export(p_org uuid, p_what text, p_count int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_cap(p_org, 'membre') then raise exception 'forbidden' using errcode = '42501'; end if;
  perform private.audit(p_org, 'export', left(p_what, 40), null, jsonb_build_object('lignes', p_count));
end $$;

-- ───────────── Création d'un espace de travail ─────────────
create or replace function private.seed_organization(org uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.property_statuses(organization_id, label, category, position) values
    (org,'Nouveau','amont',1),(org,'À estimer','amont',2),(org,'Estimé','amont',3),(org,'Mandat à signer','amont',4),
    (org,'Commercialisation','marche',5),(org,'Sous offre','engage',6),(org,'Compromis','engage',7),(org,'Vendu','clos',8),(org,'Retiré','clos',9);
  insert into public.pipeline_stages(organization_id, label, kind, position) values
    (org,'Prospect','ouvert',1),(org,'Estimation','ouvert',2),(org,'Mandat','ouvert',3),(org,'Commercialisation','ouvert',4),(org,'Offre','ouvert',5),
    (org,'Négociation','ouvert',6),(org,'Compromis','ouvert',7),(org,'Conditions suspensives','ouvert',8),(org,'Signature','ouvert',9),
    (org,'Vente définitive','gagne',10),(org,'Sans suite','perdu',11);
  insert into public.document_requirements(organization_id, entity_type, category, label, position) values
    (org,'mandat','mandat_signe','Mandat signé',1),(org,'mandat','piece_identite','Pièce d’identité du mandant',2),(org,'mandat','titre_propriete','Titre de propriété',3),
    (org,'mandat','dpe','Diagnostic de performance énergétique',4),(org,'mandat','taxe_fonciere','Taxe foncière',5),
    (org,'transaction','offre_signee','Offre d’achat signée',1),(org,'transaction','diagnostics','Dossier de diagnostics techniques',2),
    (org,'transaction','compromis','Compromis ou promesse signé',3),(org,'transaction','financement','Attestation de financement',4);
  insert into public.automation_rules(organization_id, rule, threshold, priority) values
    (org,'visite_sans_compte_rendu',2,3),(org,'client_sans_reponse',14,2),(org,'tache_en_retard',0,3),(org,'mandat_echeance',30,3),
    (org,'dossier_sans_action',0,2),(org,'dossier_stagnant',30,1),(org,'document_manquant',0,1),(org,'acheteur_correspondant',14,2);
  insert into public.message_templates(organization_id, name, subject, body) values
    (org,'Relance après visite','Votre visite : {{bien}}',E'Bonjour {{civilite}} {{nom}},\n\nVous avez visité récemment le bien suivant : {{bien}}.\nSouhaitez-vous que nous en reparlions, ou organiser une seconde visite ?\n\nBien cordialement,\n{{agent}}'),
    (org,'Point vendeur','Point sur la vente : {{bien}}',E'Bonjour {{civilite}} {{nom}},\n\nJe vous propose de faire un point sur la commercialisation de votre bien ({{bien}}).\nQuel moment vous conviendrait cette semaine ?\n\nBien cordialement,\n{{agent}}'),
    (org,'Demande de document','Document à transmettre',E'Bonjour {{civilite}} {{nom}},\n\nPour compléter votre dossier, il me manque un document. Pourriez-vous me le transmettre en réponse à ce message ?\n\nBien cordialement,\n{{agent}}');
end $$;

create or replace function private.new_organization(uid uuid, org_name text, personal boolean) returns uuid
language plpgsql security definer set search_path = '' as $$
declare org uuid;
begin
  insert into public.organizations(name, is_personal, created_by) values (org_name, personal, uid) returning id into org;
  insert into public.organization_members(organization_id, user_id, role) values (org, uid, 'proprietaire');
  perform private.seed_organization(org);
  update public.profiles set active_organization_id = org where id = uid;
  return org;
end $$;

create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare f text := left(btrim(coalesce(new.raw_user_meta_data->>'first_name', '')), 80); l text := left(btrim(coalesce(new.raw_user_meta_data->>'last_name', '')), 80);
begin
  insert into public.profiles(id, first_name, last_name, email) values (new.id, f, l, lower(coalesce(new.email, '')));
  perform private.new_organization(new.id, 'Espace de ' || coalesce(nullif(btrim(f || ' ' || l), ''), split_part(coalesce(new.email, 'agent'), '@', 1)), true);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function private.handle_new_user();

create or replace function private.handle_user_email() returns trigger
language plpgsql security definer set search_path = '' as $$
begin update public.profiles set email = lower(new.email) where id = new.id; return new; end $$;
create trigger on_auth_user_email after update of email on auth.users for each row when (new.email is distinct from old.email) execute function private.handle_user_email();

create or replace function public.create_organization(p_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated' using errcode = '42501'; end if;
  if (select count(*) from public.organizations where created_by = auth.uid()) >= 10 then raise exception 'too_many_organizations'; end if;
  return private.new_organization(auth.uid(), left(btrim(p_name), 120), false);
end $$;

create or replace function public.delete_organization(p_org uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_cap(p_org, 'proprietaire') then raise exception 'forbidden' using errcode = '42501'; end if;
  -- Ordre imposé par les liens « restrict » du registre des mandats.
  perform set_config('immopilot.deleting_org', p_org::text, true);
  delete from public.transactions where organization_id = p_org;
  delete from public.tasks where organization_id = p_org;
  update public.mandates set assigned_to = null where organization_id = p_org;
  delete from public.mandates where organization_id = p_org;
  delete from public.properties where organization_id = p_org;
  delete from public.organizations where id = p_org;
end $$;

-- La suppression d'un mandat inscrit n'est possible que dans la suppression complète de l'organisation par son propriétaire.
create or replace function private.guard_mandate_delete() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.number is not null and current_setting('immopilot.deleting_org', true) is distinct from old.organization_id::text
     and exists (select 1 from public.organizations where id = old.organization_id) then
    raise exception 'mandate_registered' using errcode = '42501';
  end if;
  return old;
end $$;
drop trigger guard_mandate on public.mandates;
create trigger guard_mandate before insert or update on public.mandates for each row execute function private.guard_mandate();
create trigger guard_mandate_delete before delete on public.mandates for each row execute function private.guard_mandate_delete();

-- RGPD : effacement d'un client. Le registre des mandats doit être conservé (art. 72 du décret du 20 juillet 1972) :
-- si un mandat inscrit existe, la fiche est anonymisée et seul l'extrait du registre subsiste.
create or replace function public.erase_contact(p_contact uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare c public.contacts;
begin
  select * into c from public.contacts where id = p_contact;
  if c.id is null or not (private.has_cap(c.organization_id, 'gestion') or (c.created_by = auth.uid() and private.has_cap(c.organization_id, 'metier'))) then
    raise exception 'forbidden' using errcode = '42501'; end if;
  delete from public.mandates where contact_id = p_contact and status = 'brouillon';
  if exists (select 1 from public.mandates where contact_id = p_contact) then
    delete from public.activity_logs where contact_id = p_contact;
    delete from public.communications where contact_id = p_contact;
    delete from public.tasks where contact_id = p_contact;
    delete from public.buyer_criteria where contact_id = p_contact;
    update public.contacts set first_name = '', last_name = 'Contact anonymisé', company = null, civility = null, email = null, phone = null, phone_alt = null,
      address = null, postal_code = null, city = null, source = null, notes = null, contact_preference = null, status = 'inactif', archived_at = now(), anonymized_at = now()
      where id = p_contact;
    perform private.audit(c.organization_id, 'contact.anonymisation', 'contact', p_contact);
    return 'anonymise';
  end if;
  delete from public.contacts where id = p_contact;
  return 'supprime';
end $$;

-- ───────────── Privilèges ─────────────
revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
revoke insert, update, delete on public.activity_logs, public.audit_logs, public.mandate_counters from authenticated;
revoke insert on public.organizations, public.organization_members, public.profiles, public.notifications, public.visits from authenticated;
revoke delete on public.organizations, public.profiles, public.visits from authenticated;
-- Colonnes modifiables par l'utilisateur : ni l'email (géré par Auth), ni le statut calculé.
revoke update on public.notifications from authenticated; grant update (read_at) on public.notifications to authenticated;
revoke update on public.organization_members from authenticated; grant update (role, team_id) on public.organization_members to authenticated;
revoke update on public.profiles from authenticated;
grant update (first_name, last_name, phone, job_title, active_organization_id, preferences) on public.profiles to authenticated;
revoke update on public.organizations from authenticated;
grant update (name, siret, professional_card, address, postal_code, city, phone, email, website, retention_months) on public.organizations to authenticated;

alter default privileges in schema private revoke execute on functions from public;
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.norm(text), private.digits(text), private.eur(numeric), private.orgs_with(text), private.has_cap(uuid, text),
  private.fr_datetime(timestamptz), private.appointment_label(text) to authenticated, service_role;
revoke execute on function public.accept_invitation(text), public.create_organization(text), public.delete_organization(uuid), public.erase_contact(uuid),
  public.log_export(uuid, text, int) from public, anon;
grant execute on function public.accept_invitation(text), public.create_organization(text), public.delete_organization(uuid), public.erase_contact(uuid),
  public.log_export(uuid, text, int) to authenticated;
grant execute on function public.invitation_preview(text) to anon, authenticated;
