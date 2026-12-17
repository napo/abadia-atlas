const fs=require('fs'),c=require('@napi-rs/canvas').createCanvas(1200,900),els={canvas:c},document={querySelector:s=>els[s]??(els[s]={selectedIndex:0,checked:s!=='#projectOne',value:'5'}),querySelectorAll:s=>[]},window={addEventListener(){}},requestAnimationFrame=f=>f();c.clientWidth=1200;c.clientHeight=900;
const code=fs.readFileSync('docs/offline.html','utf8').split('<script>').slice(1).join('<script>').split('</script>')[0];
document.createElement=()=>require('@napi-rs/canvas').createCanvas(128,128);
eval(code+`
const check=require('node:assert/strict');
$('#style').selectedIndex=4;$('#spacing').value=34;$('#gmarks').checked=false;$('#contactMap').checked=false;$('#bayPart').value=75;mode(4);
const cells=new Set();
for(const row of spatial.ceilings){
 const [f,t,x,y,w,d,g,h,r,s,k]=row;
 check(h>g+3.5);
 for(let i=0;i<w;i++)for(let j=0;j<d;j++){
  const X=x+(t?j:i),Y=y+(t?i:j),key=[f,X,Y].join('/');
  check(!cells.has(key));cells.add(key);
  check(spatial.floors[f].some(([u,v,z])=>u===X&&v===Y&&Math.abs(z*.6-g)<1e-6));
  check(!spatial.stairs.some(([l,u,v])=>(l===f||l+1===f)&&Math.abs(u-X)<=2&&Math.abs(v-Y)<=2));
  if(k==='flat')check(spatial.floors[f+1].some(([u,v,z])=>u===X&&v===Y&&z*.6+6.6>h+s));
 }
 tris=[];ceilingMesh(row,0);
 check(tris.length&&tris.every(q=>q.slice(2).every(([i,j,z])=>Number.isFinite(z)&&z>=h-.281&&z<=h+r+s+.001&&i>=x&&j>=y&&i<=x+(t?d:w)&&j<=y+(t?w:d))));
}
const inner=()=>tris.filter(t=>t[0].startsWith('Interior hypothesis')).length;
for(const kind of ['barrel','groin','flat']){
 openBay(kind);check(inner()>0);
 if(kind!=='barrel')lookUnder();
 fs.writeFileSync('work/'+kind+'.png',canvas.toBuffer('image/png'));
 $('#bayPart').value=45;globalModel(false);check(inner()>0);
 $('#bayPart').value=0;globalModel(false);check.equal(inner(),0);$('#bayPart').value=75
}
goExtent(1);check(inner()>0);
console.log(spatial.ceilings.length,cells.size,inner());
fs.writeFileSync('work/Interiors.glb',modelGLB());
$('#roof').selectedIndex=0;globalModel(false);check.equal(inner(),0);
`)
