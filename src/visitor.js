// The visitor: an original procedural figure (William of Baskerville or Adso of Melk) that walks inside the
// visit and can be followed by four cameras: first person (figure hidden), third person, isometric, top-down.
// The figure is NOT a copy of the 1987 game sprite and NOT the likeness of any actor: proportions, colours and
// props follow the descriptions in Eco's novel (a tall, thin Franciscan; a young Benedictine novice).
// Pure geometry lives in visitorFigure() (no DOM, testable in Node); the rest wires it to the visit.
// The figure moves only because the visit's walker moves: it does not touch the routing graph and it has no goals.

const visitorKinds={
 william:{name:'Guglielmo da Baskerville',height:1.9,robe:0x5e4433,hood:0x573f2f,belt:0xcdbb8e,skin:0xdba684,hair:0x9d9992,shoe:0x3d2e22,iris:0x6f8c3a,
  hem:.34,shoulder:.2,sleeve:.1,head:[.1,.098,.132],nose:.082,tonsure:false,satchel:false,hoodUp:false,beard:true,book:true,browTone:.45,browThick:1.7,lean:.06},
 adso:{name:'Adso da Melk',height:1.64,robe:0x3a332f,hood:0x2f2a27,belt:0x6a5a44,skin:0xe0bfa0,hair:0x76563a,shoe:0x3a2f27,iris:0x5a3d2a,
  hem:.32,shoulder:.2,sleeve:.115,head:[.11,.108,.116],nose:.042,tonsure:true,satchel:true,hoodUp:false,lean:.03}
};
const visitor={kind:'william',style:2,cam:0,heading:0,phase:0,moving:false,last:null,firstPitch:.07,fresh:true};
// [orbit distance, preset pitch] for first person, third person, isometric, top-down.
const visitorOrbit=[[0,0],[3,-.16],[6.8,-.62],[7.5,-1.42]];
// Height above the figure's feet at which the scene is cut away in the high cameras.
const visitorCut=[0,0,1.55,2.3];

