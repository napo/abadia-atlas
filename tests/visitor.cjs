// Visitor figure: pure geometry checks (deterministic, bounded, distinct per character, stride animates).
const fs=require('fs'),assert=require('assert').strict;
const code=fs.readFileSync('src/visitor.js','utf8');
eval(code+`
const box=f=>{const all=f.filter(t=>t[0]==='Visitor').flatMap(t=>t.slice(2));const c=i=>all.map(p=>p[i]);return {minZ:Math.min(...c(2)),maxZ:Math.max(...c(2)),w:Math.max(...c(0))-Math.min(...c(0)),d:Math.max(...c(1))-Math.min(...c(1))}};
const w=visitorFigure('william',0,0,0,0,0,false,false),a=visitorFigure('adso',0,0,0,0,0,false,false);
assert(w.length>300&&a.length>300);
assert.deepEqual(visitorFigure('william',3,4,1,.5,2,true,true),visitorFigure('william',3,4,1,.5,2,true,true),'deterministic');
const bw=box(w),ba=box(a);
assert(bw.minZ>=-1e-9&&bw.minZ<.05,'feet on the ground');
assert(bw.maxZ>1.7&&bw.maxZ<1.95,'William is tall: '+bw.maxZ);
assert(ba.maxZ>1.4&&ba.maxZ<1.7,'Adso is shorter: '+ba.maxZ);
assert(bw.maxZ>ba.maxZ+.15);
assert(bw.w<1.1&&bw.d<1.1,'compact footprint');
assert.notDeepEqual(w.map(t=>t[1]).slice(0,40),a.map(t=>t[1]).slice(0,40),'distinct colours');
// Walking changes the pose but not the height budget.
const s1=visitorFigure('william',0,0,0,0,0,true,false),s2=visitorFigure('william',0,0,0,0,Math.PI/2,true,false);
assert.notDeepEqual(s1,s2);assert(Math.abs(box(s1).maxZ-box(s2).maxZ)<.1);
// Heading rotates the figure about its feet; translation moves it rigidly.
const turned=visitorFigure('adso',5,5,0,Math.PI/2,0,false,false),still=visitorFigure('adso',0,0,0,0,0,false,false);
const cx=f=>f.flatMap(t=>t.slice(2)).reduce((s,p)=>[s[0]+p[0],s[1]+p[1]],[0,0]).map(v=>v/(f.length*3));
const c0=cx(still),c1=cx(turned);assert(Math.abs(c1[0]-5+c0[1])<1e-6&&Math.abs(c1[1]-5-c0[0])<1e-6);
// Marker ring only when asked; every vertex finite.
assert(visitorFigure('william',0,0,0,0,0,false,true).length>w.length);
assert(w.some(t=>t[0]==='VisitorLine')&&w.filter(t=>t[0]==='VisitorLine').length<=w.filter(t=>t[0]==='Visitor').length,'outline shell present');
for(const t of w.concat(a))for(const p of t.slice(2))for(const v of p)assert(Number.isFinite(v));
assert.deepEqual(visitorOrbit.length,4);assert.equal(visitorOrbit[0][0],0);
assert(Math.abs(visitorTurn(0,Math.PI*1.5,10)+Math.PI/2)<1e-9);
console.log('visitor: ok');
`)

// GLB round trip: the export is a valid glTF 2.0 container and the loader reads it back at the right height.
;(async()=>{
 const fs=require('fs'),assert=require('assert').strict;
 await eval(fs.readFileSync('src/visitor.js','utf8')+`;(async()=>{
 for(const kind of ['william','adso']){
  const glb=visitorGLB(kind,0),dv=new DataView(glb.buffer,glb.byteOffset,glb.byteLength);
  assert.equal(dv.getUint32(0,true),0x46546c67);assert.equal(dv.getUint32(4,true),2);assert.equal(dv.getUint32(8,true),glb.length);
  const faces=visitorFigure(kind,0,0,0,0,0,false,false,0).filter(t=>t[0]==='Visitor').length;
  const model=await visitorParseGLB(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),visitorKinds[kind].height);
  assert.equal(model.triangles,faces,'every face survives the round trip');
  const z=model.faces.flatMap(f=>f.slice(1,4).map(v=>v[2]));
  assert(Math.abs(Math.min(...z))<1e-6,'feet at z=0');assert(Math.abs(Math.max(...z)-visitorKinds[kind].height)<1e-6,'height preserved');
  // A loaded model replaces the procedural figure and is placed like it.
  visitorCustom[kind]=model;
  const placed=visitorFigure(kind,5,6,1,.3,1,true,true,0);
  assert(placed.some(t=>t[0]==='VisitorModel')&&placed.some(t=>t[0]==='Visitor'),'model plus marker ring');
  delete visitorCustom[kind]
 }
 // Illustrated sprites: the view follows where the figure faces relative to the camera; the side view is mirrored for rightward motion.
 {
  const set={textures:[{w:100,h:200},{w:60,h:200},{w:100,h:200}],sprite:true},H=visitorKinds.william.height*1.04;
  const look=(heading,yaw,pitch=0)=>visitorSpriteFigure(set,'william',3,4,1,heading,0,false,false,yaw,pitch);
  const info=f=>({view:f[0][6],u0:f[0][5][0]});
  assert.deepEqual(info(look(Math.PI,0)),{view:0,u0:0},'facing the camera: front');
  assert.deepEqual(info(look(0,0)),{view:2,u0:0},'facing away: back');
  assert.deepEqual(info(look(Math.PI/2,0)),{view:1,u0:1},'walking to screen right: side, mirrored');
  assert.deepEqual(info(look(-Math.PI/2,0)),{view:1,u0:0},'walking to screen left: side as drawn (it faces left)');
  const f=look(Math.PI,0),tex=f.filter(t=>t[0]==='VisitorModel'),zs=tex.flatMap(t=>t.slice(2,5).map(p=>p[2]));
  assert.equal(tex.length,2);assert(Math.abs(Math.min(...zs)-1)<1e-9&&Math.abs(Math.max(...zs)-1-H)<1e-9,'feet on the ground, full height');
  const xs=tex.flatMap(t=>t.slice(2,5).map(p=>p[1]));assert(Math.abs(Math.max(...xs)-Math.min(...xs)-H*.5)<1e-9,'width follows the texture aspect');
  assert(look(Math.PI,0,-1.4).filter(t=>t[0]==='VisitorModel').flatMap(t=>t.slice(2,5).map(p=>p[0])).some(x=>x>3.5),'seen from above the card leans back');
  assert.equal(visitorSpriteSet(),null,'no images in Node: procedural fallback');
  console.log('visitor sprites: ok')
 }
 let rejected=false;try{await visitorParseGLB(new ArrayBuffer(32),1)}catch(e){rejected=/GLB/.test(e.message)}
 assert(rejected,'invalid files are rejected');
 console.log('visitor GLB: ok')
 })()`)
})().catch(e=>{console.error(e);process.exit(1)});
