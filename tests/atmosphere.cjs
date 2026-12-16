// Pure-function checks for the atmosphere layer: no browser and no original game media needed.
const assert=require('node:assert/strict'),A=require('../src/atmosphere.js');
const times=[{dir:[-.58,-.8,.74],sun:0xffe6c6},{dir:[.88,-.65,.32],sun:0xffae68},{dir:[.4,-.78,.85],sun:0x9bbfff}];
const lights=times.map((t,h)=>A.atmoLight(t,h));
// Flames: deterministic, bounded, never frozen, different seeds differ.
let lo=9,hi=0,sum=0;
for(let i=0;i<4000;i++){const v=A.atmoFlicker(i*.01,2);lo=Math.min(lo,v);hi=Math.max(hi,v);sum+=v;assert.equal(v,A.atmoFlicker(i*.01,2))}
assert(lo>=.8&&hi<=1.16,'flicker range '+lo+' '+hi);assert(Math.abs(sum/4000-.98)<.03,'flicker mean');
assert(hi-lo>.15,'flame must visibly move');assert.notEqual(A.atmoFlicker(1.3,1),A.atmoFlicker(1.3,2));
// Light direction: unit length, travelling downwards; the night source is the weakest.
for(const l of lights){assert(Math.abs(Math.hypot(...l.travel)-1)<1e-9);assert(l.travel[2]<0)}
assert(lights[2].strength<lights[1].strength&&lights[1].strength<=lights[0].strength);
// Sources: a window only counts when exactly one side is an interior floor cell.
const floors=new Set(['0/10/10','0/11/10','0/12/10']);
const env={portals:[[1,0,'window',0,10,12,2,1,2,4.3,5.5,8.6]],church:true,naveBays:[64.5,69.5,74.5,79.5,85.5],floorHas:(f,x,y)=>floors.has(f+'/'+x+'/'+y)};
const sources=A.atmoSources(env);
assert(sources.some(s=>s.label==='finestra 1'),'portal window with an interior side');
assert.equal(sources.filter(s=>s.label==='navata laterale').length,8);assert.equal(sources.filter(s=>s.label==='vetrata di testata').length,6);
env.floorHas=()=>true;assert(!A.atmoSources(env).some(s=>s.label==='finestra 1'),'ambiguous sides rejected');
// Beams: only through windows facing the light; the far end lies on the floor or at the length cap.
const church=A.atmoSources({portals:[],church:true,naveBays:env.naveBays});
const counts=lights.map(l=>A.atmoBeams(church,l).length);
assert(counts[0]>0&&counts[1]>0,'morning and vespers produce shafts: '+counts);
for(const [h,l] of lights.entries())for(const b of A.atmoBeams(church,l)){
 const horizontal=Math.hypot(l.travel[0],l.travel[1]);
 for(let i=0;i<4;i++){
  const d=Math.hypot(b.far[i][0]-b.near[i][0],b.far[i][1]-b.near[i][1]);
  assert(d<=18+1e-6,'beam length cap');
  assert(Math.abs(b.far[i][2]-0)<1e-6||Math.abs(d-18)<1e-6,'beam ends on the floor or at the cap');
  const dir=[b.far[i][0]-b.near[i][0],b.far[i][1]-b.near[i][1],b.far[i][2]-b.near[i][2]],len=Math.hypot(...dir);
  for(let k=0;k<3;k++)assert(Math.abs(dir[k]/len-l.travel[k])<1e-6,'beam follows the light direction')
 }
 assert(b.strength>0&&b.strength<=l.strength+1e-9);void h;void horizontal
}
assert.equal(A.atmoBeams(church,{...lights[0],travel:[.5,.5,.2]}).length,0,'no shaft when the light points upwards');
// Windows facing away from the light produce nothing: morning light enters only through the west wall x=128.
for(const b of A.atmoBeams(church,lights[0]).filter(b=>b.label==='navata laterale'))assert.equal(b.near[0][0],128);
for(const b of A.atmoBeams(church,lights[1]).filter(b=>b.label==='navata laterale'))assert.equal(b.near[0][0],144);
// Dust: deterministic, stays inside the prism's bounding box, drifts continuously and loops.
const beam=A.atmoBeams(church,lights[0])[0],a=A.atmoDust(beam,80,12.5),b=A.atmoDust(beam,80,12.5),c=A.atmoDust(beam,80,12.6);
assert.deepEqual(a,b);assert.equal(a.length,80);
const pts=[...beam.near,...beam.far];
const box=[0,1,2].map(i=>[Math.min(...pts.map(p=>p[i])),Math.max(...pts.map(p=>p[i]))]);
let moved=0;
a.forEach((p,i)=>{
 for(let k=0;k<3;k++)assert(p[k]>=box[k][0]-1e-6&&p[k]<=box[k][1]+1e-6,'mote inside beam');
 assert(p[3]>=0&&p[3]<=1);
 const step=Math.hypot(p[0]-c[i][0],p[1]-c[i][1],p[2]-c[i][2]);assert(step<.5,'continuous drift');moved+=step
});
assert(moved>0,'dust moves with time');
assert.notDeepEqual(A.atmoDust(beam,10,0),A.atmoDust(beam,10,30));
// Bilinear corner mapping.
assert.deepEqual(A.atmoBilinear(beam.near,0,0),beam.near[0]);assert.deepEqual(A.atmoBilinear(beam.near,1,1),beam.near[2]);
console.log(JSON.stringify({flicker:[+lo.toFixed(3),+hi.toFixed(3)],churchBeams:counts,sources:sources.length,tests:'atmosphere invariants passed'}));