// Figure faces: ['Visitor','rrggbb',p,q,r] with p,q,r = [x,y,z,nx,ny,nz] (analytic normals, so both renderers shade the
// round forms smoothly). Local frame: x forward, y left, z up. Pure function: same input, same faces.
const visitorHeads=new Map();
// A loaded model keeps its own shape; only a small stride bob and sway are added so it does not slide.
function visitorModelFigure(model,x,y,z,heading,phase,moving,marker){
 const sw=moving?Math.sin(phase):0,bob=moving?.02*Math.abs(Math.sin(phase)):0,wob=.045*sw,cw=Math.cos(wob),sn=Math.sin(wob);
 const co=Math.cos(heading),si=Math.sin(heading);
 const place=v=>{
  const a=v[0]*cw-v[1]*sn,b=v[0]*sn+v[1]*cw,n0=v[3]*cw-v[4]*sn,n1=v[3]*sn+v[4]*cw;
  return [x+a*co-b*si,y+a*si+b*co,z+v[2]+bob,n0*co-n1*si,n0*si+n1*co,v[5]]
 };
 const out=model.faces.map(([c,p,q,r,uv,tex,tint])=>['VisitorModel',c,place(p),place(q),place(r),uv,tex,tint,model]);
 if(marker)for(let i=0;i<24;i++){
  const a=2*Math.PI*i/24,b=2*Math.PI*(i+1)/24,R=.62,r=.5,at=(t,d)=>[x+Math.cos(t)*d,y+Math.sin(t)*d,z+.035];
  out.push(['Visitor','f0c06a',at(a,R),at(b,R),at(a,r)],['Visitor','f0c06a',at(b,R),at(b,r),at(a,r)])
 }
 return out
}
function mixGrey(c,k){const f=v=>Math.max(0,Math.min(255,Math.round(v*k)));return (f(c>>16)<<16)|(f((c>>8)&255)<<8)|f(c&255)}
function visitorFigure(kind,x,y,z,heading,phase,moving,marker,style=0){
 // style 0: realistic proportions; style 1: "puccioso" (cute): big head, big eyes, rosy cheeks, shorter body.
 const K=visitorKinds[kind]||visitorKinds.william,cute=style===1,s=K.height/1.9*(cute?.82:1),out=[];
 const model=visitorCustom[kind];
 if(model)return visitorModelFigure(model,x,y,z,heading,phase,moving,marker);
 const sw=moving?Math.sin(phase):0,bob=moving?.022*Math.abs(Math.sin(phase)):0;
 const mix=(c,k)=>{const r=Math.min(255,Math.round((c>>16)*k)),g=Math.min(255,Math.round(((c>>8)&255)*k)),b=Math.min(255,Math.round((c&255)*k));return ('00000'+((r<<16)|(g<<8)|b).toString(16)).slice(-6)};
 let count=0,line=true; // line: whether the faces drawn now get an outline (big forms only, not eyes, brows or mouth)
 // Cloth is slightly mottled per face and darker towards the hem; skin and props stay clean.
 const tri=(col,p,q,r,cloth)=>{
  let k=1;
  if(cloth){
   const h=Math.sin(count*12.9898+7.233)*43758.5453;k=1+.09*((h-Math.floor(h))-.5);
   const zm=(p[2]+q[2]+r[2])/3;k*=1-.3*Math.max(0,(.5-zm)/.5)
  }
  count++;out.push(['Visitor',mix(col,k),p,q,r,line])
 };
 const V=(a,b,c)=>[a*s,b*s,c*s+bob*s];
 const unit=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l]};
 const vert=(P,n)=>[P[0],P[1],P[2],n[0],n[1],n[2]];
 // Round tube between two points; fold adds cloth drapery to the radius.
 function tube(A,B,r0,r1,col,n=14,fold=0,cloth=false,phase0=0){
  const ax=B[0]-A[0],ay=B[1]-A[1],az=B[2]-A[2],len=Math.hypot(ax,ay,az)||1,u=[ax/len,ay/len,az/len];
  const t=Math.abs(u[2])<.9?[0,0,1]:[1,0,0];
  let e=[u[1]*t[2]-u[2]*t[1],u[2]*t[0]-u[0]*t[2],u[0]*t[1]-u[1]*t[0]];const el=Math.hypot(...e);e=e.map(v=>v/el);
  const f=[u[1]*e[2]-u[2]*e[1],u[2]*e[0]-u[0]*e[2],u[0]*e[1]-u[1]*e[0]];
  const slope=(r0-r1)/len;
  const at=(P,r,i,w)=>{
   const a=2*Math.PI*i/n,m=1+fold*Math.sin(5*a+phase0+w*1.4)*(r>0?1:0),rr=r*m;
   const d=[Math.cos(a)*e[0]+Math.sin(a)*f[0],Math.cos(a)*e[1]+Math.sin(a)*f[1],Math.cos(a)*e[2]+Math.sin(a)*f[2]];
   return vert([P[0]+rr*d[0],P[1]+rr*d[1],P[2]+rr*d[2]],unit([d[0]+u[0]*slope,d[1]+u[1]*slope,d[2]+u[2]*slope]))
  };
  for(let i=0;i<n;i++){
   const p=at(A,r0,i,0),q=at(A,r0,i+1,0),P=at(B,r1,i,1),Q=at(B,r1,i+1,1);
   tri(col,p,q,P,cloth);tri(col,q,Q,P,cloth)
  }
  // Closed ends: slightly domed caps.
  const cap=(C,r,sign)=>{
   const nn=[sign*u[0],sign*u[1],sign*u[2]];
   for(let i=0;i<n;i++){
    const a=2*Math.PI*i/n,b=2*Math.PI*(i+1)/n,pa=at(C,r,i,sign>0?1:0),pb=at(C,r,i+1,sign>0?1:0);
    if(r>0)tri(col,vert(C,nn),pa,pb,cloth)
   }
  };
  cap(A,r0,-1);cap(B,r1,1)
 }
 // Ellipsoid with analytic normals.
 function ball(c,rx,ry,rz,col,seg=14,rings=9,cloth=false){
  const pt=(i,j)=>{
   const th=Math.PI*i/rings,ph=2*Math.PI*j/seg,d=[Math.sin(th)*Math.cos(ph),Math.sin(th)*Math.sin(ph),Math.cos(th)];
   return vert([c[0]+rx*d[0],c[1]+ry*d[1],c[2]+rz*d[2]],unit([d[0]/rx,d[1]/ry,d[2]/rz]))
  };
  for(let i=0;i<rings;i++)for(let j=0;j<seg;j++){
   const a=pt(i,j),b=pt(i+1,j),d=pt(i,j+1),e=pt(i+1,j+1);
   if(i)tri(col,a,b,d,cloth);
   if(i<rings-1)tri(col,d,b,e,cloth)
  }
 }
 function box(x0,y0,z0,x1,y1,z1,col){
  const c=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]];
  for(const [a,b,d,e] of [[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]){tri(col,c[a],c[b],c[d]);tri(col,c[a],c[d],c[e])}
 }
 const robe=K.robe,hood=K.hood,belt=K.belt,skin=K.skin,hair=K.hair,shoe=K.shoe;
 const lean=moving?K.lean:0,hemX=.05*sw;
 // Habit: flared skirt with drapery, torso, shoulders; the hem swings with the stride.
 tube(V(hemX,0,.09),V(lean*.4,0,.72),K.hem,K.hem*.62,robe,18,.075,true,.4);
 tube(V(lean*.4,0,.72),V(lean,0,1.33),K.hem*.62,K.shoulder,robe,18,.035,true,1.1);
 ball(V(lean,0,1.33),K.shoulder*1.02,K.shoulder*1.28,.1,robe,14,6,true);
 // Rope belt, knot and hanging end.
 tube(V(lean*.6,0,.985),V(lean*.6,0,1.04),K.hem*.62*1.04,K.hem*.62*1.04,belt,18);
 ball(V(lean*.6+.21,.06,1.01),.05,.045,.045,belt,10,6);
 for(const [dy,end] of [[.035,.6],[.09,.52]]){
  tube(V(lean*.6+.215,dy,1.0),V(lean*.6+.23,dy+.01,end),.014,.011,belt,6);
  ball(V(lean*.6+.23,dy+.01,end-.03),.026,.026,.04,belt,8,5)
 }
 // Sandalled feet alternate under the hem.
 for(const side of [-1,1]){
  const f=side*sw*.2,up=moving?.055*Math.max(0,side*Math.cos(phase)):0;
  ball(V(.08+f,side*.1,.047+up),.115*s,.06*s,.045*s,shoe,10,5)
 }
 // Arms: wide sleeves with cuffs; hands come out of them.
 for(const side of [-1,1]){
  const holds=K.book&&side===1,swing=-side*sw*.2,hand=holds?V(.2+lean,.16,.93):V(.03+swing+lean,side*.31,.88+(moving?.02*Math.abs(Math.cos(phase)):0));
  tube(V(lean,side*.21,1.32),hand,K.sleeve*.72,K.sleeve*1.2,robe,12,.07,true,side);
  ball(hand.map((v,i)=>i===2?v-.045*s:v),.045*s,.04*s,.058*s,skin,9,6)
 }
 // Neck, collar cowl, head, face.
 const hk=cute?1.7:1,hx=K.head[0]*hk,hy=K.head[1]*hk,hz=K.head[2]*hk,fz=(cute?1.4:1.52)+hz,hc=V(lean+.02,0,fz);
 tube(V(lean+.01,0,1.38),V(lean+.02,0,fz-hz*.7),.055*s,.05*s,skin,10);
 ball(V(lean-.02,0,1.4),.21,.25,.1,hood,16,7,true);

 // Sculpted head (cached per character and look): an ellipsoid pushed in and out by smooth bumps for nose, brows,
 // cheekbones, chin, lips and eye sockets, with eyes (sclera, iris, pupil, highlight) under eyelids, brows and mouth.
 const headKey=kind+':'+(cute?1:0);
 let local=visitorHeads.get(headKey);
 if(!local){
  const start=out.length,H=[hx*s,hy*s,hz*s];
  const bumps=[];
  const add=(ph,e,w,a)=>{bumps.push([ph,e,w,a*s]);if(ph)bumps.push([-ph,e,w,a*s])};
  add(0,.06,.17,.012);add(0,-.13,.13,K.nose*(cute?.4:.62)*.85);add(.2,-.17,.09,.012*(cute?.7:1));
  add(.34,.27,.22,K.tonsure||cute?.012:.02);add(.43,.14,.15,-.013);
  add(.78,-.07,.3,cute?.026:.015);add(0,-.78,.26,cute?.02:K.tonsure?.026:.034);
  add(0,-.42,.12,.011);add(0,-.53,.12,.012);add(0,-.47,.08,-.008);
  const sphere=(E,ph)=>{
   const ce=Math.cos(E),d=[ce*Math.cos(ph),ce*Math.sin(ph),Math.sin(E)];
   const taper=1-(cute?.07:.17)*Math.pow(Math.max(0,-d[2]),1.3);
   const P=[d[0]*H[0],d[1]*H[1]*taper,d[2]*H[2]];
   for(const [pf,pe,w,amp] of bumps){
    const cd=Math.cos(pe),dot=d[0]*cd*Math.cos(pf)+d[1]*cd*Math.sin(pf)+d[2]*Math.sin(pe);
    const ang=Math.acos(Math.max(-1,Math.min(1,dot))),g=Math.exp(-((ang/w)**2));
    P[0]+=amp*g*d[0];P[1]+=amp*g*d[1];P[2]+=amp*g*d[2]
   }
   return P
  };
  const normalAt=(E,ph)=>{
   const e=.004,A=sphere(E+e,ph),B=sphere(E-e,ph),C=sphere(E,ph+e),D=sphere(E,ph-e);
   const u=[C[0]-D[0],C[1]-D[1],C[2]-D[2]],v=[A[0]-B[0],A[1]-B[1],A[2]-B[2]];
   return unit([u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]])
  };
  // Skin tone follows the face: blush on cheeks, red lips, shadowed sockets, slightly redder nose tip.
  const near=(ph,e,cp,ce,w)=>Math.exp(-(((ph-cp)/w)**2+((e-ce)/w)**2));
  const tone=(E,ph)=>{
   const f=Math.abs(ph)<Math.PI/2?1:0,ap=Math.abs(ph);
   let c=skin;
   if(!f)return mix(c,.97);
   const cheek=near(ap,E,.8,-.16,.34)*(cute?.95:.62),lip=Math.max(near(ap,E,0,-.43,.14),near(ap,E,0,-.53,.13)*.9);
   const socket=near(ap,E,.43,.13,.2)*.16,nose=near(ap,E,0,-.12,.12)*.18;
   const mixc=(c1,c2,t)=>(Math.round((c1>>16)*(1-t)+(c2>>16)*t)<<16)|(Math.round(((c1>>8)&255)*(1-t)+((c2>>8)&255)*t)<<8)|Math.round((c1&255)*(1-t)+(c2&255)*t);
   c=mixc(c,0xe0877a,Math.min(1,cheek+nose));c=mixc(c,0xa4574f,Math.min(.9,lip));
   return mix(c,1-socket+(E>.35?.03:0))
  };
  const NU=40,NV=26;
  for(let i=0;i<NV;i++)for(let j=0;j<NU;j++){
   const E0=-Math.PI/2+Math.PI*i/NV,E1=-Math.PI/2+Math.PI*(i+1)/NV,p0=2*Math.PI*j/NU-Math.PI,p1=2*Math.PI*(j+1)/NU-Math.PI;
   const g=(E,ph)=>vert(sphere(E,ph),normalAt(E,ph));
   const a=g(E0,p0),b2=g(E1,p0),c=g(E0,p1),d=g(E1,p1),col=tone((E0+E1)/2,(p0+p1)/2);
   if(i)tri(parseInt(col,16),a,b2,c);
   if(i<NV-1)tri(parseInt(col,16),c,b2,d)
  }
  // Eyes: sclera, iris, pupil, highlight; the upper eyelid is a skin-coloured cap that covers the top of the eyeball.
  line=false;
  const ek=cute?1.75:1.35,re=.0185*s*ek;
  const iris=K.iris,brow=parseInt(mix(hair,K.browTone||.62),16),bt=K.browThick||1;
  const dirAt=(E,ph)=>[Math.cos(E)*Math.cos(ph),Math.cos(E)*Math.sin(ph),Math.sin(E)];
  const surf=(E,ph)=>sphere(E,ph);
  const part=(c,rx,ry,rz,col,rings,keep)=>{
   // Upper cap of an ellipsoid: only the rings from the pole down to keep (0..1 of the half-turn).
   const seg=12;
   const pt=(i,j)=>{
    const th=Math.PI*i/rings,ph=2*Math.PI*j/seg,d=[Math.sin(th)*Math.cos(ph),Math.sin(th)*Math.sin(ph),Math.cos(th)];
    return vert([c[0]+rx*d[0],c[1]+ry*d[1],c[2]+rz*d[2]],unit([d[0]/rx,d[1]/ry,d[2]/rz]))
   };
   for(let i=0;i<Math.round(rings*keep);i++)for(let j=0;j<seg;j++){
    const a=pt(i,j),b2=pt(i+1,j),d=pt(i,j+1),e=pt(i+1,j+1);
    if(i)tri(col,a,b2,d);tri(col,d,b2,e)
   }
  };
  for(const side of [-1,1]){
   const E=cute?.04:.14,ph=side*(cute?.45:.43),d=dirAt(E,ph),P=surf(E,ph),c=[P[0]-d[0]*re*.45,P[1]-d[1]*re*.45,P[2]-d[2]*re*.45];
   ball(c,re,re*1.05,re*1.08,0xf4efe8,12,8);
   ball([c[0]+d[0]*re*.55,c[1]+d[1]*re*.55,c[2]+d[2]*re*.55],re*.8,re*.84,re*.88,iris,12,8);
   ball([c[0]+d[0]*re*.9,c[1]+d[1]*re*.9,c[2]+d[2]*re*.9],re*.5,re*.52,re*.55,0x0e0a09,10,6);
   ball([c[0]+d[0]*re*1.05+.002*s,c[1]+d[1]*re*1.05-side*.004*s*ek,c[2]+d[2]*re*1.05+re*.34],re*.24,re*.24,re*.24,0xffffff,8,5);
   ball([c[0]+d[0]*re*1.02,c[1]+d[1]*re*1.02+side*.003*s*ek,c[2]+d[2]*re*1.02-re*.3],re*.11,re*.11,re*.11,0xffffff,6,4);
   // Eyelid cap, set a little proud of the eyeball.
   part(c,re*1.1,re*1.12,re*1.14,parseInt(mix(skin,.94),16),10,cute?.3:.34);
   // Brow: a short arched stroke over the eye.
   const pts=[[.16,.30],[.33,.335],[.52,.29]].map(([dp,de])=>{
    const q=surf(de+(cute?.04:0),side*dp),n=dirAt(de,side*dp);return [q[0]+n[0]*.003*s,q[1]+n[1]*.003*s,q[2]+n[2]*.003*s]
   });
   tube(pts[0],pts[1],.0085*s*(cute?1.2:1)*bt,.0085*s*(cute?1.2:1)*bt,brow,6);tube(pts[1],pts[2],.0085*s*(cute?1.2:1)*bt,.006*s*bt,brow,6)
  }
  // Mouth line, smiling in the cute look.
  {
   const sm=cute?.075:.04,pts=[[-.15,-.455+sm],[0,-.475-sm*.5],[.15,-.455+sm]].map(([ph,E])=>{const q=surf(E,ph),n=dirAt(E,ph);return [q[0]+n[0]*.002*s,q[1]+n[1]*.002*s,q[2]+n[2]*.002*s]});
   tube(pts[0],pts[1],.0042*s,.0042*s,0x703c36,6);tube(pts[1],pts[2],.0042*s,.0042*s,0x703c36,6)
  }
  // Ears.
  for(const side of [-1,1]){
   const q=surf(-.02,side*1.5);
   ball([q[0]-.004*s,q[1]+side*.006*s,q[2]],.014*s*(cute?1.4:1),.011*s,.03*s*(cute?1.2:1),mix(skin,.95).length?parseInt(mix(skin,.95),16):skin,8,6)
  }
  line=true;
  local=out.splice(start);visitorHeads.set(headKey,local)
 }
 for(const [label,col,p,q,r,ol] of local){
  const mv=v=>[v[0]+hc[0],v[1]+hc[1],v[2]+hc[2],...v.slice(3)];
  out.push([label,col,mv(p),mv(q),mv(r),ol])
 }
 if(K.hoodUp){
  // Cowl raised around the head, leaving the face open, with a soft peak at the back.
  ball([hc[0]-.8*hx*s,0,hc[2]+.08*hz*s],hx*s*1.62,hy*s*1.52,hz*s*1.28,hood,18,11,true);
  tube([hc[0]-1.4*hx*s,0,hc[2]+hz*s*.9],[hc[0]-2*hx*s,0,hc[2]+hz*s*1.62],.75*hy*s,.1*hy*s,hood,10,.04,true);
  for(const side of [-1,1])ball([hc[0]-.005*s,side*hy*s*.97,hc[2]-.005*s],.032*s,.022*s,.042*s,hair,6,4)
 }else if(K.beard){
  // Hood draped on the shoulders; wavy grey hair around the head and a full grey beard with a moustache.
  ball([hc[0]-.1*s,0,hc[2]-.2*s],.13*s,.2*s,.09*s,hood,12,6,true);
  const gx=hx*s,gy=hy*s,gz=hz*s,grey=hair;
  ball([hc[0]-.24*gx,0,hc[2]+.14*gz],gx*1.04,gy*1.12,gz*.92,grey,16,9,true);
  ball([hc[0]-.9*gx,0,hc[2]-.3*gz],gx*.5,gy*1.0,gz*.85,grey,12,7,true);
  for(const side of [-1,1]){
   ball([hc[0]-.45*gx,side*gy*1.02,hc[2]-.5*gz],gx*.45,gy*.28,gz*.7,grey,10,6,true);
   ball([hc[0]-.05*gx,side*gy*.94,hc[2]-.55*gz],gx*.42,gy*.2,gz*.58,mixGrey(grey,.92),10,6,true);
   ball([hc[0]+.12*gx,side*gy*.5,hc[2]+.62*gz],gx*.42,gy*.32,gz*.2,grey,8,5,true)
  }
  const beard=mixGrey(grey,1.08);
  ball([hc[0]+.5*gx,0,hc[2]-.86*gz],gx*.62,gy*.86,gz*.62,beard,14,8,true);
  ball([hc[0]+.62*gx,0,hc[2]-1.12*gz],gx*.4,gy*.55,gz*.5,beard,12,6,true);
  line=false;
  ball([hc[0]+.93*gx,0,hc[2]-.31*gz],gx*.16,gy*.62,gz*.09,mixGrey(grey,.86),10,5,true);
  line=true
 }else{
  // Hood bunched behind the neck; tonsure: a ring of hair below a bare crown.
  ball([hc[0]-.1*s,0,hc[2]-.11*s],.1*s,.15*s,.075*s,hood,10,6,true);
  for(const side of [-1,1])ball([hc[0]-.012*s,side*hy*s*.99,hc[2]-.01*s],.026*s,.02*s,.036*s,skin,6,4);
  ball([hc[0]-.3*hx*s,0,hc[2]-.2*hz*s],hx*s*.84,hy*s*1.04,hz*s*.62,hair,16,6)
 }
 if(K.book){
  // Large leather-bound book held against the chest, with metal corners and a cross.
  const bx=lean*.5+.2,x0=bx*s,x1=(bx+.07)*s,y0=-.02*s,y1=.32*s,z0=.82*s+bob*s,z1=1.2*s+bob*s;
  box(x0,y0,z0,x1,y1,z1,0x6a4128);
  box(x0-.012*s,y0+.012*s,z0+.012*s,x0,y1-.012*s,z1-.012*s,0xe6dcc2);
  const cx=x1+.004*s,cy=(y0+y1)/2;
  box(cx,cy-.012*s,z0+.1*s,cx+.006*s,cy+.012*s,z1-.07*s,0xc9a24a);
  box(cx,cy-.065*s,z0+.2*s,cx+.006*s,cy+.065*s,z0+.225*s,0xc9a24a);
  for(const [yy,zz] of [[y0,z0],[y1,z0],[y0,z1],[y1,z1]])box(x1,yy-.02*s,zz-.02*s,x1+.008*s,yy+.02*s,zz+.02*s,0xb98f3c)
 }
 if(K.satchel){
  tube(V(lean+.02,-.2,1.31),V(lean+.02,.18,.94),.013,.013,0x4d3a28,6);
  ball(V(0,-.3,.95),.1,.06,.095,0x5a4430,10,6);
  ball(V(.05,-.3,.97),.06,.04,.05,0x4a3724,8,5)
 }
 if(marker){
  // Warm ring on the ground so the figure stays readable from above.
  for(let i=0;i<24;i++){
   const a=2*Math.PI*i/24,b=2*Math.PI*(i+1)/24,R=.62,r=.5;
   const p=[Math.cos(a)*R,Math.sin(a)*R,.035],q=[Math.cos(b)*R,Math.sin(b)*R,.035],pp=[Math.cos(a)*r,Math.sin(a)*r,.035],qq=[Math.cos(b)*r,Math.sin(b)*r,.035];
   tri(0xf0c06a,p,q,pp);tri(0xf0c06a,q,qq,pp)
  }
 }
 // Cartoon outline: every smooth face is repeated slightly pushed out along its normals, nearly black; the renderers draw
 // only its back faces, which leaves a dark contour around the silhouette.
 const body=out.length,thick=(cute?.012:.014)*s;
 for(let i=0;i<body;i++){
  const [label,col,p,q,r,ol]=out[i];
  if(!ol||p.length<6||col==='f0c06a'||label!=='Visitor')continue;
  const push=v=>[v[0]+v[3]*thick,v[1]+v[4]*thick,v[2]+v[5]*thick,v[3],v[4],v[5]];
  out.push(['VisitorLine','1b1210',push(p),push(q),push(r)])
 }
 const co=Math.cos(heading),si=Math.sin(heading);
 const place=v=>{
  const out=[x+v[0]*co-v[1]*si,y+v[0]*si+v[1]*co,z+v[2]];
  if(v.length>5)out.push(v[3]*co-v[4]*si,v[3]*si+v[4]*co,v[5]);
  return out
 };
 return out.map(([label,col,p,q,r])=>[label,col,place(p),place(q),place(r)])
}

