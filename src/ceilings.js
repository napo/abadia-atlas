// Orthogonal elliptical barrels meet along the diagonals of groin vaults.
const vaultNames={flat:'Soffitto a travi',barrel:'Volta a botte',groin:'Volta a crociera'};
const vaultFloors=['Terra','Scriptorium','Biblioteca'];
$('#extent').innerHTML+='<option>Coperture · sezione</option>';
$('#bay').innerHTML=spatial.ceilings.map(([f,t,x,y,w,d,g,h,r,s,k],i)=>'<option>'+ (i+1)+' · '+vaultFloors[f]+' · '+vaultNames[k]+' · '+w+' × '+d+'</option>').join('');
function openBay(kind){
 if(kind){
  const area=r=>r[4]*r[5];
  const options=spatial.ceilings.filter(r=>r[10]===kind);
  $('#bay').selectedIndex=spatial.ceilings.indexOf(options.sort((a,b)=>area(b)-area(a))[0]);
 }
 $('#bayPart').value=100;
 $('#roof').selectedIndex=3;$('#gwall').checked=true;goExtent(23)
}
function bayCamera(row,below=false){
 const [f,t,x,y,w,d,g,h,r]=row;
 cx=x+(t?d:w)/2;cy=y+(t?w:d)/2;cz=f*6.6+(g+h+r)/2;
 a=(t?Math.PI/2:0)-.22;b=below?-.36:row[10]==='flat'?-.15:.17;
 span=Math.max(w+4,d*.82,(h+r-g+2+d*Math.abs(Math.sin(b)))*1.31);
 px=py=0;zoom=1;render()
}
function ceilingMesh(row,base,part=1,segments=24){
 const [f,t,x,y,w,d,g,h,r,s,kind]=row;
 const point=(u,v,z)=>[x+(t?v:u),y+(t?u:v),base+h+z];
 const arch=p=>Math.sqrt(Math.max(0,1-(2*p-1)**2));
 const z=(u,v)=>r*Math.max(arch(u/w),kind==='groin'?arch(v/d):0);
 const last=d*part;
 const shell=(u,U,v,V,bottom,top,face,edge,left,right,back,front)=>{
  const p=(i,j,offset)=>point(i,j,z(i,j)+offset);
  const corners=e=>[p(u,v,e),p(U,v,e),p(U,V,e),p(u,V,e)];
  const low=corners(bottom),high=corners(top);
  // Flip the diagonal where the second groin crosses a grid square.
  const shift=kind==='groin'&&(u<w/2)!==(v<d/2)?1:0;
  const panel=(col,pts)=>quad(col,...pts.slice(shift),...pts.slice(0,shift));
  panel(face,low);panel(kind==='flat'?'a87449':'cda77f',high);
  for(const [i,visible] of [back,right,front,left].entries()){
   const j=(i+1)%4;
   if(visible)quad(edge,low[i],low[j],high[j],high[i])
  }
 };
 if(kind==='flat'){
  const n=Math.ceil(w/.6);
  for(let i=0;i<n;i++)shell(w*i/n,w*(i+1)/n,0,last,0,s,i%2?'b47b50':'c69262','815234',!i,i===n-1,true,true);
  const count=Math.ceil(d/2);
  for(let j=0;j<count;j++){
   const v=d*(j+.5)/count;
   if(v-.11>=last)break;
   const P=point(0,v-.11,-.28),Q=point(w,Math.min(last,v+.11),0);
   box(...P,...Q,'78452f');
   quad('583323',P,point(w,v-.11,-.28),point(w,Math.min(last,v+.11),-.28),point(0,Math.min(last,v+.11),-.28))
  }
  return
 }
 if(masonry&&kind==='groin'){
  for(const flip of [false,true])for(let i=0;i<segments&&i/segments<part;i++){
   const A=i/segments,B=Math.min(part,(i+1)/segments);
   const p=(q,t)=>point(Math.min(w,Math.max(0,w*(flip?1-q:q)+.095*Math.cos(t*Math.PI/4))),d*q,r*arch(q)-.155*Math.sin(t*Math.PI/4));
   for(let j=0;j<4;j++)quad(dressedStone?'edc891':i%2?'f5ce90':'c8965c',p(A,j),p(B,j),p(B,j+1),p(A,j+1))
  }
  if(part>=.5)stoneBlock(...point(w/2-.2,d/2-.2,r-.235),...point(w/2+.2,d/2+.2,r),'bd8842')
 }
 if(masonry&&dressedStone&&r>0){
  // Continuous spring moulding and a flared seat at each rib foot.
  for(const side of [0,w]){
   const sign=side?-1:1;
   const mould=[[0,-.17],[.065,-.14],[.14,-.045],[.14,.015],[0,.055]];
   for(let j=1;j<mould.length;j++){
    const p=(k,v)=>point(side+sign*mould[k][0],v,mould[k][1]);
    quad('d6b38d',p(j-1,0),p(j-1,last),p(j,last),p(j,0))
   }
   for(const v of part===1?[0,d]:[0]){
    const seat=[[0,-.54],[.06,-.48],[.12,-.29],[.21,-.19],[.21,-.11],[.14,0]];
    const p=(j,i)=>point(side+sign*seat[j][0]*Math.cos(i*Math.PI/16),v+(v?-1:1)*seat[j][0]*Math.sin(i*Math.PI/16),seat[j][1]);
    for(let j=1;j<seat.length;j++)for(let i=0;i<8;i++)if(j===1)tris.push([0,'edc891',p(0,i),p(1,i+1),p(1,i)]);else quad('edc891',p(j-1,i),p(j-1,i+1),p(j,i+1),p(j,i))
   }
  }
 }
 const n=segments,m=kind==='groin'?n:Math.ceil(d/1.5);
 for(let j=0;j<m&&j/m<part;j++){
  const v=d*j/m,V=Math.min(last,d*(j+1)/m);
  for(let i=0;i<n;i++){
   const u=w*i/n,U=w*(i+1)/n;
   const rib=kind==='groin'&&(i===j||i+j===n-1);
   shell(u,U,v,V,0,s,rib?'edc891':(i*13+j*7)%5===0?'c9a783':'d6b38d',i%2?'f6d69d':'dfae72',!i,i===n-1,!j,V===last)
  }
 }
}

function lookUnder(){
 if($('#extent').selectedIndex!==23)openBay();
 bayCamera(spatial.ceilings[$('#bay').selectedIndex],true)
}
