-- TaskPula central, privacy-conscious analytics
create table public.analytics_events (
  event_id uuid primary key,
  department text not null check (department in (
    'platform','research','campaigns','tasks','digital_growth','skillup','circle','wallet'
  )),
  event_type text not null check (event_type in (
    'page_view','link_open','referral_open','task_view','campaign_view','research_view','skillup_view','cta_click'
  )),
  entity_type text,
  entity_id text,
  visitor_hash text not null check (length(visitor_hash) = 64),
  dedup_bucket timestamptz not null,
  created_at timestamptz not null default now(),
  constraint analytics_entity_id_length check (entity_id is null or length(entity_id) <= 120)
);

create index analytics_events_created_at_idx on public.analytics_events (created_at desc);
create index analytics_events_department_created_at_idx on public.analytics_events (department, created_at desc);
create unique index analytics_events_dedup_idx on public.analytics_events (
  visitor_hash, department, event_type,
  coalesce(entity_type, ''), coalesce(entity_id, ''), dedup_bucket
);

alter table public.analytics_events enable row level security;
revoke all on table public.analytics_events from anon, authenticated;
grant select on table public.analytics_events to authenticated;
grant insert on table public.analytics_events to service_role;

create policy "Admins read analytics events"
on public.analytics_events for select
to authenticated
using (private.is_staff('admin'));

create or replace function public.taskpula_admin_analytics_summary(p_days integer default 30)
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $function$
declare
  v_days integer := greatest(1, least(coalesce(p_days, 30), 90));
  v_result jsonb;
begin
  if not private.is_staff('admin') then
    raise exception 'Administrator access required';
  end if;

  select jsonb_build_object(
    'period_days', v_days,
    'total_events', (
      select count(*) from public.analytics_events
      where created_at >= now() - make_interval(days => v_days)
    ),
    'unique_visitors', (
      select count(distinct visitor_hash) from public.analytics_events
      where created_at >= now() - make_interval(days => v_days)
    ),
    'page_views', (
      select count(*) from public.analytics_events
      where event_type = 'page_view'
        and created_at >= now() - make_interval(days => v_days)
    ),
    'link_opens', (
      select count(*) from public.analytics_events
      where event_type = 'link_open'
        and created_at >= now() - make_interval(days => v_days)
    ),
    'referral_opens', (
      select count(*) from public.analytics_events
      where event_type = 'referral_open'
        and created_at >= now() - make_interval(days => v_days)
    ),
    'departments', coalesce((
      select jsonb_object_agg(d.department, jsonb_build_object(
        'events', d.events,
        'visitors', d.visitors,
        'page_views', d.page_views,
        'link_opens', d.link_opens,
        'detail_opens', d.detail_opens,
        'referral_opens', d.referral_opens
      ))
      from (
        select department,
          count(*) as events,
          count(distinct visitor_hash) as visitors,
          count(*) filter (where event_type = 'page_view') as page_views,
          count(*) filter (where event_type = 'link_open') as link_opens,
          count(*) filter (where event_type in ('task_view','campaign_view','research_view','skillup_view')) as detail_opens,
          count(*) filter (where event_type = 'referral_open') as referral_opens
        from public.analytics_events
        where created_at >= now() - make_interval(days => v_days)
        group by department
      ) d
    ), '{}'::jsonb),
    'daily', coalesce((
      select jsonb_agg(jsonb_build_object('day', d.day, 'events', d.events) order by d.day)
      from (
        select date_trunc('day', created_at)::date as day, count(*) as events
        from public.analytics_events
        where created_at >= now() - make_interval(days => v_days)
        group by 1
      ) d
    ), '[]'::jsonb),
    'verified_task_submissions', (
      select count(*) from public.task_submissions
      where status = 'approved'
        and created_at >= now() - make_interval(days => v_days)
    ),
    'qualified_referrals', (
      select count(*) from public.circle_referrals
      where status = 'qualified'
        and qualified_at >= now() - make_interval(days => v_days)
    )
  ) into v_result;

  return v_result;
end;
$function$;

revoke all on function public.taskpula_admin_analytics_summary(integer) from public, anon;
grant execute on function public.taskpula_admin_analytics_summary(integer) to authenticated;
