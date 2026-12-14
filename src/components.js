// Interpretive geometry. The traced drawing footprint remains available separately.
function prototype(t,p,q){
 const [kind]=labels[t],cream='f2cf92',wood='ac6034',brick='c37b50',dark='215665',teal='388e8e';
 const B=box,N=Math.min(5,p+1),L=2+Math.min(7,p+q),H=3+q*.5;
 function post(x,y,z,h,r=.1,color=cream){B(x-r,y-r,z,x+r,y+r,z+h,color)}
 function ring(x,z,r,start,end,offset=0,col=cream){
  let P=(u,a,y)=>[x+u*Math.cos(a),y,z+u*Math.sin(a)];
  for(let i=0;i<16;i++){
   let a=start+(end-start)*i/16,b=start+(end-start)*(i+1)/16;
   let A=[P(r,a,0),P(r+.18,a,0),P(r+.18,b,0),P(r,b,0)],C=A.map(([X,Y,Z])=>[X,.28,Z]);
   quad(col,...A);quad(col,...C);for(let j=0;j<4;j++)quad(i%2?col:'d49965',A[j],A[(j+1)%4],C[(j+1)%4],C[j])
  }
 }
 function disc(x,y,z,r,h,c){
  const pt=(i,Z)=>[x+r*Math.cos(i*Math.PI/10),y+r*Math.sin(i*Math.PI/10),Z];
  for(let i=0;i<20;i++){quad(c,pt(i,z),pt(i+1,z),pt(i+1,z+h),pt(i,z+h));quad(c,[x,y,z+h],pt(i,z+h),pt(i+1,z+h),[x,y,z+h])}
 }
 function masonry(width,height){
  for(let j=0;j<height;j++)for(let i=-(j%2)*.5;i<width;i++)B(Math.max(i,0),0,j*.48,Math.min(width,i+.98),.65,j*.48+.46,j%2?brick:'d99762')
 }
 switch(kind){
 case 'column':for(let i=0;i<=q;i++)column(i*2,0,0,p+3);break;
 case 'arch':case 'arcade':
  for(let i=0;i<N;i++)ring(3*i+1.5,4,1.4,0,Math.PI);
  if(kind==='arcade')for(let i=0;i<=N;i++)column(3*i,.14,0,4);break;
 case 'window':
  for(let i=0;i<N;i++){
   let x=i*2.7;
   B(x,0,0,x+2,.16,3,dark);
   for(let j=0;j<4;j++)post(x+j*2/3,.2,0,3,.047);
   for(let j=0;j<3;j++)B(x,.16,1+j*.9,x+2,.26,1.08+j*.9,cream);
   for(let sign of [-1,1]){
    let A=[x+1+sign,0,3],C=[x+1,0,4.35];
    quad(dark,A,C,C,[x+1,0,3]);quad(cream,A,C,[x+1,.2,4.45],[A[0]+sign*.12,.2,3])
   }
   post(x+1,.15,3,1.35,.055)
  }break;
 case 'wall':case 'corner':case 'pier':
  masonry(kind==='pier'?1:L,Math.round(H*2));if(kind==='corner')B(0,.65,0,.65,3,Math.round(H*2)*.48,brick);break;
 case 'open':case 'lintel':
  for(let j=0;j<=(kind==='lintel'?1:N);j++)post(2.6*j,0,0,H,.36,brick);
  B(-.36,-.36,H,2.6*(kind==='lintel'?1:N)+.36,.36,H+.7,brick);break;
 case 'rail':case 'railcorner':case 'trim':case 'trimcorner':case 'teeth':case 'teethcorner':
  for(let j=0;j<(kind.endsWith('corner')?2:1);j++){
   const bar=(a,b,z,h)=>B(j?0:a,j?a:0,z,j?.32:b,j?b:.32,z+h,cream);
   bar(0,L,1,.23);if(!kind.startsWith('trim')){
    if(kind.startsWith('rail'))bar(0,L,0,.18);
    for(let i=0;i<L;i+=.5)bar(i,i+.15,kind.startsWith('rail')?0:.64,kind.startsWith('rail')?1:.36)
   }
  }break;
 case 'stairs':case 'landing':case 'slope':
  for(let j=0;j<q+2;j++)B(0,j,0,p+3,j+1,(j+1)*.52,j%2?brick:cream);
  if(kind==='landing')B(0,q+2,0,p+3,q+5,(q+2)*.52,teal);break;
 case 'floor':case 'platform':
  for(let i=0;i<p+2;i++)for(let j=0;j<q+2;j++){
   B(i,j,0,i+.99,j+.99,kind==='floor'?.14:1,(i+j)%2?cream:t===14?brick:teal);
   if([16,56,57,80,82].includes(t))disc(i+.5,j+.5,kind==='floor'?.14:1,.25,.03,dark)
  }break;
 case 'table':
  B(0,0,1.5,L,1.7,1.77,wood);
  for(let x of [.25,L-.25])for(let y of [.22,1.48])post(x,y,0,1.5,.14,wood);break;
 case 'cloth':case 'bed':
  B(0,0,0,L,2,1,teal);B(0,0,1,L,2,1.12,cream);
  if(kind==='bed'){B(0,0,0,.18,2,2.1,wood);B(.2,.25,1.12,1,1.75,1.4,cream)}break;
 case 'pyramid':case 'gable':
  for(let j=0;j<12;j++){let i=j*.12;B(i,kind==='gable'?0:i,j*.15,3-i,kind==='gable'?.65:3-i,j*.15+.15,brick)}break;
 case 'candles':
  post(0,0,0,1.4);disc(0,0,0,.42,.12,wood);B(-.85,-.06,1.35,.85,.06,1.46,cream);
  for(let i of (t===59?[-.75,0,.75]:[-.75,.75])){post(i,0,1.46,.86);post(i,0,2.32,.19,.05,'ff8c35')}break;
 case 'plates':case 'bowls':
  for(let i=0;i<=q;i++){disc(1.3*i,0,0,.5,kind==='bowls'?.32:.12,cream);disc(1.3*i,0,kind==='bowls'?.32:.12,.36,.02,teal)}break;
 case 'bucket':case 'vessel':
  disc(0,0,0,.58,1,wood);disc(0,0,1,.62,.12,cream);disc(0,0,1.12,.5,.015,dark);
  if(kind==='bucket')ring(0,1,.55,0,Math.PI);else for(let i of [-.56,.56])ring(i,.72,.21,0,Math.PI*2);break;
 default:throw Error(kind)
 }
}
function frameModel(){
 const points=tris.flatMap(t=>t.slice(2)),axis=i=>{let v=points.map(p=>p[i]);return [Math.min(...v),Math.max(...v)]};
 let dims=[0,1,2].map(axis);[cx,cy,cz]=dims.map(([a,b])=>(a+b)/2);
 span=Math.max(2,Math.hypot(...dims.map(([a,b])=>b-a))*1.36)
}
// Guess a support point from the lower envelope of each occupied tile column.
// Do not fill missing depth or move a feature into a neighbouring room.
function placeDetails(selected,rx,ry,records=data){
 let placed=0,skipped=0;
 for(let [f,X,Y,n] of selected){
  for(let [t,num,,,cam,,,p,q,h,,cells] of records){
   if(num!==n||![19,20,30,31,32,59,60,61,69,70,74,76,77].includes(t))continue;
   if(h===null){skipped++;continue}
   let bottom=new Map();
   for(let [x,y] of cells)bottom.set(x,Math.max(y,bottom.get(x)??-Infinity));
   let u=0,v=0;
   for(let [x,y] of bottom){u+=x+y-26.5+h/2;v+=y-x+3.5+h/2}
   u/=bottom.size;v/=bottom.size;
   let [x,y]=[[u,v],[v,16-u],[16-u,16-v],[16-v,u]][cam];
   let height=lookup[f].get(16*X+Math.floor(x)+256*(16*Y+Math.floor(y)));
   if(x<0||x>=16||y<0||y>=16||height==null||height>=14||Math.abs(height-h)>2){skipped++;continue}
   let start=tris.length;prototype(t,p,q);
   let points=tris.slice(start).flatMap(r=>r.slice(2)),unique=new Set(points);
   let bounds=[0,1,2].map(k=>{let vs=points.map(pt=>pt[k]);return [Math.min(...vs),Math.max(...vs)]});
   let [U,V]=bounds.map(([a,b])=>(a+b)/2),swap=([19,31,70].includes(t)?1:0)^(cam%2);
   let dx=bounds[swap][1]-bounds[swap][0],dy=bounds[1-swap][1]-bounds[1-swap][0];
   let fits=true;
   for(let i=Math.floor(x-dx/2);i<=Math.floor(x+dx/2);i++)for(let j=Math.floor(y-dy/2);j<=Math.floor(y+dy/2);j++)
    if(i<0||j<0||i>15||j>15||lookup[f].get(X*16+i+256*(Y*16+j))!==height)fits=false;
   if(!fits){tris.length=start;skipped++;continue}
   for(let pt of unique){
    let a=pt[0]-U,b=pt[1]-V;
    pt[0]=16*(X-rx)+x+(swap?b:a);pt[1]=16*(Y-ry)+y+(swap?a:b);pt[2]+=height*.6
   }
   placed++
  }
 }
 return [placed,skipped]
}
