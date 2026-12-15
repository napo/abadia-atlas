// Floor, source screen, object, centre, local ground height and direction towards the reader.
// IDs >= 200 identify proposed bays, independent of source screens.
const furnishingPlan=[
 [1, 200, 'desk', 20.5, 96.5, 2.4, 0, 1],
 [1, 201, 'desk', 24.5, 96.5, 2.4, 0, 1],
 [1, 202, 'desk', 28.5, 96.5, 2.4, 0, 1],
 [1, 203, 'desk', 36.5, 48.5, 2.4, 0, 1],
 [1, 204, 'desk', 40.5, 48.5, 2.4, 0, 1],
 [1, 205, 'desk', 47.5, 48.5, 2.4, 0, 1],
 [1, 206, 'desk', 51.5, 48.5, 2.4, 0, 1],
 [1, 207, 'desk', 55.5, 48.5, 2.4, 0, 1],
 [1, 208, 'desk', 32.5, 49.5, 2.4, 1, 0],
 [1, 209, 'desk', 32.5, 53.5, 2.4, 1, 0],
 [1, 210, 'desk', 32.5, 57.5, 2.4, 1, 0],
 [2, 211, 'shelf', 16.5, 33.5, 2.4, 1, 0],
 [2, 212, 'shelf', 16.5, 37.5, 1.2, 1, 0],
 [2, 213, 'shelf', 16.5, 41.5, 1.2, 1, 0],
 [2, 214, 'shelf', 16.5, 105.5, 1.2, 1, 0],
 [2, 215, 'shelf', 16.5, 109.5, 1.2, 1, 0],
 [2, 216, 'shelf', 21.5, 104.5, 1.2, 0, 1],
 [2, 217, 'shelf', 92.5, 32.5, 2.4, 0, 1],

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
   if(n>=200){
    // Recessed paired lancets. Keep the stone reveal inside the desk footprint.
    const pane=(u,U,z,Z,v,c)=>quad(c,[u,v,z],[U,v,z],[U,v,Z],[u,v,Z]);
    for(const a of [-1,1]){
     B(a*.95,-.23,1.19,.18,.27,2.2,'c9a783');
     B(a*.95,-.23,3.28,.25,.31,.12,'edc891');
     const mid=a*.43;
     for(let j=0;j<12;j++){
      const l=-.42+j*.07,r=l+.07;
      const tip=t=>3.29+.72*Math.sqrt(Math.max(0,1-(.5+Math.abs(t)/.84)**2));
      const L=tip(l),R=tip(r);
      quad('b4d2cd',[mid+l,-.35,1.32],[mid+r,-.35,1.32],[mid+r,-.35,R],[mid+l,-.35,L]);
      quad('edc891',[mid+l,-.18,L],[mid+r,-.18,R],[mid+r,-.18,R+.12],[mid+l,-.18,L+.12]);
      quad('ae895d',[mid+l,-.18,L],[mid+r,-.18,R],[mid+r,-.35,R],[mid+l,-.35,L])
     }
     for(const u of [-.35,.35])pane(mid+u-.03,mid+u+.03,1.32,3.39,-.32,'517ea0');
     for(let j=0;j<5;j++){
      const z=1.36+j*.38;
      for(const sign of [-1,1]){
       const u=mid+sign*.31;
       quad('6b6154',[mid,-.31,z],[u,-.31,z+.19],[u,-.31,z+.21],[mid,-.31,z+.02]);
       quad('6b6154',[mid,-.31,z+.38],[u,-.31,z+.19],[u,-.31,z+.21],[mid,-.31,z+.4])
      }
      quad(j%2?'deb568':'517ea0',[mid,-.3,z+.1],[mid+.09,-.3,z+.19],[mid,-.3,z+.28],[mid-.09,-.3,z+.19])
     }
    }
    B(0,-.24,1.29,.092,.22,2.14,'d6b38d');B(0,-.235,1.22,2.2,.27,.11,'edc891')
   }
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
      if(a<0&&j<5&&i>=4)continue;
      const v=-.235+j*.05;if(j%4===3&&i>4)continue;
      quad(j===0?'aa2822':ink,leaf(l,v,.003),leaf(r,v,.003),leaf(r,v+.011,.003),leaf(l,v+.011,.003))
     }
    }
   }
   // Blue and gold illuminated initial on the verso.
   const pigment=(u,U,v,V,c)=>{
    const point=(s,t)=>page(-.01-.49*s,t,.048+.049*Math.sin(Math.PI*s));
    quad(c,point(u,v),point(U,v),point(U,V),point(u,V))
   };
   for(let j=4;j<7;j++)pigment(j/8,(j+1)/8,-.25,-.013,'244268');
   for(const u of [.55,.78])pigment(u,u+.04,-.23,-.04,'e1b54f');
   for(const v of [-.23,-.15,-.06])pigment(.55,.82,v,v+.016,'e1b54f');
   pigment(.63,.74,-.2,-.165,'aa2822');
   {
    for(let i=0;i<2;i++){
     const v=.12+i*.102;
     const P=(u,j,r)=>[u,v+r*Math.cos(j*Math.PI/6),H+.049+r*Math.sin(j*Math.PI/6)];
     for(let j=0;j<12;j++){
      quad(vellum,P(-1.35,j,.046),P(-.76,j,.046),P(-.76,j+1,.046),P(-1.35,j+1,.046));
      quad('993e2d',P(-1.08,j,.048),P(-1.04,j,.048),P(-1.04,j+1,.048),P(-1.08,j+1,.048))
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
  // Oil lamp in a pierced brass cage.
  turned(0,.1,[[2.625,.17],[2.68,.17],[2.72,.1],[2.8,.12]],brass);
  turned(0,.1,[[2.8,.054],[2.88,.085],[3.1,.008]],'ffef98');
  for(const a of [-1,1])B(a*.16,.1,2.68,.026,.03,.44,brass);
  turned(0,.1,[[3.12,.21],[3.15,.21],[3.28,.042],[3.34,.025]],brass);
  // Cornice, labels and brass fittings on the armaria.
  B(0,0,2.47,2.86,.67,.085,rim);
  B(0,0,2.555,2.84,.71,.07,dark);
  for(const a of [-1,1]){
   B(a*.65,.31,2.33,.46,.022,.126,brass);
   B(a*.65,.328,2.346,.4,.02,.092,ink);
   for(let i=0;i<1+n%4;i++)B(a*.65+(i-n%4/2)*.064,.343,2.36,.018,.012,.064,vellum)
  }
  B(0,-.235,.06,2.64,.065,2.33,dark);
  for(const u of [-1.29,0,1.29])B(u,0,.04,.084,.55,2.35);
  for(let j=0;j<=4;j++)B(0,0,.11+j*.55,2.67,.57,.07,rim);
  B(0,0,2.38,2.77,.61,.09,dark);B(0,0,0,2.75,.61,.13,dark);
  for(let j=0;j<4;j++)for(const a of [-1,1]){
   const z=.18+j*.55;
   if((j+2*a+n)%5===0){
    for(let k=0;k<4;k++){
     const u=a*.63+(k%2-.5)*.49,z0=z+.105+.21*Math.floor(k/2);
     B(u,.015,z0-.09,.43,.39,.18,k%2?vellum:'d9b685');
     for(const side of [-1,1])B(u+.12*side,.02,z0-.094,.027,.41,.19,dark);
     B(u,.22,z0-.037,.08,.028,.074,'9d372b')
    }
   }else if((j+a+3+n)%3===0){
    for(let k=0;k<3;k++)codex(a*.65,.015,z+k*.112,.77-.055*k,.45,covers[(j+k)%6]);
   }else for(let k=0;k<7;k++){
    const u=a*(.155+.159*k),H=.31+.025*((k*7+j*3)%6),v=.19+.02*((k+j)%4);
    B(u,v-.175,z,.142,.35,H,covers[(n+k+j*2+(a+1))%6]);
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
