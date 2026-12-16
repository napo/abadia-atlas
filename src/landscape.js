// SPDX-License-Identifier: AGPL-3.0-or-later
// Optional landscape adapter; the analytical graph and both renderers remain shared.
const landscape={field:null,mesh:null,shell:null,stats:null,outdoor:null,key:'',hour:0};
const landscapeIndex=25;
$('#extent').innerHTML+='<option>Abbazia · paesaggio naturale</option>';
const originalGlobalModel=globalModel,originalDraw=draw,originalReset=reset;
function landscapeActive(){return view===4&&$('#extent').selectedIndex===landscapeIndex&&$('#lsEnabled').checked}
function landscapeOptions(){return {seed:Number($('#lsSeed').value)||1327,quality:$('#lsQuality').selectedIndex,density:Number($('#lsDensity').value)/100,snow:$('#lsSnow').checked}}
function landscapeGate(mesh){
 const result=[];
 for(const t of mesh){
  if(t[0]!=='Gatehouse'){result.push(t);continue}
  let pending=[t.slice(2)];
  for(const [axis,limit,sign] of [[0,132.7,1],[0,139.3,-1],[1,143,1],[1,178,-1],[2,-.5,1],[2,8.1,-1]]){
   const next=[];
   for(const poly of pending){
    const inside=[],outside=[];
    for(let i=0;i<poly.length;i++){
     const a=poly[i],b=poly[(i+1)%poly.length],d=(a[axis]-limit)*sign,e=(b[axis]-limit)*sign;
     (d>=0?inside:outside).push(a);
     if(d*e<0){const p=a.map((v,j)=>v+(b[j]-v)*d/(d-e));inside.push(p);outside.push(p)}
    }
    for(let i=2;i<outside.length;i++)result.push([t[0],t[1],outside[0],outside[i-1],outside[i]]);
    if(inside.length>=3)next.push(inside)
   }
   pending=next
  }
 }
 return result
}
function landscapeConstraints(){
 const rects=rooms.filter(r=>r[0]===0).map(([,x,y])=>[16*x,16*y,16*x+16,16*y+16,-.18]);
 const old=[tris,coarse,doorPins],pitch=$('#pitch').checked,land=$('#land').checked,ref=$('#footprint').checked;
 try{
  $('#pitch').checked=true;$('#land').checked=false;$('#footprint').checked=false;
  facadeModel(false,true);
  landscape.shell=landscapeGate(tris.filter(t=>t[0]!=='Terrain'&&t[0]!=='Screen grid'));
  const groups=new Map();
  for(const [name,,...pts] of landscape.shell){
   if(!pts.some(p=>Math.abs(p[2])<.05)||!pts.some(p=>p[2]>1))continue;
   if(!groups.has(name))groups.set(name,[Infinity,Infinity,-Infinity,-Infinity,-.18]);
   const r=groups.get(name);for(const [x,y] of pts){r[0]=Math.min(r[0],x);r[1]=Math.min(r[1],y);r[2]=Math.max(r[2],x);r[3]=Math.max(r[3],y)}
  }
  rects.push(...groups.values());
 }finally{[tris,coarse,doorPins]=old;$('#pitch').checked=pitch;$('#land').checked=land;$('#footprint').checked=ref}
 // Every measured low floor contributes a conservative terrain ceiling.
 for(const [x,y,h] of spatial.floors[0])if(h*.6<0)rects.push([x,y,x+1,y+1,h*.6-.18]);
 const p=walkPoints[routing.start];return {rects,entrance:[p[1],p[2],p[3]*.6]}
}
function landscapeField(){
 const opts=landscapeOptions(),key=JSON.stringify(opts);
 if(!landscape.field||key!==landscape.key){
  const start=performance.now(),constraints=landscapeConstraints();
  landscape.field=AtlasTerrain.create({...opts,...constraints});landscape.key=key;landscape.mesh=null;
  landscape.generationMs=performance.now()-start
 }return landscape.field
}
function landscapeTint(color,x,y,z){
 const hour=landscape.hour,night=hour===2,evening=hour===1,dawn=hour===3;
 const rgb=[16,8,0].map(k=>(parseInt(color,16)>>k)&255),tint=night?[.34,.43,.61]:evening?[1.02,.80,.66]:dawn?[.82,.79,.87]:[.91,.96,1];
 const d=Math.hypot(x-112,y-96),edge=Math.pow(Math.min(1,Math.max(0,(Math.max(Math.abs(x-112),Math.abs(y-96))-430)/260)),1.5)*.96,fog=Math.max(edge,$('#lsFog').checked?Math.min(.72,Math.max(0,(d-125)/780)+Math.max(0,-z-15)/320):Math.min(.4,d/2400));
 const air=night?[29,40,57]:evening?[155,127,114]:dawn?[150,153,168]:[151,167,174];
 return rgb.map((v,i)=>Math.round(Math.max(0,Math.min(255,v*tint[i]*(1-fog)+air[i]*fog))/8)*8).map(v=>Math.min(255,v).toString(16).padStart(2,'0')).join('')
}
// Snow on the hypothetical roofs: shallow pitches keep it, steep ones shed it, and a deterministic
// per-triangle hash breaks the cover into patches. Returns the colour blended towards cold white.
function landscapeRoofSnow(F,label,color,a,b,d){
 if(!/roof/i.test(label)||!$('#lsSnow').checked)return color;
 const u=b.map((v,i)=>v-a[i]),v=d.map((x,i)=>x-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;
 const flat=Math.abs(n[2])/l,t=Math.min(1,Math.max(0,(flat-.12)/.45)),hold=t*t*(3-2*t);
 const cx=(a[0]+b[0]+d[0])/3,cy=(a[1]+b[1]+d[1])/3,cover=Math.min(1,hold*(.62+.5*F.hash(Math.floor(cx*.7),Math.floor(cy*.7),91)));
 if(cover<.08)return color;
 const white=[0xe4,0xe9,0xec],rgb=[16,8,0].map(k=>(parseInt(color,16)>>k)&255);
 return rgb.map((x,i)=>Math.round(x+(white[i]-x)*cover*.88).toString(16).padStart(2,'0')).join('')
}
// Lit windows seen from outside: recesses coloured 34 2e xx (see exterior.js opening()) become warm
// and emissive (not darkened by the night tint). A deterministic share of them is lit per hour.
function landscapeWindowGlow(F,color){
 const hour=landscape.hour;
 if(!$('#lsWindows').checked||color.slice(0,4)!=='342e'||hour===0)return null;
 const id=parseInt(color.slice(4),16)-0x20,share=[0,.78,.38,.55][hour],glow=['','dea05c','ffc46b','c4965c'][hour];
 return F.hash(id,7,63)<share?glow:null
}
function landscapeGeometry(){
 const F=landscapeField(),out=[],q=F.quality,terrain=$('#lsTerrain').checked;
 landscape.hour=$('#lsHour').selectedIndex;
 function tri(label,c,a,b,d){const x=(a[0]+b[0]+d[0])/3,y=(a[1]+b[1]+d[1])/3,z=(a[2]+b[2]+d[2])/3;out.push([label,landscapeTint(c,x,y,z),a,b,d])}
 function quadL(label,c,a,b,d,e){tri(label,c,a,b,d);tri(label,c,a,d,e)}
 function rock(label,x,y,z,r,h,c,seed){
  const n=6,ring=[];for(let i=0;i<n;i++){const a=i*Math.PI*2/n,s=.8+.4*F.hash(seed,i,82);ring.push([x+Math.cos(a)*r*s,y+Math.sin(a)*r*s,z+.2*h*F.hash(seed,i,83)])}
  const top=[x+r*.23,y-r*.16,z+h];for(let i=0;i<n;i++)tri(label,c,ring[i],ring[(i+1)%n],top)
 }
 function branch(a,b,r,c){
  const d=b.map((v,i)=>v-a[i]),l=Math.hypot(...d),u=Math.abs(d[2]/l)>.9?[1,0,0]:[-d[1]/Math.hypot(d[0],d[1]),d[0]/Math.hypot(d[0],d[1]),0],v=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]].map(x=>x/l);
  const point=(p,t,k)=>p.map((x,j)=>x+r*t*(u[j]*Math.cos(k*Math.PI/2)+v[j]*Math.sin(k*Math.PI/2)));
  for(let i=0;i<4;i++)quadL('Vegetation',c,point(a,1,i),point(a,1,i+1),point(b,.45,i+1),point(b,.45,i))
 }
 if(terrain){
  // Adaptive tessellation: a warped, jittered base grid whose cells are subdivided near the
  // road and the abbey. Shared edges use the coarser neighbour's polyline, so there are no cracks.
  const n=[44,64,84][q],maxLevel=[1,2,3][q],corner=[];
  const axis=t=>Math.sign(t)*Math.pow(Math.abs(t),1.35)*690;
  for(let j=0;j<=n;j++){
   corner.push([]);
   for(let i=0;i<=n;i++){
    const u=(i/n-.5)*2,v=(j/n-.5)*2,stepX=Math.max(2,Math.abs(axis(Math.min(1,u+2/n))-axis(u))),stepY=Math.max(2,Math.abs(axis(Math.min(1,v+2/n))-axis(v)));
    corner[j].push([112+axis(u)+(F.hash(i,j,80)-.5)*stepX*.45,96+axis(v)+(F.hash(i,j,81)-.5)*stepY*.45])
   }
  }
  const level=[];
  for(let j=0;j<n;j++){
   level.push([]);
   for(let i=0;i<n;i++){
    const c=[corner[j][i],corner[j][i+1],corner[j+1][i],corner[j+1][i+1]],cx=(c[0][0]+c[3][0])/2,cy=(c[0][1]+c[3][1])/2;
    const size=(Math.hypot(c[1][0]-c[0][0],c[1][1]-c[0][1])+Math.hypot(c[2][0]-c[0][0],c[2][1]-c[0][1]))/2;
    const rd=F.roadAt(cx,cy).distance-size*.7,ad=F.distanceFromAbbey(cx,cy)-size*.7,target=rd<14?3.5:rd<34?7:ad<45?6:ad<130?12:rd<90?16:1e9;
    level[j].push(Math.max(0,Math.min(maxLevel,Math.ceil(Math.log2(size/target)))))
   }
  }
  const vertex=(x,y)=>{const nrm=F.terrainNormal(x,y);return [x,y,F.terrainHeight(x,y),nrm[0],nrm[1],nrm[2]]};
  const lerp=(A,B,t)=>A.map((v,k)=>v+(B[k]-v)*t);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const L=level[j][i],m=1<<L,c00=corner[j][i],c10=corner[j][i+1],c01=corner[j+1][i],c11=corner[j+1][i+1];
   // Edge levels: south, north, west, east. Missing neighbours keep the cell level.
   const eS=j?Math.min(L,level[j-1][i]):L,eN=j<n-1?Math.min(L,level[j+1][i]):L,eW=i?Math.min(L,level[j][i-1]):L,eE=i<n-1?Math.min(L,level[j][i+1]):L;
   const cache=new Map(),at=(a,b)=>{
    const key=a*1000+b;if(cache.has(key))return cache.get(key);
    const u=a/m,v=b/m,x=(1-v)*((1-u)*c00[0]+u*c10[0])+v*((1-u)*c01[0]+u*c11[0]),y=(1-v)*((1-u)*c00[1]+u*c10[1])+v*((1-u)*c01[1]+u*c11[1]);
    let P=null;
    const edge=(index,e)=>{const step=1<<(L-e);if(index%step===0)return null;const lo=index-index%step;return [lo,lo+step,(index-lo)/step]};
    let along=null,wing=null;
    if(b===0)along=edge(a,eS),wing=[0];else if(b===m)along=edge(a,eN),wing=[1];else if(a===0)along=edge(b,eW),wing=[2];else if(a===m)along=edge(b,eE),wing=[3];
    if(along){
     const [lo,hi,t]=along;
     const pick=k=>wing[0]<2?(wing[0]===0?[k,0]:[k,m]):(wing[0]===2?[0,k]:[m,k]);
     const A=at(...pick(lo)),B=at(...pick(hi));P=lerp(A,B,t);P[0]=x;P[1]=y;
    }else P=vertex(x,y);
    cache.set(key,P);return P
   };
   for(let b=0;b<m;b++)for(let a=0;a<m;a++){
    const A=at(a,b),B=at(a+1,b),C=at(a+1,b+1),D=at(a,b+1);
    const face=(U,V,W)=>{const x=(U[0]+V[0]+W[0])/3,y=(U[1]+V[1]+W[1])/3;tri('Terrain',F.terrainMaterial(x,y).color,U,V,W)};
    if((a+b+i+j)%2){face(A,B,D);face(B,C,D)}else{face(A,B,C);face(A,C,D)}
   }
  }
 }
 if($('#lsRoad').checked){
  for(let i=1;i<F.road.length;i++){
   const a=F.road[i-1],b=F.road[i],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),nx=-dy/l,ny=dx/l;
   const side=(p,s,w,z)=>[p[0]+nx*s*w,p[1]+ny*s*w,z];
   quadL('Access road','887c68',side(a,1,a[3],a[2]+.045),side(a,-1,a[3],a[2]+.045),side(b,-1,b[3],b[2]+.045),side(b,1,b[3],b[2]+.045));
   for(const s of [-1,1]){
    const A=side(a,s,a[3],a[2]),B=side(b,s,b[3],b[2]);
    const U=side(a,s,a[3]+.25,a[2]-.1),V=side(b,s,b[3]+.25,b[2]-.1);
    quadL('Drainage','53584e',A,B,V,U);
    // Dry-stone retaining face only on the downhill side and never taller than a plausible wall.
    const drop=Math.min(A[2]-F.terrainHeight(A[0]+nx*s*1.8,A[1]+ny*s*1.8),B[2]-F.terrainHeight(B[0]+nx*s*1.8,B[1]+ny*s*1.8));
    if(drop>.7){const H=Math.min(drop+.2,2.6);quadL('Retaining structures','8a8374',B,A,[A[0],A[1],A[2]-H],[B[0],B[1],B[2]-H])}
   }
  }
 }
 if($('#lsTrees').checked)for(const p of F.vegetation){
  const {x,y,z,height:h,radius:r,angle:a,species,seed}=p,conifer=species==='abete'||species==='peccio',near=Math.hypot(x-136,y-210)<190;
  branch([x,y,z],[x+.25,y-.15,z+h*.9],r,'554c40');
  const levels=near?[5,7,10][q]:4;
  for(let j=0;j<levels;j++){
   const t=.23+j*.66/levels,theta=a+j*2.399,reach=(conifer?(1-t)*.33:.20)*h*(.7+.45*F.hash(seed,j,88)),A=[x,y,z+h*t],B=[x+Math.cos(theta)*reach,y+Math.sin(theta)*reach,z+h*(t+(conifer?-.07:.14))];
   branch(A,B,r*(1-t)*.5,'665949');
   if(species==='spoglio'||(!conifer&&F.hash(seed,j,89)<.37)){
    if(near)branch(B,[B[0]+Math.cos(theta+.4)*1.8,B[1]+Math.sin(theta+.4)*1.8,B[2]+1.7],.07,'6b6154');
   }else{
    const c=conifer?'3c5049':species==='faggio'?'77654a':'7c704c';
    rock('Vegetation',B[0],B[1],B[2]-.6,reach*(conifer?.64:.80),conifer?1.5:2.6,c,seed+j)
   }
  }
  if(near&&F.hash(seed,0,90)<.22)rock('Understory',x+2,y-2,z,1.2,.7,'5b6350',seed)
 }
 if($('#lsRocks').checked)for(let i=0;i<[65,130,240][q];i++){
  const x=-230+F.hash(i,1,93)*700,y=-200+F.hash(i,2,93)*760;
  if(F.distanceFromAbbey(x,y)<10||F.roadAt(x,y).distance<8)continue;
  if(F.terrainSlope(x,y)<.22)continue;
  rock('Rocks',x,y,F.terrainHeight(x,y)-1,2+F.hash(i,3,93)*4,2+F.hash(i,4,93)*6,'928e80',i)
 }
 if($('#lsMountains').checked)for(let j=0;j<3;j++){
  // Sloped, periodic ridge bands: crests sit on a noisy ring and the foot runs inward below the ground.
  const n=120,r=860+j*200,ridge=k=>{
   const a=k*Math.PI*2/n,c=Math.cos(a),s=Math.sin(a),h=-30+70*Math.pow(F.noise(4*c+5+j*11,4*s+5,99),1.5)+24*F.noise(9*c+20,9*s+20+j,98),rr=r+90*(F.noise(3*c+9,3*s+9+j,97)-.5),z=h+j*28;
   return [[112+rr*c,96+rr*s,z],[112+(rr-(z+110)*2.4)*c,96+(rr-(z+110)*2.4)*s,-110]]
  };
  for(let i=0;i<n;i++){
   const [a,A]=ridge(i),[b,B]=ridge((i+1)%n);
   quadL('Distant mountains',['798b92','8b9aa0','9fabb0'][j],A,B,b,a)
  }
 }
 if($('#lsWalls').checked){
  // Conservative boundary near the facade footprint, leaving the gate corridor open.
  for(const [a,b] of [[[7,12],[214,12]],[[7,12],[7,165]],[[214,12],[214,165]],[[7,165],[126,165]],[[146,165],[214,165]]]){
   const len=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(len/6);
   for(let i=0;i<n;i++){
    const p=a.map((v,j)=>v+(b[j]-v)*i/n),r=a.map((v,j)=>v+(b[j]-v)*(i+1)/n),h=F.terrainHeight(...p)-.3,H=F.terrainHeight(...r)-.3;
    quadL('Hypothetical perimeter','948c78',[...p,h],[...r,H],[...r,H+2.7],[...p,h+2.7]);
    if(i%4===0)rock('Hypothetical buttress',p[0],p[1],h,.9,2.4,'8c8370',i)
   }
  }
 }
 // Short foundation skirts close the existing shell's zero-elevation base.
 for(const [label,c,a,b,d] of landscape.shell){
  const edge=[a,b,d].filter(p=>Math.abs(p[2])<.05);
  if(edge.length===2&&Math.hypot(edge[0][0]-edge[1][0],edge[0][1]-edge[1][1])>.1){const [A,B]=edge;quadL('Foundations',c,A,B,[B[0],B[1],F.terrainHeight(B[0],B[1])-.25],[A[0],A[1],F.terrainHeight(A[0],A[1])-.25])}
 }
 return out
}
// Diagnostic used by tests. Edges of mixed-level cells form T-junctions, so openness is judged
// geometrically: across every unmatched interior edge the mesh height must agree within 3 cm-units.
function landscapeIntegrity(){
 landscapeField();if(!landscape.mesh)landscapeModel();
 const key=p=>Math.round(p[0]*500)+','+Math.round(p[1]*500)+','+Math.round(p[2]*500),edges=new Map(),faces=[],bins=new Map(),cell=24;let invalid=0;
 for(const [label,,...v] of landscape.mesh){
  if(label!=='Terrain')continue;faces.push(v);
  if(v.some(p=>!p.slice(0,3).every(Number.isFinite)))invalid++;
  for(let i=0;i<3;i++){
   const a=v[i],b=v[(i+1)%3],ka=key(a),kb=key(b),k=ka<kb?ka+'|'+kb:kb+'|'+ka;
   const e=edges.get(k)||{n:0,a,b};e.n++;edges.set(k,e)
  }
  const xs=v.map(p=>p[0]),ys=v.map(p=>p[1]);
  for(let i=Math.floor(Math.min(...xs)/cell);i<=Math.floor(Math.max(...xs)/cell);i++)for(let j=Math.floor(Math.min(...ys)/cell);j<=Math.floor(Math.max(...ys)/cell);j++){const k=i+','+j;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(v)}
 }
 const height=(x,y)=>{
  for(const [A,B,C] of bins.get(Math.floor(x/cell)+','+Math.floor(y/cell))||[]){
   const d=(B[1]-C[1])*(A[0]-C[0])+(C[0]-B[0])*(A[1]-C[1]),u=((B[1]-C[1])*(x-C[0])+(C[0]-B[0])*(y-C[1]))/d,v=((C[1]-A[1])*(x-C[0])+(A[0]-C[0])*(y-C[1]))/d;
   if(u>=-1e-9&&v>=-1e-9&&u+v<=1+1e-9)return u*A[2]+v*B[2]+(1-u-v)*C[2]
  }return null
 };
 let open=0,overshared=0,worst=0;
 for(const {n,a,b} of edges.values()){
  if(n>2)overshared++;
  const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;
  if(n!==1||Math.max(Math.abs(x-112),Math.abs(y-96))>=560)continue;
  const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l*.01,ny=(b[0]-a[0])/l*.01,L=height(x+nx,y+ny),R=height(x-nx,y-ny);
  if(L===null||R===null){open++;continue}
  worst=Math.max(worst,Math.abs(L-R));if(Math.abs(L-R)>.03)open++
 }
 return {terrainTriangles:faces.length,invalid,interiorOpenEdges:open,overSharedEdges:overshared,worstSeamHeight:+worst.toFixed(4)}
}
function landscapeModel(refit=false){
 const start=performance.now();
 landscape.mesh=landscapeGeometry();
 const FS=landscapeField();landscape.hour=$('#lsHour').selectedIndex;
 tris=landscape.shell.map(([l,c,a,b,d])=>[l,landscapeWindowGlow(FS,c)||landscapeTint(landscapeRoofSnow(FS,l,c,a,b,d),(a[0]+b[0]+d[0])/3,(a[1]+b[1]+d[1])/3,(a[2]+b[2]+d[2])/3),a,b,d]).concat(landscape.mesh);coarse=tris;doorPins=[];
 // Canvas orbit view: the ring is drawn per frame without its camera-facing side.
 landscape.base=tris.filter(t=>t[0]!=='Distant mountains');
 landscape.ring=tris.filter(t=>t[0]==='Distant mountains').map(t=>{const x=(t[2][0]+t[3][0]+t[4][0])/3-112,y=(t[2][1]+t[3][1]+t[4][1])/3-96,l=Math.hypot(x,y)||1;return {tri:t,x:x/l,y:y/l}});
 landscape.stats={generationMs:landscape.generationMs,meshMs:performance.now()-start,triangles:tris.length,landscapeTriangles:landscape.mesh.length,trees:landscape.field.vegetation.length,materialBuckets:new Set(tris.map(t=>t[1])).size,geometryBytes:tris.length*9*4};
 $('#lsStats').textContent=tris.length.toLocaleString('it')+' triangoli · '+landscape.stats.trees+' alberi · generazione '+landscape.stats.generationMs.toFixed(0)+' ms · geometria '+landscape.stats.meshMs.toFixed(0)+' ms';
 $('#heading').textContent='Abbazia · paesaggio naturale';$('#gstats').textContent=$('#lsStats').textContent;
 for(const id of ['#unityPanel','#exteriorPanel','#indoorPanel'])$(id).hidden=true;
 $('#msg').textContent='Paesaggio ipotetico · fine autunno 1327 · nessuna georeferenziazione reale.';
 if(refit)landscapeView(0);else render()
}
globalModel=function(refit,joined=-1){if(joined<0&&view===4&&$('#extent').selectedIndex===landscapeIndex){if($('#lsEnabled').checked)return landscapeModel(refit);$('#extent').selectedIndex=unityIndex}return originalGlobalModel(...arguments)};
function landscapeOpen(){ $('#lsEnabled').checked=true;$('#landscapePanel').open=true;goExtent(landscapeIndex);landscapeView(0)}
function landscapeHide(){ $('#lsEnabled').checked=false;landscape.outdoor=null;goExtent(unityIndex)}
function landscapeChange(){
 landscape.field=null;landscape.mesh=null;tour.mesh=null;
 if(!$('#lsEnabled').checked){if(landscape.outdoor){landscape.outdoor=null;tourJump('start')}if($('#extent').selectedIndex===landscapeIndex)goExtent(unityIndex);return}
 if(tour.open&&landscape.outdoor){const p=landscapeField().road[0];landscape.outdoor={x:p[0],y:p[1]+3};landscapeModel(false);tourPaint();return}
 goExtent(landscapeIndex)
}
function landscapeView(i=0){
 if(!landscapeActive()){landscapeOpen();if(!i)return}
 const poses=[[112,110,-12,560,-.42,.62],[115,150,-8,520,2.9,.20],[132,242,-6,190,.12,.55],[136,167,7,75,0,.37],[112,160,-20,800,0,1.49],[-26,260,-12,230,-.55,.28],[80,100,-18,590,1.1,.48],[112,220,-15,1050,2.7,.26]];
 [cx,cy,cz,span,a,b]=poses[i];px=py=0;zoom=1;
 if(i===7&&$('#lsHour').selectedIndex!==1){$('#lsHour').selectedIndex=1;landscapeModel(false)}
 $('#lsCamera').selectedIndex=i;render()
}
reset=function(){if(landscapeActive())landscapeView(0);else originalReset()};
draw=function(){
 // The orthographic orbit would look through the near side of the mountain ring; hide only those segments.
 const saved=[tris,coarse],ring=landscapeActive()&&!threeActive&&landscape.ring;
 if(ring){
  const dx=Math.sin(a),dy=Math.cos(a);
  tris=coarse=landscape.base.concat(landscape.ring.filter(r=>r.x*dx+r.y*dy<.3).map(r=>r.tri));
 }
 try{originalDraw()}finally{if(ring)[tris,coarse]=saved}
 if(!landscapeActive()||threeActive)return;
 const W=canvas.width,H=canvas.height,g=ctx.createLinearGradient(0,0,0,H),h=landscape.hour;
 const sky=h===2?['#091322','#354656']:h===1?['#555264','#b39781']:h===3?['#666d89','#c7b9aa']:['#536c81','#b7c1bc'];
 g.addColorStop(0,sky[0]);g.addColorStop(1,sky[1]);ctx.globalCompositeOperation='destination-over';ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.globalCompositeOperation='source-over'
};
function landscapeDownload(data,name,type){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function landscapeExport(kind){
 landscapeField();if(!landscape.mesh)landscapeModel();const old=tris;
 try{tris=kind==='AbbeyLandscape'?landscape.shell.concat(landscape.mesh):kind==='Landscape'?landscape.mesh:landscape.mesh.filter(t=>kind==='Vegetation'?['Vegetation','Understory'].includes(t[0]):['Terrain','Access road','Drainage','Retaining structures'].includes(t[0]));landscapeDownload(modelGLB(),kind+'.glb','model/gltf-binary')}finally{tris=old}
}
function landscapeDataset(){
 const F=landscapeField(),features=[],add=(geometry,properties)=>features.push({type:'Feature',geometry,properties});
 for(const [x,y,X,Y,z] of F.rects)add({type:'Polygon',coordinates:[[[x,y],[X,y],[X,Y],[x,Y],[x,y]]]},{kind:'footprint',terrainCeiling:z,evidence:'conservative spatial and inferred facade envelope'});
 add({type:'LineString',coordinates:F.road.map(p=>p.slice(0,3))},{kind:'road',evidence:'hypothetical',maxLongitudinalGrade:.105});
 for(const p of F.vegetation)add({type:'Point',coordinates:[p.x,p.y,p.z]},{...p,kind:'vegetation'});
 for(let y=-300;y<=600;y+=20)for(let x=-340;x<=580;x+=20)add({type:'Point',coordinates:[x,y,F.terrainHeight(x,y)]},{kind:'terrainSample',slopeRadians:F.terrainSlope(x,y),walkable:F.isWalkableTerrain(x,y),material:F.terrainMaterial(x,y)});
 return {type:'FeatureCollection',atlas:{coordinateSystem:'Local Atlas XY, Z up; not WGS84; no geographic coordinates',units:'model units; not surveyed metres',seed:F.seed,quality:F.quality,density:F.density,snow:F.snow,algorithmVersion:1,sampleSpacing:20,bounds:F.bounds},features}
}
function landscapeData(){landscapeDownload(JSON.stringify(landscapeDataset()),'Landscape-local.geojson','application/geo+json')}
// Outdoor movement is continuous and never adds or edits original routing nodes.
function landscapeWalk(){landscapeOpen();tourOpen();landscapeExit()}
function landscapeExit(){
 if(!$('#lsEnabled').checked)return;const F=landscapeField();
 if(!landscape.mesh)landscapeModel();landscape.outdoor={x:F.entrance[0],y:F.entrance[1]+2};tour.step=null;tour.auto=false;tour.keys.clear();tour.mesh=null;tour.yaw=Math.PI/2;tour.pitch=.04;tourPaint()
}
function landscapeEnter(){landscape.outdoor=null;tour.mesh=null;tourJump('start')}
function landscapeMove(dx,dy){
 const p=landscape.outdoor,F=landscapeField(),n=Math.ceil(Math.hypot(dx,dy)/.3)||1;
 for(let i=0;i<n;i++){
  const x=p.x+dx/n,y=p.y+dy/n;
  if(Math.hypot(x-F.entrance[0],y-F.entrance[1])<1.6&&dy<0){landscapeEnter();return true}
  if(F.isWalkableTerrain(x,y)&&Math.abs(F.terrainHeight(x,y)-F.terrainHeight(p.x,p.y))<.35){p.x=x;p.y=y}
 }return false
}
function landscapeTick(now){
 const dt=Math.max(.001,Math.min(.1,(now-(tour.stamp||now-17))/1000));tour.stamp=now;
 const held=k=>+tour.keys.has(k);tour.yaw+=(held('arrowright')-held('arrowleft'))*dt*2;
 const p=held('w')+held('arrowup')-held('s')-held('arrowdown'),q=held('d')-held('a'),d=Math.hypot(p,q)||1,c=Math.cos(tour.yaw),s=Math.sin(tour.yaw);
 landscapeMove((p*c-q*s)*dt*4/d,(p*s+q*c)*dt*4/d);tourPaint();
 if(tour.keys.size)tourSchedule();else tour.stamp=0
}
function landscapeTourScene(){
 const F=landscapeField(),p=landscape.outdoor;
 if(!landscape.mesh)landscapeModel();
 tour.layer=0;tour.joint=undefined;tour.mask=doorBits;tour.candles=[];
 const faces=landscape.shell.concat(landscape.mesh),r=115;
 tour.mesh=faces.filter(t=>!t[0].startsWith('Distant')&&t.slice(2).some(v=>Math.abs(v[0]-p.x)<r&&Math.abs(v[1]-p.y)<r));
 tour.tiles=new Map();
 for(const t of tour.mesh){
  const pts=t.slice(2),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
  for(let x=Math.floor(Math.min(...xs)/8);x<=Math.floor(Math.max(...xs)/8);x++)for(let y=Math.floor(Math.min(...ys)/8);y<=Math.floor(Math.max(...ys)/8);y++){const k=x+256*y;if(!tour.tiles.has(k))tour.tiles.set(k,[]);tour.tiles.get(k).push(t)}
 }
 landscape.tourCenter=[p.x,p.y]
}
function landscapeTourMap(eye){
 const el=$('#radar');if(el.hidden)return;const g=el.getContext('2d'),F=landscapeField(),U=x=>180+(x-eye.x)*1.2,V=y=>180+(y-eye.y)*1.2;
 g.fillStyle='#283b40';g.fillRect(0,0,360,360);
 g.fillStyle='#818778';for(const [x,y,X,Y] of F.rects)g.fillRect(U(x),V(y),(X-x)*1.2,(Y-y)*1.2);
 g.strokeStyle='#e2c99a';g.lineWidth=4;g.beginPath();F.road.forEach((p,i)=>i?g.lineTo(U(p[0]),V(p[1])):g.moveTo(U(p[0]),V(p[1])));g.stroke();
 g.fillStyle='#a7c998';for(const p of F.vegetation)g.fillRect(U(p.x),V(p.y),2,2);
 g.fillStyle='#97ffe2';g.beginPath();g.arc(180,180,5,0,7);g.fill();g.strokeStyle='#97ffe2';g.beginPath();g.moveTo(180,180);g.lineTo(180+22*Math.cos(tour.yaw),180+22*Math.sin(tour.yaw));g.stroke();g.fillStyle='#fff';g.font='20px system-ui';g.fillText('N ↑',12,26)
}
