const routing=spatial.routing;
let activeRoute=null,previousDisplay=null;
function shortest(source,target,mask){
 const {points,start}=routing,ok=i=>Boolean(points[i][5]&(1<<mask));
 const matches=(i,z)=>Number.isInteger(z)?i===z:z==='start'?i===start:points[i][4]===z;
 const prev=new Int32Array(points.length).fill(-1),q=[];
 let hasTarget=false;
 for(let i=0;i<points.length;i++)if(ok(i)){
  if(matches(i,source)){prev[i]=i;q.push(i)}
  if(matches(i,target))hasTarget=true
 }
 if(!q.length||!hasTarget)return {error:'Un punto è bloccato. Spostalo o cambia le porte.'};
 for(let k=0;k<q.length;k++){
  let i=q[k];
  if(matches(i,target)){
   const path=[i];while(prev[i]!==i){i=prev[i];path.push(i)}
   return {path:path.reverse(),source,target,mask}
  }
  for(const j of points[i][6])if(prev[j]<0&&ok(j)&&!mealBlocked(points[i],points[j])){prev[j]=i;q.push(j)}
 }
 return {error:'Nessun collegamento con queste porte.'}
}
function setupRouting(){
 const opts='<option value="start">Ingresso · posizione iniziale</option>'+routing.zones.map(([z,k,n])=>'<option value="'+z+'">'+z+' · '+k+' · sch. '+n+'</option>').join('');
 for(const name of ['#origin','#destination'])$(name).innerHTML=opts;
 $('#origin').value='start';$('#destination').value='2-164';
}
function setDoors(value){changeDoors(value?31:0);findRoute()}
function findRoute(refit=true){
 routeRequested=true;
 const mask=doorBits;
 const [source,target]=rp.enabled?rp.ends:[$('#origin').value,$('#destination').value];
 const result=shortest(source,target,mask);
 activeRoute=result.path?result:null;
 $('#saveRoute').disabled=!activeRoute;
 if(!activeRoute){
  const alternatives=[0,31].filter(m=>m!==mask&&shortest(source,target,m).path);
  $('#routeStatus').textContent=result.error+(alternatives.length?' Prova '+(alternatives[0]?'tutte aperte.':'la configurazione iniziale.'):'');
 }else{
  const path=result.path.map(i=>routing.points[i]),floors=[...new Set(path.map(p=>p[0]))];
  $('#routeStatus').textContent=(path.length-1)+' passi · '+floors.map(f=>['Terra','Scriptorium','Biblioteca'][f]).join(' → ');
  if(refit){
  if(!previousDisplay)previousDisplay={extent:$('#extent').selectedIndex,spacing:$('#spacing').value,flags:['#gwall','#gprops','#gmarks'].map(k=>$(k).checked),camera:[a,b,zoom,px,py,cx,cy,cz,span]};
  $('#extent').selectedIndex=floors.length===1?2+floors[0]:0;
  $('#gwall').checked=false;$('#gprops').checked=false;$('#gmarks').checked=false;
  if(floors.length>1)$('#spacing').value=34;}
 }
 routePaint();if(refit&&view===4)globalModel(true)
}
function clearRoute(){
 rp.enabled=false;rp.next=0;rp.ends=[null,null];
 routeRequested=false;activeRoute=null;$('#saveRoute').disabled=true;$('#routeStatus').textContent='';
 if(previousDisplay){
  const old=previousDisplay;previousDisplay=null;
  $('#extent').selectedIndex=old.extent;$('#spacing').value=old.spacing;
  ['#gwall','#gprops','#gmarks'].forEach((k,i)=>$(k).checked=old.flags[i]);
  [a,b,zoom,px,py,cx,cy,cz,span]=old.camera;
  globalModel(false)
 }else globalModel(false);routePaint()
}
function traceRoute(levels,pos,visible){
 if(!activeRoute)return;
 const path=activeRoute.path.map(i=>routing.points[i]);
 const drawn=([f,x,y])=>levels.includes(f)&&visible(x,y);
 const start=tris.length;
 for(let i=0;i<path.length;i++){
  const p=path[i], [f,x,y,h]=p,z=pos(f)+.6*(h-11*f)+.32;
  if(!drawn(p))continue;
  const last=i===path.length-1;
  box(x+.08,y+.08,z,x+.92,y+.92,z+.17,'ffe34b');
  if(!i||last)box(x-.2,y-.2,z,x+1.2,y+1.2,z+3,last?'ff6548':'22ffbe');
  if(i&&drawn(path[i-1])){
   const [F,X,Y,H]=path[i-1],Z=pos(F)+.6*(H-11*F)+.32;
   if(f!==F)box(x+.25,y+.25,Math.min(z,Z),x+.75,y+.75,Math.max(z,Z)+.2,'ffae38');
   box(Math.min(x,X)+.32,Math.min(y,Y)+.32,Math.min(z,Z),Math.max(x,X)+.68,Math.max(y,Y)+.68,Math.max(z,Z)+.15,'ffe34b')
  }
 }
 coarse.push(...tris.slice(start))
}
function saveRoute(){
 if(!activeRoute)return;
 const {source,target,mask,path}=activeRoute;
 const coordinates=path.map(i=>{const [f,x,y,h]=routing.points[i];return [x+.5,-y-.5,+(h*.6).toFixed(2)]});
 const geometry=path.length>1?{type:'LineString',coordinates}:{type:'Point',coordinates:coordinates[0]};
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([JSON.stringify({type:'Feature',properties:{source,target,mask,steps:path.length-1},geometry})],{type:'application/geo+json'}));
 a.download='Atlas-'+source+'-'+target+'-'+mask+'.geojson';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
setupRouting();
