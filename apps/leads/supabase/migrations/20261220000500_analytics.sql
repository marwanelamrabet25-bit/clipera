-- ─── Analyses commerciales ───────────────────────────────────────────────────
-- Agrégats calculés uniquement à partir des données réelles de l'utilisateur (aucune donnée simulée).
create or replace function public.analytics_stats(p_days integer default 90)
returns jsonb
language plpgsql stable security invoker set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_days  integer := greatest(7, least(coalesce(p_days, 90), 730));
  v_since timestamptz := now() - make_interval(days => v_days);
  v_result jsonb;
begin
  if not private.is_member() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  with
  my_prospects as (
    select p.id, p.company_id, p.contact_count, p.created_at, s.kind as status_kind
    from public.prospects p left join public.prospect_statuses s on s.id = p.status_id
    where p.user_id = v_uid
  ),
  replied as (
    select distinct prospect_id from public.prospect_interactions
    where user_id = v_uid and (type = 'reply' or direction = 'inbound' or outcome = 'replied')
  ),
  met as (
    select distinct prospect_id from public.prospect_interactions
    where user_id = v_uid and (type = 'meeting' or outcome = 'meeting_booked')
  ),
  period_interactions as (
    select * from public.prospect_interactions where user_id = v_uid and occurred_at >= v_since
  ),
  my_companies as (
    select c.* from public.companies c
    where exists (select 1 from public.search_results r where r.company_id = c.id and r.user_id = v_uid)
       or exists (select 1 from my_prospects p where p.company_id = c.id)
  )
  select jsonb_build_object(
    'period_days', v_days,
    'base_total', (select count(*) from my_companies),
    'tracked_total', (select count(*) from my_prospects),
    'sector_conversion', coalesce((
      select jsonb_agg(jsonb_build_object('label', x.label, 'tracked', x.tracked, 'contacted', x.contacted, 'replied', x.replied, 'meetings', x.meetings, 'won', x.won) order by x.tracked desc)
      from (
        select coalesce(c.category_label, c.naf_label, 'Non classé') as label,
               count(*) as tracked,
               count(*) filter (where p.contact_count > 0) as contacted,
               count(*) filter (where p.id in (select prospect_id from replied)) as replied,
               count(*) filter (where p.id in (select prospect_id from met)) as meetings,
               count(*) filter (where p.status_kind = 'won') as won
        from my_prospects p join public.companies c on c.id = p.company_id
        group by 1 order by 2 desc limit 12
      ) x), '[]'::jsonb),
    'channels', coalesce((
      select jsonb_agg(jsonb_build_object('type', x.type, 'count', x.n, 'prospects', x.prospects, 'positive', x.positive) order by x.n desc)
      from (
        select type, count(*) as n, count(distinct prospect_id) as prospects,
               count(*) filter (where outcome in ('interested', 'meeting_booked', 'replied', 'reached')) as positive
        from period_interactions
        where coalesce(direction, 'outbound') = 'outbound' and type <> 'note'
        group by type
      ) x), '[]'::jsonb),
    'weekly', coalesce((
      select jsonb_agg(jsonb_build_object('day', w.week, 'calls', w.calls, 'messages', w.messages, 'other', w.other) order by w.week)
      from (
        select g.week::date as week,
               count(i.id) filter (where i.type = 'call') as calls,
               count(i.id) filter (where i.type in ('email', 'instagram', 'facebook', 'linkedin', 'sms')) as messages,
               count(i.id) filter (where i.type not in ('call', 'email', 'instagram', 'facebook', 'linkedin', 'sms')) as other
        from generate_series(date_trunc('week', v_since), date_trunc('week', now()), interval '1 week') g(week)
        left join period_interactions i on date_trunc('week', i.occurred_at) = g.week
        group by g.week
      ) w), '[]'::jsonb),
    'score_buckets', coalesce((
      select jsonb_agg(jsonb_build_object('label', b.label, 'count', b.n) order by b.ord)
      from (
        select case when score is null then 'Non calculé' when score < 20 then '0–19' when score < 40 then '20–39' when score < 60 then '40–59' when score < 80 then '60–79' else '80–100' end as label,
               case when score is null then 6 when score < 20 then 1 when score < 40 then 2 when score < 60 then 3 when score < 80 then 4 else 5 end as ord,
               count(*) as n
        from my_companies group by 1, 2
      ) b), '[]'::jsonb),
    'website', coalesce((
      select jsonb_agg(jsonb_build_object('status', w.website_status, 'count', w.n) order by w.n desc)
      from (select website_status, count(*) as n from my_companies group by 1) w), '[]'::jsonb),
    'sources', coalesce((
      select jsonb_agg(jsonb_build_object('provider', s.provider, 'count', s.n) order by s.n desc)
      from (
        select cs.provider, count(distinct cs.company_id) as n
        from public.company_sources cs join my_companies c on c.id = cs.company_id
        group by 1
      ) s), '[]'::jsonb),
    'searches', jsonb_build_object(
      'total', (select count(*) from public.search_jobs where user_id = v_uid and created_at >= v_since),
      'by_status', coalesce((
        select jsonb_object_agg(status, n) from (select status, count(*) as n from public.search_jobs where user_id = v_uid and created_at >= v_since group by 1) s), '{}'::jsonb),
      'results', (select count(*) from public.search_results where user_id = v_uid and first_found_at >= v_since)
    ),
    'messages', jsonb_build_object(
      'generated', (select count(*) from public.ai_messages where user_id = v_uid and created_at >= v_since),
      'sent', (select count(*) from public.ai_messages where user_id = v_uid and created_at >= v_since and status = 'sent'),
      'ai', (select count(*) from public.ai_messages where user_id = v_uid and created_at >= v_since and generator = 'ai'),
      'template', (select count(*) from public.ai_messages where user_id = v_uid and created_at >= v_since and generator = 'template')
    ),
    'followups', jsonb_build_object(
      'created', (select count(*) from public.follow_up_tasks where user_id = v_uid and created_at >= v_since),
      'done', (select count(*) from public.follow_up_tasks where user_id = v_uid and status = 'done' and completed_at >= v_since),
      'overdue_open', (select count(*) from public.follow_up_tasks where user_id = v_uid and status = 'open' and due_at < now())
    )
  ) into v_result;
  return v_result;
end $$;
revoke all on function public.analytics_stats(integer) from public, anon;
grant execute on function public.analytics_stats(integer) to authenticated;
