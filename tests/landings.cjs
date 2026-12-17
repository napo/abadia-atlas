const fs=require('fs'),c=require('@napi-rs/canvas').createCanvas(1200,900),els={canvas:c},document={querySelector:s=>els[s]??(els[s]={selectedIndex:0,checked:s!=='#projectOne',value:'5'}),querySelectorAll:s=>[]},window={addEventListener(){}},requestAnimationFrame=f=>f();c.clientWidth=1200;c.clientHeight=900;
const code=fs.readFileSync('docs/offline.html','utf8').split('<script>').slice(1).join('<script>').split('</script>')[0];
document.createElement=()=>require('@napi-rs/canvas').createCanvas(128,128);
const check=require('node:assert/strict'),make=require('@napi-rs/canvas').createCanvas;
els['#eye']=make(800,480);els['#radar']=make(360,360);
els['#tour']={showModal(){}};let queue=[];
new Function('require','fs','document','window','requestAnimationFrame','cancelAnimationFrame','check','queue',code+`
// Frame-equality checks need a deterministic image; the animated atmosphere has its own tests.
atmosphere.enabled=false;
$('#style').selectedIndex=4;$('#spacing').value=34;$('#gmarks').checked=false;$('#contactMap').checked=false;$('#bayPart').value=100;mode(4);
const original=tris;const testFrame=()=>{const fn=queue.shift();if(fn)fn(1)};testFrame();
tourOpen();
for(const dest of ['flight','books','east','west']){
 tourJump(dest);
 const g=landingAt(tourPosition());check(g);
 const mesh=tour.mesh;
 check(mesh.some(t=>t[0]==='Level '+g.f)&&mesh.some(t=>t[0]==='Level '+(g.f+1)));
 const shot=s=>fs.writeFileSync('work/join-'+dest+s+'.png',$('#eye').toBuffer('image/png'));
 shot('-up');otherLanding();shot('-down');check.equal(tour.floor,g.f+1);check(tour.mesh===mesh);
 otherLanding();check.equal(tour.floor,g.f);check(tour.mesh===mesh);
 const lower=tour.node,upper=walkNext(lower,g.dx,g.dy);
 check.equal(walkPoints[upper][0],g.f+1);
 const saved=tris;tris=mesh;
 fs.writeFileSync('work/Landing-'+dest+'.glb',modelGLB());tris=saved;
 for(const angle of [0,Math.PI]){
  tour.yaw=Math.atan2(g.dy,g.dx)+angle;tour.pitch=angle?-.45:0;
  let previous;
  for(const [a,b] of [[lower,upper],[upper,lower]]){
   tour.node=a;tour.step={to:b,t:.5};tourPaint();
   check(tour.mesh===mesh);
   const pixels=$('#eye').toBuffer('image/png');
   if(previous)check(previous.equals(pixels),'different layers at identical camera position');
   previous=pixels;
  }
  tour.step=null;tour.node=lower
 }
 for(const [a,b] of [[lower,upper],[upper,lower]]){
  tour.node=a;tour.step={to:b,t:.95};tour.stamp=100;tourTick(200);
  check.equal(tour.node,b);check(tour.mesh===mesh)
 }
 console.log(dest,mesh.length);
}
`)(require,fs,document,window,f=>queue.push(f),()=>{},check,queue)
