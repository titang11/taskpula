(function(){
'use strict';
const $=id=>document.getElementById(id);
const trigger=$('menuTrigger'),menu=$('commandMenu'),scrim=$('menuScrim'),close=$('menuClose');
const themeButton=$('themeToggle');
function applyTheme(theme){
 const dark=theme==='dark';
 document.documentElement.dataset.theme=dark?'dark':'light';
 document.documentElement.style.colorScheme=dark?'dark':'light';
 if(themeButton){
   themeButton.setAttribute('aria-pressed',String(dark));
   themeButton.setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode');
   themeButton.title=dark?'Switch to light mode':'Switch to dark mode';
   const icon=themeButton.querySelector('span'),label=themeButton.querySelector('small');
   if(icon)icon.textContent=dark?'☀':'☾';
   if(label)label.textContent=dark?'Light':'Dark';
 }
 const meta=document.querySelector('meta[name="theme-color"]');
 if(meta)meta.content=dark?'#101a2a':'#eaf1fa';
}
let savedTheme='light';
try{savedTheme=localStorage.getItem('taskpula-theme')==='dark'?'dark':'light';}catch(_){}
applyTheme(savedTheme);
themeButton?.addEventListener('click',()=>{
 const next=document.documentElement.dataset.theme==='dark'?'light':'dark';
 applyTheme(next);
 try{localStorage.setItem('taskpula-theme',next);}catch(_){}
 window.dispatchEvent(new CustomEvent('taskpula:themechange',{detail:{theme:next}}));
});
window.taskPulaHasSession=!!window.taskPulaHasSession;
function syncNavigation(){menu.querySelectorAll('[data-consumer-nav]').forEach(el=>{el.hidden=!!window.taskPulaIsAdmin;});menu.querySelectorAll('[data-guest-nav]').forEach(el=>{el.hidden=!!window.taskPulaHasSession;});menu.querySelectorAll('[data-auth-nav]').forEach(el=>{el.hidden=!window.taskPulaHasSession||!!window.taskPulaIsAdmin;el.disabled=false;el.removeAttribute('aria-disabled');el.title='Member workspace';const indicator=el.querySelector('em');if(indicator)indicator.textContent='↗';});menu.querySelectorAll('[data-dashboard-nav]').forEach(el=>{el.hidden=!window.taskPulaHasSession||!!window.taskPulaIsAdmin;});menu.querySelectorAll('[data-client-nav]').forEach(el=>{el.hidden=!window.taskPulaIsAdmin;});menu.querySelectorAll('.access-status').forEach(el=>el.remove());}
if(!trigger||!menu||!scrim)return;
function show(view){
 const dashboardHero=view==='home';
 document.body.classList.toggle('taskpula-home-view',dashboardHero);
 syncNavigation();
 const hero=document.querySelector('.hero'),landing=$('publicLanding'),business=$('businessContact'),auth=$('authPanel'),app=$('appPanel'),admin=$('adminPanel'),circle=$('circlePage'),legal=$('legalPage');
 [hero,landing,business,auth,app,admin,circle,legal].forEach(el=>{if(el)el.hidden=true;});
 if(view==='home'){
   if(hero)hero.hidden=false;
   if(!window.taskPulaHasSession&&!window.taskPulaIsAdmin&&landing)landing.hidden=false;
   if(window.taskPulaHasSession&&!window.taskPulaIsAdmin&&app){
     app.hidden=false;
     app.querySelectorAll('.member-page').forEach(page=>{page.hidden=page.id!=='memberHomePage';});
     const getStarted=document.querySelector('.hero [data-open-view="join"]');
     const explore=document.querySelector('.hero [data-open-view="tasks"]');
     const heroText=document.querySelector('.hero-copy>p:not(.eyebrow)');
     if(getStarted)getStarted.hidden=true;
     if(explore)explore.textContent='View my tasks →';
     if(heroText)heroText.textContent='Your TaskPula activity, rewards and opportunities — together in one place.';
   }else{
     if(app)app.hidden=true;
     const getStarted=document.querySelector('.hero [data-open-view="join"]');
     const explore=document.querySelector('.hero [data-open-view="tasks"]');
     const heroText=document.querySelector('.hero-copy>p:not(.eyebrow)');
     if(getStarted){getStarted.hidden=false;getStarted.dataset.openView='join';getStarted.textContent='Create your free account →';}
     if(explore)explore.textContent='Explore opportunities';
     if(heroText)heroText.textContent='Discover research, brand experiences and real-world tasks. Take part, make an impact and earn rewards when your work is verified.';
   }
 }
 else if(view==='join'){if(auth)auth.hidden=false;window.taskPulaSetAuthMode?.('signup');}
 else if(view==='circle'){if(!window.taskPulaHasSession){if(auth)auth.hidden=false;window.taskPulaSetAuthMode?.('signup');const m=$('authMessage');if(m)m.textContent='Create a free account or sign in to access TaskPula Circle.';}else if(circle)circle.hidden=false;}
 else if(['dashboard','tasks','progress','wallet','profile','research','campaigns','growth','skillup'].includes(view)){
   if(!window.taskPulaHasSession||!app){if(auth)auth.hidden=false;window.taskPulaSetAuthMode?.('signup');const m=$('authMessage');if(m)m.textContent='Create a free account or sign in to access this TaskPula section.';}
   else{app.hidden=false;const target=view;const map={dashboard:'memberHomePage',tasks:'tasksPage',progress:'progressPage',wallet:'walletPage',profile:'profilePage',research:'researchPage',campaigns:'campaignsPage',growth:'growthPage',skillup:'skillupPage'};app.querySelectorAll('.member-page').forEach(page=>{page.hidden=page.id!==map[target];});}
 }
 else if(view==='admin'){const entry=$('adminEntry');if(entry&&!entry.hidden&&window.taskPulaIsAdmin&&admin){window.taskPulaOpenAdmin?.();}else{if(auth)auth.hidden=false;const m=$('authMessage');if(m)m.textContent='Admin access requires an authorized staff account.';}}
 document.querySelectorAll('.command-item').forEach(b=>{const selected=b.dataset.view===view;b.classList.toggle('selected',selected);if(selected)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
 closeMenu(false);window.dispatchEvent(new CustomEvent('taskpula:viewchange',{detail:{view}}));window.scrollTo({top:0,behavior:'smooth'});
}
function openMenu(){if(document.body.classList.contains('admin-mode'))return;syncNavigation();menu.hidden=false;menu.classList.add('open');scrim.hidden=false;trigger.setAttribute('aria-expanded','true');trigger.setAttribute('aria-label','Close TaskPula menu');menu.setAttribute('aria-hidden','false');document.body.classList.add('menu-open');close.focus();}
function closeMenu(restoreFocus=true){menu.classList.remove('open');menu.hidden=true;scrim.hidden=true;trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-label','Open TaskPula menu');menu.setAttribute('aria-hidden','true');document.body.classList.remove('menu-open');if(restoreFocus)trigger.focus();}
trigger.addEventListener('click',()=>menu.classList.contains('open')?closeMenu():openMenu());close.addEventListener('click',closeMenu);scrim.addEventListener('click',closeMenu);
menu.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const items=[...menu.querySelectorAll('button:not([hidden]):not(:disabled)')];if(!items.length)return;const first=items[0],last=items[items.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}});
menu.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>show(b.dataset.view)));
document.querySelectorAll('[data-open-view]').forEach(link=>link.addEventListener('click',e=>{e.preventDefault();show(link.dataset.openView);if(link.dataset.authMode==='login')window.taskPulaSetAuthMode?.('login');}));
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu();});
document.querySelectorAll('[data-module-link]').forEach(b=>b.addEventListener('click',()=>show(b.dataset.moduleLink)));
document.querySelectorAll('[data-scroll-to]').forEach(b=>b.addEventListener('click',()=>document.getElementById(b.dataset.scrollTo)?.scrollIntoView({behavior:'smooth',block:'start'})));
const brandHome=document.querySelector('.brand');if(brandHome)brandHome.addEventListener('click',e=>{e.preventDefault();show('home');});
window.taskPulaNavigate=show;
syncNavigation();
window.taskPulaNavigate('home');

const experienceScript=document.createElement('script');experienceScript.src='./experience.js';experienceScript.defer=true;document.body.appendChild(experienceScript);
const insightsScript=document.createElement('script');insightsScript.src='./insights.js?v=central-analytics-funnel-2';insightsScript.defer=true;document.body.appendChild(insightsScript);
const onboardingScript=document.createElement('script');onboardingScript.src='./onboarding.js?v=member-guide-1';onboardingScript.defer=true;document.body.appendChild(onboardingScript);
})();