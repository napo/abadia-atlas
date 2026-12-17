// Run against the actual offline app. SCREENSHOT_DIR, FF and CHROME are optional.
const {chromium,firefox}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
(async()=>{
 const ff=process.env.FF==='1',name=ff?'firefox':'chromium',dir=process.env.SCREENSHOT_DIR||'work/landscape';fs.mkdirSync(dir,{recursive:true});
 const browser=await (ff?firefox:chromium).launch(ff?{headless:true,executablePath:process.env.FF_BROWSER||'/home/napo/.cache/ms-playwright/firefox-1543/firefox/firefox'}:{headless:true,executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const errors=[],results={browser:name,profiles:[]};
 try{
 const p=await browser.newPage({viewport:{width:1280,height:850}});p.on('pageerror',e=>errors.push(e.message));
 await p.context().setOffline(true);const start=performance.now();await p.goto('file://'+path.resolve('docs/offline.html'));await p.waitForFunction(()=>typeof view!=='undefined'&&view===4);results.initialLoadMs=performance.now()-start;
 const evalApp=(fn,arg)=>p.evaluate(fn,arg),settle=()=>p.waitForFunction(()=>!req);
 const graph=await evalApp(()=>JSON.stringify(routing));
 await evalApp(()=>landscapeOpen());await settle();
 results.integrity=[];
 for(let q=0;q<3;q++){const r=await evalApp(q=>{$('#lsQuality').selectedIndex=q;landscapeChange();return landscapeIntegrity()},q);assert.equal(r.interiorOpenEdges,0,'cracks in adaptive terrain, quality '+q);assert.equal(r.invalid,0);assert.equal(r.overSharedEdges,0);results.integrity.push(r)}
 for(let q=0;q<3;q++){
  const r=await evalApp(async q=>{ $('#lsQuality').selectedIndex=q;const start=performance.now();landscapeChange();await new Promise(r=>requestAnimationFrame(r));return {...landscape.stats,firstFrameMs:performance.now()-start,heapBytes:performance.memory?.usedJSHeapSize};},q);
  // evaluate above needs an argument, keep this direct call for clarity.
  results.profiles.push(r);
 }
 await evalApp(()=>{$('#lsQuality').selectedIndex=1;landscapeChange()});await settle();
 for(const [id,preset,hour] of [['abbey',0,0],['valley',1,0],['road',2,0],['entrance',3,0],['forest',5,0],['mountains',6,0],['dawn',0,3],['vespers',7,1],['night',0,2],['snow-fog',0,0]]){
  await p.evaluate(({preset,hour,id})=>{$('#lsHour').selectedIndex=hour;$('#lsSnow').checked=id==='snow-fog';landscapeChange();landscapeView(preset)},{preset,hour,id});await settle();await p.screenshot({path:dir+'/'+name+'-'+id+'.png'});
 }
 await evalApp(()=>{$('#lsSnow').checked=false;landscapeChange();landscapeWalk()});
 assert(await evalApp(()=>!!landscape.outdoor));
 await p.screenshot({path:dir+'/'+name+'-first-person.png'});
 const movement=await evalApp(()=>{const F=landscapeField(),p=F.road[32];landscape.outdoor={x:p[0],y:p[1]};const before={...landscape.outdoor};landscapeMove(.3,.3);const moved=Math.hypot(before.x-landscape.outdoor.x,before.y-landscape.outdoor.y);landscapeEnter();return {moved,node:tour.node,start:routing.start,outdoor:landscape.outdoor}});
 assert(movement.moved>0);assert.equal(movement.node,movement.start);assert.equal(movement.outdoor,null);
 for(const place of ['church','cloister','hall','kitchen','script','library']){await p.evaluate(place=>tourJump(place),place);assert(await evalApp(()=>tour.mesh.length>0))}
 await evalApp(()=>{$('#tour').close();landscapeHide()});await settle();assert.equal(await evalApp(()=>JSON.stringify(routing)),graph);assert(!await evalApp(()=>landscapeActive()));
 await evalApp(()=>landscapeOpen());await settle();
 results.canvasFrames=await evalApp(()=>{const ms=[];for(let i=0;i<5;i++){a+=.01;const t=performance.now();draw();ms.push(performance.now()-t)}return ms});
 await evalApp(()=>{$('#engDialog').showModal();benchEngine()});await p.waitForFunction(()=>!$('#engTest').disabled,null,{timeout:90000});results.webglReport=await p.textContent('#engResult');
 if(!await p.isDisabled('#engUse')){await p.click('#engUse');await settle();results.webgl=await evalApp(()=>gpu.metrics());await p.screenshot({path:dir+'/'+name+'-webgl.png'});await evalApp(()=>selectEngine(false))}
 assert.deepEqual(errors,[]);results.errors=errors;fs.writeFileSync(dir+'/'+name+'-metrics.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results,null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
