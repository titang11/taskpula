-- TaskPula SkillUp: independent course catalogue, submission review and non-cash points ledger.
-- Applied to the production project as migration taskpula_skillup_foundation.

create table if not exists public.skillup_cycles (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  status text not null default 'active' check (status in ('draft','active','closed')),
  overall_weight numeric(5,2) not null default 20 check (overall_weight >= 0 and overall_weight <= 20),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint skillup_cycle_dates check (ends_at > starts_at)
);
create unique index if not exists skillup_one_active_cycle on public.skillup_cycles ((status)) where status='active';

create table if not exists public.skillup_courses (
  id uuid primary key default gen_random_uuid(),
  cycle_id uuid not null references public.skillup_cycles(id) on delete cascade,
  provider text not null check (provider in ('Google','AWS')),
  title text not null,
  description text not null default '',
  level text not null check (level in ('beginner','intermediate','advanced')),
  points integer not null check (points between 1 and 100),
  duration_label text not null default '',
  course_url text not null check (course_url ~ '^https://'),
  evidence_guidance text not null default 'Submit the provider-issued badge, certificate or completion record. Screenshot is a manual-review fallback.',
  status text not null default 'active' check (status in ('active','paused')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (cycle_id,title)
);
create table if not exists public.skillup_submissions (
  id uuid primary key default gen_random_uuid(),
  cycle_id uuid not null references public.skillup_cycles(id),
  course_id uuid not null references public.skillup_courses(id),
  user_id uuid not null references auth.users(id),
  credential_url text,
  evidence_path text,
  note text not null default '',
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  reviewer_id uuid references auth.users(id),
  reviewed_at timestamptz,
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (course_id,user_id),
  check (credential_url is not null or evidence_path is not null)
);
create table if not exists public.skillup_points_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  cycle_id uuid not null references public.skillup_cycles(id),
  course_id uuid not null references public.skillup_courses(id),
  submission_id uuid not null unique references public.skillup_submissions(id),
  points integer not null check (points > 0),
  entry_type text not null default 'award' check (entry_type in ('award','reversal')),
  idempotency_key text not null unique,
  created_at timestamptz not null default now()
);

create index if not exists skillup_courses_cycle_status_idx on public.skillup_courses(cycle_id,status,sort_order);
create index if not exists skillup_submissions_status_created_idx on public.skillup_submissions(status,created_at desc);
create index if not exists skillup_submissions_user_cycle_idx on public.skillup_submissions(user_id,cycle_id);
create index if not exists skillup_ledger_user_cycle_idx on public.skillup_points_ledger(user_id,cycle_id,created_at desc);

alter table public.skillup_cycles enable row level security;
alter table public.skillup_courses enable row level security;
alter table public.skillup_submissions enable row level security;
alter table public.skillup_points_ledger enable row level security;
revoke all on public.skillup_cycles, public.skillup_courses, public.skillup_submissions, public.skillup_points_ledger from anon, authenticated;
grant select on public.skillup_cycles, public.skillup_courses to authenticated;
grant select on public.skillup_submissions, public.skillup_points_ledger to authenticated;
grant insert, update on public.skillup_cycles, public.skillup_courses to authenticated;

drop policy if exists "SkillUp active cycle visible" on public.skillup_cycles;
create policy "SkillUp active cycle visible" on public.skillup_cycles for select to authenticated using (status='active' or public.is_earnloop_admin());
drop policy if exists "SkillUp admins manage cycles" on public.skillup_cycles;
create policy "SkillUp admins manage cycles" on public.skillup_cycles for all to authenticated using (public.is_earnloop_admin()) with check (public.is_earnloop_admin());
drop policy if exists "SkillUp active courses visible" on public.skillup_courses;
create policy "SkillUp active courses visible" on public.skillup_courses for select to authenticated using (status='active' or public.is_earnloop_admin());
drop policy if exists "SkillUp admins manage courses" on public.skillup_courses;
create policy "SkillUp admins manage courses" on public.skillup_courses for all to authenticated using (public.is_earnloop_admin()) with check (public.is_earnloop_admin());
drop policy if exists "Members read own SkillUp submissions" on public.skillup_submissions;
create policy "Members read own SkillUp submissions" on public.skillup_submissions for select to authenticated using (user_id=(select auth.uid()) or public.is_earnloop_admin());
drop policy if exists "Members read own SkillUp points" on public.skillup_points_ledger;
create policy "Members read own SkillUp points" on public.skillup_points_ledger for select to authenticated using (user_id=(select auth.uid()) or public.is_earnloop_admin());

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

create or replace function public.taskpula_review_skillup(p_submission_id uuid,p_decision text,p_admin_note text default null)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare
  v_submission public.skillup_submissions%rowtype;
  v_points integer;
begin
  if not public.is_earnloop_admin() then raise exception 'Administrator access required.'; end if;
  if p_decision not in ('approved','rejected') then raise exception 'Decision must be approved or rejected.'; end if;
  select * into v_submission from public.skillup_submissions where id=p_submission_id for update;
  if not found then raise exception 'SkillUp submission not found.'; end if;
  if v_submission.status <> 'pending' then raise exception 'This submission has already been reviewed.'; end if;
  if p_decision='approved' then
    select points into v_points from public.skillup_courses where id=v_submission.course_id;
    if v_points is null then raise exception 'Course points are unavailable.'; end if;
    insert into public.skillup_points_ledger(user_id,cycle_id,course_id,submission_id,points,entry_type,idempotency_key)
    values(v_submission.user_id,v_submission.cycle_id,v_submission.course_id,v_submission.id,v_points,'award','skillup:'||v_submission.id::text)
    on conflict (idempotency_key) do nothing;
  end if;
  update public.skillup_submissions set status=p_decision,reviewer_id=(select auth.uid()),reviewed_at=now(),
    admin_note=left(coalesce(p_admin_note,''),1000),updated_at=now() where id=p_submission_id;
  return jsonb_build_object('submission_id',p_submission_id,'status',p_decision,'points_awarded',case when p_decision='approved' then v_points else 0 end);
