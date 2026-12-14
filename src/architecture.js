// Geometry in local game units. All architectural dimensions are hypotheses.
function architecture({box,quad,column},cfg){
 const count={pavimenti:0,muri:0,gradini:0,parapetti:0,colonne:0,archi:0,motivi:0};
 const stone='dbaf78',light='efcf97';
 function floor(x,y,z,f,motif){
  count.pavimenti++;
  const colors=[['d6b17e','f2d9a8'],['a1b9ab','d5d9bb'],['839bad','adbccc']][f];
  box(x,y,-1,x+1,y+1,z-.055,'816754');
  const pattern={13:['9d6646','c98e56'],14:['da9e57','396b6c'],15:['719b91','709991'],16:['477f83','568885']};
  const palette=pattern[motif]||colors;
  if(motif)count.motivi++;
  box(x+.014,y+.014,z-.055,x+.986,y+.986,z,palette[(motif===13?y:x+y)&1]);
  if(motif===16)quad('e9cd90',[x+.5,y+.16,z+.01],[x+.84,y+.5,z+.01],[x+.5,y+.84,z+.01],[x+.16,y+.5,z+.01]);
 }
 function wall(x,y,h){
  count.muri++;
  box(x,y,-1,x+1,y+1,h,'ba754c');
  box(x-.035,y-.035,h,x+1.035,y+1.035,h+.16,light);
 }
 // Place individual dressed stones only on faces exposed to lower terrain.
 function edge(x,y,dx,dy,z,lo,kind){
  const u=x+(dx===1),v=y+(dy===1);
  function bar(a,b,bottom,top,width,color){
   const X=u+(dx?0:a),Y=v+(dx?a:0);
   box(X-(dx?width:0),Y-(dy?width:0),bottom,
       X+(dx?width:b-a),Y+(dy?width:b-a),top,color);
  }
  if(kind==='wall'){
   let n=Math.ceil((z-lo)/.52);
   for(let j=0;j<n;j++){
    const t=lo+j*(z-lo)/n;
    if(j%2){bar(.01,.49,t,t+(z-lo)/n-.025,.025,'c28055');bar(.51,.99,t,t+(z-lo)/n-.025,.025,'d59360')}
    else bar(.01,.99,t,t+(z-lo)/n-.025,.025,'cc8859');
   }
   bar(0,1,z-.25,z-.11,.085,stone);
  }else if(kind==='step'){
   count.gradini++;bar(0,1,z-.12,z+.015,.055,light);
  }else{
   count.parapetti++;bar(0,1,z,z+.23,.12,stone);
   for(let a of [.18,.68])bar(a,a+.13,z+.23,z+.89,.075,'ecd3a4');
   bar(0,1,z+.89,z+1.06,.14,light);
  }
 }
 function arch(x,y,vertical,width,z){
  count.archi++;
  const r=width/2, spring=z+2.7;
  const point=(u,v,h)=>vertical?[x+v,y+u,h]:[x+u,y+v,h];
  for(let side of [-1,1]){
   const [X,Y]=point(side*(r+.18),0,0);
   box(X-.19,Y-.19,z,X+.19,Y+.19,spring,stone);
   box(X-.28,Y-.28,spring-.18,X+.28,Y+.28,spring,light);
  }
  for(let j=0;j<13;j++){
   let a=j*Math.PI/13+.004,b=(j+1)*Math.PI/13-.004;
   let ring=d=>[[r,a],[r+.38,a],[r+.38,b],[r,b]].map(([R,t])=>point(R*Math.cos(t),d,spring+R*Math.sin(t)));
   let A=ring(-.24),B=ring(.24),color=j%2?stone:light;
   quad(color,...A);quad(color,...B);
   for(let k=0;k<4;k++)quad(color,A[k],A[(k+1)%4],B[(k+1)%4],B[k]);
  }
 }
 function build(room,grid,instances,ox,oy){
  const [f,rx,ry,n]=room,baseX=rx*16,baseY=ry*16;
  const motifs=new Map();
  if(cfg.decor)for(const inst of instances){
   if(inst[0]<13||inst[0]>16)continue;
   for(const [u,v] of inst[11])motifs.set(u+256*v,inst[0])
  }
  function pattern(i,j,h){
   const [P,Q]=[[i,j],[16-j,i],[16-i,16-j],[j,16-i]][instances[0][4]];
   const u=Math.round((P-Q+30)/2),v=Math.round((P+Q+23-h)/2);
   return motifs.get(u+256*v)
  }
  const raw=(x,y)=>grid.get((baseX+x)+256*(baseY+y));
  const get=(x,y)=>n===23&&x>=0&&x<16&&y>=0&&y<16&&raw(x,y)===15?0:raw(x,y);
  const dirs=[[1,0],[0,1],[-1,0],[0,-1]];
  for(let x=0;x<16;x++)for(let y=0;y<16;y++){
   let h=get(x,y),X=x+ox,Y=y+oy;
   if(!cfg.detail){
    box(X,Y,-1,X+1,Y+1,raw(x,y)>=14?5:raw(x,y)*.6,raw(x,y)>=14?'b97549':'8ebdb2');continue
   }
   let adj=dirs.map(([i,j])=>get(x+i,y+j));
   let z=h*.6;
   if(h>=14){
    z=cfg.height+Math.max(0,...adj.filter(v=>v<14).map(v=>v*.6));
    wall(X,Y,z);
   }else floor(X,Y,z,f,cfg.decor&&cfg.floorMap?cfg.floorMap(baseX+x,baseY+y):pattern(x+.5,y+.5,h));
   dirs.forEach(([dx,dy],i)=>{
    let v=adj[i];
    if(h>=14&&v<14)edge(X,Y,dx,dy,z,v*.6,'wall');
    if(h<14&&v===h-1)edge(X,Y,dx,dy,z,v*.6,'step');
    if(cfg.rails&&h<14&&v<h-1)edge(X,Y,dx,dy,z,v*.6,'rail');
   })
  }
  if(!cfg.detail)return;
  // Only short, level runs between two obstacles qualify as possible portals.
  if(cfg.arches)for(let vertical of [false,true])for(let row=1;row<15;row++){
   const at=(i,j=row)=>vertical?get(j,i):get(i,j);
   for(let start=1;start<14;start++){
    if(at(start-1)<14||at(start)>=14)continue;
    let end=start;while(end<16&&at(end)===at(start))end++;
    if(end>=16||at(end)<14||end-start<2||end-start>5)continue;
    const pass=d=>Array.from({length:end-start},(_,i)=>Math.abs(at(start+i,row+d)-at(start))<=1).every(Boolean);
    if(!pass(1)||!pass(-1))continue;
    if(at(start-1,row+1)>=14&&at(end,row+1)>=14)continue;
    let mid=(start+end)/2;
    arch(ox+(vertical?row+.5:mid),oy+(vertical?mid:row+.5),vertical,end-start,at(start)*.6);
   }
  }
  if(cfg.columns)for(let [type,,,,cam,u,v,g,k,height] of instances){
   if(type!==9&&type!==10)continue;
   for(let j=0;j<=k;j++){
    let P=v+u-26.5+(height??0)/2-(type===10?2*j:0),Q=v-u+3.5+(height??0)/2-(type===9?2*j:0);
    let [i,l]=[[P,Q],[Q,16-P],[16-P,16-Q],[16-Q,P]][cam];
    if(n===22){i=u===20?1:15;l=6.5+j*2}
    if(n===23){i=u===15?12.5:3.5;l=13.5-j*2}
    if(i<0||l<0||i>=16||l>=16)continue;
    let z=get(Math.floor(i),Math.floor(l));if(z>=14)continue;
    column(ox+i,oy+l,z*.6,g+3);count.colonne++;
   }
  }
 }
 return {build,count};
}
