-- IMMOPILOT — 5/5 : fichiers. Buckets privés ; chemin = organisation/… ; accès par liens signés de courte durée.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('photos', 'photos', false, 10485760, array['image/jpeg','image/png','image/webp']),
  ('documents', 'documents', false, 26214400, array['application/pdf','image/jpeg','image/png','image/webp','text/plain','text/csv',
    'application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy photos_lecture on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] in (select o::text from private.orgs_with('membre') o));
create policy photos_ajout on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] in (select o::text from private.orgs_with('metier') o));
create policy photos_suppr on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] in (select o::text from private.orgs_with('metier') o));

-- Un document n'est lisible que si sa fiche l'est (la RLS de public.documents s'applique ici).
create policy documents_lecture on storage.objects for select to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] in (select o::text from private.orgs_with('membre') o)
    and (owner_id = (select auth.uid())::text or exists (select 1 from public.documents d where d.storage_path = name)));
create policy documents_ajout on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] in (select o::text from private.orgs_with('membre') o));
create policy documents_suppr on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] in (select o::text from private.orgs_with('membre') o)
    and (owner_id = (select auth.uid())::text or (storage.foldername(name))[1] in (select o::text from private.orgs_with('gestion') o)));
