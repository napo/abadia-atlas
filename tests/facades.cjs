const fs=require('fs'),c=require('@napi-rs/canvas').createCanvas(1200,900),els={canvas:c},document={querySelector:s=>els[s]??(els[s]={selectedIndex:0,checked:s!=='#projectOne',value:'5'}),querySelectorAll:s=>[]},window={addEventListener(){}},requestAnimationFrame=f=>f();c.clientWidth=1200;c.clientHeight=900;
const code=fs.readFileSync('docs/offline.html','utf8').split('<script>').slice(1).join('<script>').split('</script>')[0];
document.createElement=()=>require('@napi-rs/canvas').createCanvas(128,128);
eval(code+`
const check=require('node:assert/strict');
$('#style').selectedIndex=4;$('#spacing').value=34;$('#gmarks').checked=false;$('#contactMap').checked=false;$('#bayPart').value=100;mode(4);
check.equal(spatial.portals.length,45);
const shot=n=>fs.writeFileSync('work/'+n+'.png',canvas.toBuffer('image/png'));
const finite=()=>check(tris.length&&tris.every(q=>q.slice(2).flat().every(Number.isFinite)));
for(const [i,p] of spatial.portals.entries()){
 const [id,f,k,t,x,y,w,d,s,l,c,h,j,e,style]=p;
 check.deepEqual(p.slice(1,8),spatial.holes[i].slice(0,7));
 check(l-s>=2.25-1e-8&&c>=l&&h>c);
 tris=[];stonePortal(p,6.6*f);finite();
 check(tris.every(q=>q.slice(2).every(v=>v[2]<=6.6*f+h+.001&&v[2]>=6.6*f+s-.1)));
}
for(const k of ['round','segmental','pointed','lintel']){
 openPortal(k);finite();shot(k+'View');
 const n=tris.length;setMasonry(false);globalModel(false);check.notEqual(tris.length,n);
}
setMasonry(true);locatePortal();finite();
openBay('groin');lookUnder();shot('ribs');
const walls=new Map(spatial.facades[0].map(([x,y,h])=>[x+256*y,[h,1]]));
const cleared=leafRecesses(walls);check.equal(cleared.size,15);
for(const mask of [0,31]){doorBits=mask;for(const {x,y,dx,dy} of doorLines())for(let j=0;j<3;j++)check(!walls.get(x+j*dx+256*(y+j*dy))?.[1])}
for(const mask of [0,31]){
 changeDoors(mask);timberView();finite();shot('door'+mask);
 check(tris.some(q=>q[1]===(mask?'287eaa':'c94d36')));
}
for(let m=0;m<32;m++){doorBits=m;tris=[];doorPins=[];drawDoors(()=>true);finite();check.equal(doorPins.length,7);for(let i=0;i<5;i++)check.equal(doorPins[i][3],!!(m&(1<<i)))}
changeDoors(0);$('#roof').selectedIndex=3;goExtent(1);finite();
console.log('Facade triangles',tris.length);
fs.writeFileSync('work/Facades.glb',modelGLB());
`)
