const fs=require('fs'),c=require('@napi-rs/canvas').createCanvas(700,500),els={canvas:c},document={querySelector:s=>els[s]??(els[s]={selectedIndex:0,checked:s!=='#projectOne',value:'5'}),querySelectorAll:s=>[]},window={addEventListener(){}},requestAnimationFrame=f=>f();c.clientWidth=700;c.clientHeight=500;
const code=fs.readFileSync('docs/offline.html','utf8').split('<script>').slice(1).join('<script>').split('</script>')[0];
eval(code+`
let tested=0;
for(let [key,r] of options){
 const row=data.find(t=>t[1]===r.n&&t[3]===r.o);
 const target=new Set(row[11].map(p=>p.join(','))),mask=new Set(r.mask.map(p=>p.join(',')));
 const hit=[...mask].filter(p=>target.has(p)).length;
 const iou=hit/(target.size+mask.size-hit);
 if(Math.abs(r.score-iou)>1e-5||r.fixed>r.score)throw Error(key)
 if(!r.scale)continue;
 const room=rooms.find(t=>t[3]===r.n);
 id=r.n;index=data.indexOf(row);$('#method').selectedIndex=2;tris=[];
 fitted([room],room[1],room[2]);
 if(!tris.length)throw Error('missing mesh '+key)
 let seen=new Set()
 function projectPoint([x,y,z]){
  const X=[x,16-y,16-x,y][row[4]],Y=[y,x,16-y,16-x][row[4]];
  return [(X-Y+32)/2,(X+Y+25-z/.6)/2]
 }
 for(let face of tris){
  const pts=face.slice(2).map(projectPoint);
  let xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
  for(let i=Math.floor(4*Math.min(...xs));i<4*Math.max(...xs);i++)for(let j=Math.floor(4*Math.min(...ys));j<4*Math.max(...ys);j++){
   const sides=pts.map(([x,y],k)=>{let [u,v]=pts[(k+1)%3];return (u-x)*((j+.5)/4-y)-(v-y)*((i+.5)/4-x)});
   if(Math.abs(sides.reduce((a,b)=>a+b))<1e-10)continue;
   if(sides.every(x=>x>=-1e-9)||sides.every(x=>x<=1e-9))seen.add([Math.floor(i/4),Math.floor(j/4)].join(','))
  }
 }
 if(seen.size!==mask.size||[...seen].some(p=>!mask.has(p)))throw Error('raster '+key)
 tested++
}
console.log(options.length,'scores',tested,'reprojected meshes')
`)
