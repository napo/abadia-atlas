const libRows=@@ROWS@@;
function ecoRoof(v){
 $('#ecoVersion').selectedIndex=v;$('#pitch').checked=true;$('#footprint').checked=false;
 goExtent(21);facadeView(2)
}
function libSelect(id){
 const neighbors=mazeData.contacts.filter(pair=>pair.includes(id)).flat().filter(i=>i!==id);
 $('#mazeEco').textContent='Eco · vano '+id+' a contatto con '+neighbors.join(', ')+'.';
 const r=libRows[id-1];$('#libChoice').value=String(id);
 $('#libDetail').textContent=r.kind+' · '+r.shared+' celle su '+r.cells+' in comune. Schermate intersecate dalla sagoma · '+(r.screens||'nessuna');
 document.querySelectorAll('#libEco > g').forEach((el,i)=>el.children[1].setAttribute('fill-opacity',i===id-1?'.72':libRows[i].kind==='Eptagono'?'.34':'.05'))
}
function libOpen(){
 if($('#mazeMap').style)mazeMode(false);
 const [g,e,c,a,b]=@@TOTALS@@;
 $('#libCount').textContent=c+' celle comuni · '+a+' solo Atlas · '+b+' solo Eco. Intersezione su unione '+(100*c/(g+e-c)).toFixed(1).replace('.',',')+'%. È una misura di sovrapposizione, non di fedeltà al libro.';
 $('#libChoice').innerHTML=libRows.map(r=>'<option value="'+r.id+'">'+r.id+' · '+r.kind+'</option>').join('');
 document.querySelectorAll('#libEco > g').forEach((el,i)=>{el.style.cursor='pointer';el.onclick=()=>libSelect(i+1)});
 libSelect(1);$('#libStudy').showModal()
}
