const fs=require('fs'),els={},window={},document={getElementById:k=>els[k]??(els[k]={checked:k==='graph',selectedIndex:0,setAttribute(k,v){this[k]=v}}),addEventListener(){}};
window.parent=window;
const script=fs.readFileSync('docs/Spaces.html','utf8').split('<script>')[1].split('</script>')[0];
eval(script+`
for(const a of areas){
 selectZone(id(a));
 if(!els.map.innerHTML.includes('data-key="'+id(a)+'"')||/NaN|undefined|Infinity/.test(els.map.innerHTML))throw Error(id(a));
}
els.connected.checked=true;
for(let i=0;i<3;i++){
 els.floor.selectedIndex=i;els.floor.onchange();els.focus.onclick();
 if(!els.map.innerHTML.includes('<path')||byId[chosen].isolated)throw Error('floor '+i);
}
console.log('OK',areas.length)
`)
