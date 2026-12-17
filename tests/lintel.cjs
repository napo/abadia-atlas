const fs=require('fs'),c=require('@napi-rs/canvas').createCanvas(1200,900),els={canvas:c},document={querySelector:s=>els[s]??(els[s]={selectedIndex:0,checked:s!=='#projectOne',value:'5'}),querySelectorAll:s=>[]},window={addEventListener(){}},requestAnimationFrame=f=>f();c.clientWidth=1200;c.clientHeight=900;
const code=fs.readFileSync('docs/offline.html','utf8').split('<script>').slice(1).join('<script>').split('</script>')[0];
document.createElement=()=>require('@napi-rs/canvas').createCanvas(128,128);
eval(code+`
const check=require('node:assert/strict');
$('#style').selectedIndex=4;$('#spacing').value=34;$('#gmarks').checked=false;$('#contactMap').checked=false;mode(4);
check.equal(spatial.ends.length,445);
check.equal(spatial.ends.filter(r=>r[11]>0).length,440);
check.deepEqual(spatial.beams,[[2,32,46,11.7,12.2]]);
for(const x of [32,33])for(const y of [46,47]){
 check(spatial.floors[2].some(([i,j,h])=>x===i&&y===j&&h===12));
 check(spatial.routing.points.some(([f,i,j,h,z,m])=>f===2&&i-x>=0&&i-x<=1&&j-y>=0&&j-y<=1&&m===4294967295));
}
focusBeam();
const count=()=>tris.filter(t=>t[0]==='Hypothesis - lintel').length;
check.equal(count(),12);
const before=tris.length,added=count();
fs.writeFileSync('work/Lintel.png',canvas.toBuffer('image/png'));
inferredBeam=false;globalModel(false);
check.equal(count(),0);check.equal(tris.length,before-added);
fs.writeFileSync('work/Base.png',canvas.toBuffer('image/png'));
console.log('Lintel OK',added);
`)
