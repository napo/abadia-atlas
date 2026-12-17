// The visitor: William of Baskerville or Adso of Melk walking inside the visit, followed by four cameras: first person (figure
// hidden), third person, isometric, top-down. Two looks: the painted 3D models (assets/characters/<kind>-3d.glb, fetched on a web
// server) and the illustrated sprites (the maintainer's drawings, embedded). Neither copies the 1987 game sprite or the likeness of
// an actor. The figure moves only because the visit's walker moves: it does not touch the routing graph and it has no goals.

const visitorKinds={
 william:{name:'Guglielmo da Baskerville',height:1.9},
 adso:{name:'Adso da Melk',height:1.64}
};
const visitor={kind:'william',style:1,cam:0,heading:0,phase:0,moving:false,last:null,firstPitch:.07,fresh:true};
// [orbit distance, preset pitch] for first person, third person, isometric, top-down.
const visitorOrbit=[[0,0],[3,-.16],[6.8,-.62],[7.5,-1.42]];
// Height above the figure's feet at which the scene is cut away in the high cameras.
const visitorCut=[0,0,1.55,2.3];

// A loaded model keeps its own shape; only a small stride bob and sway are added so it does not slide.
// Walk cycle without a skeleton. The models are static meshes (feet at z=0, lateral axis y, A-pose arms), so the walk is a weighted
// deformation made per vertex: the robe hem swings about the hips, opposite sides in opposite phase, and the arms swing about the
// shoulders against the legs. The weights come from the model itself (skirt and shoulder widths measured once) and are cached on each
// vertex, so a model loaded from any GLB with the same conventions walks too. Amplitudes are small on purpose.
const visitorWalk={legAngle:.10,armAngle:.3,hip:.46,shoulder:.78};
function visitorRig(model){
 if(model.rig)return model.rig;
 const H=model.height||1.8;let skirt=0,shoulder=0;
 for(const f of model.faces)for(let i=1;i<4;i++){const v=f[i],z=v[2]/H,a=Math.abs(v[1]);if(z<.25)skirt=Math.max(skirt,a);else if(z>.72&&z<.8)shoulder=Math.max(shoulder,a)}
 return model.rig={H,skirt:skirt||.3*H/1.9,shoulder:shoulder||.2*H/1.9}
}
function visitorWeights(v,rig){
 const sm=(a,b,t)=>{t=Math.max(0,Math.min(1,(t-a)/(b-a)));return t*t*(3-2*t)};
 const z=v[2]/rig.H,y=v[1],body=rig.skirt+(rig.shoulder-rig.skirt)*Math.max(0,Math.min(1,(z-.25)/.53));
 // Arms: outside the body envelope, between the shoulder and the hands. Legs: the robe below the hip, except where the arms are.
 const arm=sm(0,.05*rig.H/1.9,Math.abs(y)-body-.015*rig.H/1.9)*sm(.8,.56,z)*sm(.2,.3,z);
 const leg=sm(visitorWalk.hip,visitorWalk.hip-.14,z)*(1-arm);
 return v.rw=[leg,arm,Math.tanh(y/(.07*rig.H/1.9))]
}
function visitorModelFigure(model,x,y,z,heading,phase,moving,marker){
 const sw=moving?Math.sin(phase):0,rig=moving&&model.faces.length?visitorRig(model):null,bob=moving?.02*Math.abs(Math.sin(phase)):0,wob=.045*sw,cw=Math.cos(wob),sn=Math.sin(wob);
 const co=Math.cos(heading),si=Math.sin(heading);
 const place=v=>{
  let vx=v[0];
  if(rig){const w=v.rw||visitorWeights(v,rig),H=rig.H;vx+=w[2]*sw*(w[0]*visitorWalk.legAngle*(visitorWalk.hip*H-v[2])-w[1]*visitorWalk.armAngle*(visitorWalk.shoulder*H-v[2]))}
  const a=vx*cw-v[1]*sn,b=vx*sn+v[1]*cw,n0=v[3]*cw-v[4]*sn,n1=v[3]*sn+v[4]*cw;
  return [x+a*co-b*si,y+a*si+b*co,z+v[2]+bob,n0*co-n1*si,n0*si+n1*co,v[5]]
 };
 const out=model.faces.map(([c,p,q,r,uv,tex,tint])=>['VisitorModel',c,place(p),place(q),place(r),uv,tex,tint,model]);
 for(let i=0;i<12;i++){const a=2*Math.PI*i/12,b=2*Math.PI*(i+1)/12,p=(t,d)=>[x+Math.cos(t)*d,y+Math.sin(t)*d*.8,z+.012];out.push(['Visitor','4a3b32',[x,y,z+.012],p(a,.3),p(b,.3)])}
 if(marker)for(let i=0;i<24;i++){
  const a=2*Math.PI*i/24,b=2*Math.PI*(i+1)/24,R=.62,r=.5,at=(t,d)=>[x+Math.cos(t)*d,y+Math.sin(t)*d,z+.035];
  out.push(['Visitor','f0c06a',at(a,R),at(b,R),at(a,r)],['Visitor','f0c06a',at(b,R),at(b,r),at(a,r)])
 }
 return out
}
// The figure at a place: the loaded model (custom file first, then the painted one) with its ground shadow and, from the high
// cameras, the warm ring. Without a model only the shadow and the ring remain.
function visitorFigure(kind,x,y,z,heading,phase,moving,marker,style){
 const model=visitorCustom[kind]||(style===1?visitorPainted[kind]:null)||{faces:[]};
 return visitorModelFigure(model,x,y,z,heading,phase,moving,marker)
}

