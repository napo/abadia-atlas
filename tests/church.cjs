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
for(const dest of ['church','choir','altar','ribs','aisle']){
 tourJump(dest);console.log(dest,tourPosition());
 fs.writeFileSync('work/ch-'+dest+'.png',$('#eye').toBuffer('image/png'))
}
tourJump('church');
for(const i of [1,2]){
 $('#tourHour').selectedIndex=i;tourPaint();
 fs.writeFileSync('work/ch-hour'+i+'.png',$('#eye').toBuffer('image/png'))
}
$('#tourHour').selectedIndex=0;
const anchor=tour.node;
setChurch(false);check.equal(anchor,tour.node);
fs.writeFileSync('work/ch-before.png',$('#eye').toBuffer('image/png'));
setChurch(true);check.equal(anchor,tour.node);
check(fs.readFileSync('work/ch-church.png').equals($('#eye').toBuffer('image/png')));
tourClose();tris=[];churchMesh(true,true);
check(tris.every(t=>t.slice(2).flat().every(Number.isFinite)));
check.equal(new Set(tris.map(t=>t[0])).size,6);
const route=walkPoints.filter(([l,x,y])=>!l&&x>=127&&x<=145&&y>=62&&y<=87);
check(route.length>0);
for(const [group,col,...p] of tris){
 if(group==='Presbytery and floor'||group==='Choir'&&['7c3734','cda56c'].includes(col))continue;
 const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),zs=p.map(q=>q[2]);
 const a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...ys),d=Math.max(...ys),lo=Math.min(...zs),hi=Math.max(...zs);
 if(lo>=7)continue;
 for(const [,x,y,h,,,edges] of route)for(const id of edges){
  const [,u,v,k]=walkPoints[id];
  if(Math.max(x,u)<a-.046||Math.min(x,u)>b+.046||Math.max(y,v)<c-.046||Math.min(y,v)>d+.046||lo>Math.max(h,k)*.6+1.93||hi<Math.min(h,k)*.6+.02)continue;
  check.fail(group+' '+col+' '+[x,y,h,u,v,k]+' '+JSON.stringify(p));
 }
}
console.log('clear',route.length,tris.length);
fs.writeFileSync('work/Church.glb',modelGLB());
`)(require,fs,document,window,f=>queue.push(f),()=>{},check,queue)
