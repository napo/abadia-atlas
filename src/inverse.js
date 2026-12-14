// Fixed CPC camera, no fitted image translation after placement.
function overlaps([n,o,options]){
 const row=data.find(r=>r[1]===n&&r[3]===o),[,,,,c,u,v]=row;
 const target=new Set(targets[n+'-'+o].map(([i,j])=>i*2048+j));
 tris=[];geometricModel(row,true);
 const pts=[...new Set(tris.flatMap(f=>f.slice(2)))],index=new Map(pts.map((p,i)=>[p,i]));
 const mesh={faces:tris.map(f=>f.slice(2).map(p=>index.get(p)))};
 return options.map(([dx,dy,dz,s,x,y,z,turn])=>{
  const points=pts.map(([a,b,h])=>{
   const X=turn?y-b:a-x,Y=turn?a-x:b-y;
   const [U,V]=cpcTile(x+dx+s*X,y+dy+s*Y,(z+dz+s*(h-z))/.6,c);
   return [4*(U-u),4*(V-v)]
  })
  const mask=raster(mesh,points);
  let hits=0;for(let key of mask)if(target.has(key))hits++;
  return hits/(mask.size+target.size-hits)
 })
}
console.log(JSON.stringify(JSON.parse(require('fs').readFileSync('work/options.json')).map(overlaps)))
