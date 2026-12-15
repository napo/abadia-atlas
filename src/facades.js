var masonry=false;
const profileNames={lintel:'Portale con architrave',round:'Arco a tutto sesto',segmental:'Arco ribassato',pointed:'Finestra ogivale'};
$('#extent').innerHTML+='<option>Facciate · dettaglio</option>';
$('#openingId').innerHTML=spatial.portals.map(p=>'<option>'+p[0]+' · '+profileNames[p[14]]+' · '+p[6]+' × '+p[7]+'</option>').join('');
function setMasonry(on){
 masonry=on;$('#rich').checked=$('#richUnity').checked=on
}
function openPortal(type){
 if(type)$('#openingId').selectedIndex=spatial.portals.findIndex(p=>p[14]===type);
 setMasonry(true);$('#facades').checked=$('#gwall').checked=true;goExtent(24)
}
function portalDetail(refit){
 const i=$('#openingId').selectedIndex,row=spatial.portals[i];
 const [id,f,k,t,x,y,w,d,s,l,c,h,j,e,style]=row;
 tris=[];coarse=[];doorPins=[];
 if(masonry)stonePortal(row,6.6*f);else portal(spatial.holes[i],6.6*f);
 for(const q of tris)q[0]='Portal '+id;
 $('#openingTools').open=true;$('#quickDoor').hidden=true;$('#separation').hidden=true;
 $('#openingRead').textContent=profileNames[style]+' · '+x+', '+y+' · imposta '+l+' · sommità '+c+' · spessore '+d+' unità';
 $('#gstats').textContent=tris.length+' triangoli';$('#mergeStats').textContent='';
 $('#msg').textContent='Dettaglio isolato · '+(masonry?'Ricostruzione ipotetica':'Geometria di base')+' · Trascina per osservare entrambi i lati';
 if(refit){
  cx=x+(t?d:w)/2;cy=y+(t?w:d)/2;cz=f*6.6+(s+h)/2;
  a=(t?Math.PI/2:0)-.39;b=.16;span=Math.max(w+1.6,(h-s+1.2)*1.3);px=py=0;zoom=1
 }
 render()
}
function stonePortal(row,base){
 const [,f,k,t,x,y,w,d,s,l,c,h,j,e,style]=row;
 const P=(u,v,z)=>[x+(t?v:u),y+(t?u:v),base+z];
 const block=(u,U,v,V,z,Z,col)=>stoneBlock(...P(u,v,z),...P(U,V,Z),col);
 const stone=['cfaa78','eccb93','dcb584','ebc697'];
 const n=k==='door'?1:24,mid=w/2,r=mid-j,rise=c-l;
 // Circular segments through spring and crown. Pointed arcs have mirrored centres.
 function curve(i,v){
  const q=2*i/n-1,off=e*(1-Math.abs(2*v/d-1));
  if(!rise)return P(mid+q*r,v,c);
  let u,z;
  if(e){
   const R=(r*r+rise*rise)/(2*r),angle=Math.acos(1-r/R)*(1-Math.abs(q));
   u=Math.sign(q)*(r-R+R*Math.cos(angle));z=l+R*Math.sin(angle)
  }else{
   const R=(r*r+rise*rise)/(2*rise),angle=q*Math.asin(Math.min(1,r/R));
   u=R*Math.sin(angle);z=c-R+R*Math.cos(angle)
  }
  return P(mid+u*(1-off/r),v,z-off*(z-l)/rise)
 }
 const lift=(p,z)=>[p[0],p[1],p[2]+z];
 const depths=e?[0,d/2,d]:[0,d];
 for(let side of [0,1]){
  const edge=side?w:0,sign=side?-1:1;
  for(let m=1;m<depths.length;m++){
   const A=depths[m-1],B=depths[m];
   const edgeAt=v=>edge+sign*(j+e*(1-Math.abs(2*v/d-1)));
   const u=edgeAt(A),U=edgeAt(B);
   quad('a87852',P(u,A,s),P(U,B,s),P(U,B,l),P(u,A,l));
   quad('a77553',P(edge,A,s),P(edge,B,s),P(edge,B,h),P(edge,A,h));
   quad('bd9565',P(edge,A,s),P(u,A,s),P(U,B,s),P(edge,B,s))
  }
  const u=side?w-j:0;
  block(u,u+j,0,d,l,h,'b06c48');
  for(const face of [0,d]){
   const dir=face?1:-1;
   const band=(a,b,z,Z,dep,col)=>dressedStone&&dep<.06?jambFace(P,a,b,z,Z,face,dir,dep,col):block(a,b,Math.min(face,face+dir*dep),Math.max(face,face+dir*dep),z,Z,col);
   const count=Math.ceil((l-s)/.48);
   for(let i=0;i<count;i++)band(u,u+j,s+i*(l-s)/count,s+(i+1)*(l-s)/count,.055,stone[i%4]);
   band(u-.06,u+j+.06,s,s+.17,.16,'b58a54');
   band(u-.075,u+j+.075,l-.13,l+.025,.18,'f2d5a1');
   if(k==='arch'){
    const a=u+j/2,v=face+dir*.09;
    const rings=dressedStone?[[s+.17,.128],[s+.195,.14],[s+.235,.14],[s+.27,.122],[s+.31,.096],[s+.4,.088],[(s+l)/2,.093],[l-.41,.088],[l-.36,.111],[l-.32,.111],[l-.29,.096],[l-.20,.15],[l-.16,.155],[l-.13,.149]]:[[s+.17,.14],[s+.26,.14],[s+.36,.088],[l-.4,.088],[l-.34,.115],[l-.29,.096],[l-.14,.155],[l-.13,.155]];
    for(let i=1;i<rings.length;i++)for(let m=0;m<10;m++){
     const pt=(b,q)=>P(a+rings[b][1]*Math.cos(q*Math.PI/5),v+rings[b][1]*Math.sin(q*Math.PI/5),rings[b][0]);
     quad((dressedStone?i>=5&&i<=7:i===3)?'e8c694':'c99b66',pt(i-1,m),pt(i-1,m+1),pt(i,m+1),pt(i,m))
    }
   }
  }
 }
 for(let i=0;i<n;i++){
  for(let m=1;m<depths.length;m++){
   const A=depths[m-1],B=depths[m];
   quad('99704c',curve(i,A),curve(i+1,A),curve(i+1,B),curve(i,B))
  }
  for(const v of [0,d]){
   const A=curve(i,v),B=curve(i+1,v);
   const H=p=>[p[0],p[1],base+h];
   const up=q=>.26+(n>1&&Math.abs(q-n/2)<=1?.105:0);
   const U=lift(A,up(i)),V=lift(B,up(i+1));
   quad('b06c48',U,V,H(B),H(A));
   quad(n===1?'dab17e':Math.abs(i+.5-n/2)<1?'ffdfa4':stone[Math.floor(i/2)%4],A,B,V,U)
  }
 }
 quad('deb581',P(j,0,h),P(w-j,0,h),P(w-j,d,h),P(j,d,h));
 if(e){
  block(-.08,w+.08,-.14,d+.14,s-.09,s+.08,'edd09b');
  block(mid-.052,mid+.052,d/2-.07,d/2+.07,s,c-e,'e4bc83');
  block(j+e,w-j-e,d/2-.06,d/2+.06,l-.09,l,'d1a878')
 }
}
function timberLeaf(x,y,dx,dy,z,open,ox,oy){
 const p=(u,v,h)=>[x-ox+.5+dx*u-dy*v,y-oy+.5+dy*u+dx*v,z+h];
 function piece(a,b,c,d,h,H,col){
  const A=p(a,c,h),B=p(b,d,H);
  box(Math.min(A[0],B[0]),Math.min(A[1],B[1]),A[2],Math.max(A[0],B[0]),Math.max(A[1],B[1]),B[2],col)
 }
 for(let i=0;i<9;i++)piece(-.5+i/3,-.5+(i+1)/3,-.105,.105,0,2.42,['8d5130','a9693b','945733'][i%3]);
 for(const h of [.31,1.96]){
  piece(-.5,2.47,-.13,.13,h,h+.12,'434047');
  for(const v of [-1,1])for(let i=0;i<6;i++)piece(-.31+i*.51,-.25+i*.51,v*.13,v*.152,h+.03,h+.09,'ddb873')
 }
 piece(-.15,.15,-.16,.16,0,2.64,'514841');
 piece(1.95,2.13,-.19,.19,1,1.24,open?'287eaa':'c94d36')
}
function locatePortal(){
 const [,f,k,t,x,y,w,d,s,l,c,h]=spatial.portals[$('#openingId').selectedIndex];
 $('#roof').selectedIndex=0;$('#facades').checked=$('#gwall').checked=true;
 goExtent(2+f);
 cx=x+(t?d:w)/2;cy=y+(t?w:d)/2;cz=f*6.6+(s+h)/2;
 a=(t?Math.PI/2:0)-.36;b=.84;span=Math.max(16,w*3);zoom=1;px=py=0;render()
}
function timberView(){
 setMasonry(true);inspectDoor(0);
 const p=doorLines()[0];
 cx=p.x+.5+p.dx;cy=p.y+.5+p.dy;cz=p.z+1.35;
 a=(p.dy?Math.PI/2:0)-.36;b=.39;span=6.9;px=py=0;zoom=1;render()
}
// Fixed clearance for the union of both poses, independent of the current mask.
function leafRecesses(faces){
 const seen=new Set();
 for(const [x,y,d,t] of routing.doors){
  const z=t?1.2:0;
  for(const angle of [d,d+t]){
   const [dx,dy]=[[1,0],[0,-1],[-1,0],[0,1]][(angle+4)%4];
   for(let i=0;i<3;i++){
    const X=x+dx*i,Y=y+dy*i,key=X+256*Y;
    if(seen.has(key)||!faces.get(key)?.[1])continue;
    seen.add(key);
    const cap=faces.get(key)[0],head=z+2.86;
    faces.set(key,[z,0]);
    if(cap>head){
     box(X,Y,head,X+1,Y+1,cap,'b06c48');
     quad('c69c67',[X,Y,head],[X,Y+1,head],[X+1,Y+1,head],[X+1,Y,head])
    }
   }
  }
 }
 return seen
}
