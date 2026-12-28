create or replace function public.taskpula_admin_analytics_summary(p_days integer default 30)
returns jsonb
language plpgsql
stable
security invoker
set search_path to ''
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
    'total_events', (select count(*) from public.analytics_events where created_at >= now() - make_interval(days => v_days)),
    'unique_visitors', (select count(distinct visitor_hash) from public.analytics_events where created_at >= now() - make_interval(days => v_days)),
    'page_views', (select count(*) from public.analytics_events where event_type='page_view' and created_at >= now() - make_interval(days => v_days)),
    'link_opens', (select count(*) from public.analytics_events where event_type='link_open' and created_at >= now() - make_interval(days => v_days)),
    'referral_opens', (select count(*) from public.analytics_events where event_type='referral_open' and created_at >= now() - make_interval(days => v_days)),
    'departments', coalesce((
      select jsonb_object_agg(d.department,jsonb_build_object(
        'events',d.events,'visitors',d.visitors,'page_views',d.page_views,'link_opens',d.link_opens,
        'detail_opens',d.detail_opens,'referral_opens',d.referral_opens
      ))
      from (
        select department,count(*) as events,count(distinct visitor_hash) as visitors,
          count(*) filter(where event_type='page_view') as page_views,
          count(*) filter(where event_type='link_open') as link_opens,
          count(*) filter(where event_type in ('task_view','campaign_view','research_view','skillup_view','digital_growth_view')) as detail_opens,
          count(*) filter(where event_type='referral_open') as referral_opens
        from public.analytics_events
        where created_at >= now() - make_interval(days => v_days)
        group by department
      ) d
    ),'{}'::jsonb),
    'daily', coalesce((select jsonb_agg(jsonb_build_object('day',d.day,'events',d.events) order by d.day) from (select date_trunc('day',created_at)::date as day,count(*) as events from public.analytics_events where created_at >= now() - make_interval(days => v_days) group by 1) d),'[]'::jsonb),
    'verified_task_submissions', (select count(*) from public.task_submissions where status='approved' and created_at >= now() - make_interval(days => v_days)),
    'qualified_referrals', (select count(*) from public.circle_referrals where status='qualified' and qualified_at >= now() - make_interval(days => v_days)),
    'event_funnel', jsonb_build_object(
      'registration_started', (select count(*) from public.analytics_events where event_type='registration_started' and created_at >= now() - make_interval(days => v_days)),
      'registration_completed', (select count(*) from public.analytics_events where event_type='registration_completed' and created_at >= now() - make_interval(days => v_days)),
      'email_verification_completed', (select count(*) from public.analytics_events where event_type='email_verification_completed' and created_at >= now() - make_interval(days => v_days)),
      'campaign_view', (select count(*) from public.analytics_events where event_type='campaign_view' and created_at >= now() - make_interval(days => v_days)),
      'campaign_participation', (select count(*) from public.analytics_events where event_type='campaign_participation' and created_at >= now() - make_interval(days => v_days)),
      'task_view', (select count(*) from public.analytics_events where event_type='task_view' and created_at >= now() - make_interval(days => v_days)),
      'task_submitted', (select count(*) from public.analytics_events where event_type='task_submitted' and created_at >= now() - make_interval(days => v_days)),
      'purchase_reward_approved_and_credited', (select count(*) from public.analytics_events where event_type='purchase_reward_approved_and_credited' and created_at >= now() - make_interval(days => v_days)),
      'submission_rejected', (select count(*) from public.analytics_events where event_type='submission_rejected' and created_at >= now() - make_interval(days => v_days)),
      'research_view', (select count(*) from public.analytics_events where event_type='research_view' and created_at >= now() - make_interval(days => v_days)),
      'research_submitted', (select count(*) from public.analytics_events where event_type='research_submitted' and created_at >= now() - make_interval(days => v_days)),
      'research_response_approved', (select count(*) from public.analytics_events where event_type='research_response_approved' and created_at >= now() - make_interval(days => v_days)),
      'research_response_rejected', (select count(*) from public.analytics_events where event_type='research_response_rejected' and created_at >= now() - make_interval(days => v_days)),
      'digital_growth_view', (select count(*) from public.analytics_events where event_type='digital_growth_view' and created_at >= now() - make_interval(days => v_days)),
      'digital_growth_submitted', (select count(*) from public.analytics_events where event_type='digital_growth_submitted' and created_at >= now() - make_interval(days => v_days)),
      'digital_growth_approved', (select count(*) from public.analytics_events where event_type='digital_growth_approved' and created_at >= now() - make_interval(days => v_days)),
      'digital_growth_rejected', (select count(*) from public.analytics_events where event_type='digital_growth_rejected' and created_at >= now() - make_interval(days => v_days)),
      'skillup_completion_submitted', (select count(*) from public.analytics_events where event_type='skillup_completion_submitted' and created_at >= now() - make_interval(days => v_days)),
      'skillup_completion_approved', (select count(*) from public.analytics_events where event_type='skillup_completion_approved' and created_at >= now() - make_interval(days => v_days)),
      'skillup_completion_rejected', (select count(*) from public.analytics_events where event_type='skillup_completion_rejected' and created_at >= now() - make_interval(days => v_days)),
      'circle_application_submitted', (select count(*) from public.analytics_events where event_type='circle_application_submitted' and created_at >= now() - make_interval(days => v_days))
    )
  ) into v_result;
  return v_result;
end;
$function$;