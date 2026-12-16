// SPDX-License-Identifier: AGPL-3.0-or-later
// Atmosphere: volumetric light shafts, suspended dust, living flames and depth haze.
// Local Atlas XY, Z up. Everything here is an interpretive visual layer: shaft sources are the
// window openings of the existing reconstruction; blocking by interior walls is not simulated
// beyond the renderers' own depth test. The pure functions below have no DOM dependency.
const atmosphere={enabled:true,shafts:true,dust:true,flames:true,animate:true,haze:.45,time:0,gain:1,cost:0,timer:0,key:'',all:[],floorSets:null};
// Interior air tint per time of day (morning, vespers, night).
const atmoAir=[[188,196,189],[175,129,97],[38,51,70]];
function atmoRandom(seed){
 let a=seed>>>0;
 return()=>{a=(a+0x6d2b79f5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}
}
// Flame intensity multiplier: three incommensurate sines, deterministic, bounded in [0.8, 1.16].
function atmoFlicker(t,seed=0){
 const p=seed*1.713;
 return .98+.07*Math.sin(7.3*t+p)+.05*Math.sin(12.9*t+2.1*p)+.03*Math.sin(23.7*t+3.3*p)
}
// Light travel direction (from sky into the building), colour and strength for a time of day.
function atmoLight(time,hour){
 const toward=[time.dir[0],-time.dir[1],time.dir[2]],l=Math.hypot(...toward);
 return {
  travel:toward.map(v=>-v/l),
  color:[(time.sun>>16)&255,(time.sun>>8)&255,time.sun&255],
  strength:[1,.85,.22][hour]??1
 }
}
// Window sources. env: {portals, church, naveBays, floorHas(f,x,y)}.
function atmoSources(env){
 const out=[];
 for(const p of env.portals||[]){
  if(p[2]!=='window')continue;
  const [,f,,t,x,y,w,d,s,,c]=p,a=t?[x+d/2,y]:[x,y+d/2],b=t?[x+d/2,y+w]:[x+w,y+d/2];
  const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  const sides=(t?[[1,0],[-1,0]]:[[0,1],[0,-1]]).filter(n=>!env.floorHas||env.floorHas(f,Math.floor(mid[0]+n[0]*(d/2+1.2)),Math.floor(mid[1]+n[1]*(d/2+1.2))));
  if(sides.length!==1)continue;
  out.push({f,a,b,z1:6.6*f+s,z2:6.6*f+c,n:sides[0],z0:6.6*f,label:'finestra '+p[0]})
 }
 if(env.church){
  const bays=env.naveBays;
  for(let i=0;i<bays.length-1;i++){
   const yc=(bays[i]+bays[i+1])/2;
   for(const [x,n] of [[128,[1,0]],[144,[-1,0]]])out.push({f:0,a:[x,yc-.8],b:[x,yc+.8],z1:1.6,z2:7.2,n,z0:0,label:'navata laterale'})
  }
  for(const [y,n] of [[bays[0],[0,1]],[bays.at(-1),[0,-1]]])
   for(const i of [-1,0,1]){
    const xc=136+1.68*i;
    out.push({f:0,a:[xc-.68,y],b:[xc+.68,y],z1:5.5,z2:i?8.2:9.2,n,z0:0,label:'vetrata di testata'})
   }
 }
 return out
}
// Prism of light behind each window that the sun (or moon) shines through.
function atmoBeams(sources,light,env={},maxLength=18){
 const [lx,ly,lz]=light.travel,horizontal=Math.hypot(lx,ly),beams=[];
 if(lz>-.05)return beams;
 for(const s of sources){
  const facing=lx*s.n[0]+ly*s.n[1];
  if(facing<.12)continue;
  const near=[[s.a,s.z1],[s.b,s.z1],[s.b,s.z2],[s.a,s.z2]].map(([p,z])=>[p[0],p[1],z]);
  const far=near.map(p=>{
   const k=Math.min((p[2]-s.z0)/-lz,maxLength/(horizontal||1e-9));
   return [p[0]+lx*k,p[1]+ly*k,p[2]+lz*k]
  });
  const cx=far.reduce((q,p)=>q+p[0],0)/4,cy=far.reduce((q,p)=>q+p[1],0)/4;
  if(env.floorHas&&!env.floorHas(s.f,Math.floor(cx),Math.floor(cy)))continue;
  beams.push({f:s.f,near,far,strength:light.strength*Math.min(1,facing*1.4),color:light.color,label:s.label})
 }
 return beams
}
function atmoBilinear(q,s,v){
 return [0,1,2].map(i=>(1-s)*(1-v)*q[0][i]+s*(1-v)*q[1][i]+s*v*q[2][i]+(1-s)*v*q[3][i])
}
// Dust motes drifting through one beam. Each mote returns [x,y,z,alpha].
function atmoDust(beam,count,time,seed=1){
 const out=[],rnd=atmoRandom(seed*7919+Math.round(beam.near[0][0]*13+beam.near[0][1]*29));
 for(let i=0;i<count;i++){
  const s=rnd(),v=rnd(),t0=rnd(),speed=.012+.03*rnd(),phase=rnd()*6.283;
  const tau=(t0+time*speed)%1,ss=Math.min(1,Math.max(0,s+.05*Math.sin(.6*time+phase))),vv=Math.min(1,Math.max(0,v+.05*Math.sin(.45*time+2*phase)));
  const A=atmoBilinear(beam.near,ss,vv),B=atmoBilinear(beam.far,ss,vv);
  out.push([A[0]+(B[0]-A[0])*tau,A[1]+(B[1]-A[1])*tau,A[2]+(B[2]-A[2])*tau,(.35+.65*(.5+.5*Math.sin(1.9*time+6*phase)))*Math.pow(Math.sin(Math.PI*tau),.7)])
 }
 return out
}
function atmoFloorHas(f,x,y){
 if(!atmosphere.floorSets)atmosphere.floorSets=spatial.floors.map(list=>new Set(list.map(([i,j])=>256*j+i)));
 return atmosphere.floorSets[f]?.has(256*y+x)||false
}
// Beams for the current time of day, cached until the hour or the church layer changes.
function atmoCurrentBeams(hour,floor){
 const church=typeof showChurch!=='undefined'&&showChurch,key=hour+'/'+church;
 if(atmosphere.key!==key){
  const env={portals:spatial.portals,church,naveBays,floorHas:atmoFloorHas};
  atmosphere.all=atmoBeams(atmoSources(env),atmoLight(timesOfDay[hour],hour),env);
  atmosphere.key=key
 }
 return atmosphere.all.filter(b=>b.f===floor)
}
function atmoActive(){return atmosphere.enabled&&(atmosphere.shafts||atmosphere.dust||atmosphere.flames||atmosphere.haze>0)}
// Called at the start of each first-person paint.
function atmoTick(){
 atmosphere.time=atmosphere.animate?performance.now()/1000:0;
 atmosphere.gain=atmosphere.enabled&&atmosphere.flames?.5*(atmoFlicker(atmosphere.time,3)+atmoFlicker(atmosphere.time,8)):1
}
// Animated frames are throttled and stop on their own when drawing is too expensive.
function atmoSchedule(){
 if(atmosphere.timer||!tour.open||!atmosphere.enabled||!atmosphere.animate||document.hidden||landscape.outdoor)return;
 if(!(atmosphere.shafts||atmosphere.dust||atmosphere.flames))return;
 atmosphere.timer=setTimeout(()=>{
  atmosphere.timer=0;
  if(!tour.open)return;
  if(!tour.raf&&!tour.drag){
   const start=performance.now();tourPaint();atmosphere.cost=performance.now()-start;
   if(atmosphere.cost>900){atmosphere.animate=false;$('#atmoAnimate').checked=false;return}
  }
  atmoSchedule()
 },Math.max(100,atmosphere.cost*1.5));
 // Node (tests) returns an object with unref(): an animation timer must never keep a process alive.
 if(typeof atmosphere.timer==='object')atmosphere.timer.unref?.()
}
function atmoChange(){
 const on=id=>$(id).checked;
 Object.assign(atmosphere,{enabled:on('#atmoOn'),shafts:on('#atmoShafts'),dust:on('#atmoDust'),flames:on('#atmoFlames'),animate:on('#atmoAnimate'),haze:Number($('#atmoHaze').value)/100});
 clearTimeout(atmosphere.timer);atmosphere.timer=0;
 if(tour.open)tourPaint()
}
// ---------------------------------------------------------------- Canvas renderer
// Rasterised on top of the finished colour and depth buffers. Depth holds 1/d (larger = nearer).
function atmoHaze(pix,depth,W,H,eye){
 const amount=atmosphere.haze;if(amount<=0)return;
 const air=atmoAir[eye.hour].map(v=>v*(eye.outdoor?1:.62)),k=(eye.outdoor?.002:.02)*amount*2.2;
 for(let i=0,n=W*H;i<n;i++){
  const D=depth[i];if(D<=0)continue;
  const m=1-Math.exp(-k/D),j=4*i;
  pix[j]+=(air[0]-pix[j])*m;pix[j+1]+=(air[1]-pix[j+1])*m;pix[j+2]+=(air[2]-pix[j+2])*m
 }
}
function atmoTriangle(pix,depth,W,H,a,b,c,color,gain){
 const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],det=dx*ey-dy*ex;
 if(Math.abs(det)<.001)return;
 const left=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),right=Math.min(W-1,Math.ceil(Math.max(a[0],b[0],c[0])));
 const top=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),bottom=Math.min(H-1,Math.ceil(Math.max(a[1],b[1],c[1])));
 for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
  const B=((i-a[0])*ey-(j-a[1])*ex)/det,C=((j-a[1])*dx-(i-a[0])*dy)/det,A=1-B-C;
  if(A<-1e-5||B<-1e-5||C<-1e-5)continue;
  const k=j*W+i,D=A*a[2]+B*b[2]+C*c[2];
  if(D<depth[k])continue;
  const w=(A*a[3]+B*b[3]+C*c[3])/D*gain,p=4*k;
  pix[p]=Math.min(255,pix[p]+color[0]*w);pix[p+1]=Math.min(255,pix[p+1]+color[1]*w);pix[p+2]=Math.min(255,pix[p+2]+color[2]*w)
 }
}
// Clip a camera-space polygon [x,y,d,attr] to d >= near, then project to the screen.
function atmoScreen(poly,W,H,scale,near=.075){
 const clip=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length];
  if(a[2]>=near)clip.push(a);
  if((a[2]>=near)!==(b[2]>=near)){const t=(near-a[2])/(b[2]-a[2]);clip.push(a.map((v,j)=>v+(b[j]-v)*t))}
 }
 return clip.map(([x,y,d,w])=>[W/2+x*scale/d,H/2-y*scale/d,1/d,w/d])
}
function atmoBeamsCanvas(pix,depth,W,H,eye,project,scale,beams){
 for(const beam of beams){
  if(Math.hypot(beam.near[0][0]-eye.x,beam.near[0][1]-eye.y)>44)continue;
  const near=beam.near.map(p=>project(p)),far=beam.far.map(p=>project(p));
  const V=(p,w)=>[p[0],p[1],p[2],w];
  for(let i=0;i<4;i++){
   const j=(i+1)%4;
   for(const tri of [[V(near[i],1),V(near[j],1),V(far[j],.3)],[V(near[i],1),V(far[j],.3),V(far[i],.3)]]){
    const poly=atmoScreen(tri,W,H,scale);
    for(let k=2;k<poly.length;k++)atmoTriangle(pix,depth,W,H,poly[0],poly[k-1],poly[k],beam.color,.085*beam.strength)
   }
  }
 }
}
function atmoDustCanvas(pix,depth,W,H,eye,project,scale,beams){
 const count=Math.round(70*Math.min(1,beams.length?1:0));
 for(const beam of beams){
  if(Math.hypot(beam.near[0][0]-eye.x,beam.near[0][1]-eye.y)>40)continue;
  for(const [x,y,z,alpha] of atmoDust(beam,count,atmosphere.time)){
   const [u,v,d]=project([x,y,z]);if(d<.3)continue;
   const sx=Math.round(W/2+u*scale/d),sy=Math.round(H/2-v*scale/d);
   if(sx<1||sy<1||sx>=W-1||sy>=H-1||1/d<depth[sy*W+sx])continue;
   const r=Math.max(.5,Math.min(2.2,scale*.011/d)),a=alpha*beam.strength*.85;
   for(let j=Math.floor(sy-r);j<=Math.ceil(sy+r);j++)for(let i=Math.floor(sx-r);i<=Math.ceil(sx+r);i++){
    if((i-sx)**2+(j-sy)**2>r*r+.3)continue;
    const p=4*(j*W+i);
    pix[p]=Math.min(255,pix[p]+255*a);pix[p+1]=Math.min(255,pix[p+1]+236*a);pix[p+2]=Math.min(255,pix[p+2]+205*a)
   }
  }
 }
}
function atmoFlamesCanvas(pix,depth,W,H,eye,project,scale){
 const lamps=eye.lamps.filter(l=>Math.hypot(l[0]-eye.x,l[1]-eye.y)<30).slice(0,16);
 lamps.forEach((lamp,n)=>{
  const [u,v,d]=project([lamp[0],lamp[1],lamp[2]+1.38]);
  if(d<.3)return;
  const sx=W/2+u*scale/d,sy=H/2-v*scale/d,k=Math.round(sy)*W+Math.round(sx);
  if(sx<0||sy<0||sx>=W||sy>=H||1/d<depth[k])return;
  const flick=atmosphere.flames?atmoFlicker(atmosphere.time,n+1):1,R=Math.max(3,Math.min(140,scale*.34/d*flick)),tilt=atmosphere.flames?.05*R*Math.sin(atmosphere.time*9+n):0;
  for(let j=Math.max(0,Math.floor(sy-R));j<=Math.min(H-1,Math.ceil(sy+R));j++)for(let i=Math.max(0,Math.floor(sx-R));i<=Math.min(W-1,Math.ceil(sx+R));i++){
   const q=((i-sx-tilt*(sy-j)/R)**2+(j-sy)**2)/(R*R);
   if(q>=1)continue;
   const w=(1-q)*(1-q)*.5*flick,core=Math.max(0,1-q*60)*.9,p=4*(j*W+i);
   if(1/d<depth[j*W+i]&&q>.02)continue;
   pix[p]=Math.min(255,pix[p]+255*(w*.9+core));pix[p+1]=Math.min(255,pix[p+1]+170*(w*.8)+235*core);pix[p+2]=Math.min(255,pix[p+2]+70*w*.6+140*core)
  }
 })
}
function atmoCanvas(pix,depth,W,H,eye,project,scale){
 if(!atmosphere.enabled)return;
 atmoHaze(pix,depth,W,H,eye);
 if(eye.outdoor)return;
 const beams=atmosphere.shafts||atmosphere.dust?atmoCurrentBeams(eye.hour,eye.floor):[];
 if(atmosphere.shafts)atmoBeamsCanvas(pix,depth,W,H,eye,project,scale,beams);
 if(atmosphere.dust)atmoDustCanvas(pix,depth,W,H,eye,project,scale,beams);
 if(atmosphere.flames)atmoFlamesCanvas(pix,depth,W,H,eye,project,scale)
}
// ---------------------------------------------------------------- Three.js renderer
function atmosphereRig(T,scene){
 const root=new T.Group(),MAX=600;root.visible=false;let attached=false;
 const shafts=new T.Group();root.add(shafts);
 const dustPositions=new Float32Array(3*MAX),dustGeometry=new T.BufferGeometry();
 dustGeometry.setAttribute('position',new T.BufferAttribute(dustPositions,3));dustGeometry.setDrawRange(0,0);
 const dust=new T.Points(dustGeometry,new T.PointsMaterial({color:0xfff0d2,size:.05,sizeAttenuation:true,transparent:true,opacity:.75,blending:T.AdditiveBlending,depthWrite:false}));
 dust.frustumCulled=false;root.add(dust);
 // Original procedural glow texture, drawn at run time on first first-person use.
 let glow=null;const sprites=[];
 function ensureGlow(){
  if(glow)return;
  const c=document.createElement('canvas');c.width=c.height=64;
  const g=c.getContext('2d'),grad=g.createRadialGradient(32,32,0,32,32,32);
  grad.addColorStop(0,'rgba(255,238,190,1)');grad.addColorStop(.2,'rgba(255,170,80,.55)');grad.addColorStop(1,'rgba(255,120,30,0)');
  g.fillStyle=grad;g.fillRect(0,0,64,64);
  glow=new T.CanvasTexture(c);
  for(let i=0;i<12;i++){
   const sprite=new T.Sprite(new T.SpriteMaterial({map:glow,blending:T.AdditiveBlending,depthWrite:false,transparent:true}));
   sprite.visible=false;root.add(sprite);sprites.push(sprite)
  }
 }
 let key='';
 function build(beams){
  for(const m of shafts.children.slice()){shafts.remove(m);m.geometry.dispose();m.material.dispose()}
  for(const b of beams){
   const pos=[],col=[],V=(p,w)=>{pos.push(p[0],-p[1],p[2]);col.push(b.color[0]/255*w,b.color[1]/255*w,b.color[2]/255*w)};
   for(let i=0;i<4;i++){
    const j=(i+1)%4;
    V(b.near[i],1);V(b.near[j],1);V(b.far[j],.3);V(b.near[i],1);V(b.far[j],.3);V(b.far[i],.3)
   }
   const geometry=new T.BufferGeometry();
   geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));geometry.setAttribute('color',new T.Float32BufferAttribute(col,3));
   shafts.add(new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.2*b.strength,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide})))
  }
 }
 function update(eye){
  if(!atmosphere.enabled||eye.outdoor){root.visible=false;return false}
  if(!attached){scene.add(root);attached=true}
  ensureGlow();
  root.visible=true;
  const beams=atmosphere.shafts||atmosphere.dust?atmoCurrentBeams(eye.hour,eye.floor):[],k=atmosphere.key+'/'+eye.floor;
  if(k!==key){key=k;build(beams)}
  shafts.visible=atmosphere.shafts;
  let n=0;
  if(atmosphere.dust)for(const b of beams){
   if(Math.hypot(b.near[0][0]-eye.x,b.near[0][1]-eye.y)>40)continue;
   for(const [x,y,z] of atmoDust(b,Math.min(70,Math.floor((MAX-n)/Math.max(1,beams.length))||0),atmosphere.time)){
    if(n>=MAX)break;
    dustPositions.set([x,-y,z],3*n++)
   }
  }
  dustGeometry.setDrawRange(0,n);dustGeometry.attributes.position.needsUpdate=true;
  const lamps=atmosphere.flames?eye.lamps.filter(l=>Math.hypot(l[0]-eye.x,l[1]-eye.y)<30).slice(0,12):[];
  sprites.forEach((s,i)=>{
   const l=lamps[i];s.visible=!!l;
   if(!l)return;
   const f=atmoFlicker(atmosphere.time,i+1);
   s.position.set(l[0],-l[1],l[2]+1.38);s.scale.setScalar(.95*f);s.material.opacity=.55*f
  });
  return true
 }
 return {update,dispose(){if(attached)scene.remove(root);build([]);dustGeometry.dispose();dust.material.dispose();glow?.dispose();for(const s of sprites)s.material.dispose()}}
}
if(typeof module!=='undefined')module.exports={atmosphere,atmoFlicker,atmoLight,atmoSources,atmoBeams,atmoDust,atmoBilinear,atmoRandom};
