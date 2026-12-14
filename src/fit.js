function project(x,y,z,c){return cpcTile(x,y,z/.6,c)}
function footprint(mesh,swap,c,scale,absolute=false){
 const [U,V]=mesh.center;
 const pt=([x,y,z])=>project((swap?y-V:x-U)*scale,(swap?x-U:y-V)*scale,z*scale,c);
 const [ox,oy]=absolute?[0,0]:project(0,0,0,c);
 // Four samples per axis per cell. Cache all sixteen quarter-cell phases.
 let phases=[];
 for(let du of [0,.25,.5,.75])for(let dv of [0,.25,.5,.75]){
  let cells=new Set();
  for(let face of mesh.faces){
   let [[x,y],[a,b],[i,j]]=face.map(pt).map(([m,n])=>[m-ox+du,n-oy+dv]);
   let det=(a-x)*(j-y)-(i-x)*(b-y);if(Math.abs(det)<1e-10)continue;
   for(let h=Math.floor(Math.min(x,a,i)*4);h<Math.max(x,a,i)*4;h++)
    for(let k=Math.floor(Math.min(y,b,j)*4);k<Math.max(y,b,j)*4;k++){
     let r=(h+.5)/4-x,s=(k+.5)/4-y;
     let u=(r*(j-y)-s*(i-x))/det,v=(s*(a-x)-r*(b-y))/det;
     if(u>=-1e-9&&v>=-1e-9&&u+v<=1.000000001)cells.add(128*Math.floor(r+x)+Math.floor(s+y));
    }
  }
  phases.push([...cells].map(key=>[Math.floor((key+64)/128),((key+64)%128+128)%128-64]));
 }
 return phases
}
function solve(row,grid,mesh){
 let [t,n,f,o,c,,,p,q,h,,cells]=row;
 let target=new Set(cells.map(([x,y])=>128*x+y)),solutions=[];
 for(let scale of [1,1.25,1.5,.75,2])for(let swap of [0,1]){
  const masks=footprint(mesh,swap,c,scale),dx=mesh.size[swap]*scale,dy=mesh.size[1-swap]*scale;
  for(let x=.5;x<16;x+=.5)for(let y=.5;y<16;y+=.5){
   if(x-dx/2<0||x+dx/2>16||y-dy/2<0||y+dy/2>16)continue;
   let z=grid[Math.floor(x)+16*Math.floor(y)];
   if(z>=14||h!==null&&Math.abs(z-h)>2)continue;
   let valid=true;
   for(let u=Math.floor(x-dx/2);u<x+dx/2;u++)for(let v=Math.floor(y-dy/2);v<y+dy/2;v++)
    if(grid[u+16*v]!==z)valid=false;
   if(!valid)continue;
   let [a,b]=project(x,y,z*.6,c);
   a=Math.round(4*a)/4;b=Math.round(4*b)/4;
   let i=Math.floor(a),j=Math.floor(b),mask=masks[16*(a-i)+4*(b-j)];
   let hit=0;for(let [u,v] of mask)if(target.has((i+u)*128+j+v))hit++;
   if(!hit)continue;
   let score=hit/(target.size+mask.length-hit);
   solutions.push({x,y,z,swap,scale,score,i,j,mask})
  }
 }
 solutions.sort((a,b)=>b.score-a.score);
 let best=solutions[0];if(!best)return {status:'excluded',fixed:0,score:0,mask:[]};
 const {x,y,z,swap,scale,score,i,j,mask}=best;
 let other=solutions.find(r=>Math.hypot(r.x-x,r.y-y)>=2);
 let margin=score-(other?.score||0);
 let status=score<.5?'weak':margin<.1?'ambiguous':h===null?'no_depth':'candidate';
 return {x,y,z,swap,scale,fixed:+(solutions.find(s=>s.scale===1)?.score||0).toFixed(5),score:+score.toFixed(5),margin:+margin.toFixed(5),status,mask:mask.map(([u,v])=>[u+i,v+j])}
}
function fitAll(){
 let result={};
 for(let row of data){
  let [t,n,f,o,c,,,p,q,h]=row;
  if(![19,20,30,31,32,59,60,61,69,70,74,76,77].includes(t))continue;
  const [,X,Y]=rooms.find(r=>r[3]===n),grid=Array.from({length:256},(_,i)=>lookup[f].get(16*X+i%16+256*(16*Y+(i>>4))));
  tris=[];prototype(t,p,q);
  let faces=tris.map(r=>r.slice(2)),pts=faces.flat();
  let bounds=[0,1].map(k=>{let v=pts.map(r=>r[k]);return [Math.min(...v),Math.max(...v)]});
  let mesh={faces,center:bounds.map(([a,b])=>(a+b)/2),size:bounds.map(([a,b])=>b-a)};
  let fit=solve(row,grid,mesh);
  tris=[];let baseline=placeDetails([[f,X,Y,n]],X,Y,[row])[0];
  let previous=null;
  if(baseline){
   const old=footprint({center:[0,0],faces:tris.map(r=>r.slice(2))},0,c,1,true)[0];
   let target=new Set(row[11].map(pair=>pair.join(',')));
   let hits=old.filter(pair=>target.has(pair.join(','))).length;
   previous=+(hits/(old.length+target.size-hits)).toFixed(5)
  }
  result[n+'-'+o]={n,o,t,h,baseline,previous,...fit}
 }
 return result
}