function visitorOn(){return visitor.cam>0}
// Camera chosen in the visit: 0 first person, 1 third person, 2 isometric, 3 top-down.
function visitorCamera(n){
 n=Math.max(0,Math.min(3,Math.floor(+n)||0));
 const was=visitor.cam;if(n===was)return;
 if(!was)visitor.firstPitch=tour.pitch;
 visitor.cam=n;visitor.last=null;
 tour.pitch=n?visitorOrbit[n][1]:visitor.firstPitch;
 // Isometric: diagonal azimuth; top-down: grid-aligned.
 if(n===2)tour.yaw=Math.round((tour.yaw-Math.PI/4)/(Math.PI/2))*Math.PI/2+Math.PI/4;
 if(n===3)tour.yaw=Math.round(tour.yaw/(Math.PI/2))*Math.PI/2;
 if(n===1)visitor.heading=tour.yaw;
 const select=$('#visitorCam');if(select&&select.selectedIndex!==n)select.selectedIndex=n;
 tour.mesh=null;
 if(typeof tourPaint==='function'&&tour.open)tourPaint()
}
function visitorStyle(n){
 visitor.style=[0,1,2].includes(+n)?+n:2;
 const select=$('#visitorStyle');if(select&&select.selectedIndex!==visitor.style)select.selectedIndex=visitor.style;
 try{localStorage.setItem('atlas.visitorStyle',String(visitor.style))}catch(e){}
 if(typeof tourPaint==='function'&&tour.open)tourPaint()
}
function visitorWho(kind){
 if(!visitorKinds[kind])return;
 visitor.kind=kind;
 const select=$('#visitorWho');if(select&&select.value!==kind)select.value=kind;
 try{localStorage.setItem('atlas.visitor',kind)}catch(e){}
 if(typeof tourPaint==='function'&&tour.open)tourPaint()
}
// Called by every visit paint with the body (the walker's position). Returns the camera to render with: the body itself
// in first person, otherwise an orbiting camera that also carries the figure's faces.
function visitorEye(body){
 if(!visitor.cam){visitor.last=null;return body}
 const feet=body.z-1.62,last=visitor.last;
 if(last&&last.floor===body.floor&&last.outdoor===!!body.outdoor){
  const dx=body.x-last.x,dy=body.y-last.y,d=Math.hypot(dx,dy);
  if(d>.002&&d<3){
   visitor.moving=true;visitor.phase+=d*2.7;
   visitor.heading=visitorTurn(visitor.heading,Math.atan2(dy,dx),.5)
  }else{
   visitor.moving=false;
   if(visitor.cam===1)visitor.heading=visitorTurn(visitor.heading,tour.yaw,.2)
  }
 }else visitor.moving=false;
 visitor.last={floor:body.floor,x:body.x,y:body.y,outdoor:!!body.outdoor};
 const [far,]=visitorOrbit[visitor.cam];
 let distance=far;
 if(visitor.cam===1&&!body.outdoor)distance=visitorRoom(far);
 const pitch=body.pitch,cp=Math.cos(pitch),sp=Math.sin(pitch),co=Math.cos(tour.yaw),si=Math.sin(tour.yaw);
 const target=[body.x,body.y,feet+(visitor.cam===1?1.45:1.1)];
 const eye=Object.assign({},body,{
  x:target[0]-distance*co*cp,y:target[1]-distance*si*cp,z:target[2]-distance*sp,
  cut:visitor.cam>=2&&!body.outdoor?feet+visitorCut[visitor.cam]:undefined,
  figure:visitorSpriteSet()?visitorSpriteFigure(visitorSpriteSet(),visitor.kind,body.x,body.y,feet,visitor.heading,visitor.phase,visitor.moving,visitor.cam>=2,tour.yaw,body.pitch)
   :visitorFigure(visitor.kind,body.x,body.y,feet,visitor.heading,visitor.phase,visitor.moving,visitor.cam>=2,visitor.style===2?0:visitor.style)
 });
 return eye
}
// ---- Illustrated sprites: the maintainer's character sheets (front / side / back, see assets/characters/README.md) as camera-facing
// billboards, like the sprites of the 1987 game. A sprite is two textured triangles; the Canvas rasteriser and Three.js already know how to
// draw those (texture + alpha cut-out), so there is no separate sprite renderer.
const visitorSprites={};
function visitorSpriteLoad(){
 if(typeof Image==='undefined'||typeof document==='undefined'||typeof visitorSpriteData==='undefined')return;
 for(const kind of Object.keys(visitorSpriteData)){
  if(visitorSprites[kind])continue;
  const set=visitorSprites[kind]={textures:[],sprite:true,ready:false};let done=0;
  ['front','side','back'].forEach((name,i)=>{
   const info=visitorSpriteData[kind][name],img=new Image();
   img.onload=()=>{
    const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
    const g=c.getContext('2d');g.drawImage(img,0,0);
    set.textures[i]={w:c.width,h:c.height,d:g.getImageData(0,0,c.width,c.height).data,canvas:c,alpha:true};
    if(++done===3){set.ready=true;if(typeof tourPaint==='function'&&tour.open)tourPaint()}
   };
   img.src=info.uri
  })
 }
}
// The sprite set to draw now, or null (procedural figure) while the images decode, in Node, or when another look is chosen.
function visitorSpriteSet(){
 if(visitor.style!==2||visitorCustom[visitor.kind])return null;
 visitorSpriteLoad();
 const set=visitorSprites[visitor.kind];
 return set&&set.ready?set:null
}
function visitorSpriteFigure(set,kind,x,y,z,heading,phase,moving,marker,yaw,pitch){
 const H=visitorKinds[kind].height*1.04,cy=Math.cos(yaw),sy=Math.sin(yaw);
 // Which view: compare where the figure faces with where the camera looks (screen right in the Atlas plane is (-sin yaw, cos yaw)).
 const fx=Math.cos(heading),fy=Math.sin(heading),toCamera=-(fx*cy+fy*sy),toRight=-fx*sy+fy*cy;
 const view=toCamera>.8?0:toCamera<-.8?2:1,mirror=view===1&&toRight>0;
 const tex=set.textures[view],w=H*tex.w/tex.h;
 // From above the sprite leans back (like a standing card seen from a tilted camera) instead of collapsing to a line.
 const phi=Math.max(0,Math.min(1,-pitch)),sp=Math.sin(phi),cp=Math.cos(phi);
 const sway=moving?.035*Math.sin(phase):0,bob=moving?.02*Math.abs(Math.sin(phase)):0;
 const Rx=-sy,Ry=cy,Ux=cy*sp,Uy=sy*sp,Uz=cp,n=[-cy,-sy,.35];
 const at=(s,t)=>[x+Rx*w*s+Ux*H*t+Rx*sway*H*t,y+Ry*w*s+Uy*H*t+Ry*sway*H*t,z+bob+Uz*H*t,n[0],n[1],n[2]];
 const BL=at(-.5,0),BR=at(.5,0),TR=at(.5,1),TL=at(-.5,1),tint=[236,232,226];
 const u0=mirror?1:0,u1=mirror?0:1;
 const out=[
  ['VisitorModel','ffffff',BL,BR,TR,[u0,1,u1,1,u1,0],view,tint,set],
  ['VisitorModel','ffffff',BL,TR,TL,[u0,1,u1,0,u0,0],view,tint,set]
 ];
 // Contact shadow (always) and the warm ring that marks the figure from the high cameras.
 const disc=(R,col,lift)=>{for(let i=0;i<12;i++){const a=2*Math.PI*i/12,b=2*Math.PI*(i+1)/12,p=(t,d)=>[x+Math.cos(t)*d,y+Math.sin(t)*d*.8,z+lift];out.push(['Visitor',col,[x,y,z+lift],p(a,R),p(b,R)])}};
 disc(.3,'4a3b32',.012);
 if(marker)for(let i=0;i<24;i++){
  const a=2*Math.PI*i/24,b=2*Math.PI*(i+1)/24,R=.62,r=.5,p=(t,d)=>[x+Math.cos(t)*d,y+Math.sin(t)*d,z+.035];
  out.push(['Visitor','f0c06a',p(a,R),p(b,R),p(a,r)],['Visitor','f0c06a',p(b,R),p(b,r),p(a,r)])
 }
 return out
}
function visitorTurn(from,to,rate){
 const delta=Math.atan2(Math.sin(to-from),Math.cos(to-from));
 return from+Math.sign(delta)*Math.min(Math.abs(delta),rate)
}
// Third person indoors: pull the camera in when the cells behind the figure are blocked.
function visitorRoom(far){
 const co=Math.cos(tour.yaw),si=Math.sin(tour.yaw),dx=-co,dy=-si;
 const sx=Math.abs(dx)>=Math.abs(dy)?Math.sign(dx):0,sy=sx?0:Math.sign(dy);
 let node=tour.node,free=0;
 for(let i=0;i<3;i++){
  const next=walkNext(node,sx,sy);
  if(next===undefined)break;
  node=next;free++
 }
 return Math.min(far,.75+free*.75)
}
function visitorRestore(){
 try{const k=localStorage.getItem('atlas.visitor');if(visitorKinds[k])visitor.kind=k}catch(e){}
 const select=$('#visitorWho');if(select)select.value=visitor.kind;
 try{const v=localStorage.getItem('atlas.visitorStyle');if(['0','1','2'].includes(v))visitor.style=+v}catch(e){}
 const look=$('#visitorStyle');if(look)look.selectedIndex=visitor.style
}
if(typeof $==='function'&&typeof document!=='undefined')visitorRestore();

