const fs=require('fs'),c=require('@napi-rs/canvas').createCanvas(700,500),els={canvas:c},document={querySelector:s=>els[s]??(els[s]={selectedIndex:0,checked:s!=='#projectOne',value:'5'}),querySelectorAll:s=>[]},window={addEventListener(){}},requestAnimationFrame=f=>f();c.clientWidth=700;c.clientHeight=500;
const code=fs.readFileSync('docs/offline.html','utf8').split('<script>').slice(1).join('<script>').split('</script>')[0];
eval(code+`
const assert=require('assert').strict;
$('#style').selectedIndex=4;$('#projectOne').checked=false;
for(let i=0;i<5;i++){
 changeDoors(0);inspectDoor(i);
 const door=doorLines()[i],n=screenIndex.get((door.x>>4)+16*(door.y>>4))??56;
 assert(Number.isInteger(n));
 const snapshot=()=>JSON.stringify(tris.filter(t=>t[1]==='c94d36'||t[1]==='287eaa'));
 const closed=snapshot();
 assert(closed.includes('c94d36'));
 if(i===2)fs.writeFileSync('work/shut.png',canvas.toBuffer('image/png'));
 changeDoors(1<<i);
 assert(!activeRoute&&snapshot()!==closed&&doorLines()[i].open);
 if(i===2)fs.writeFileSync('work/open.png',canvas.toBuffer('image/png'));
 jumpRoom(n);assert.equal(view,1);
 const opened=snapshot();assert(opened.includes('287eaa'));
 changeDoors(0);assert.notEqual(snapshot(),opened);
 let packet;
 $('iframe').contentWindow={postMessage:s=>packet=s};
 for(let m of [0,5]){
  mode(m);changeDoors(1<<i);assert(packet.atlasDoors[i].open);
  assert($('iframe').srcdoc.includes('atlasDoors'));
 }
 mode(2);mode(3);mode(4);assert(doorLines()[i].open);
 console.log('P'+i,n)
}
$('#origin').value='start';$('#destination').value='0-023';changeDoors(0);findRoute();assert(!activeRoute);
changeDoors(4);assert(activeRoute);
clearRoute();assert(doorLines()[2].open);
`)
