// The workspace changes controls only. All spatial views share the same state.
let inLab=false;
function workspace(lab){
 inLab=lab;
 $('body').className=lab?'lab':'explore';
 for(const key of ['exploreTab','labTab']){
  const active=(key==='labTab')===lab;
  $('#'+key).setAttribute?.('aria-pressed',String(active))
 }
 panel(false);
 $('aside').scrollTop=0;
 journeyUpdate();
 if(view===2&&!lab){
  $('#camera').selectedIndex=0;
  $('#projectOne').checked=false;
  mode(1);return
 }
 if(view===1&&!lab&&($('#projectOne').checked||$('#camera').selectedIndex)){
  $('#camera').selectedIndex=0;$('#projectOne').checked=false;rebuild()
 }
 if(view===0||view===5){syncFrame();return}
 render()
}
function journey(key){
 if(!routing.zones.some(r=>r[0]===key))return;
 if(view!==4)mode(4);
 if(outside()||united())goExtent(0);$('#routePanel').open=true;
 rp.enabled=false;rp.next=0;rp.ends=[null,null];rp.f=0;$('#origin').value='start';$('#destination').value=key;
 findRoute();
 $('#routeStatus').scrollIntoView?.({block:'nearest'})
}
function laboratory(m){
 workspace(true);
 if(m!==view)mode(m)
}
function showTools(m){
 $('#entranceHelp').hidden=m!==3;
 $('#roomHelp').hidden=m!==1;
 $('#labGuide').hidden=m!==4;
 $('#doorButton').title='Gestisci le porte del piano terra';
 $('iframe').title=m===5?'Ambienti e collegamenti':'Mappa delle schermate'
}
