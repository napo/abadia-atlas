const fs=require('fs'),c=require('@napi-rs/canvas').createCanvas(700,500),els={canvas:c},document={querySelector:s=>els[s]??(els[s]={selectedIndex:0,checked:s!=='#projectOne',value:'5'}),querySelectorAll:s=>[]},window={addEventListener(){}},requestAnimationFrame=f=>f();c.clientWidth=700;c.clientHeight=500;
const code=fs.readFileSync('docs/offline.html','utf8').split('<script>').slice(1).join('<script>').split('</script>')[0];
eval(code+`

let total=0;
for(const [t,n,f,o,c,x,y,p,q] of data){
  tris=[];prototype(t,p,q);
  if(!tris.length||tris.some(tr=>tr.slice(2).some(pt=>!pt.every(Number.isFinite))))throw Error([t,n,o]);
  total++;
}
console.log(total,'prototypes')
mode(2);for(let t of [9,19,30,31,59,76]){pick(t);fs.writeFileSync('/tmp/proto'+t+'.png',canvas.toBuffer('image/png'))}
`)
