// The renderer is lazy. A detached WebGL surface is copied to the existing
// 2D canvas so pointer interaction, door annotations and PNG export are shared.
let gpu=null,threeActive=false,engRun=0,threeLib;
let candidate=null;
function disposeGpu(g){if(g){g.clear();g.renderer.dispose();g.renderer.forceContextLoss()}}
function resetProbe(){
 engRun++;const old=candidate;candidate=null;disposeGpu(old);
 $('#medHelp').hidden=$('#engProfile').selectedIndex!==1;
 $('#engTest').disabled=false;$('#engUse').disabled=true;
 $('#engUse').textContent=$('#medHelp').hidden?'Attiva Three.js':'Attiva Realistico medievale';
 $('#engResult').textContent='Valuta le prestazioni per attivare il profilo scelto.'
}
function chooseMedieval(){
 $('#engProfile').selectedIndex=1;resetProbe();$('#engDialog').showModal()
}
function closeBenchmark(){if(candidate||$('#engTest').disabled)resetProbe()}
function engineLabel(){
 const model=view===4,rich=model&&threeActive&&gpu?.quality>0;
 $('#engine').textContent=rich?'Motore · Medievale':threeActive&&model?'Motore · Three.js':'Motore · Canvas';
 $('#lightControl').hidden=!model||(!threeActive&&!medievalPreview&&$('#style').selectedIndex!==4);
 $('#finishAge').hidden=!model||(!threeActive&&!medievalPreview&&$('#style').selectedIndex!==4);
 $('#visitBtn').hidden=!model;$('#engine').hidden=!model;$('#realBtn').hidden=!model||rich;$('#daylight').hidden=!(rich||model&&medievalPreview);
 if(model&&medievalPreview)$('#engine').textContent='Canvas · Medievale';
 $('#style').hidden=(threeActive||medievalPreview)&&model;
 if(typeof journeyUpdate==='function')journeyUpdate()
}
function releaseEngine(){
 const old=gpu;gpu=null;threeActive=false;disposeGpu(old);resetProbe();engineLabel()
}
function engineError(message){
 releaseEngine();$('#engResult').textContent=message+' Canvas attivo.';
 $('#engine').textContent='Canvas · verifica WebGL'
}
function selectEngine(on,automatic){
 if(on&&(!candidate||$('#engUse').disabled))return;
 // A choice made in the dialog is remembered; the start-up choice is not.
 if(!automatic)try{localStorage.setItem('atlas.engine',on?'three':'canvas')}catch(e){}
 medievalPreview=false;
 engRun++;
 if(!on){releaseEngine();$('#engResult').textContent='Canvas attivo. Ripeti la prova per usare Three.js.'}
 else {const old=gpu;gpu=candidate;candidate=null;threeActive=true;disposeGpu(old);$('#engUse').disabled=true}
 $('#engTest').disabled=false;engineLabel();$('#engDialog').close();render()
}
async function loadThree(){
 if(threeLib)return threeLib;
 const block=$('#threeCode'),text=block.textContent.replaceAll('<\\/script','</script');
 if(!text.trim()&&block.dataset.src)return threeLib=await import(new URL(block.dataset.src,location.href).href);
 const url=URL.createObjectURL(new Blob([text],{type:'text/javascript'}));
 try{return threeLib=await import(url)}finally{URL.revokeObjectURL(url)}
}
function makeEngine(T,surface,gl,quality=0){
 const renderer=new T.WebGLRenderer({canvas:surface,context:gl,alpha:true,antialias:true});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,2200);
 const sun=new T.DirectionalLight(0xffe6c6,2.25);
 sun.castShadow=true;const dim=[1024,512,1024,2048][quality];sun.shadow.mapSize.set(dim,dim);
 sun.shadow.normalBias=.09;sun.shadow.bias=-.00015;
 const sky=new T.HemisphereLight(0xe4f2ff,0xd4b89b,1.7);
 scene.add(sun,sun.target,sky);
 const wearMaps=ageTextures(T),bake=bakedLight(T);
 const cache=new Map(),rig=quality?lightRig(T,scene,[0,1,3,5][quality]):null,atmo=atmosphereRig(T,scene);
 let lastTime=-1,center,radius,focus='';
 // Filmic tone mapping in every profile: highlights roll off instead of clipping,
 // which is most of the cinematic read. The medieval profile exposes a touch hotter.
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=quality?1.16:1.08;
 sun.shadow.radius=4;
 if(quality){
  sky.position.set(0,0,1);
  sun.shadow.normalBias=.035
 }
 const meshes=[];let source=null;
 function clear(){
  for(const m of meshes){scene.remove(m);m.geometry.dispose();if(!quality)m.material.map?.dispose();m.material.dispose()}
  meshes.length=0;source=null
 }
 const eyeCamera=new T.PerspectiveCamera(68,1,.065,1800);
 // The visitor is a small dynamic mesh rebuilt at each paint, drawn cartoon style: three-band toon shading plus a dark
 // outline (the back faces of a slightly inflated copy). It never casts shadows.
 let figure=null,outline=null,ramp=null,models=[],modelSource=null;
 // Dollhouse cut for the high cameras: a clipping plane shared by the scene materials only, so the figure stays whole.
 const cutPlanes=[];let cutOn=false;
 const modelTextures=new WeakMap();
 function figureGeo(faces,textured){
  const pos=new Float32Array(faces.length*9),col=new Float32Array(faces.length*9),nor=new Float32Array(faces.length*9),uvs=textured?new Float32Array(faces.length*6):null,color=new T.Color();
  let o=0,u=0;
  for(const f of faces){
   const key=f[1],p=f[2],q=f[3],r=f[4];
   // A textured model face carries its UVs (f[5]) and a tint (f[7]) that multiplies the texture.
   if(textured&&f[5]){color.setRGB(f[7][0]/255,f[7][1]/255,f[7][2]/255,T.SRGBColorSpace);const t=f[5];uvs.set([t[0],t[1],t[4],t[5],t[2],t[3]],u);u+=6}
   else{color.setHex(parseInt(key,16));if(textured)u+=6}
   // Faces carry analytic vertex normals (smooth shading); plain boxes fall back to the face normal.
   const ux=q[0]-p[0],uy=q[1]-p[1],uz=q[2]-p[2],vx=r[0]-p[0],vy=r[1]-p[1],vz=r[2]-p[2];
   let fx=uy*vz-uz*vy,fy=uz*vx-ux*vz,fz=ux*vy-uy*vx;const fl=Math.hypot(fx,fy,fz)||1;fx/=fl;fy/=fl;fz/=fl;
   for(const v of [p,r,q]){
    pos[o]=v[0];pos[o+1]=-v[1];pos[o+2]=v[2];col[o]=color.r;col[o+1]=color.g;col[o+2]=color.b;
    if(v.length>5){nor[o]=v[3];nor[o+1]=-v[4];nor[o+2]=v[5]}else{nor[o]=fx;nor[o+1]=-fy;nor[o+2]=fz}
    o+=3
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('color',new T.BufferAttribute(col,3));geo.setAttribute('normal',new T.BufferAttribute(nor,3));
  if(textured)geo.setAttribute('uv',new T.BufferAttribute(uvs,2));
  return geo
 }
 function figureSync(faces){
  if(!faces||!faces.length){
   for(const m of [figure,outline,...models])if(m){scene.remove(m);m.geometry.dispose();m.material.dispose()}
   figure=outline=null;models=[];modelSource=null;if(ramp){ramp.dispose();ramp=null}return
  }
  const body=faces.filter(f=>f[0]==='Visitor'),line=faces.filter(f=>f[0]==='VisitorLine'),loaded=faces.filter(f=>f[0]==='VisitorModel');
  // A loaded model keeps its own look: ordinary lit material, no toon bands, no outline.
  // One mesh per texture (plus one for untextured faces); the materials are rebuilt only when the model changes.
  const source=loaded.length?loaded[0][8]:null;
  if(source!==modelSource){
   for(const m of models){scene.remove(m);m.geometry.dispose();m.material.dispose()}
   models=[];modelSource=source
  }
  if(loaded.length){
   const groups=new Map();
   for(const f of loaded){const k=f[6]>=0&&f[5]?f[6]:-1;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(f)}
   if(!models.length){
    // One mesh per texture of the source (a view of an illustrated sprite is a texture too), made once; faces are redistributed each frame.
    const keys=[-1,...source.textures.map((_,i)=>i)];
    for(const k of keys){
     let map=null;
     const tex=k>=0?source.textures[k]:null;
     if(tex){map=modelTextures.get(tex);if(!map){map=new T.CanvasTexture(tex.canvas);map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;modelTextures.set(tex,map)}}
     // Sprites are painted flat and cut out by their alpha; a plain model is lit like the scene.
     const material=tex&&tex.alpha?new T.MeshBasicMaterial({vertexColors:true,map,alphaTest:.5,side:T.DoubleSide}):new T.MeshStandardMaterial({vertexColors:true,map,roughness:.85,side:T.DoubleSide});
     const m=new T.Mesh(new T.BufferGeometry(),material);
     m.frustumCulled=false;m.userData.tex=k;scene.add(m);models.push(m)
    }
   }
   for(const m of models){
    const part=groups.get(m.userData.tex)||[];
    m.geometry.dispose();m.geometry=figureGeo(part,m.userData.tex>=0);m.visible=part.length>0
   }
  }
  if(!figure){
   ramp=new T.DataTexture(new Uint8Array([105,180,255]),3,1,T.RedFormat);ramp.minFilter=ramp.magFilter=T.NearestFilter;ramp.needsUpdate=true;
   figure=new T.Mesh(figureGeo(body),new T.MeshToonMaterial({vertexColors:true,gradientMap:ramp,side:T.DoubleSide}));
   outline=new T.Mesh(figureGeo(line),new T.MeshBasicMaterial({color:0x1b1210,side:T.BackSide}));
   for(const m of [figure,outline]){m.frustumCulled=false;scene.add(m)}
  }else{
   figure.geometry.dispose();figure.geometry=figureGeo(body);
   outline.geometry.dispose();outline.geometry=figureGeo(line)
  }
 }
 function rebuildMesh(meshData,walking){
  const spacing=!walking&&$("#extent").selectedIndex===0?Number($("#spacing").value):0;
  clear();lastTime=-1;focus="";
  const buckets=new Map();
  for(const t of meshData){
   // Landscape faces carry their material kind in the label, so stone, tile, ground
   // and foliage get procedural surfaces even in the classic profile.
   const lk=typeof landscapeKind==='function'?landscapeKind(t[0]):null;
   const col=t[1]+'|'+(lk||'');if(!buckets.has(col))buckets.set(col,[]);
   buckets.get(col).push(t)
  }
  for(const [bucket,faces] of buckets){
   const key=bucket.split('|')[0],labelKind=bucket.split('|')[1]||null;
   const pos=new Float32Array(faces.length*9),kind=(quality&&surfacesByColor.get(key))||labelKind,tex=kind||finishes[key],uv=tex?new Float32Array(faces.length*6):null;
   const historic=surfacesByColor.get(key),info=historic?new Float32Array(pos.length):null;
   let pi=0,ui=0;
   for(const [label,,p,q,r] of faces){
    if(historic){
     const f=ageLayer(label),x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2],i=r[0]-p[0],j=r[1]-p[1],k=r[2]-p[2];
     const type=ageSurface(historic,y*k-z*j,z*i-x*k,x*j-y*i);
     for(let v=pi;v<pi+9;v+=3){info[v]=type;info[v+1]=f;info[v+2]=f*(6.6+spacing)}
    }
    let project;
    if(tex){
     const x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2],i=r[0]-p[0],j=r[1]-p[1],k=r[2]-p[2];
     project=kind?historicUV(kind,y*k-z*j,z*i-x*k,x*j-y*i):projectUV(key,y*k-z*j,z*i-x*k,x*j-y*i)
    }
    for(const v of [p,r,q]){
     pos[pi++]=v[0];pos[pi++]=-v[1];pos[pi++]=v[2];
     if(tex){const [u,w]=project(v);uv[ui++]=u;uv[ui++]=w}
    }
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.computeVertexNormals();
   // Landscape vertices may carry analytic normals (x,y,z,nx,ny,nz); use them for smooth ground.
   if(faces.some(f=>f[2].length>5)){
    const normal=geo.getAttribute('normal');let ni=0;
    for(const [,,p,q,r] of faces){
     for(const v of [p,r,q]){if(v.length>5)normal.setXYZ(ni,v[3],-v[4],v[5]);ni++}
    }
    normal.needsUpdate=true
   }
   let map=null;
   if(kind){
    geo.setAttribute('uv',new T.BufferAttribute(uv,2));
    if(!cache.has(kind))cache.set(kind,medievalMaps(T,kind,[256,256,512,1024][quality]));
    map=cache.get(kind).color
   }else if(tex){
    geo.setAttribute('uv',new T.BufferAttribute(uv,2));
    const pixels=new Uint8Array(128*128*4);
    texture(key).pixels.forEach((v,i)=>pixels.set([v>>16,(v>>8)&255,v&255,255],i*4));
    map=new T.DataTexture(pixels,128,128);map.wrapS=map.wrapT=T.RepeatWrapping;
    map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
    map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true
   }
   const material=new T.MeshStandardMaterial({color:tex?0xffffff:parseInt(key,16),map,roughness:.92,side:T.DoubleSide});
   if(kind){
    const layout=cache.get(kind);
    material.roughness=1;material.roughnessMap=layout.orm;
    material.aoMap=layout.orm;material.aoMapIntensity=.92;
    material.metalness=kind==='iron'?.72:0;
    material.bumpMap=layout.bump;material.bumpScale=kind==='masonry'?.037:kind==='oak'?.024:.026;
    if(kind==='oak'||kind==='limestone')material.color.setHex(parseInt(key,16)).lerp(new T.Color(0xffffff),.67);
    // Landscape buckets keep their baked hour/fog tint, brightened to compensate the map.
    if(labelKind){const c=new T.Color(parseInt(key,16));material.color.setRGB(Math.min(1.6,c.r*1.9+.25),Math.min(1.6,c.g*1.9+.25),Math.min(1.6,c.b*1.9+.25))}
   }
   if(historic){geo.setAttribute('ageInfo',new T.BufferAttribute(info,3));weatherShader(material,wearMaps,bake)}
   if(churchGlass.includes(key)){material.emissive.setHex(parseInt(key,16));material.emissiveIntensity=.58}
   if(key==='ffef98'){material.emissive.setHex(0xffbb52);material.emissiveIntensity=2}
   material.shadowSide=T.DoubleSide;
   material.clippingPlanes=cutPlanes;const mesh=new T.Mesh(geo,material);mesh.castShadow=mesh.receiveShadow=true;meshes.push(mesh);scene.add(mesh)
  }
  if(rig)scene.remove(rig.root);
  const extent=new T.Box3().setFromObject(scene);
  if(rig)scene.add(rig.root);
  center=extent.getCenter(new T.Vector3());radius=Math.max(8,extent.getSize(new T.Vector3()).length()*.53);
  sun.target.position.copy(center);sun.position.copy(center).add(new T.Vector3(-.6,-.5,1).normalize().multiplyScalar(radius*2));
  Object.assign(sun.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:.1,far:4*radius});sun.shadow.camera.updateProjectionMatrix();
  renderer.shadowMap.needsUpdate=true;source=meshData
 }
 function frame(angle,W,H,eye=null){
  if(gl.isContextLost())throw Error('context');
  const meshData=eye?eye.mesh:tris;
  bake.enabled.value=interiorLight.enabled&&!eye?.outdoor&&(eye||useInteriorField())?1:0;
  bake.hour.value=eye?eye.hour:quality?$('#daylight').selectedIndex:0;
  if(bake.enabled.value){
   const field=lightGrid();
   if(bake.revision!==interiorLight.revision){
    bake.texture.image.data=field;bake.texture.needsUpdate=true;bake.revision=interiorLight.revision
   }
  }
  if(wearMaps.soot.image.data!==deposits()){
   wearMaps.soot.image.data=aging.soot;wearMaps.soot.needsUpdate=true
  }
  if(source!==meshData)rebuildMesh(meshData,!!eye);
  figureSync(eye?.figure);
  const exterior=typeof landscape!=='undefined'&&(eye?.outdoor||landscapeActive());
  const hourOutside=exterior?landscape.hour:0;
  if(exterior){
   const colors=[0xa6b7bb,0xb19a88,0x263346,0xa9a7b5];
   scene.fog=$('#lsFog').checked?new T.FogExp2(colors[hourOutside],eye?.outdoor ? .004 : .0012):null;
   scene.background=new T.Color(colors[hourOutside]);
   if(!quality){
    // Warm key, cool fill, per landscape hour (morning, vespers, night, dawn).
    const rig=[{sun:0xffe2b8,p:2.6,sky:0xbdd3e8,g:0x6d6a52,f:1.05,dir:[-.55,-.62,.56]},
               {sun:0xffb066,p:2.4,sky:0xa8b4d8,g:0x5d5044,f:.72,dir:[.82,-.5,.3]},
               {sun:0x9bbfff,p:.55,sky:0x5d76a8,g:0x2c3444,f:.42,dir:[.35,-.6,.72]},
               {sun:0xffc496,p:2.1,sky:0xb4b8d4,g:0x655c4c,f:.85,dir:[-.85,-.42,.34]}][hourOutside];
    sun.color.setHex(rig.sun);sun.intensity=rig.p;
    sky.color.setHex(rig.sky);sky.groundColor.setHex(rig.g);sky.intensity=rig.f;
    sun.target.position.set(cx,-cy,cz);
    sun.position.copy(sun.target.position).add(new T.Vector3(...rig.dir).normalize().multiplyScalar(2*radius));
    renderer.shadowMap.needsUpdate=true
   }
  }else if(eye&&atmosphere.enabled&&atmosphere.haze>0){
   const air=atmoAir[eye.hour];
   scene.fog=new T.FogExp2((air[0]<<16)|(air[1]<<8)|air[2],.004+.02*atmosphere.haze);scene.background=new T.Color(scene.fog.color)
  }else scene.fog=null;
  bake.flicker.value=eye?atmosphere.gain:1;
  if(quality){
   const hour=eye?eye.hour:$('#daylight').selectedIndex,time=timesOfDay[hour];
   const reach=eye?26:Math.min(radius,Math.max(9,span/zoom*Math.max(1,W/H,H/W)));
   const key=eye?'eye/'+Math.floor(eye.x/6)+'/'+Math.floor(eye.y/6):[cx,cy,cz,reach].join('/');
   if(hour!==lastTime||key!==focus){
    lastTime=hour;focus=key;
    sun.color.setHex(time.sun);sun.intensity=time.power;
    sky.color.setHex(time.sky);sky.intensity=time.fill;
    scene.background=new T.Color(time.bg);
    if(eye)sun.target.position.set(eye.x,-eye.y,eye.z);else sun.target.position.set(cx,-cy,cz);
    sun.position.copy(sun.target.position).add(new T.Vector3(...time.dir).normalize().multiplyScalar(3*radius));
    Object.assign(sun.shadow.camera,{left:-reach,right:reach,top:reach,bottom:-reach,far:6*radius});
    sun.shadow.camera.updateProjectionMatrix();renderer.shadowMap.needsUpdate=true;
    rig.place(time,eye)
   }
  }
  // Orbit views of the landscape are composited over a 2D backdrop (landscapeBackdrop): leave the clear colour transparent.
  if(exterior&&!eye)scene.background=null;
  const ratio=Math.min(1,Math.sqrt([1500000,650000,1400000,2400000][quality]/(W*H))),w=Math.max(1,Math.round(W*ratio)),h=Math.max(1,Math.round(H*ratio));
  if(surface.width!==w||surface.height!==h)renderer.setSize(w,h,false);
  {
   const on=eye?.cut!==undefined;
   renderer.localClippingEnabled=true;
   cutPlanes.length=0;if(on)cutPlanes.push(new T.Plane(new T.Vector3(0,0,-1),eye.cut));
   if(on!==cutOn){cutOn=on;for(const m of meshes){m.material.clippingPlanes=cutPlanes;m.material.needsUpdate=true}}
  }
  if(eye){
   eyeCamera.aspect=W/H;eyeCamera.updateProjectionMatrix();eyeCamera.up.set(0,0,1);
   eyeCamera.position.set(eye.x,-eye.y,eye.z);
   eyeCamera.lookAt(eye.x+Math.cos(angle),-eye.y-Math.sin(angle),eye.z+Math.tan(eye.pitch));
   atmo.update(eye);
   renderer.render(scene,eyeCamera);return surface
  }
  const s=zoom*Math.min(W/span,H/(span*.86)),A=Math.cos(angle),B=Math.sin(angle),C=Math.cos(b),D=Math.sin(b);
  Object.assign(camera,{left:(-W/2-px)/s,right:(W/2-px)/s,top:(H/2+py)/s,bottom:(-H/2+py)/s});
  camera.position.set(cx+1000*B*C,-cy-1000*A*C,cz+1000*D);
  camera.up.set(-B*D,A*D,C);camera.lookAt(cx,-cy,cz);camera.updateProjectionMatrix();
  renderer.render(scene,camera);return surface
 }
 return {renderer,frame,quality,clear(){
  clear();figureSync(null);sun.shadow.dispose();rig?.dispose();atmo.dispose();
  for(const entry of cache.values())for(const t of Object.values(entry))t.dispose();
  bake.texture.dispose();cache.clear();wearMaps.soot.dispose();wearMaps.field.dispose();wearMaps.grain.dispose()
 },gl,metrics:()=>({...renderer.info.render,memory:{...renderer.info.memory}})}
}
let engineLast=null;
async function benchEngine(){
 resetProbe();engineLast=null;
 const ticket=engRun,report=$('#engResult'),use=$('#engUse'),rich=$('#engProfile').selectedIndex===1;
 $('#engTest').disabled=true;report.textContent='Prova in corso sulla scena attuale…';
 let gl;
 try{
  const surface=document.createElement('canvas');
  gl=surface.getContext('webgl2',{alpha:true,antialias:true});
  if(!gl)throw Error('webgl');
  const T=await loadThree();
  if(ticket!==engRun){gl.getExtension('WEBGL_lose_context')?.loseContext();return}
  surface.addEventListener('webglcontextlost',e=>{
   if(gpu?.gl===gl){e.preventDefault();engineError('Contesto WebGL perso.');render()}
   else if(candidate?.gl===gl){e.preventDefault();resetProbe();report.textContent='Contesto di prova perso. Ripeti la valutazione.'}
  });
  const W=canvas.clientWidth,H=canvas.clientHeight,probe=new Uint8Array(4);
  if(!W||!H)throw Error('size');
  const paint=i=>{
   const surf=candidate.frame(a+.018*i,W,H);
   gl.readPixels(surf.width>>1,surf.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,probe);
   if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('render')
  };
  let quality=rich?1:0,ms,n;
  const labels=['Classico','Medievale leggero','Medievale bilanciato','Medievale alto'];
  function configure(q){
   if(candidate){candidate.clear();candidate.renderer.dispose();candidate=null}
   candidate=makeEngine(T,surface,gl,q);
   report.textContent=labels[q]+' · misurazione sulla scena attuale…';
   paint(0)
  }
  async function measure(limit){
   let cost=0;n=0;
   while(n<limit&&cost<1200){
    await new Promise(resolve=>requestAnimationFrame(resolve));
    if(ticket!==engRun)return;
    const start=performance.now();paint(++n);cost+=performance.now()-start
   }
   ms=cost/n
  }
  configure(quality);await measure(rich?8:20);
  if(ticket!==engRun)return;
  if(rich&&n>=6&&ms<32){
   quality=ms<13&&gl.getParameter(gl.MAX_TEXTURE_SIZE)>=4096?3:2;
   configure(quality);await measure(12);if(ticket!==engRun)return;
   while(ms>48&&quality>1){
    configure(--quality);await measure(10);if(ticket!==engRun)return
   }
  }
  report.textContent=labels[quality]+' · WebGL 2 · '+gl.drawingBufferWidth+' × '+gl.drawingBufferHeight+' · '+tris.length.toLocaleString('it')+' triangoli · '+ms.toFixed(1)+' ms/fotogramma ('+n+' campioni). '+(ms<=33&&n>=8?'Consigliato Three.js.':ms<=55&&n>=8?'Three.js utilizzabile con possibili rallentamenti.':'Consigliato Canvas. Puoi provare Three.js comunque.');
  engineLast={ms,n,quality};use.disabled=false
 }catch(e){
  if(ticket===engRun){
   if(gl&&!candidate)gl.getExtension('WEBGL_lose_context')?.loseContext();
   resetProbe();report.textContent=(e.message==='webgl'?'WebGL 2 non disponibile.':'Prova grafica non riuscita.')+' '+(threeActive?'Motore attuale invariato.':'Canvas attivo.')
  }
 }finally{if(ticket===engRun)$('#engTest').disabled=false}
}

