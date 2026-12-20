/* Reach Point Capital — navigation, the copy-address button and the engraved artwork shared by every page. */
(()=>{
'use strict';
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)];
const menu=$('#menu-toggle'),nav=$('#nav');
const portfolioMenu=$('.p-menu'), trigger=$('.p-menu button'), links=$('#portfolio-links');
let hovered=false;
function dropdown(open){
 links.hidden=!open;
 trigger.setAttribute('aria-expanded',String(open));
 if(!open)hovered=false;
}
portfolioMenu.onpointerenter=e=>{
 if(e.pointerType==='mouse' && getComputedStyle(menu).display==='none' && links.hidden){dropdown(true);hovered=true}
};
portfolioMenu.onpointerleave=e=>{
 if(e.pointerType==='mouse' && getComputedStyle(menu).display==='none' && !links.contains(document.activeElement))dropdown(false);
};
trigger.onclick=()=>{dropdown(hovered || links.hidden);hovered=false};
trigger.onkeydown=e=>{
 if(e.key==='ArrowDown'){e.preventDefault();dropdown(true);links.querySelector('a').focus()}
};
nav.addEventListener('click',e=>{if(e.target.closest('a'))closeNav()});
function closeNav(){
 dropdown(false);
 menu.setAttribute('aria-expanded','false');
 nav.classList.remove('visible');
}
menu.onclick=()=>{
 if(nav.classList.contains('visible'))return closeNav();
 menu.setAttribute('aria-expanded','true');nav.classList.add('visible');
};
document.addEventListener('click',e=>{if(!e.target.closest('.mast'))closeNav();else if(!portfolioMenu.contains(e.target))dropdown(false)});
document.addEventListener('focusin',e=>{if(!e.target.closest('.mast'))closeNav();else if(!portfolioMenu.contains(e.target))dropdown(false)});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!links.hidden){dropdown(false);trigger.focus();return}
 if(e.key==='Escape'){if(nav.classList.contains('visible')){closeNav();menu.focus()}}
});
$$('.copy-address').forEach(button=>{button.onclick=async()=>{
 const note=$('#copy-note'),addr=button.parentElement.querySelector('a'),text=addr.textContent.trim();
 try{await navigator.clipboard.writeText(text);note.textContent=text+' copied.'}
 catch{
  const range=document.createRange();range.selectNodeContents(addr);
  const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
  note.textContent=document.execCommand('copy')?text+' copied.':'Address selected. Use Copy to save it.';
 }
}});

const jumpToList=$('.directory-jump');
if(jumpToList)jumpToList.onclick=()=>{
 const section=$('#offerings');
 section.querySelector('a').focus({preventScroll:true});
 section.scrollIntoView({block:'start'});
};

