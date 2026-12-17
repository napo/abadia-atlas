const {firefox}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const browser=await firefox.launch();
 try{
 const p=await browser.newPage({viewport:{width:1460,height:940}}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,200))});
 await p.context().setOffline(true);
 await p.goto('file://'+path.resolve('docs/offline.html'));
 await p.waitForFunction(()=>typeof view!=='undefined'&&view===4&&!req);
 const shot=async n=>{await p.waitForFunction(()=>!req);await p.screenshot({path:'screenshots/'+n+'.png'})};
 await p.click('#routePanel summary');
 await p.waitForSelector('#routeSvg path',{state:'attached'});
 const click=async i=>{
  const [x,y]=await p.evaluate(i=>{const [,x,y]=routing.points[i],v=new DOMPoint(x+.5,y+.5).matrixTransform($('#routeSvg').getScreenCTM());return [v.x,v.y]},i);
  await p.mouse.click(Math.round(x),Math.round(y))
 };
 const [a,b]=await p.evaluate(()=>[routing.start,shortest('start','2-164',doorBits).path.at(-1)]);
 await click(a);assert.equal(await p.evaluate(()=>rp.ends[0]),a);await p.click('#rpHint + div button:last-child');await click(b);
 await p.waitForFunction(()=>!!activeRoute,null,{timeout:5000});
 console.log(await p.textContent('#routeStatus'));
 assert.deepEqual(await p.evaluate(()=>[activeRoute.path[0],activeRoute.path.at(-1)]),[a,b]);
 await p.click('#rpHint + div button:first-child');await shot('routing');
 await p.click('#rpEnlarge');await p.waitForSelector('#routeDialog[open]');await shot('plan');
 await p.click('button[onclick="routeSwap()"]');assert.deepEqual(await p.evaluate(()=>rp.ends),[b,a]);
 await p.click('#rpShow');await p.waitForSelector('#routeSlot #routeTools');await p.click('button[onclick="clearRoute()"]');
 assert(await p.evaluate(()=>!activeRoute&&!rp.enabled));
 await p.click('#routePanel summary');await p.click('button[onclick="unityOpen()"]');await shot('library');
 await p.click('button[onclick="mazeOpen()"]');await shot('maze');await p.keyboard.press('Escape');
 await p.selectOption('#uLevel',{index:0});await p.click('button[onclick="unityView(0)"]');await shot('abbey');
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
