(function () {
  'use strict';
  const SUPABASE_URL = 'https://vmzsjkoandjqlzjvckqj.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_7JZSxUeUm6nO2VQA16Wnkw_Oo_gxvhZ';
  const EVIDENCE_BUCKET = 'task-evidence';
  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  // Share one Supabase client across the member app and admin dashboard.
  window.taskPulaSupabase = client;
  const $ = id => document.getElementById(id);
  const money = n => 'P ' + Number(n || 0).toFixed(2);
  const safe = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let mode = 'signup', recoveryMode = false, confirmationPending = false, currentUser = null, tasks = [], pendingTaskDetails = [], submissions = [], transactions = [], profile = null, walletLoadError = null, loadErrors = [], filter = 'shopping', favoritesOnly = false, hiddenOnly = false, taskSearch = '', taskSort = 'recommended', appLoadPromise = null;
  const taskPrefs = (()=>{try{return JSON.parse(localStorage.getItem('taskpula-task-preferences')||'{\"favorites\":[],\"hidden\":[]}')}catch(_){return {favorites:[],hidden:[]}}})();
  function saveTaskPrefs(){try{localStorage.setItem('taskpula-task-preferences',JSON.stringify(taskPrefs))}catch(_){}}
  function toast(message) { $('toast').textContent = message; $('toast').classList.add('show'); window.setTimeout(() => $('toast').classList.remove('show'), 2600); }
  async function signOut(){const controls=[$('headerSignOutBtn'),$('adminSignOutBtn'),$('signOutBtn')].filter(Boolean);controls.forEach(b=>b.disabled=true);try{const result=await client.auth.signOut();if(result.error)throw result.error;currentUser=null;window.taskPulaHasSession=false;window.taskPulaIsAdmin=false;$('appPanel').hidden=true;$('circlePage').hidden=true;$('adminPanel').hidden=true;$('authPanel').hidden=true;$('headerSignOutBtn').hidden=true;$('adminEntry').hidden=true;$('menuAdminItem').hidden=true;document.body.classList.remove('admin-mode');window.taskPulaNavigate?.('home');toast('You have signed out securely.');}catch(error){controls.forEach(b=>b.disabled=false);toast(error.message||'Could not sign out. Please try again.');}}
  window.taskPulaSignOut=signOut;
  $('headerSignOutBtn')?.addEventListener('click',signOut);
  function authMessage(message, error) { $('authMessage').textContent = message; $('authMessage').classList.toggle('error', !!error); }
  function setMode(next) {
    recoveryMode = false; $('loginTab').hidden = false; $('signupTab').hidden = false; $('password').placeholder = ''; mode = next; $('loginTab').classList.toggle('active', mode === 'login'); $('signupTab').classList.toggle('active', mode === 'signup'); $('forgotPassword').hidden = mode !== 'login';
    $('nameField').hidden = mode !== 'signup'; $('displayName').required = mode === 'signup'; $('resendConfirmation').hidden = mode !== 'login' || !confirmationPending;
    $('authSubmit').textContent = mode === 'login' ? 'Sign in' : 'Create account';
    $('password').autocomplete = mode === 'login' ? 'current-password' : 'new-password';
    authMessage(mode === 'login' ? 'Sign in to access live tasks and your wallet.' : 'Create your free TaskPula account with an email address.');
  }
  window.taskPulaSetAuthMode = setMode;
  $('loginTab').addEventListener('click', () => setMode('login'));
  $('signupTab').addEventListener('click', () => setMode('signup'));
  $('resendConfirmation').addEventListener('click', async () => {
    const email=$('email').value.trim().toLowerCase(),button=$('resendConfirmation');
    if(!email){authMessage('Enter the email address used to create your account.',true);$('email').focus();return;}
    button.disabled=true;button.textContent='Sending confirmation…';
    try{const result=await client.auth.resend({type:'signup',email,options:{emailRedirectTo:window.location.origin+window.location.pathname}});if(result.error)throw result.error;authMessage('A new confirmation email has been requested for '+email+'. Check your inbox and spam folder, then open the confirmation link before signing in.');}
    catch(error){authMessage(error.message||'Could not resend the confirmation email. Wait a moment and try again.',true);}
    finally{button.disabled=false;button.textContent='Resend confirmation email';}
  });
  $('forgotPassword').addEventListener('click', async () => {
    const email = $('email').value.trim().toLowerCase();
    if (!email) { authMessage('Enter your email address first, then choose Forgot password.', true); $('email').focus(); return; }
    const button = $('forgotPassword'); button.disabled = true; button.textContent = 'Sending reset link…';
    try {
      const result = await client.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + window.location.pathname });
      if (result.error) throw result.error;
      authMessage('If an account exists for ' + email + ', a password reset link has been sent. Open it on this device, then enter your new password here.');
    } catch (error) { authMessage(error.message || 'Could not send the reset email. Please try again.', true); }
    finally { button.disabled = false; button.textContent = 'Forgot password?'; }
  });
  $('authForm').addEventListener('submit', async event => {
    event.preventDefault();
    const email = $('email').value.trim().toLowerCase(), password = $('password').value, name = $('displayName').value.trim(), button = $('authSubmit');
    button.disabled = true; button.textContent = mode === 'login' ? 'Signing in…' : 'Creating account…';
    if(mode==='signup')window.taskPulaTrackEvent?.('registration_started','platform','registration','email_password');
    try {
      if (recoveryMode) {
        const result = await client.auth.updateUser({password});
        if (result.error) throw result.error;
        recoveryMode = false; $('password').value = ''; $('password').placeholder = '';
        $('loginTab').hidden = false; $('signupTab').hidden = false; setMode('login');
        authMessage('Your password has been updated. You can now sign in with your new password.');
      } else if (mode === 'signup') {
        const redirect = window.location.origin + window.location.pathname;
        const result = await client.auth.signUp({email, password, options:{data:{display_name:name},emailRedirectTo:redirect}});
        if (result.error) throw result.error;
        window.taskPulaTrackEvent?.('registration_completed','platform','registration','email_password');
        if (result.data.session) { currentUser = result.data.user; await showApp(); }
        else { confirmationPending=true; setMode('login'); $('email').value = email; authMessage('Account created. Check your inbox and spam folder for the confirmation link sent to ' + email + '. Open that link to verify your email, then return here to sign in.'); }
      } else {
        const result = await client.auth.signInWithPassword({email,password});
        if (result.error) throw result.error;
        currentUser = result.data.user; await showApp();
      }
    } catch (error) { authMessage(error.message || 'Unable to complete authentication. Please try again.', true); }
    finally { button.disabled = false; button.textContent = mode === 'login' ? 'Sign in' : 'Create account'; }
  });
  async function loadData() {
    const uid = currentUser?.id;
    if (!uid) throw new Error('Your sign-in session is unavailable. Please sign in again.');
    const loadSection = async (name, buildQuery) => {
      let result = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        try { result = await buildQuery(); }
        catch (error) { result = { data: null, error }; }
        if (!result?.error) break;
        if (attempt === 0) await new Promise(resolve => window.setTimeout(resolve, 350));
      }
      return { name, data: result?.data ?? null, error: result?.error ?? null };
    };
    const results = await Promise.all([
      loadSection('Profile', () => client.from('profiles').select('display_name,phone').eq('id',uid).maybeSingle()),
      loadSection('Tasks', () => client.from('tasks').select('id,title,description,category,reward_amount,currency,instructions,proof_requirements,ends_at,sponsor_id,campaign_id,created_at').eq('status','active').or('ends_at.is.null,ends_at.gt.' + new Date().toISOString()).order('created_at',{ascending:false})),
      loadSection('Submission history', () => client.from('task_submissions').select('id,task_id,status,created_at,note,rejection_reason').eq('user_id',uid).order('created_at',{ascending:false})),
      loadSection('BWP wallet', () => client.from('wallet_transactions').select('id,amount,currency,transaction_type,description,created_at').eq('user_id',uid).order('created_at',{ascending:false}))
    ]);
    profile = results[0].data;
    tasks = results[1].data || [];
    submissions = results[2].data || [];
    const submittedTaskIds=[...new Set(submissions.map(item=>item.task_id).filter(Boolean))];
    if(submittedTaskIds.length){const historyTasks=await client.from('tasks').select('id,category,reward_amount,currency').in('id',submittedTaskIds);pendingTaskDetails=[...tasks,...(historyTasks.error?[]:(historyTasks.data||[]))];}else pendingTaskDetails=tasks.slice();
    transactions = results[3].data || [];
    walletLoadError = results[3].error?.message || null;
    loadErrors = results.filter(item => item.error).map(item => item.name + ': ' + item.error.message);
  }
  async function showApp() {
    if(currentUser?.email_confirmed_at){confirmationPending=false;$('resendConfirmation').hidden=true;try{const key='tp-email-verified-'+currentUser.id;if(!sessionStorage.getItem(key)){window.taskPulaTrackEvent?.('email_verification_completed','platform','account','email');sessionStorage.setItem(key,'1');}}catch(_){}}
    if (appLoadPromise) return appLoadPromise;
    appLoadPromise = (async () => {
      $('authPanel').hidden = true; $('appPanel').hidden = true; window.taskPulaHasSession = true;
      const homeAction=document.querySelector('.hero-actions [data-open-view]');
      if(homeAction){homeAction.dataset.openView='dashboard';homeAction.textContent='Open my dashboard';}
      try {
        await loadData();
        render();
        window.taskPulaNavigate?.('home');
      } catch (error) {
        $('authPanel').hidden = true; $('appPanel').hidden = false;
        $('appPanel').querySelectorAll('.member-page').forEach(page=>{page.hidden=page.id!=='memberHomePage';});
        let notice=$('accountLoadError');
        if(!notice){notice=document.createElement('div');notice.id='accountLoadError';notice.className='empty';$('memberHomePage').prepend(notice);}
        notice.innerHTML='<b>Your workspace could not finish loading.</b><p>Check your internet connection and try again. Your account and wallet records have not been changed.</p><button class="smallbtn" type="button" id="retryAccountLoad">Try again</button>';
        $('retryAccountLoad').onclick=async()=>{notice.textContent='Retrying…';await showApp();};
        window.taskPulaNavigate?.('dashboard');
        toast(error.message || 'Could not load your account workspace.');
      } finally {
        appLoadPromise = null;
      }
    })();
    return appLoadPromise;
  }
  function render() {
    const bwpTransactions = transactions.filter(item => String(item.currency || 'BWP').toUpperCase() === 'BWP');
    $('balance').textContent = walletLoadError ? 'Unavailable' : money(bwpTransactions.reduce((sum,item) => sum + Number(item.amount || 0),0));
    const pendingPurchase=submissions.filter(item=>item.status==='pending').map(item=>pendingTaskDetails.find(task=>task.id===item.task_id)).filter(task=>task&&String(task.category||'').toLowerCase()==='shopping'&&String(task.currency||'BWP').toUpperCase()==='BWP');
    let pendingCard=$('walletPendingCredits');
    if(!pendingCard){pendingCard=document.createElement('section');pendingCard.id='walletPendingCredits';pendingCard.className='member-card';const balanceCard=$('walletPage')?.querySelector('.wallet-page-card');if(balanceCard)balanceCard.insertAdjacentElement('afterend',pendingCard);}
    if(pendingCard)pendingCard.innerHTML='<p class="eyebrow">AWAITING VERIFICATION</p><h3>Pending purchase rewards</h3><div class="stats"><div><b>'+pendingPurchase.length+'</b><small>Pending submissions</small></div><div><b>'+money(pendingPurchase.reduce((sum,task)=>sum+Number(task.reward_amount||0),0))+'</b><small>Estimated pending BWP</small></div></div><p class="subtle">These amounts are estimates only. They are not available wallet funds and are credited only after approval.</p>';
    $('submitted').textContent = submissions.length;
    $('pending').textContent = submissions.filter(x => x.status === 'pending').length;
    $('approved').textContent = submissions.filter(x => x.status === 'approved').length;
    renderTasks(); renderMemberPages(); renderLoadStatus();
  }
  function renderLoadStatus() {
    const home = $('memberHomePage');
    if (!home) return;
    let notice = $('accountLoadError');
    if (!loadErrors.length) { notice?.remove(); return; }
    if (!notice) { notice = document.createElement('div'); notice.id = 'accountLoadError'; notice.className = 'account-load-warning'; home.prepend(notice); }
    notice.innerHTML = '<b>Some account information is temporarily unavailable.</b><p>' + safe(loadErrors.join(' · ')) + '</p><button class="smallbtn" type="button" id="retryAccountLoad">Retry failed requests</button>';
    $('retryAccountLoad').onclick = async event => { event.currentTarget.disabled = true; event.currentTarget.textContent = 'Retrying…'; await showApp(); };
  }
  function renderMemberPages() {
    const bwpTransactions = transactions.filter(item => String(item.currency || 'BWP').toUpperCase() === 'BWP');
    const walletRows=bwpTransactions.map(item=>'<div class="history-item"><span><b>'+safe(item.description||item.transaction_type)+'</b><br><small>'+new Date(item.created_at).toLocaleDateString()+' · BWP</small></span><b>'+(Number(item.amount)>0?'+':'')+money(item.amount)+'</b></div>').join('');
    $('walletActivity').innerHTML=walletLoadError ? '<div class="empty">Wallet activity is unavailable. Your balance is hidden until the ledger can be loaded safely.</div>' : (walletRows||'<div class="empty">No BWP wallet transactions yet.</div>');
    const progressRows=submissions.map(item=>{const task=tasks.find(t=>t.id===item.task_id);return '<div class="history-item"><span><b>'+safe(task?task.title:'Task submission')+'</b><br><small>'+new Date(item.created_at).toLocaleDateString()+(item.rejection_reason?' · '+safe(item.rejection_reason):'')+'</small></span><i class="status">'+safe(item.status)+'</i></div>';}).join('');
    $('submissionHistory').innerHTML=progressRows||'<div class="empty">You have not submitted any activities yet.</div>';
    $('profilePageBody').innerHTML='<div class="profile-summary"><div class="profile-avatar">♙</div><div><p class="eyebrow">TASKPULA ACCOUNT</p><h3>'+safe(profile&&profile.display_name||currentUser.email)+'</h3><p class="subtle">'+safe(currentUser.email)+'</p></div></div><div class="profile-details"><div><small>Display name</small><b>'+safe(profile&&profile.display_name||'Not set')+'</b></div><div><small>Phone</small><b>'+safe(profile&&profile.phone||'Not provided')+'</b></div></div><section class="profile-wallet-access"><div><p class="eyebrow">REWARDS & PAYOUTS</p><b>Wallet and withdrawals</b><p class="subtle">View approved rewards, transaction history and payout requests.</p></div><button class="primary" id="openWalletFromProfile" type="button">Open Wallet</button></section><button class="primary profile-signout" id="signOutBtn" type="button">Sign out</button>';
    $('signOutBtn').addEventListener('click',()=>window.taskPulaSignOut?.());
    $('openWalletFromProfile').addEventListener('click',()=>window.taskPulaNavigate?.('wallet'));
    $('walletBackToProfile')?.addEventListener('click',()=>window.taskPulaNavigate?.('profile'));
    renderNotifications();
  }
  function renderNotifications() {
    const root=$('memberNotificationList'),count=$('memberNotificationCount');
    if(!root)return;
    const approved=submissions.filter(item=>item.status==='approved').map(item=>({kind:'approval',date:item.created_at,title:'Your request was approved',detail:(tasks.find(t=>t.id===item.task_id)?.title||'Your submission')+' has been approved. Check your Wallet for the transaction entry.',dateLabel:'Submitted '+new Date(item.created_at).toLocaleDateString()}));
    const cutoff=Date.now()-30*24*60*60*1000;
    const campaigns=tasks.filter(task=>task.sponsor_id&&task.created_at&&new Date(task.created_at).getTime()>=cutoff).map(task=>({kind:'campaign',date:task.created_at,title:'New campaign available',detail:task.title+' — '+(task.description||'A new sponsor-backed opportunity is available.'),dateLabel:new Date(task.created_at).toLocaleDateString()}));
    const items=[...approved,...campaigns].sort((a,b)=>new Date(b.date)-new Date(a.date)).slice(0,8);
    if(count)count.textContent=String(items.length);
    root.innerHTML=items.length?items.map(item=>'<article class="member-notice member-notice-'+item.kind+'"><div class="member-notice-topline"><b>'+safe(item.title)+'</b><small>'+safe(item.dateLabel)+'</small></div><p>'+safe(item.detail)+'</p>'+(item.kind==='campaign'?'<button class="smallbtn" type="button" data-open-campaign>View opportunities</button>':'')+'</article>').join(''):'<div class="empty">No new approvals or campaign updates yet. We will show them here when they become available.</div>';
    root.querySelectorAll('[data-open-campaign]').forEach(button=>button.addEventListener('click',()=>{closeNotificationPopover();window.taskPulaNavigate?.('campaigns');}));
  }
  function closeNotificationPopover(){const pop=$('notificationPopover'),trigger=$('notificationTrigger');if(pop)pop.hidden=true;if(trigger)trigger.setAttribute('aria-expanded','false');}
  $('notificationTrigger')?.addEventListener('click',()=>{const pop=$('notificationPopover'),trigger=$('notificationTrigger');if(!pop||!trigger)return;pop.hidden=!pop.hidden;trigger.setAttribute('aria-expanded',String(!pop.hidden));});
  $('notificationClose')?.addEventListener('click',closeNotificationPopover);
  document.addEventListener('click',event=>{const pop=$('notificationPopover'),trigger=$('notificationTrigger');if(pop&&!pop.hidden&&!pop.contains(event.target)&&!trigger?.contains(event.target))closeNotificationPopover();});
  document.addEventListener('keydown',event=>{if(event.key==='Escape')closeNotificationPopover();});
  function renderTasks() {
    const root = $('taskCards');
    let visible = tasks.filter(t => filter === 'all' || (filter === 'other' ? !['shopping','survey'].includes(String(t.category||'').toLowerCase()) : String(t.category||'').toLowerCase() === filter));
    const q = taskSearch.trim().toLowerCase();
    if(q) visible=visible.filter(t=>[t.title,t.description,t.category,t.instructions,t.proof_requirements].some(v=>String(v||'').toLowerCase().includes(q)));
    if(favoritesOnly) visible=visible.filter(t=>taskPrefs.favorites.includes(t.id));
    if(hiddenOnly) visible=visible.filter(t=>taskPrefs.hidden.includes(t.id));
    if(!hiddenOnly) visible=visible.filter(t=>!taskPrefs.hidden.includes(t.id));
    if(taskSort==='reward-high') visible.sort((a,b)=>Number(b.reward_amount||0)-Number(a.reward_amount||0));
    else if(taskSort==='reward-low') visible.sort((a,b)=>Number(a.reward_amount||0)-Number(b.reward_amount||0));
    else if(taskSort==='name') visible.sort((a,b)=>String(a.title||'').localeCompare(String(b.title||'')));
    $('taskResultCount').textContent = visible.length + (visible.length===1?' opportunity':' opportunities') + (hiddenOnly?' · hidden':' available');
    root.innerHTML = '';
    if (!visible.length) { const purchaseOnly = filter === 'shopping' && !q && !favoritesOnly && !hiddenOnly; root.innerHTML = '<div class="empty task-empty-state"><b>' + (purchaseOnly ? 'No purchase rewards are live right now.' : 'No matching opportunities found.') + '</b><p>' + (purchaseOnly ? 'New sponsored purchase offers will appear here when they are published. You can refresh this page later.' : 'Try clearing your search, changing the category or restoring a hidden offer.') + '</p>' + (purchaseOnly ? '<button class="smallbtn" type="button" data-empty-refresh>Refresh offers</button>' : '') + '</div>'; root.querySelector('[data-empty-refresh]')?.addEventListener('click', async () => { const b=root.querySelector('[data-empty-refresh]'); b.disabled=true; b.textContent='Refreshing…'; try { await loadData(); render(); } catch(error) { toast(error.message || 'Could not refresh offers.'); } }); return; }
    visible.forEach(task => {
      const isPurchase = String(task.category||'').toLowerCase() === 'shopping';
      const hasBwpCashReward = isPurchase && String(task.currency||'BWP').toUpperCase() === 'BWP';
      const card = document.createElement('article'); card.className = 'task-card' + (isPurchase ? ' purchase-card' : '');
      card.dataset.category = String(task.category||'').toLowerCase(); card.dataset.taskId = task.id;
      const icon = isPurchase ? 'PURCHASE' : String(task.category||'').toLowerCase() === 'survey' ? 'RESEARCH' : 'ACTIVITY';
      const favorite=taskPrefs.favorites.includes(task.id);
      const submission=submissions.find(item=>item.task_id===task.id);
      const reviewState=submission ? (submission.status==='approved'?'Approved':submission.status==='pending'?'Proof under review':submission.status==='rejected'?'Resubmit proof':'Submitted') : '';
      card.innerHTML = '<div class="task-thumb">' + icon + '</div><div class="task-info"><div class="task-card-topline"><span class="task-tag">' + (hasBwpCashReward?'PURCHASE REWARD · BWP':'PARTICIPATION · TERMS APPLY') + '</span><button class="task-favorite" type="button" aria-label="'+(favorite?'Remove from':'Add to')+' favorites" aria-pressed="'+favorite+'">'+(favorite?'★':'☆')+'</button></div><h3>' + safe(task.title) + '</h3><p>' + safe(task.description || '') + '</p>' + (isPurchase?'<div class="purchase-mini-flow"><span>Buy</span><i></i><span>Submit proof</span><i></i><span>Verify</span><i></i><span>Wallet</span></div>':'') + '<div class="task-bottom"><span class="reward">' + (hasBwpCashReward?'+' + money(task.reward_amount):'Review terms') + '</span><button class="smallbtn" type="button">'+(isPurchase?'View purchase':'View details')+'</button></div>' + (reviewState?'<span class="purchase-review-state">'+safe(reviewState)+'</span>':'') + '<button class="task-hide" type="button">'+(hiddenOnly?'Restore to feed':'Hide this opportunity')+'</button></div>';
      card.querySelector('.task-favorite').addEventListener('click',()=>{const i=taskPrefs.favorites.indexOf(task.id);if(i>=0)taskPrefs.favorites.splice(i,1);else taskPrefs.favorites.push(task.id);saveTaskPrefs();renderTasks();});
      card.querySelector('.task-hide').addEventListener('click',()=>{const i=taskPrefs.hidden.indexOf(task.id);if(i>=0)taskPrefs.hidden.splice(i,1);else taskPrefs.hidden.push(task.id);saveTaskPrefs();renderTasks();});
      card.querySelector('.smallbtn').addEventListener('click', () => openTask(task.id)); root.appendChild(card);
    });
  }
  document.querySelectorAll('.filter').forEach(button => button.addEventListener('click', () => {
    document.querySelectorAll('.filter').forEach(item => item.classList.remove('active')); button.classList.add('active'); filter = button.dataset.filter; renderTasks();
  }));
  $('taskSearch').addEventListener('input',e=>{taskSearch=e.target.value;renderTasks()});
  $('taskSort').addEventListener('change',e=>{taskSort=e.target.value;renderTasks()});
  $('favoritesOnly').addEventListener('click',e=>{favoritesOnly=!favoritesOnly;hiddenOnly=false;$('showHiddenTasks').setAttribute('aria-pressed','false');e.currentTarget.setAttribute('aria-pressed',String(favoritesOnly));renderTasks()});
  $('showHiddenTasks').addEventListener('click',e=>{hiddenOnly=!hiddenOnly;favoritesOnly=false;$('favoritesOnly').setAttribute('aria-pressed','false');e.currentTarget.setAttribute('aria-pressed',String(hiddenOnly));renderTasks()});
  function openTask(id) {
    const task = tasks.find(item => item.id === id); if (!task) return;
    const exists = submissions.some(item => item.task_id === id && item.status !== 'rejected');
    const isPurchase=String(task.category||'').toLowerCase()==='shopping';
    const hasBwpCashReward=isPurchase&&String(task.currency||'BWP').toUpperCase()==='BWP';
    const rewardCopy=hasBwpCashReward?'<b>Cash reward:</b> '+money(task.reward_amount)+' BWP after approval.':'<b>Participation terms:</b> Review the activity brief for applicable terms. BWP cash rewards at launch are shown on eligible purchase campaigns.';
    const status=submissions.find(item=>item.task_id===id);
    const rejectionNotice=status&&status.status==='rejected'?'<p class="notice"><b>Previous submission needs correction:</b> '+safe(status.rejection_reason||'The reviewer requested a new submission. Review the offer requirements before trying again.')+'</p>':'';
    const offerExpiry=task.ends_at?'Offer ends: '+new Date(task.ends_at).toLocaleString():'Offer end date: not specified';
    const purchaseSteps='<div class="purchase-journey" aria-label="Purchase reward journey"><div class="journey-step is-done"><span>1</span><b>Purchase</b><small>Buy the listed item</small></div><div class="journey-step '+(status?'is-done':'is-current')+'"><span>2</span><b>Submit proof</b><small>Upload receipt or photo</small></div><div class="journey-step '+(status?'is-current':'')+'"><span>3</span><b>Verification</b><small>TaskPula review</small></div><div class="journey-step '+(status&&status.status==='approved'?'is-done':'')+'"><span>4</span><b>BWP wallet</b><small>After approval</small></div></div>';
    $('taskModalBody').innerHTML = '<div class="modal-content '+(isPurchase?'purchase-modal':'')+'"><p class="eyebrow">' + (isPurchase?'TASKPULA PURCHASE REWARD':safe(task.category)+' TASK') + '</p><h2>' + safe(task.title) + '</h2><p>' + safe(task.description || '') + '</p>' + (isPurchase?purchaseSteps:'') + rejectionNotice + '<div class="notice"><b>'+(isPurchase?'How to qualify':'Instructions')+'</b><br>' + safe(task.instructions || (isPurchase?'Purchase the listed item, then submit clear proof of purchase.':'Complete the task as described by the sponsor.')) + '<br><br><b>'+(isPurchase?'Proof required':'Evidence required')+'</b><br>' + safe(task.proof_requirements || (isPurchase?'Upload a clear photo of your purchase receipt or other requested proof.':'Upload a clear photo of your evidence.')) + '<br><br>' + rewardCopy + '<br><br><b>Availability:</b> '+safe(offerExpiry)+'<br><br><b>Important:</b> Review all purchase and evidence conditions before spending. A pending submission is not a wallet credit.</div>' +
      (exists ? '<p class="notice">'+(status&&status.status==='approved'?'Your proof has been approved. Check your BWP wallet ledger for the reward entry.':status&&status.status==='rejected'?'Your previous proof was not approved. Review the requirements and submit again.':'Your proof is submitted and awaiting verification. Rewards are not credited before approval.')+'</p>' :
      '<form id="proofForm"><label class="formlabel" for="proofNote">'+(isPurchase?'Purchase details (optional)':'Note (optional)')+'</label><textarea class="textarea" id="proofNote" maxlength="1000" placeholder="'+(isPurchase?'Add any details the reviewer should know…':'Add a note for the reviewer…')+'"></textarea><label class="formlabel" for="proofFile">'+(isPurchase?'Upload purchase proof':'Evidence photo')+'</label><input class="input" id="proofFile" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" required><p class="subtle">Private upload · JPEG, PNG or WebP · maximum 3 MB. Avoid sensitive documents.</p><button class="primary" id="proofSubmit">'+(isPurchase?'Submit purchase proof':'Submit proof for review')+'</button></form>') + '</div>';
    $('taskModal').showModal(); if (!exists) $('proofForm').addEventListener('submit', event => submitProof(event,task));
  }
  window.taskPulaOpenTask = openTask;
  async function submitProof(event,task) {
    event.preventDefault(); const file = $('proofFile').files[0]; if (!file) return;
    if (!['image/jpeg','image/png','image/webp'].includes(file.type)) { toast('Use a JPEG, PNG or WebP image.'); return; }
    if (file.size > 3*1024*1024) { toast('Evidence must be 3 MB or smaller.'); return; }
    const button = $('proofSubmit'); button.disabled = true; button.textContent = 'Uploading securely…';
    const sid = crypto.randomUUID(), ext = file.type === 'image/jpeg' ? 'jpg' : file.type === 'image/png' ? 'png' : 'webp', path = currentUser.id + '/' + sid + '.' + ext;
    let uploaded = false;
    try {
      const upload = await client.storage.from(EVIDENCE_BUCKET).upload(path,file,{contentType:file.type,upsert:false}); if (upload.error) throw upload.error;
      uploaded = true;
      const insert = await client.from('task_submissions').insert({id:sid,task_id:task.id,user_id:currentUser.id,evidence_path:path,note:$('proofNote').value.trim()});
      if (insert.error) throw insert.error;
      window.taskPulaTrackEvent?.('task_submitted','tasks','task',task.id);
      if(task.campaign_id)window.taskPulaTrackEvent?.('campaign_participation','campaigns','campaign',task.campaign_id);
      $('taskModal').close(); await loadData(); render(); toast('Proof submitted successfully. Your reward remains pending until verification.');
    } catch (error) {
      if (uploaded) { try { await client.storage.from(EVIDENCE_BUCKET).remove([path]); } catch (_) {} }
      button.disabled = false; button.textContent = 'Try submission again'; toast(error.message || 'Submission failed. Please try again.');
    }
  }
  function openWallet(){window.taskPulaNavigate?.('wallet');}
  function openProfile(){window.taskPulaNavigate?.('profile');}
  $('walletBtn')?.addEventListener('click',openWallet);
  $('profileBtn').addEventListener('click',()=>{if(currentUser)openProfile();else window.taskPulaNavigate?.('join');});
  $('refreshTasks').addEventListener('click',async()=>{try{await loadData();render();toast('Tasks and account activity refreshed.');}catch(error){toast(error.message||'Refresh failed.');}});
  client.auth.onAuthStateChange((event,session)=>{window.setTimeout(async()=>{
    if (event === 'PASSWORD_RECOVERY') {
      recoveryMode = true; currentUser = session?.user || null;
      $('appPanel').hidden = true; $('authPanel').hidden = false;
      $('loginTab').hidden = true; $('signupTab').hidden = true; $('nameField').hidden = true;
      $('password').value = ''; $('password').placeholder = 'Enter your new password'; $('password').autocomplete = 'new-password';
      $('authSubmit').textContent = 'Save new password'; $('forgotPassword').hidden = true;
      authMessage('Choose a new password with at least 8 characters, then tap Save new password.');
      return;
    }
    currentUser=session?session.user:null;window.taskPulaHasSession=!!currentUser;
    if(currentUser) await showApp();
    else {$('appPanel').hidden=true;$('circlePage').hidden=true;$('adminPanel').hidden=true;$('authPanel').hidden=true;$('headerSignOutBtn').hidden=true;window.taskPulaIsAdmin=false;document.body.classList.remove('admin-mode');window.taskPulaNavigate?.('home');}
  },0);});
  client.auth.getSession().then(({data,error})=>{if(error){authMessage(error.message,true);return;}currentUser=data.session?data.session.user:null;window.taskPulaHasSession=!!currentUser;if(currentUser)showApp();else setMode('signup');});
  if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();