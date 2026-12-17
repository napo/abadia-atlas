// SPDX-License-Identifier: AGPL-3.0-or-later
// Local Atlas XY, Z up. All landscape geometry is hypothetical.
;(function(root){
'use strict';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
function create({seed=1327,rects=[],entrance=[136,168,0],quality=1,density=.65,snow=false}={}){
 seed=Number(seed)>>>0;
 function hash(x,y,k=0){let a=Math.imul(x^seed,374761393)^Math.imul(y,668265263)^Math.imul(k,1442695041);a=Math.imul(a^(a>>>13),1274126177);return ((a^(a>>>16))>>>0)/4294967296}
 function noise(x,y,k=0){const X=Math.floor(x),Y=Math.floor(y),u=smooth(x-X),v=smooth(y-Y);return (1-v)*((1-u)*hash(X,Y,k)+u*hash(X+1,Y,k))+v*((1-u)*hash(X,Y+1,k)+u*hash(X+1,Y+1,k))}
 function fbm(x,y){let s=0,w=.55;for(let i=0;i<5;i++){s+=w*(noise(x,y,i)-.5);x*=2.07;y*=2.07;w*=.49}return s}
 const bounds={minX:-400,maxX:624,minY:-360,maxY:664};
 // Conservative union: measured screen envelopes plus inferred facade envelopes.
 // Distance lookup is cached on a two-unit raster, shared by every consumer.
 const step=2,n=513,dist=new Float32Array(n*n).fill(1e6),support=new Float32Array(n*n).fill(-.18);
 for(const r of rects){
  const [x,y,X,Y,z=-.18]=r;
  for(let j=Math.max(0,Math.floor((y-bounds.minY)/step));j<=Math.min(n-1,Math.ceil((Y-bounds.minY)/step));j++)
   for(let i=Math.max(0,Math.floor((x-bounds.minX)/step));i<=Math.min(n-1,Math.ceil((X-bounds.minX)/step));i++){
    const k=j*n+i;dist[k]=0;support[k]=Math.min(support[k],z)
   }
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i;if(i)dist[k]=Math.min(dist[k],dist[k-1]+step);if(j)dist[k]=Math.min(dist[k],dist[k-n]+step);if(i&&j)dist[k]=Math.min(dist[k],dist[k-n-1]+step*Math.SQRT2);if(j&&i<n-1)dist[k]=Math.min(dist[k],dist[k-n+1]+step*Math.SQRT2)}
 for(let j=n-1;j>=0;j--)for(let i=n-1;i>=0;i--){const k=j*n+i;if(i<n-1)dist[k]=Math.min(dist[k],dist[k+1]+step);if(j<n-1)dist[k]=Math.min(dist[k],dist[k+n]+step);if(i<n-1&&j<n-1)dist[k]=Math.min(dist[k],dist[k+n+1]+step*Math.SQRT2);if(i&&j<n-1)dist[k]=Math.min(dist[k],dist[k+n-1]+step*Math.SQRT2)}
 const index=(x,y)=>clamp(Math.round((y-bounds.minY)/step),0,n-1)*n+clamp(Math.round((x-bounds.minX)/step),0,n-1);
 function distanceFromAbbey(x,y){return dist[index(x,y)]}
 function baseHeight(x,y){
  const d=distanceFromAbbey(x,y);
  if(d===0)return support[index(x,y)];
  const warp=fbm(x/87,y/87),u=x+38*warp,v=y+30*fbm(x/93+7,y/93);
  const ridge=1-Math.abs(2*noise(u/97,v/97,9)-1);
  const valley=Math.exp(-(((x-250-45*Math.sin(y/90))/105)**2))*smooth((y-190)/180);
  // Organic shoulder: the distance that drives the plateau blend is warped by noise, so the
  // ground leaves the abbey along irregular spurs and hollows instead of a squared platform
  // edge, and the fall is gradual (no moat-like drop around the footprint).
  const dw=Math.max(0,d+26*fbm(x/41,y/41)+10*fbm(x/17+3,y/17));
  const spur=Math.pow(ridge,3)*30*Math.exp(-d/300);
  // The promontory is one shoulder of a real massif: relief rises again with distance,
  // strongest to the north and flanks, so the terrain itself climbs into the surrounding
  // mountains and only the road valley stays open to the south.
  const r=Math.hypot(x-112,y-96),far=smooth((r-200)/340);
  const north=clamp((110-y)/320),flank=clamp((Math.abs(x-112)-120)/320);
  const massif=far*(26+86*Math.pow(ridge,1.6))*(.22+.78*Math.max(north,flank*.85));
  // The shoulder stays high against the walls and only then falls: a building whose ground
  // drops away immediately reads as floating, however organic the outline.
  const h=-1.1-.07*dw+24*fbm(u/55,v/55)+spur+massif-30*valley+7*Math.sin(u/90)*Math.cos(v/85);
  const t=smooth((dw-1)/46);
  return support[index(x,y)]*(1-t)+h*t
 }
 // A constrained smooth switchback corridor. The first tangent preserves the gate axis.
 const [ex,ey,ez]=entrance,knots=[[ex,ey],[ex,ey+24],[ex+3,ey+58],[ex-28,ey+96],[ex-80,ey+133],[ex-109,ey+161],[ex-64,ey+187],[ex+2,ey+199],[ex+65,ey+220],[ex+97,ey+251],[ex+60,ey+285],[ex-4,ey+307],[ex-65,ey+341],[ex-83,ey+382]];
 const road=[];let length=0;
 for(let i=0;i<knots.length-1;i++){
  const a=knots[Math.max(0,i-1)],b=knots[i],c=knots[i+1],d=knots[Math.min(knots.length-1,i+2)];
  for(let j=0;j<12;j++){
   const t=j/12,t2=t*t,t3=t2*t,p=[0,1].map(k=>.5*(2*b[k]+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t2+(-a[k]+3*b[k]-3*c[k]+d[k])*t3));
   if(road.length)length+=Math.hypot(p[0]-road.at(-1)[0],p[1]-road.at(-1)[1]);
   // Flat threshold, then <= 11% longitudinal grade, with smooth onset.
   const s=Math.max(0,length-24),z=ez-.105*(s-12*(1-Math.exp(-s/12)));
   road.push([...p,z,2.1+.3*noise(length/16,0,20),length])
  }
 }
 {const p=knots.at(-1),a=road.at(-1),s=length+Math.hypot(p[0]-a[0],p[1]-a[1])-24;road.push([...p,ez-.105*(s-12*(1-Math.exp(-s/12))),2.2,s+24])}
 // Segment table with bounding boxes lets the nearest-segment search reject most of the road cheaply.
 const seg=[];for(let i=1;i<road.length;i++){const a=road[i-1],b=road[i],dx=b[0]-a[0],dy=b[1]-a[1];seg.push([a[0],a[1],dx,dy,dx*dx+dy*dy,Math.min(a[0],b[0]),Math.max(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[1],b[1]),i])}
 function roadAt(x,y,blend=false){
  let best=Infinity,bi=0,bt=0;
  for(let k=0;k<seg.length;k++){
   const s=seg[k],ox=x<s[5]?s[5]-x:x>s[6]?x-s[6]:0,oy=y<s[7]?s[7]-y:y>s[8]?y-s[8]:0;
   if(ox*ox+oy*oy>=best)continue;
   let t=((x-s[0])*s[2]+(y-s[1])*s[3])/s[4];t=t<0?0:t>1?1:t;
   const ex=x-s[0]-s[2]*t,ey=y-s[1]-s[3]*t,d=ex*ex+ey*ey;
   if(d<best){best=d;bi=k;bt=t}
  }
  const a=road[seg[bi][9]-1],b=road[seg[bi][9]],dmin=Math.sqrt(best);
  let z=a[2]+bt*(b[2]-a[2]);
  if(blend&&dmin>2){
   // Neighbouring switchback legs share influence with compact support, so the ground has no seam
   // where the nearest leg changes. The weight of the nearest leg is 1; others vanish R units farther.
   const R=22;let sw=0,sz=0;
   for(let k=0;k<seg.length;k++){
    const q=seg[k],ox=x<q[5]?q[5]-x:x>q[6]?x-q[6]:0,oy=y<q[7]?q[7]-y:y>q[8]?y-q[8]:0,lim=dmin+R;
    if(ox*ox+oy*oy>=lim*lim)continue;
    let t=((x-q[0])*q[2]+(y-q[1])*q[3])/q[4];t=t<0?0:t>1?1:t;
    const ex=x-q[0]-q[2]*t,ey=y-q[1]-q[3]*t,d=Math.sqrt(ex*ex+ey*ey),f=1-(d-dmin)/R;
    if(f<=0)continue;
    const A=road[q[9]-1],B=road[q[9]];sw+=f*f;sz+=f*f*(A[2]+t*(B[2]-A[2]))
   }
   z=sz/sw
  }
  return {distance:dmin,z,width:a[3]+bt*(b[3]-a[3]),index:seg[bi][9]}
 }
 function terrainHeight(x,y){
  const h=baseHeight(x,y),r=roadAt(x,y,true),d=distanceFromAbbey(x,y);
  if(d===0&&!(Math.abs(x-ex)<3&&y>=ey&&y<ey+26))return h;
  // Cut-and-fill: the ground departs from the road level no faster than a
  // bounded embankment slope, so no vertical steps appear beside the track.
  const dev=h-r.z,reach=.85*Math.max(0,r.distance-r.width);
  if(reach<1e-6)return r.z;
  return r.z+dev/Math.pow(1+Math.pow(Math.abs(dev)/reach,3),1/3)
 }
 function terrainNormal(x,y){const e=.45,dx=(terrainHeight(x+e,y)-terrainHeight(x-e,y))/(2*e),dy=(terrainHeight(x,y+e)-terrainHeight(x,y-e))/(2*e),l=Math.hypot(dx,dy,1);return [-dx/l,-dy/l,1/l]}
 function terrainSlope(x,y){return Math.acos(clamp(terrainNormal(x,y)[2]))}
 function terrainMaterial(x,y){
  const z=terrainHeight(x,y),normal=terrainNormal(x,y),s=1-normal[2],r=roadAt(x,y),wet=noise(x/29,y/29,31),grain=noise(x/11,y/11,32);
  // Rocky scree apron against the walls, fading irregularly into soil and moss: the
  // building sits in the slope instead of on a clean platform.
  const apron=(1-smooth((distanceFromAbbey(x,y)+14*fbm(x/23,y/23)-3)/30))*.85;
  // Baked contact shadow: the ground darkens against the walls and down-sun of the mass
  // (sun from the south-west in both renderers), anchoring the building to its slope.
  // Canvas has no shadow map, so without this the abbey hovers on a pale patch.
  const contact=1-.42*(1-smooth((distanceFromAbbey(x+13,y+10)+10*fbm(x/19,y/19)-2)/30));
  const rock=clamp(s*3.4+.3*grain-.12+apron),mud=clamp((wet-.36)*1.6),path=1-smooth((r.distance-r.width)/1.8);
  const leaf=clamp(noise(x/21,y/21,33)*1.2-.22)*(1-rock),moss=(1-rock)*(1-path)*wet;
  const frost=snow?clamp((z+35)/85+.38*normal[1]+.28*wet)*clamp((normal[2]-.65)*4):0;
  const blend=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*clamp(t));
  // Scree streaks running downhill and autumn leaf drifts break the uniform slope colour.
  const streak=clamp(noise(x/6,y/34,34)*1.3-.35)*rock,drift=clamp(noise(x/15+9,y/15,35)*1.35-.42)*(1-rock);
  let rgb=blend([84,90,62],[122,114,96],rock);rgb=blend(rgb,[66,60,48],mud*.55);rgb=blend(rgb,[122,88,52],leaf*.52);rgb=blend(rgb,[58,78,56],moss*.3);rgb=blend(rgb,[104,98,84],streak*.5);rgb=blend(rgb,[134,94,54],drift*.4);rgb=blend(rgb,[126,111,88],path);rgb=blend(rgb,[202,211,207],frost);
  const q=(.9+.16*grain)*contact;rgb=rgb.map(v=>Math.round(v*q/4)*4);
  return {color:rgb.map(v=>clamp(v,0,255).toString(16).padStart(2,'0')).join(''),rock,soil:1-rock,moisture:wet,mud,moss,leaves:leaf,snow:frost,path,normal}
 }
 const vegetation=[];
 const count=[320,1050,2100][quality];
 // Jittered rejection sampling with variable-radius separation and coherent forest stands.
 const bins=new Map(),cell=9;
 for(let i=0;i<count*18&&vegetation.length<count*density;i++){
  const x=bounds.minX+35+hash(i,1,71)*954,y=bounds.minY+35+hash(i,2,71)*954,d=distanceFromAbbey(x,y),r=roadAt(x,y);
  // Trees approach the walls along irregular stands (noise-warped clearance), so no
  // squared clearing is readable around the footprint.
  if(d<5+8*noise(x/31,y/31,41)||r.distance<r.width+5||noise(x/80,y/80,39)<.36||terrainSlope(x,y)>.67)continue;
  const bx=Math.floor(x/cell),by=Math.floor(y/cell);let occupied=false;
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const p of bins.get((bx+a)+','+(by+b))||[])if(Math.hypot(x-p.x,y-p.y)<7.5)occupied=true;
  if(occupied)continue;
  const v=hash(i,4,71),species=v<.23?'abete':v<.43?'peccio':v<.72?'faggio':v<.87?'spoglio':'castagno';
  const p={x,y,z:terrainHeight(x,y),height:9+hash(i,5,71)*12,radius:.2+hash(i,6,71)*.4,angle:hash(i,7,71)*Math.PI*2,species,seed:i};
  vegetation.push(p);const key=bx+','+by;if(!bins.has(key))bins.set(key,[]);bins.get(key).push(p)
 }
 function isWalkableTerrain(x,y){
  if(x<bounds.minX+10||x>bounds.maxX-10||y<bounds.minY+10||y>bounds.maxY-10)return false;
  if(distanceFromAbbey(x,y)<2&&!(Math.abs(x-ex)<2.8&&y>=ey-1&&y<ey+26))return false;
  if(terrainSlope(x,y)>.48)return false;
  return !vegetation.some(p=>Math.hypot(p.x-x,p.y-y)<p.radius+.55)
 }
 return {seed,quality,density,snow,bounds,rects,entrance,road,vegetation,noise,hash,baseHeight,terrainHeight,terrainNormal,terrainSlope,terrainMaterial,distanceFromAbbey,isWalkableTerrain,roadAt};
}
root.AtlasTerrain={create};if(typeof module!=='undefined')module.exports=root.AtlasTerrain;
})(globalThis);
