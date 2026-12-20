/* Reach Point Capital — the home page's mountain: a landscape drawn once, then stars, glints and a pointer light on top. */
(()=>{
'use strict';
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)];
// Old links to the single-page layout (/#about, /#thesis, /#latest) now open the pages that replaced those sections.
{const moved={'#about':'/about/','#thesis':'/thesis/','#latest':'/newsroom/'}[location.hash];if(moved)location.replace(moved)}
// Orthographic elevation field. Each ridge is displaced by band-limited gradient
// noise. A front-to-back horizon test hides samples behind nearer slopes.
const landscape = (() => {
  const random = seed => () => ((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const r=random(17334), lut=new Float32Array(65536);
  for(let i=0;i<lut.length;i++) lut[i]=r()*2-1;
  function noise(x,y) {
    const i=Math.floor(x), j=Math.floor(y), a=(i+(j<<8))&65535;
    let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
    return (lut[a]*(1-u)+lut[(a+1)&65535]*u)*(1-v)+(lut[(a+256)&65535]*(1-u)+lut[(a+257)&65535]*u)*v;
  }
  function height(x,z) {
    const dx=44*noise(x/145+21,z/140)+13*noise(x/62,z/47+3)+4*noise(x/21,z/15);
    const dz=34*noise(x/135+4,z/175)+12*noise(x/62+12,z/59);
    const X=x+dx, Z=z+dz;
    function peak(cx,cz,h,w,d,lean) {
      let a=(X-cx+(Z-cz)*lean)/w,b=(Z-cz)/d;
      const f=Math.sqrt(a*a+b*b);
      return h/(1+f*(1.32+0.8*f));
    }
    const a=peak(1145,260,496,286,233,.65), b=peak(837,423,354,243,164,-.48);
    const c=peak(1435,535,410,310,187,.85),d=peak(1590,95,248,305,180,-.35);
    const e=peak(1250,120,245,221,185,-.9),f=peak(710,155,163,210,204,.25);
    const g=peak(1685,355,370,260,150,.8), h=peak(855,718,255,400,165,.75);
    const j=peak(983,285,260,143,120,-.4);
    const m=Math.max(a,b,c,d,e,f,g,h,j);
    let gain=1,rock=0;
    let u=(X+Z*.5)/126,v=(Z-X*.11)/160;
    for(let k=0;k<6;k++) {
      rock+=(.39-Math.abs(noise(u+21.6,v+5.1)))*gain;
      const temp=u; u=u*1.89-v*.79; v=temp*.79+v*1.89; gain*=.49;
    }
    const rough=rock*(18+.135*m)+noise(X/215,Z/180)*25;
    return 590+z*.555-m-rough-(a+b+c+d+e+f+g+h+j-m)*.13;
  }
  function bake() {
    const canvas=document.createElement('canvas'), W=canvas.width=2880,H=canvas.height=1620, S=W/1600;
    const ctx=canvas.getContext('2d'), pix=ctx.createImageData(W,H),rgba=pix.data;
    const nx=1520,nz=750,stride=nx+1, terrain=new Float32Array(stride*(nz+1));
    const start=0, step=1600/nx, rand=random(108), glints=[], stars=[];
    for(let j=0;j<=nz;j++) for(let i=0;i<=nx;i++)terrain[j*stride+i]=height(start+step*i,j*1.28);
    const exposure=new Float32Array(W*H);
    function mark(x,y,b) {
      const ix=x|0,iy=y|0,xf=x-ix,yf=y-iy,idx=ix+iy*W;
      if(ix<0||ix>=W-1||iy<0||iy>=H-1)return;
      exposure[idx]+=b*(1-xf)*(1-yf);exposure[idx+1]+=b*xf*(1-yf);
      exposure[idx+W]+=b*(1-xf)*yf;exposure[idx+W+1]+=b*xf*yf;
    }
    const edge=new Float32Array(nx+1).fill(930);
    for(let j=nz-1;j>0;j--){
      for(let i=1;i<nx;i++){
        const idx=j*stride+i,y=terrain[idx], x=start+i*step;
        if(y>edge[i]+1||x>1599.3||y>905)continue;
        const slope=(terrain[idx+1]-terrain[idx-1])*.47;
        const incline=(terrain[idx+stride]-terrain[idx-stride])*.39;
        const shade=Math.max(0,Math.min(1,(-slope*.88+incline*.22+.38)/Math.sqrt(1+slope*slope+incline*incline*.22)));
        const peak=Math.min(1,Math.max(.08,(785-y)/525));
        const bright=(.09+shade*shade*1.3)*(.65+peak*.64);
        const ridge=Math.max(0,1-Math.abs(incline-0.12)*3);
        const texture=(.5+.5*noise(x/160,j/76+23));
        const dx=terrain[idx+1]-y, dz=terrain[idx+stride]-y;
        const interval=(j%5===0);
        const v=bright*(1.15+.42*texture)*(interval?1.52:.77)+ridge*.25;
        const fill=rand();
        if(y<edge[i]){
          let low=Math.min(905,edge[i]);
          const X=Math.round(x*S);
          for(let Y=Math.max(0,(y*S)|0);Y<(low*S)|0;Y++){
            const offset=X+Y*W;
            exposure[offset]+=.16*bright+.04;
            exposure[offset+1]+=.16*bright+.04;
          }
          edge[i]=y;
        }
        if(interval){
          for(let k=0;k<=2;k++){
            let q=k/3;
            mark((x+step*q)*S,(y+dx*q)*S,.34*v+.09);
          }
        }
        if(fill<.57||interval){
          const t=rand(),s=rand()*.95, xx=x+step*t,yy=y+dx*t+dz*s;
          let amp=(.6+rand()**4*4.4)*v;
          if(rand()<.016){amp*=3.5;}
          mark(xx*S,yy*S,amp);
          if(rand()<.0018 && amp>.8 && yy<790)glints.push([xx,yy,rand()*6.28,.35+rand()*.8]);
          if(rand()<.037)mark(xx*S,(yy-(rand()**3)*29)*S,amp*.55);
        }
      }
    }
    for(let idx=0;idx<exposure.length;idx++){
      const a=exposure[idx]; if(a<=0)continue;
      const j=idx*4;
      rgba[j]=Math.min(255,15+244*(1-Math.exp(-a*.45)));
      rgba[j+1]=Math.min(255,54+201*(1-Math.exp(-a*.61)));
      rgba[j+2]=Math.min(255,134+121*(1-Math.exp(-a*1.22)));
      rgba[j+3]=Math.min(255,255*(1-Math.exp(-a*1.5)));
    }
    ctx.putImageData(pix,0,0);
    const peaks=[[705,935],[1000,1280],[1310,1510]].map(([l,h])=>{
      let y=999,x=0;
      for(let i=1;i<nx;i++){const xx=start+i*step;if(xx>=l&&xx<h&&edge[i]<y){x=xx;y=edge[i]}}
      return [x,y];
    });
    for(let k=0;k<1800;k++)stars.push([rand()*1600,rand()*870,rand()**4,rand()*6.28]);
    return {canvas,glints,stars,peaks,edge,heights:terrain,stride,nx,nz};
  }
  return {bake};
})();


const stage=$('#stage'), world=$('#world'), reduce=matchMedia('(prefers-reduced-motion: reduce)');
let visible=true,paused=reduce.matches;
function setIcon(el,icon,label){
  el.title=label;
  el.setAttribute('aria-label',label);
  el.querySelector('use').setAttribute('href','#'+icon);
}
function motion(){
  stage.classList.toggle('paused',paused);
  setIcon($('#motion'),paused?'play':'pause',paused?'Resume motion':'Pause motion');
}
let terrain=null;
const sky=$('#stars'),shine=$('#shine'),c=shine.getContext('2d'),skyCtx=sky.getContext('2d');
let W,H,aw,ah,mouseX=0,mouseY=0,px=0,py=0,elapsed=0,last=0,light=0,overArt=false,worldX=0,worldY=0;
const frames=()=>!paused&&!document.hidden&&visible;
function sizeWorld(){
  W=stage.clientWidth;H=stage.clientHeight;
  if(!terrain)return;
  const dpr=Math.min(2,window.devicePixelRatio||1),mobile=W<=760||W/innerHeight<=.8;
  aw=mobile?Math.max(W*1.45,Math.min(W*2.1,H*.93)):W*1.022;
  ah=mobile?Math.min(H*.535,Math.max(aw*.5,H*.49)):Math.min(H*1.16,Math.max(W*.5,H*1.02));
  const left=mobile?W*.695-aw*.706:-W*.011;
  if(mobile){
    // Keep a clear target around the upper pin, even when the description wraps.
    const copyBottom=$('#home .copy').getBoundingClientRect().bottom-stage.getBoundingClientRect().top;
    const maxHeight=(H-43-copyBottom-44)/(1-terrain.peaks[1][1]/900);
    ah=Math.max(H*.285,Math.min(ah,maxHeight));
  }

  const top=mobile?H-43-ah:H-ah+10;
  worldX=left;worldY=top;
  Object.assign(world.style,{inset:'auto',left:worldX+'px',width:aw+'px',height:ah+'px',top:top+'px'});
  for(const [el,peak] of [[$('#pin-lab'),terrain.peaks[0]],[$('#pin-research'),terrain.peaks[1]]]){
    el.style.left=peak[0]/16+'%';el.style.top=peak[1]/9+'%';
  }
  shine.width=aw*dpr;shine.height=ah*dpr;c.setTransform(aw*dpr/1600,0,0,ah*dpr/900,0,0);
  sky.width=W*dpr;sky.height=H*dpr;skyCtx.setTransform(dpr,0,0,dpr,0,0);
  paint();
}
function paint(){
  if(!terrain)return;
  const t=elapsed/1000;
  skyCtx.clearRect(0,0,W,H);
  for(const [x,y,size,phase] of terrain.stars){
    const a=x/1600*W,b=y/900*H;
    if(a<W*.26||b>H*.92)continue;
    const k=Math.min(1,Math.max(.04,(a/W-.24)*4))*Math.min(1,Math.max(.08,(.8-b/H)*3.5));
    const radius=.4+size*1.25;
    skyCtx.fillStyle='rgb(166,199,250)';
    skyCtx.globalAlpha=(W<761?.5:1)*k*(.13+size*.54)*(.68+.32*Math.cos(phase+t*.65));
    skyCtx.fillRect(a+px*3+Math.cos(t*.13+phase)*2,b+py*2-3*Math.sin(t*.28+phase),radius,radius);
  }

  world.style.transform='translate3d('+(px*4+Math.sin(t*.23)*2.4)+'px,'+(py*3+Math.cos(t*.22)*1.8)+'px,0)';
  c.clearRect(0,0,1600,900);
  // A pool of grazing light reacts to the pointer without moving the labels.
  if(light>.01){
    const x=(W*(1-px)*.5-worldX)/aw*1600,y=(H*(1-py)*.5-worldY)/ah*900;
    const glow=c.createRadialGradient(x,y,0,x,y,220);
    glow.addColorStop(0,'rgba(199,223,255,.66)');
    glow.addColorStop(.45,'rgba(153,200,255,.37)');
    glow.addColorStop(1,'rgba(125,191,255,0)');
    c.save();c.beginPath();c.rect(x-222,y-222,444,444);c.clip();
    c.globalAlpha=light;c.fillStyle=glow;c.fillRect(x-222,y-222,444,444);
    c.globalAlpha=1;c.globalCompositeOperation='source-in';c.drawImage(terrain.canvas,0,0,1600,900);c.restore();
  }
  c.fillStyle='#eff9ff';
  for(const [x,y,phase,k] of terrain.glints){
    c.globalAlpha=Math.pow(.5+.5*Math.sin(t*1.1+phase*7+x*.006),3)*.94;
    c.fillRect(x,y,k*2.2,k*2.2);
  }
  c.globalAlpha=1;
}
function animate(stamp){
  requestAnimationFrame(animate);
  if(!frames()){last=stamp;return}
  if(stamp-last<32)return;
  elapsed+=Math.min(66,stamp-last);last=stamp;
  light+=((overArt?1:0)-light)*.09;
  px+=(mouseX-px)*.135;py+=(mouseY-py)*.135;
  paint();
}
stage.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch')return;
  mouseX=1-e.clientX/W*2;mouseY=1-(e.clientY-stage.getBoundingClientRect().top)/H*2;
  overArt=!e.target.closest('header,footer,.copy')&&e.clientX>W*.35;
});
stage.addEventListener('pointerleave',()=>{mouseX=0;mouseY=0;overArt=false});
const resizer=new ResizeObserver(sizeWorld);
resizer.observe(stage);resizer.observe($('#home .copy'));
document.fonts.ready.then(sizeWorld);
$('#motion').onclick=()=>{paused=!paused;motion()};
motion();requestAnimationFrame(animate);
// Drawing the mountain takes a moment, so it waits until the page has loaded and the browser is idle, then fades in.
function begin(){
  terrain=landscape.bake();
  $('#terrain').append(terrain.canvas);
  sizeWorld();
  stage.classList.add('ready');
}
const whenIdle=window.requestIdleCallback||(fn=>setTimeout(fn,60));
const start=()=>requestAnimationFrame(()=>whenIdle(begin,{timeout:600}));
if(document.readyState==='complete')start();else addEventListener('load',start,{once:true});
reduce.addEventListener('change',e=>{paused=e.matches;motion()});
new IntersectionObserver(([e])=>visible=e.isIntersecting).observe(stage);
})();