// Start-up engine choice, without a dialog: try Three.js on the current scene and keep it only when WebGL 2
// runs smoothly on real graphics hardware; otherwise stay on the lightweight Canvas renderer.
// ?engine=canvas|three|auto and the choice made in the Motore dialog (localStorage "atlas.engine") override it.
// Automated browsers (navigator.webdriver) stay on Canvas unless ?engine=three or ?engine=auto asks otherwise.
function engineSoftware(){
 try{
  const gl=document.createElement('canvas').getContext('webgl2');
  if(!gl)return true;
  const info=gl.getExtension('WEBGL_debug_renderer_info'),name=info?String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)):'';
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name)
 }catch(e){return true}
}
const engineSmooth=()=>!!engineLast&&engineLast.ms<=33&&engineLast.n>=8&&!$('#engUse').disabled;
async function engineStartup(){
 try{
  if(typeof location==='undefined'||typeof requestAnimationFrame==='undefined'||threeActive)return;
  const asked=new URLSearchParams(location.search).get('engine');
  let saved=null;try{saved=localStorage.getItem('atlas.engine')}catch(e){}
  const mode=asked||saved||'auto';
  if(mode==='canvas'||(mode==='auto'&&!asked&&navigator.webdriver))return;
  if(view!==4)return;
  if(mode==='auto'&&engineSoftware())return;
  $('#engine').textContent='Motore · verifica grafica…';
  let ok=false;
  for(const profile of [1,0]){
   $('#engProfile').selectedIndex=profile;
   await benchEngine();
   if(engineSmooth()){ok=true;break}
  }
  if(ok)selectEngine(true,true);else{resetProbe();engineLabel()}
 }catch(e){engineLabel()}
}
function engineAutomatic(){
 try{localStorage.removeItem('atlas.engine')}catch(e){}
 $('#engDialog').close();engineStartup()
}
setTimeout(engineStartup,900);
