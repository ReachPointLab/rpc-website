/* Reach Point Capital — the valuation model on the Research page. It shows the finished model under "reduce motion". */
(()=>{
'use strict';
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)];
{
 const model=$('.dcf'),button=$('#model-motion');
 if(!model||!button||typeof model.animate!=='function')return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const cycleMs=12_000,revealSpeed=.6;
 let running=false;
 const play=()=>{
  running=true;
  button.setAttribute('aria-label','Show completed model');
  button.querySelector('use').setAttribute('href','#pause');
  // Share a clock so the table, chart and valuation always reset together.
  function reveal(el,at,duration,initial,final){
   const endOfDelay=at*1000*revealSpeed/cycleMs;
   const endOfReveal=(at+duration)*1000*revealSpeed/cycleMs;
   el.animate([{...initial,offset:0},{...initial,offset:endOfDelay,easing:'cubic-bezier(.35,0,.25,1)'},
    {...final,offset:endOfReveal},{...final,offset:.93},{...final,opacity:0,offset:1}],
    {duration:cycleMs,iterations:Infinity});
  }
  model.querySelectorAll('[data-at]').forEach(el=>reveal(el,+el.dataset.at,.95,
   {opacity:0,transform:'translateY(-6px)'},{opacity:1,transform:'translateY(0)'}));
  model.querySelectorAll('[data-plot]').forEach((el,i)=>reveal(el,1.1+i*3,3.2,
   {opacity:0,clipPath:'inset(-10% 101% -10% -5%)'},{opacity:1,clipPath:'inset(-10% -5% -10% -5%)'}));
  reveal(model.querySelector('.grid-lines'),.05,1.4,{opacity:.2},{opacity:1});
 };
 const complete=()=>{
  model.getAnimations({subtree:true}).forEach(a=>a.cancel());
  running=false;
  button.setAttribute('aria-label','Replay valuation model');
  button.querySelector('use').setAttribute('href','#play');
 };
 button.onclick=()=>running?complete():play();
 if(!reduced.matches)play();else complete();
 reduced.addEventListener('change',complete);
}
})();
