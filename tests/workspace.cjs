const fs=require('fs'),c=require('@napi-rs/canvas').createCanvas(700,500),els={canvas:c},document={querySelector:s=>els[s]??(els[s]={selectedIndex:0,checked:s!=='#projectOne',value:'5'}),querySelectorAll:s=>[]},window={addEventListener(){}},requestAnimationFrame=f=>f();c.clientWidth=700;c.clientHeight=500;
const code=fs.readFileSync('docs/offline.html','utf8').split('<script>').slice(1).join('<script>').split('</script>')[0];
const assert=require('node:assert/strict'), callbacks={};
window.addEventListener=(k,f)=>callbacks[k]=f;
const controls=[4,0,5,1,3,2].map(mode=>({dataset:{mode},classList:{toggle(_,value){this.active=value}},setAttribute(k,v){this[k]=v}}));
document.querySelectorAll=s=>s==='nav button'?controls:[];
let lastPacket;
const frame={postMessage:p=>lastPacket=p};
eval(code+`
$('iframe').contentWindow=frame;
assert.equal(inLab,false);assert.equal(view,4);
const camera=()=>[a,b,zoom,px,py,cx,cy,cz,span];
$('#extent').selectedIndex=5;globalModel(true);
a=.41;zoom=1.6;px=45;const previous=camera();
changeDoors(4);
journey('2-164');
assert.equal(activeRoute.path.length,372);
const first=activeRoute,pose=camera();
for(const lab of [true,false,true]){
 workspace(lab);assert.equal(inLab,lab);
 assert.equal(doorBits,4);assert.equal(activeRoute,first);assert.deepEqual(camera(),pose);
}
clearRoute();assert.deepEqual(previous,camera());assert.equal($('#extent').selectedIndex,5);
mode(5);const src=$('iframe').srcdoc;
workspace(false);assert(!lastPacket.lab);assert.equal(src,$('iframe').srcdoc);
assert(lastPacket.atlasDoors[2].open);
callbacks.message({source:frame,data:{journey:'0-023'}});
assert.equal(view,4);assert.equal(activeRoute.target,'0-023');
mode(2);assert(inLab);workspace(false);assert.equal(view,1);assert(!inLab);
assert.equal(controls.filter(el=>el.classList.active).length,1);
mode(0);workspace(true);assert(lastPacket.lab);
callbacks.message({source:frame,data:23});assert.equal(view,1);assert.equal(id,23);
workspace(false);assert.equal(doorBits,4);
console.log('PASS workspace, camera, door mask, routes, iframe and navigation')
`)
