const libRows=@@ROWS@@;
function ecoRoof(v){
 $('#ecoVersion').selectedIndex=v;$('#pitch').checked=true;$('#footprint').checked=false;
 goExtent(21);facadeView(2)
}
function libSelect(id){
 const neighbors=mazeData.contacts.filter(pair=>pair.includes(id)).flat().filter(i=>i!==id);
 $('#mazeEco').innerHTML='Eco · vano '+id+' a contatto con <span translate="no">'+neighbors.join(', ')+'</span>.';
 const r=libRows[id-1];$('#libChoice').value=String(id);
 $('#libDetail').innerHTML='<p class="vNovel"><b>Romanzo</b> · Vano '+id+' · '+(libKindText[r.kind]||r.kind)+'. A contatto con <span translate="no">'+neighbors.join(', ')+'</span>.</p>'
  +'<p class="vGame"><b>Gioco</b> · '+r.shared+' celle su '+r.cells+' in comune con le superfici dell’Atlas. Schermate intersecate · '+(r.screens||'nessuna')+'.</p>'
  +'<p class="vHyp"><b>Ipotesi</b> · Forma e misure del vano sono dell’Atlas. Il confronto usa il centro di ogni cella.</p>';
 document.querySelectorAll('#libEco > g').forEach((el,i)=>el.children[1].setAttribute('fill-opacity',i===id-1?'.72':libRows[i].kind==='Eptagono'?'.34':'.05'))
}
// Section «Gioco e romanzo»: three tabs share one full-page dialog (plan, maze, building).
function cmpTab(n){
 if($('#mazeMap').style)mazeMode(n===1);
 for(let i=0;i<3;i++)$('#cmpT'+i).setAttribute?.('aria-pressed',String(i===n));
 $('#cmpPlan').hidden=n===2;$('#cmpBuilding').hidden=n!==2;
 if(n===2){$('#libInfo').hidden=true;$('#mazeInfo').hidden=true}
}
function cmpOpen(n){libOpen();cmpTab(n||0)}
const libKindPlural={Eptagono:'sale eptagonali',Esterno:'stanze con vista verso l’esterno',Pozzo:'stanze sul pozzo interno',Cieca:'stanze cieche, senza finestre'};
const libKindText={Eptagono:'sala eptagonale di una torre',Esterno:'stanza con vista verso l’esterno',Pozzo:'stanza sul pozzo interno',Cieca:'stanza cieca, senza finestre'};
function libKind(kind){
 const ids=libRows.filter(r=>r.kind===kind).map(r=>r.id);
 document.querySelectorAll('#libEco > g').forEach((el,i)=>el.children[1].setAttribute('fill-opacity',libRows[i].kind===kind?'.62':'.05'));
 $('#libDetail').innerHTML='<p class="vNovel"><b>Romanzo</b> · '+ids.length+' '+(libKindPlural[kind]||kind)+'. Vani <span translate="no">'+ids.join(', ')+'</span>.</p>'
}
function libOpen(){
 if($('#mazeMap').style)mazeMode(false);
 const [g,e,c,a,b]=@@TOTALS@@;
 $('#libCount').textContent=c+' celle comuni · '+a+' solo Atlas · '+b+' solo Eco. Intersezione su unione '+(100*c/(g+e-c)).toFixed(1).replace('.',',')+'%. È una misura di sovrapposizione, non di fedeltà al libro.';
 $('#libChoice').innerHTML=libRows.map(r=>'<option value="'+r.id+'">'+r.id+' · '+r.kind+'</option>').join('');
 document.querySelectorAll('#libEco > g').forEach((el,i)=>{el.style.cursor='pointer';el.onclick=()=>libSelect(i+1)});
 libSelect(1);$('#libStudy').showModal()
}
