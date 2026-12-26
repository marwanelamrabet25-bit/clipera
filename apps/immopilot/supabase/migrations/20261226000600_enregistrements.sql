-- IMMOPILOT — enregistrements atomiques (une fiche et ses sous-éléments réussissent ou échouent ensemble).
-- « security invoker » : la RLS et les privilèges de l'utilisateur s'appliquent.
create or replace function public.save_contact(p_org uuid, p_id uuid, p_contact jsonb, p_roles text[], p_criteria jsonb default null) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare r public.contacts := jsonb_populate_record(null::public.contacts, p_contact); k public.buyer_criteria; cid uuid := p_id;
begin
  if p_id is null then
    insert into public.contacts(organization_id, civility, first_name, last_name, company, email, phone, phone_alt, address, postal_code, city, source, status, assigned_to, notes, contact_preference)
    values (p_org, r.civility, coalesce(r.first_name, ''), coalesce(r.last_name, ''), r.company, r.email, r.phone, r.phone_alt, r.address, r.postal_code, r.city, r.source, coalesce(r.status, 'nouveau'), r.assigned_to, r.notes, r.contact_preference)
    returning id into cid;
  else
    update public.contacts set civility = r.civility, first_name = coalesce(r.first_name, ''), last_name = coalesce(r.last_name, ''), company = r.company, email = r.email, phone = r.phone, phone_alt = r.phone_alt,
      address = r.address, postal_code = r.postal_code, city = r.city, source = r.source, status = coalesce(r.status, status), assigned_to = r.assigned_to, notes = r.notes, contact_preference = r.contact_preference
    where id = p_id and organization_id = p_org returning id into cid;
    if cid is null then raise exception 'not_found'; end if;
  end if;
  if p_roles is not null then
    delete from public.contact_roles where contact_id = cid and role <> all(p_roles);
    insert into public.contact_roles(organization_id, contact_id, role) select p_org, cid, x from unnest(p_roles) x on conflict do nothing;
  end if;
  if p_criteria is not null then
    k := jsonb_populate_record(null::public.buyer_criteria, p_criteria);
    insert into public.buyer_criteria(contact_id, organization_id, is_active, budget_min, budget_max, property_types, cities, surface_min, rooms_min, bedrooms_min, land_min, must_have, nice_to_have, notes)
    values (cid, p_org, coalesce(k.is_active, true), k.budget_min, k.budget_max, coalesce(k.property_types, '{}'), coalesce(k.cities, '{}'), k.surface_min, k.rooms_min, k.bedrooms_min, k.land_min, coalesce(k.must_have, '{}'), coalesce(k.nice_to_have, '{}'), k.notes)
    on conflict (contact_id) do update set is_active = excluded.is_active, budget_min = excluded.budget_min, budget_max = excluded.budget_max, property_types = excluded.property_types, cities = excluded.cities,
      surface_min = excluded.surface_min, rooms_min = excluded.rooms_min, bedrooms_min = excluded.bedrooms_min, land_min = excluded.land_min, must_have = excluded.must_have, nice_to_have = excluded.nice_to_have, notes = excluded.notes;
  end if;
  return cid;
end $$;

create or replace function public.save_transaction(p_org uuid, p_id uuid, p_transaction jsonb, p_parties jsonb default null) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare r public.transactions := jsonb_populate_record(null::public.transactions, p_transaction); tid uuid := p_id;
begin
  if p_id is null then
    insert into public.transactions(organization_id, title, stage_id, property_id, mandate_id, assigned_to, price, offer_amount, fee_amount, offer_date, compromis_date, loan_deadline, deed_date, lost_reason, notes)
    values (p_org, r.title, r.stage_id, r.property_id, r.mandate_id, r.assigned_to, r.price, r.offer_amount, r.fee_amount, r.offer_date, r.compromis_date, r.loan_deadline, r.deed_date, r.lost_reason, r.notes) returning id into tid;
  else
    update public.transactions set title = r.title, stage_id = r.stage_id, property_id = r.property_id, mandate_id = r.mandate_id, assigned_to = r.assigned_to, price = r.price, offer_amount = r.offer_amount, fee_amount = r.fee_amount,
      offer_date = r.offer_date, compromis_date = r.compromis_date, loan_deadline = r.loan_deadline, deed_date = r.deed_date, lost_reason = r.lost_reason, notes = r.notes
    where id = p_id and organization_id = p_org returning id into tid;
    if tid is null then raise exception 'not_found'; end if;
  end if;
  if p_parties is not null then
    delete from public.transaction_parties where transaction_id = tid;
    insert into public.transaction_parties(organization_id, transaction_id, contact_id, role)
      select p_org, tid, (x->>'contact_id')::uuid, x->>'role' from jsonb_array_elements(p_parties) x on conflict do nothing;
  end if;
  return tid;
end $$;

-- Référence de bien : IP-0001, IP-0002… propre à chaque organisation.
create or replace function public.next_property_reference(p_org uuid) returns text
language sql stable security invoker set search_path = '' as $$
  select 'IP-' || lpad((coalesce(max(substring(reference from '^IP-(\d{1,9})$')::int), 0) + 1)::text, 4, '0') from public.properties where organization_id = p_org
$$;

create or replace function public.reorder_photos(p_property uuid, p_ids uuid[]) returns void
language sql security invoker set search_path = '' as $$
  update public.property_photos f set position = o.ord from unnest(p_ids) with ordinality o(id, ord) where f.id = o.id and f.property_id = p_property
$$;

revoke execute on function public.save_contact(uuid, uuid, jsonb, text[], jsonb), public.save_transaction(uuid, uuid, jsonb, jsonb), public.next_property_reference(uuid), public.reorder_photos(uuid, uuid[]) from public, anon;
grant execute on function public.save_contact(uuid, uuid, jsonb, text[], jsonb), public.save_transaction(uuid, uuid, jsonb, jsonb), public.next_property_reference(uuid), public.reorder_photos(uuid, uuid[]) to authenticated;
