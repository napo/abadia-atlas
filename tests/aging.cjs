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
for(const dest of ['hall','hearth','gallery','archive','cloister','church','rubric100']){
 tourJump(dest);
 const snapshots=[];
 for(const a of [0,.68,1,0]){
  changeAge(a);
  const png=$('#eye').toBuffer('image/png');
  fs.writeFileSync('work/age-'+dest+'-'+a+'.png',png);
  snapshots.push(png)
 }
 check(snapshots[0].equals(snapshots[3]));
 check(!snapshots[0].equals(snapshots[1]));
 check(!snapshots[1].equals(snapshots[2]));
 console.log(dest,tour.floor)
}
for(const f of [0,1,2])check(aging.soot.subarray(f*262144,(f+1)*262144).some(x=>x));
const k=4*lightIndex(0,152,32);
check(sootAt(k,152.5,32.55,3,.5,.5)>.8);
check.equal(sootAt(k,152.5,32.55,1,.5,.5),0);
`)(require,fs,document,window,f=>queue.push(f),()=>{},check,queue)
