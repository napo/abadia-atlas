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
for(const name of ['folio', 'gallery', 'copyists', 'archive', 'stacks', 'desk', 'shelf']){
 tourJump(name);console.log(name,tourPosition());
 fs.writeFileSync('work/book-'+name+'.png',$('#eye').toBuffer('image/png'))
}
tourJump('desk');
const oldNode=tour.node;
setFurniture(false);check.equal(tour.node,oldNode);
fs.writeFileSync('work/book-before.png',$('#eye').toBuffer('image/png'));
setFurniture(true);check.equal(tour.node,oldNode);
check(fs.readFileSync('work/book-desk.png').equals($('#eye').toBuffer('image/png')));
tourClose();
tris=[];
for(const row of furnishingPlan){
 const [f,n,kind,x,y,h]=row,start=tris.length;
 renderFurniture(row,f*6.6);
 const points=tris.slice(start).flatMap(t=>t.slice(2));
 const bounds=[0,1,2].map(i=>[Math.min(...points.map(p=>p[i])),Math.max(...points.map(p=>p[i]))]);
 check(bounds.flat().every(Number.isFinite));
 const [[a,b],[c,d]]=bounds;
 for(let i=Math.floor(a);i<=Math.floor(b);i++)for(let j=Math.floor(c);j<=Math.floor(d);j++){
  check(spatial.floors[f].some(([X,Y,H])=>i===X&&j===Y&&Math.abs(.6*H-h)<1e-5),kind+' floor '+i+','+j);
  check(!spatial.facades[f].some(([X,Y])=>i===X&&j===Y),kind+' wall '+i+','+j)
 }
 for(const [l,u,v,,,mask,edges] of walkPoints){
  if(l!==f||Math.abs(x-u)>5||Math.abs(y-v)>5)continue;
  for(const id of edges){
   const [,U,V]=walkPoints[id];
   check(Math.max(u,U)<a-.065||Math.min(u,U)>b+.065||Math.max(v,V)<c-.065||Math.min(v,V)>d+.065,kind+' route '+[n,u,v,U,V])
  }
 }
 for(let i=start;i<tris.length;i++)tris[i][0]=kind+' '+n+' '+start;
}
console.log(furnishingPlan.length,tris.length);
fs.writeFileSync('work/Furniture.glb',modelGLB());
for(const [f,name] of [[1,'Scriptorium'],[2,'Armaria']]){
 tris=[];
 for(const row of furnishingPlan.filter(r=>r[0]===f)){
  const start=tris.length;
  renderFurniture(row,0);
  for(let i=start;i<tris.length;i++)tris[i][0]=row[2]+' '+row[1]+' '+start
 }
 fs.writeFileSync('work/'+name+'.glb',modelGLB())
}
`)(require,fs,document,window,f=>queue.push(f),()=>{},check,queue)
