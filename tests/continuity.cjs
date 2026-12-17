const fs=require('fs'),c=require('@napi-rs/canvas').createCanvas(1200,900),els={canvas:c},document={querySelector:s=>els[s]??(els[s]={selectedIndex:0,checked:s!=='#projectOne',value:'5'}),querySelectorAll:s=>[]},window={addEventListener(){}},requestAnimationFrame=f=>f();c.clientWidth=1200;c.clientHeight=900;
const code=fs.readFileSync('docs/offline.html','utf8').split('<script>').slice(1).join('<script>').split('</script>')[0];
document.createElement=()=>require('@napi-rs/canvas').createCanvas(128,128);
eval(code+`
$('#style').selectedIndex=4;$('#spacing').value=34;$('#gmarks').checked=false;$('#contactMap').checked=false;mode(4);
const stats=(()=>{
  goExtent(0);
  const old=wallStrips;
  let before=0,after=0;
  wallStrips=(edges,emit)=>{
   const a=[],b=[];
   for(const [x,y,dx,dy,l,h,c] of edges)a.push([x,y,+!!dx,l,h,c].join('/'));
   const n=old(edges,(x,y,X,Y,l,h,c)=>{
    emit(x,y,X,Y,l,h,c);
    for(let i=0;i<X-x+Y-y;i++)b.push([x+(X>x?i:0),y+(Y>y?i:0),+(X===x),l,h,c].join('/'));
   });
   if(JSON.stringify(a.sort())!==JSON.stringify(b.sort()))throw Error('Coverage mismatch');
   before+=edges.length;after+=n;return n;
  };
  globalModel(false);
  const count=tris.length;
  wallStrips=old;
  $('#mergeWalls').checked=false;globalModel(false);
  if(tris.length-count!==2*(before-after))throw Error('Triangle count');
  $('#mergeWalls').checked=true;globalModel(false);
  if(new DataView(modelGLB().buffer).getUint32(0,true)!==0x46546c67)throw Error('GLB');
  return {before,after,count,contacts:spatial.contacts.length};

})();
console.log(stats);
require('assert')(stats.before>stats.after&&stats.contacts===673);
$('#contactMap').checked=true;globalModel(false);
require('assert')(tris.length===stats.count+2*stats.contacts);
fs.writeFileSync('work/Continuity.png',canvas.toBuffer('image/png'));
`);
