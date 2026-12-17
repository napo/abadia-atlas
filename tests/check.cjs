const fs=require('fs'),c=require('@napi-rs/canvas').createCanvas(700,500),els={canvas:c},document={querySelector:s=>els[s]??(els[s]={selectedIndex:0,checked:s!=='#projectOne',value:'5'}),querySelectorAll:s=>[]},window={addEventListener(){}},requestAnimationFrame=f=>f();c.clientWidth=700;c.clientHeight=500;
const code=fs.readFileSync('docs/offline.html','utf8').split('<script>').slice(1).join('<script>').split('</script>')[0];
eval(code+`
mode(1);
function snap(i){fs.writeFileSync(require('path').join(require('os').tmpdir(),'atlas-'+i)+'.png',canvas.toBuffer('image/png'))}
snap(0);choose(22);snap(1);choose(21);snap(2);$('#area').selectedIndex=1;rebuild();snap(3);
$('#area').selectedIndex=0;choose(65);snap(4);choose(103);snap(5);
canvas.clientWidth=100;canvas.clientHeight=90;
for(let n of list){choose(n);if(!tris.length||tris.some(t=>t.slice(2).some(p=>!p.every(Number.isFinite))))throw Error(n)}
$('#area').selectedIndex=2;
for(let n of [23,65,103]){choose(n);console.log($('#stats').textContent,$('#msg').textContent)}
$('#detail').checked=false;rebuild();
mode(2);for(let t of types){pick(t);if(!tris.length)throw Error(t)}
for(let i=0;i<4;i++){$('#style').selectedIndex=i;render()}
console.log(list.length,types.length)
`)
