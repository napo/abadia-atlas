const fs=require('fs'),c=require('@napi-rs/canvas').createCanvas(700,500),els={canvas:c},document={querySelector:s=>els[s]??(els[s]={selectedIndex:0,checked:s!=='#projectOne',value:'5'}),querySelectorAll:s=>[]},window={addEventListener(){}},requestAnimationFrame=f=>f();c.clientWidth=700;c.clientHeight=500;
const code=fs.readFileSync('docs/offline.html','utf8').split('<script>').slice(1).join('<script>').split('</script>')[0];
eval(code+`
const verify=require('assert').strict;
const points=routing.points;
for(let mask=0;mask<32;mask++){
 const r=shortest('start','0-023',mask);
 verify.equal(!!r.path,!!(mask&4));
 for(const z of ['0-033','0-088'])verify.equal(!!shortest('start',z,mask).path,!!(mask&4));
 const up=shortest('start','2-164',mask).path;
 verify(up&&up[0]===routing.start);
 verify.equal(up.length,shortest('2-164','start',mask).path.length);
 for(let i=1;i<up.length;i++){
  const [f,x,y,h,s,b]=points[up[i]], [F,X,Y,H]=points[up[i-1]];
  verify(b&(1<<mask));verify.equal(Math.abs(x-X)+Math.abs(y-Y),1);verify(Math.abs(h-H)<=1)
 }
}
$('#origin').value='start';$('#destination').value='2-164';
setDoors(false);console.log($('#routeStatus').textContent);
verify(activeRoute&&tris.every(t=>t.slice(2).flat().every(Number.isFinite)));
$('#destination').value='0-023';findRoute();verify(!activeRoute);
setDoors(true);verify(activeRoute);console.log($('#routeStatus').textContent);
clearRoute();verify(!activeRoute)
`)
