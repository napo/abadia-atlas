// Original broad-nib ductus. Coordinates run from cap line 0 to baseline 10.
// Each digit pair is a point. A space lifts the pen. The colon encodes 10.
const bookHands={
 A:[10,'0933547989 546779 2767 132354'],
 F:[9,'0321417182 31382819 155564 6163'],
 I:[6,'01124151 313819 193959'],
 L:[9,'03214161 31382819 1939688977 1252'],
 M:[11,'0918272142444849 3443636569 6573919599:8'],
 N:[10,'0918292142658899 7180818989 1131'],
 P:[9,'0928332131517284755636 272119 0939'],
 S:[9,'82714122132456677859391807 1234557678 2464'],
 U:[10,'0211222718396887 7181889979 8190'],
 V:[10,'021122273859788581 719180'],
 a:[7,'1323445869 44535869 45162728394858'],
 b:[7,'102128394858544324 0121'],
 c:[6,'53331418294859'],
 e:[6,'165443331418294859'],
 f:[5,'2922314051 0444 292:'],
 g:[7,'533314172838475443 54594:2;1:'],
 i:[3,'03141829 1110'],
 l:[3,'01101829'],
 m:[10,'031419 14334449 4473747989'],
 n:[7,'031419 1433545869'],
 o:[7,'331418394958544333'],
 p:[7,'03141: 143354584919'],
 r:[5,'031419 143344'],
 s:[6,'534333141526475859391809 153647 1534'],
 t:[5,'2114182948 0343'],
 u:[7,'0314182948 43545869'],
 x:[7,'031425485969 5344230919'],
 ' ':[3,'']
};
function writeRubric(title,W,paint,mural=false){
 const text=title[0]+title.slice(1).toLowerCase().replace(' africae',' Africae');
 const advance=c=>bookHands[c][0]+1.25;
 const extra=title==="FINIS AFRICAE"?5:0;
 const width=Array.from(text).reduce((sum,c)=>sum+advance(c),0)+2+extra;
 const sx=Math.min(.034,(W-.4)/width),sy=Math.min(.032,sx*1.35);
 const panel=(l,r,b,t,v,c)=>quad(c,[l,v,b],[r,v,b],[r,v,t],[l,v,t]);
 const gilt='f4cb69',red='a02828',ink='321e21',cream='ffe8b7';
 if(!mural)panel(-W/2+.1,W/2-.1,2.18,2.68,.09,cream);
 if(!mural)for(const z of [2.208,2.648])panel(-W/2+.11,W/2-.11,z,z+.009,.093,red);
 let offset=-width/2+1;
 for(let i=0;i<text.length;i++){
  const ch=text[i],[w,path]=bookHands[ch],initial=!i;
  const col=initial?gilt:ch==='A'?red:ink;
  const pt=(x,y)=>[(offset+x*(initial?1+extra/w:1))*sx,.104,2.43+(5-y)*(initial?.032:sy)];
  if(initial){
   const l=(offset-1)*sx,r=(offset+w+extra+.9)*sx;
   panel(l-.013,r+.013,2.232,2.633,.095,red);
   panel(l,r,2.245,2.62,.098,paint==='793b36'?'263d63':paint);
   for(const a of [l+.024,r-.024])for(const z of [2.267,2.597]){
    quad(gilt,[a-.013,.101,z],[a,.101,z+.013],[a+.013,.101,z],[a,.101,z-.013])
   }
  }
  for(const stroke of path.split(' ')){
   let prev;
   for(let j=0;j<stroke.length;j+=2){
    const x=stroke.charCodeAt(j)-48,y=stroke.charCodeAt(j+1)-48;
    const nib=(a,b)=>[pt(a-.78,b+.31),pt(a+.68,b-.51),pt(a+.78,b-.31),pt(a-.68,b+.51)];
    const p=nib(x,y);
    quad(col,...p);
    if(prev){
     const [a,b]=prev,dx=x-a,dy=y-b;
     const e=.7*dy+.41*dx>0?1:-1;
     const f=.1*dy-.2*dx>0?1:-1;
     const u=e*.73+f*.05,v=-e*.41+f*.1;
     quad(col,pt(a-u,b-v),pt(a+u,b+v),pt(x+u,y+v),pt(x-u,y-v))
    }
    prev=[x,y]
   }
  }
  offset+=advance(ch)+(initial?1.8+extra:0)
 }
 for(const sign of [-1,1]){
  const mid=sign*(W/2+width*sx/2-.09)/2,rad=Math.min(.072,(W-width*sx-.32)/6);
  if(rad<.04)continue;
  for(let i=0;i<8;i++){
   const point=(k,r)=>[mid+rad*r*Math.cos(k*Math.PI/4),.103,2.43+rad*r*Math.sin(k*Math.PI/4)];
   quad(i%2?red:paint,point(i,1),point(i+.5,.42),point(i,0),point(i-.5,.42))
  }
 }
}
// Optional reading of the library. One invented Latin rubric per game screen.
let literary=false,mirrorOpen=false;
const rubrics=[
 [91,38,-1,0,24,'LUX','Luce'],[72,34,-1,0,32,'VOX','Voce'],
 [35,36,-1,0,30,'SIGILLUM','Sigillo'],[27,44,-1,0,26,'IGNIS','Fuoco'],
 [67,49,-1,0,34,'STELLA','Stella'],[59,51,-1,0,26,'MARE','Mare'],
 [34,56,0,-1,32,'LIBER','Libro'],[66,76,0,-1,34,'VIA','Via'],
 [43,72,0,-1,32,'NOX','Notte'],[73,83,0,-1,30,'UMBRA','Ombra'],
 [57,94,-1,0,34,'SILENTIUM','Silenzio'],[41,92,-1,0,32,'VERBUM','Parola'],
 [93,99,-1,0,32,'PORTA','Porta'],[72,107,-1,0,28,'ARCANUM','Segreto'],
 [31.5,105,1,0,26,'SPECULUM','Specchio'],[29,100,-1,0,26,'FINIS AFRICAE','Ipotesi letteraria']
];
const rubricColors=['245467','793b36','41604d','583a59'];
function setLiterary(on){
 literary=on;mirrorOpen=false;
 $('#walkSymbols').checked=$('#modelSymbols').checked=on;
 $('#symbolControls').hidden=!on;
 if(tour.open){tour.mesh=null;tour.changed=true;tour.auto=false;tourPaint()}else globalModel(false)
}
function mirrorSwitch(){
 mirrorOpen=!mirrorOpen;tour.mesh=null;tour.auto=false;tourPaint()
}
function mirrorEdge(i,j){
 if(!literary||mirrorOpen||j===undefined)return false;
 const a=walkPoints[i],b=walkPoints[j];
 return a[0]===2&&b[0]===2&&a[1]+b[1]===63&&a[2]>=101&&a[2]<=109&&a[2]===b[2]
}
function visitSymbol(n){
 n=+n;
 if($('#libStudy').open)$('#libStudy').close();
 if(!tour.open){mode(4);tourOpen()}

 tourJump('rubric'+n)
}
function symbolLabel(n){
 const r=rubrics[n-100];
 return r?n+' · '+r[5]+' · '+r[6]:''
}
function symbolUpdate(room){
 $('#mirrorButton').hidden=!literary||![114,115].includes(room);
 $('#mirrorButton').textContent=mirrorOpen?'Richiudi specchio':'Rivela passaggio';
 $('#symbolName').textContent=literary?symbolLabel(room):'';
}
// Local portal. The front face is lime plaster over the stone arch.
function frescoBay(idx,title,paint,B){
 const W=idx===15?2.64:2.88,plaster='dfc8a4',stone='c9a783';
 let seed=2381+idx*177;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const spring=x=>1.94+.54*Math.sqrt(Math.max(0,1-(x/1.32)**2));
 const face=(x,h,v=.20)=>[x,v,h];
 const crown=x=>spring(Math.min(1.32,Math.abs(x)))+.18;
 for(const side of [-1,1]){
  const X=side*1.5;
  B(X,0,0,.39,.45,1.84,stone);
  B(X,0,0,.52,.52,.16,'ac8e6e');
  B(X,0,1.78,.44,.47,.085,'b39471');
  B(X,0,1.865,.54,.53,.095,'d7b995');
  B(X,0,1.96,.4,.4,1.81,plaster)
 }
 for(let i=0;i<32;i++){
  const l=-1.32+i*.0825,r=l+.0825;
  const front=x=>face(x,spring(x),.229),rear=x=>face(x,spring(x),-.2);
  const lip=x=>face(x,crown(x),.229),top=x=>face(x,3.77);
  quad(stone,front(l),rear(l),rear(r),front(r));
  quad(i===15||i===16?'dabc92':['c4a583','ccb18e','c8ac89'][Math.floor(i/2)%3],front(l),front(r),lip(r),lip(l));
  quad(plaster,face(l,spring(l)),face(r,spring(r)),top(r),top(l));
  quad(stone,rear(l),rear(r),face(r,3.77,-.2),face(l,3.77,-.2));
  if(i%2===0)quad('977c61',front(l),front(l+.009),lip(l+.009),lip(l))
 }
 B(0,0,3.77,3.4,.4,.035,stone);
 const curve=u=>3.04-.125*u*u;
 const start=tris.length;
 writeRubric(title,W,paint,true);
 const palette={'321e21':['483329','52392d','614339'],'a02828':['9e4634','a5553d'],'f4cb69':['d9ae60','e4bd72']};
 for(const t of tris.slice(start)){
  const tones=palette[t[1]];
  if(tones)t[1]=tones[Math.floor(rand()*tones.length)]
 }
 for(const p of new Set(tris.slice(start).flatMap(t=>t.slice(2)))){
  p[1]=.202+(p[1]-.09)*.52;
  p[2]=curve(p[0])+1.08*(p[2]-2.43)
 }
 // Broken red ruling follows the arch. Lime losses sit above the pigment.
 for(const side of [-1,1])for(let i=0;i<68;i++){
  const u=(i-34)*.043,v=u+.043;
  if(rand()<.15)continue;
  const edge=(x,d)=>face(x,curve(x)+side*.264+d,.205);
  quad(rand()<.4?'bb7859':'a4523b',edge(u,0),edge(v,0),edge(v,.011),edge(u,.011))
 }
 for(let i=0;i<590;i++){
  const u=(rand()-.5)*3.18,h=i<300?curve(u)+(rand()-.5)*.57:2.14+rand()*1.59;
  if(h<crown(u)+.04)continue;
  const r=i<300?.003+.015*rand()**2:.008+.058*rand()**3;
  const c=['d5bc98','e4ceaa','ceb493',plaster][i%4];
  const p=(a,b)=>face(u+r*a,h+r*b,.213);
  quad(c,p(-1,-.28),p(.31,-.82),p(1,.08),p(-rand(),.8))
 }
 for(const side of [-1,1]){
  let x=side*(.8+rand()*.45),h=3.77;
  for(let i=0;i<14;i++){
   const X=x+(rand()-.5)*.106,H=h-.025-rand()*.042;
   quad('ba9e7e',face(x,h,.215),face(x+.008,h,.215),face(X+.007,H,.215),face(X,H,.215));
   x=X;h=H
  }
 }
}

