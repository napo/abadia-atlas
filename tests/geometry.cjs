const fs=require('fs'),c=require('@napi-rs/canvas').createCanvas(700,500),els={canvas:c},document={querySelector:s=>els[s]??(els[s]={selectedIndex:0,checked:s!=='#projectOne',value:'5'}),querySelectorAll:s=>[]},window={addEventListener(){}},requestAnimationFrame=f=>f();c.clientWidth=700;c.clientHeight=500;
const code=fs.readFileSync('docs/offline.html','utf8').split('<script>').slice(1).join('<script>').split('</script>')[0];
eval(code+`
let count=0
for(let row of data){
 const [t,n,,o,c,u,v,p,q,h]=row,m=geometry.fitted[t],d=geometry.details[n+'-'+o]
 if(m.hold.includes(n)!==(d.split==='test'))throw Error('split')
 if([9,10,19,20].includes(t)&&m.params[0]!==m.params[1])throw Error('ellipse')
 tris=[];geometricModel(row,true)
 const pts=tris.flatMap(f=>f.slice(2)).map(([x,y,z])=>cpcTile(x,y,z/.6,c))
 for(let i=0;i<2;i++){
  const xs=pts.map(pt=>pt[i])
  const actual=(Math.max(...xs)+Math.min(...xs))/2
  const [a,b,e]=m.coeff[i],expected=(i?v:u)+a+b*p+e*q
  if(!Number.isFinite(actual)||Math.abs(actual-expected)>1e-6)throw Error([t,n,o,actual,expected])
 }
 count++
}
if(count!==2493)throw Error(count)
console.log(count,'calibrated anchors')
mode(2)
for(let t of [9,10,19,31,55,66]){
 pick(t);showPlaced();mode(2)
}
`)
