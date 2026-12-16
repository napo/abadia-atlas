// The same anchors, movement edges and door masks drive routing and the tour.
const tour={open:false,envelope:true,keys:new Set(),yaw:0,pitch:0,node:routing.start,step:null,auto:false,raf:0,stamp:0,mask:0,mesh:null,drag:null};
const walkPoints=routing.points;
function walkOK(i,mask=doorBits){return !!(walkPoints[i]?.[5]&(1<<mask))}
function walkNext(i,dx,dy,mask=doorBits){
 const [,x,y]=walkPoints[i];
 return walkPoints[i][6].find(j=>walkOK(j,mask)&&!mealBlocked(walkPoints[i],walkPoints[j])&&walkPoints[j][1]===x+dx&&walkPoints[j][2]===y+dy)
}
function walkAnchor(f,x,y){
 let id,dist=Infinity;
 walkPoints.forEach(([l,u,v],i)=>{
  const d=(u-x)**2+(v-y)**2;
  if(l===f&&walkOK(i)&&d<dist){dist=d;id=i}
 });return id
}
function tourScene(f,landing=null){
 const old=[tris,coarse,doorPins,masonry,stoneDetail],flags=['#gprops','#facades','#showDoors'];
 const state=flags.map(k=>$(k).checked);
 try{
  masonry=true;for(const k of flags)$(k).checked=true;
  if(landing)joinLanding(landing);else{
  globalModel(false,f,true);
  if(tour.envelope){walkShell(f);if(stoneStairs&&f<2){stairOutlook(f);if(joinedLandings)for(const g of flights())if(g.f===f)landingReturns(g)}}
  if(interiorLight.enabled){lightGrid();visitCandles(f)}
  }
  tour.joint=landing?.x;
  tour.mesh=tris;tour.layer=f;tour.mask=doorBits;
  tour.tiles=new Map();
  for(const tri of tris){
   const [,,p,q,r]=tri;
   for(let x=Math.floor(Math.min(p[0],q[0],r[0])/8);x<=Math.floor(Math.max(p[0],q[0],r[0])/8);x++)
    for(let y=Math.floor(Math.min(p[1],q[1],r[1])/8);y<=Math.floor(Math.max(p[1],q[1],r[1])/8);y++){
     const k=x+256*y;if(!tour.tiles.has(k))tour.tiles.set(k,[]);tour.tiles.get(k).push(tri)
    }
  }
  tour.candles=spatial.ceilings.filter(p=>landing?(p[0]===landing.f||p[0]===landing.f+1):p[0]===f).map(([l,t,x,y,w,d,g])=>[x+(t?d/2:.45),y+(t?.45:d/2),g+6.6*l,0]);
 }finally{
  [tris,coarse,doorPins,masonry,stoneDetail]=old;flags.forEach((k,i)=>$(k).checked=state[i])
 }
}
function tourPosition(){
 if(landscape.outdoor){const p=landscape.outdoor;return {floor:0,x:p.x,y:p.y,z:landscapeField().terrainHeight(p.x,p.y)+1.62,pitch:tour.pitch,hour:$('#lsHour').selectedIndex===3?0:$('#lsHour').selectedIndex,outdoor:true}}
 const A=walkPoints[tour.node],B=tour.step?walkPoints[tour.step.to]:A,t=tour.step?.t||0;
 const mix=i=>A[i]+(B[i]-A[i])*t;
 return {floor:A[0],x:mix(1),y:mix(2),z:mix(3)*.6+1.62,pitch:tour.pitch,hour:$('#tourHour').selectedIndex}
}
function tourPlan(){
 const result=shortest(tour.node,tour.target,doorBits);
 tour.path=result.path||[];
 if(!tour.path.length)tour.auto=false;
 return tour.path
}
function tourJump(place){
 if(place==='outdoor'){landscapeExit();return}
 landscape.outdoor=null;
 const dest={folio:walkAnchor(1,24,98),gallery:walkAnchor(1,18,99),copyists:walkAnchor(1,37,51),archive:walkAnchor(2,19,38),stacks:walkAnchor(2,19,108),hall:walkAnchor(0,151,57),table:walkAnchor(0,160,56),kitchen:walkAnchor(0,152,41),hearth:walkAnchor(0,152,36),pantry:walkAnchor(0,154,38),church:walkAnchor(0,136,83),choir:walkAnchor(0,135,72),altar:walkAnchor(0,136,67),ribs:walkAnchor(0,136,78),aisle:walkAnchor(0,141,83),flight:walkAnchor(0,28,107),west:walkAnchor(0,24,38),east:walkAnchor(0,94,100),books:walkAnchor(1,95,40),desk:walkAnchor(1,73,100),shelf:walkAnchor(2,19,99),bed:walkAnchor(0,98,87),windows:walkAnchor(0,164,59),start:routing.start,vault:walkAnchor(0,107,129),door:walkAnchor(0,100,56),stairs:walkAnchor(0,29,104),script:walkAnchor(1,75,103),library:walkAnchor(2,95,38),route:tour.origin};
 let i=dest[place];
 const number=place.startsWith('rubric')?+place.slice(6):0,sign=rubrics[number-100];
 if(sign){
  const [x,y,a,b]=sign,d=3;
  i=walkAnchor(2,Math.floor(x+a*d),y+b*d);
  literary=true;mirrorOpen=number===115;tour.changed=true;tour.mesh=null;
  $('#walkSymbols').checked=$('#modelSymbols').checked=true;$('#symbolControls').hidden=false
 }
 const court=courts.find(c=>place==='court'+c[0]);
 if(court)i=walkAnchor(0,court[1]+Math.floor(court[3]/2)-1,court[2]+court[4]-3);
 if(place==='cloister')i=walkAnchor(0,55,81);
 if(place==='cloisterSide')i=walkAnchor(0,47,73);
 if(!walkOK(i))return;
 tour.node=i;tour.step=null;tour.auto=false;tour.keys.clear();tour.pitch=place==='books'?.22:place==='east'||place==='west'?.16:place==='flight'?.05:place==='desk'?-.19:place==='shelf'?-.12:place==='bed'?-.11:place==='windows'?-.12:place==='vault'?.35:place==='stairs'?-.24:place==='start'?.07:-.065;tour.err=0;tour.message='';
 tour.yaw=({west:-1.45,east:Math.PI,books:-Math.PI/2,flight:-Math.PI/2,desk:2.76,shelf:2.94,bed:-1.57,windows:.82,start:-Math.PI/2,vault:Math.PI/2,door:Math.PI,stairs:-Math.PI/2,script:-2.58,library:Math.PI,route:-Math.PI/2})[place];
 if(court||place==='cloister'||place==='cloisterSide'){
  tour.yaw=place==='cloisterSide'?-.29:place==='cloister'?-1.42:-1.45;tour.pitch=.04
 }
 const churchCamera={folio:[-1.25,-0.28],gallery:[-0.25,0.04],copyists:[-0.82,0.05],archive:[-2.94,0.06],stacks:[2.78,0.06],hall:[0,0.03],table:[-1.98,-0.21],kitchen:[-1.5,0.01],hearth:[-1.43,-0.1],pantry:[-0.16,0.05],church:[-1.57,.22],choir:[-1.45,.21],altar:[-1.57,.15],ribs:[-1.57,1.22],aisle:[-1.50,.22]}[place];
 if(churchCamera)[tour.yaw,tour.pitch]=churchCamera;
 if(sign){tour.yaw=Math.atan2(-sign[3],-sign[2]);tour.pitch=number===114?.29:.39}
 $('#walkPlace').value=place;tourPlan();
 if(place==='route'&&tour.path.length>1)tour.yaw=walkDirection(i,tour.path[1]);
 tourPaint()
}
function walkDirection(i,j){return Math.atan2(walkPoints[j][2]-walkPoints[i][2],walkPoints[j][1]-walkPoints[i][1])}
function tourOpen(){
 if(tour.open)return;
 tour.open=true;tour.changed=false;tour.origin=activeRoute?.path[0]??routing.start;
 tour.target=activeRoute?.path.at(-1)??'2-164';tour.stamp=0;
 $('#tourHour').selectedIndex=threeActive||medievalPreview?$('#daylight').selectedIndex:0;
 $('#tour').showModal();tourJump(activeRoute?'route':'start');journeyUpdate();visitorFirstOpen()
}
function tourStop(){tour.keys.clear();tour.auto=false;tour.drag=null}
function tourClose(){
 if(!tour.open)return;
 landscape.outdoor=null;
 tourStop();tour.open=false;cancelAnimationFrame(tour.raf);tour.raf=0;
 tour.mesh=tour.tiles=tour.step=null;
 if(tour.changed){tour.changed=false;changeDoors(doorBits)}
 else render();
 journeyUpdate()
}
function tourNearby(){
 const [f,x,y]=walkPoints[tour.node];if(f!==0)return -1;
 let best=4.6,id=-1;
 routing.doors.slice(0,5).forEach(([u,v],i)=>{const d=Math.hypot(u+.5-x,v+.5-y);if(d<best){best=d;id=i}});return id
}
function tourDoor(){
 if(landscape.outdoor){landscapeEnter();return}
 const id=tourNearby();if(id<0||tour.step)return;
 const mask=doorBits^(1<<id);
 if(!walkOK(tour.node,mask)){tour.message='Fai un passo indietro per liberare l’anta.';tourPaint();return}
 doorBits=mask;tour.changed=true;tour.message='';tour.auto=false;tourPlan();tourPaint()
}
function tourGuide(){
 tour.auto=!tour.auto&&tourPlan().length>1;
 tour.keys.clear();tour.message='';tourPaint();tourSchedule()
}
function tourSchedule(){if(!tour.raf&&tour.open)tour.raf=requestAnimationFrame(tourTick)}
function tourTick(now){
 tour.raf=0;if(!tour.open)return;
 if(landscape.outdoor){landscapeTick(now);return}
 if($('#lsEnabled').checked&&tour.node===routing.start&&tour.keys.has('s')&&!tour.step){landscapeExit();tourSchedule();return}
 const dt=Math.max(.001,Math.min(.1,(now-(tour.stamp||now-17))/1000));tour.stamp=now;
 const held=k=>+tour.keys.has(k);
 tour.yaw+=(held('arrowright')-held('arrowleft'))*dt*2;
 if(!tour.step){
  let to;
  if(tour.auto){
   to=tour.path[1];
   if(to===undefined)tour.auto=false;
   else{
    const delta=walkDirection(tour.node,to)-tour.yaw;
    const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
    tour.yaw+=Math.sign(turn)*Math.min(Math.abs(turn),dt*4);
    if(Math.abs(turn)>.12)to=undefined
   }
  }else{
   const p=held('w')+held('arrowup')-held('s')-held('arrowdown'),q=held('d')-held('a');
   if(p||q){
    const c=Math.cos(tour.yaw),s=Math.sin(tour.yaw),x=p*c-q*s,y=p*s+q*c;
    const horizontal=walkNext(tour.node,Math.sign(x),0),vertical=walkNext(tour.node,0,Math.sign(y));
    const weight=Math.abs(x)/(Math.abs(x)+Math.abs(y));
    tour.err+=weight;
    if(tour.err>=.5){tour.err--;to=horizontal??(weight<.84?vertical:undefined)}
    else to=vertical??(weight>.16?horizontal:undefined);
    tour.message=to===undefined?'Passaggio bloccato.':''
   }
  }
  if(mirrorEdge(tour.node,to)){tour.auto=false;tour.message='Usa Rivela passaggio per attraversare lo specchio.';to=undefined}
  if(to!==undefined)tour.step={to,t:0}
 }
 if(tour.step){
  tour.step.t+=dt*4.4;
  if(tour.step.t>=1){
   tour.node=tour.step.to;tour.step=null;$('#walkPlace').value='free';
   if(tour.path[1]===tour.node)tour.path.shift();else tourPlan();
   if(tour.path.length<2)tour.auto=false
  }
 }
 tourPaint();
 if(tour.step||tour.keys.size||tour.auto)tourSchedule();else tour.stamp=0
}
function tourMap(eye){
 if(eye.outdoor){landscapeTourMap(eye);return}
 const m=$('#radar');if(m.hidden)return;
 const g=m.getContext('2d'),U=x=>180+(x-eye.x)*9,V=y=>180+(y-eye.y)*9;
 g.fillStyle='#0c202aef';g.fillRect(0,0,360,360);
 for(const [x,y] of spatial.floors[eye.floor]){
  if(Math.abs(x-eye.x)>21||Math.abs(y-eye.y)>21)continue;
  g.fillStyle='#44616a';g.fillRect(U(x),V(y),9.5,9.5)
 }
 for(const i of tour.path){
  const [f,x,y]=walkPoints[i];if(f===eye.floor){g.fillStyle='#ffd38a';g.fillRect(U(x)-3,V(y)-3,6,6)}
 }
 for(const [l,x,y] of spatial.stairs)if(eye.floor===l||eye.floor===l+1){g.fillStyle='#71d9ff';g.fillRect(U(x)-5,V(y)-5,10,10)}
 if(!eye.floor)for(const {x,y,dx,dy,open} of doorLines()){
  g.strokeStyle=open?'#87ecc5':'#ff7162';g.lineWidth=6;g.beginPath();g.moveTo(U(x+.5),V(y+.5));g.lineTo(U(x+.5+dx*2.5),V(y+.5+dy*2.5));g.stroke()
 }
 g.save();g.translate(180,180);g.rotate(tour.yaw);g.fillStyle='#8cffe6';g.beginPath();g.moveTo(20,0);g.lineTo(-11,11);g.lineTo(-6,0);g.lineTo(-11,-11);g.fill();g.restore();
 g.fillStyle='#fff';g.font='bold 22px system-ui';g.fillText('N ↑',14,30)
}
// Keep the part of a polygon at or below the height z = cut (dollhouse cutaway for the high visitor cameras).
function cutPolygon(points,cut){
 if(points.every(v=>v[2]<=cut))return points;
 const out=[];
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length],ain=a[2]<=cut,bin=b[2]<=cut;
  if(ain)out.push(a);
  if(ain!==bin){const t=(cut-a[2])/(b[2]-a[2]);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,cut])}
 }
 return out
}
function tourRaster(g,W,H,eye){
 const img=g.createImageData(W,H),pix=img.data,depth=new Float32Array(W*H);
 const time=timesOfDay[eye.hour],sky=[0x92adbb,0xb47c58,0x141f32][eye.hour],fog=[0xbcc4bd,0xaf8161,0x263346][eye.hour];
 const scale=H/(2*Math.tan(34*Math.PI/180)),co=Math.cos(tour.yaw),si=Math.sin(tour.yaw),cp=Math.cos(eye.pitch),sp=Math.sin(eye.pitch);
 const red=sky>>16,green=(sky>>8)&255,blue=sky&255;
 for(let y=0;y<H;y++){
  const t=y/H+.68;
  for(let i=4*y*W;i<4*(y+1)*W;i+=4){pix[i]=red*t;pix[i+1]=green*t;pix[i+2]=blue*t;pix[i+3]=255}
 }
 const lighting=interiorLight.enabled&&!eye.outdoor?lightGrid():null;
 if(aging.amount.value||roomFinish.value||lighting)ageFields();
 const nearby=new Set();
 const reach=eye.outdoor?14:5;
 for(let i=-reach;i<=reach;i++)for(let j=-reach;j<=reach;j++){
  const list=tour.tiles.get(Math.floor(eye.x/8)+i+256*(Math.floor(eye.y/8)+j));
  if(list&&i*co+j*si>=-2)for(const t of list)nearby.add(t)
 }
 if(eye.figure)for(const t of eye.figure)nearby.add(t);
 const shade=[1,.72,.35][eye.hour];
 function project(p){
  const x=p[0]-eye.x,y=p[1]-eye.y,z=p[2]-eye.z,f=co*x+si*y;
  return [co*y-si*x,z*cp-f*sp,f*cp+z*sp]
 }
 for(const tri of nearby){
  const [label,key,p,q,r]=tri;
  const surfaceFloor=tour.joint===undefined?tour.layer:ageLayer(label);
  let world=[p,q,r];
  if(eye.cut!==undefined&&!label.startsWith('Visitor')){world=cutPolygon(world,eye.cut);if(world.length<3)continue}
  let poly=world.map(project);
  if(poly.every(v=>v[2]<.075)||poly.every(v=>v[2]>(eye.outdoor?115:38))||poly.every(v=>v[0]*scale>v[2]*W/2)||poly.every(v=>v[0]*scale< -v[2]*W/2)||poly.every(v=>v[1]*scale>v[2]*H/2)||poly.every(v=>v[1]*scale< -v[2]*H/2))continue;
  const x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2],u=r[0]-p[0],v=r[1]-p[1],w=r[2]-p[2];
  let X=y*w-z*v,Y=z*u-x*w,Z=x*v-y*u;if(p.length>5&&q.length>5&&r.length>5){X=p[3]+q[3]+r[3];Y=p[4]+q[4]+r[4];Z=p[5]+q[5]+r[5]}const len=Math.hypot(X,Y,Z);if(!len)continue;
  if(label==='VisitorLine'&&X*(eye.x-p[0])+Y*(eye.y-p[1])+Z*(eye.z-p[2])>0)continue;
  const kind=surfacesByColor.get(key),mat=kind?canvasFinish(kind):null,smooth=(label==='Visitor'||label==='VisitorLine'||label==='VisitorModel')&&p.length>5;
  const wearType=!eye.outdoor&&(aging.amount.value||roomFinish.value)?ageSurface(kind,X,Y,Z):0;
  const uv=kind?historicUV(kind,X,Y,Z):()=>[0,0];
  // A loaded model carries its own texture coordinates (and its texture); everything else derives them from position.
  const modelTex=label==='VisitorModel'&&tri[5]&&tri[6]>=0?tri[8].textures[tri[6]]:null;
  if(modelTex)world.forEach((t,i)=>poly[i].push(tri[5][2*i],tri[5][2*i+1]));
  else world.forEach((t,i)=>poly[i].push(...uv(t)));
  if(poly.some(t=>t[2]<.075)){
   const clip=[];
   for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length];
    if(a[2]>=.075)clip.push(a);
    if((a[2]>=.075)!==(b[2]>=.075))clip.push(a.map((e,j)=>e+(b[j]-e)*(.075-a[2])/(b[2]-a[2])))
   }
   poly=clip
  }
  const pts=poly.map(([x,y,d,U,V])=>[W/2+x*scale/d,H/2-y*scale/d,1/d,U/d,V/d]);
  const L=shade*(.55+.47*Math.abs(X*.42-Y*.46+Z*.78)/len),base=parseInt(key,16);
  for(let i=2;i<pts.length;i++){
   const [a,b,c]=[pts[0],pts[i-1],pts[i]];
   const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],det=dx*ey-dy*ex;
   if(Math.abs(det)<.001)continue;
   const left=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),right=Math.min(W-1,Math.ceil(Math.max(a[0],b[0],c[0]))),bottom=Math.min(H-1,Math.ceil(Math.max(a[1],b[1],c[1])));
   for(let j=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1])));j<=bottom;j++)for(let h=left;h<=right;h++){
    const B=((h-a[0])*ey-(j-a[1])*ex)/det,C=((j-a[1])*dx-(h-a[0])*dy)/det,A=1-B-C;
    if(A<-.00001||B<-.00001||C<-.00001)continue;
    const k=j*W+h,D=A*a[2]+B*b[2]+C*c[2];if(D<depth[k]||D<1/(eye.outdoor?115:38))continue;
    // A textured model (or an illustrated sprite) is sampled first: transparent texels leave the pixel and the depth untouched.
    let texel=-1;
    if(modelTex){
     const U=(A*a[3]+B*b[3]+C*c[3])/D,V=(A*a[4]+B*b[4]+C*c[4])/D,tw=modelTex.w,th=modelTex.h;
     const tx=Math.min(tw-1,Math.floor((((U%1)+1)%1)*tw)),ty=Math.min(th-1,Math.floor((((V%1)+1)%1)*th)),at=4*(ty*tw+tx),tt=tri[7];
     if(modelTex.alpha&&modelTex.d[at+3]<128)continue;
     texel=((modelTex.d[at]*tt[0]/255)<<16)|((modelTex.d[at+1]*tt[1]/255)<<8)|(modelTex.d[at+2]*tt[2]/255)
    }
    depth[k]=D;
    const d=1/D,fade=Math.min(1,d*d/(eye.outdoor?20000:1444));
    // The visitor is shaded per pixel from interpolated vertex normals so its round forms read as smooth.
    let Lc=L;
    if(smooth){const nx=A*p[3]+B*q[3]+C*r[3],ny=A*p[4]+B*q[4]+C*r[4],nz=A*p[5]+B*q[5]+C*r[5],nl=Math.hypot(nx,ny,nz)||1;const lit=Math.abs(nx*.42-ny*.46+nz*.78)/nl;Lc=label==='VisitorLine'?shade*.4:label==='VisitorModel'?shade*(.5+.62*lit):shade*(lit>.7?1.12:lit>.38?.92:.74)}
    let rgb=base;
    if(modelTex){
     rgb=texel;
     if(modelTex.alpha)Lc=.95 // illustrated sprites are painted flat: no extra shading
    }else if(mat){
     const U=(A*a[3]+B*b[3]+C*c[3])*d,V=(A*a[4]+B*b[4]+C*c[4])*d;
     rgb=mat.pixels[(Math.floor(U*256)&255)+256*(Math.floor(V*256)&255)]
    }
    if(wearType||lighting){
     const right=(h-W/2)*d/scale,up=(H/2-j)*d/scale,front=d*cp-up*sp;
     const Xw=eye.x+front*co-right*si,Yw=eye.y+front*si+right*co,Zw=eye.z+up*cp+d*sp-6.6*surfaceFloor;
     if(wearType)rgb=agedColor(rgb,wearType,surfaceFloor,Xw,Yw,Zw);
     if(lighting){
      const value=churchGlass.includes(key)&&eye.hour!==2?rgb:key==='ffef98'?0xffed9b:litPixel(rgb,Xw,Yw,Zw,surfaceFloor,eye.hour,Lc,lighting);
      const haze=fade*(eye.hour===2?.35:.68);
      pix[k*4]=(value>>16)*(1-haze)+(fog>>16)*haze;
      pix[k*4+1]=((value>>8)&255)*(1-haze)+((fog>>8)&255)*haze;
      pix[k*4+2]=(value&255)*(1-haze)+(fog&255)*haze;
      continue
     }
    }
    const fire=time.fire*.95/(1+.08*d*d);
    pix[k*4]=(rgb>>16)*(Lc+fire)*(1-fade)+(fog>>16)*fade;
    pix[k*4+1]=((rgb>>8)&255)*(Lc+fire*.53)*(1-fade)+((fog>>8)&255)*fade;
    pix[k*4+2]=(rgb&255)*(Lc+fire*.19)*(1-fade)+(fog&255)*fade
   }
  }
 }
 atmoCanvas(pix,depth,W,H,eye,project,scale);
 g.putImageData(img,0,0)
}
function tourPaint(){
 if(!tour.open)return;
 atmoTick();
 const eye=tourPosition(),el=$('#eye'),g=el.getContext('2d');
 tour.floor=eye.floor;
 if(eye.outdoor){
  const p=landscape.tourCenter;
  if(!tour.mesh||!p||Math.hypot(p[0]-eye.x,p[1]-eye.y)>24)landscapeTourScene();
  eye.mesh=tour.mesh;eye.lamps=[];const cam=visitorEye(eye);
  const w=el.clientWidth||800,h=el.clientHeight||480,ratio=Math.min(1,Math.sqrt((tour.keys.size?165000:380000)/(w*h)));
  const W=el.width=Math.round(w*ratio),H=el.height=Math.round(h*ratio);
  if(threeActive)try{g.drawImage(gpu.frame(tour.yaw,W,H,cam),0,0,W,H)}catch(e){engineError('Visita esterna WebGL interrotta.')}
  if(!threeActive)tourRaster(g,W,H,cam);
  tourMap(eye);$('#where').textContent='Esterno · sentiero e bosco · '+(threeActive?'Three.js':'Canvas');
  $('#tourNote').textContent='WASD · segui il sentiero · Porta dell’abbazia per rientrare';$('#walkDoor').disabled=false;$('#walkDoor').textContent='Porta dell’abbazia · E';$('#guideBtn').disabled=true;return
 }
 const [,X,Y]=walkPoints[tour.node];
 const ascending=walkPoints[tour.node][6].some(i=>{
  const [f,x,y]=walkPoints[i];
  return f>eye.floor&&walkOK(i)&&(x-X)*Math.cos(tour.yaw)+(y-Y)*Math.sin(tour.yaw)>.5
 });
 const layer=eye.floor+Number(!tour.envelope&&ascending);
 const nearbyFlight=landingAt(eye),landing=joinedLandings?nearbyFlight:null;
 $('#joinLevels').disabled=!stoneStairs||!tour.envelope;
 $('#otherLanding').hidden=!nearbyFlight;
 if(!tour.mesh||tour.joint!==landing?.x||(!landing&&layer!==tour.layer)||tour.mask!==doorBits)tourScene(layer,landing);
 tour.layer=layer;
 eye.mesh=tour.mesh;eye.lamps=tour.candles.slice().sort((p,q)=>Math.hypot(p[0]-eye.x,p[1]-eye.y)-Math.hypot(q[0]-eye.x,q[1]-eye.y));
 const cam=visitorEye(eye),w=el.clientWidth||800,h=el.clientHeight||480;
 const ratio=Math.min(1,Math.sqrt((threeActive?1500000:tour.step||tour.keys.size||tour.drag?165000:510000)/(w*h)));
 const W=el.width=Math.max(1,Math.round(w*ratio)),H=el.height=Math.max(1,Math.round(h*ratio));
 if(threeActive)try{
  g.fillStyle=['#a1bccd','#dba679','#102235'][eye.hour];g.fillRect(0,0,W,H);g.drawImage(gpu.frame(tour.yaw,W,H,cam),0,0,W,H)
 }catch(e){engineError('Visita WebGL interrotta.')}
 if(!threeActive)tourRaster(g,W,H,cam);
 tourMap(eye);
 const door=tourNearby(),room=screenIndex.get(eye.floor*256+Math.floor(eye.x/16)+16*Math.floor(eye.y/16));
 symbolUpdate(room);
 $('#where').textContent=vaultFloors[eye.floor]+(room===undefined?'':' · Stanza '+room)+' · '+(threeActive?'Three.js':'Canvas');
 $('#walkDoor').disabled=door<0;$('#walkDoor').textContent=door<0?'Porta · E':((doorBits&(1<<door))?'Chiudi':'Apri')+' P'+door+' · E';
 $('#guideBtn').disabled=tour.path.length<2;$('#guideBtn').textContent=tour.auto?'Pausa':'Segui percorso';
 atmoSchedule();
 $('#tourNote').textContent=tour.message||(tour.path.length>1?(tour.path.length-1)+' passi · '+(tour.target==='2-164'?'Biblioteca':'Destinazione scelta'):tour.path.length?'Destinazione raggiunta':'Nessun percorso con queste porte.');
}
function tourKey(key,down){
 if(down){tour.keys.add(key);tour.auto=false;if(!tour.raf&&!tour.step)tourTick(performance.now());else tourSchedule()}
 else tour.keys.delete(key)
}
function tourBind(){
 const eye=$('#eye');
 eye.onpointerdown=e=>{eye.setPointerCapture(e.pointerId);tour.drag=[e.clientX,e.clientY,tour.yaw,tour.pitch];tour.auto=false};
 eye.onpointermove=e=>{if(!tour.drag)return;const [x,y,a,b]=tour.drag;
  tour.yaw=a+(e.clientX-x)*.006;tour.pitch=Math.min(visitor.cam?1.5:1.15,Math.max(visitor.cam?-1.5:-1.15,b-(e.clientY-y)*.005));tourSchedule()};
 eye.onpointerup=eye.onpointercancel=()=>{tour.drag=null;tourSchedule()};
 document.querySelectorAll('[data-walk]').forEach(btn=>{
  btn.onpointerdown=e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);tourKey(btn.dataset.walk,true)};
  btn.onlostpointercapture=btn.onpointerup=btn.onpointercancel=()=>tourKey(btn.dataset.walk,false)
 });
 window.addEventListener('keydown',e=>{
  if(!tour.open||e.altKey||e.metaKey||e.ctrlKey)return;
  const k=e.key.toLowerCase();
  if(k==='e'){if(!e.repeat)tourDoor();return}
  if(k==='c'){if(!e.repeat)visitorCamera((visitor.cam+1)%4);return}
  if(!['a','s','w','d','arrowright','arrowleft','arrowup','arrowdown'].includes(k))return;
  if(e.target.tagName==='SELECT'&&k.startsWith('arrow'))return;
  e.preventDefault();tourKey(k,true)
 });
 window.addEventListener('keyup',e=>{if(tour.open)tourKey(e.key.toLowerCase(),false)});
 window.addEventListener('blur',()=>{if(tour.open)tourStop()});
 window.addEventListener('resize',()=>{if(tour.open)tourSchedule()})
}
tourBind()
