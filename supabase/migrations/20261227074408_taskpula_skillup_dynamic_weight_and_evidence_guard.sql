-- SkillUp hardening: enforce ownership of uploaded evidence and use the configured cycle weight.
create or replace function public.taskpula_submit_skillup(p_course_id uuid,p_credential_url text default null,p_evidence_path text default null,p_note text default '')
returns uuid language plpgsql security definer set search_path=''
as $$
declare
  v_user uuid := (select auth.uid());
  v_cycle uuid;
  v_submission uuid;
  v_url text := nullif(trim(coalesce(p_credential_url,'')),'');
  v_path text := nullif(trim(coalesce(p_evidence_path,'')),'');
begin
  if v_user is null then raise exception 'Sign in to submit course completion.'; end if;
  if v_url is null and v_path is null then raise exception 'Add an official credential link or upload screenshot evidence.'; end if;
  if v_url is not null and v_url !~ '^https://' then raise exception 'Credential links must use HTTPS.'; end if;
  if v_path is not null and split_part(v_path,'/',1) <> v_user::text then raise exception 'Screenshot evidence must belong to your account.'; end if;
  select c.cycle_id into v_cycle from public.skillup_courses c
  join public.skillup_cycles cy on cy.id=c.cycle_id
  where c.id=p_course_id and c.status='active' and cy.status='active' and now() between cy.starts_at and cy.ends_at;
  if v_cycle is null then raise exception 'This SkillUp course is not currently accepting submissions.'; end if;
  insert into public.skillup_submissions(course_id,cycle_id,user_id,credential_url,evidence_path,note,status,reviewer_id,reviewed_at,admin_note,updated_at)
  values(p_course_id,v_cycle,v_user,v_url,v_path,left(coalesce(p_note,''),1000),'pending',null,null,null,now())
  on conflict (course_id,user_id) do update
    set credential_url=excluded.credential_url,evidence_path=excluded.evidence_path,note=excluded.note,status='pending',
        reviewer_id=null,reviewed_at=null,admin_note=null,updated_at=now()
    where public.skillup_submissions.status='rejected'
  returning id into v_submission;
  if v_submission is null then raise exception 'You already have a pending or approved submission for this course.'; end if;
  return v_submission;
end;
$$;
create or replace function public.taskpula_get_skillup_status()
returns table(skillup_points bigint,skillup_rank bigint,ranked_members bigint,skillup_score numeric,campaign_score numeric,overall_status_score numeric)
language sql stable security definer set search_path=''
as $$
  with me as (select (select auth.uid()) as uid),
  weight as (select coalesce((select cy.overall_weight from public.skillup_cycles cy where cy.status='active' limit 1),20)::numeric as w),
  scores as (
    select l.user_id,sum(case when l.entry_type='award' then l.points else -l.points end)::bigint as points
    from public.skillup_points_ledger l join public.skillup_cycles cy on cy.id=l.cycle_id
    where cy.status='active' group by l.user_id
  ),
  ranked as (select s.user_id,greatest(s.points,0)::bigint as points,dense_rank() over(order by greatest(s.points,0) desc) as r from scores s),
  max_points as (select coalesce(sum(points),0)::numeric as total from public.skillup_courses c join public.skillup_cycles cy on cy.id=c.cycle_id where cy.status='active' and c.status='active'),
  campaign as (
    select count(*) filter(where ts.status='approved')::numeric as approved,
           count(*) filter(where ts.status in ('approved','rejected'))::numeric as reviewed
    from public.task_submissions ts join public.tasks t on t.id=ts.task_id
    where ts.user_id=(select uid from me) and lower(t.category)='shopping' and t.sponsor_id is not null
  ),
  mine as (select coalesce(r.points,0)::bigint as points,r.r as rank from me left join ranked r on r.user_id=me.uid),
  scores_calc as (
    select mine.points,mine.rank,
      case when (select total from max_points)>0 then least(mine.points::numeric/(select total from max_points)*100,100) else 0 end as skill_score,
      case when campaign.reviewed>0 then campaign.approved/campaign.reviewed*100 else null end as campaign_score,
      weight.w from mine cross join campaign cross join weight
  )
  select points,coalesce(rank,(select count(*)+1 from ranked))::bigint,(select count(*) from ranked)::bigint,
    round(skill_score,2),round(campaign_score,2),
    round(case when campaign_score is null then skill_score*w/100 else campaign_score*(1-w/100)+skill_score*w/100 end,2)
  from scores_calc;
$$;
revoke all on function public.taskpula_submit_skillup(uuid,text,text,text) from public,anon;
grant execute on function public.taskpula_submit_skillup(uuid,text,text,text) to authenticated;
revoke all on function public.taskpula_get_skillup_status() from public,anon;
grant execute on function public.taskpula_get_skillup_status() to authenticated;
