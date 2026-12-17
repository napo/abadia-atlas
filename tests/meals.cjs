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
for(const dest of ['hall', 'table', 'kitchen', 'hearth', 'pantry']){
 tourJump(dest);console.log(dest,tourPosition());
 fs.writeFileSync('work/meal-'+dest+'.png',$('#eye').toBuffer('image/png'))
}
tourJump('hall');
for(const i of [1,2]){
 $('#tourHour').selectedIndex=i;tourPaint();
 fs.writeFileSync('work/meal-hour'+i+'.png',$('#eye').toBuffer('image/png'))
}
$('#tourHour').selectedIndex=0;
const anchor=tour.node;
setMeals(false);check.equal(anchor,tour.node);
fs.writeFileSync('work/meal-before.png',$('#eye').toBuffer('image/png'));
setMeals(true);check.equal(anchor,tour.node);
check(fs.readFileSync('work/meal-hall.png').equals($('#eye').toBuffer('image/png')));
tourClose();tris=[];mealMesh(true,true);
check(tris.every(t=>t.slice(2).flat().every(Number.isFinite)));
fs.writeFileSync('work/Refectory.glb',modelGLB());
const src=walkAnchor(0,151,57),dst=walkAnchor(0,152,36);
for(const on of [true,false]){
 showMeals=on;
 const path=shortest(src,dst,doorBits).path;
 check(path?.length);
 for(let i=1;i<path.length;i++)check(!mealBlocked(walkPoints[path[i-1]],walkPoints[path[i]]));
 console.log(on,path.length,tris.length)
}
`)(require,fs,document,window,f=>queue.push(f),()=>{},check,queue)
