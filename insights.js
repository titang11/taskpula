(function(){
'use strict';
const db=window.taskPulaSupabase;
const endpoint='https://vmzsjkoandjqlzjvckqj.supabase.co/functions/v1/taskpula-analytics-track';
const publicKey='sb_publishable_7JZSxUeUm6nO2VQA16Wnkw_Oo_gxvhZ';
const $=id=>document.getElementById(id);
let currentView='home',sessionNonce='',consent=false;
try{sessionNonce=sessionStorage.getItem('tp-analytics-session')||'';if(!sessionNonce){sessionNonce=crypto.randomUUID();sessionStorage.setItem('tp-analytics-session',sessionNonce);}}catch(_){sessionNonce=crypto.randomUUID();}
let consentChoice='';try{consentChoice=localStorage.getItem('tp-analytics-consent')||'';consent=consentChoice==='yes';}catch(_){}
const departments={home:'platform',dashboard:'platform',tasks:'tasks',progress:'tasks',wallet:'wallet',profile:'platform',research:'research',campaigns:'campaigns',growth:'digital_growth',skillup:'skillup',circle:'circle'};
function send(eventType,department,entityType=null,entityId=null){
 if(!consent||!db||!navigator.onLine)return;
 const payload={event_id:crypto.randomUUID(),department,event_type:eventType,entity_type:entityType,entity_id:entityId,session_nonce:sessionNonce};
 fetch(endpoint,{method:'POST',mode:'cors',credentials:'omit',keepalive:true,headers:{'Content-Type':'application/json','apikey':publicKey},body:JSON.stringify(payload)}).catch(()=>{});
}
window.taskPulaTrackEvent=(eventType,department,entityType=null,entityId=null)=>send(eventType,department,entityType,entityId);
function view(name){
 currentView=name||'home';
 const department=departments[currentView]||'platform';
 send('page_view',department,'section',currentView);
 if(currentView==='growth')send('digital_growth_view','digital_growth','section','growth');
 if(currentView==='skillup')send('skillup_view','skillup','section','skillup');
}
function consentBanner(){
 if(consent||consentChoice)return;
 const style=document.createElement('style');
 style.textContent='#tpAnalyticsConsent{position:fixed;z-index:10050;left:14px;right:14px;bottom:14px;max-width:720px;margin:auto;padding:16px;border:1px solid rgba(148,163,184,.28);border-radius:20px;background:rgba(255,255,255,.96);backdrop-filter:blur(18px);box-shadow:0 12px 40px rgba(15,23,42,.16);color:#1e293b;font:14px/1.5 system-ui,sans-serif}#tpAnalyticsConsent p{margin:5px 0 12px}#tpAnalyticsConsent .tp-consent-actions{display:flex;gap:8px;flex-wrap:wrap}#tpAnalyticsConsent button{border:1px solid #cbd5e1;border-radius:999px;padding:9px 15px;background:#fff;color:#1e293b;font-weight:650}#tpAnalyticsConsent button.primary{background:#1a56c4;color:#fff;border-color:#1a56c4}';
 document.head.appendChild(style);
 const box=document.createElement('section');box.id='tpAnalyticsConsent';box.setAttribute('aria-label','Analytics preferences');
 box.innerHTML='<b>Help improve TaskPula</b><p>May we collect limited pseudonymous usage statistics, such as page visits and link opens? Network and browser signals are hashed on our server; raw IP addresses are not stored. Analytics are not connected to wallet balances or rewards. You can decline.</p><div class="tp-consent-actions"><button type="button" class="primary" data-consent="yes">Allow analytics</button><button type="button" data-consent="no">Decline</button><button type="button" data-consent="no">Not now</button></div>';
 box.addEventListener('click',e=>{const b=e.target.closest('[data-consent]');if(!b)return;const choice=b.dataset.consent;try{localStorage.setItem('tp-analytics-consent',choice);}catch(_){}consent=choice==='yes';box.remove();if(consent)view(currentView);});
 document.body.appendChild(box);
}
window.addEventListener('taskpula:viewchange',e=>view(e.detail?.view));
document.addEventListener('click',e=>{
 const target=e.target instanceof Element?e.target:null;if(!target)return;
 const taskCard=target.closest('.task-card[data-task-id]');
 if(taskCard)send('task_view','tasks','task',taskCard.dataset.taskId);
 const campaignTask=target.closest('[data-open-task]');
 if(campaignTask)send('campaign_view','campaigns','campaign_task',campaignTask.dataset.openTask);
 const study=target.closest('[data-study]');
 if(study)send('research_view','research','study',study.dataset.study);
 const growth=target.closest('[data-growth]');
 if(growth)send('page_view','digital_growth','project',growth.dataset.growth);
 const circleBrief=target.closest('[data-circle-brief]');
 if(circleBrief)send('campaign_view','circle','circle_brief',circleBrief.dataset.circleBrief);
 const link=target.closest('a[href]');if(!link)return;
 let url;try{url=new URL(link.href,location.href);}catch(_){return;}
 if(url.searchParams.has('ref')||url.searchParams.has('referral')||url.searchParams.has('referral_code')){
  send('referral_open','circle','referral',null);return;
 }
 if(url.origin!==location.origin)send('link_open',departments[currentView]||'platform','external_link',url.hostname);
},true);

function metric(label,value){return '<div class="admin-metric"><b>'+Number(value||0).toLocaleString()+'</b><small>'+label+'</small></div>';}
function installInsightsTab(){
 const panel=$('adminPanel'),tabs=panel?.querySelector('.admin-tabs');
 if(!panel||!tabs||!window.taskPulaIsAdmin||tabs.querySelector('[data-tab="insights"]'))return;
 const button=document.createElement('button');button.type='button';button.className='admin-tab';button.dataset.tab='insights';button.textContent='Insights';
 tabs.appendChild(button);
 button.onclick=()=>{tabs.querySelectorAll('.admin-tab').forEach(b=>b.classList.toggle('active',b===button));renderInsights($('adminContent'),30);};
}
async function renderInsights(root,days,selected='all'){
 if(!root)return;
 root.innerHTML='<div class="admin-empty">Loading TaskPula Insights…</div>';
 const result=await db.rpc('taskpula_admin_analytics_summary',{p_days:days});
 if(result.error){root.innerHTML='<div class="admin-empty">Insights could not load: '+String(result.error.message||'Request failed').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))+'</div>';return;}
 const d=result.data||{},departments=d.departments||{};
 const labels={platform:'Platform',research:'Research',campaigns:'Campaigns',tasks:'Tasks',digital_growth:'Digital Growth',skillup:'SkillUp',circle:'TaskPula Circle',wallet:'Wallet'};
 const x=departments[selected]||{};
 const cards=Object.entries(labels).map(([key,label])=>{const item=departments[key]||{};return '<article class="admin-card"><div class="admin-row"><h3>'+label+'</h3><span class="admin-pill">'+Number(item.visitors||0).toLocaleString()+' sessions</span></div><p class="admin-note">'+Number(item.events||0).toLocaleString()+' events · '+Number(item.page_views||0).toLocaleString()+' page views · '+Number(item.link_opens||0).toLocaleString()+' link opens · '+Number(item.detail_opens||0).toLocaleString()+' detail opens</p><button class="admin-btn secondary" type="button" data-insights-open-dept="'+key+'">Open '+label+'</button></article>';}).join('');
 const detail=selected==='all'?'<div class="admin-insights-grid">'+cards+'</div>':'<div class="admin-card"><div class="admin-row"><h3>'+labels[selected]+'</h3><span class="admin-pill">'+Number(x.visitors||0).toLocaleString()+' browser sessions</span></div><div class="admin-metrics">'+metric('Events',x.events)+metric('Page views',x.page_views)+metric('Link opens',x.link_opens)+metric('Detail opens',x.detail_opens)+(selected==='tasks'?metric('Verified task submissions',d.verified_task_submissions):'')+(selected==='circle'?metric('Referral opens',x.referral_opens)+metric('Qualified referrals',d.qualified_referrals):'')+'</div><p class="admin-note">This view includes activity attributed to '+labels[selected]+'. Visitor counts are pseudonymous browser-session estimates.</p></div>';
 const metrics=selected==='all'?metric('Events',d.total_events)+metric('Unique browser sessions',d.unique_visitors)+metric('Page views',d.page_views)+metric('Link opens',d.link_opens)+metric('Referral opens',d.referral_opens)+metric('Verified task submissions',d.verified_task_submissions)+metric('Qualified referrals',d.qualified_referrals):'';
 const f=d.event_funnel||{};
 const funnelRows=[
  ['Registration',f.registration_started,f.registration_completed,'accounts created / started'],
  ['Email verification',f.registration_completed,f.email_verification_completed,'verified / created'],
  ['Purchase rewards',f.task_view,f.task_submitted,'submitted / viewed'],
  ['Purchase approval',f.task_submitted,f.purchase_reward_approved_and_credited,'approved and credited / submitted'],
  ['Campaign participation',f.campaign_view,f.campaign_participation,'participated / viewed'],
  ['Research participation',f.research_view,f.research_submitted,'submitted / viewed'],
  ['Digital Growth',f.digital_growth_view,f.digital_growth_submitted,'submitted / viewed'],
  ['SkillUp completion',f.skillup_completion_submitted,f.skillup_completion_approved,'approved / submitted'],
  ['Circle referrals',f.referral_open,d.qualified_referrals,'qualified / opened']
 ];
 const funnelHtml='<div class="admin-insights-grid">'+funnelRows.map(([label,from,to,caption])=>{const a=Number(from||0),b=Number(to||0),rate=a?((b/a)*100).toFixed(1)+'%':'—';return '<article class="admin-card"><div class="admin-row"><h3>'+label+'</h3><span class="admin-pill">'+rate+'</span></div><p class="admin-note">'+a.toLocaleString()+' starting events · '+b.toLocaleString()+' next-stage events</p><small class="admin-note">'+caption+'</small></article>';}).join('')+'</div>';
 root.innerHTML='<div class="admin-card"><div class="admin-row"><div><h3>TaskPula Insights</h3><p class="admin-note">Central event tracking · pseudonymous browser-session estimates · bot-filtered activity</p></div><button class="admin-btn secondary" id="insightsRefresh">Refresh</button></div><div class="admin-actions">'+[7,30,90].map(n=>'<button class="admin-btn '+(n===days?'':'secondary')+'" data-insights-days="'+n+'">'+n+' days</button>').join('')+'</div><div class="admin-metrics">'+metrics+'</div></div>'+(selected==='all'?'<h3>Participation funnel</h3>'+funnelHtml:'')+'<div class="admin-actions insights-department-tabs"><button class="admin-btn '+(selected==='all'?'':'secondary')+'" data-insights-dept="all">Overview</button>'+Object.entries(labels).map(([key,label])=>'<button class="admin-btn '+(selected===key?'':'secondary')+'" data-insights-dept="'+key+'">'+label+'</button>').join('')+'</div>'+(selected==='all'?'<h3>Department analytics</h3>':'<h3>'+labels[selected]+' analytics</h3>')+detail+'<p class="admin-note">Duplicate events inside the protection window are suppressed. Verified task submissions and qualified referrals come from existing approved records, not browser clicks. Analytics are collected only after consent.</p>';
 root.querySelector('#insightsRefresh').onclick=()=>renderInsights(root,days,selected);
 root.querySelectorAll('[data-insights-days]').forEach(b=>b.onclick=()=>renderInsights(root,Number(b.dataset.insightsDays),selected));
 root.querySelectorAll('[data-insights-dept]').forEach(b=>b.onclick=()=>renderInsights(root,days,b.dataset.insightsDept));
 root.querySelectorAll('[data-insights-open-dept]').forEach(b=>b.onclick=()=>renderInsights(root,days,b.dataset.insightsOpenDept));
}
const panel=$('adminPanel');
if(panel){new MutationObserver(installInsightsTab).observe(panel,{childList:true,subtree:true});installInsightsTab();}
view('home');
consentBanner();
const footerNav=document.querySelector('#taskpulaFooter nav');
if(footerNav&&!footerNav.querySelector('#tpAnalyticsPreferences')){const pref=document.createElement('button');pref.id='tpAnalyticsPreferences';pref.type='button';pref.textContent='Analytics preferences';pref.addEventListener('click',()=>{try{localStorage.removeItem('tp-analytics-consent');}catch(_){}consentChoice='';consent=false;document.getElementById('tpAnalyticsConsent')?.remove();consentBanner();});footerNav.appendChild(pref);}
})();