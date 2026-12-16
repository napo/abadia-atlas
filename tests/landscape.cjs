// Deterministic field invariants, independent of browser and original game media.
const assert=require('node:assert/strict'),{create}=require('../src/terrain.js');
const opts={seed:1327,rects:[[0,0,224,164,-.18],[128,164,144,168,-.18]],entrance:[136,168,0],quality:1};
const a=create(opts),b=create(opts),c=create({...opts,seed:42});
assert.deepEqual(a.road,b.road);assert.deepEqual(a.vegetation,b.vegetation);assert.notDeepEqual(a.vegetation,c.vegetation);
for(let y=0;y<160;y+=4)for(let x=0;x<224;x+=4)assert(a.terrainHeight(x,y)<=-.17,'terrain below architecture');
for(const p of a.vegetation){assert(a.distanceFromAbbey(p.x,p.y)>=17);assert(a.roadAt(p.x,p.y).distance>=a.roadAt(p.x,p.y).width+5);assert(a.terrainSlope(p.x,p.y)<.68)}
let maxGrade=0;
for(let i=1;i<a.road.length;i++){
 const p=a.road[i-1],q=a.road[i],d=Math.hypot(p[0]-q[0],p[1]-q[1]);
 assert(d>0&&d<9);const grade=Math.abs(p[2]-q[2])/d;maxGrade=Math.max(grade,maxGrade);assert(grade<=.106);
 assert(Math.abs(a.terrainHeight(q[0],q[1])-q[2])<.001,'road follows query');assert(a.isWalkableTerrain(q[0],q[1]),'walkable road');
}
for(let y=-300;y<600;y+=23)for(let x=-300;x<600;x+=19){assert(Number.isFinite(a.terrainHeight(x,y)));assert(Math.abs(Math.hypot(...a.terrainNormal(x,y))-1)<1e-8)}
assert(Math.abs(a.terrainHeight(...a.entrance.slice(0,2))-a.entrance[2])<.001);
// Cut-and-fill: no vertical step beside the road (natural cliffs stay below slope 2, about 63 degrees).
let steepest=0;
for(let i=1;i<a.road.length;i+=3){
 const [x,y]=a.road[i],q=a.road[i-1],nx=-(y-q[1]),ny=x-q[0],l=Math.hypot(nx,ny);
 for(let s=-30;s<30;s+=.5){const h0=a.terrainHeight(x+nx/l*s,y+ny/l*s),h1=a.terrainHeight(x+nx/l*(s+.5),y+ny/l*(s+.5));steepest=Math.max(steepest,Math.abs(h1-h0)/.5)}
}
assert(steepest<2,'ground discontinuity beside the road: slope '+steepest);
// Entrance corridor stays open and level with the gate; nothing grows in it.
for(let y=a.entrance[1]-1;y<a.entrance[1]+26;y+=1)assert(a.isWalkableTerrain(a.entrance[0],y),'entrance corridor '+y);
assert(Math.abs(a.road[0][0]-a.entrance[0])<1e-9&&Math.abs(a.road[0][1]-a.entrance[1])<1e-9,'road starts at the gate');
assert(a.vegetation.every(p=>Math.hypot(p.x-a.entrance[0],p.y-a.entrance[1])>12),'trees clear of the gate');
// Quality profiles are monotone; vegetation density is respected and positions stay inside bounds.
const counts=[0,1,2].map(quality=>create({...opts,quality}).vegetation.length);
assert(counts[0]<counts[1]&&counts[1]<counts[2],'LOD counts '+counts);
const sparse=create({...opts,density:.2}).vegetation.length;assert(sparse<a.vegetation.length,'density control');
for(const p of a.vegetation)assert(p.x>a.bounds.minX&&p.x<a.bounds.maxX&&p.y>a.bounds.minY&&p.y<a.bounds.maxY);
// Material fields blend smoothly and stay normalised.
for(let k=0;k<400;k++){const m=a.terrainMaterial(-200+k*1.7,30+k*.9);for(const v of [m.rock,m.moisture,m.mud,m.moss,m.leaves,m.path])assert(v>=0&&v<=1,'material range')}
// Snow is discontinuous: neither absent nor everywhere.
const snowy=create({...opts,snow:true});let covered=0,total=0;
for(let y=-300;y<500;y+=10)for(let x=-300;x<500;x+=10){total++;if(snowy.terrainMaterial(x,y).snow>.5)covered++}
assert(covered>0&&covered<total*.8,'snow coverage '+covered+'/'+total);
console.log(JSON.stringify({trees:a.vegetation.length,roadSamples:a.road.length,maxGrade,embankmentSlope:+steepest.toFixed(3),lodCounts:counts,snowCells:covered+'/'+total,tests:'field invariants passed'}));
