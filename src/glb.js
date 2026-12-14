function modelGLB(){
 const doc={asset:{version:'2.0',generator:'Abadia Atlas'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],images:[],textures:[],bufferViews:[],accessors:[],buffers:[]};
 const parts=[],materials=new Map(),layers=new Map();let total=0;
 function add(bytes,target){
  const v=doc.bufferViews.push({buffer:0,byteOffset:total,byteLength:bytes.length,target})-1;
  parts.push([total,bytes]);total+=(bytes.length+3)&~3;return v
 }
 function accessor(values,size,position){
  const array=new Float32Array(values);
  const a={bufferView:add(new Uint8Array(array.buffer),34962),componentType:5126,count:array.length/size,type:'VEC'+size};
  if(position){
   a.min=[Infinity,Infinity,Infinity];a.max=a.min.map(x=>-x);
   for(let i=0;i<array.length;i++){a.min[i%3]=Math.min(a.min[i%3],array[i]);a.max[i%3]=Math.max(a.max[i%3],array[i])}
  }
  return doc.accessors.push(a)-1
 }
 function material(key){
  if(materials.has(key))return materials.get(key);
  const pbr={metallicFactor:0,roughnessFactor:.91};
  if(finishes[key]){
   const c=document.createElement('canvas');c.width=c.height=128;
   const ctx=c.getContext('2d'),im=ctx.createImageData(128,128);
   texture(key).pixels.forEach((v,i)=>im.data.set([v>>16,(v>>8)&255,v&255,255],4*i));
   ctx.putImageData(im,0,0);
   const png=Uint8Array.from(atob(c.toDataURL('image/png').split(',')[1]),s=>s.charCodeAt(0));
   const source=doc.images.push({mimeType:'image/png',bufferView:add(png)})-1;
   pbr.baseColorTexture={index:doc.textures.push({source})-1}
  }else{
   const v=parseInt(key,16);
   pbr.baseColorFactor=[16,8,0].map(k=>Math.pow(((v>>k)&255)/255,2.2)).concat(1)
  }
  const i=doc.materials.push({name:finishes[key]?.[0]||'Atlas '+key,doubleSided:true,pbrMetallicRoughness:pbr})-1;
  materials.set(key,i);return i
 }
 for(const [group,col,p,q,r] of tris){
  const [a,b,c]=q.map((v,i)=>v-p[i]),[d,e,f]=r.map((v,i)=>v-p[i]);
  const X=b*f-c*e,Y=c*d-a*f,Z=a*e-b*d,n=Math.hypot(X,Y,Z);
  if(n<1e-9)continue;
  const name=group||'Route';
  if(!layers.has(name))layers.set(name,new Map());
  const layer=layers.get(name);
  if(!layer.has(col))layer.set(col,{v:[],uv:[],norm:[]});
  const part=layer.get(col),uv=finishes[col]?projectUV(col,X,Y,Z):null;
  for(const pt of [p,q,r]){
   part.v.push(pt[0],pt[2],-pt[1]);part.norm.push(X/n,Z/n,-Y/n);
   if(uv)part.uv.push(...uv(pt))
  }
 }
 for(const [name,layer] of layers){
  const primitives=[];
  for(const [col,{v,uv,norm}] of layer){
   const attributes={POSITION:accessor(v,3,true),NORMAL:accessor(norm,3)};
   if(uv.length)attributes.TEXCOORD_0=accessor(uv,2);
   primitives.push({material:material(col),attributes})
  }
  const mesh=doc.meshes.push({name,primitives})-1;
  doc.scenes[0].nodes.push(doc.nodes.push({mesh,name})-1)
 }
 doc.buffers.push({byteLength:total});
 const json=new TextEncoder().encode(JSON.stringify(doc)),len=(json.length+3)&~3;
 const out=new Uint8Array(28+len+total),dv=new DataView(out.buffer);
 [0x46546c67,2,out.length,len,0x4e4f534a].forEach((v,i)=>dv.setUint32(i*4,v,true));
 out.fill(32,20,20+len);out.set(json,20);dv.setUint32(20+len,total,true);dv.setUint32(24+len,0x004e4942,true);
 for(const [offset,bytes] of parts)out.set(bytes,28+len+offset);
 return out
}
function exportGLB(){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([modelGLB()],{type:'model/gltf-binary'}));
 a.download='Atlas-'+$('#extent').selectedIndex+'.glb';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
