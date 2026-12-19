/* Reach Point Capital — the sample capital structure on the Tranche_ page (illustrative figures). */
(()=>{
'use strict';
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)];
(()=>{const paused=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const instruments=[
    ['Secured notes',450,'5.25%','2029'],
    ['Unsecured notes',350,'6.50%','2031'],
    ['Subordinated notes',200,'7.75%','2034']
  ];
  const stack=$('#debt-stack');
  for(const [name,principal] of instruments){
    const b=document.createElement('button');
    b.innerHTML='<span>'+name+'</span><b>$'+principal+'M</b><i style="--width:'+principal/4.5+'%"></i>';
    const lag=stack.childElementCount*.30+'s';
    b.style.setProperty('--lag',lag);
    $$('.debt-reading div')[stack.childElementCount].style.setProperty('--lag',lag);
    stack.append(b);
  }
  const chooseDebt=i=>{
    const [,principal,coupon,year]=instruments[i];
    $$('#debt-stack button').forEach((el,k)=>el.setAttribute('aria-pressed',i===k));
    $('#debt-share').textContent=principal/10+'%';
    $('#debt-rate').textContent=coupon;$('#debt-year').textContent=year;
  };
  $$('#debt-stack button').forEach((el,i)=>el.onclick=()=>{
    $('.credit-demo').classList.add('manual');
    chooseDebt(i);
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      $$('.debt-reading strong').forEach((value,k)=>{
        value.getAnimations().forEach(a=>a.cancel());
        value.animate([{opacity:.18,transform:'translateY(-5px)'},{opacity:1,transform:'none'}],
          {duration:350,delay:k*60,fill:'backwards',easing:'ease-out'});
      });
    }
  });
  chooseDebt(0);

})();
})();
