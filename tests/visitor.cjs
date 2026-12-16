// Visitor: the two looks (illustrated sprites, painted 3D model), the camera rig and the model loader. Deterministic, no browser.
const fs=require('fs'),assert=require('assert').strict;
const code=fs.readFileSync('src/visitor.js','utf8');
eval(code+`
assert.deepEqual(Object.keys(visitorKinds),['william','adso']);
assert(visitorKinds.william.height>visitorKinds.adso.height+.15,'William is taller than Adso');
assert.deepEqual(visitorOrbit.length,4);assert.equal(visitorOrbit[0][0],0);
assert(Math.abs(visitorTurn(0,Math.PI*1.5,10)+Math.PI/2)<1e-9);
assert.equal(visitor.style,1,'the painted 3D model is the default look');
// Without any model the figure is just its ground shadow (and the ring from the high cameras): deterministic, finite.
const bare=visitorFigure('william',3,4,1,.5,2,true,false,1),ringed=visitorFigure('william',3,4,1,.5,2,true,true,1);
assert(bare.length>0&&bare.every(t=>t[0]==='Visitor')&&ringed.length>bare.length);
assert.deepEqual(bare,visitorFigure('william',3,4,1,.5,2,true,false,1),'deterministic');
for(const t of ringed)for(const p of t.slice(2))for(const v of p)assert(Number.isFinite(v));
console.log('visitor: ok');
`)

;(async()=>{
 await eval(fs.readFileSync('src/visitor.js','utf8')+`;(async()=>{
 // The shipped painted models load: valid glTF, 24 000 triangles, feet on the ground, full height, UVs and texture index per face.
 for(const kind of ['william','adso']){
  const file=fs.readFileSync('assets/characters/'+kind+'-3d.glb');
  const model=await visitorParseGLB(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),visitorKinds[kind].height);
  assert.equal(model.triangles,24000);
  const z=model.faces.flatMap(f=>f.slice(1,4).map(v=>v[2]));
  assert(Math.abs(Math.min(...z))<1e-6,'feet at z=0');assert(Math.abs(Math.max(...z)-visitorKinds[kind].height)<1e-6,'height preserved');
  // A model replaces the bare figure and is placed with its shadow.
  visitorPainted[kind]=model;
  const placed=visitorFigure(kind,5,6,1,.3,1,true,true,1);
  assert(placed.filter(t=>t[0]==='VisitorModel').length===24000&&placed.some(t=>t[0]==='Visitor'),'model plus shadow and ring');
  assert(visitorFigure(kind,5,6,1,.3,1,true,true,0).every(t=>t[0]==='Visitor'),'the sprite look does not use the model');
  delete visitorPainted[kind]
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
  assert.equal(visitorSpriteSet(),null,'no images in Node: no sprite set');
  console.log('visitor sprites: ok')
 }
 let rejected=false;try{await visitorParseGLB(new ArrayBuffer(32),1)}catch(e){rejected=/GLB/.test(e.message)}
 assert(rejected,'invalid files are rejected');
 console.log('visitor GLB: ok')
 })()`)
})().catch(e=>{console.error(e);process.exit(1)});
