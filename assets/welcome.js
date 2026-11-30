/* Launch animation: this app's own logo pops in and gives a small happy bounce (no greeting word), with its name
 * under it; then the child's name when no account is active yet. */
((root)=>{
 'use strict';
 const RELOAD='speech-app-launch-reload';
 function shouldWelcome({url,base,app,referrer='',navigation='navigate',reload,now=Date.now()}){
  const destination=new URL(url),scope=new URL(base),params=destination.searchParams;
  if(navigation==='back_forward'||/\/report\.html$/.test(destination.pathname)||params.has('plan'))return false;
  const valid=token=>token?.app===app&&token.path===destination.pathname&&token.expires>=now&&token.expires<=now+30000;
  if(navigation==='reload'&&valid(reload))return false;
  // Moving between this app's own pages never replays the launch.
  if(navigation==='navigate'&&referrer){try{const from=new URL(referrer);if(from.origin===scope.origin&&from.pathname.startsWith(scope.pathname))return false;}catch{}}
  return true;
 }
 if(typeof module!=='undefined')module.exports={shouldWelcome};
 if(!root.document)return;
 const script=document.currentScript,app=script.dataset.app,base=new URL('../',script.src);
 const brands={voc:['كلمة','images/logo.webp'],senb:['جملة','assets/icons/logo.webp'],taffaha:['مقطع','assets/icons/logo.webp']};
 if(!brands[app])return;
 let reload;
 try{reload=JSON.parse(sessionStorage.getItem(RELOAD));sessionStorage.removeItem(RELOAD);}catch{}
 const stateKey='speechWelcomeReload';
 try{reload||=history.state?.[stateKey];if(history.state?.[stateKey]){const state={...history.state};delete state[stateKey];history.replaceState(Object.keys(state).length?state:null,'');}}catch{}
 const enabled=shouldWelcome({url:location.href,base:base.href,app,referrer:document.referrer,navigation:performance.getEntriesByType('navigation')[0]?.type,reload});
 let connected,resolveConnection,dialog,controller,complete=!enabled;
 const connection=new Promise(resolve=>resolveConnection=resolve);
 function skipNextLoad(){
  const token={app,path:location.pathname,expires:Date.now()+30000};
  try{sessionStorage.setItem(RELOAD,JSON.stringify(token));}catch{}
  // History also survives an automatic reload when session storage is blocked.
  try{history.replaceState({...history.state,[stateKey]:token},'');}catch{}
 }
 function finish(){
  if(complete)return;complete=true;controller?.abort();dialog?.close?.();dialog?.remove();
  document.documentElement.classList.remove('suite-launch-pending');
  root.dispatchEvent(new Event('suite-welcome-done'));
 }
 root.SuiteWelcome={get pending(){return !complete;},connect(progress,create){connected={progress,create};resolveConnection(connected);return enabled&&!complete;},skipNextLoad};
 if(!enabled)return;
 document.documentElement.classList.add('suite-launch-pending');
 const wait=(ms,signal)=>new Promise((resolve,reject)=>{
  const abort=()=>{clearTimeout(timer);reject(new DOMException('Cancelled','AbortError'));};
  const timer=setTimeout(()=>{signal.removeEventListener('abort',abort);resolve();},ms);
  if(signal.aborted)abort();else signal.addEventListener('abort',abort,{once:true});
 });
 function showName(){
  dialog.dataset.phase='name';dialog.querySelector('form').hidden=false;
  dialog.querySelector('input').focus({preventScroll:true});
 }
 async function play(){
  controller?.abort();controller=new AbortController();const {signal}=controller,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  try{
   dialog.dataset.phase='loading';dialog.querySelector('form').hidden=true;const greeting=dialog.querySelector('[data-welcome-word]');greeting.textContent='';
   const stylesheet=[...document.querySelectorAll('link[rel=stylesheet]')].find(link=>link.href===new URL('welcome.css',script.src).href);
   const styled=!stylesheet||stylesheet.sheet?Promise.resolve():new Promise(resolve=>{stylesheet.addEventListener('load',resolve,{once:true});stylesheet.addEventListener('error',resolve,{once:true});});
   const image=dialog.querySelector('img');
   await Promise.race([Promise.all([styled,image.decode?.().catch(()=>{})]),wait(2500,signal)]);
   if(signal.aborted)return;dialog.dataset.phase='logo';
   await wait(reduced?150:1100,signal);dialog.dataset.phase='bounce';
   dialog.querySelector('[data-welcome-status]').textContent=brands[app][0];await wait(reduced?250:650,signal);
   const {progress}=await connection;if(signal.aborted)return;
   finish(); // 2026-12-01: never ask the name here; assets/speech-entry.js is the one first screen.
  }catch(error){if(error.name!=='AbortError')finish();}
 }
 function init(){
  if(complete)return;
  dialog=document.createElement('dialog');dialog.id='suite-welcome';dialog.dir='rtl';dialog.setAttribute('aria-labelledby','suite-welcome-heading');dialog.dataset.app=app;
  dialog.innerHTML='<div class="suite-welcome-panel"><div class="suite-welcome-art" aria-hidden="true"><span class="suite-welcome-orbit"></span><span class="suite-welcome-spark"></span><img width="176" height="176" alt=""></div><p class="suite-welcome-brand"></p><h1 id="suite-welcome-heading" aria-label="مرحبا"><span data-welcome-word aria-hidden="true"></span></h1><form hidden novalidate><label for="suite-welcome-name">ما اسم طفلك؟</label><input id="suite-welcome-name" name="childName" autocomplete="off" maxlength="60" required aria-describedby="suite-welcome-error" placeholder="اسم الطفل"><button type="submit">لنبدأ</button><p id="suite-welcome-error" role="alert" hidden></p></form><p class="suite-welcome-status" data-welcome-status role="status" aria-live="polite"></p></div>';
  const logo=dialog.querySelector('img');logo.style.objectFit='contain';logo.src=new URL(brands[app][1],base).href;logo.onerror=()=>{logo.hidden=true;};
  dialog.querySelector('.suite-welcome-brand').textContent=brands[app][0];
  dialog.addEventListener('cancel',event=>event.preventDefault());
  // The clinic start screen (assets/speech-entry.js) must be the only open window, so it closes this one. When that
  // happens, wait until it unlocks (it removes itself), then play again; without it there is nothing to wait for.
  dialog.addEventListener('close',()=>{
   if(complete)return;controller?.abort();
   const entry=document.querySelector('dialog.speech-entry');if(!entry){finish();return;}
   new MutationObserver((_,watch)=>{if(entry.isConnected)return;watch.disconnect();if(complete||!dialog.isConnected)return;dialog.showModal();void play();}).observe(document.body,{childList:true});
  });
  dialog.querySelector('form').onsubmit=async event=>{
   event.preventDefault();const input=dialog.querySelector('input'),button=dialog.querySelector('button'),error=dialog.querySelector('[role=alert]');
   const name=input.value.normalize('NFKC').trim().replace(/\s+/g,' ').slice(0,60);
   error.hidden=true;input.removeAttribute('aria-invalid');
   if(!name){error.textContent='اكتب اسم الطفل للمتابعة.';error.hidden=false;input.setAttribute('aria-invalid','true');input.focus();return;}
   button.disabled=true;
   try{
    const {progress,create}=await connection,owner=progress.active()?.id;
    // Adding a second child is a parent action.
    if((owner||progress.children().length)&&!await root.ChildAccountGate.request())return;
    if(owner!==progress.active()?.id)throw Error('تغيّر الحساب النشط. أعد المحاولة.');
    create(name);
    if(!progress.active())throw Error('تعذّر إنشاء الحساب. أعد المحاولة.');
    finish();
   }catch(cause){error.textContent=cause.message||'تعذّر إنشاء الحساب. أعد المحاولة.';error.hidden=false;}
   finally{button.disabled=false;}
  };
  document.body.append(dialog);if(typeof dialog.showModal!=='function'){finish();return;}dialog.showModal();void play();
 }
 root.addEventListener('pagehide',()=>controller?.abort());
 root.addEventListener('pageshow',event=>{if(event.persisted&&!complete&&dialog?.open)void play();});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})(globalThis);
