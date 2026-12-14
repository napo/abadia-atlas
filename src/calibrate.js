// Orthographic silhouette fitting on a 4x4 sample grid per CPC tile.
function shape(t,p,q){
 tris=[];prototype(t,p,q)
 const pts=[...new Set(tris.flatMap(face=>face.slice(2)))],idx=new Map(pts.map((v,i)=>[v,i]))
 return {pts,faces:tris.map(f=>[idx.get(f[2]),idx.get(f[3]),idx.get(f[4])])}
}
function regression(rows){
 // Least squares with small ridge on the two parameter slopes.
 let a=[[0,0,0,0,0],[0,.01,0,0,0],[0,0,.01,0,0]];
 for(let r of rows){
  const v=[1,r.p,r.q,...r.center]
  for(let i=0;i<3;i++)for(let j=0;j<5;j++)a[i][j]+=v[i]*v[j]
 }
 for(let i=0;i<3;i++){
  const d=a[i][i];a[i]=a[i].map(x=>x/d);
  for(let j=0;j<3;j++)if(j!==i){const c=a[j][i];a[j]=a[j].map((x,k)=>x-c*a[i][k])}
 }
 return [3,4].map(k=>a.map(r=>+r[k].toFixed(6)))
}
function renderMask(row,params,coeff){
 const [sx,sy,sz,swap]=params;
 const [cx,cy]=coeff.map(([a,b,c])=>a+row.p*b+row.q*c)
 let lo=Infinity,hi=-Infinity,down=-Infinity,up=Infinity;
 const points=row.mesh.pts.map(([x,y,z])=>{
  const u=(swap?-1:1)*2*(x*sx-y*sy),v=2*(x*sx+y*sy-z*sz/.6)
  lo=Math.min(lo,u);hi=Math.max(hi,u);up=Math.min(up,v);down=Math.max(down,v);return [u,v]
 })
 const du=4*cx-(lo+hi)/2,dv=4*cy-(up+down)/2;
 for(let pt of points){pt[0]+=du;pt[1]+=dv}
 const seen=new Set()
 for(const [a,b,c] of row.mesh.faces){
  const [x,y]=points[a],[u,v]=points[b],[i,j]=points[c],det=(u-x)*(j-y)-(i-x)*(v-y);
  if(Math.abs(det)<1e-10)continue
  const right=Math.ceil(Math.max(x,u,i)),bottom=Math.ceil(Math.max(y,v,j)),left=Math.floor(Math.min(x,u,i))
  for(let h=Math.floor(Math.min(y,v,j));h<bottom;h++)for(let w=left;w<right;w++){
   const A=((w+.5-x)*(j-y)-(i-x)*(h+.5-y))/det,B=((u-x)*(h+.5-y)-(w+.5-x)*(v-y))/det;
   if(A>=-1e-9&&B>=-1e-9&&A+B<=1.000000001)seen.add(w*2048+h)
  }
 }
 const nativeU=du/4,nativeV=dv/4;
 return {seen,nativeU,nativeV}
}
function score(row,params,coeff){
 const pred=renderMask(row,params,coeff);
 let hits=0;for(let key of pred.seen)if(row.target.has(key))hits++;
 return hits/(row.target.size+pred.seen.size-hits||1)
}
const avg=values=>values.length?values.reduce((a,b)=>a+b)/values.length:null
function fitType(rows){
 const coeff=regression(rows)
 let sample=rows.slice().sort((a,b)=>a.target.size-b.target.size)
 if(sample.length>7)sample=Array.from({length:7},(_,i)=>sample[Math.round((sample.length-1)*i/6)])
 let cache=new Map()
 function evaluate(params){
  let key=params.join()
  if(!cache.has(key))cache.set(key,avg(sample.map(r=>score(r,params,coeff))))
  return cache.get(key)
 }
 let best=[1,1,1,0]
 for(let swap of [0,1]){
  let pars=[1,1,1,swap]
  for(let size of [.5,.75,1.25,1.5,2]){
   let test=[size,size,size,swap];if(evaluate(test)>evaluate(pars))pars=test
  }
  for(let pass of [0,1])for(let dim of [0,2,1]){
   if(dim===1&&[9,10,19,20,59,60,61,75,76,77,87].includes(rows[0].t))continue
   let initial=pars[dim]
   for(let size of pass?[initial-.125,initial+.125]:[.25,.5,.75,1,1.25,1.5,2,2.5,3]){
    if(size<.25||size>3)continue;
    let test=pars.slice();test[dim]=size;if(dim===0&&[9,10,19,20,59,60,61,75,76,77,87].includes(rows[0].t))test[1]=size;if(evaluate(test)>evaluate(pars))pars=test
   }
  }
  if(evaluate(pars)>evaluate(best))best=pars
 }
 return {params:best,coeff}
}
function calibrate(){
 const groups={},fitted={},base=[1,1,1,0],details={}
 for(let type of Object.keys(labels)){
  let t=+type,cache=new Map()
  const rows=data.filter(r=>r[0]===t).map(r=>{
   const [,n,,o,,,,p,q]=r,key=n+'-'+o,mask=targets[key]
   if(!mask.length)throw Error('empty '+key)
   const xs=mask.map(v=>v[0]),ys=mask.map(v=>v[1])
   const center=[xs,ys].map(l=>(Math.min(...l)+Math.max(...l)+1)/8)
   if(!cache.has(p*8+q))cache.set(p*8+q,shape(t,p,q))
   return {t,n,o,p,q,key,center,target:new Set(mask.map(([i,j])=>i*2048+j)),mesh:cache.get(p*8+q)}
  })
  let screens=[...new Set(rows.map(r=>r.n))].sort((a,b)=>a-b)
  let hold=new Set(screens.length>1?screens.filter((v,i)=>i%5===0):[])
  let train=rows.filter(r=>!hold.has(r.n)),test=rows.filter(r=>hold.has(r.n))
  let model=fitType(train)
  const {params,coeff}=model
  for(let r of rows){
   let before=score(r,base,coeff),after=score(r,params,coeff),{nativeU,nativeV}=renderMask(r,params,coeff);
   details[r.key]={t,n:r.n,o:r.o,split:hold.has(r.n)?'test':'train',before,after,nativeU,nativeV}
  }
  const mean=(part,k)=>avg(part.map(r=>details[r.key][k]))
  fitted[t]={...model,screens:screens.length,hold:[...hold],train:train.length,test:test.length,trainIoU:mean(train,'after'),baseIoU:mean(test,'before'),testIoU:mean(test,'after')}
 }
 return {fitted,details}
}
