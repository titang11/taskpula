(function(){
'use strict';
const db=window.taskPulaSupabase;
const endpoint='https://vmzsjkoandjqlzjvckqj.supabase.co/functions/v1/taskpula-analytics-track';
const publicKey='sb_publishable_7JZSxUeUm6nO2VQA16Wnkw_Oo_gxvhZ';
const $=id=>document.getElementById(id);
let currentView='home',sessionNonce='';
try{sessionNonce=sessionStorage.getItem('tp-analytics-session')||'';if(!sessionNonce){sessionNonce=crypto.randomUUID();sessionStorage.setItem('tp-analytics-session',sessionNonce);}}catch(_){sessionNonce=crypto.randomUUID();}
const departments={home:'platform',dashboard:'platform',tasks:'tasks',progress:'tasks',wallet:'wallet',profile:'platform',research:'research',campaigns:'campaigns',growth:'digital_growth',skillup:'skillup',circle:'circle'};
function send(eventType,department,entityType=null,entityId=null){
 if(!db||!navigator.onLine)return;
 const payload={event_id:crypto.randomUUID(),department,event_type:eventType,entity_type:entityType,entity_id:entityId,session_nonce:sessionNonce};
 fetch(endpoint,{method:'POST',mode:'cors',credentials:'omit',keepalive:true,headers:{'Content-Type':'application/json','apikey':publicKey},body:JSON.stringify(payload)}).catch(()=>{});
}
function view(name){
 currentView=name||'home';
 const department=departments[currentView]||'platform';
 send('page_view',department,'section',currentView);
}
window.addEventListener('taskpula:viewchange',e=>view(e.detail?.view));
document.addEventListener('click',e=>{
 const target=e.target instanceof Element?e.target:null;if(!target)return;
 const card=target.closest('[data-task-id],[data-campaign-id],[data-study-id],[data-project-id]');
 if(card){
  if(card.dataset.taskId)send('task_view','tasks','task',card.dataset.taskId);
  else if(card.dataset.campaignId)send('campaign_view','campaigns','campaign',card.dataset.campaignId);
  else if(card.dataset.studyId)send('research_view','research','study',card.dataset.studyId);
  else if(card.dataset.projectId)send('page_view','digital_growth','project',card.dataset.projectId);
 }
 const link=target.closest('a[href]');if(!link)return;
 let url;try{url=new URL(link.href,location.href);}catch(_){return;}
 if(url.searchParams.has('ref')||url.searchParams.has('referral')){
  send('referral_open','circle','referral',null);return;
 }
 if(url.origin!==location.origin){
  send('link_open',departments[currentView]||'platform','external_link',url.hostname);
 }
},true);

function metric(label,value){return '<div class="admin-metric"><b>'+Number(value||0).toLocaleString()+'</b><small>'+label+'</small></div>';}
function installInsightsTab(){
 const panel=$('adminPanel'),tabs=panel?.querySelector('.admin-tabs');
 if(!panel||!tabs||!window.taskPulaIsAdmin||tabs.querySelector('[data-tab="insights"]'))return;
 const button=document.createElement('button');button.type='button';button.className='admin-tab';button.dataset.tab='insights';button.textContent='Insights';
 tabs.appendChild(button);
 button.onclick=()=>{tabs.querySelectorAll('.admin-tab').forEach(b=>b.classList.toggle('active',b===button));renderInsights($('adminContent'),30);};
}
async function renderInsights(root,days){
 if(!root)return;
 root.innerHTML='<div class="admin-empty">Loading TaskPula Insights…</div>';
 const result=await db.rpc('taskpula_admin_analytics_summary',{p_days:days});
 if(result.error){root.innerHTML='<div class="admin-empty">Insights could not load: '+String(result.error.message||'Request failed').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))+'</div>';return;}
 const d=result.data||{},departments=d.departments||{};
 const labels={platform:'Platform',research:'Research',campaigns:'Campaigns',tasks:'Tasks',digital_growth:'Digital Growth',skillup:'SkillUp',circle:'TaskPula Circle',wallet:'Wallet'};
 const cards=Object.entries(labels).map(([key,label])=>{const x=departments[key]||{};return '<article class="admin-card"><div class="admin-row"><h3>'+label+'</h3><span class="admin-pill">'+Number(x.visitors||0).toLocaleString()+' visitors</span></div><p class="admin-note">'+Number(x.events||0).toLocaleString()+' events · '+Number(x.page_views||0).toLocaleString()+' page views · '+Number(x.link_opens||0).toLocaleString()+' link opens</p></article>';}).join('');
 root.innerHTML='<div class="admin-card"><div class="admin-row"><div><h3>TaskPula Insights</h3><p class="admin-note">Central event tracking · privacy-conscious visitor estimates · bot-filtered activity</p></div><button class="admin-btn secondary" id="insightsRefresh">Refresh</button></div><div class="admin-actions">'+[7,30,90].map(n=>'<button class="admin-btn '+(n===days?'':'secondary')+'" data-insights-days="'+n+'">'+n+' days</button>').join('')+'</div><div class="admin-metrics">'+metric('Events',d.total_events)+metric('Unique visitor estimates',d.unique_visitors)+metric('Page views',d.page_views)+metric('Link opens',d.link_opens)+metric('Referral opens',d.referral_opens)+metric('Verified task submissions',d.verified_task_submissions)+metric('Qualified referrals',d.qualified_referrals)+'</div></div><h3>Department analytics</h3><div class="admin-insights-grid">'+cards+'</div><p class="admin-note">Visitor figures are pseudonymous estimates, not verified people. Duplicate events within the protection window are suppressed. Verified task submissions and qualified referrals come from existing approved records, not browser clicks.</p>';
 root.querySelector('#insightsRefresh').onclick=()=>renderInsights(root,days);
 root.querySelectorAll('[data-insights-days]').forEach(b=>b.onclick=()=>renderInsights(root,Number(b.dataset.insightsDays)));
}
const panel=$('adminPanel');
if(panel){new MutationObserver(installInsightsTab).observe(panel,{childList:true,subtree:true});installInsightsTab();}
view('home');
})();