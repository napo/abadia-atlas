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
 tourJump(dest);const id=tour.node;
 for(const on of [false,true]){
  changeStairs(on);check.equal(tour.node,id);
  fs.writeFileSync('work/'+dest+'-'+on+'.png',$('#eye').toBuffer('image/png'))
 }
}
tourClose();tris=[];
const groups=flights();check.deepEqual(groups.map(g=>g.w),[3,4,4,2]);
for(const [i,g] of groups.entries()){
 const start=tris.length;buildFlight(g);
 const part=tris.slice(start);
 check(part.every(t=>t.slice(2).flat().every(Number.isFinite)));
 const tops=new Set(part.filter(t=>t[1]==='d6b38d'&&t.slice(2).every(p=>p[2]===t[2][2])).map(t=>Math.round(t[2][2]*1000)));
 for(let j=0;j<9;j++)check(tops.has(Math.round((g.h*.6+(j-2)*.2)*1000)));
 for(let u=1;u<g.w;u++){
  const path=[];
  for(let k=-1;k<=2;k++){
   const X=g.x+g.dx*k+(g.dy?u:0),Y=g.y+g.dy*k+(g.dx?u:0);
   const id=walkPoints.findIndex(([l,x,y,z])=>l===g.f+Number(k>=0)&&x===X&&y===Y&&z===g.h+k);
   check(id>=0);path.push(id)
  }
  for(const order of [path,path.slice().reverse()])for(let n=1;n<4;n++){
   const a=order[n-1],b=order[n];
   check(walkPoints[a][6].includes(b));
   check.equal(walkNext(a,walkPoints[b][1]-walkPoints[a][1],walkPoints[b][2]-walkPoints[a][2]),b)
  }
 }
 for(const t of part)t[0]='Stair '+(i+1)
}
fs.writeFileSync('work/Stairs.glb',modelGLB());
`)(require,fs,document,window,f=>queue.push(f),()=>{},check,queue)
