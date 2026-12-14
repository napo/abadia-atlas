const geometry=@@GEOMETRY@@;
function geometricModel(row,inRoom=false){
 const [t,n,,o,c,u,v,p,q,h]=row,fit=geometry.fitted[t],d=geometry.details[n+'-'+o];
 const [sx,sy,sz,swap]=fit.params,start=tris.length;
 prototype(t,p,q);
 const origin=cpcInverse((u+d.nativeU-8)*16,(v+d.nativeV-8)*8,h??0,c)
 for(let pt of new Set(tris.slice(start).flatMap(face=>face.slice(2)))){
  let x=pt[0]*sx,y=pt[1]*sy;
  if(swap)[x,y]=[y,x];
  if(inRoom){
   let [X,Y]=[[x,y],[y,-x],[-x,-y],[-y,x]][c];
   pt[0]=origin[0]+X;pt[1]=origin[1]+Y;pt[2]=pt[2]*sz+(h??0)*.6
  }else{pt[0]=x;pt[1]=y;pt[2]*=sz}
 }
 if(inRoom)for(let k=start;k<tris.length;k++)tris[k][1]='ff9354'
}
function geometryInfo(row){
 const [t,n,,o]=row,m=geometry.fitted[t],r=geometry.details[n+'-'+o];
 let [x,y,z,swap]=m.params;
 return '<hr><b>Geometria · tipo '+t+'</b><p>Scala XYZ · '+[x,y,z].join(' / ')+(swap?' · assi scambiati':'')+'<br>IoU sagoma · '+percent(r.before)+' → '+percent(r.after)+'<br>Istanza di '+(r.split==='test'?'verifica':'stima')+'</p><p>'+(m.test?'Verifica su '+m.test+' istanze in '+m.hold.length+' schermate<br>'+percent(m.baseIoU)+' → '+percent(m.testIoU):'Una sola schermata. Nessuna verifica esterna.')+'</p>'
}
function showPlaced(){
 view=1;$('#camera').selectedIndex=1;$('#area').selectedIndex=0;
 $('#projectOne').checked=true;mode(1)
}
