const fs=require('fs'),c=require('@napi-rs/canvas').createCanvas(1200,900),els={canvas:c},document={querySelector:s=>els[s]??(els[s]={selectedIndex:0,checked:s!=='#projectOne',value:'5'}),querySelectorAll:s=>[]},window={addEventListener(){}},requestAnimationFrame=f=>f();c.clientWidth=1200;c.clientHeight=900;
const code=fs.readFileSync('docs/offline.html','utf8').split('<script>').slice(1).join('<script>').split('</script>')[0];
document.createElement=()=>require('@napi-rs/canvas').createCanvas(128,128);
eval(code+`
$('#style').selectedIndex=4;$('#gmarks').checked=false;$('#spacing').value=34;
for(const [area,roof] of [[1,2],[5,0],[10,0],[11,0],[13,1],[13,2],[0,2]]){
 $('#extent').selectedIndex=area;$('#roof').selectedIndex=roof;
 globalModel(true);
 if(area===5){a=-.69;b=.57;span=48;cz=4;render()}
 if(area===10||area===11){zoom=.8;cz=4.5;render()}
 if(area===13){a=-.75;b=roof===1?.26:.6;span=26;cz=5;render()}
 if(area===0){b=.85;span=286;cz=42;render()}
 if(!tris.every(t=>t.slice(2).flat().every(Number.isFinite)))throw Error('non-finite');
 ctx.globalCompositeOperation='destination-over';ctx.fillStyle='#132631';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.globalCompositeOperation='source-over';
 fs.writeFileSync('work/model-'+area+'-'+roof+'.png',canvas.toBuffer('image/png'));
 if(area===1||area===5){
  const bytes=modelGLB(),dv=new DataView(bytes.buffer);
  if(dv.getUint32(8,true)!==bytes.length)throw Error('size');
  const doc=JSON.parse(new TextDecoder().decode(bytes.slice(20,20+dv.getUint32(12,true))));
  if(!doc.images.length||doc.images.some(im=>im.mimeType!=='image/png'))throw Error('texture');
  console.log(area,bytes.length,doc.nodes.map(n=>n.name),doc.images.length);
  fs.writeFileSync('work/'+(area===1?'Atlas':'Entrance')+'.glb',bytes)
 }
}
`)
