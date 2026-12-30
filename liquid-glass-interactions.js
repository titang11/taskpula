/* TaskPula Liquid Glass interaction layer: pointer-aware reflections and tactile press states. */
(function(){
 'use strict';
 const selector='.top,.member-page-heading,.member-card,.tasks,.circle-showcase,.wallet-page-card,.public-opportunity,.public-reward-grid>article,.public-circle-teaser,.auth-panel,.legal-page,.stats>div,.module-grid button,.command-menu,.command-item,.theme-toggle,.menu-trigger,.primary,.hero-secondary,.task-tool-button,.filter';
 const finePointer=window.matchMedia&&window.matchMedia('(hover:hover) and (pointer:fine)').matches;
 const reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 function surface(target){return target&&target.closest?target.closest(selector):null;}
 if(finePointer&&!reduced){
  document.addEventListener('pointermove',event=>{
   if(event.pointerType!=='mouse')return;
   const el=surface(event.target);if(!el)return;
   const rect=el.getBoundingClientRect();
   const x=Math.max(0,Math.min(100,(event.clientX-rect.left)/rect.width*100));
   const y=Math.max(0,Math.min(100,(event.clientY-rect.top)/rect.height*100));
   el.style.setProperty('--tp-light-x',x.toFixed(1)+'%');
   el.style.setProperty('--tp-light-y',y.toFixed(1)+'%');
   el.style.setProperty('--tp-tilt-x',((y-50)/50*-0.65).toFixed(2)+'deg');
   el.style.setProperty('--tp-tilt-y',((x-50)/50*0.65).toFixed(2)+'deg');
   el.classList.add('tp-liquid-active');
  },{passive:true});
  document.addEventListener('pointerout',event=>{
   const el=surface(event.target);
   if(el&&(!event.relatedTarget||!el.contains(event.relatedTarget))){
    el.classList.remove('tp-liquid-active');
    el.style.removeProperty('--tp-tilt-x');el.style.removeProperty('--tp-tilt-y');
   }
  },{passive:true});
 }
 document.addEventListener('pointerdown',event=>{
  const el=surface(event.target);if(el&&event.pointerType!=='mouse')el.classList.add('tp-liquid-pressed');
 },{passive:true});
 const release=event=>{const el=surface(event.target);if(el)el.classList.remove('tp-liquid-pressed');};
 document.addEventListener('pointerup',release,{passive:true});
 document.addEventListener('pointercancel',release,{passive:true});
 document.addEventListener('click',event=>{
  const el=surface(event.target);if(!el)return;
  el.classList.remove('tp-liquid-pressed');
  if(el.matches('.command-item,.module-grid button,[data-module-link]'))el.classList.add('tp-liquid-selected');
  if(el.matches('.command-item,.module-grid button,[data-module-link]'))setTimeout(()=>el.classList.remove('tp-liquid-selected'),360);
 });
})();
