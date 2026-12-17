const fs=require('fs'),c=require('@napi-rs/canvas').createCanvas(1200,900),els={canvas:c},document={querySelector:s=>els[s]??(els[s]={selectedIndex:0,checked:s!=='#projectOne',value:'5'}),querySelectorAll:s=>[]},window={addEventListener(){}},requestAnimationFrame=f=>f();c.clientWidth=1200;c.clientHeight=900;
const code=fs.readFileSync('docs/offline.html','utf8').split('<script>').slice(1).join('<script>').split('</script>')[0];
document.createElement=()=>require('@napi-rs/canvas').createCanvas(128,128);
eval(code+`
const check=require('node:assert/strict');
$('#style').selectedIndex=4;$('#spacing').value=34;$('#gmarks').checked=false;$('#contactMap').checked=false;$('#bayPart').value=100;mode(4);
check.equal(spatial.portals.length,45);
const shot=n=>fs.writeFileSync('work/'+n+'.png',canvas.toBuffer('image/png'));
const finite=()=>check(tris.length&&tris.every(q=>q.slice(2).flat().every(Number.isFinite)));
for(const on of [false,true]){
 dressedStone=on;openPortal('round');finite();shot('stone-arch-'+on);
 openBay('groin');lookUnder();finite();shot('stone-vault-'+on);
 tris=[];stoneBlock(0,0,0,1,1,1,'ecd5a4');finite();
 check.equal(tris.length,on?64:10);
 check(tris.every(t=>t.slice(2).flat().every(v=>v>=0&&v<=1)));
}
tris=[];stoneWall(1,2,1,9,0,5,'b06c48',-1,0);finite();
const wall=JSON.stringify(tris);
check(tris.every(t=>t.slice(2).every(([x,y,z])=>x>=.91&&x<=1.02&&y>=2&&y<=9&&z>=0&&z<=5)));
tris=[];stoneWall(1,2,1,9,0,5,'b06c48',-1,0);check.equal(JSON.stringify(tris),wall);
`)