// ---- Blender round trip: export the figures as GLB, and load a better model made elsewhere -------------------------
// glTF is Y-up and faces +Z; the Atlas figure is Z-up and faces +x: ours=(Zg,Xg,Yg), a proper rotation.
function visitorPack(doc,chunks){
 let total=0;const parts=[];
 const view=(bytes,target)=>{const v=doc.bufferViews.push({buffer:0,byteOffset:total,byteLength:bytes.length,target})-1;parts.push([total,bytes]);total+=(bytes.length+3)&~3;return v};
 for(const c of chunks){
  const array=new Float32Array(c.values),a={bufferView:view(new Uint8Array(array.buffer),34962),componentType:5126,count:array.length/c.size,type:'VEC'+c.size};
  if(c.bounds){a.min=[Infinity,Infinity,Infinity];a.max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<array.length;i++){a.min[i%3]=Math.min(a.min[i%3],array[i]);a.max[i%3]=Math.max(a.max[i%3],array[i])}}
  c.index=doc.accessors.push(a)-1
 }
 return {total,parts}
}
function visitorGLB(kind,style=0){
 const K=visitorKinds[kind]||visitorKinds.william;
 const faces=visitorFigure(kind,0,0,0,0,0,false,false,style).filter(t=>t[0]==='Visitor');
 const pos=[],nor=[],col=[];
 for(const [,key,p,q,r] of faces){
  const c=parseInt(key,16),lin=[16,8,0].map(k=>Math.pow(((c>>k)&255)/255,2.2));
  for(const v of [p,q,r]){pos.push(v[1],v[2],v[0]);nor.push(v[4],v[5],v[3]);col.push(lin[0],lin[1],lin[2],1)}
 }
 const doc={asset:{version:'2.0',generator:'Abadia Atlas · visitor'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0,name:K.name}],
  meshes:[{name:K.name,primitives:[{attributes:{},material:0}]}],
  materials:[{name:'Vertex colour',doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:0,roughnessFactor:.9}}],
  bufferViews:[],accessors:[],buffers:[]};
 const chunks=[{values:pos,size:3,bounds:true},{values:nor,size:3},{values:col,size:4}];
 const {total,parts}=visitorPack(doc,chunks);
 Object.assign(doc.meshes[0].primitives[0].attributes,{POSITION:chunks[0].index,NORMAL:chunks[1].index,COLOR_0:chunks[2].index});
 doc.buffers.push({byteLength:total});
 const json=new TextEncoder().encode(JSON.stringify(doc)),len=(json.length+3)&~3;
 const out=new Uint8Array(28+len+total),dv=new DataView(out.buffer);
 [0x46546c67,2,out.length,len,0x4e4f534a].forEach((v,i)=>dv.setUint32(i*4,v,true));
 out.fill(32,20,20+len);out.set(json,20);dv.setUint32(20+len,total,true);dv.setUint32(24+len,0x004e4942,true);
 for(const [offset,bytes] of parts)out.set(bytes,28+len+offset);
 return out
}
function visitorExport(){
 const a=document.createElement('a'),name=visitorKinds[visitor.kind].name.split(' ')[0];
 a.href=URL.createObjectURL(new Blob([visitorGLB(visitor.kind,visitor.style===2?0:visitor.style)],{type:'model/gltf-binary'}));
 a.download=name+'.glb';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}

