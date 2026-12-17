const fs=require('fs'),c=require('@napi-rs/canvas').createCanvas(1200,900),els={canvas:c},document={querySelector:s=>els[s]??(els[s]={selectedIndex:0,checked:s!=='#projectOne',value:'5'}),querySelectorAll:s=>[]},window={addEventListener(){}},requestAnimationFrame=f=>f();c.clientWidth=1200;c.clientHeight=900;
const code=fs.readFileSync('docs/offline.html','utf8').split('<script>').slice(1).join('<script>').split('</script>')[0];
document.createElement=()=>require('@napi-rs/canvas').createCanvas(128,128);
eval(code+`
const verify=require('assert').strict;
$('#style').selectedIndex=4;$('#uCut').value='50';$('#uSkin').checked=true;mode(4);
const layers=()=>new Set(tris.map(t=>t[0]));
function snap(n){
 ctx.globalCompositeOperation='destination-over';ctx.fillStyle='#132631';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.globalCompositeOperation='source-over';fs.writeFileSync('work/'+n+'.png',canvas.toBuffer('image/png'))
}
unityOpen(0);verify(united());verify(layers().has('West roofs'));verify(layers().has('Inferred perimeter'));verify(layers().has('Level 2'));snap('United');fs.writeFileSync('work/United.glb',modelGLB());
unityOpen(1);verify(!layers().has('West roofs'));verify(layers().has('Maze path'));verify(tris.every(t=>t.slice(2).flat().every(Number.isFinite)));
snap('Library3D');fs.writeFileSync('work/Library3D.glb',modelGLB());unityView(2);snap('Top');unityView(3);snap('Mirror');
$('#uJoin').checked=false;globalModel(false);verify(!layers().has('Inferred perimeter'));$('#uJoin').checked=true;
$('#uAxis').selectedIndex=1;globalModel(false);verify(tris.every(t=>t.slice(2).every(p=>p[0]<=112.0001)));
$('#uAxis').selectedIndex=2;globalModel(false);verify(tris.every(t=>t.slice(2).every(p=>p[1]<=96.0001)));unityView(1);snap('Section');
$('#uAxis').selectedIndex=0;unityOpen(2);verify(!layers().has('Level 2'));verify(!layers().has('Maze path'));snap('Scriptorium');
unityOpen(3);verify(!layers().has('Level 1'));verify(doorPins.length===7);changeDoors(31);verify(doorPins[0][3]);snap('Ground');
goExtent(1);verify(!united());verify(!$('#indoorPanel').hidden)
`)
