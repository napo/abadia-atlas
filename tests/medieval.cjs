const fs=require('fs'),c=require('@napi-rs/canvas').createCanvas(1200,900),els={canvas:c},document={querySelector:s=>els[s]??(els[s]={selectedIndex:0,checked:s!=='#projectOne',value:'5'}),querySelectorAll:s=>[]},window={addEventListener(){}},requestAnimationFrame=f=>f();c.clientWidth=1200;c.clientHeight=900;
const code=fs.readFileSync('docs/offline.html','utf8').split('<script>').slice(1).join('<script>').split('</script>')[0];
document.createElement=()=>require('@napi-rs/canvas').createCanvas(128,128);
(async()=>{
 const check=require('node:assert/strict');
 const real=await import('data:text/javascript;base64,'+fs.readFileSync('vendor/three.module.min.js').toString('base64'));
 let scene,frames=0,perspective=0;
 class Recorder{
  constructor({canvas}){this.canvas=canvas;this.shadowMap={}}
  setSize(w,h){this.canvas.width=w;this.canvas.height=h}
  render(s,c){if(c.isPerspectiveCamera)perspective++;scene=s;frames++;s.updateMatrixWorld();c.updateMatrixWorld()}
  dispose(){} forceContextLoss(){}
 }
 const T={...real,WebGLRenderer:Recorder};
 await new (Object.getPrototypeOf(async()=>{}).constructor)('require','fs','document','window','requestAnimationFrame','T','check','getFrames','currentScene',code+`
 $('#style').selectedIndex=4;$('#spacing').value=34;$('#gmarks').checked=false;$('#contactMap').checked=false;$('#daylight').selectedIndex=1;mode(4);
 openPortal('pointed');
 const gl={isContextLost:()=>false};
 for(const level of [0,1,2,3]){console.log(level);
  const engine=makeEngine(T,{},gl,level);
  for(const light of [0,1,2]){
   $('#daylight').selectedIndex=light;engine.frame(a,1320,900);
   const scene=currentScene();check(scene instanceof T.Scene);
   const models=scene.children.filter(m=>m.isMesh);
   check(models.length);
   const aged=models.find(m=>m.geometry.getAttribute('ageInfo'));
   check(aged);
   const shader={...T.ShaderLib.standard,uniforms:{}};
   aged.material.onBeforeCompile(shader);
   check(shader.fragmentShader.includes('vec3 aged=')&&shader.vertexShader.includes('ageXYZ=vec3'));
   check(shader.fragmentShader.includes('lightGridSample'));
   check.equal(shader.uniforms.ageAmount,aging.amount);
   check.equal(shader.uniforms.roomFinish,roomFinish);
   check.equal(aged.geometry.getAttribute('ageInfo').count,aged.geometry.getAttribute('position').count);
   if(level){
    const material=models.find(m=>m.material.aoMap).material;
    check.equal(material.bumpMap.image.width,[0,256,512,1024][level]);
    check.equal(material.map.colorSpace,T.SRGBColorSpace);
    check.equal(scene.background.getHex(),timesOfDay[light].bg);
    check(scene.children.find(m=>m.isGroup).children.some(q=>q.isPointLight&&q.intensity>0))
   }else check(!models.some(m=>m.material.bumpMap));
  }
  engine.frame(-Math.PI/2,960,540,{x:136,y:168,z:1.62,pitch:0,hour:0,mesh:tris,lamps:[]});
  engine.clear();check(!currentScene().children.some(m=>m.isMesh||m.isGroup));
 }
 check.equal(getFrames(),16);
 const shot=name=>{
  ctx.globalCompositeOperation='destination-over';ctx.fillStyle='#132631';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.globalCompositeOperation='source-over';
  fs.writeFileSync('work/'+name+'.png',canvas.toBuffer('image/png'));
 };
 medievalPreview=true;
 openBay('groin');lookUnder();
 for(let i=0;i<3;i++){
  $('#daylight').selectedIndex=i;render();shot('Hour'+i);
 }
 check(!fs.readFileSync('work/Hour0.png').equals(fs.readFileSync('work/Hour2.png')));
 $('#daylight').selectedIndex=1;
 openPortal('round');shot('MedArch');
 openPortal('pointed');shot('MedWindow');
 openBay('flat');lookUnder();shot('MedFlat');
 openBay('barrel');lookUnder();shot('MedBarrel');
 timberView();shot('MedDoor');
 const make=document.createElement;
 $('#engDialog').close=()=>{};$('#engDialog').showModal=()=>{};
 chooseMedieval();document.createElement=()=>({getContext:()=>null});
 await benchEngine();check($('#engUse').disabled);check(!gpu&&!candidate);
 check($('#engResult').textContent.includes('WebGL 2 non disponibile'));
 threeLib=T;document.createElement=()=>({getContext:()=>({...gl,getParameter:()=>4096,getError:()=>0,NO_ERROR:0,readPixels(){}}),addEventListener(){}});
 await benchEngine();check(candidate?.quality>0&&!gpu&&!threeActive);
 closeBenchmark();check(!candidate);
 $('#engProfile').selectedIndex=0;
 await benchEngine();check.equal(candidate.quality,0);
 resetProbe();check(!candidate);
 document.createElement=make;
 console.log('Three scene data, profile choice, WebGL fallback and Canvas previews OK');
 `)(require,fs,document,window,requestAnimationFrame,T,check,()=>frames,()=>scene)
 check.equal(perspective,4);
})().catch(e=>{console.error(String(e).slice(0,250),e.stack.split('\n').slice(1,3).join('\n').slice(0,270));process.exitCode=1})
