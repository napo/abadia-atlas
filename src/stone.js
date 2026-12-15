// Display geometry only. Keep the route grid and measured opening bounds intact.
let dressedStone=true;
function dressStone(on){
 dressedStone=on;
 $('#walkStone').checked=$('#modelStone').checked=on;
 if(tour.open){tour.mesh=null;tourPaint()}
 else {if(on)setMasonry(true);globalModel(false)}
}
function stoneNoise(x,y){
 const q=Math.sin(x*31.57+y*5.79)*43758.54;
 return q-Math.floor(q)
}
// Clipped corners and eased upper and lower rims.
function stoneBlock(x,y,z,X,Y,Z,col){
 if(!dressedStone)return box(x,y,z,X,Y,Z,col);
 const r=Math.min(.042,(X-x)*.23,(Y-y)*.23,(Z-z)*.22)*(.8+.2*stoneNoise(x+y,z));
 if(r<.003)return box(x,y,z,X,Y,Z,col);
 const ring=(h,b)=>{
  const a=x+b,c=X-b,d=y+b,e=Y-b,t=r-b*.6;
  return [[a+t,d],[c-t,d],[c,d+t],[c,e-t],[c-t,e],[a+t,e],[a,e-t],[a,d+t]].map(([u,v])=>[u,v,h])
 };
 const rows=[ring(z,r*.66),ring(z+r,0),ring(Z-r,0),ring(Z,r*.66)];
 for(let i=0;i<8;i++){
  const j=(i+1)%8;
  for(let k=1;k<4;k++)quad(col,rows[k-1][i],rows[k-1][j],rows[k][j],rows[k][i]);
  for(const k of [0,3])tris.push([0,col,[(x+X)/2,(y+Y)/2,k?Z:z],rows[k][k?i:j],rows[k][k?j:i]])
 }
}
// Keep strip endpoints on the shared wall plane. Relief fades into jambs.
function stoneWall(x,y,X,Y,z,Z,col,dx,dy){
 const length=X-x+Y-y,h=Z-z;
 if(h<1.6||length<3)return quad(col,[x,y,z],[X,Y,z],[X,Y,Z],[x,y,Z]);
 const n=Math.ceil(length/2.8),profile=[[0,.065],[.18,.065],[.25,.01],[h*.52,.012],[h-.19,.008],[h-.10,.075],[h,.075]];
 let prev;
 for(let i=0;i<=n+2;i++){
  const u=i===0?0:i===n+2?1:(.105+(length-.21)*(i-1)/n)/length;
  const a=x+(X-x)*u,b=y+(Y-y)*u;
  const row=profile.map(([v,r],j)=>{
   const relief=!i||i===n+2?0:r+(j===3?.048:.008)*(stoneNoise(a+v,b)-.5);
   return [a+dx*relief,b+dy*relief,z+v]
  });
  if(prev)for(let k=1;k<row.length;k++)quad(col,prev[k-1],row[k-1],row[k],prev[k]);
  prev=row
 }
}
// Thin jamb courses are backed by the wall. Only model the exposed cap and bevel.
function jambFace(P,a,b,z,Z,face,dir,depth,col){
 const r=Math.min((b-a)*.16,(Z-z)*.12,.014+.005*stoneNoise(a,z));
 const corners=(v,t)=>[P(a+t,v,z+t),P(b-t,v,z+t),P(b-t,v,Z-t),P(a+t,v,Z-t)];
 const base=corners(face,0),lip=corners(face+dir*(depth-r),0),front=corners(face+dir*depth,r);
 quad(col,...front);
 for(let i=0;i<4;i++){
  const j=(i+1)%4;
  quad(col,base[i],base[j],lip[j],lip[i]);
  quad(col,lip[i],lip[j],front[j],front[i])
 }
}
