// Plan hypotheses [zone, x, y, width, depth, floor]. The central void has no route anchors.
const courts=[[0,48,64,16,16,1.2],[4,128,16,16,16,1.2],[8,98,52,22,12,1.2],[9,181,36,9,12,0],[10,70,112,12,10,0],[11,48,98,10,20,1.2],[12,192,34,16,14,0]];
let showCourts=true;
function setCourts(on){
 showCourts=on;
 $('#walkCourt').checked=$('#modelCourt').checked=on;
 interiorLight.mask=-1;
 if(tour.open){tour.mesh=null;tour.changed=true;tourPaint()}else globalModel(false)
}
function courtEdge(x,y,dx,dy){
 return showCourts&&((dx&&(y===64||y===80)&&x>=48&&x<64)||(dy&&(x===48||x===64)&&y>=64&&y<80))
}
function courtCeiling(x,y,w,d,h,col){
 const cuts=courts.slice(1).filter(([,a,b,W,D])=>x<a+W&&x+w>a&&y<b+D&&y+d>b);
 if(!cuts.length)return false;
 const xs=[x,x+w],ys=[y,y+d];
 for(const [,a,b,W,D] of cuts){
  for(const u of [a,a+W])if(u>x&&u<x+w)xs.push(u);
  for(const v of [b,b+D])if(v>y&&v<y+d)ys.push(v)
 }
 xs.sort((a,b)=>a-b);ys.sort((a,b)=>a-b);
 for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++){
  const a=xs[i-1],A=xs[i],b=ys[j-1],B=ys[j];
  if(a===A||b===B)continue;
  if(!cuts.some(([,u,v,W,D])=>a>=u&&a<u+W&&b>=v&&b<v+D))quad(col,[a,b,h],[a,B,h],[A,B,h],[A,b,h])
 }
 return true
}
function courtLight(floor,cover){
 for(const [id,x,y,w,d] of courts)for(let i=0;i<w;i++)for(let j=0;j<d;j++){
  const k=x+i+256*(y+j);floor[k]=1;
  cover[k]=Number(id?j<3:i<2||j<2||i>=w-2||j>=d-2)
 }
}
function drawCourt([id,x,y,w,d,z]){
 let seed=1801+id;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const B=(u,v,h,W,D,H,c)=>box(u-W/2,v-D/2,z+h,u+W/2,v+D/2,z+h+H,c);
 const cap='edc891',rock='d6b38d',tan='c9a783',oak='945733';
 function lathe(u,v,profile,c,n=12){
  const pt=(i,[h,r])=>[u+r*Math.cos(i*2*Math.PI/n),v+r*Math.sin(i*2*Math.PI/n),z+h];
  for(let j=1;j<profile.length;j++)for(let i=0;i<n;i++)quad(c,pt(i,profile[j-1]),pt(i+1,profile[j-1]),pt(i+1,profile[j]),pt(i,profile[j]))
 }
 function tree(u,v,H,R){
  lathe(u,v,[[0,.07],[H*.5,.044]],oak,7);
  // Narrow, uneven crown with overlapping spray clusters.
  const rings=[.21,.69,.86,.92,.84,.75,.66,.54,.39,.19,.015].map((r,k)=>
   Array.from({length:11},(_,i)=>{
    const a=2*Math.PI*i/11+.13*k,d=R*r*(.945+.11*rand());
    return [u+d*Math.cos(a),v+d*Math.sin(a),z+H*(.13+.086*k+.014*rand())]
   }));
  for(let j=1;j<rings.length;j++)for(let i=0;i<11;i++){
   const k=(i+1)%11;
   quad(['36573b','395c3d','3d603e','355637'][Math.floor(rand()*4)],rings[j-1][i],rings[j-1][k],rings[j][k],rings[j][i])
  }
 }
 function herbs(u,v,r){
  for(let i=0;i<24;i++){
   const a=rand()*6.28,h=.16+rand()*.28,s=r*(.4+rand()*.6);
   const P=(m,t)=>[u+Math.cos(a)*s*t+Math.sin(a)*m,v+Math.sin(a)*s*t-Math.cos(a)*m,z+.15+h*t];
   tris.push([0,['687c39','809047','486836','a59d52'][i%4],P(-.055,0),P(.055,0),P(0,1)])
  }
 }
 function well(u,v,r){
  const a=r/.86;
  lathe(u,v,[[0,r],[.11*a,r],[.15*a,r*.88],[.76*a,r*.88],[.8*a,r],[.95*a,r],[.95*a,.7*r],[.18*a,.7*r]],tan,20);
  lathe(u,v,[[.2*a,.7*r],[.2*a,0]],'32686a',20);
  for(const sign of [-1,1])B(u+sign*r*.88,v,.88*a,.12*a,.14*a,1.47*a,oak);
  B(u,v,2.25*a,2.2*r,.2*a,.16*a,oak);
  B(u,v,.24*a,.028,.028,2.04*a,'af9258');
  lathe(u,v,[[1.10*a,.14*a],[1.38*a,.19*a],[1.39*a,.15*a]],oak)
 }
 function arcade(X,Y,ax,ay,L,N,depth,central){
  const p=(u,v,h)=>[X+ax*u-ay*v,Y+ay*u+ax*v,z+h];
  const q=(c,...a)=>quad(c,...a.map(b=>p(...b)));
  const span=L/N,base=2.24,top=base+span*.5+.35;
  for(let i=0;i<=N;i++){
   const [u,v]=p(Math.round(i*span),0,0);
   if(!central||i<N){
    B(u,v,0,.49,.49,.17,tan);
    lathe(u,v,[[.17,.23],[.23,.23],[.31,.158],[base-.34,.128],[base-.29,.17],[base-.23,.145],[base-.10,.234]],rock);
    B(u,v,base-.12,.50,.50,.15,cap)
   }
   if(!i)continue;
   const left=Math.round(span*(i-1)),right=Math.round(span*i),mid=(left+right)/2,r=(right-left)/2-.155;
   const arc=(j,t,b)=>[mid-(r+b)*Math.cos(Math.PI*j/16),t,base+(r+b)*Math.sin(Math.PI*j/16)];
   for(let j=0;j<16;j++){
    const k=j+1;
    q(tan,arc(j,-.155,0),arc(k,-.155,0),arc(k,.155,0),arc(j,.155,0));
    for(const t of [-.155,.155]){
     const A=arc(j,t,.15),C=arc(k,t,.15);
     q(j%4===0?cap:rock,arc(j,t,0),arc(k,t,0),C,A);
     q(tan,A,C,[C[0],t,top],[A[0],t,top])
    }
   }
   const a=left,b=right;
   q(oak,[a,.24,top],[b,.24,top],[b,-depth,top+.38],[a,-depth,top+.38]);
   q('934d38',[a,.31,top+.13],[b,.31,top+.13],[b,-depth,top+.51],[a,-depth,top+.51]);
   q('78452f',[a,.31,top],[b,.31,top],[b,.31,top+.14],[a,.31,top+.14]);
   q('c9a783',[a,-depth,top+.37],[b,-depth,top+.37],[b,-depth,5],[a,-depth,5]);
   for(const e of [a,a+.09])q('78452f',[e,.26,top-.12],[e,.26,top],[e,-depth,top+.38],[e,-depth,top+.26])
  }
 }
 if(!id){
  B(56,72,-.16,16,16,.16,'8bbfb0');
  for(const [u,v,a,b] of [[50,66,1,0],[62,66,0,1],[62,78,-1,0],[50,78,0,-1]])arcade(u,v,a,b,12,4,2,true);
  for(const u of [53,59])for(const v of [69,75]){
   B(u,v,0,3.98,3.98,.14,tan);B(u,v,.14,3.68,3.68,.03,'667644');
   tree(u,v,3.25+rand()*.65,.62);
   for(let i=0;i<41;i++)herbs(u+rand()*3.14-1.57,v+rand()*3.14-1.57,.26)
  }
  // Continuous terracotta hip strips at the corners of the cloister roof.
  for(const a of [-1,1])for(const b of [-1,1]){
   const u=56+a*6,v=72+b*6;
   const C=(i,j)=>[u+a*i,v+b*j,z+4.22+.19*Math.max(i,j)];
   quad('934d38',C(0,0),C(2,0),C(2,2),C(0,2))
  }
  well(56,72,.86)
 }else{
  arcade(x+.5,y+2.5,1,0,w-1,({4:5,8:7,9:2,10:3,11:3,12:5})[id],2.5,false);
  for(const u of [x+1.5,x+w-1.5])for(const v of [y+d-1.5,y+4.5]){
   B(u,v,0,.63,.63,.16,tan);herbs(u,v,.29);tree(u,v,2+rand(),.32)
  }
  if(id===4||id===12)well(x+Math.floor(w/2)+.5,y+Math.floor(d/2)+.5,.37)
 }
}
