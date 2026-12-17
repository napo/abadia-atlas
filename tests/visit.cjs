const fs=require('fs'),c=require('@napi-rs/canvas').createCanvas(1200,900),els={canvas:c},document={querySelector:s=>els[s]??(els[s]={selectedIndex:0,checked:s!=='#projectOne',value:'5'}),querySelectorAll:s=>[]},window={addEventListener(){}},requestAnimationFrame=f=>f();c.clientWidth=1200;c.clientHeight=900;
const code=fs.readFileSync('docs/offline.html','utf8').split('<script>').slice(1).join('<script>').split('</script>')[0];
document.createElement=()=>require('@napi-rs/canvas').createCanvas(128,128);
const check=require('node:assert/strict'),make=require('@napi-rs/canvas').createCanvas;
els['#eye']=make(800,480);els['#radar']=make(360,360);
els['#tour']={showModal(){}};let queue=[];
new Function('require','fs','document','window','requestAnimationFrame','cancelAnimationFrame','check','queue',code+`
// These checks compare weathering pixels; the time-dependent atmosphere layer has its own tests.
atmosphere.enabled=false;
$('#style').selectedIndex=4;$('#spacing').value=34;$('#gmarks').checked=false;$('#contactMap').checked=false;$('#bayPart').value=100;mode(4);
const original=tris;const testFrame=()=>{const fn=queue.shift();if(fn)fn(1)};testFrame();
tourOpen();
const originalMesh=tour.mesh;
const fixed=$('#eye').toBuffer('image/png');
for(const n of [0,.35,1,.68]){
 changeAge(n);
 check.equal(tour.mesh,originalMesh);
 check.equal($('#finishAge').value,$('#visitAge').value);
 const shot=$('#eye').toBuffer('image/png');
 check.equal(fixed.equals(shot),n===.68);
 fs.writeFileSync('work/patina-'+n+'.png',shot);
}
check.equal(agedColor(0x887755,0,0,0,0,0),0x887755);
check.equal(ageFields().field.length,256*768*4);
console.log('Patina controls OK');
check(tour.mesh.some(t=>t[0]==='Walk envelope 0'));
tour.envelope=false;tour.mesh=null;tourPaint();
check(!tour.mesh.some(t=>t[0]==='Walk envelope 0'));
fs.writeFileSync('work/walk-material.png',$('#eye').toBuffer('image/png'));
tour.envelope=true;tour.mesh=null;tourPaint();check.equal(tour.node,routing.start);check.equal(tour.path.length,372);check.equal(tris,original);
for(const place of ['start','vault','script','library','stairs','door']){
 tourJump(place);
 console.log(place,tour.node,walkPoints[tour.node],tour.path.length);
 fs.writeFileSync('work/walk-'+place+'.png',$('#eye').toBuffer('image/png'));
}
check.equal(tourNearby(),0);tourDoor();check.equal(doorBits,1);tourDoor();check.equal(doorBits,0);
tourJump('stairs');
const stairMesh=tour.mesh,originalAngle=tour.yaw;
tour.yaw+=Math.PI;tourPaint();check.equal(stairMesh,tour.mesh);tour.yaw=originalAngle;
for(const [l,x,y,dx,dy,from,to,h] of spatial.stairs){
 for(const f of [l,l+1]){
  const F=new Map();stairFaces(f,F);
  for(const k of [-1,0,1])check.equal(F.get(x+k*dx+256*(y+k*dy))[0],(h+k)*.6)
 }
}
tour.keys.add('w');
tourTick(100);for(let n=1;n<4&&tour.floor===0;n++)tourTick(100+n*100);
check.equal(tour.floor,1);tour.keys.clear();
tourJump('start');
const path=tour.path.slice();
for(let i=1;i<path.length;i++){
 const [,x,y]=walkPoints[path[i-1]],[,u,v]=walkPoints[path[i]];
 check.equal(walkNext(path[i-1],u-x,v-y),path[i])
}
const paint=tourPaint;tourPaint=()=>{};
tour.auto=true;tour.step=null;tour.stamp=0;
const levels=new Set();
for(let i=1;i<=3600&&tour.auto;i++){
 tourTick(i*100);levels.add(walkPoints[tour.node][0]);
}
check.equal(tour.node,path.at(-1));check.deepEqual([...levels],[0,1,2]);
tourPaint=paint;tour.changed=false;tourClose();
check.equal(original,tris);
console.log('Route edges and stairs OK');
canvas.setPointerCapture=()=>{};canvas.getBoundingClientRect=()=>({left:0,top:0,width:1200,height:900});
$('#panBtn').setAttribute=()=>{};canvas.style={};
const evt=(pointerId,clientX,clientY,button=0)=>({pointerId,clientX,clientY,button,preventDefault(){}});
const before=[a,b,zoom];panToggle();
canvas.onpointerdown(evt(1,30,30));canvas.onpointermove(evt(1,50,45));canvas.onpointerup(evt(1,50,45));
check.deepEqual([px,py],[20,15]);check.deepEqual(before,[a,b,zoom]);panCenter();panToggle();
canvas.onpointerdown(evt(1,20,20,1));canvas.onpointermove(evt(1,45,65,1));canvas.onpointerup(evt(1,45,65,1));
check.deepEqual([px,py],[25,45]);panCenter();
canvas.onpointerdown(evt(1,500,450));canvas.onpointerdown(evt(2,700,450));canvas.onpointermove(evt(2,800,450));check.equal(zoom,before[2]*1.5);
canvas.onpointerup(evt(1,500,450));canvas.onpointercancel(evt(2,800,450));check.equal(drag,null);
panCenter();check.deepEqual([px,py,a,b,zoom],[0,0,before[0],before[1],before[2]*1.5]);console.log('Pan and pinch OK');
`)(require,fs,document,window,f=>queue.push(f),()=>{},check,queue)
