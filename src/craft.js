// Repeating procedural materials shared by the software renderer and glTF.
const finishes={
 bd8660:['Fasce sfalsate',5,4,0xc89062,0x966145,0x604435],
 '509497':['Reticolo',4,4,0x458182,0x276167,0x163e46],
 a4563c:['Mattoni minuti',3.6,2.4,0xb9684a,0x966048,0xe3b98a],
 a45840:['Mattoni lunghi',4.8,4.8,0xb9684a,0x966048,0xe3b98a],
 b06c48:['Laterizio',4,4,0xb9684a,0x966048,0xe3b98a],
 e3b57f:['Pietra di coronamento',4,2,0xe3c89d,0xc3a77c,0x9a805e],
 '8bbfb0':['Lastricato',4,4,0xb2ab96,0x888d80,0x6a685e],
 d8c6a9:['Scacchi',4,4,0xb26a4b,0xe3c9a3,0x866549],
 '95b7d2':['Rosette',4,4,0x527581,0x89a1a1,0x435f68],
 '934d38':['Coppi',3,3,0x90412e,0xc06b48,0x713421],
 c2ab8b:['Conci',4,4,0xd3c09d,0xb29c7b,0x907454]
};
const tileCache={};
function texture(key){
 if(tileCache[key])return tileCache[key];
 const [name,s,t,A,B,M]=finishes[key],pixels=new Uint32Array(128*128);
 const blend=(a,b,k)=>[16,8,0].reduce((v,n)=>v|(Math.max(0,Math.min(255,((a>>n)&255)*(1-k)+((b>>n)&255)*k))<<n),0);
 const brick=['b06c48','a4563c','a45840','bd8660'].includes(key),roof=key==='934d38',chess=key==='d8c6a9',rose=key==='95b7d2';
 const cols=brick?3:roof?8:4,rows=brick?8:roof?6:4;
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  let v=y*rows/128,j=Math.floor(v),u=x*cols/128+((brick||key==='c2ab8b')&&j%2?.5:0),i=Math.floor(u)%cols;
  u%=1;v%=1;
  let k=chess?(i+j)%2:((37*i+17*j+13*i*j)%19)/20;
  if(rose)k=Math.abs(u-.5)+Math.abs(v-.5)<.28?.92:.18;
  let color=blend(A,B,rose||roof?k:.5+(k-.5)*.52),noise=((x*7+y*41+x*y*3)%29)/29;
  if(rose&&Math.abs(u-.5)+Math.abs(v-.5)<.1)color=0xdbb57b;
  if(u<cols/128||v<rows/128)color=blend(color,M,roof?.55:.23);
  else if(roof)color=blend(color,0x48251b,.33*(.5+.5*Math.cos(u*6.283)));
  else if(u<cols/64||v<rows/64)color=blend(color,0xffefd5,.05);
  pixels[x+y*128]=blend(color,noise>.5?0xffffff:0,Math.abs(noise-.5)*.09)
 }
 return tileCache[key]={pixels,s,t,avg:blend(A,B,.5)}
}
function projectUV(key,X,Y,Z){
 const {s,t}=texture(key);
 return Math.abs(Z)>=Math.max(Math.abs(X),Math.abs(Y))?p=>[p[0]/s,p[1]/t]:
 Math.abs(X)>Math.abs(Y)?p=>[p[1]/s,-p[2]/t]:p=>[p[0]/s,-p[2]/t]
}
function occlude(pix,depth,W,H,scale){
 const radius=Math.min(18,Math.max(2,Math.round(scale*.55)));
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=x+y*W,z=depth[i];if(z< -90000)continue;
  let shade=0;
  for(let r=2;r<=radius;r*=2){
   for(const step of [r,-r,r*W,-r*W]){
    const diff=depth[i+step]-z;
    if(diff>r/scale*1.65&&diff<6)shade+=.048
   }
  }
  const k=1-Math.min(.39,shade);
  pix[i*4]*=k;pix[i*4+1]*=k;pix[i*4+2]*=k
 }
}
let stoneDetail=false;
function carvedColumn(x,y,z,h){
 const bands=[[0,.5],[.13,.5],[.19,.43],[.24,.46],[.32,.37],[.39,.31],[h-.66,.275],[h-.6,.33],[h-.53,.31],[h-.26,.47],[h-.18,.48],[h-.16,.52],[h,.52]];
 const point=(i,j)=>{
  const [a,r]=bands[j],theta=i*Math.PI/12;
  const radius=dressedStone?r*(1+.012*Math.sin(3*theta+x+y)):r*((j===5||j===6)&&i%2?.91:1);
  return [x+radius*Math.cos(theta),y+radius*Math.sin(theta),z+a]
 };
 for(let i=0;i<24;i++){
  for(let j=1;j<bands.length;j++)quad('ecd5a4',point(i,j-1),point(i+1,j-1),point(i+1,j),point(i,j));
  tris.push([0,'f8dfaf',[x,y,z+h],point(i,12),point(i+1,12)])
 }
 for(const i of [-1,1])for(const j of [-1,1]){
  const X=x+i*.27,Y=y+j*.27;
  stoneBlock(X-.088,Y-.088,z+h-.42,X+.088,Y+.088,z+h-.18,'ecd5a4')
 }
}
function cover(row,base,roof){
 const [f,axis,x,y,w,d,h]=row;
 const point=(u,v,t)=>[x+(axis?v:u),y+(axis?u:v),base+h+t];
 const rise=Math.min(2.4,w*.34);
 function arc(i,v,r=0){
  let angle=i*Math.PI/24;
  return point(w/2-(w/2-r)*Math.cos(angle),v,(rise-r)*Math.sin(angle))
 }
 for(let i=0;i<24;i++){
  quad('c2ab8b',arc(i,0),arc(i+1,0),arc(i+1,d),arc(i,d));
  for(let j=0;j<=d;j+=d/Math.ceil(d/4)){
   const a=Math.max(0,j-.10),b=Math.min(d,j+.10);
   quad('e6c18a',arc(i,a,.12),arc(i+1,a,.12),arc(i+1,b,.12),arc(i,b,.12));
   for(const v of [a,b])quad('d6ae79',arc(i,v),arc(i+1,v),arc(i+1,v,.12),arc(i,v,.12))
  }
 }
 if(!roof)return;
 for(let side of [0,w]){
  const ridge=w/2,peak=rise*1.45+.35;
  quad('934d38',point(side,0,rise*.46),point(side,d,rise*.46),point(ridge,d,peak),point(ridge,0,peak));
  quad('c2ab8b',point(side,0,0),point(side,d,0),point(side,d,rise*.46),point(side,0,rise*.46))
 }
 for(const v of [0,d])for(let i=0;i<24;i++){
  const top=k=>{const u=w/2*(1-Math.cos(k*Math.PI/24));return point(u,v,rise*.46+(rise*.99+.35)*(1-Math.abs(2*u/w-1)))};
  quad('b06c48',arc(i,v),arc(i+1,v),top(i+1),top(i))
 }
}
