const fs=require('fs'),c=require('@napi-rs/canvas').createCanvas(1200,900),els={canvas:c},document={querySelector:s=>els[s]??(els[s]={selectedIndex:0,checked:s!=='#projectOne',value:'5'}),querySelectorAll:s=>[]},window={addEventListener(){}},requestAnimationFrame=f=>f();c.clientWidth=1200;c.clientHeight=900;
const code=fs.readFileSync('docs/offline.html','utf8').split('<script>').slice(1).join('<script>').split('</script>')[0];
document.createElement=()=>require('@napi-rs/canvas').createCanvas(128,128);
eval(code+`
const verify=require('assert').strict;
$('#style').selectedIndex=4;$('#footprint').checked=false;$('#pitch').checked=$('#land').checked=true;
mode(4);goExtent(21);verify(outside());verify(tris.every(t=>t.slice(2).flat().every(Number.isFinite)));
verify(tris.some(t=>t[0]==='Roofs'));
fs.writeFileSync('work/Exterior.glb',modelGLB());
for(let i=0;i<6;i++){
 facadeView(i);ctx.globalCompositeOperation='destination-over';ctx.fillStyle='#132631';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.globalCompositeOperation='source-over';fs.writeFileSync('work/ext'+i+'.png',canvas.toBuffer('image/png'))
}
$('#pitch').checked=false;globalModel(false);verify(!tris.some(t=>t[0]==='Roofs'));
$('#footprint').checked=true;globalModel(false);verify(tris.some(t=>t[0]==='Screen grid'));
goExtent(1);verify(!outside());verify(!$('#indoorPanel').hidden);goExtent(21);inspectDoor(0);verify(!outside());
`)
