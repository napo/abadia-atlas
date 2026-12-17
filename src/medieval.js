// Periodic colour, micro-occlusion, roughness and height, generated locally.
const surfacesByColor=new Map();
for(const [kind,colors] of Object.entries({
 masonry:'b06c48 a4563c a45840 c2ab8b b38b63 86533c',
 limestone:'dfc8a4 ba9877 d7b995 ac8e6e b39471 c4a583 ccb18e c8ac89 ad8a68 e3b57f d7b688 efd5a2 f6d79e dfb47b c08051 ecd5a4 cfaa78 eccb93 dcb584 ebc697 f2d5a1 b58a54 e8c694 c99b66 dab17e ffdfa4 edd09b e4bc83 d1a878 deb581 a87852 a77553 bd9565 99704c e3b57f cda77f edc891 c9a783 d6b38d f6d69d dfae72 f5ce90 c8965c',
 oak:'925831 66381f bb824d 765035 543521 8d5130 a9693b 945733 6c4a26 a87449 b47b50 c69262 815234 78452f 583323',
 iron:'373433 434047 514841 352e2b',
 clay:'934d38 d8c6a9 bd8660 bc6a42',
 flagstone:'509497 8bbfb0 95b7d2 51757b'
}))for(const key of colors.split(' '))surfacesByColor.set(key,kind);
const historicPalette={
 masonry:[164,137,107],limestone:[213,185,143],oak:[138,83,44],
 iron:[105,99,90],clay:[160,102,72],flagstone:[133,132,117],
 // Landscape kinds: weathered roof tile, living ground and foliage, all procedural.
 roof:[132,82,62],ground:[100,102,76],foliage:[70,88,62]
};
function patina(kind,N){
 const tile=new Uint8Array(N*N*4),relief=new Uint8Array(tile.length);
 const hash=(x,y)=>{let h=Math.imul(x,1597334677)^Math.imul(y,3812015801);h=Math.imul(h^(h>>>16),2246822519);return ((h^(h>>>13))>>>0)/4294967296};
 const mix=(a,b,t)=>a+(b-a)*t;
 function noise(u,v,n,m=n){
  let x=u*n,y=v*m,i=Math.floor(x),j=Math.floor(y);
  x-=i;y-=j;x*=x*(3-2*x);y*=y*(3-2*y);
  const a=i%n,b=j%m,c=(i+1)%n,d=(j+1)%m;
  return mix(mix(hash(a,b),hash(c,b),x),mix(hash(a,d),hash(c,d),x),y)
 }
 const rgb=historicPalette[kind],clamp=x=>Math.max(0,Math.min(255,Math.round(x)));
 const grid=kind==='masonry'?[4,7]:kind==='clay'?[6,6]:kind==='flagstone'?[4,4]:kind==='roof'?[9,7]:null;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const u=x/N,v=y/N,i=4*(y*N+x);
  const fine=hash(x,y)-.5,fog=noise(u,v,8)-.5,grain=noise(u,v,64)-.5;
  let tone=1+.15*fog+.105*grain+.052*fine,bump=.62+.07*grain+.04*fine,ao=1,rough=.84+.1*grain;
  if(grid){
   const [cols,rows]=grid;
   const V=v*rows+.04*noise(u,v,13),j=Math.floor(V);
   const U=u*cols+(kind!=='clay'?hash(64,j%rows)*.8:0)+.035*noise(u,v,17),k=Math.floor(U);
   const gap=Math.min(U-k,1-U+k,V-j,1-V+j);
   const rim=Math.max(0,Math.min(1,(gap-.002)*39)),cell=hash(k%cols+20,j%rows+1);
   tone=mix(.946+.04*fine+.09*fog,tone+.082*(cell-.5),rim);
   bump=mix(.56,bump+.028*cell,rim);ao=.956+.044*rim;rough+=.07*(1-rim)
  }else if(kind==='oak'){
   const vein=noise(u,v,18,3),ring=Math.sin(6.283185*(u*46+vein*2+noise(u,v,7,2)));
   tone+=.28*(vein-.5)+.095*ring+.15*(noise(u,v,160,6)-.5);
   bump+=.05*ring;rough=.62+.09*ring
  }else if(kind==='iron'){
   rough=.4+.25*grain+.18*fog;tone+=.3*grain+.24*fine
  }else if(kind==='ground'){
   // Leaf litter, moss and damp soil in broad blotches over a fine grain: no tile rhythm.
   const litter=noise(u,v,5)-.5,moss=noise(u,v,11)-.5;
   tone+=.26*litter+.18*moss+.07*grain;bump+=.05*grain+.04*litter;rough=.95
  }else if(kind==='foliage'){
   // Clustered leaf masses: bright crowns, deep shadow between them.
   const clump=noise(u,v,14)-.5,leaf=noise(u,v,72)-.5;
   tone+=.62*clump+.3*leaf+.18*fine;bump+=.16*clump;ao=.72+.28*Math.max(0,clump*2+.5);rough=.9
  }
  for(let c=0;c<3;c++)tile[i+c]=clamp(rgb[c]*tone);
  tile[i+3]=255;relief[i]=clamp(ao*255);relief[i+1]=clamp(rough*255);relief[i+2]=clamp(bump*255);relief[i+3]=255
 }
 return {tile,relief,N}
}
function historicUV(kind,X,Y,Z){
 const s=kind==='masonry'?5:kind==='oak'?2:kind==='limestone'?2.4:kind==='roof'?3.2:kind==='ground'?7:kind==='foliage'?2.6:4;
 return Math.abs(Z)>=Math.max(Math.abs(X),Math.abs(Y))?p=>[p[0]/s,p[1]/s]:
 Math.abs(X)>Math.abs(Y)?p=>[p[1]/s,-p[2]/s]:p=>[p[0]/s,-p[2]/s]
}
const timesOfDay=[
 {name:'Mattino',sun:0xffe6c6,power:3.1,sky:0xc9e0ff,fill:1.55,dir:[-.58,-.8,.74],fire:.12,bg:0x293d45},
 {name:'Vespro',sun:0xffae68,power:2.55,sky:0xb8c9f3,fill:.93,dir:[.88,-.65,.32],fire:1,bg:0x352e38},
 {name:'Notte',sun:0x9bbfff,power:.57,sky:0x95b5ff,fill:.43,dir:[.4,-.78,.85],fire:1.55,bg:0x101928}
];
function hearths(){
 const area=$('#extent').selectedIndex;
 if(area>=5&&area<=13)return [];
 if(area===24){
  const [,f,k,t,x,y,w,d,s,l]=spatial.portals[$('#openingId').selectedIndex];
  return [[x+(t?d+.46:.16),y+(t?.16:d+.46),6.6*f+s+1.48,1]]
 }
 if(area===23){
  const [f,t,x,y,w,d,g]=spatial.ceilings[$('#bay').selectedIndex];
  return [[.5,d*.75],[w-.5,d*.3]].map(([u,v])=>[x+(t?v:u),y+(t?u:v),6.6*f+g,0])
 }
 if(area>=14&&area<=20){
  const p=doorLines()[area-14];return [[p.x+1.3,p.y+1.3,p.z,0]]
 }
 if(area===21||area===22&&$('#uLevel').selectedIndex===0)return [];
 const floors=area===22?[0,1,2].slice(0,4-$('#uLevel').selectedIndex):area>=2&&area<=4?[area-2]:[0,1,2];
 const list=[];
 for(const [f,t,x,y,w,d,g] of spatial.ceilings){
  if(!floors.includes(f))continue;
  const X=x+(t?d*.5:.45),Y=y+(t?.45:d*.5),Z=g+f*(6.6+(area===0?Number($('#spacing').value):0));
  list.push([X,Y,Z,0])
 }

 return list
}
function medievalMaps(T,kind,N){
 const {tile,relief}=patina(kind,N);
 function tex(pixels,srgb=false){
  const t=new T.DataTexture(pixels,N,N);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
  if(srgb)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t
 }
 const heights=new Uint8Array(N*N);
 for(let i=0;i<heights.length;i++)heights[i]=relief[4*i+2];
 const bump=tex(heights);bump.format=T.RedFormat;bump.unpackAlignment=1;
 return {color:tex(tile,true),orm:tex(relief),bump}
}
function lightRig(T,scene,limit){
 const root=new T.Group();scene.add(root);
 const lamps=[];
 function add(mesh,x,y,z){
  mesh.position.set(x,-y,z);root.add(mesh);return mesh
 }
 for(let i=0;i<limit;i++){
  const flame=add(new T.Mesh(new T.SphereGeometry(.068,8,6),new T.MeshBasicMaterial({color:0xffdc83})),0,0,0);
  flame.scale.z=2;
  const stem=add(new T.Mesh(new T.CylinderGeometry(.065,.09,1,8),new T.MeshStandardMaterial({color:0xb9915d})),0,0,0);
  stem.rotation.x=Math.PI/2;
  const foot=add(new T.Mesh(new T.CylinderGeometry(.12,.22,.14,8),new T.MeshStandardMaterial({color:0x594337,metalness:.45,roughness:.5})),0,0,0);
  foot.rotation.x=Math.PI/2;
  const bracket=add(new T.Mesh(new T.BoxGeometry(1,1,.09),new T.MeshStandardMaterial({color:0x49392a,metalness:.5})),0,0,0);
  lamps.push({flame,stem,foot,bracket,light:add(new T.PointLight(0xff9c42,0,9,2),0,0,0)})
 }
 function place(time,eye){
  const list=eye?eye.lamps:candlePositions(limit);
  for(let i=0;i<limit;i++){
   const {flame,stem,foot,bracket,light}=lamps[i],p=list[i];
   flame.visible=stem.visible=foot.visible=!!p&&!(eye&&interiorLight.enabled);
   bracket.visible=!!p?.[3];light.intensity=0;
   if(!p)continue;
   const [x,y,z,torch]=p,h=torch?.72:1.13;
   if(torch){
    const t=spatial.portals[$('#openingId').selectedIndex][3];
    bracket.scale.set(t?.5:.11,t?.11:.5,1);
    bracket.position.set(x-(t?.23:0),-y+(t?0:.23),z+.06)
   }
   stem.scale.y=h;stem.position.set(x,-y,z+h/2);foot.position.set(x,-y,z+.065);
   flame.position.set(x,-y,z+h+.1);light.position.set(x,-y,z+h+.27);
   light.intensity=eye&&interiorLight.enabled?0:(torch?5.8:8.2)*time.fire
  }
 }
 return {place,root,dispose(){scene.remove(root);for(const obj of root.children)if(obj.isMesh){obj.geometry.dispose();obj.material.dispose()}}}
}
// The 2D preview samples the same albedo. Its lighting is evaluated in camera space.
let medievalPreview=false;
const canvasTiles=new Map();
function canvasFinish(kind){
 if(canvasTiles.has(kind))return canvasTiles.get(kind);
 const {tile,relief}=patina(kind,256),pixels=new Uint32Array(65536);
 let R=0,G=0,B=0;
 for(let i=0;i<65536;i++){
  const p=i*4,shade=relief[p]/255*(1+(relief[p+2]-relief[((i+255)&65535)*4+2])*.0016);
  const a=Math.min(255,tile[p]*shade)|0,b=Math.min(255,tile[p+1]*shade)|0,c=Math.min(255,tile[p+2]*shade)|0;
  R+=a;G+=b;B+=c;pixels[i]=a<<16|b<<8|c
 }
 const result={pixels,avg:(R>>16)<<16|(G>>16)<<8|(B>>16)};
 canvasTiles.set(kind,result);return result
}
function previewMedieval(){
 selectEngine(false);medievalPreview=true;engineLabel();render()
}
function candlePositions(limit){
 const area=$('#extent').selectedIndex;
 return hearths().sort((p,q)=>Math.hypot(p[0]-cx,p[1]-cy,p[2]-cz)-Math.hypot(q[0]-cx,q[1]-cy,q[2]-cz)).slice(0,limit)
}
function previewLights(project){
 const lamps=candlePositions(3),faces=[];
 const saved=tris;tris=faces;
 try{
  for(const [x,y,z,torch] of lamps){
   const h=z+(torch?.72:1.13);
   if(torch){
    const t=spatial.portals[$('#openingId').selectedIndex][3];
    box(x-(t?.47:.05),y-(t?.05:.47),z+.02,x+.05,y+.05,z+.11,'564034')
   }
   box(x-.075,y-.075,z,x+.075,y+.075,h,'bb8847');
   box(x-.15,y-.15,z,x+.15,y+.15,z+.13,'564034');
   for(let i=0;i<6;i++){
    const circle=j=>[x+.085*Math.cos(j*Math.PI/3),y+.085*Math.sin(j*Math.PI/3),h+.04];
    faces.push(['Light','ffef98',circle(i),circle(i+1),[x+.035,y,h+.29]])
   }
  }
 }finally{tris=saved}
 return {faces,lights:lamps.map(([x,y,z,t])=>project([x,y,z+(t?.99:1.4)]))}
}
