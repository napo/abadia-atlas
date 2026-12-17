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
for(const dest of ['cloister','cloisterSide','court4','court8','court9','court10','court11','court12']){
 tourJump(dest);console.log(dest,tourPosition());
 fs.writeFileSync('work/'+dest+'.png',$('#eye').toBuffer('image/png'))
}
tourJump('cloister');
for(let h=1;h<=2;h++){
 $('#tourHour').selectedIndex=h;tourPaint();
 fs.writeFileSync('work/cloister'+h+'.png',$('#eye').toBuffer('image/png'))
}
$('#tourHour').selectedIndex=0;
const anchor=tour.node;
setCourts(false);check.equal(anchor,tour.node);check.equal(gardenSun(56,72,1.2,0),0);
fs.writeFileSync('work/cloister-before.png',$('#eye').toBuffer('image/png'));
setCourts(true);check.equal(anchor,tour.node);check(gardenSun(56,72,1.2,0)>0);check.equal(gardenSun(56,72,1.2,2),0);
check(fs.readFileSync('work/cloister.png').equals($('#eye').toBuffer('image/png')));
tourClose();tris=[];
for(const c of courts){
 const start=tris.length;drawCourt(c);
 const [id,x,y,w,d,z]=c;
 const layer=spatial.floors.map(f=>new Map(f.map(([i,j,h])=>[i+256*j,h])));
 for(let i=x;i<x+w;i++)for(let j=y;j<y+d;j++){
  const k=i+j*256;
  check(!layer[1].has(k));
  if(id)check(Math.abs(layer[0].get(k)*.6-z)<.001);else check(!layer[0].has(k))
 }
 // No solid component below head height may intersect a horizontal or vertical route.
 for(const t of tris.slice(start)){
  const pts=t.slice(2);check(pts.flat().every(Number.isFinite));
  if(!id||Math.min(...pts.map(p=>p[2]))>=z+2.01)continue;
  const [X,Y]=[0,1].map(a=>pts.map(p=>p[a]));
  const clear=v=>Math.floor(Math.min(...v)-.05)===Math.floor(Math.max(...v)+.05);
  check(clear(X)&&clear(Y),'clearance '+id+' '+t[1]+' '+JSON.stringify(pts))
 }

 for(let i=start;i<tris.length;i++)tris[i][0]=c[0]?'Court '+c[0]:'Cloister';
}
console.log(tris.length);
fs.writeFileSync('work/Courts.glb',modelGLB());
`)(require,fs,document,window,f=>queue.push(f),()=>{},check,queue)
