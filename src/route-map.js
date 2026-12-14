const rp={ends:[null,null],next:0,f:0,enabled:false};
function routePick(k){
 rp.next=k;
 if(rp.ends[k]!=null)rp.f=routing.points[rp.ends[k]][0];
 routePaint()
}
function routeFloor(f){rp.f=f;routePaint()}
function routeExpand(){
 const modal=$('#routeDialog');
 if(modal.open)modal.close();
 else{modal.append($('#routeTools'));$('#rpEnlarge').textContent='Riduci';$('#rpShow').hidden=false;modal.showModal()}
}
function routeShrink(){
 $('#routeSlot').append($('#routeTools'));$('#rpEnlarge').textContent='Ingrandisci';$('#rpShow').hidden=true
}
function routeEntrance(){rp.next=0;rp.f=0;routeSet(routing.start)}
function routeSet(id){
 if(!rp.enabled)rp.ends=activeRoute?[activeRoute.path[0],activeRoute.path.at(-1)]:[null,null];
 rp.enabled=true;rp.ends[rp.next]=id;
 if(rp.ends.includes(null)){rp.next=rp.ends.indexOf(null);activeRoute=null;routeRequested=false;$('#saveRoute').disabled=true;$('#routeStatus').textContent='';if(view===4)globalModel(false)}
 else{rp.next=1;findRoute()}
 routePaint()
}
function routeSwap(){
 if(!rp.enabled&&activeRoute)rp.ends=[activeRoute.path[0],activeRoute.path.at(-1)];
 if(rp.ends.includes(null))return;
 rp.ends.reverse();rp.enabled=true;rp.f=routing.points[rp.ends[1]][0];findRoute()
}
function routeClick(e){
 const s=$('#routeSvg'),v=new DOMPoint(e.clientX,e.clientY).matrixTransform(s.getScreenCTM().inverse());
 let best=-1,dist=Math.max(1.7,Math.min(5,9/s.getScreenCTM().a))**2;
 routing.points.forEach(([f,x,y,,,bits],i)=>{
  if(f!==rp.f||!(bits&(1<<doorBits)))return;
  const d=(x+.5-v.x)**2+(y+.5-v.y)**2;
  if(d<dist){dist=d;best=i}
 });
 if(best<0){$('#rpHint').textContent='Fuori dal percorso. Scegli un punto chiaro.';return}
 routeSet(best)
}
function routePaint(){
 if(!$('#routePanel').open||!$('#routeSvg').setAttribute)return;
 const svg=$('#routeSvg'),f=rp.f,P=routing.points;
 const [x0,y0,w,h]=f?[11,27,90,90]:[9,9,206,174];
 svg.setAttribute('viewBox',[x0,y0,w,h].join(' '));
 const size=w/33;
 let floor='',walk='',stairs='',path='',pins='';
 for(const [x,y] of spatial.floors[f])floor+='M'+x+' '+y+'h1v1h-1Z';
 for(const [l,x,y,,,bits,links] of P)if(f===l&&bits&(1<<doorBits)){
  walk+='M'+x+' '+y+'h1v1h-1Z';
  if(links.some(j=>P[j][0]!==l))stairs+='<path d="M'+(x+.5)+' '+(y+.5-size*.63)+'l'+size*.63+' '+size*.63+' '+(-size*.63)+' '+size*.63+' '+(-size*.63)+' '+(-size*.63)+'Z" fill="#489fe9" stroke="#102737" stroke-width=".5"/>'
 }
 let prev=false;
 for(const i of activeRoute?.path||[]){
  const [l,x,y]=P[i];
  if(l===f)path+=(prev?'L':'M')+(x+.5)+' '+(y+.5);
  prev=l===f
 }
 const ends=rp.enabled?rp.ends:activeRoute?[activeRoute.path[0],activeRoute.path.at(-1)]:[null,null];
 ends.forEach((v,k)=>{
  const el=$(k?'#rpB':'#rpA');
  el.setAttribute('aria-pressed',String(k===rp.next));
  el.textContent=(k?'B · ':'A · ')+(v==null?(k?'Arrivo':'Partenza'):['Terra','Scriptorium','Biblioteca'][P[v][0]]);
  if(v==null||P[v][0]!==f)return;
  const [,x,y]=P[v];
  pins+='<g transform="translate('+(x+.5)+' '+(y+.5)+')"><circle r="'+size+'" fill="'+(k?'#ff8b72':'#56f4c6')+'" stroke="#0a222d" stroke-width="'+size*.14+'"/><text font-size="'+size*1.25+'" y="'+size*.43+'" text-anchor="middle" fill="#0b2330" font-weight="bold">'+(k?'B':'A')+'</text></g>'
 });
 svg.innerHTML='<path fill="#63818a" d="'+floor+'"/><path fill="#e2d6b7" d="'+walk+'"/><g stroke-linejoin="round" fill="none"><path stroke="#30414b" stroke-width="'+size*.75+'" d="'+path+'"/><path stroke="#ffd03d" stroke-width="'+size*.42+'" d="'+path+'"/></g>'+stairs+pins;
 $('#rpHint').textContent=!ends.includes(null)?'Scegli A o B per spostarlo.':rp.next?'Scegli l’arrivo, anche su un altro piano.':'Scegli la partenza sulla mappa.';
 document.querySelectorAll('#rpHint + div button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===f)));
 }
