(function(){
'use strict';
const db=window.taskPulaSupabase;
if(!db)return;
const labels={home:'Home',circle:'TaskPula Circle',tasks:'Purchase rewards',skillup:'SkillUp',activity:'Activity',wallet:'Wallet',profile:'My Profile',research:'TaskPula Research',campaigns:'TaskPula Campaigns',growth:'Digital Growth',business:'Business enquiries'};
const slots=new Map();let ads=[],currentView='home';
const escape=s=>String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function slotMarkup(key){const el=document.createElement('section');if(key==='home')el.id='adCarousel';el.className='ad-carousel taskpula-page-ad';el.dataset.adSlot=key;el.setAttribute('aria-label','Sponsored advertising for '+labels[key]);el.hidden=true;el.innerHTML='<div class="ad-carousel-label">SPONSORED</div><a class="ad-slide-link" href="#" target="_blank" rel="noopener noreferrer"><img alt=""><span class="ad-slide-copy"><b></b><small></small></span></a><div class="ad-carousel-dots" aria-hidden="true"></div>';return el;}
function addSlot(key,parent,position){if(!parent||parent.querySelector('[data-ad-slot="'+key+'"]'))return;const el=slotMarkup(key);if(position==='before')parent.insertBefore(el,parent.firstChild);else if(position==='afterHeading'){const h=parent.querySelector('.member-page-heading');if(h)h.insertAdjacentElement('afterend',el);else parent.appendChild(el);}else parent.appendChild(el);slots.set(key,{el,index:0,timer:null});}
function buildSlots(){
 const homeAnchor=document.getElementById('adSlotHome');if(homeAnchor){addSlot('home',homeAnchor.parentElement,'before');homeAnchor.remove();}
 const map={circle:'circlePage',tasks:'tasksPage',skillup:'skillupPage',activity:'progressPage',wallet:'walletPage',profile:'profilePage',research:'researchPage',campaigns:'campaignsPage',growth:'growthPage'};
 Object.entries(map).forEach(([key,id])=>{const page=document.getElementById(id);const heading=page?.querySelector('.member-page-heading');if(heading)addSlot(key,page,'afterHeading');});
 for(const [key,id] of Object.entries(map)){const page=document.getElementById(id),heading=page?.querySelector('.member-page-heading');const slot=slots.get(key);if(slot&&heading&&slot.el.parentElement!==page)heading.insertAdjacentElement('afterend',slot.el);}
 const business=document.getElementById('businessContactDetails');if(business)addSlot('business',business,'before');
}
function matching(key){return ads.filter(a=>Array.isArray(a.placement_keys)&&(a.placement_keys.includes('all')||a.placement_keys.includes(key)));}
function draw(key){const state=slots.get(key);if(!state)return;const candidates=matching(key);if(!candidates.length){state.el.hidden=true;return;}const ad=candidates[state.index%candidates.length];let url;try{url=new URL(ad.destination_url);if(url.protocol!=='https:')throw new Error();}catch(_){state.el.hidden=true;return;}
 const img=state.el.querySelector('img'),link=state.el.querySelector('a'),copy=state.el.querySelector('.ad-slide-copy'),title=copy.querySelector('b'),advertiser=copy.querySelector('small'),dots=state.el.querySelector('.ad-carousel-dots');
 img.src=db.storage.from('taskpula-ads').getPublicUrl(ad.image_path).data.publicUrl;img.alt=ad.title+' advertisement';title.textContent=ad.title;advertiser.textContent=ad.advertiser_name;link.href=url.href;link.onclick=()=>{db.functions.invoke('taskpula-banner-track',{body:{ad_id:ad.id,event:'click'}}).catch(()=>{});};
 dots.innerHTML=candidates.map((_,i)=>'<span class="'+(i===state.index%candidates.length?'active':'')+'"></span>').join('');state.el.hidden=false;
 db.functions.invoke('taskpula-banner-track',{body:{ad_id:ad.id,event:'impression'}}).catch(()=>{});
}
function refresh(){buildSlots();for(const [key,state] of slots){const page=key==='home'?document.querySelector('.hero')?.parentElement:key==='business'?document.getElementById('businessContact'):document.getElementById(({circle:'circlePage',tasks:'tasksPage',skillup:'skillupPage',activity:'progressPage',wallet:'walletPage',profile:'profilePage',research:'researchPage',campaigns:'campaignsPage',growth:'growthPage'})[key]);const active=key==='home'?currentView==='home':key==='business'?currentView==='business'&&!document.getElementById('businessContactDetails')?.hidden:currentView===key&&!!page&&!page.hidden;if(state.timer){clearInterval(state.timer);state.timer=null;}if(!active){state.el.hidden=true;continue;}draw(key);const count=matching(key).length;if(count>1)state.timer=setInterval(()=>{state.index=(state.index+1)%count;draw(key);},3000);}}
async function init(){try{const now=new Date().toISOString();const r=await db.from('advertisements').select('id,advertiser_name,title,image_path,destination_url,starts_at,ends_at,display_order,placement_keys').eq('status','active').in('payment_status',['paid','waived']).or('starts_at.is.null,starts_at.lte.'+now).or('ends_at.is.null,ends_at.gt.'+now).order('display_order').order('created_at',{ascending:false});if(r.error)throw r.error;ads=(r.data||[]).filter(a=>a.image_path&&Array.isArray(a.placement_keys)&&/^https:\/\//i.test(a.destination_url||''));refresh();}catch(e){console.warn('TaskPula advertising unavailable:',e.message);}}
window.addEventListener('taskpula:viewchange',e=>{currentView=e.detail?.view||'home';refresh();});
const observer=new MutationObserver(()=>{if(document.getElementById('businessContactDetails')&&!slots.has('business'))refresh();});observer.observe(document.body,{childList:true,subtree:true});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();else for(const s of slots.values()){if(s.timer)clearInterval(s.timer);s.timer=null;}});
init();
})();