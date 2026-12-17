const fs=require('fs'),c=require('@napi-rs/canvas').createCanvas(1200,900),els={canvas:c},document={querySelector:s=>els[s]??(els[s]={selectedIndex:0,checked:s!=='#projectOne',value:'5'}),querySelectorAll:s=>[]},window={addEventListener(){}},requestAnimationFrame=f=>f();c.clientWidth=1200;c.clientHeight=900;
const code=fs.readFileSync('docs/offline.html','utf8').split('<script>').slice(1).join('<script>').split('</script>')[0];
document.createElement=()=>require('@napi-rs/canvas').createCanvas(128,128);
eval(code+`
const verify=require('assert').strict;
for(const name of ['mazeMap','libEco','libGrid','mazeGate','mazeCross','mazeDot','mazeLine']){
 const e=$('#'+name);e.style={};e.setAttribute=(k,v)=>e[k]=v
}
$('#libStudy').showModal=()=>{};$('#mazeSeal').checked=false;
mazeOpen();verify.equal($('#mazeDest').value,114);verify.equal(mazeData.contacts.length,100);
verify.equal(mazeData.paths[114].path.length,385);
verify.deepEqual(mazeData.paths[115].near,[114]);
verify.equal(Object.values(mazeData.paths).reduce((s,d)=>s+d.ends,0),7);
for(let n=100;n<=115;n++){
 mazeShow(n);const p=mazeData.paths[n].path;
 for(let i=1;i<p.length;i++)verify.equal(Math.abs(p[i][0]-p[i-1][0])+Math.abs(p[i][1]-p[i-1][1]),1);
}
$('#mazeSeal').checked=true;mazeShow(115);verify($('#mazeSteps').textContent.includes('isolata'));
mazeMode(false);verify($('#mazeInfo').hidden);
`)
