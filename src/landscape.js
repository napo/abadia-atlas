// SPDX-License-Identifier: AGPL-3.0-or-later
// Optional landscape adapter; the analytical graph and both renderers remain shared.
const landscape={field:null,mesh:null,shell:null,stats:null,outdoor:null,key:'',hour:0};
const landscapeIndex=25;
$('#extent').innerHTML+='<option>Abbazia · paesaggio naturale</option>';
const originalGlobalModel=globalModel,originalDraw=draw,originalReset=reset;
function landscapeActive(){return view===4&&$('#extent').selectedIndex===landscapeIndex&&$('#lsEnabled').checked}
// Procedural material kind per mesh label, shared by the Canvas and Three.js renderers so the
// landscape reads with lived-in surfaces (tile, stone, ground, foliage) instead of flat colour.
function landscapeKind(label){
 if(!label||typeof label!=='string')return null;
 if(/roof/i.test(label))return 'roof';
 if(label==='Terrain'||label==='Access road'||label==='Drainage')return 'ground';
 if(label==='Vegetation'||label==='Understory')return 'foliage';
 if(label==='Rocks'||label==='Foundations'||label==='Retaining structures'||/perimeter|buttress/i.test(label))return 'masonry';
 if(label==='Gatehouse'||label==='Chapel'||label==='Belfry'||/range|court|wing|Edificio|Arcades|Cloister/i.test(label))return 'limestone';
 return null
}
function landscapeShade(color,f){
 const rgb=[16,8,0].map(k=>Math.max(0,Math.min(255,Math.round(((parseInt(color,16)>>k)&255)*f))));
 return rgb.map(v=>v.toString(16).padStart(2,'0')).join('')
}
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
 const rgb=[16,8,0].map(k=>(parseInt(color,16)>>k)&255),tint=night?[.34,.43,.61]:evening?[1.08,.78,.60]:dawn?[.88,.80,.86]:[1.04,.97,.88];
 const d=Math.hypot(x-112,y-96),edge=Math.pow(Math.min(1,Math.max(0,(Math.max(Math.abs(x-112),Math.abs(y-96))-270)/230)),1.5)*.97,fog=Math.max(edge,$('#lsFog').checked?Math.min(.6,Math.max(0,(d-125)/700)+Math.max(0,-z-15)/320):Math.min(.45,d/2200));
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
  const top=[x+r*.23,y-r*.16,z+h];for(let i=0;i<n;i++)tri(label,landscapeShade(c,.72+.5*F.hash(seed,i,84)),ring[i],ring[(i+1)%n],top)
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
    const rd=F.roadAt(cx,cy).distance-size*.7,ad=F.distanceFromAbbey(cx,cy)-size*.7,target=rd<14?3.5:rd<34?7:ad<45?3.5:ad<130?8:rd<90?16:1e9;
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
   // Worn wheel ruts and a grassy crown: the track reads as used, not painted.
   const off=(p,o,z)=>[p[0]+nx*o,p[1]+ny*o,z];
   for(const s of [-1,1])quadL('Access road','6d604c',off(a,s*1.12+.18,a[2]+.06),off(a,s*1.12-.18,a[2]+.06),off(b,s*1.12-.18,b[2]+.06),off(b,s*1.12+.18,b[2]+.06));
   quadL('Access road','77734f',off(a,.32,a[2]+.055),off(a,-.32,a[2]+.055),off(b,-.32,b[2]+.055),off(b,.32,b[2]+.055));
   for(const s of [-1,1]){
    const A=side(a,s,a[3],a[2]),B=side(b,s,b[3],b[2]);
    const U=side(a,s,a[3]+.25,a[2]-.1),V=side(b,s,b[3]+.25,b[2]-.1);
    quadL('Drainage','53584e',A,B,V,U);
    // Dry-stone retaining face only on the downhill side and never taller than a plausible wall.
    const drop=Math.min(A[2]-F.terrainHeight(A[0]+nx*s*1.8,A[1]+ny*s*1.8),B[2]-F.terrainHeight(B[0]+nx*s*1.8,B[1]+ny*s*1.8));
    if(drop>.7){const H=Math.min(drop+.2,2.6);quadL('Retaining structures','8a8374',B,A,[A[0],A[1],A[2]-H],[B[0],B[1],B[2]-H])}
    // Dry-stone parapet blocks on the exposed downhill edge near the abbey: the steep
    // mule track reading (Sacra di San Michele as historical inspiration, level 3).
    if(i<44&&drop>1.4&&i%3===0)rock('Retaining structures',A[0]+nx*s*.4,A[1]+ny*s*.4,A[2]-.2,.34,.42,'7d7462',i*2+s)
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
    const c=conifer?(F.hash(seed,j,86)<.5?'35493f':'41584a'):species==='faggio'?(F.hash(seed,j,86)<.5?'77654a':'8a6a44'):(F.hash(seed,j,86)<.5?'7c704c':'6d6a42');
    rock('Vegetation',B[0],B[1],B[2]-.6,reach*(conifer?.64:.80),conifer?1.5:2.6,c,seed+j);
    // A second, offset crown mass breaks the single-blob silhouette on nearby trees.
    if(near)rock('Vegetation',B[0]+Math.cos(theta+1.7)*reach*.42,B[1]+Math.sin(theta+1.7)*reach*.42,B[2]-.2,reach*.5,conifer?1.1:1.9,landscapeShade(c,1.12),seed+40+j)
   }
  }
  if(near&&F.hash(seed,0,90)<.45)rock('Understory',x+2,y-2,z,1.2,.7,'5b6350',seed);
  if(near&&F.hash(seed,1,90)<.3)rock('Understory',x-2.4,y+1.6,z,.9,.55,'66543e',seed+9)
 }
 if($('#lsRocks').checked)for(let i=0;i<[65,130,240][q];i++){
  const x=-230+F.hash(i,1,93)*700,y=-200+F.hash(i,2,93)*760;
  if(F.distanceFromAbbey(x,y)<2.5||F.roadAt(x,y).distance<8)continue;
  if(F.terrainSlope(x,y)<.22)continue;
  rock('Rocks',x,y,F.terrainHeight(x,y)-1,2+F.hash(i,3,93)*4,2+F.hash(i,4,93)*6,'928e80',i)
 }
 if($('#lsMountains').checked){
  // Distant mountains as stacked silhouette layers, like cut paper with mist between the planes: five near-vertical curtains around the
  // abbey, each with its own ridge line (ridged noise: sharp peaks, wide saddles). Nearer layers are darker and greener, farther ones
  // paler and bluer; every layer dissolves into the air colour towards its foot, so the ridges read against each other. Vertical
  // curtains have no sloping flank to stripe, so there are no radial streaks.
  const LAYERS=5,N=200,ROWS=4,snowOn=$('#lsSnow').checked,noise=F.noise;
  const rgb=c=>[16,8,0].map(k=>(c>>k)&255),mixc=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const near=rgb(0x3f5048),far=rgb(0x8d9faa),rockC=rgb(0x7f8584),snowC=rgb(0xdfe5e8),air=rgb(0xa9b8c0);
  const hexc=c=>c.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('');
  for(let j=0;j<LAYERS;j++){
   const f=j/(LAYERS-1),r0=900+j*110,amp=60+j*30,foot=-150,crest=[];
   for(let k=0;k<=N;k++){
    const kk=k%N,a=kk*Math.PI*2/N,c=Math.cos(a),s=Math.sin(a);
    let sum=0,tot=0,w=1,fr=1;
    for(let o=0;o<3;o++){const n=1-Math.abs(2*noise(2.3*fr*c+7+j*13,2.3*fr*s+5+o*5,60+o)-1);sum+=w*n*n;tot+=w;w*=.5;fr*=2.3}
    crest.push({c,s,z:-10+amp*(.25+.75*Math.pow(sum/tot,1.4)),rr:r0+40*(noise(1.5*c+9,1.5*s+9+j,97)-.5)})
   }
   const at=(k,t)=>{const p=crest[k],z=p.z+(foot-p.z)*t,rr=p.rr-(p.z-foot)*.25*t;return [112+rr*p.c,96+rr*p.s,z]};
   const base=mixc(near,far,f);
   for(let k=0;k<N;k++)for(let r=0;r<ROWS;r++){
    const t0=r/ROWS,t1=(r+1)/ROWS,A=at(k,t0),B=at(k+1,t0),C=at(k+1,t1),D=at(k,t1);
    const light=.92+.14*(noise(k*.04+j*3,r*.5,93)-.5),u=noise(k*.09+j*5,r*.7,95);
    let col=mixc(base,rockC,(1-t0)*(.25+.45*f)+.2*u);
    // Snow on the highest crests (a little always, more with "Neve e brina").
    const zc=(crest[k].z+crest[k+1].z)/2,snowT=Math.max(0,(zc-(snowOn?50:105)))/90;
    if(r===0&&snowT>0)col=mixc(col,snowC,Math.min(.95,.35+snowT*1.2));
    else if(r===1&&snowT>.5)col=mixc(col,snowC,Math.min(.6,snowT-.4));
    col=mixc(col.map(x=>x*light),air,Math.min(.93,.1+.45*f+.62*t0*t0));
    quadL('Distant mountains',hexc(col),A,B,C,D)
   }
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
 // Foundation skirts close the shell's zero-elevation base in dark rubble stone, and a
 // scree apron spreads from the wall foot over the slope: the visible contact that stops
 // the building reading as a model placed on the terrain.
 for(const [label,c,a,b,d] of landscape.shell){
  const edge=[a,b,d].filter(p=>Math.abs(p[2])<.05);
  if(edge.length!==2||Math.hypot(edge[0][0]-edge[1][0],edge[0][1]-edge[1][1])<=.1)continue;
  const [A,B]=edge;
  quadL('Foundations','6f6250',A,B,[B[0],B[1],F.terrainHeight(B[0],B[1])-.7],[A[0],A[1],F.terrainHeight(A[0],A[1])-.7]);
  const mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2,dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy);
  let nx=-dy/l,ny=dx/l;
  if((mx+nx-112)**2+(my+ny-96)**2<(mx-112)**2+(my-96)**2){nx=-nx;ny=-ny}
  const out=(P,w)=>[P[0]+nx*w,P[1]+ny*w,F.terrainHeight(P[0]+nx*w,P[1]+ny*w)+.06];
  quadL('Foundations','5d5648',out(A,.1),out(B,.1),out(B,2.6),out(A,2.6))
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
 // Orbit views draw the scene without the curtain geometry (first person keeps it): see landscapeBackdrop.
 landscape.base=tris.filter(t=>t[0]!=='Distant mountains');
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
 const poses=[[112,110,-6,385,-.42,.55],[118,138,-2,430,2.9,.24],[132,242,-6,190,.12,.55],[136,178,5,118,.22,.32],[112,160,-20,800,0,1.49],[-26,260,-12,230,-.55,.28],[80,100,-18,590,1.1,.48],[112,220,-15,1050,2.7,.26]];
 [cx,cy,cz,span,a,b]=poses[i];px=py=0;zoom=1;
 if(i===7&&$('#lsHour').selectedIndex!==1){$('#lsHour').selectedIndex=1;landscapeModel(false)}
 $('#lsCamera').selectedIndex=i;render()
}
reset=function(){if(landscapeActive())landscapeView(0);else originalReset()};
// Orbit views (orthographic, both engines) cannot show distant mountains as geometry: a far ring is either cropped by the frame or reads as
// a crater. They are painted as a backdrop instead: five layers of ridge silhouettes (cut-paper look) with mist between the planes,
// scrolled by the viewing azimuth. First person (perspective) keeps the curtain geometry of 'Distant mountains'.
function landscapeBackdrop(g,W,H,under){
 if(!landscapeActive())return;
 const h=landscape.hour,F=landscapeField(),noise=F.noise,mountains=$('#lsMountains').checked,snowOn=$('#lsSnow').checked;
 const sky=h===2?['#091322','#354656']:h===1?['#555264','#b39781']:h===3?['#666d89','#c7b9aa']:['#536c81','#b7c1bc'];
 const pal=[
  {near:[63,80,72],far:[141,159,170],air:[183,193,188],snow:[222,228,232]},
  {near:[74,62,70],far:[170,140,136],air:[179,151,129],snow:[238,214,200]},
  {near:[14,22,34],far:[34,47,66],air:[53,70,86],snow:[95,112,132]},
  {near:[58,60,78],far:[150,150,172],air:[199,185,170],snow:[226,222,230]}][h]||{};
 const mix=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t),css=c=>'rgb('+c.map(v=>Math.round(v)).join(',')+')';
 // Where the far horizon sits: low pitch shows it high up the frame, a steep top-down view hides it.
 const yh=H*Math.max(-.3,Math.min(.5,.5-.6*(b-.2))),fov=1.75,K=W/fov;
 const paintSky=()=>{
  const gr=g.createLinearGradient(0,0,0,H);
  gr.addColorStop(0,sky[0]);gr.addColorStop(.38,sky[1]);gr.addColorStop(.72,css(mix(pal.air,pal.far,.45)));gr.addColorStop(1,css(mix(pal.air,pal.near,.78)));
  g.fillStyle=gr;g.fillRect(0,0,W,H);
  // Low sun (or moon) with a wide halo, placed by hour and scrolled with the azimuth:
  // the warm key light the whole scene is graded around.
  const sunA=[-.7,2.2,.4,-2.4][h],rel=((sunA-a+Math.PI*3)%(Math.PI*2))-Math.PI;
  if(Math.abs(rel)<1.15&&h!==2){
   const sx=W/2+rel*K,sy=yh-H*(h===0?.34:h===1?.13:.2),warm=h===1?'255,176,102':h===3?'255,196,150':'255,226,178';
   const halo=g.createRadialGradient(sx,sy,0,sx,sy,H*.55);
   halo.addColorStop(0,`rgba(${warm},.85)`);halo.addColorStop(.12,`rgba(${warm},.38)`);halo.addColorStop(1,`rgba(${warm},0)`);
   g.fillStyle=halo;g.fillRect(0,0,W,H);
   g.beginPath();g.arc(sx,sy,Math.max(7,H*.018),0,7);g.fillStyle=`rgba(${warm},.95)`;g.fill()
  }
  // Slow cloud bands, deterministic in azimuth so they scroll with the view.
  g.save();
  for(let band=0;band<3;band++){
   const cy=yh-H*(.42-band*.13);
   for(let i=0;i<26;i++){
    const th=-Math.PI/2+((i*97+band*41)%260)/100-a,c=Math.cos(th),s=Math.sin(th);
    const n=noise(1.8*c+band*7,1.8*s+3,71+band);
    if(n<.52)continue;
    const x=W/2+(((i*97+band*41)%260)/100-1.3)*K,y=cy+(n-.65)*H*.05,r=H*(.05+.09*n);
    const cg=g.createRadialGradient(x,y,0,x,y,r);
    const tone=h===2?'160,180,205':h===1?'232,190,160':'238,242,240';
    cg.addColorStop(0,`rgba(${tone},${.16+.2*n})`);cg.addColorStop(1,`rgba(${tone},0)`);
    g.fillStyle=cg;g.beginPath();g.ellipse(x,y,r*2.6,r*.42,0,0,7);g.fill()
   }
  }
  g.restore()
 };
 g.save();
 if(!under)paintSky();
 g.globalCompositeOperation=under?'destination-over':'source-over';
 if(mountains&&yh>-H*.1){
  const L=5,order=[...Array(L).keys()];
  if(!under)order.reverse();   // painted over: far first; painted under: near first
  for(const j of order){
   // The terrain itself now climbs into a massif, so the painted backdrop only carries
   // the far horizon: lower, paler and mistier, meeting the real slopes instead of
   // floating behind a bowl.
   const f=j/(L-1),amp=H*(.085+.04*j),ridge=x=>{
    const th=-Math.PI/2+(x-W/2)/K-a,c=Math.cos(th),s=Math.sin(th);
    let sum=0,tot=0,w=1,fr=1;
    for(let o=0;o<3;o++){const n=1-Math.abs(2*noise(2.1*fr*c+7+j*13,2.1*fr*s+5+o*5,60+o)-1);sum+=w*n*n;tot+=w;w*=.5;fr*=2.3}
    return .2+.8*Math.pow(sum/tot,1.35)
   };
   const top=mix(pal.near,pal.far,.35+.65*f),foot=mix(top,pal.air,.55+.4*f),base=yh+H*.03-j*H*.012;
   const gr=g.createLinearGradient(0,base-amp,0,base+H*.12);gr.addColorStop(0,css(mix(top,pal.air,.12+.2*f)));gr.addColorStop(.55,css(mix(top,pal.air,.4+.2*f)));gr.addColorStop(1,css(mix(foot,pal.air,.8)));
   const ys=[];for(let x=0;x<=W;x+=3)ys.push(base-amp*ridge(x));
   g.beginPath();g.moveTo(0,H);ys.forEach((y,i)=>g.lineTo(i*3,y));g.lineTo(W,H);g.closePath();g.fillStyle=gr;g.fill();
   // Snow on the highest crests (a little always, more with "Neve e brina"): smooth caps that follow the ridge line.
   const thr=snowOn?.52:.8;g.fillStyle=css(mix(pal.snow,pal.air,.25+.3*f));g.globalAlpha=.88;
   for(let i=0;i<ys.length;){
    if((base-ys[i])/amp<=thr){i++;continue}
    let k=i;while(k<ys.length&&(base-ys[k])/amp>thr)k++;
    g.beginPath();g.moveTo(i*3,ys[i]);
    for(let m=i;m<k;m++)g.lineTo(m*3,ys[m]);
    for(let m=k-1;m>=i;m--){const r=(base-ys[m])/amp,drop=Math.min(amp*.3,(r-thr)*amp*1.1+2)*(.7+.5*noise(m*.17+j*5,j,80));g.lineTo(m*3,ys[m]+drop)}
    g.closePath();g.fill();i=k
   }
   g.globalAlpha=1;
   // A mist stratum pooled at the foot of each ridge: layered depth instead of cut paper.
   const mg=g.createLinearGradient(0,base-amp*.34,0,base+H*.1);
   mg.addColorStop(0,'rgba(0,0,0,0)');mg.addColorStop(.62,css(mix(pal.air,pal.far,.3)).replace('rgb','rgba').replace(')',`,${.28+.3*f})`));mg.addColorStop(1,'rgba(0,0,0,0)');
   g.fillStyle=mg;g.fillRect(0,base-amp*.34,W,amp*.34+H*.1)
  }
 }
 if(under)paintSky();
 g.restore()
}
draw=function(){
 // Orbit views never draw the curtain geometry: the backdrop stands in for it (see landscapeBackdrop).
 const saved=[tris,coarse],orbit=landscapeActive()&&landscape.base;
 if(orbit)tris=coarse=landscape.base;
 try{originalDraw()}finally{if(orbit)[tris,coarse]=saved}
 if(!landscapeActive()||threeActive)return;
 landscapeBackdrop(ctx,canvas.width,canvas.height,true)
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
