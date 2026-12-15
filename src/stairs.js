// Bundle adjacent lanes. Local u spans the stair, v increases uphill.
let stoneStairs=true;
function changeStairs(on){
 stoneStairs=on;$('#modelStairs').checked=$('#walkStairs').checked=on;
 if(tour.open){tour.mesh=null;tour.changed=true;tourPaint()}else globalModel(false)
}
function flights(){
 const groups=[];
 for(const [f,x,y,dx,dy,,,h] of spatial.stairs){
  const u=dx?y:x;
  let g=groups.find(g=>g.f===f&&g.dx===dx&&g.dy===dy&&g.h===h&&(dx?g.x===x:g.y===y)&&u>=g.u-1&&u<=g.u+g.w);
  if(!g){groups.push({f,x,y,dx,dy,h,u,w:1});continue}
  g.u=Math.min(g.u,u);g.w++;if(dx)g.y=g.u;else g.x=g.u
 }
 return groups
}
function stairCuts(f,faces,visible){
 for(const g of flights()){
  if((f!==g.f&&f!==g.f+1)||!visible(g.x,g.y))continue;
  for(let i=0;i<g.w;i++)for(let k=0;k<=2;k++){
   const X=g.x+g.dx*k+(g.dy?i:0),Y=g.y+g.dy*k+(g.dx?i:0);
   if(k===2&&f===g.f)continue;
   faces.delete(X+256*Y)
  }
 }
}
function buildFlight(g,offset=0,arch=true){
 const {x,y,dx,dy,w,h}=g,H=.6*h+offset;
 const P=(u,v,z)=>[x+dx*v+(dy?u:0),y+dy*v+(dx?u:0),H+z];
 const Q=(c,...pts)=>quad(c,...pts.map(p=>P(...p)));
 const block=(u,U,v,V,z,Z,c)=>{
  const a=P(u,v,z),b=P(U,V,Z);
  stoneBlock(Math.min(a[0],b[0]),Math.min(a[1],b[1]),a[2],Math.max(a[0],b[0]),Math.max(a[1],b[1]),b[2],c)
 };
 // Each third riser matches one original route height. The worn lip is a shallow bevel.
 for(let i=0;i<9;i++){
  const a=-1+i/3,b=-1+(i+1)/3,z=(i-2)*.2;
  for(let j=0;j<2*w;j++){
   const u=j/2,U=u+.5;
   const lip=t=>z-.014-.017*Math.sin(Math.PI*t/w)**2;
   Q('c9a783',[u,a,z-.20],[U,a,z-.20],[U,a,lip(U)],[u,a,lip(u)]);
   Q('edc891',[u,a,lip(u)],[U,a,lip(U)],[U,a+.047,z],[u,a+.047,z]);
   Q('d6b38d',[u,a+.047,z],[U,a+.047,z],[U,b,z],[u,b,z])
  }
  for(const u of [0,w])Q('a87852',[u,a,.6*a-.24],[u,b,.6*b-.24],[u,b,z],[u,a,z])
 }
 Q('c9a783',[0,-1,-.84],[w,-1,-.84],[w,2,.96],[0,2,.96]);
 for(const v of [-1,2])Q('a87852',[0,v,.6*v-.24],[w,v,.6*v-.24],[w,v,.6*v],[0,v,.6*v]);
 for(const v of [-1.6,2]){
  const z=v<0?-.6:1.2;
  Q('d6b38d',[0,v,z+.009],[w,v,z+.009],[w,v+.6,z+.009],[0,v+.6,z+.009]);
  if(v>0)Q('a87852',[0,v,z-.15],[w,v,z-.15],[w,v+.6,z-.15],[0,v+.6,z-.15])
 }
 for(const u of [0,w-.16]){
  const U=u+.16;
  for(const t of [u,U])Q('c9a783',[t,-1,-.61],[t,1.94,1.14],[t,1.94,1.99],[t,-1,.23]);
  for(const t of [u-.025,U+.025])Q('a87852',[t,-1,.23],[t,1.94,1.99],[t,1.94,2.1],[t,-1,.34]);
  Q('edc891',[u-.025,-1,.34],[U+.025,-1,.34],[U+.025,1.94,2.1],[u-.025,1.94,2.1]);
  for(const v of [-.89,1.83]){
   const z=.6*v;
   block(u-.035,U+.035,v-.12,v+.12,z-.19,z+1,'c9a783');
   block(u-.066,U+.066,v-.145,v+.145,z+1,z+1.095,'edc891')
  }
 }
 if(!arch)return;
 // Inclined barrel vault between the two spring lines.
 const arc=(i,v,r)=>{const a=Math.PI*i/20;return [w/2-(w/2+r)*Math.cos(a),v,2.48+.6*v+(.29*w+r)*Math.sin(a)]};
 for(let i=0;i<20;i++){
  const j=i+1;
  Q('d6b38d',arc(i,-1,0),arc(j,-1,0),arc(j,1.94,0),arc(i,1.94,0));
  Q('c9a783',arc(i,-1,.13),arc(j,-1,.13),arc(j,1.94,.13),arc(i,1.94,.13));
  for(const v of [-1,1.94])Q('edc891',arc(i,v,0),arc(j,v,0),arc(j,v,.13),arc(i,v,.13))
 }
 // Recessed stone spandrels screen the open sides of the narrow library stair.
 if(g.f===1)for(const u of [0,w]){
  Q('c9a783',[u,-1,.19],[u,1.94,1.96],[u,1.94,3.64],[u,-1,1.88])
 }
 for(const u of [0,w-.14]){
  for(const v of [-.89,1.83])block(u,u+.14,v-.09,v+.09,.6*v+1.08,.6*v+2.49,'d6b38d');
  for(const t of [u,u+.14])Q('edc891',[t,-1,1.77],[t,1.94,3.54],[t,1.94,3.68],[t,-1,1.91]);
  Q('c9a783',[u,-1,1.77],[u+.14,-1,1.77],[u+.14,1.94,3.54],[u,1.94,3.54])
 }
}
// Look through the stairwell into the next level. Limit the preview to the far side of the landing.
function stairOutlook(f){
 const start=tris.length;
 for(const g of flights()){
  if(f!==g.f)continue;
  const {x,y,dx,dy,w,h}=g;
  const upper=f+1,datum=h*.6,top=datum+5.4;
  const floors=new Map(spatial.floors[upper].map(([a,b,z])=>[a+256*b,6.6*upper+.6*z]));
  const walls=new Map(spatial.facades[upper].map(([a,b,z])=>[a+256*b,6.6*upper+z]));
  const P=(u,v,z)=>[x+dx*v+(dy?u:0),y+dy*v+(dx?u:0),z];
  const key=(u,v)=>{const [a,b]=P(u+.5,v+.5,0);return Math.floor(a)+256*Math.floor(b)};
  const height=(u,v)=>walls.get(key(u,v))??floors.get(key(u,v));
  for(let v=2;v<15;v++)for(let u=-9;u<w+9;u++){
   const z=height(u,v);
   if(z===undefined)continue;
   if(v>4||u<0||u>=w)quad('8bbfb0',P(u,v,z),P(u+1,v,z),P(u+1,v+1,z),P(u,v+1,z));
   const H=Math.max(top,z+3.8);
   quad('d6b38d',P(u,v,H),P(u,v+1,H),P(u+1,v+1,H),P(u+1,v,H));
   for(const [a,b] of [[0,1],[1,0],[-1,0],[0,-1]]){
    if(v===2&&b<0)continue;
    const Z=height(u+a,v+b),i=u+Number(a===1),j=v+Number(b===1);
    const edge=(l,r,c)=>quad(c,P(i,j,l),P(i+Math.abs(b),j+Math.abs(a),l),P(i+Math.abs(b),j+Math.abs(a),r),P(i,j,r));
    if(Z===undefined)edge(z,H,'b06c48');
    else{
     if(Z<z)edge(Z,z,'c9a783');
     if(Math.max(top,Z+3.8)<H)edge(Math.max(top,Z+3.8),H,'d6b38d')
    }
   }
  }
 }
 for(let i=start;i<tris.length;i++)tris[i][0]='Walk envelope '+(f+1)
}