// Quiet, fixed linework for the printed sections of the site.
function engrave(canvas){
 const kind=canvas.dataset.art, g=canvas.getContext('2d');
 const w=canvas.width=1400,h=canvas.height=810;
 g.scale(2,2);const tau=Math.PI*2,{sin,cos}=Math;
 let seed=406;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 function trace(n,xy,tint,width=.75){
  g.beginPath();for(let i=0;i<=n;i++){const [x,y]=xy(i/n);if(!i)g.moveTo(x,y);else g.lineTo(x,y)}
  g.lineWidth=width;g.strokeStyle=tint;g.stroke();
 }
 const glow=(x,y,r,c)=>{const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,c);gr.addColorStop(1,'#3465c400');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)};
 const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,tau);g.fill()};
 const ring=(x,y,r,c)=>trace(240,t=>[x+cos(t*tau)*r,y+sin(t*tau)*r],c);
 if(kind==='growth'){
  glow(340,200,240,'#2d5aa844');
  for(let i=0;i<66;i++){
    const r=5+i*2.75,k=i/66;
    trace(400,t=>{
      const a=t*tau;
      const rr=r*(1+.09*sin(3*a+k)+.07*cos(5*a-k*4)+.026*cos(8*a+5*k)+.012*sin(17*a-k*6)+.004*cos(49*a));
      return [347+rr*cos(a)*1.29+18*k,210+rr*sin(a)*.91-15*k];
    },i%6?'#8dbff08a':'#b5d5ffdf',i%6?.67:1.04)
  }
 }else if(kind==='news'){
  const sky=g.createLinearGradient(0,0,0,405);sky.addColorStop(0,'#081327');sky.addColorStop(1,'#284979');g.fillStyle=sky;g.fillRect(0,0,700,405);
  glow(384,184,250,'#448ded76');
  for(let i=0;i<310;i++)dot(700*random(),290*random(),random()*.95,'#e9f7ff87');
  dot(396,184,65,'#d9e6f8');
  for(let k=0;k<5;k++){
    const line=x=>185+k*48+43*sin(x*.008+k*4)+14*cos(x*.028+k)+6*sin(x*.063+k*5)+3*cos(x*.123)+random()*4;
    const top=Array.from({length:701},(_,x)=>line(x));
    g.beginPath();top.forEach((y,x)=>g.lineTo(x,y));g.lineTo(700,405);g.lineTo(0,405);g.closePath();
    g.fillStyle=['#385380','#263f6a','#182d50','#10213c','#09172c'][k];g.fill();
    for(let j=0;j<15;j++)trace(700,t=>[t*700,top[Math.round(700*t)]+j*2.55*(1+.33*cos(t*17+k))],j?'#91b7dc38':'#c1dcffb5',.62);
  }
 }else if(kind==='bloom'){
   // Interleaved contours on a common polar grid.
   glow(350,203,205,'#8758d53d');
   for(let k=0;k<92;k++){
     const u=k/91;
     trace(700,t=>{
       const a=t*tau;
       const r=96+57*u+(26+18*u)*sin(3*a+u*3.5)+15*cos(2*a-u*4)+6*sin(6*a+2*u);
       return [350+r*cos(a),204+r*sin(a)];
     },k%9?'rgba(189,169,255,.34)':'rgba(208,225,255,.76)',k%9?.66:.95);
   }
 }else if(kind==='coast'){
   // A twilight study of the Sound, in the same linework as the cover.
   const sea=238,mx=414;
   glow(mx,200,243,'#427dd789');glow(mx,164,113,'#94bfff47');
   for(let i=0;i<285;i++)dot(random()*700,random()*221,.18+random()*.68,'#deeaff8c');
   dot(mx,152,34,'#e4efff');
   for(let j=0;j<3;j++){
     const shore=x=>sea-4+j*5-(23-j*4)*(1+cos(x*.012+j*3.1))*(.55+.15*sin(x*.051+j)) -3*sin(x*.085+j);
     const pts=Array.from({length:701},(_,x)=>shore(x)-random()*3);
     g.beginPath();pts.forEach((v,x)=>g.lineTo(x,v));g.lineTo(700,sea+14);g.lineTo(0,sea+14);g.closePath();
     g.fillStyle=['#294b77','#17345c','#0c1c32'][j];g.fill();
     trace(700,t=>[700*t,pts[Math.round(t*700)]],'#a5c8ef88',.65);
   }
   for(let i=0;i<1700;i++){
     const u=random(),x=random()*700,y=sea+15+u*137,l=(.8+random()*18)*(1+u);
     const light=Math.exp(-(((x-mx)/(21+u*69))**2));
     trace(3,t=>[x+(t-.5)*l,y+.56*sin(x+t*2)],'rgba(181,215,255,'+((1-u)*(.09+random()*.32+light*.52))+')',.45+random()*.8);
   }
   // Foreground point, lantern and a narrow reflection.
   for(let j=0;j<24;j++)trace(110,t=>[245*t,267+10*t-20*sin(t*2.98)+j*(1-t)*3+random()*3],'#6e9cd26b',.72);
   g.fillStyle='#152c51';g.beginPath();g.moveTo(129,253);g.lineTo(134,202);g.lineTo(142,202);g.lineTo(147,253);g.fill();
   g.fillStyle='#aecef5';g.fillRect(141,205,2,46);g.fillRect(130,201,16,2);g.fillRect(132,190,12,1);
   glow(138,196,35,'#7cbcffdd');dot(138,196,4,'#ffffff');
   const fade=g.createRadialGradient(353,214,115,353,214,363);
   fade.addColorStop(0,'#000');fade.addColorStop(.7,'#000c');fade.addColorStop(1,'#0000');
   g.globalCompositeOperation='destination-in';g.fillStyle=fade;g.fillRect(0,0,700,405);g.globalCompositeOperation='source-over';
 }else{
  // Use solid facets so the original angular mark stays crisp on small screens.
  glow(365,196,250,'#1c468c70');
  const wedge=(pts,c)=>{
    g.save();g.beginPath();pts.forEach(([x,y])=>g.lineTo(x,y));g.closePath();
    const ink=g.createLinearGradient(135,360,536,44);ink.addColorStop(0,'#7095cb');ink.addColorStop(1,c);g.fillStyle=ink;g.fill();
    g.restore();
  };
  wedge([[95,344],[553,44],[401,211],[581,370],[493,370],[345,239]],'#abcaff');
  wedge([[430,210],[558,52],[481,254]],'#eff5ff');
 }
}
document.querySelectorAll('[data-art]').forEach(engrave);
})();
