const fs=require('fs'),c=require('@napi-rs/canvas').createCanvas(1200,900),els={canvas:c},document={querySelector:s=>els[s]??(els[s]={selectedIndex:0,checked:s!=='#projectOne',value:'5'}),querySelectorAll:s=>[]},window={addEventListener(){}},requestAnimationFrame=f=>f();c.clientWidth=1200;c.clientHeight=900;
const code=fs.readFileSync('docs/offline.html','utf8').split('<script>').slice(1).join('<script>').split('</script>')[0];
document.createElement=()=>require('@napi-rs/canvas').createCanvas(128,128);
eval(code+`
const check=require('assert').strict;
$('#style').selectedIndex=4;$('#footprint').checked=false;
mode(4);goExtent(21);facadeView(2);
const saved=[cx,cy,cz,span,a,b];
for(const v of [1,2,0]){
 $('#ecoVersion').selectedIndex=v;globalModel(false);
 check.deepEqual(saved,[cx,cy,cz,span,a,b]);
 const towers=new Set(tris.map(t=>t[0]).filter(n=>String(n).startsWith('Edificio - tower')));
 check.equal(towers.size,v?4:0);
 check(tris.every(t=>t.slice(2).flat().every(Number.isFinite)));
 if(v)fs.writeFileSync('work/Eco'+v+'.glb',modelGLB());
 fs.writeFileSync('work/proof'+v+'.png',canvas.toBuffer('image/png'))
}
$('#ecoVersion').selectedIndex=1;$('#pitch').checked=false;globalModel(false);
check(!tris.some(t=>t[0]==='Roofs'));
`)
