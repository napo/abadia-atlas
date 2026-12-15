// The connector is repeated on both levels. Never replace a different
// walkable surface below the upper landing.
function stairFaces(f,faces){
 for(const [l,x,y,dx,dy,from,to,level] of spatial.stairs){
  if(f!==l&&f!==l+1)continue;
  for(const k of [-1,0,1]){
   const X=x+dx*k,Y=y+dy*k;
   faces.set(X+256*Y,[(level+k)*.6,0])
  }
 }
}
function walkShell(f,joining=false){
 const start=tris.length,heights=new Map();
 for(const [l,x,y,w,d,h,rule] of spatial.shellPanels){
  if(f!==l)continue;
  if(!f&&churchArea(x,y)&&x+w<=144&&y+d<=86)continue;
  const col=rule==='upper'&&!f?'a87449':'d6b38d';
  if(f||!showCourts||!courtCeiling(x,y,w,d,h,col))quad(col,[x,y,h],[x,y+d,h],[x+w,y+d,h],[x+w,y,h]);
  for(let i=0;i<w;i++)for(let j=0;j<d;j++)heights.set(x+i+256*(y+j),h)
 }
 for(const [l,x,y,dx,dy,lo,hi,kind] of spatial.shellEdges){
  if(f===l&&(f||!churchArea(x,y))&&(f||!courtEdge(x,y,dx,dy)))quad(kind==='boundary'?'b06c48':'c9a783',[x,y,lo],[x+dx,y+dy,lo],[x+dx,y+dy,hi],[x,y,hi])
 }
 // A coved plaster return along the inside of long wall/ceiling joints.
 const joints=new Map();
 for(const [l,x,y,dx,dy,lo,hi,kind] of spatial.shellEdges){
  if(l!==f||(!f&&churchArea(x,y))||(!f&&courtEdge(x,y,dx,dy))||hi-lo<.55||kind==='change')continue;
  const sign=heights.get(x+256*y)===hi?1:-1;
  const key=[dx,dx?y:x,hi,sign].join('/');
  if(!joints.has(key))joints.set(key,[]);
  joints.get(key).push(dx?x:y)
 }
 for(const [key,starts] of joints){
  const [horizontal,fixed,cap,sign]=key.split('/').map(Number);
  starts.sort((a,b)=>a-b);
  for(let i=0;i<starts.length;){
   const a=starts[i++];while(i<starts.length&&starts[i]===starts[i-1]+1)i++;
   const b=starts[i-1]+1;
   if(b-a<2)continue;
   const point=(u,j)=>{
    const angle=j*Math.PI/10;
    const v=fixed+sign*.23*(1-Math.cos(angle)),z=cap-.23*(1-Math.sin(angle));
    return horizontal?[u,v,z]:[v,u,z]
   };
   for(let j=0;j<5;j++)quad('d6b38d',point(a,j),point(b,j),point(b,j+1),point(a,j+1))
  }
 }
 // Follow the barrel or groin curve at the junction with a lower ceiling.
 const walls=new Map(spatial.facades[f].map(([x,y,h])=>[x+256*y,6.6*f+h]));
 for(const [l,t,x,y,w,d,g,h,r,s,kind] of spatial.ceilings){
  if(l!==f)continue;
  const pos=(u,v,z)=>[x+(t?v:u),y+(t?u:v),z];
  for(let side=0;side<4;side++){
   const length=side<2?w:d,far=side%2;
   const edge=(u,out,z)=>side<2?pos(u,far?d+out:-out,z):pos(far?w+out:-out,u,z);
   const cap=u=>6.6*f+h+(kind==='groin'||side<2?r*Math.sqrt(Math.max(0,1-(2*u/length-1)**2)):0);
   const n=r?24:Math.ceil(length);
   for(let j=0;j<n;j++){
    const a=length*j/n,b=length*(j+1)/n;
    const [X,Y]=edge((a+b)/2,.1,0),k=Math.floor(X)+256*Math.floor(Y);
    const z=heights.get(k)??walls.get(k);
    if(z===undefined)continue;
    const A=cap(a),B=cap(b);
    if(Math.max(Math.abs(z-A),Math.abs(z-B))<.01)continue;
    const low=Math.max(z,6.6*f+g+3.5);
    quad('d6b38d',edge(a,0,A),edge(b,0,B),edge(b,0,low),edge(a,0,low))
   }
  }
 }
 // Carry the wall head across both discrete leaf positions.
 if(!f){
  const done=new Set();
  for(const [x,y,a,t] of routing.doors)for(const d of [a,a+t]){
   const [dx,dy]=[[1,0],[0,-1],[-1,0],[0,1]][(d+4)%4];
   for(let i=0;i<3;i++){
    const X=x+dx*i,Y=y+dy*i,k=X+Y*256;
    if(done.has(k)||!walls.has(k))continue;
    done.add(k);
    const head=(t?1.2:0)+2.86;
    quad('c9a783',[X,Y,head-.01],[X,Y+1,head-.01],[X+1,Y+1,head-.01],[X+1,Y,head-.01])
   }
  }
 }
 const upper=new Map((spatial.floors[f+1]||[]).map(([x,y,h])=>[x+256*y,(11*f+11+h)*.6]));
 const canopy=new Map(),landings=new Set(),groundCells=new Set(spatial.floors[f].map(([x,y])=>x+256*y));
 const safe=new Map();
 for(const [l,u,v,z] of routing.points)if(f===l)
  for(const a of [u-1,u])for(const b of [v-1,v]){
   const k=a+256*b;safe.set(k,Math.max(safe.get(k)||0,z*.6+2.1))
  }
 for(const [l,x,y,dx,dy,from,to,level] of spatial.stairs){
  if(f!==l&&f!==l+1)continue;
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
   const k=x+i+256*(y+j);
   canopy.set(k,level*.6+5.4);if(f===l+1)landings.add(k)
  }
  if(!stoneStairs)for(const k of [-1,0,1]){
   const X=x+k*dx,Y=y+k*dy,z=(level+k)*.6+.008;
   const P=(u,v)=>[X+(dx?v:u),Y+(dy?v:u),z];
   quad('e3b57f',P(0,.9),P(1,.9),P(1,1),P(0,1))
  }
  if(l===f&&!joining){
   for(let k=stoneStairs?3:2;k<=4;k++){
    const X=x+k*dx,Y=y+k*dy,z=upper.get(X+256*Y);
    if(z===undefined)break;
    box(X,Y,z-(k===2?.6:.16),X+1,Y+1,z,'8bbfb0')
   }
  }
 }
 for(const [k,h] of canopy){
  const x=k%256,y=Math.floor(k/256);
  quad('a87449',[x,y,h],[x,y+1,h],[x+1,y+1,h],[x+1,y,h]);
  for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
   const neighbour=k+dx+256*dy;
   if(canopy.has(neighbour))continue;
   let H=heights.get(neighbour);
   if(H===undefined&&landings.has(k)&&!groundCells.has(neighbour)&&!safe.has(neighbour)){
    // Return the exposed side of an upper landing down to the adjacent wall or stair base.
    H=walls.get(neighbour)??(h-6.6);
    if(H<h){
     const u=x+Number(dx===1),v=y+Number(dy===1),U=u+Math.abs(dy),V=v+Math.abs(dx);
     quad('d6b38d',[u,v,H],[U,V,H],[U,V,h],[u,v,h])
    }
    continue
   }
   if(H===undefined||H===h)continue;
   const X=x+Number(dx===1),Y=y+Number(dy===1),u=X+Math.abs(dy),v=Y+Math.abs(dx);
   // Close both directions of a stair head without lowering it into a route.
   const z=Math.max(H,safe.get(k)||0,safe.get(k+dx+256*dy)||0);
   if(z>Math.max(h,H)+.001)continue;
   quad('c9a783',[X,Y,h],[u,v,h],[u,v,z],[X,Y,z])
  }
 }
 for(let i=start;i<tris.length;i++)tris[i][0]='Walk envelope '+f
}
