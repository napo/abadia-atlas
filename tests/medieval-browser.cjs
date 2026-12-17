const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:1376,height:900}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await p.context().setOffline(true);
  await p.goto('file://'+path.resolve('docs/offline.html'));
  await p.waitForFunction(()=>typeof view!=='undefined'&&view===4);
  await p.evaluate(()=>{setMasonry(true);openBay('groin');lookUnder()});
  await p.click('#realBtn');await p.click('#engTest');
  await p.waitForFunction(()=>!document.querySelector('#engTest').disabled,null,{timeout:90000});
  console.log(await p.textContent('#engResult'));
  assert(!await p.isDisabled('#engUse'));await p.click('#engUse');
  const shots=[];
  for(const index of [0,1,2]){
   await p.selectOption('#daylight',{index});
   await p.waitForFunction(()=>!req);
   assert(await p.evaluate(()=>threeActive&&gpu.quality>0));
   shots.push(await p.locator('main canvas').first().screenshot({path:'work/WebGL-'+index+'.png'}))
  }
  assert(!shots[0].equals(shots[2]));
  await p.click('#engine');await p.click('button[onclick="selectEngine(false)"]');
  assert(await p.evaluate(()=>!threeActive&&!gpu&&!candidate));
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
