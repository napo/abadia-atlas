// Floor, source screen, object, centre, local ground height and direction towards the reader.
const furnishingPlan=[
 [1,64,'desk',66,97,0,0,1],
 [1,76,'desk',64,93.48,4.8,0,-1],
 [1,75,'desk',69.49,73,1.2,-1,0],
 [1,76,'desk',69.49,77,1.2,-1,0],
 [1,77,'desk',70.46,101,2.4,1,0],
 [1,78,'desk',79.54,101,2.4,-1,0],
 [1,67,'desk',32.46,64,4.8,1,0],
 [1,77,'bench',72.45,98.46,2.4,0,1],
 [2,115,'shelf',16.43,99.37,1.2,1,0],
 [2,115,'shelf',18.96,101.57,1.2,0,-1],
 [0,61,'bed',98,84.46,2.4,0,1],
 [0,13,'bed',88.46,62,2.4,1,0],
 [0,62,'bed',164,22.46,2.4,0,1]
];
let furnished=true;
function setFurniture(on){
 furnished=on;
 $('#modelFurn').checked=$('#walkFurn').checked=on;
 if(on)$('#gprops').checked=true;
 if(tour.open){tour.changed=true;tour.mesh=null;tourPaint()}else globalModel(false)
}
function renderFurniture(row,base){
 const [f,n,kind,x,y,h,dx,dy]=row,begin=tris.length;
 const oak='945733',dark='6c4a26',rim='a9693b',brass='d6a652',ink='482b24',vellum='f4dfa5';
 const covers=['71292a','28504c','894326','4b3027','384559','85372f'];
 const B=(u,v,z,w,d,H,c=oak)=>box(u-w/2,v-d/2,z,u+w/2,v+d/2,z+H,c);
 function turned(u,v,rings,col){
  const pt=(i,j)=>[u+rings[j][1]*Math.cos(i*Math.PI/6),v+rings[j][1]*Math.sin(i*Math.PI/6),rings[j][0]];
  for(let j=1;j<rings.length;j++)for(let i=0;i<12;i++)
   quad(col,pt(i,j-1),pt(i+1,j-1),pt(i+1,j),pt(i,j))
 }
 function candle(u,v,z){
  turned(u,v,[[z,.13],[z+.035,.13],[z+.08,.06],[z+.13,.035],[z+.33,.032],[z+.38,.108],[z+.405,.105],[z+.405,.046]],brass);
  B(u,v,z+.4,.077,.077,.21,'f9d890');
  turned(u,v,[[z+.61,.006],[z+.66,.033],[z+.745,.001]],'ffef98')
 }
 function codex(u,v,z,w,d,c){
  B(u,v,z,w,d,.022,c);B(u,v,z+.022,w-.025,d-.024,.068,vellum);
  B(u,v,z+.09,w,d,.022,c);B(u,v+d/2-.012,z,w,.03,.11,c);
  for(const a of [-1,1])B(u+a*w*.31,v+d/2,z+.006,.019,.016,.102,brass)
 }
 if(kind==='desk'||kind==='bench'){
  const desk=kind==='desk',w=desk?2.84:1.85,d=desk?.75:.39,H=desk?.93:.48;
  for(const a of [-1,1]){
   const u=a*(w/2-.19);
   B(u,0,0,.18,d,.09,dark);B(u,0,.09,.13,d*.58,H-.16);B(u,0,H-.12,.2,d,.09,rim)
  }
  B(0,0,.19,w-.2,.09,.11,dark);B(0,0,H-.08,w,d,.08);
  if(desk){
   // Sloped lectern, raised spine, two curved leaves and rubricated lines.
   const page=(u,v,t)=>[u,v,H+.225-.48*v+t];
   const patch=(u,U,v,V,t,c)=>quad(c,page(u,v,t),page(U,v,t),page(U,V,t),page(u,V,t));
   patch(-.62,.62,-.34,.34,0,dark);
   for(const a of [-1,1]){
    const u=a*.58;
    quad(oak,[u,-.33,H],[u,.33,H],page(u,.33,0),page(u,-.33,0));
    const leaf=(s,v,t)=>page(a*(.01+.49*s),v,.04+.049*Math.sin(Math.PI*s)+t);
    for(let i=0;i<8;i++){
     const l=i/8,r=(i+1)/8;
     quad(vellum,leaf(l,-.29,0),leaf(r,-.29,0),leaf(r,.29,0),leaf(l,.29,0));
     quad('c19758',leaf(l,.29,0),leaf(r,.29,0),leaf(r,.29,-.036),leaf(l,.29,-.036));
     if(i>0&&i<7)for(let j=0;j<10;j++){
      const v=-.235+j*.05;if(j%4===3&&i>4)continue;
      quad(j===0?'aa2822':ink,leaf(l,v,.003),leaf(r,v,.003),leaf(r,v+.011,.003),leaf(l,v+.011,.003))
     }
    }
   }
   B(0,.34,H+.043,1.26,.05,.077,rim);
   candle(-1.12,-.12,H);
   codex(.97,-.08,H,.54,.38,covers[n%6]);codex(.91,-.06,H+.112,.48,.34,covers[(n+1)%6]);
   turned(.74,.245,[[H,.078],[H+.105,.086],[H+.14,.042],[H+.17,.045]],'202226');
   quad('e5d6ad',[.74,.245,H+.16],[.85,.24,H+.48],[.96,.24,H+.65],[.93,.245,H+.45])
  }
 }else if(kind==='shelf'){
  B(0,-.235,.06,2.64,.065,2.33,dark);
  for(const u of [-1.29,0,1.29])B(u,0,.04,.084,.55,2.35);
  for(let j=0;j<=4;j++)B(0,0,.11+j*.55,2.67,.57,.07,rim);
  B(0,0,2.38,2.77,.61,.09,dark);B(0,0,0,2.75,.61,.13,dark);
  for(let j=0;j<4;j++)for(const a of [-1,1]){
   const z=.18+j*.55;
   if((j+a+3)%3===0){
    for(let k=0;k<3;k++)codex(a*.65,.015,z+k*.112,.77-.055*k,.45,covers[(j+k)%6]);
   }else for(let k=0;k<7;k++){
    const u=a*(.155+.159*k),H=.31+.025*((k*7+j*3)%6),v=.19+.02*((k+j)%4);
    B(u,v-.175,z,.142,.35,H,covers[(k+j*2+(a+1))%6]);
    for(const t of [.18,.8])B(u,v,z+t*H,.145,.018,.018,brass);
    if(k%3===0)B(u,v,z+.4*H,.095,.019,.068,vellum)
   }
  }
 }else{
  for(const a of [-1,1])for(const b of [-1,1])B(a*1.1,b*.33,0,.087,.087,a<0?.93:.57,dark);
  B(-1.1,0,.26,.08,.72,.57);B(0,0,.19,2.22,.73,.14);
  B(0,0,.33,2.1,.69,.15,'dcc89c');B(-.81,0,.48,.37,.57,.115,'f1dfb6');
  B(.32,0,.48,1.42,.74,.06,'486b67');
  for(const a of [-1,1])B(.32,a*.37,.24,1.42,.034,.3,'395952');
  for(const u of [-.32,-.24,.88])B(u,0,.54,.032,.74,.009,'cda56c')
 }
 for(const p of new Set(tris.slice(begin).flatMap(t=>t.slice(2)))){
  const [u,v]=p;p[0]=x+dy*u+dx*v;p[1]=y-dx*u+dy*v;p[2]+=base+h
 }
}