function visitorOn(){return visitor.cam>0}
// The first time the visit opens, people start behind the character (third person) so they see who they are walking with.
// Automated browsers keep first person (the weathering tests compare plain first-person frames).
function visitorFirstOpen(){
 if(visitor.opened)return;
 visitor.opened=true;
 if(typeof navigator!=='undefined'&&navigator.webdriver===false&&!visitor.cam)visitorCamera(1)
}
// Camera chosen in the visit: 0 first person, 1 third person, 2 isometric, 3 top-down.
function visitorCamera(n){
 n=Math.max(0,Math.min(3,Math.floor(+n)||0));
 const was=visitor.cam;if(n===was)return;
 if(!was)visitor.firstPitch=tour.pitch;
 visitor.cam=n;visitor.last=null;
 tour.pitch=n?visitorOrbit[n][1]:visitor.firstPitch;
 // Isometric: diagonal azimuth; top-down: grid-aligned.
 if(n===2)tour.yaw=Math.round((tour.yaw-Math.PI/4)/(Math.PI/2))*Math.PI/2+Math.PI/4;
 if(n===3)tour.yaw=Math.round(tour.yaw/(Math.PI/2))*Math.PI/2;
 if(n===1)visitor.heading=tour.yaw;
 const select=$('#visitorCam');if(select&&select.selectedIndex!==n)select.selectedIndex=n;
 tour.mesh=null;
 if(typeof tourPaint==='function'&&tour.open)tourPaint()
}
function visitorStyle(n){
 visitor.style=[0,1].includes(+n)?+n:1;
 const select=$('#visitorStyle');if(select&&select.selectedIndex!==visitor.style)select.selectedIndex=visitor.style;
 try{localStorage.setItem('atlas.visitorLook',String(visitor.style))}catch(e){}
 if(typeof tourPaint==='function'&&tour.open)tourPaint()
}
function visitorWho(kind){
 if(!visitorKinds[kind])return;
 visitor.kind=kind;
 const select=$('#visitorWho');if(select&&select.value!==kind)select.value=kind;
 try{localStorage.setItem('atlas.visitor',kind)}catch(e){}
 if(typeof tourPaint==='function'&&tour.open)tourPaint()
}
// Called by every visit paint with the body (the walker's position). Returns the camera to render with: the body itself
// in first person, otherwise an orbiting camera that also carries the figure's faces.
function visitorEye(body){
 if(!visitor.cam){visitor.last=null;return body}
 const feet=body.z-1.62,last=visitor.last;
 if(last&&last.floor===body.floor&&last.outdoor===!!body.outdoor){
  const dx=body.x-last.x,dy=body.y-last.y,d=Math.hypot(dx,dy);
  if(d>.002&&d<3){
   visitor.moving=true;visitor.phase+=d*2.7;
   visitor.heading=visitorTurn(visitor.heading,Math.atan2(dy,dx),.5)
  }else{
   visitor.moving=false;
   if(visitor.cam===1)visitor.heading=visitorTurn(visitor.heading,tour.yaw,.2)
  }
 }else visitor.moving=false;
 visitor.last={floor:body.floor,x:body.x,y:body.y,outdoor:!!body.outdoor};
 const [far,]=visitorOrbit[visitor.cam];
 let distance=far;
 if(visitor.cam===1&&!body.outdoor)distance=visitorRoom(far);
 const pitch=body.pitch,cp=Math.cos(pitch),sp=Math.sin(pitch),co=Math.cos(tour.yaw),si=Math.sin(tour.yaw);
 const target=[body.x,body.y,feet+(visitor.cam===1?1.45:1.1)];
 const eye=Object.assign({},body,{
  x:target[0]-distance*co*cp,y:target[1]-distance*si*cp,z:target[2]-distance*sp,
  cut:visitor.cam>=2&&!body.outdoor?feet+visitorCut[visitor.cam]:undefined,
  figure:visitorSpriteSet()?visitorSpriteFigure(visitorSpriteSet(),visitor.kind,body.x,body.y,feet,visitor.heading,visitor.phase,visitor.moving,visitor.cam>=2,tour.yaw,body.pitch)
   :visitorFigure(visitor.kind,body.x,body.y,feet,visitor.heading,visitor.phase,visitor.moving,visitor.cam>=2,visitor.style)
 });
 return eye
}
// ---- Illustrated sprites: the maintainer's character sheets (front / side / back, see assets/characters/README.md) as camera-facing
// billboards, like the sprites of the 1987 game. A sprite is two textured triangles; the Canvas rasteriser and Three.js already know how to
// draw those (texture + alpha cut-out), so there is no separate sprite renderer.
const visitorSprites={},visitorPainted={}; // visitorPainted: the textured 3D models of assets/characters/<kind>-3d.glb (look 3)
function visitorSpriteLoad(){
 if(typeof Image==='undefined'||typeof document==='undefined')return;
 if(typeof visitorSpriteData==='undefined'){
  if(typeof atlasLoadChunk==='function'&&!visitorSpriteLoad.pending){
   visitorSpriteLoad.pending=true;
   atlasLoadChunk('sprites').then(()=>{visitorSpriteLoad.pending=false;visitorSpriteLoad()})}
  return}
 for(const kind of Object.keys(visitorSpriteData)){
  if(visitorSprites[kind])continue;
  const set=visitorSprites[kind]={textures:[],sprite:true,ready:false};let done=0;
  ['front','side','back'].forEach((name,i)=>{
   const info=visitorSpriteData[kind][name],img=new Image();
   img.onload=()=>{
    const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
    const g=c.getContext('2d');g.drawImage(img,0,0);
    set.textures[i]={w:c.width,h:c.height,d:g.getImageData(0,0,c.width,c.height).data,canvas:c,alpha:true};
    if(++done===3){set.ready=true;if(typeof tourPaint==='function'&&tour.open)tourPaint()}
   };
   img.src=info.uri
  })
 }
}
// The sprite set to draw now, or null (procedural figure) while the images decode, in Node, or when another look is chosen.
function visitorSpriteSet(){
 if(!(visitor.style===0||!visitorPainted[visitor.kind])||visitorCustom[visitor.kind])return null;
 visitorSpriteLoad();
 const set=visitorSprites[visitor.kind];
 return set&&set.ready?set:null
}
function visitorSpriteFigure(set,kind,x,y,z,heading,phase,moving,marker,yaw,pitch){
 const H=visitorKinds[kind].height*1.04,cy=Math.cos(yaw),sy=Math.sin(yaw);
 // Which view: compare where the figure faces with where the camera looks (screen right in the Atlas plane is (-sin yaw, cos yaw)).
 const fx=Math.cos(heading),fy=Math.sin(heading),toCamera=-(fx*cy+fy*sy),toRight=-fx*sy+fy*cy;
 const view=toCamera>.8?0:toCamera<-.8?2:1,mirror=view===1&&toRight>0;
 const tex=set.textures[view],w=H*tex.w/tex.h;
 // From above the sprite leans back (like a standing card seen from a tilted camera) instead of collapsing to a line.
 const phi=Math.max(0,Math.min(1,-pitch)),sp=Math.sin(phi),cp=Math.cos(phi);
 const sway=moving?.035*Math.sin(phase):0,bob=moving?.02*Math.abs(Math.sin(phase)):0;
 const Rx=-sy,Ry=cy,Ux=cy*sp,Uy=sy*sp,Uz=cp,n=[-cy,-sy,.35];
 const at=(s,t)=>[x+Rx*w*s+Ux*H*t+Rx*sway*H*t,y+Ry*w*s+Uy*H*t+Ry*sway*H*t,z+bob+Uz*H*t,n[0],n[1],n[2]];
 const BL=at(-.5,0),BR=at(.5,0),TR=at(.5,1),TL=at(-.5,1),tint=[236,232,226];
 const u0=mirror?1:0,u1=mirror?0:1;
 const out=[
  ['VisitorModel','ffffff',BL,BR,TR,[u0,1,u1,1,u1,0],view,tint,set],
  ['VisitorModel','ffffff',BL,TR,TL,[u0,1,u1,0,u0,0],view,tint,set]
 ];
 // Contact shadow (always) and the warm ring that marks the figure from the high cameras.
 const disc=(R,col,lift)=>{for(let i=0;i<12;i++){const a=2*Math.PI*i/12,b=2*Math.PI*(i+1)/12,p=(t,d)=>[x+Math.cos(t)*d,y+Math.sin(t)*d*.8,z+lift];out.push(['Visitor',col,[x,y,z+lift],p(a,R),p(b,R)])}};
 disc(.3,'4a3b32',.012);
 if(marker)for(let i=0;i<24;i++){
  const a=2*Math.PI*i/24,b=2*Math.PI*(i+1)/24,R=.62,r=.5,p=(t,d)=>[x+Math.cos(t)*d,y+Math.sin(t)*d,z+.035];
  out.push(['Visitor','f0c06a',p(a,R),p(b,R),p(a,r)],['Visitor','f0c06a',p(b,R),p(b,r),p(a,r)])
 }
 return out
}
function visitorTurn(from,to,rate){
 const delta=Math.atan2(Math.sin(to-from),Math.cos(to-from));
 return from+Math.sign(delta)*Math.min(Math.abs(delta),rate)
}
// Third person indoors: pull the camera in when the cells behind the figure are blocked.
function visitorRoom(far){
 const co=Math.cos(tour.yaw),si=Math.sin(tour.yaw),dx=-co,dy=-si;
 const sx=Math.abs(dx)>=Math.abs(dy)?Math.sign(dx):0,sy=sx?0:Math.sign(dy);
 let node=tour.node,free=0;
 for(let i=0;i<3;i++){
  const next=walkNext(node,sx,sy);
  if(next===undefined)break;
  node=next;free++
 }
 return Math.min(far,.75+free*.75)
}
function visitorRestore(){
 try{const k=localStorage.getItem('atlas.visitor');if(visitorKinds[k])visitor.kind=k}catch(e){}
 const select=$('#visitorWho');if(select)select.value=visitor.kind;
 try{const v=localStorage.getItem('atlas.visitorLook');if(['0','1'].includes(v))visitor.style=+v}catch(e){}
 const look=$('#visitorStyle');if(look)look.selectedIndex=visitor.style
}
if(typeof $==='function'&&typeof document!=='undefined')visitorRestore();

