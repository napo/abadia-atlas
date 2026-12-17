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
for(const [k,[x,y,a,b,h]] of rubrics.entries()){
 const u=Math.floor(x),i=walkAnchor(2,u,y),j=walkAnchor(2,u+a,y+b);
 check.deepEqual(walkPoints[i].slice(0,4),[2,u,y,h]);
 check.deepEqual(walkPoints[j].slice(0,4),[2,u+a,y+b,h]);
 check(walkPoints[i][6].includes(j),'portal '+(100+k))
}
tourOpen();
for(let n=100;n<=115;n++){
 visitSymbol(n);
 const {x,y}=tourPosition();
 check.equal(screenIndex.get(512+Math.floor(x/16)+16*Math.floor(y/16)),n);
 fs.writeFileSync('work/sign'+n+'.png',$('#eye').toBuffer('image/png'));
 if(n===114){
  const i=walkAnchor(2,32,105),j=walkAnchor(2,31,105);
  check(mirrorEdge(i,j));mirrorSwitch();check(!mirrorEdge(i,j));
  fs.writeFileSync('work/openMirror.png',$('#eye').toBuffer('image/png'))
 }
}
setLiterary(false);check(!literary);tourClose();
tris=[];symbolMesh(0,true);
check(tris.every(t=>t.slice(2).flat().every(Number.isFinite)));
fs.writeFileSync('work/Symbols.glb',modelGLB());
console.log(tris.length)
`)(require,fs,document,window,f=>queue.push(f),()=>{},check,queue)
