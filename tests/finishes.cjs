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
const ids=new Set();
for(let i=3;i<aging.field.length;i+=4)ids.add(aging.field[i]);
check.deepEqual([...ids].sort(),[0,1,2,3,4,5]);
for(const place of ['windows','script','library','door']){
 tourJump(place);
 const oldNode=tour.node;
 const frames=[];
 for(const active of [false,true]){
  setFinishes(active);check.equal(tour.node,oldNode);
  const bytes=$('#eye').toBuffer('image/png');frames.push(bytes);
  fs.writeFileSync('work/finish-'+place+'-'+active+'.png',bytes)
 }
 check(!frames[0].equals(frames[1]));
 console.log(place,walkPoints[oldNode].slice(0,5));
}
changeAge(0);setFinishes(false);
check.equal(agedColor(0x887766,1,1,36,78,3),0x887766);
setFinishes(true);
check.notEqual(agedColor(0x887766,1,1,36,78,3),0x887766);
`)(require,fs,document,window,f=>queue.push(f),()=>{},check,queue)