function symbolMesh(base,study=false){
 for(const [idx,[x,y,a,b,h,title]] of rubrics.entries()){
  const start=tris.length,z=base+.6*(h-22),gold='e8bc66',dark='543521',paint=rubricColors[idx%4];
  const B=(u,v,H,w,d,t,c)=>box(u-w/2,v-d/2,H,u+w/2,v+d/2,H+t,c);
  frescoBay(idx,title,paint,B);
  const endBay=tris.length;
  if(idx!==14)for(const p of new Set(tris.slice(start,endBay).flatMap(t=>t.slice(2))))p[1]+=.5;
  if(idx===14){
   // Movable screen across the nine existing crossing edges. No new map edges.
   for(let j=-4;j<=4;j++){
    if(mirrorOpen)continue;
    B(j,0,0,1,.13,2.47,dark);
    B(j,.077,.14,.91,.032,2.23,'587580');
    for(let i=0;i<3;i++){
     const l=j-.42+i*.18,r=l+.07;
     quad('97b7be',[l,.1,.23],[r,.1,.23],[r+.38,.1,2.24],[l+.38,.1,2.24])
    }
    for(const H of [.08,2.03])B(j,.08,H,1,.07,.055,gold)
   }
  }
  if(idx===15){
   for(const s of [-1,1]){
    for(let i=0;i<5;i++){
     const u=s*(1.12+i*.045);
     B(u,.5+i%2*.035,.37,.056,.035,1.77,i%2?'802c32':'632338');
     B(u,.5+i%2*.035,.42,.056,.041,.048,gold)
    }
   }
   for(let i=0;i<20;i++){
    const pt=(j,r)=>[r*Math.cos(j*Math.PI/10),.72,3.52+r*Math.sin(j*Math.PI/10)];
    quad(gold,pt(i,.14),pt(i,.166),pt(i+1,.166),pt(i+1,.14));
    tris.push([0,i%2?paint:gold,pt(i,.14),pt(i+1,.14),pt(0,0)])
   }
  }
  for(const p of new Set(tris.slice(start).flatMap(t=>t.slice(2)))){
   const [u,v]=p;p[0]=x+b*u+a*v;p[1]=y-a*u+b*v;p[2]+=z
  }
  if(study)for(let k=start;k<tris.length;k++)tris[k][0]=(idx+100)+' '+title
 }
}
