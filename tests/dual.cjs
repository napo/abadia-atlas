const {chromium,firefox}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const ff=process.env.FF==='1';
 const browser=await (ff?firefox:chromium).launch(ff?{headless:!process.env.DISPLAY}:{executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
 const p=await browser.newPage({viewport:{width:1376,height:900}}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,200))});
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))});
 await p.context().setOffline(true);
 await p.goto('file://'+path.resolve(process.env.PAGE||'docs/offline.html'));
 await p.waitForFunction(()=>typeof view!=='undefined'&&view===4);
 assert(await p.evaluate(()=>gpu===null&&!threeActive));
 await p.click('button[onclick="unityOpen()"]');await p.waitForFunction(()=>!req);
 await p.screenshot({path:'work/'+(ff?'Firefox':'Chromium')+'Canvas.png'});
 await p.click('#engine');await p.click('#engTest');
 await p.waitForFunction(()=>!document.querySelector('#engTest').disabled,null,{timeout:60000});
 const report=await p.textContent('#engResult');console.log(report);
 assert(!await p.evaluate(()=>threeActive));
 if(await p.isDisabled('#engUse')){
  assert.match(report,/WebGL 2 non disponibile/);assert(ff||process.env.ALLOW_FALLBACK);assert.deepEqual(errors,[]);await p.screenshot({path:'work/NoWebGL.png'});return
 }
 await p.click('#engUse');await p.waitForFunction(()=>!req);assert(await p.evaluate(()=>threeActive));
 await p.screenshot({path:'work/'+(ff?'Firefox':'Chromium')+'Three.png'});
 await p.selectOption('#uLevel',{index:0});await p.click('button[onclick="unityView(0)"]');await p.waitForFunction(()=>!req);
 await p.screenshot({path:'work/'+(ff?'Firefox':'Chromium')+'Exterior.png'});
 await p.click('#engine');await p.click('button[onclick="selectEngine(false)"]');await p.waitForFunction(()=>!req);
 assert(await p.evaluate(()=>!threeActive&&!gpu));
 await p.click('#engine');await p.click('#engTest');await p.waitForFunction(()=>!document.querySelector('#engUse').disabled,null,{timeout:60000});
 await p.click('#engUse');await p.waitForFunction(()=>!req);
 await p.evaluate(()=>gpu.gl.getExtension('WEBGL_lose_context').loseContext());
 await p.waitForFunction(()=>!threeActive&&!gpu);assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
