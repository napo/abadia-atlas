const fs=require('fs'),c=require('@napi-rs/canvas').createCanvas(1200,900),els={canvas:c},document={querySelector:s=>els[s]??(els[s]={selectedIndex:0,checked:s!=='#projectOne',value:'5'}),querySelectorAll:s=>[]},window={addEventListener(){}},requestAnimationFrame=f=>f();c.clientWidth=1200;c.clientHeight=900;
const code=fs.readFileSync('docs/offline.html','utf8').split('<script>').slice(1).join('<script>').split('</script>')[0];
document.createElement=()=>require('@napi-rs/canvas').createCanvas(128,128);
eval(code+`
const verify=require('assert').strict;
$('#libStudy').showModal=()=>{};libOpen();verify.equal(libRows.length,56);
verify.equal(libRows.reduce((n,r)=>n+r.shared,0),3156);
for(let n=1;n<=56;n++)libSelect(n);
mode(4);$('#pitch').checked=false;ecoRoof(2);verify(outside());verify($('#pitch').checked);
const top=()=>Math.max(...tris.filter(t=>t[0]==='Roofs').flatMap(t=>t.slice(2).filter(p=>p[0]<97).map(p=>p[2])));
verify.equal(top(),42);ecoRoof(1);verify.equal(top(),34);
`)
