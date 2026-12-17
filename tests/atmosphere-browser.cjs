// Atmosphere end to end in Chromium: Canvas and, where available, WebGL. SCREENSHOT_DIR optional.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
(async()=>{
 const dir=process.env.SCREENSHOT_DIR||'work/atmosphere';fs.mkdirSync(dir,{recursive:true});
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const errors=[],results={browser:'chromium'};
 try{
  const p=await browser.newPage({viewport:{width:1280,height:800}});p.on('pageerror',e=>errors.push(e.message));
  await p.goto('file://'+path.resolve('docs/offline.html'));await p.waitForFunction(()=>typeof view!=='undefined'&&view===4);
  const E=(fn,arg)=>p.evaluate(fn,arg);
  await E(()=>{tourOpen();tourJump('church')});
  const set=(o,hour=0)=>E(([o,hour])=>{
   $('#tourHour').selectedIndex=hour;
   for(const [id,v] of Object.entries({atmoOn:o.on,atmoShafts:o.shafts,atmoDust:o.dust,atmoFlames:o.flames,atmoAnimate:o.animate??false}))$('#'+id).checked=!!v;
   $('#atmoHaze').value=o.haze??0;atmoChange();tourPaint();
   const e=$('#eye'),d=e.getContext('2d').getImageData(0,0,e.width,e.height).data;let s=0;for(let i=0;i<d.length;i+=4)s+=d[i]+d[i+1]+d[i+2];
   window.__last=d.slice();return s/(d.length/4*3)},[o,hour]);
  const diff=()=>E(()=>{const a=window.__prev,b=window.__last;let s=0;for(let i=0;i<a.length;i++)s+=Math.abs(a[i]-b[i]);return s/a.length});
  const keep=()=>E(()=>{window.__prev=window.__last});
  const off={on:false},base=await set(off);await keep();
  const shafts=await set({on:true,shafts:true});const shaftDiff=await diff();
  assert(shafts>base,'shafts add light: '+base+' -> '+shafts);assert(shaftDiff>.05,'shafts visible '+shaftDiff);
  await p.screenshot({path:dir+'/chromium-church-morning-shafts.png'});
  await keep();const dust=await set({on:true,shafts:true,dust:true});const dustDiff=await diff();assert(dustDiff>0,'dust adds motes');
  const flames=await set({on:true,flames:true});await keep();
  results.beams=await E(()=>[0,1,2].map(h=>atmoCurrentBeams(h,0).length));assert(results.beams.every(n=>n>0),'beams every hour');
  // Hour comparison: night shafts are weaker than morning.
  const morning=await set({on:true,shafts:true},0),night=await set({on:true,shafts:true},2),nightOff=await set(off,2);
  results.shaftGain={morning:+(morning-await set(off,0)).toFixed(3),night:+(night-nightOff).toFixed(3)};
  assert(results.shaftGain.night<results.shaftGain.morning,'night shafts weaker');
  // Animation: a stationary camera changes over time only when animation is enabled.
  await set({on:true,shafts:true,dust:true,flames:true,animate:false},1);await keep();
  await E(()=>tourPaint());assert.equal(await diff(),0,'static when animation is off');
  await set({on:true,shafts:true,dust:true,flames:true,animate:true},1);await keep();
  await p.waitForTimeout(900);await E(()=>{tourPaint();const e=$('#eye'),d=e.getContext('2d').getImageData(0,0,e.width,e.height).data;window.__last=d.slice()});
  const moving=await diff();assert(moving>0,'animated atmosphere changes over time: '+moving);results.animatedDiff=moving;
  await p.screenshot({path:dir+'/chromium-church-vespers-animated.png'});
  // Frame cost of each element (Canvas), medians over 3 paints.
  const cost=async o=>{await set(o);return E(()=>{const t=[];for(let i=0;i<3;i++){const s=performance.now();tourPaint();t.push(performance.now()-s)}return t.sort((a,b)=>a-b)[1]})};
  results.canvasMs={off:await cost(off),haze:await cost({on:true,haze:45}),all:await cost({on:true,shafts:true,dust:true,flames:true,haze:45})};
  // Other places still render; outdoors only gets haze.
  for(const place of ['cloister','hall','kitchen','script','library','start'])assert(await E(place=>{tourJump(place);return tour.mesh.length>0},place),place);
  await E(()=>tourJump('outdoor'));await p.screenshot({path:dir+'/chromium-outdoor-haze.png'});
  // WebGL path (software GL here, so only functional checks).
  await E(()=>{$('#engDialog').showModal();benchEngine()});await p.waitForFunction(()=>!$('#engTest').disabled,null,{timeout:90000});
  if(!await p.isDisabled('#engUse')){
   await p.click('#engUse');await E(()=>{tourJump('church');$('#tourHour').selectedIndex=1});
   const draw=on=>E(on=>{atmosphere.enabled=on;atmosphere.animate=false;tourPaint();return gpu.metrics()},on);
   const a=await draw(false),b=await draw(true);
   results.webgl={withoutAtmosphere:a,withAtmosphere:b};
   assert(b.calls>a.calls,'WebGL atmosphere adds draw calls');
   await p.screenshot({path:dir+'/chromium-webgl-church-vespers.png'});
   await E(()=>{atmosphere.enabled=true;selectEngine(false)})
  }else results.webgl='non disponibile';
  assert.deepEqual(errors,[]);results.errors=errors;
  fs.writeFileSync(dir+'/chromium-metrics.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results,null,2))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
