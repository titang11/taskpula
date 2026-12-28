(function(){
'use strict';
const shell=document.querySelector('.shell'),main=document.getElementById('mainContent');
if(!shell||!main)return;
const phone='+26771725678';
const pages={
privacy:{title:'Privacy Policy',intro:'How TaskPula handles information used to operate the platform.',sections:[
['Information we handle','Depending on the features you use, TaskPula may process account details such as your name and email address, profile contact details, task and research submissions, uploaded evidence, course credentials, wallet ledger entries and payout request details.'],
['Why information is used','Information is used to create and secure accounts, deliver member features, review submissions, administer rewards, prevent misuse, provide customer support and meet applicable legal obligations.'],
['Evidence and financial records','Purchase evidence and payout details are restricted to the workflows that need them, including authorised review and payment administration. SkillUp credentials and points are kept separate from cash rewards and the BWP wallet.'],
['Sharing and service providers','Information may be processed by the technology providers required to operate TaskPula, including authentication, hosting, storage and database services. TaskPula does not publish members’ private submissions as public content.'],\n['Optional analytics','If you allow analytics, TaskPula records limited usage events such as section visits, external link opens and referral-link visits. A short-lived browser-session identifier is combined with network and browser signals and hashed on the server. Raw IP addresses and full browsing URLs are not stored in the analytics event table. Analytics are not used to calculate wallet rewards, approve submissions or make payout decisions. You can decline analytics; core platform features remain available.'],
['Security and retention','TaskPula applies access controls to protect member information. Information is retained only for operational, security, dispute-resolution and legal purposes for as long as reasonably necessary. No system can guarantee absolute security.'],
['Your choices and requests','You may request access, correction or deletion of personal information, subject to records that must be retained for security, financial, dispute or legal reasons. Contact TaskPula using the contact details below.'],
['Contact','TaskPula, Block 3, Gaborone, Botswana. Phone / WhatsApp: '+phone+'.']
]},
terms:{title:'Terms of Use',intro:'Rules for using the TaskPula platform and its participation features.',sections:[
['Eligibility and accounts','You must provide accurate information, keep your sign-in credentials private and meet any age, location or other eligibility conditions shown for a particular opportunity. One person must not create or operate accounts for another person without authorisation.'],
['Platform participation','Use TaskPula lawfully and follow the instructions and eligibility conditions attached to each activity. Do not submit false, altered, duplicate or misleading evidence, manipulate participation, interfere with platform security or impersonate another person.'],
['Rewards and verification','A submission is not an approval or a promise of payment. Cash rewards are considered only for eligible, funded purchase opportunities and are credited to the BWP wallet only after the required review and approval.'],
['SkillUp','SkillUp is a learning and development programme. SkillUp points and rankings are non-cash and are not wallet funds, withdrawable money or purchase rewards.'],
['Research and campaigns','Research incentives, campaign participation and digital growth opportunities are governed by the specific instructions and eligibility terms displayed for each activity.'],
['Suspension and review','TaskPula may pause or reject activity where evidence is incomplete, inconsistent, suspected to be fraudulent, outside the campaign rules or otherwise non-compliant. Account restrictions should be proportionate to the issue and may be reviewed through support.'],
['Changes and contact','Feature availability and these terms may change as the service develops. For questions, contact TaskPula at Block 3, Gaborone, Botswana, phone / WhatsApp '+phone+'.']
]},
rewards:{title:'Purchase Rewards Policy',intro:'How a purchase-based reward moves from an offer to an approved BWP wallet entry.',sections:[
['Before purchasing','Read the complete offer, participating business, product, dates, purchase conditions, reward amount and proof requirements before spending money. Only offers marked live and available are eligible.'],
['Submit proof','After a qualifying purchase, submit the requested receipt or other evidence through the relevant TaskPula offer. Evidence must be clear, genuine, complete and match the offer conditions.'],
['Review','Submissions remain pending until reviewed. TaskPula may reject evidence that is unreadable, incomplete, duplicated, outside the offer period, inconsistent with the purchase conditions or otherwise ineligible.'],
['Approval and wallet credit','An approved reward is recorded in the member’s BWP wallet ledger. Submitting proof does not itself create a wallet credit. Do not treat a pending submission as available funds.'],
['Rejected submissions','Where a reason is provided, review it in Activity and follow the instructions shown. Resubmission is available only where the offer and submission status permit it.'],
['Offer limits and funding','Each offer may have limited funding, quantities, eligibility rules and an end date. An offer may close when its terms or funded capacity are exhausted.'],
['Separate programmes','SkillUp points are non-cash. Advertising impressions, clicks and viewing an advertisement do not earn cash rewards in the current launch model.']
]},
withdrawals:{title:'Wallet and Withdrawal Policy',intro:'How approved BWP rewards and payout requests are handled.',sections:[
['Wallet balance','The wallet displays approved reward ledger entries. Pending purchase submissions and SkillUp points are not available wallet funds.'],
['Requesting a payout','Eligible members may submit a payout request using a method shown in the wallet, currently Orange Money, bank transfer or MyZaka. Enter accurate recipient and reference details.'],
['Review and payment','A submitted request is a request for review, not proof that a payment has been made. Requests may be checked against the available ledger balance, account details, fraud controls and operational requirements.'],
['Processing expectations','Processing times, minimums, fees and availability may depend on the payment method and operational checks. TaskPula does not promise a fixed processing time unless one is explicitly displayed for a particular payout.'],
['Errors and support','If a payout request appears incorrect or remains unresolved, contact TaskPula and provide the relevant request reference. Never share your password or one-time authentication codes.'],
['Contact','TaskPula, Block 3, Gaborone, Botswana. Phone / WhatsApp: '+phone+'.']
]},
help:{title:'Help Centre',intro:'Quick answers for members and businesses.',sections:[
['How do I join?','Choose Join / Sign in, create an account using an email address and password, and follow any email verification instructions shown by the sign-in service.'],
['How do purchase rewards work?','Open Purchase rewards, read the offer conditions, make the qualifying purchase, submit the required proof and wait for review. Only approved rewards are credited to the BWP wallet.'],
['What proof do I need?','Follow the exact evidence requirements shown on the offer. Usually the evidence must clearly show the purchase details requested by the sponsor.'],
['How long does verification take?','Review times depend on the campaign and review workload. TaskPula does not promise a fixed review time unless one is displayed on the offer.'],
['Why was my submission rejected?','Open Activity and review the status and any reason provided. If the offer permits another submission, follow the instructions shown.'],
['How do I request a withdrawal?','Open Wallet, choose Request a payout, select an available method and submit the correct recipient details. The request remains subject to administrator review.'],
['How does SkillUp work?','Complete a course from the SkillUp catalogue and submit its official credential link or permitted evidence. Points are awarded only after verification and are non-cash.'],
['How do I recover my account?','Use Forgot password on the sign-in screen and follow the recovery instructions sent by the authentication service.'],
['How can a business contact TaskPula?','Use Business enquiries in the navigation menu or contact TaskPula by phone / WhatsApp at '+phone+'.']
]}
};
const footer=document.createElement('footer');footer.id='taskpulaFooter';footer.className='taskpula-footer';footer.innerHTML='<div><b>TASKPULA</b><p>Research, campaigns and verified community participation — Botswana first.</p></div><nav aria-label="Footer links"><button data-legal="help">Help Centre</button><button data-legal="rewards">Purchase Rewards</button><button data-legal="withdrawals">Wallet & Withdrawals</button><button data-legal="privacy">Privacy</button><button data-legal="terms">Terms</button></nav><small>© '+new Date().getFullYear()+' TaskPula · Block 3, Gaborone, Botswana · <a href="https://wa.me/26771725678" target="_blank" rel="noopener noreferrer">WhatsApp support</a></small>';
shell.appendChild(footer);
const panel=document.createElement('section');panel.id='legalPage';panel.className='legal-page';panel.hidden=true;panel.innerHTML='<button type="button" class="linkbtn" id="legalBack">← Back to TaskPula</button><div id="legalContent"></div>';main.appendChild(panel);
function show(key){const page=pages[key];if(!page)return;['.hero','#publicLanding','#businessContact','#authPanel','#appPanel','#adminPanel','#circlePage'].forEach(sel=>{const el=document.querySelector(sel);if(el)el.hidden=true;});document.body.classList.remove('taskpula-home-view');panel.hidden=false;window.dispatchEvent(new CustomEvent('taskpula:viewchange',{detail:{view:'legal'}}));document.getElementById('legalContent').innerHTML='<p class="eyebrow">TASKPULA INFORMATION</p><h1>'+page.title+'</h1><p class="legal-intro">'+page.intro+'</p>'+page.sections.map(([h,p])=>'<section><h2>'+h+'</h2><p>'+p+'</p></section>').join('')+'<p class="legal-meta">Effective date: 27 December 2026 · Review these documents periodically as the service develops.</p>';window.scrollTo({top:0,behavior:'smooth'});};
document.addEventListener('click',e=>{const b=e.target.closest('[data-legal]');if(b)show(b.dataset.legal);});
panel.querySelector('#legalBack').addEventListener('click',()=>{panel.hidden=true;window.taskPulaNavigate?.('home');});
window.taskPulaShowLegal=show;
})();