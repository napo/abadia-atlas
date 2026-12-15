const mazeData=@@MAZEDATA@@;
function mazeMode(on){
 $('#mazeInfo').hidden=!on;$('#libInfo').hidden=on;$('#mazeMap').style.display=on?'':'none';
 $('#libEco').style.display=on?'none':'';$('#ecoCheck').checked=!on;
 if(on){
  $('#mazeDest').innerHTML=Object.keys(mazeData.paths).map(n=>'<option value="'+n+'">'+n+({100:' · scale',114:' · specchio',115:' · oltre lo specchio'}[n]||'')+'</option>').join('');
  $('#libGrid').style.display='';$('#gridCheck').checked=true;
  $('#mazeCross').setAttribute('d',mazeData.marks);mazeShow(114)
 }
}
function mazeOpen(){libOpen();mazeMode(true)}
function mazeShow(n){
 const d=mazeData.paths[n],sealed=$('#mazeSeal').checked,blocked=sealed&&+n===115;
 $('#mazeDest').value=n;
 const overlaps=libRows.filter(r=>r.screens.split(' ').includes(String(n))).map(r=>r.id);
 $('#readingInfo').textContent=symbolLabel(+n)+' · Vani della pianta letteraria sovrapposti alla schermata '+(overlaps.join(', ')||'assenti')+'. La sovrapposizione è geometrica.';
 const p=blocked?mazeData.paths[114].path:d.path;
 const last=p[p.length-1];
 $('#mazeLine').setAttribute('points',p.join(' '));
 $('#mazeDot').setAttribute('cx',last[0]);$('#mazeDot').setAttribute('cy',last[1]);
 $('#mazeGate').style.display=sealed?'':'none';
 $('#mazeSteps').textContent=blocked?'115 isolata. La traccia si ferma nella 114.':(p.length-1)+' passi di griglia · '+d.seq.join(' → ');
 $('#mazeNear').textContent='Confini attraversabili nel modello di base · '+d.near.join(', ')+'. Settori raggiunti nella schermata · '+d.active+' su '+d.parts+'. Settori con un solo vicino · '+d.ends+'.';
}
