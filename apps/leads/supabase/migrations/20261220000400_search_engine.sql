-- ═══════════════════════════════════════════════════════════════════════════
-- Moteur de recherche : fonctions d'appui au rapprochement, aux résultats,
-- aux statistiques par fournisseur et au suivi de santé des intégrations.
-- Toutes en security invoker : les politiques RLS s'appliquent normalement.
-- ═══════════════════════════════════════════════════════════════════════════

create index if not exists companies_phone_idx on public.companies (phone) where phone is not null;
create index if not exists companies_address_idx on public.companies (address_normalized) where address_normalized <> '';

-- Fiches candidates au rapprochement pour un lot d'enregistrements entrants.
-- Chaque branche s'appuie sur un index ; le choix final (fusion, doute, nouvelle fiche)
-- est fait côté application par des règles testées (src/domain/companies/match.ts).
create or replace function public.match_candidates(p_items jsonb)
returns table (
  item integer, id uuid, siret text, osm_id text, name text, legal_name text, brand_name text,
  address_normalized text, postal_code text, city_code text, latitude double precision,
  longitude double precision, website_domain text, phone text
)
language sql stable security invoker set search_path = ''
as $$
  select x.i, c.id, c.siret, c.osm_id, c.name, c.legal_name, c.brand_name, c.address_normalized,
         c.postal_code, c.city_code, c.latitude, c.longitude, c.website_domain, c.phone
    from jsonb_to_recordset(p_items) as x(i integer, siret text, osm text, phone text, domain text,
                                          addr text, postal text, name text, lat double precision, lon double precision)
    cross join lateral (
      select c1.id from public.companies c1 where x.siret is not null and c1.siret = x.siret
      union
      select c2.id from public.companies c2 where x.osm is not null and c2.osm_id = x.osm
      union
      select c3.id from public.companies c3 where x.phone is not null and c3.phone = x.phone
      union
      select c4.id from public.companies c4 where x.domain is not null and c4.website_domain = x.domain
      union
      select c5.id from public.companies c5 where coalesce(x.addr, '') <> '' and c5.address_normalized = x.addr
      union
      (select c6.id from public.companies c6
        where x.lat is not null and x.lon is not null
          and c6.latitude between x.lat - 0.0045 and x.lat + 0.0045
          and c6.longitude between x.lon - 0.0065 and x.lon + 0.0065
        limit 30)
      union
      (select c7.id from public.companies c7
        where x.lat is null and x.postal is not null and coalesce(x.name, '') <> ''
          and c7.postal_code = x.postal
          and extensions.similarity(c7.name_normalized, x.name) > 0.45
        limit 10)
    ) ids
    join public.companies c on c.id = ids.id
$$;
grant execute on function public.match_candidates(jsonb) to authenticated;

-- Ajoute des entreprises aux résultats d'une recherche ; fusionne la liste des fournisseurs
-- quand une même fiche est trouvée par plusieurs sources.
create or replace function public.add_search_results(p_job_id uuid, p_items jsonb)
returns integer
language plpgsql security invoker set search_path = ''
as $$
declare
  v_count integer;
begin
  insert into public.search_results as r (job_id, company_id, providers, distance_km)
  select distinct on (x.company_id) p_job_id, x.company_id, array[x.provider], x.distance_km
    from jsonb_to_recordset(p_items) as x(company_id uuid, provider text, distance_km real)
   order by x.company_id, x.distance_km nulls last
  on conflict (job_id, company_id) do update
    set providers = (select array_agg(distinct p order by p) from unnest(r.providers || excluded.providers) as p),
        distance_km = coalesce(least(r.distance_km, excluded.distance_km), r.distance_km, excluded.distance_km);
  get diagnostics v_count = row_count;
  return v_count;
end $$;
grant execute on function public.add_search_results(uuid, jsonb) to authenticated;

-- Incrémente atomiquement les compteurs d'un fournisseur pour un job :
-- provider_stats = {"sirene": {"requests": 12, "results": 250, "errors": 0, "cached": 3}, ...}
create or replace function public.bump_job_stats(p_job_id uuid, p_provider text, p_delta jsonb)
returns void
language sql security invoker set search_path = ''
as $$
  update public.search_jobs j
     set provider_stats = jsonb_set(
           coalesce(j.provider_stats, '{}'::jsonb),
           array[p_provider],
           (select coalesce(jsonb_object_agg(k.key,
                      coalesce((j.provider_stats -> p_provider ->> k.key)::numeric, 0)
                    + coalesce((p_delta ->> k.key)::numeric, 0)), '{}'::jsonb)
              from jsonb_object_keys(coalesce(j.provider_stats -> p_provider, '{}'::jsonb) || p_delta) as k(key)),
           true),
         last_activity_at = now()
   where j.id = p_job_id;
$$;
grant execute on function public.bump_job_stats(uuid, text, jsonb) to authenticated;

-- Enregistre le résultat d'un appel réel à un fournisseur (panneau « Santé des intégrations »).
-- Ne reçoit jamais de clé ni d'en-tête : uniquement un code et un message d'erreur nettoyés.
create or replace function public.record_provider_call(
  p_provider text, p_ok boolean, p_error_code text default null,
  p_error_message text default null, p_quota_reset_at timestamptz default null
)
returns void
language sql security invoker set search_path = ''
as $$
  insert into public.provider_health as h (provider, last_success_at, last_error_at, last_error_code,
                                           last_error_message, consecutive_failures, quota_reset_at,
                                           calls_today, calls_day, updated_at)
  values (p_provider,
          case when p_ok then now() end,
          case when p_ok then null else now() end,
          case when p_ok then null else left(p_error_code, 60) end,
          case when p_ok then null else left(p_error_message, 300) end,
          case when p_ok then 0 else 1 end,
          p_quota_reset_at, 1, current_date, now())
  on conflict (provider) do update set
    last_success_at      = case when p_ok then now() else h.last_success_at end,
    last_error_at        = case when p_ok then h.last_error_at else now() end,
    last_error_code      = case when p_ok then h.last_error_code else left(p_error_code, 60) end,
    last_error_message   = case when p_ok then h.last_error_message else left(p_error_message, 300) end,
    consecutive_failures = case when p_ok then 0 else h.consecutive_failures + 1 end,
    quota_reset_at       = coalesce(p_quota_reset_at, case when p_ok then null else h.quota_reset_at end),
    calls_today          = case when h.calls_day = current_date then h.calls_today + 1 else 1 end,
    calls_day            = current_date,
    updated_at           = now();
$$;
grant execute on function public.record_provider_call(text, boolean, text, text, timestamptz) to authenticated;

-- Purge du cache expiré (appelée opportunément par le moteur).
create or replace function public.purge_api_cache()
returns integer
language plpgsql security invoker set search_path = ''
as $$
declare
  v_count integer;
begin
  delete from public.api_cache where expires_at < now() - interval '1 day';
  get diagnostics v_count = row_count;
  return v_count;
end $$;
grant execute on function public.purge_api_cache() to authenticated;
