(function(){
'use strict';
const db=window.taskPulaSupabase;
if(!db)return;
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let busy=false;
const levelName=v=>({beginner:'Beginner',intermediate:'Intermediate',advanced:'Advanced'}[v]||v);
const dateLabel=v=>v?new Date(v).toLocaleDateString():'—';
async function load(){
 const root=$('skillupContent');if(!root)return;
 root.innerHTML='<div class="empty">Loading SkillUp courses…</div>';
 const userResult=await db.auth.getUser(),user=userResult.data?.user;
 if(!user){root.innerHTML='<div class="empty">Sign in to access SkillUp.</div>';return;}
 const [cycleRes,subRes,ledgerRes,statusRes]=await Promise.all([
  db.from('skillup_cycles').select('id,name,starts_at,ends_at,status,overall_weight').eq('status','active').maybeSingle(),
  db.from('skillup_submissions').select('id,course_id,status,credential_url,admin_note,created_at,reviewed_at').eq('user_id',user.id),
  db.from('skillup_points_ledger').select('points,entry_type,course_id,created_at').eq('user_id',user.id),
  db.rpc('taskpula_get_skillup_status')
 ]);
 if(cycleRes.error||subRes.error||ledgerRes.error||statusRes.error){root.innerHTML='<div class="empty">SkillUp could not load. Please refresh and try again.</div>';return;}
 const cycle=cycleRes.data,subs=subRes.data||[],ledger=ledgerRes.data||[],status=(statusRes.data||[])[0];
 if(!cycle){root.innerHTML='<div class="empty">The next SkillUp cycle has not opened yet. Please check back soon.</div>';return;}
 const coursesRes=await db.from('skillup_courses').select('id,provider,title,description,level,points,duration_label,course_url,evidence_guidance,status,sort_order').eq('cycle_id',cycle.id).eq('status','active').order('sort_order');
 if(coursesRes.error){root.innerHTML='<div class="empty">The course catalogue is temporarily unavailable.</div>';return;}
 const courses=coursesRes.data||[];
 const now=Date.now(),ends=new Date(cycle.ends_at).getTime(),starts=new Date(cycle.starts_at).getTime(),open=now>=starts&&now<=ends;
 const points=Number(status?.skillup_points||0),rank=Number(status?.skillup_rank||0),members=Number(status?.ranked_members||0);
 const availableCourses=courses.filter(c=>!subs.some(sub=>sub.course_id===c.id&&sub.status==='approved'));
 const grouped=['beginner','intermediate','advanced'].map(level=>({level,rows:availableCourses.filter(c=>c.level===level)})).filter(g=>g.rows.length);
 root.innerHTML='<div class="skillup-hero"><div><p class="eyebrow">TASKPULA MEMBER DEVELOPMENT</p><h2>Build skills. Grow your standing.</h2><p>Complete free courses from Google and AWS. Verified learning earns SkillUp points—not cash.</p></div><div class="skillup-score"><small>YOUR SKILLUP POINTS</small><b>'+points+'</b><span>non-cash points</span></div></div>'+
 '<div class="skillup-stats"><div><b>'+(rank?('#'+rank):'—')+'</b><small>SkillUp rank</small></div><div><b>'+members+'</b><small>Ranked members</small></div><div><b>'+Number(status?.skillup_score||0).toFixed(0)+'%</b><small>Cycle progress score</small></div><div><b>'+Number(status?.overall_status_score||0).toFixed(1)+'%</b><small>Overall status contribution</small></div></div>'+
 '<div class="skillup-cycle"><div><b>'+esc(cycle.name)+'</b><span class="skillup-pill '+(open?'is-open':'is-closed')+'">'+(open?'OPEN':'CLOSED')+'</span></div><p>'+dateLabel(cycle.starts_at)+' – '+dateLabel(cycle.ends_at)+' · SkillUp weight up to '+Number(cycle.overall_weight)+'% of overall member status</p><small>Overall status uses verified purchase-campaign approval rate ('+(100-Number(cycle.overall_weight))+'%) and SkillUp score (up to '+Number(cycle.overall_weight)+'%). SkillUp points never enter the BWP wallet.</small></div>'+
 grouped.map(g=>'<section class="skillup-level"><div class="skillup-level-head"><div><p class="eyebrow">'+levelName(g.level)+'</p><h3>'+g.rows.length+' learning task'+(g.rows.length===1?'':'s')+'</h3></div><span>'+g.rows.reduce((a,c)=>a+Number(c.points),0)+' points available</span></div><div class="skillup-course-grid">'+g.rows.map(c=>{
  const sub=subs.find(s=>s.course_id===c.id),earned=ledger.filter(l=>l.course_id===c.id&&l.entry_type==='award').reduce((a,l)=>a+Number(l.points),0);
  const state=sub?.status||'not_started';
  return '<article class="skillup-course"><details class="skillup-course-details"><summary><div class="skillup-course-top"><span class="skillup-provider">'+esc(c.provider)+'</span><span class="skillup-level-tag">'+levelName(c.level)+'</span></div><h4>'+esc(c.title)+'</h4><div class="skillup-course-meta"><span>'+esc(c.duration_label)+'</span><b>'+c.points+' pts</b></div><span class="skillup-expand-hint">View course details <span aria-hidden="true">⌄</span></span></summary><div class="skillup-course-expanded"><p>'+esc(c.description)+'</p><a class="skillup-start" href="'+esc(c.course_url)+'" target="_blank" rel="noopener noreferrer">Open free course ↗</a>'+
  (state==='approved'?'<div class="skillup-status approved">Verified · +'+earned+' points awarded</div>':state==='pending'?'<div class="skillup-status pending">Completion submitted · awaiting review</div>':
  '<details class="skillup-proof-dropdown"><summary>Submit completion proof</summary><form class="skillup-submit" data-course="'+c.id+'"><label>Credential / badge URL <input name="credential" type="url" placeholder="Paste official Google or AWS credential link"></label><label>Screenshot fallback <input name="evidence" type="file" accept="image/jpeg,image/png,image/webp"></label><label>Note (optional) <textarea name="note" rows="2" maxlength="1000" placeholder="Any details for the reviewer"></textarea></label><small>'+esc(c.evidence_guidance)+'</small><button type="submit" '+(!open?'disabled':'')+'>'+(state==='rejected'?'Resubmit for verification':'Submit completion proof')+'</button>'+(sub?.admin_note?'<p class="skillup-rejection">Reviewer note: '+esc(sub.admin_note)+'</p>':'')+'</form></details>')+'</div></details></article>';
 }).join('')+'</div></section>').join('')+

 '<section class="skillup-level"><div class="skillup-level-head"><div><p class="eyebrow">YOUR LEARNING RECORD</p><h3>Submissions & points ledger</h3></div></div><div class="skillup-course-grid"><article class="skillup-course"><h4>Course submissions</h4>'+(subs.map(x=>{const c=courses.find(y=>y.id===x.course_id);return '<div class="history-item"><span><b>'+esc(c?.title||'Course')+'</b><br><small>'+dateLabel(x.created_at)+' · '+esc(x.status)+'</small></span><span>'+esc(x.status==='approved'?'Verified':x.status==='pending'?'In review':'Needs resubmission')+'</span></div>';}).join('')||'<p class="subtle">No course submissions yet.</p>')+'</article><article class="skillup-course"><h4>SkillUp points ledger</h4>'+(ledger.map(x=>{const c=courses.find(y=>y.id===x.course_id);return '<div class="history-item"><span><b>'+esc(c?.title||'Course')+'</b><br><small>'+dateLabel(x.created_at)+' · '+esc(x.entry_type)+'</small></span><b>'+(x.entry_type==='reversal'?'-':'+')+Number(x.points)+' pts</b></div>';}).join('')||'<p class="subtle">Points appear here after a submission is approved.</p>')+'</article></div></section><div class="skillup-rules"><b>How verification works</b><ol><li>Official provider credential or badge link is preferred.</li><li>Provider completion record or certificate is accepted where available.</li><li>Screenshots are a fallback and require manual review.</li><li>One approved award per course per member. Points are non-transferable and non-cash.</li></ol></div>';
 root.querySelectorAll('.skillup-submit').forEach(form=>form.addEventListener('submit',submit));
}
async function submit(e){
 e.preventDefault();if(busy)return;const form=e.currentTarget,btn=form.querySelector('button'),courseId=form.dataset.course,d=new FormData(form);
 const credential=String(d.get('credential')||'').trim(),file=d.get('evidence'),note=String(d.get('note')||'').trim();
 if(!credential&&(!file||!file.size)){alert('Add an official credential link or a screenshot as fallback evidence.');return;}
 if(credential&&!/^https:\/\//i.test(credential)){alert('Credential links must start with https://');return;}
 if(file&&file.size&&(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>3*1024*1024)){alert('Screenshot must be JPG, PNG or WebP up to 3 MB.');return;}
 busy=true;btn.disabled=true;btn.textContent='Submitting…';let path=null;
 try{
  const {data:{user}}=await db.auth.getUser();
  if(file&&file.size){const ext=file.type==='image/jpeg'?'jpg':file.type.split('/')[1];path=user.id+'/skillup-'+crypto.randomUUID()+'.'+ext;const up=await db.storage.from('task-evidence').upload(path,file,{contentType:file.type,upsert:false});if(up.error)throw up.error;}
  const result=await db.rpc('taskpula_submit_skillup',{p_course_id:courseId,p_credential_url:credential||null,p_evidence_path:path,p_note:note});
  if(result.error)throw result.error;
  window.taskPulaTrackEvent?.('skillup_completion_submitted','skillup','course',courseId);
  alert('Your course completion was submitted for verification. Points are awarded only after approval.');
  await load();
 }catch(err){if(path)await db.storage.from('task-evidence').remove([path]);alert(err.message||'Could not submit course completion.');btn.disabled=false;btn.textContent='Submit completion proof';}
 finally{busy=false;}
}
document.addEventListener('DOMContentLoaded',()=>{
 load();
 db.auth.onAuthStateChange(()=>setTimeout(load,0));
});
window.taskPulaLoadSkillUp=load;
})();