end;
$$;

create or replace function public.taskpula_get_skillup_status()
returns table(skillup_points bigint,skillup_rank bigint,ranked_members bigint,skillup_score numeric,campaign_score numeric,overall_status_score numeric)
language sql stable security definer set search_path=''
as $$
  with me as (select (select auth.uid()) as uid),
  scores as (
    select l.user_id,sum(case when l.entry_type='award' then l.points else -l.points end)::bigint as points
    from public.skillup_points_ledger l join public.skillup_cycles cy on cy.id=l.cycle_id
    where cy.status='active' group by l.user_id
  ),
  ranked as (
    select s.user_id,greatest(s.points,0)::bigint as points,dense_rank() over(order by greatest(s.points,0) desc) as r from scores s
  ),
  max_points as (
    select coalesce(sum(points),0)::numeric as total from public.skillup_courses c
    join public.skillup_cycles cy on cy.id=c.cycle_id where cy.status='active' and c.status='active'
  ),
  campaign as (
    select count(*) filter(where ts.status='approved')::numeric as approved,
           count(*) filter(where ts.status in ('approved','rejected'))::numeric as reviewed
    from public.task_submissions ts join public.tasks t on t.id=ts.task_id
    where ts.user_id=(select uid from me) and lower(t.category)='shopping' and t.sponsor_id is not null
  ),
  mine as (select coalesce(r.points,0)::bigint as points,r.r as rank from me left join ranked r on r.user_id=me.uid)
  select mine.points,coalesce(mine.rank,(select count(*)+1 from ranked))::bigint,(select count(*) from ranked)::bigint,
    case when (select total from max_points)>0 then round(least(mine.points::numeric/(select total from max_points)*100,100),2) else 0 end,
    case when campaign.reviewed>0 then round(campaign.approved/campaign.reviewed*100,2) else null end,
    case when campaign.reviewed>0 then round((campaign.approved/campaign.reviewed*80)+(least(mine.points::numeric/nullif((select total from max_points),0)*100,100)*20/100),2)
      else round(least(mine.points::numeric/nullif((select total from max_points),0)*100,100)*20/100,2) end
  from mine cross join campaign;
$$;

revoke all on function public.taskpula_submit_skillup(uuid,text,text,text) from public,anon;
grant execute on function public.taskpula_submit_skillup(uuid,text,text,text) to authenticated;
revoke all on function public.taskpula_review_skillup(uuid,text,text) from public,anon,authenticated;
grant execute on function public.taskpula_review_skillup(uuid,text,text) to authenticated;
revoke all on function public.taskpula_get_skillup_status() from public,anon;
grant execute on function public.taskpula_get_skillup_status() to authenticated;

insert into public.skillup_cycles(name,starts_at,ends_at,status,overall_weight)
select 'SkillUp Cycle 01',now(),now()+interval '90 days','active',20
where not exists(select 1 from public.skillup_cycles where status='active');

insert into public.skillup_courses(cycle_id,provider,title,description,level,points,duration_label,course_url,sort_order)
select cy.id,v.provider,v.title,v.description,v.level,v.points,v.duration,v.url,v.ord
from public.skillup_cycles cy
cross join (values
 ('Google','Introduction to Generative AI','Understand generative AI concepts, common applications and how the technology differs from traditional machine learning.','beginner',10,'30 minutes','https://www.skills.google/course_templates/536',1),
 ('Google','Introduction to Responsible AI','Learn why responsible AI matters and explore Google’s principles for building and using AI responsibly.','beginner',10,'15 minutes','https://www.skills.google/course_templates/554',2),
 ('AWS','Authentication and Authorization with AWS Identity and Access Management','Learn IAM identities, policy documents, authentication and authorization basics.','beginner',15,'15 minutes','https://skillbuilder.aws/learn/B14DZR1P26/authentication-and-authorization-with-aws-identity-and-access-management/AAFD2QRC3C',3),
 ('AWS','AWS Cloud Practitioner Essentials','Build foundational knowledge of AWS services, pricing, security, monitoring and cloud architecture.','beginner',25,'12 hours 45 minutes','https://skillbuilder.aws/learn/94T2BEN85A/aws-cloud-practitioner-essentials/8D79F3AVR7',4),
 ('Google','Introduction to Large Language Models','Understand large language models and prompt tuning concepts.','intermediate',30,'45 minutes','https://www.skills.google/course_templates/539',5),
 ('Google','Introduction to AI Image Generation','Learn the diffusion-model concepts behind modern AI image generation.','intermediate',30,'1 hour','https://www.skills.google/course_templates/541',6),
 ('AWS','Deep Dive with Security: AWS Identity and Access Management','Advanced IAM policy design, identity federation, temporary credentials and access troubleshooting.','advanced',50,'8 hours','https://skillbuilder.aws/search?searchText=deep-dive-with-security-aws-identity-and-access-management',7)
) as v(provider,title,description,level,points,duration,url,ord)
where cy.status='active'
on conflict(cycle_id,title) do nothing;
