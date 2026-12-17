const fs=require('fs'),c=require('@napi-rs/canvas').createCanvas(700,500),els={canvas:c},document={querySelector:s=>els[s]??(els[s]={selectedIndex:0,checked:s!=='#projectOne',value:'5'}),querySelectorAll:s=>[]},window={addEventListener(){}},requestAnimationFrame=f=>f();c.clientWidth=700;c.clientHeight=500;
const code=fs.readFileSync('docs/offline.html','utf8').split('<script>').slice(1).join('<script>').split('</script>')[0];
eval(code+`
mode(1);
for(let n of [23,22,21,62,35,38]){
 choose(n);$('#camera').selectedIndex=1;$('#tilegrid').checked=false;reset();
 fs.writeFileSync(require('path').join(require('os').tmpdir(),'cpc-'+n+'.png'),canvas.toBuffer('image/png'));
 $('#camera').selectedIndex=2;$('#tilegrid').checked=true;reset();
}
console.log('Camera views OK')
`)
