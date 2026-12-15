// Interpretive church using the two height changes in front of zone 0-015.
let showChurch=true;
const naveBays=[64.5,69.5,74.5,79.5,85.5];
const churchGlass=['b4d2cd','517ea0','9d3e42','deb568','deebe1'];
function setChurch(on){
 showChurch=on;interiorLight.mask=-1;
 $('#walkChurch').checked=$('#modelChurch').checked=on;
 if(tour.open){tour.mesh=null;tour.changed=true;tourPaint()}else globalModel(false)
}
function churchArea(x,y){return showChurch&&x>=128&&x<144&&y>=63&&y<86}
function churchLight(fires,windows){
 for(let i=0;i<4;i++){
  const y=Math.floor((naveBays[i]+naveBays[i+1])/2);
  for(const x of [128,132,139,143])windows.push(x+256*y)
 }
 for(const x of [134,137])fires.push(x+256*63)
}
function churchMesh(covered=true,study=false){
 let mark=tris.length;
 function group(name){
  if(!study)return;
  for(let i=mark;i<tris.length;i++)tris[i][0]=name;
  mark=tris.length
 }
 const stone='d6b38d',trim='edc891',shade='c9a783',oak='945733',dark='6c4a26',gold='d6a652',red='882e32';
 const B=(x,y,z,w,d,h,c)=>box(x-w/2,y-d/2,z,x+w/2,y+d/2,z+h,c);
 const floor=y=>y<67?2.4:y<68?1.8:1.2;
 if(study){
  B(136,76.5,1,16,19,.2,'8bbfb0');B(136,67.5,1.2,16,1,.6,'8bbfb0');
  B(136,65.5,1,16,3,1.4,'8bbfb0');B(136,63.5,1,12,1,1.4,'8bbfb0')
 }
 group("Presbytery and floor");
 // A two-centred lancet. The glass, stone reveals and lead mullions share the same profile.
 function lancet(x,y,axis,side,z,r,h,left,right,foot,head){
  const pt=(a,b,c)=>axis?[x+side*b,y+a,z+c]:[x+a,y+side*b,z+c];
  const high=a=>h+Math.sqrt(Math.max(0,4*r*r-(Math.abs(a)+r)**2));
  // Build the surrounding wall around the profile, leaving an actual opening.
  const panel=(a,b,l,L)=>quad(stone,pt(a,0,l),pt(b,0,l),pt(b,0,L),pt(a,0,L));
  panel(left,-r,foot-z,head-z);panel(r,right,foot-z,head-z);
  panel(-r,r,foot-z,0);
  for(const a of [-r,r])quad(shade,pt(a,0,0),pt(a,.14,0),pt(a,.14,h),pt(a,0,h));
  for(let i=0;i<12;i++){
   const a=r*(i/6-1),b=r*((i+1)/6-1),A=high(a),C=high(b);
   quad(stone,pt(a,0,A),pt(b,0,C),pt(b,0,head-z),pt(a,0,head-z));
   const pane=i===0||i===11?1:i===1||i===10?3:i===5||i===6?1:4;
   quad(churchGlass[pane],pt(a,.032,0),pt(b,.032,0),pt(b,.032,C),pt(a,.032,A));
   quad(trim,pt(a,.15,A),pt(b,.15,C),pt(b,.15,C+.14),pt(a,.15,A+.14));
   quad(shade,pt(a,.02,A),pt(b,.02,C),pt(b,.15,C),pt(a,.15,A))
  }
  for(const sign of [-1,1]){
   const u=sign*r*.48;
   for(let j=0;j<5;j++){
    const v=(j+.5)*h/5;
    for(const [w,H,t,c] of [[.33,.106,.049,'384042'],[.296,.096,.056,churchGlass[j%2?1:2]],[.118,.041,.067,churchGlass[3]]]){
     quad(c,pt(u-w*r,t,v),pt(u,t,v-H*h),pt(u+w*r,t,v),pt(u,t,v+H*h))
    }
   }
  }
  for(const [size,t,c] of [[.32,.05,'384042'],[.28,.06,churchGlass[2]],[.15,.07,churchGlass[3]]]){
   const rose=i=>pt(size*r*Math.cos(i*Math.PI/8),t,h+r*(.66+size*Math.sin(i*Math.PI/8)));
   for(let i=0;i<16;i++)tris.push([0,c,pt(0,t,h+r*.66),rose(i),rose(i+1)])
  }
  for(const a of [-r,0,r]){
   const w=a?.085:.036;
   quad(trim,pt(a-w,.14,0),pt(a+w,.14,0),pt(a+w,.14,a?high(a)+.11:h),pt(a-w,.14,a?high(a)+.11:h))
  }
  for(const t of [0,.5,1])quad(t?dark:trim,pt(-r,.08,t*h),pt(r,.08,t*h),pt(r,.08,t*h+.045),pt(-r,.08,t*h+.045))
 }
 function columnAt(x,y){
  const z=floor(y);
  const rings=[[z,.38],[z+.16,.38],[z+.24,.31],[z+.32,.33],[z+.44,.255],[5.06,.22],[5.12,.28],[5.21,.25],[5.44,.37],[5.52,.38]];
  const p=(j,i)=>[x+rings[j][1]*Math.cos(i*Math.PI/8),y+rings[j][1]*Math.sin(i*Math.PI/8),rings[j][0]];
  for(let j=1;j<rings.length;j++)for(let i=0;i<16;i++)quad(j===5?stone:shade,p(j-1,i),p(j-1,i+1),p(j,i+1),p(j,i));
  B(x,y,5.52,.79,.79,.15,trim)
 }
 for(const x of [132.5,139.5]){
  const side=x<136?1:-1;
  for(const y of naveBays){
   columnAt(x,y);
   if(covered)B(x+side*.22,y,5.65,.23,.35,3.55,trim)
  }
  for(let i=0;i<4;i++){
   const a=naveBays[i],b=naveBays[i+1],m=(a+b)/2,r=(b-a)/2;
   const arc=(j,t,lift=0)=>[x+t,m-r*Math.cos(j*Math.PI/20),5.65+2.15*Math.sin(j*Math.PI/20)+lift];
   for(let j=0;j<20;j++){
    quad(shade,arc(j,-.22),arc(j+1,-.22),arc(j+1,.22),arc(j,.22));
    for(const t of [-.22,.22]){
     const p=arc(j,t,.21),q=arc(j+1,t,.21);
     quad(trim,arc(j,t),arc(j+1,t),q,p);
     if(covered)quad(stone,p,q,[q[0],q[1],8.12],[p[0],p[1],8.12])
    }
   }
   if(covered){
    lancet(x+side*.22,m,1,side,8.35,.58,1.42,-r,r,8.12,12.31);
    lancet(x<136?128:144,m,1,side,3.72,.81,1.92,i===0?-r-.5:-r,i===3?r+.5:r,1.2,8.05)
   }
  }
 }
 group("Nave and arcades");
 if(covered){
  for(const y of [64.5,85.5]){
   for(const x of [128,139.5])quad(stone,[x,y,5.5],[x+4.5,y,5.5],[x+4.5,y,8.07],[x,y,8.07]);
   for(const i of [-1,0,1])lancet(136+1.68*i,y,0,y<70?1:-1,6.34,.68,i?2.7:3.74,i===-1?-1.82:-.84,i===1?1.82:.84,5.5,12.34)
  }
  group("End windows");
  const old=masonry;masonry=true;
  try{
   for(let i=0;i<4;i++)for(const [x,w,h,r] of [[128,4.5,5.65,2.15],[132.5,7,9.2,3.1],[139.5,4.5,5.65,2.15]]){
    const y=naveBays[i];ceilingMesh([0,0,x,y,w,naveBays[i+1]-y,1.2,h,r,.2,'groin'],0,1,16)
   }
  }finally{masonry=old}
  for(const [a,b,z] of [[63,64.5,7.2],[85.5,86,6.2]])quad(stone,[128,a,z],[144,a,z],[144,b,z],[128,b,z])
 }
 group("Groin vaults");
 // Inlaid procession path follows both floor changes.
 for(const [a,b,z] of [[64,67,2.4],[67,68,1.8],[68,86,1.2]]){
  const strip=(x,X,c)=>quad(c,[x,a,z+.012],[X,a,z+.012],[X,b,z+.012],[x,b,z+.012]);
  strip(134.83,137.17,'7c3734');
  for(const x of [134.88,134.99,136.98,137.09])strip(x,x+.03,'cda56c')
 }
 for(const [y,z] of [[67,1.8],[68,1.2]]){
  quad('7c3734',[134.83,y+.009,z],[137.17,y+.009,z],[137.17,y+.009,z+.61],[134.83,y+.009,z+.61])
 }
 // Stalls stand between route lines, facing the processional aisle.
 for(const side of [-1,1])for(const y of [65.5,66.5,67.5,68.5,69.5,70.5]){
  const x=136+side*2.5,z=floor(y);
  B(x,y,z,.70,.80,.13,dark);B(x+side*.28,y,z,.10,.82,1.86,dark);
  B(x+side*.214,y,z+.7,.04,.62,.97,oak);
  for(const a of [-.24,.24])B(x+side*.176,y+a,z+.76,.04,.027,.88,'c58e50');
  for(const H of [.75,1.62])B(x+side*.176,y,z+H,.04,.5,.036,'c58e50');
  B(x,y,z+.46,.67,.78,.105,oak);B(x+side*.14,y,z+1.82,.46,.86,.11,oak);
  for(const a of [-.36,.36]){
   B(x,y+a,z,.6,.078,.81,dark);B(x,y+a,z+.81,.69,.095,.075,oak);
   B(x+side*.19,y+a,z+.85,.08,.08,.97,oak)
  }
 }
 group("Choir");
 // The mensa and reredos stay in the untraversed strip at y=63.
 B(136,63.47,2.4,4.6,.87,.13,shade);
 B(136,63.5,2.53,3.72,.67,.82,stone);B(136,63.5,3.35,4.16,.83,.15,trim);
 B(136,63.909,2.6,2.42,.022,.86,red);
 B(136,63.928,2.71,.075,.016,.65,gold);B(136,63.928,3.09,.45,.016,.071,gold);
 B(136,63.11,3.49,3.08,.12,1.74,dark);
 for(const i of [-1,0,1]){
  B(136+i,63.16,3.58,.91,.05,1.54,i?red:'29445b');
  B(136+i,63.21,3.65,.07,.07,1.35,gold);B(136+i,63.21,4.54,.56,.07,.072,gold)
 }
 for(const x of [134.5,135.5,136.5,137.5])B(x,63.207,3.54,.052,.055,1.72,gold);
 B(136,63.1,5.23,3.27,.2,.11,gold);
 for(const side of [-1,1])for(let i=0;i<3;i++){
  const x=136+side*(1.32+i*.29),h=.44+i*.12;
  B(x,63.66,3.5,.19,.19,.07,gold);B(x,63.66,3.57,.055,.055,h,gold);
  B(x,63.66,3.57+h,.09,.09,.31,'f6d69d');B(x,63.66,3.88+h,.064,.064,.13,'ffef98')
 }
 group("Altar");
}