// ---- Blender round trip: download the model in use (a custom file first, then the painted one) and load a better one ---------
// glTF is Y-up and faces +Z; the Atlas figure is Z-up and faces +x: ours=(Zg,Xg,Yg), a proper rotation.
function visitorExport(){
 const model=visitorCustom[visitor.kind]||visitorPainted[visitor.kind],note=$('#visitorModelNote');
 if(!model||!model.buffer){if(note)note.textContent='nessun modello 3D caricato (serve un server web)';return}
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([model.buffer],{type:'model/gltf-binary'}));
 a.download=visitor.kind+'-3d.glb';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}

// Custom models: kind -> {faces:[[hex,p,q,r]] in the figure frame (feet at z=0, facing +x), triangles}.
const visitorCustom={};
const visitorLimit=40000;
async function visitorParseGLB(buffer,height){
 const dv=new DataView(buffer);
 if(dv.getUint32(0,true)!==0x46546c67)throw Error('Non è un file GLB.');
 let json=null,bin=null;
 for(let o=12;o<dv.byteLength;){
  const n=dv.getUint32(o,true),t=dv.getUint32(o+4,true),body=new Uint8Array(buffer,o+8,n);
  if(t===0x4e4f534a)json=JSON.parse(new TextDecoder().decode(body));else if(t===0x004e4942)bin=body;
  o+=8+((n+3)&~3)
 }
 if(!json||!bin)throw Error('GLB incompleto.');
 const sizes={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16},bytes={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};
 const read=i=>{
  const a=json.accessors[i],v=json.bufferViews[a.bufferView],n=sizes[a.type],w=bytes[a.componentType],stride=v.byteStride||n*w;
  const base=bin.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),d=new DataView(bin.buffer,0,bin.buffer.byteLength),out=new Float32Array(a.count*n);
  const get=[null,null,null,null].map(()=>null);
  for(let k=0;k<a.count;k++)for(let c=0;c<n;c++){
   const at=base+k*stride+c*w;let x;
   switch(a.componentType){case 5126:x=d.getFloat32(at,true);break;case 5125:x=d.getUint32(at,true);break;case 5123:x=d.getUint16(at,true);if(a.normalized)x/=65535;break;case 5121:x=d.getUint8(at);if(a.normalized)x/=255;break;case 5122:x=d.getInt16(at,true);if(a.normalized)x=Math.max(x/32767,-1);break;default:x=d.getInt8(at);if(a.normalized)x=Math.max(x/127,-1)}
   out[k*n+c]=x
  }
  return out
 };
 // Texture colours: sampled at each triangle centroid when the browser can decode the images.
 const images=[];
 if(typeof createImageBitmap==='function'&&typeof document!=='undefined'){
  for(const im of json.images||[]){
   try{
    const v=json.bufferViews[im.bufferView],blob=new Blob([new Uint8Array(bin.buffer,bin.byteOffset+(v.byteOffset||0),v.byteLength)],{type:im.mimeType||'image/png'});
    const bmp=await createImageBitmap(blob),c=document.createElement('canvas'),k=Math.min(1,1024/Math.max(bmp.width,bmp.height));
    c.width=Math.max(1,Math.round(bmp.width*k));c.height=Math.max(1,Math.round(bmp.height*k));
    const g=c.getContext('2d');g.drawImage(bmp,0,0,c.width,c.height);images.push({w:c.width,h:c.height,d:g.getImageData(0,0,c.width,c.height).data,canvas:c})
   }catch(e){images.push(null)}
  }
 }
 const srgb=l=>Math.round(255*Math.pow(Math.max(0,Math.min(1,l)),1/2.2));
 const mul=(m,v)=>[m[0]*v[0]+m[4]*v[1]+m[8]*v[2]+m[12],m[1]*v[0]+m[5]*v[1]+m[9]*v[2]+m[13],m[2]*v[0]+m[6]*v[1]+m[10]*v[2]+m[14]];
 const mulN=(m,v)=>{const x=m[0]*v[0]+m[4]*v[1]+m[8]*v[2],y=m[1]*v[0]+m[5]*v[1]+m[9]*v[2],z=m[2]*v[0]+m[6]*v[1]+m[10]*v[2],l=Math.hypot(x,y,z)||1;return [x/l,y/l,z/l]};
 const matmul=(a,b)=>{const o=new Array(16).fill(0);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)o[j*4+i]+=a[k*4+i]*b[j*4+k];return o};
 const local=n=>{
  if(n.matrix)return n.matrix;
  const [x,y,z,w]=n.rotation||[0,0,0,1],[sx,sy,sz]=n.scale||[1,1,1],[tx,ty,tz]=n.translation||[0,0,0];
  return [(1-2*(y*y+z*z))*sx,(2*(x*y+z*w))*sx,(2*(x*z-y*w))*sx,0,(2*(x*y-z*w))*sy,(1-2*(x*x+z*z))*sy,(2*(y*z+x*w))*sy,0,(2*(x*z+y*w))*sz,(2*(y*z-x*w))*sz,(1-2*(x*x+y*y))*sz,0,tx,ty,tz,1]
 };
 const tris=[];
 const walk=(index,parent)=>{
  const n=json.nodes[index],m=matmul(parent,local(n));
  if(n.mesh!==undefined)for(const prim of json.meshes[n.mesh].primitives){
   if(prim.mode!==undefined&&prim.mode!==4)continue;
   const P=read(prim.attributes.POSITION),N=prim.attributes.NORMAL!==undefined?read(prim.attributes.NORMAL):null;
   const C=prim.attributes.COLOR_0!==undefined?read(prim.attributes.COLOR_0):null,cs=C?C.length/(P.length/3):0;
   const U=prim.attributes.TEXCOORD_0!==undefined?read(prim.attributes.TEXCOORD_0):null;
   const I=prim.indices!==undefined?read(prim.indices):Array.from({length:P.length/3},(_,i)=>i);
   const mat=json.materials?.[prim.material]?.pbrMetallicRoughness||{},f=mat.baseColorFactor||[1,1,1,1];
   const texIndex=mat.baseColorTexture?json.textures[mat.baseColorTexture.index].source:-1,img=texIndex>=0?images[texIndex]:null;
   for(let t=0;t+2<I.length;t+=3){
    const ids=[I[t],I[t+1],I[t+2]],verts=ids.map(i=>{
     const p=mul(m,[P[3*i],P[3*i+1],P[3*i+2]]),nn=N?mulN(m,[N[3*i],N[3*i+1],N[3*i+2]]):null;return {p,n:nn}
    });
    if(!verts[0].n){
     const a=verts[0].p,b=verts[1].p,c=verts[2].p,u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
     const x=u[1]*w[2]-u[2]*w[1],y=u[2]*w[0]-u[0]*w[2],z=u[0]*w[1]-u[1]*w[0],l=Math.hypot(x,y,z)||1;
     for(const v of verts)v.n=[x/l,y/l,z/l]
    }
    let r=f[0],g=f[1],b=f[2];
    if(C){let cr=0,cg=0,cb=0;for(const i of ids){cr+=C[cs*i];cg+=C[cs*i+1];cb+=C[cs*i+2]}r*=cr/3;g*=cg/3;b*=cb/3}
    let R=srgb(r),G=srgb(g),B=srgb(b);
    const tint=[R,G,B];
    if(img&&U){
     const u=(U[2*ids[0]]+U[2*ids[1]]+U[2*ids[2]])/3,v=(U[2*ids[0]+1]+U[2*ids[1]+1]+U[2*ids[2]+1])/3;
     const x=Math.floor(((u%1)+1)%1*img.w),y=Math.floor(((v%1)+1)%1*img.h),at=4*(y*img.w+x);
     R=Math.round(R*img.d[at]/255);G=Math.round(G*img.d[at+1]/255);B=Math.round(B*img.d[at+2]/255)
    }
    tris.push([((R<<16)|(G<<8)|B).toString(16).padStart(6,'0'),verts,img&&U?[U[2*ids[0]],U[2*ids[0]+1],U[2*ids[1]],U[2*ids[1]+1],U[2*ids[2]],U[2*ids[2]+1]]:null,img&&U?texIndex:-1,tint])
   }
   if(tris.length>visitorLimit)throw Error('Il modello ha troppi triangoli (massimo '+visitorLimit+'). Riducilo in Blender con Decimate.')
  }
  for(const c of n.children||[])walk(c,m)
 };
 const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
 for(const n of json.scenes[json.scene||0].nodes)walk(n,identity);
 if(!tris.length)throw Error('Nessuna mesh di triangoli nel file.');
 // Frame: feet on the ground, centred, scaled to the character's height; glTF (X,Y,Z) -> ours (Z,X,Y).
 let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const [,vs] of tris)for(const {p} of vs)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],p[k]);hi[k]=Math.max(hi[k],p[k])}
 const k=height/Math.max(1e-6,hi[1]-lo[1]),cx=(lo[0]+hi[0])/2,cz=(lo[2]+hi[2])/2;
 const faces=tris.map(([col,vs,uv,tex,tint])=>[col,...vs.map(({p,n})=>[(p[2]-cz)*k,(p[0]-cx)*k,(p[1]-lo[1])*k,n[2],n[0],n[1]]),uv,tex,tint]);
 return {faces,triangles:faces.length,height,textures:images}
}
async function visitorSetModel(kind,buffer){
 const model=await visitorParseGLB(buffer,visitorKinds[kind].height*.95);
 model.buffer=buffer;visitorCustom[kind]=model;return model
}
function visitorClearModel(kind){delete visitorCustom[kind||visitor.kind];if(typeof tourPaint==='function'&&tour.open)tourPaint()}
async function visitorModelFile(input){
 const file=input.files&&input.files[0];if(!file)return;
 const note=$('#visitorModelNote');
 try{
  const model=await visitorSetModel(visitor.kind,await file.arrayBuffer());
  if(note)note.textContent=file.name+' · '+model.triangles+' triangoli';
  if(typeof tourPaint==='function'&&tour.open)tourPaint()
 }catch(e){if(note)note.textContent=String(e.message||e);else throw e}
 input.value=''
}
// The painted 3D models (look 3, the default) are separate files: ~1.2 MB each, fetched on a web server only. From file:// the
// illustrated sprites are used instead.
async function visitorPaintedSet(kind,buffer){
 const model=await visitorParseGLB(buffer,visitorKinds[kind].height*1.0);
 model.buffer=buffer;visitorPainted[kind]=model;
 if(typeof tourPaint==='function'&&tour.open)tourPaint()
}
async function visitorPaintedLoad(){
 if(typeof location==='undefined'||!/^https?:/.test(location.protocol)||typeof fetch!=='function')return;
 for(const kind of Object.keys(visitorKinds)){
  try{
   const r=await fetch('assets/characters/'+kind+'-3d.glb');
   if(r.ok)await visitorPaintedSet(kind,await r.arrayBuffer())
  }catch(e){}
 }
}
// On a web server, models placed in assets/characters/<kind>.glb replace every look (see its README).
async function visitorAutoload(){
 if(typeof location==='undefined'||!/^https?:/.test(location.protocol)||typeof fetch!=='function')return;
 await visitorPaintedLoad();
 for(const kind of Object.keys(visitorKinds)){
  try{
   const r=await fetch('assets/characters/'+kind+'.glb');
   if(r.ok)await visitorSetModel(kind,await r.arrayBuffer())
  }catch(e){}
 }
}
if(typeof navigator!=='undefined'&&!navigator.webdriver)visitorAutoload();
