const fs=require('fs'),c=require('@napi-rs/canvas').createCanvas(700,500),els={canvas:c},document={querySelector:s=>els[s]??(els[s]={selectedIndex:0,checked:s!=='#projectOne',value:'5'}),querySelectorAll:s=>[]},window={addEventListener(){}},requestAnimationFrame=f=>f();c.clientWidth=700;c.clientHeight=500;
const code=fs.readFileSync('docs/offline.html','utf8').split('<script>').slice(1).join('<script>').split('</script>')[0];
eval(code+`
$('#spacing').value=34;
const strip=require('@napi-rs/canvas').createCanvas(2100,500),sc=strip.getContext('2d');
sc.fillStyle='#132b32';sc.fillRect(0,0,2100,500);
for(let i=0;i<13;i++){
 $('#extent').selectedIndex=i;globalModel(true);
 if(!tris.length||tris.some(t=>t.slice(2).some(p=>!p.every(Number.isFinite))))throw Error('geometry '+i);
 if(i>=10){
  zoom=.74;cz=5.1;render();
  sc.drawImage(canvas,(i-10)*700,0);
  sc.fillStyle='#ffe1a7';sc.font='bold 22px sans-serif';
  sc.fillText(['01    FINESTRE','02    PORTICATO','03    PORTA'][i-10],(i-10)*700+28,44)
 }
 console.log(i,$('#gstats').textContent)
 fs.writeFileSync(require('path').join(require('os').tmpdir(),'global-'+i+'.png'),canvas.toBuffer('image/png'))
}
fs.writeFileSync('work/Walls.png',strip.toBuffer('image/png'));
$('#extent').selectedIndex=1;
$('#facades').checked=false;globalModel(true);
if(!$('#gstats').textContent.includes('0 aperture'))throw Error('toggle');
$('#facades').checked=true;
for(const row of spatial.holes){
 tris=[];portal(row,0);
 const [,kind,axis,x,y,w,d,z,h]=row;
 const u=(axis?y:x)+.37*w,t=z+1.6;
 for(const face of tris){
  const pts=face.slice(2);
  if(pts.every(p=>p[axis]<u)||pts.every(p=>p[axis]>u)||pts.every(p=>p[2]<t)||pts.every(p=>p[2]>t))continue;
  throw Error('blocked '+row)
 }
}
$('#gwall').checked=false;$('#gmarks').checked=false;
globalModel(true)
for(const batch of [spatial.objects,spatial.refined]){
const boxes=batch.map(o=>o[5]);
for(let [f,n,o,kind,shift,box] of batch){
 const grid=lookup[f]
 for(let x=Math.floor(box[0]);x<Math.ceil(box[3]);x++)for(let y=Math.floor(box[1]);y<Math.ceil(box[4]);y++){
  const floor=grid.get(x+256*y),z=box[2]-(kind==='window'?.5:0);
  if(Math.abs(z-(11*f+(floor===15&&n===23?0:floor))*.6)>1e-6)throw Error('support '+n+' '+o)
 }
 for(let other of boxes)if(other!==box&&[0,1,2].every(j=>other[j]<box[j+3]-1e-6&&box[j]<other[j+3]-1e-6))throw Error('overlap');
}
for(let [f,x,y,dx,dy] of spatial.stairs){
 let g=lookup[f],up=lookup[f+1],k=x+256*y,d=dx+256*dy;
 if(g.get(k)!==13||g.get(k-d)!==12||up.get(k-d)!==1||up.get(k)!==2||up.get(k+d)!==3)throw Error('stair')
}
console.log('PASS',boxes.length,spatial.stairs.length,spatial.coincident.length,spatial.seams.length)
}
`)
