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
tourJump('windows');
for(let i=0;i<3;i++){
 $('#tourHour').selectedIndex=i;tourPaint();
 fs.writeFileSync('work/light'+i+'.png',$('#eye').toBuffer('image/png'));
}
check.equal(interiorLight.windows.length,6);
check(interiorLight.lamps.length>0);
check(sunPatch(165.95,61,1.2,0)>0);
check.equal(sunPatch(165.95,61,1.2,2),0);
const before=lightGrid();doorBits^=1;check.notEqual(lightGrid(),before);doorBits^=1;
$('#tourHour').selectedIndex=0;tourJump('start');setInteriorLight(false);
fs.writeFileSync('work/unlit.png',$('#eye').toBuffer('image/png'));
`)(require,fs,document,window,f=>queue.push(f),()=>{},check,queue)
