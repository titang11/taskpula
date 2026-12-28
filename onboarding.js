(function(){
'use strict';
const $=id=>document.getElementById(id);
const steps=[
 {title:'Create your account',body:'Use your name, email address and a unique password. Keep access to your email because TaskPula uses it to confirm your account.'},
 {title:'Verify your email',body:'Open the confirmation message sent by TaskPula and follow its link. Return to TaskPula and sign in after confirmation.'},
 {title:'Complete your profile',body:'Add the member details requested in My Profile and keep your contact information current. Some opportunities may have additional eligibility requirements.'},
 {title:'Explore your dashboard',body:'Purchase Rewards, TaskPula Circle, SkillUp, Research, Campaigns and Digital Growth are separate spaces. Each opportunity has its own instructions.'},
 {title:'Participate carefully',body:'Choose an opportunity, read its eligibility and requirements, then complete the activity. For purchase rewards, buy only after reviewing the offer and submit the requested proof.'},
 {title:'Track your progress',body:'Use Activity to follow submission status and review notes. Approved BWP purchase rewards appear in your Wallet ledger. SkillUp points are non-cash and activity records are not money.'}
];
let current=0,overlay=null;
function addStyles(){if($('tpOnboardingStyles'))return;const s=document.createElement('style');s.id='tpOnboardingStyles';s.textContent=`
#tpOnboardingLaunch{margin:0 16px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;width:calc(100% - 32px);padding:15px 17px;border:1px solid rgba(255,255,255,.94);border-radius:19px;background:linear-gradient(135deg,rgba(255,255,255,.92),rgba(221,235,255,.78));color:#20466f;box-shadow:0 9px 24px rgba(49,91,145,.09);text-align:left;font:inherit;cursor:pointer}
#tpOnboardingLaunch span{display:grid;gap:4px}#tpOnboardingLaunch small{color:#6a7e96;font-size:11px}
#tpOnboardingOverlay{position:fixed;z-index:10040;inset:0;display:grid;place-items:center;padding:16px;background:rgba(15,35,58,.48);backdrop-filter:blur(12px)}
#tpOnboardingDialog{width:min(100%,520px);max-height:min(84vh,680px);overflow:auto;padding:22px;border:1px solid rgba(255,255,255,.9);border-radius:25px;background:linear-gradient(145deg,#fff,rgba(236,244,255,.97));box-shadow:0 24px 80px rgba(13,40,70,.25);color:#203955}
#tpOnboardingDialog h2{margin:5px 0 8px;font-size:24px;letter-spacing:-.04em}#tpOnboardingDialog p{line-height:1.6;color:#62758d;font-size:13px}
#tpOnboardingProgress{height:6px;margin:16px 0;border-radius:10px;background:#e3ebf5;overflow:hidden}#tpOnboardingProgress span{display:block;height:100%;background:linear-gradient(90deg,#78a9ed,#276bc2);transition:width .2s}
.tp-guide-actions{display:flex;justify-content:space-between;gap:9px;margin-top:20px;flex-wrap:wrap}.tp-guide-actions button{min-height:44px;padding:10px 15px;border:1px solid #d6e2f0;border-radius:13px;background:#fff;color:#28557f;font-weight:750}.tp-guide-actions .primary{background:#236bc0;color:#fff;border-color:#236bc0}
.tp-guide-step{font-size:10px;font-weight:850;letter-spacing:.13em;color:#3474b8}
@media(max-width:430px){#tpOnboardingDialog{padding:18px;border-radius:21px}#tpOnboardingDialog h2{font-size:21px}}
`;document.head.appendChild(s);}
function render(){if(!overlay)return;const step=steps[current];overlay.querySelector('.tp-guide-step').textContent='STEP '+(current+1)+' OF '+steps.length;overlay.querySelector('h2').textContent=step.title;overlay.querySelector('[data-guide-copy]').textContent=step.body;overlay.querySelector('#tpOnboardingProgress span').style.width=((current+1)/steps.length*100)+'%';overlay.querySelector('[data-guide-back]').disabled=current===0;overlay.querySelector('[data-guide-next]').textContent=current===steps.length-1?'Finish':'Next';}
function close(){overlay?.remove();overlay=null;}
function open(){addStyles();current=0;overlay=document.createElement('div');overlay.id='tpOnboardingOverlay';overlay.innerHTML='<section id="tpOnboardingDialog" role="dialog" aria-modal="true" aria-labelledby="tpGuideTitle"><span class="tp-guide-step"></span><h2 id="tpGuideTitle"></h2><p data-guide-copy></p><div id="tpOnboardingProgress" aria-hidden="true"><span></span></div><div class="tp-guide-actions"><button type="button" data-guide-close>Close guide</button><div><button type="button" data-guide-back>Back</button> <button type="button" class="primary" data-guide-next>Next</button></div></div></section>';document.body.appendChild(overlay);render();overlay.querySelector('[data-guide-close]').onclick=close;overlay.querySelector('[data-guide-back]').onclick=()=>{current=Math.max(0,current-1);render();};overlay.querySelector('[data-guide-next]').onclick=()=>{if(current===steps.length-1){close();return;}current++;render();};overlay.addEventListener('click',e=>{if(e.target===overlay)close();});overlay.addEventListener('keydown',e=>{if(e.key==='Escape')close();});overlay.querySelector('[data-guide-next]').focus();}
function install(){const home=$('memberHomePage');if(!home||$('tpOnboardingLaunch'))return;const b=document.createElement('button');b.id='tpOnboardingLaunch';b.type='button';b.innerHTML='<span><b>New to TaskPula? Open your member guide</b><small>Learn how to find opportunities, submit proof and track progress.</small></span><strong aria-hidden="true">→</strong>';b.addEventListener('click',open);home.insertBefore(b,home.querySelector('.module-grid'));}
const app=$('appPanel');if(app)new MutationObserver(install).observe(app,{childList:true,subtree:true});install();
window.taskPulaOpenMemberGuide=open;
})();