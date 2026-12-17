// Interpretive exterior. Bay rectangles refer to the 16-unit screen grid.
const outsideIndex=21;
$('#extent').innerHTML+='<option>Esterno · abbazia completa</option>';
function outside(){return view===4&&$('#extent').selectedIndex===outsideIndex}
function facadeView(i=0){
 const poses=[[112,95,9,292,-.48,.68],[136,158,9,70,-.38,.36],[56,76,15,144,.72,.56],[182,81,14,140,-.68,.46],[112,96,0,274,0,Math.PI/2],[112,92,10,296,2.52,.62]];
 [cx,cy,cz,span,a,b]=poses[i];px=py=0;zoom=1;render()
}
function facadeModel(refit,joined=false){
 tris=[];coarse=[];doorPins=[];
 const roof=joined||$('#pitch').checked,grounds=joined||$('#land').checked,reference=!joined&&$('#footprint').checked;
 const stone='c2ab8b',cream='efd5a2',dark='352e2b',tile='934d38',edge='b38b63';
 let group='Terrain',first=0;
 function layer(name){
  for(let i=first;i<tris.length;i++)tris[i][0]=group;
  first=tris.length;group=name
 }
 function tri(c,A,B,C){tris.push([0,c,A,B,C])}
 function rect(x,y,X,Y,z,c){quad(c,[x,y,z],[X,y,z],[X,Y,z],[x,Y,z])}
 function turn(x,y,z,r,R,h,n,c){
  const pt=(i,t,Z)=>[x+t*Math.cos(i*2*Math.PI/n),y+t*Math.sin(i*2*Math.PI/n),Z];
  for(let i=0;i<n;i++){
   const u=pt(i,r,z),v=pt(i+1,r,z),w=pt(i+1,R,z+h),t=pt(i,R,z+h);
   if(!R)tri(c,u,v,t);else{quad(c,u,v,w,t);tri(c,[x,y,z+h],t,w)}
  }
 }
 function tree(x,y,h){
  turn(x,y,0,.33,.2,2,7,'66432d');
  turn(x,y,1,.62,h*.125,h*.29,8,'334c38');
  turn(x,y,1+h*.29,h*.125,h*.083,h*.36,8,'385638');
  turn(x,y,1+h*.65,h*.083,0,h*.35,8,'506438')
 }
 function avenue(x,y,X,Y,n){
  for(let i=0;i<n;i++)tree(x+(X-x)*i/(n-1),y+(Y-y)*i/(n-1),8+3*Math.sin(i*9.5+x)**2)
 }
 if(grounds){
  // Stepped limestone model base with clipped corners.
  const contour=(r,z)=>[[13-r,8-r,z],[210+r,8-r,z],[222+r,20-r,z],[222+r,164+r,z],[207+r,179+r,z],[12-r,179+r,z],[1-r,168+r,z],[1-r,20-r,z]];
  let prev=contour(3,-5);
  for(const [r,z,c] of [[3,-4,'625849'],[2,-3.3,'ac9467'],[2,-1,'877860'],[0,-.18,'9c946b']]){
   const pts=contour(r,z);
   for(let i=0;i<8;i++){const j=(i+1)%8;quad(c,prev[i],prev[j],pts[j],pts[i]);if(r===0)tri('86905d',[110,90,z],pts[i],pts[j])}
   prev=pts
  }
  rect(131,137,141,179,.02,'e3b57f');
  for(const x of [122,150])avenue(x,150,x,174,5);
  for(const x of [9,215])avenue(x,34,x,143,12);
  for(const y of [23,120])avenue(26,y,75,y,7);
  for(const y of [33,54,76,98]){rect(99,y,125,y+16,.03,'758254');for(let x=101;x<=124;x+=4)box(x,y,.04,x+1.6,y+16,.43,'526b43')}
  avenue(157,72,157,115,6);
  rect(98,66,128,69,.04,'d0b882');
  rect(166,121,207,146,.02,'8bbfb0');avenue(172,144,202,144,6)
 }
 layer('Arcades');
 // Window recess on a vertical facade. The frame follows the arch.
 function opening(x,y,dx,dy,z,w,h,gate=false){
  const P=(u,t,v=0)=>[x+dx*u+dy*v,y+dy*u-dx*v,z+t],r=w/2,k=h-r;
  const band=gate?.54:.22;
  // Window recesses use a colour 34 2e xx whose last byte identifies the window, so the landscape
  // can light individual windows at night. xx stays within 20..3f: visually the same dark recess.
  const recess=gate?dark:'342e'+(0x20+(Math.floor(x*3+y*5+z*11)&31)).toString(16);
  const panel=(a,b,c,d,off,col)=>quad(col,P(a,b,off),P(c,b,off),P(c,d,off),P(a,d,off));
  panel(-r,0,r,k,.06,gate?'49332a':recess);
  for(let sign of [-1,1])panel(sign*r,0,sign*(r+band),k,.14,cream);
  if(!gate)panel(-r-.3,-.24,r+.3,0,.18,cream);
  if(gate){for(let i=1;i<8;i++)panel(-r+w*i/8-.04,0,-r+w*i/8+.04,k,.09,'765035');
   for(const H of [k*.29,k*.8])panel(-r,H,r,H+.19,.12,'211e1a')
  }
  for(let i=0;i<10;i++){
   const A=i*Math.PI/10,B=(i+1)*Math.PI/10;
   const arc=(a,R,v)=>P(R*Math.cos(a),k+R*Math.sin(a),v);
   tri(recess,P(0,k,.06),arc(A,r,.06),arc(B,r,.06));
   quad(i%2?cream:'e4bf87',arc(A,r,.14),arc(B,r,.14),arc(B,r+band,.14),arc(A,r+band,.14))
  }
 }
 function house(name,x,y,X,Y,H,tiers=1,hip=false,windows=true,mat=stone,base=0){
  layer(name);
  const w=X-x,d=Y-y;
  // Outward vectors are (dy,-dx).
  for(const [u,v,dx,dy,len] of [[x,y,1,0,w],[X,y,0,1,d],[X,Y,-1,0,w],[x,Y,0,-1,d]]){
   const P=(i,z,t=0)=>[u+dx*i+dy*t,v+dy*i-dx*t,z];
   quad(mat,P(0,base),P(len,base),P(len,H),P(0,H));
   if(!windows)continue;
   const count=Math.max(1,Math.floor(len/6));
   for(let i=0;i<count;i++)for(let j=0;j<tiers;j++){
    const [a,b]=P((i+.5)*len/count,0);
    const step=(H-base)/tiers;
    opening(a,b,dx,dy,base+(j+.3)*step,Math.min(1.7,step*.23),Math.min(4.5,step*.45))
   }
  }
  for(let j=0;j<=tiers;j++){
   const z=j===0?base:base+j*(H-base)/tiers-.55;
   if(joined){
    for(const i of [x,X])box(i-.29,y-.29,z,i+.29,Y+.29,z+.5,edge);
    for(const i of [y,Y])box(x-.29,i-.29,z,X+.29,i+.29,z+.5,edge)
   }else box(x-.29,y-.29,z,X+.29,Y+.29,z+(j===0?.85:.55),j===0?edge:'e3b57f')
  }
  if(!roof)return;
  layer('Roofs');
  const along=w>=d,midX=(X+x)/2,midY=(Y+y)/2,rise=Math.min(8,Math.min(w,d)*.33);
  const A=[x-.65,y-.65,H],B=[X+.65,y-.65,H],C=[X+.65,Y+.65,H],D=[x-.65,Y+.65,H];
  const l=hip?Math.min(d,w)/2:0;
  let m=along?[x+l,midY,H+rise]:[midX,y+l,H+rise],n=along?[X-l,midY,H+rise]:[midX,Y-l,H+rise];
  const [a,b,c,d0]=along?[A,B,C,D]:[B,C,D,A];
  quad(tile,a,b,n,m);quad(tile,c,d0,m,n);
  tri(hip?tile:mat,a,m,d0);tri(hip?tile:mat,b,c,n);
  box(m[0]-.19,m[1]-.19,m[2]-.14,n[0]+.19,n[1]+.19,n[2]+.16,'bc6a42');
  // Stone chimneys on the larger ranges (hypothetical, like the roofs): a lived-in skyline.
  if(w*d>420&&((x*7+y*13)&3)!==0){
   const t=.28+.44*(((x*31+y*17)%10)/10),cxp=m[0]+(n[0]-m[0])*t,cyp=m[1]+(n[1]-m[1])*t;
   box(cxp-.55,cyp-.55,H+rise-1.2,cxp+.55,cyp+.55,H+rise+2.1,'a98f6d');
   box(cxp-.72,cyp-.72,H+rise+2.1,cxp+.72,cyp+.72,H+rise+2.45,'8c7658')
  }
 }
 function tower(name,x,y,w,h,spire=false){
  house(name,x,y,x+w,y+w,h,spire?3:4,true,true);
  layer(name);
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){
   const X=x+i*w,Y=y+j*w;
   box(X-.54,Y-.54,0,X+.54,Y+.54,h-.55,'d7b688')
  }
  for(let i=0;i<w;i+=2){
   for(const [X,Y] of [[x+i,y],[x+i,y+w],[x,y+i],[x+w,y+i]])box(X-.47,Y-.47,h-1.42,X+.47,Y+.47,h-.42,'e3b57f')
  }
  if(spire&&roof){
   layer('Roofs');
   const X=x+w/2,Y=y+w/2;
   turn(X,Y,h+2,w*.34,0,11,8,'496459');
   box(X-.14,Y-.14,h+12,X+.14,Y+.14,h+16,'6c4a26');box(X-1.1,Y-.12,h+14.9,X+1.1,Y+.12,h+15.2,'6c4a26')
  }
 }
 // The screen layout is the footprint guide. These volumes are not surveyed.
 const version=joined?2-$('#uRoof').selectedIndex:$('#ecoVersion').selectedIndex;
 if(version){
  const high=version===2,point=(p,h)=>[56+p[0],72+p[1],h];
  const rotate=([u,v],k)=>[[u,v],[-v,u],[-u,-v],[v,-u]][k];
  const ring=[[24,-16],[24,16],[16,24],[-16,24],[-24,16],[-24,-16],[-16,-24],[16,-24]];
  const court=ring.map(p=>p.map(x=>x/3));
  function face(p,q,H,n){
   const A=point(p,0),B=point(q,0),dx=B[0]-A[0],dy=B[1]-A[1],L=Math.hypot(dx,dy);
   quad(stone,A,B,point(q,H),point(p,H));
   for(const z of [0,9,18,H-1]){
    const pt=(v,h)=>[56+v[0]+dy*.19/L,72+v[1]-dx*.19/L,h];
    quad(edge,pt(p,z),pt(q,z),pt(q,z+.65),pt(p,z+.65))
   }
   for(let j=0;j<n;j++)for(const z of [3,12,21]){
    const t=(j+.5)/n;opening(A[0]+dx*t,A[1]+dy*t,dx/L,dy/L,z,1.55,3.8)
   }
  }
  for(let i=0;i<8;i++){
   const j=(i+1)%8,p=ring[i],q=ring[j],u=court[i],v=court[j];
   layer('Edificio - octagon');
   face(p,q,27,i%2?0:5);face(v,u,27,1);
   quad(edge,point(p,27),point(q,27),point(v,27),point(u,27));
   if(roof){
    layer('Roofs');
    if(joined)layer('West roofs');
    const ridge=P=>point(P.map(x=>x*2/3),high?34:29);
    quad(tile,point(p,27),point(q,27),ridge(q),ridge(p));
    quad(tile,ridge(p),ridge(q),point(v,27),point(u,27))
   }
  }
  for(let k=0;k<4;k++){
   const poly=[[24,16],[38,20],[40,32],[32,40],[20,38],[16,24],[16,16]].map(p=>rotate(p,k));
   for(let i=0;i<7;i++){
    const p=poly[i],q=poly[(i+1)%7],center=rotate([28,28],k);
    layer('Edificio - tower '+(k+1));
    face(p,q,31,i<5?1:0);
    tri(edge,point(p,31),point(q,31),point(center,31));
    if(roof){layer(joined?'West roofs':'Roofs');tri(high?'496459':tile,point(p,31),point(q,31),point(center,high?42:34))}
   }
  }
 }else{
 const west='Library wing';
 house(west,32,32,48,112,25,3);
 house(west,64,32,80,112,25,3);
 for(const y of [48,80])house(west,46,y,66,y+16,24,3);
 for(const x of [16,76])for(const y of [32,92])tower(west,x,y,20,30);
 }
 house('North range',joined?96:80,32,162,64,12,2,true);
 house('North range',128,16,144,34,14,2);
 house('North range',160,16,176,35,12,2);
 house('East court',160,32,208,64,11,1,true);
 house('East court',160,64,174,112,12,2);
 house('East court',194,64,208,112,12,2);
 house('East court',160,98,208,112,12,2);
 house('South range',48,joined?112:101,112,126,11,1,true);
 house('South range',96,80,112,106,12,2);
 house('South range',96,125,176,144,10,1,true);
 house('East court',160,112,176,128,10);
 // A conjectural high nave aligned with the long north-south run.
 house('Chapel',128,52,144,131,21,2);
 house('Chapel',124,70,148,114,10,1,true);
 house('Chapel',117,60,155,73,16);
 for(const x of [126,146])for(let y=78;y<114;y+=7)box(x-1,y,0,x+1,y+1.1,14,edge);
 // Belfry and rose window are architectural hypotheses (evidence level 3): neither the game
 // data nor Eco's description, as reported in this project, mentions a bell tower or a rose.
 // They are the historically plausible reading of a north-Italian Benedictine abbey church of
 // 1327, kept in the hypothetical exterior layer like the chapel volumes themselves.
 tower('Belfry',143,112,12,36,true);
 layer('Belfry');
 for(const [x,y,dx,dy] of [[149,112,1,0],[155,118,0,1],[149,124,-1,0],[143,118,0,-1]])
  opening(x,y,dx,dy,27.5,2.7,5.4);
 // Rose window on the south gable of the hypothetical nave, facing the gate approach.
 layer('Chapel');
 {const P=(u,v,t=.16)=>[136-u,131+t,17.3+v],r=2.45;
  for(let i=0;i<24;i++){
   const A=i*Math.PI/12,B=(i+1)*Math.PI/12;
   tri('342e2a',P(0,0,.1),P(r*Math.cos(A),r*Math.sin(A),.1),P(r*Math.cos(B),r*Math.sin(B),.1));
   quad(i%2?cream:'e4bf87',P(r*Math.cos(A),r*Math.sin(A)),P(r*Math.cos(B),r*Math.sin(B)),P((r+.42)*Math.cos(B),(r+.42)*Math.sin(B)),P((r+.42)*Math.cos(A),(r+.42)*Math.sin(A)));
   if(i%2===0)quad(cream,P(.32*Math.cos(A),.32*Math.sin(A),.14),P(.32*Math.cos(B),.32*Math.sin(B),.14),P(r*Math.cos(B),r*Math.sin(B),.14),P(r*Math.cos(A),r*Math.sin(A),.14))
  }
  for(let i=0;i<16;i++){const A=i*Math.PI/8,B=(i+1)*Math.PI/8;tri(cream,P(0,0,.15),P(.34*Math.cos(A),.34*Math.sin(A),.15),P(.34*Math.cos(B),.34*Math.sin(B),.15))}}
 house('Gatehouse',128,144,144,176,10,1,false,false);
 for(let x of [123,141])house('Gatehouse',x,165,x+8,177,15,2,true);
 layer('Gatehouse');opening(136,176,-1,0,.08,6.6,8.2,true);
 for(const y of [148,154,160])for(const x of [128,144])opening(x,y,0,x===128?-1:1,3,1.8,4);
 // Open colonnade around the smaller eastern garden.
 layer('Cloister');
 rect(174,64,194,98,.1,'e3b57f');
 rect(177,70,191,94,.25,'638253');
 for(const [x,y,dx,dy,N] of [[174,67,1,0,5],[174,95,1,0,5],[176,67,0,1,7],[192,67,0,1,7]]){
  const p=(u,v,z)=>[x+u*dx+dy*v,y+u*dy+dx*v,z];
  for(let i=0;i<=N;i++)column(x+4*i*dx,y+4*i*dy,.12,4);
  for(let i=0;i<N;i++)for(let j=0;j<12;j++){
   const A=j*Math.PI/12,B=(j+1)*Math.PI/12;
   const arc=(a,v)=>p(4*i+2+1.87*Math.cos(a),v,4+1.87*Math.sin(a));
   for(const v of [-.24,.24])quad(cream,arc(A,v),arc(B,v),p(4*i+2+1.87*Math.cos(B),v,6.3),p(4*i+2+1.87*Math.cos(A),v,6.3));
   quad(edge,arc(A,-.24),arc(B,-.24),arc(B,.24),arc(A,.24))
  }
 }
 turn(184,82,.29,3.8,3.8,.85,16,cream);turn(184,82,1.15,3.3,3.3,.04,16,'498388');turn(184,82,1.19,.47,.3,1.7,10,cream);
 for(const y of [72,92])for(const x of [179,189])tree(x,y,6);
 if(reference){
  layer('Screen grid');
  for(const [f,x,y] of rooms){
   const U=x*16,V=y*16,h=54+f*2;
   const c=['ffc452','78e4df','f5f8ff'][f];
   box(U,V,h,U+16,V+.26,h+.05,c);box(U,V,h,U+.26,V+16,h+.05,c);
   box(U+16,V,h,U+16.26,V+16,h+.05,c);box(U,V+16,h,U+16,V+16.26,h+.05,c)
  }
 }
 layer('Done');if(joined)return tris;coarse=tris;
 $('#quickDoor').hidden=true;$('#separation').hidden=true;
 $('#gstats').textContent=tris.length.toLocaleString('it')+' triangoli · involucro ipotetico';
 $('#msg').textContent='Studio esterno · i volumi seguono la disposizione delle schermate. Proporzioni e facciate sono interpretative.';
 if(refit)facadeView();else render()
}