// Custom models: kind -> {faces:[[hex,p,q,r]] in the figure frame (feet at z=0, facing +x), triangles}.
const visitorCustom={};
const visitorLimit=40000;
async function visitorParseGLB(buffer,height){
 const dv=new DataView(buffer);
 if(dv.getUint32(0,true)!==0x46546c67)throw Error('Non è un file GLB.');
 let json=null,bin=null;
 for(let o=12;o<dv.byteLength;){
  const n=dv.getUint32(o,true),t=dv.getUint32(o+4,true),body=new Uint8Array(buffer,o+8,n);
  if(t===0x4e4f534a)json=JSON.parse(new TextDecoder().decode(body));else if(t===0x004e4942)bin=body;
  o+=8+((n+3)&~3)
 }
 if(!json||!bin)throw Error('GLB incompleto.');
 const sizes={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16},bytes={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};
 const read=i=>{
  const a=json.accessors[i],v=json.bufferViews[a.bufferView],n=sizes[a.type],w=bytes[a.componentType],stride=v.byteStride||n*w;
  const base=bin.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),d=new DataView(bin.buffer,0,bin.buffer.byteLength),out=new Float32Array(a.count*n);
  const get=[null,null,null,null].map(()=>null);
  for(let k=0;k<a.count;k++)for(let c=0;c<n;c++){
   const at=base+k*stride+c*w;let x;
   switch(a.componentType){case 5126:x=d.getFloat32(at,true);break;case 5125:x=d.getUint32(at,true);break;case 5123:x=d.getUint16(at,true);if(a.normalized)x/=65535;break;case 5121:x=d.getUint8(at);if(a.normalized)x/=255;break;case 5122:x=d.getInt16(at,true);if(a.normalized)x=Math.max(x/32767,-1);break;default:x=d.getInt8(at);if(a.normalized)x=Math.max(x/127,-1)}
   out[k*n+c]=x
  }
  return out
 };
 // Texture colours: sampled at each triangle centroid when the browser can decode the images.
 const images=[];
 if(typeof createImageBitmap==='function'&&typeof document!=='undefined'){
  for(const im of json.images||[]){
   try{
    const v=json.bufferViews[im.bufferView],blob=new Blob([new Uint8Array(bin.buffer,bin.byteOffset+(v.byteOffset||0),v.byteLength)],{type:im.mimeType||'image/png'});
    const bmp=await createImageBitmap(blob),c=document.createElement('canvas'),k=Math.min(1,1024/Math.max(bmp.width,bmp.height));
    c.width=Math.max(1,Math.round(bmp.width*k));c.height=Math.max(1,Math.round(bmp.height*k));
    const g=c.getContext('2d');g.drawImage(bmp,0,0,c.width,c.height);images.push({w:c.width,h:c.height,d:g.getImageData(0,0,c.width,c.height).data,canvas:c})
   }catch(e){images.push(null)}
  }
 }
 const srgb=l=>Math.round(255*Math.pow(Math.max(0,Math.min(1,l)),1/2.2));
 const mul=(m,v)=>[m[0]*v[0]+m[4]*v[1]+m[8]*v[2]+m[12],m[1]*v[0]+m[5]*v[1]+m[9]*v[2]+m[13],m[2]*v[0]+m[6]*v[1]+m[10]*v[2]+m[14]];
 const mulN=(m,v)=>{const x=m[0]*v[0]+m[4]*v[1]+m[8]*v[2],y=m[1]*v[0]+m[5]*v[1]+m[9]*v[2],z=m[2]*v[0]+m[6]*v[1]+m[10]*v[2],l=Math.hypot(x,y,z)||1;return [x/l,y/l,z/l]};
 const matmul=(a,b)=>{const o=new Array(16).fill(0);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)o[j*4+i]+=a[k*4+i]*b[j*4+k];return o};
 const local=n=>{
  if(n.matrix)return n.matrix;
  const [x,y,z,w]=n.rotation||[0,0,0,1],[sx,sy,sz]=n.scale||[1,1,1],[tx,ty,tz]=n.translation||[0,0,0];
  return [(1-2*(y*y+z*z))*sx,(2*(x*y+z*w))*sx,(2*(x*z-y*w))*sx,0,(2*(x*y-z*w))*sy,(1-2*(x*x+z*z))*sy,(2*(y*z+x*w))*sy,0,(2*(x*z+y*w))*sz,(2*(y*z-x*w))*sz,(1-2*(x*x+y*y))*sz,0,tx,ty,tz,1]
 };
 const tris=[];
 const walk=(index,parent)=>{
  const n=json.nodes[index],m=matmul(parent,local(n));
  if(n.mesh!==undefined)for(const prim of json.meshes[n.mesh].primitives){
   if(prim.mode!==undefined&&prim.mode!==4)continue;
   const P=read(prim.attributes.POSITION),N=prim.attributes.NORMAL!==undefined?read(prim.attributes.NORMAL):null;
   const C=prim.attributes.COLOR_0!==undefined?read(prim.attributes.COLOR_0):null,cs=C?C.length/(P.length/3):0;
   const U=prim.attributes.TEXCOORD_0!==undefined?read(prim.attributes.TEXCOORD_0):null;
   const I=prim.indices!==undefined?read(prim.indices):Array.from({length:P.length/3},(_,i)=>i);
   const mat=json.materials?.[prim.material]?.pbrMetallicRoughness||{},f=mat.baseColorFactor||[1,1,1,1];
   const texIndex=mat.baseColorTexture?json.textures[mat.baseColorTexture.index].source:-1,img=texIndex>=0?images[texIndex]:null;
   for(let t=0;t+2<I.length;t+=3){
    const ids=[I[t],I[t+1],I[t+2]],verts=ids.map(i=>{
     const p=mul(m,[P[3*i],P[3*i+1],P[3*i+2]]),nn=N?mulN(m,[N[3*i],N[3*i+1],N[3*i+2]]):null;return {p,n:nn}
    });
    if(!verts[0].n){
     const a=verts[0].p,b=verts[1].p,c=verts[2].p,u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
     const x=u[1]*w[2]-u[2]*w[1],y=u[2]*w[0]-u[0]*w[2],z=u[0]*w[1]-u[1]*w[0],l=Math.hypot(x,y,z)||1;
     for(const v of verts)v.n=[x/l,y/l,z/l]
    }
    let r=f[0],g=f[1],b=f[2];
    if(C){let cr=0,cg=0,cb=0;for(const i of ids){cr+=C[cs*i];cg+=C[cs*i+1];cb+=C[cs*i+2]}r*=cr/3;g*=cg/3;b*=cb/3}
    let R=srgb(r),G=srgb(g),B=srgb(b);
    const tint=[R,G,B];
    if(img&&U){
     const u=(U[2*ids[0]]+U[2*ids[1]]+U[2*ids[2]])/3,v=(U[2*ids[0]+1]+U[2*ids[1]+1]+U[2*ids[2]+1])/3;
     const x=Math.floor(((u%1)+1)%1*img.w),y=Math.floor(((v%1)+1)%1*img.h),at=4*(y*img.w+x);
     R=Math.round(R*img.d[at]/255);G=Math.round(G*img.d[at+1]/255);B=Math.round(B*img.d[at+2]/255)
    }
    tris.push([((R<<16)|(G<<8)|B).toString(16).padStart(6,'0'),verts,img&&U?[U[2*ids[0]],U[2*ids[0]+1],U[2*ids[1]],U[2*ids[1]+1],U[2*ids[2]],U[2*ids[2]+1]]:null,img&&U?texIndex:-1,tint])
   }
   if(tris.length>visitorLimit)throw Error('Il modello ha troppi triangoli (massimo '+visitorLimit+'). Riducilo in Blender con Decimate.')
  }
  for(const c of n.children||[])walk(c,m)
 };
 const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
 for(const n of json.scenes[json.scene||0].nodes)walk(n,identity);
 if(!tris.length)throw Error('Nessuna mesh di triangoli nel file.');
 // Frame: feet on the ground, centred, scaled to the character's height; glTF (X,Y,Z) -> ours (Z,X,Y).
 let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const [,vs] of tris)for(const {p} of vs)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],p[k]);hi[k]=Math.max(hi[k],p[k])}
 const k=height/Math.max(1e-6,hi[1]-lo[1]),cx=(lo[0]+hi[0])/2,cz=(lo[2]+hi[2])/2;
 const faces=tris.map(([col,vs,uv,tex,tint])=>[col,...vs.map(({p,n})=>[(p[2]-cz)*k,(p[0]-cx)*k,(p[1]-lo[1])*k,n[2],n[0],n[1]]),uv,tex,tint]);
 return {faces,triangles:faces.length,height,textures:images}
}
async function visitorSetModel(kind,buffer){
 const model=await visitorParseGLB(buffer,visitorKinds[kind].height*.95);
 visitorCustom[kind]=model;return model
}
function visitorClearModel(kind){delete visitorCustom[kind||visitor.kind];visitorHeads.clear();if(typeof tourPaint==='function'&&tour.open)tourPaint()}
async function visitorModelFile(input){
 const file=input.files&&input.files[0];if(!file)return;
 const note=$('#visitorModelNote');
 try{
  const model=await visitorSetModel(visitor.kind,await file.arrayBuffer());
  if(note)note.textContent=file.name+' · '+model.triangles+' triangoli';
  if(typeof tourPaint==='function'&&tour.open)tourPaint()
 }catch(e){if(note)note.textContent=String(e.message||e);else throw e}
 input.value=''
}
// On a web server, models placed in assets/characters/<kind>.glb are picked up automatically (see its README).
async function visitorAutoload(){
 if(typeof location==='undefined'||!/^https?:/.test(location.protocol)||typeof fetch!=='function')return;
 for(const kind of Object.keys(visitorKinds)){
  try{
   const r=await fetch('assets/characters/'+kind+'.glb');
   if(r.ok)await visitorSetModel(kind,await r.arrayBuffer())
  }catch(e){}
 }
}
if(typeof navigator!=='undefined'&&!navigator.webdriver)visitorAutoload();
