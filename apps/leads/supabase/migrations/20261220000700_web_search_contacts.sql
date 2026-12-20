-- Coordonnées trouvées par la recherche web de l'IA (déclenchée par l'utilisateur, page source citée obligatoire).
alter table public.company_contacts drop constraint company_contacts_source_check;
alter table public.company_contacts
  add constraint company_contacts_source_check
  check (source in ('sirene', 'osm', 'website', 'insee', 'manual', 'web_search'));
