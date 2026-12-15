// The same world-space mesh serves both directions of travel.
let joinedLandings=true;
function landingAt(eye){
 if(!tour.envelope||!stoneStairs)return null;
 for(const g of flights()){
  if(eye.floor!==g.f&&eye.floor!==g.f+1)continue;
  const u=(g.dy?eye.x-g.x:eye.y-g.y),v=(eye.x-g.x)*g.dx+(eye.y-g.y)*g.dy;
  if(u<.25||u>g.w-.25||v< -5||v>5)continue;
  if(eye.floor===g.f&&v>0||eye.floor===g.f+1&&v< -1)continue;
  if(Math.abs(eye.z-1.62-g.h*.6) > 3.05)continue;
  return g
 }
 return null
}
function otherLanding(){
 const g=landingAt(tourPosition());if(!g)return;
 const up=walkPoints[tour.node][0]===g.f,k=up?2:-1;
 const u=Math.floor(g.w/2);
 const id=walkAnchor(g.f+Number(up),g.x+g.dx*k+(g.dy?u:0),g.y+g.dy*k+(g.dx?u:0));
 if(!walkOK(id))return;
 tourStop();tour.step=null;tour.node=id;tour.pitch=up?-.42:.10;
 tour.yaw=Math.atan2(g.dy,g.dx)+(up?Math.PI:0);
 $('#walkPlace').value='free';tourPlan();tourPaint()
}
function landingHalf(out,faces,g,upper){
 const axis=g.dx?0:1,cut=axis?g.y:g.x,dir=upper?-1:1;
 // Clip only the triangles crossing the common vertical section.
 for(const tri of faces){
  const [label,c,a,b,d]=tri;
  if([a,b,d].every(p=>Math.abs(p[0]-g.x)>48&&Math.sign(p[0]-g.x)===Math.sign(a[0]-g.x))||
     [a,b,d].every(p=>Math.abs(p[1]-g.y)>48&&Math.sign(p[1]-g.y)===Math.sign(a[1]-g.y)))continue;
  const A=dir*(a[axis]-cut),B=dir*(b[axis]-cut),D=dir*(d[axis]-cut);
  if(Math.max(A,B,D)<=0)continue;
  if(Math.min(A,B,D)>=0){out.push(tri);continue}
  const poly=[],pts=[a,b,d],v=[A,B,D];
  for(let i=0;i<3;i++){
   const j=(i+1)%3;
   if(v[i]>=0)poly.push(pts[i]);
   if(v[i]*v[j]<0){
    const t=v[i]/(v[i]-v[j]);
    poly.push(pts[i].map((p,k)=>p+t*(pts[j][k]-p)))
   }
  }
  for(let i=2;i<poly.length;i++)out.push([label,c,poly[0],poly[i-1],poly[i]])
 }
}
function joinLanding(g){
 const both=[];
 for(const f of [g.f,g.f+1]){
  globalModel(false,f,true,g);
  walkShell(f,true);
  if(f===g.f)landingReturns(g);
  if(interiorLight.enabled){lightGrid();visitCandles(f)}
  landingHalf(both,tris,g,f!==g.f)
 }
 tris=both;
 const start=tris.length;
 buildFlight(g,0,true);
 const {x,y,w,dx,dy,h}=g;
 const P=(u,v,z)=>[x+dx*v+(dy?u:0),y+dy*v+(dx?u:0),.6*h+z];
 // Stone returns behind the parapets, leaving the full centre passage open.
 for(const u of [0,w]){
  if(g.f!==1)quad('d6b38d',P(u,-1,.19),P(u,1.94,1.96),P(u,1.94,3.64),P(u,-1,1.88));
  const edge=u===0?-1:1;
  for(const v of [-1,1.94]){
   const z=.6*v;
   quad('c9a783',P(u,v,z-.3),P(u+edge*.18,v,z-.3),P(u+edge*.18,v,z+2.49),P(u,v,z+2.49))
  }
 }
 for(let i=start;i<tris.length;i++){
  const t=tris[i];t[0]='Level '+(g.f+Number(t[2][2]+t[3][2]+t[4][2]>=3*.6*h))
 }
}
// Exposed edges of the elevated galleries. The lateral exits at y=39 and y=105..107 remain open.
function landingReturns(g){
 const {x,y,h,w}=g,H=.6*h,start=tris.length;
 if(g.f===1){
  // The mapped stair approaches a void on its east side.
  quad('d6b38d',[96,39,H-1.8],[96,41,H-1.8],[96,41,H+5.4],[96,39,H+5.4]);
 }else if(g.dy===-1){
  const west=x===23,Y=west?42:108,X=west?20:23,W=west?6:7,base=H-.6;
  const Q=(c,...p)=>quad(c,...p.map(([u,v,z])=>[X+u,Y+v,base+z]));
  // The upper return meets the existing canopy three cells behind the stair.
  Q('d6b38d',[0,y+3-Y,6],[0,0,6],[W,0,6],[W,y+3-Y,6]);
  Q('d6b38d',[0,0,0],[W,0,0],[W,0,6],[0,0,6]);
  const end=(u,a,b)=>Q('d6b38d',[u,a-Y,0],[u,b-Y,0],[u,b-Y,6],[u,a-Y,6]);
  end(W,west?40:y+1,Y);
  if(west){end(W,y+1,38);end(x-X,y+1,38)}
  // Shallow blind arcade on the end wall, clear of the last row of route anchors.
  const span=W/3;
  for(let i=0;i<4;i++){
   const u=X+span*i;
   stoneBlock(u-.105,Y-.23,base,u+.105,Y+.01,base+2.62,'c9a783');
   stoneBlock(u-.17,Y-.29,base+2.47,u+.17,Y+.01,base+2.65,'edc891');
   if(i===3)continue;
   const arc=(j,r,v)=>[span*(i+.5)-r*Math.cos(j*Math.PI/16),v,2.63+r*Math.sin(j*Math.PI/16)];
   for(let j=0;j<16;j++){
    const r=span/2-.115;
    Q('c9a783',arc(j,r,-.20),arc(j+1,r,-.20),arc(j+1,r+.18,-.20),arc(j,r+.18,-.20));
    for(const R of [r,r+.18])Q('d6b38d',arc(j,R,-.20),arc(j+1,R,-.20),arc(j+1,R,0),arc(j,R,0))
   }
  }
  stoneBlock(X,Y-.32,base,X+W,Y,base+.24,'c9a783')
 }
 for(let i=start;i<tris.length;i++)tris[i][0]='Walk envelope '+g.f
}
