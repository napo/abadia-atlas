const $=s=>document.querySelector(s),data=window.ATLAS_DATA.instances,[rooms,maps]=window.ATLAS_DATA.maps,entrance=window.ATLAS_ENTRANCE||[],canvas=$('canvas'),ctx=canvas.getContext('2d');
const types=[...new Set(data.map(r=>r[0]))].sort((a,b)=>a-b),list=rooms.map(r=>r[3]).sort((a,b)=>a-b),planes=['Piano terra','Scriptorium','Biblioteca'];
let view=1,id=23,index=data.findIndex(r=>r[1]===23&&r[0]===9),tris=[],a,b,zoom,req=false,drag,px,py,cx,cy,cz,span;
const opt=(v,s)=>'<option value="'+v+'">'+s+'</option>';
$('#rooms').innerHTML=list.map(n=>opt(n,n+' · '+planes[rooms.find(r=>r[3]===n)[0]])).join('');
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

function panel(open){$('#doorPanel').hidden=!open;$('#doorButton').setAttribute?.('aria-expanded',String(open))}
function goExtent(i){$('#extent').selectedIndex=i;if(i===13){$('#roof').selectedIndex=1;$('#gwall').checked=true}globalModel(true)}
function mode(m){if(m===3&&window.atlasLoadChunk&&!window.ATLAS_ENTRANCE){atlasLoadChunk('entrance').then(()=>mode(3));return}if(m===2&&!inLab)workspace(true);showTools(m);panel(false);$('aside').scrollTop=0;view=m;engineLabel();document.querySelectorAll('nav button').forEach((el,i)=>{const current=Number(el.dataset.mode)===m;el.classList.toggle('on',current);el.setAttribute('aria-pressed',String(current))});$('iframe').hidden=m!==0&&m!==5;$('main').hidden=!m||m===5;if(!m||m===5){atlasShowPage(m);return}update()}
window.addEventListener('message',e=>{if(e.source!==$('iframe').contentWindow)return;if(list.includes(e.data))jumpRoom(e.data);else if(view===5&&typeof e.data?.journey==='string')journey(e.data.journey)})
function step(d){choose(list[(list.indexOf(id)+d+list.length)%list.length])}
function choose(n){id=n;let i=data.findIndex(r=>r[1]===n&&r[0]===data[index][0]);if(i<0)i=data.findIndex(r=>r[1]===n&&[9,10].includes(r[0]));index=i>=0?i:data.findIndex(r=>r[1]===n);update()}
function pick(t){let i=data.findIndex(r=>r[0]===t&&r[1]===id);selectOne(i<0?data.findIndex(r=>r[0]===t):i)}
function selectOne(i){index=i;id=data[i][1];update()}
function quad(col,p,q,r,u){tris.push([0,col,p,q,r],[0,col,p,r,u])}
function box(x,y,z,X,Y,Z,col){
 let p=[[x,y,z],[X,y,z],[X,Y,z],[x,Y,z]],q=p.map(([x,y])=>[x,y,Z]);quad(col,...q);for(let i=0;i<4;i++){let j=(i+1)%4;quad(col,p[i],p[j],q[j],q[i])}}
function column(x,y,z,h){if(stoneDetail)return carvedColumn(x,y,z,h);
for(let [l,u,r] of [[0,.22,.52],[.22,.42,.42],[.42,h-.43,.31],[h-.43,h-.2,.43],[h-.2,h,.53]]){
let point=(i,d)=>[x+r*Math.cos(i*Math.PI/6),y+r*Math.sin(i*Math.PI/6),z+d];for(let i=0;i<12;i++){quad('ecd5a4',point(i,l),point(i+1,l),point(i+1,u),point(i,u));tris.push([0,'f8dfaf',[x,y,z+u],point(i,u),point(i+1,u)])}}}
// Inputs are local engine coordinates. Height is in engine units, before display scaling.
function cpcAxes(x,y,c){
 switch(c){case 0:return [x,y];case 1:return [16-y,x];case 2:return [16-x,16-y];case 3:return [y,16-x];default:throw Error('camera')}
}
function cpcPixel(x,y,h,c){
 const [p,q]=cpcAxes(x,y,c);
 return [128+8*(p-q),36+4*(p+q-h)]
}
function cpcInverse(u,v,h,c){
 const s=(v-36)/4+h,d=(u-128)/8;
 return cpcAxes((s+d)/2,(s-d)/2,(4-c)%4)
}
function cpcTile(x,y,h,c){
 const [u,v]=cpcPixel(x,y,h,c);
 return [8+u/16,8+v/8]
}

// Geometry in local game units. All architectural dimensions are hypotheses.
function architecture({box,quad,column},cfg){
 const count={pavimenti:0,muri:0,gradini:0,parapetti:0,colonne:0,archi:0,motivi:0};
 const stone='dbaf78',light='efcf97';
 function floor(x,y,z,f,motif){
  count.pavimenti++;
  const colors=[['d6b17e','f2d9a8'],['a1b9ab','d5d9bb'],['839bad','adbccc']][f];
  box(x,y,-1,x+1,y+1,z-.055,'816754');
  const pattern={13:['9d6646','c98e56'],14:['da9e57','396b6c'],15:['719b91','709991'],16:['477f83','568885']};
  const palette=pattern[motif]||colors;
  if(motif)count.motivi++;
  box(x+.014,y+.014,z-.055,x+.986,y+.986,z,palette[(motif===13?y:x+y)&1]);
  if(motif===16)quad('e9cd90',[x+.5,y+.16,z+.01],[x+.84,y+.5,z+.01],[x+.5,y+.84,z+.01],[x+.16,y+.5,z+.01]);
 }
 function wall(x,y,h){
  count.muri++;
  box(x,y,-1,x+1,y+1,h,'ba754c');
  box(x-.035,y-.035,h,x+1.035,y+1.035,h+.16,light);
 }
 // Place individual dressed stones only on faces exposed to lower terrain.
 function edge(x,y,dx,dy,z,lo,kind){
  const u=x+(dx===1),v=y+(dy===1);
  function bar(a,b,bottom,top,width,color){
   const X=u+(dx?0:a),Y=v+(dx?a:0);
   box(X-(dx?width:0),Y-(dy?width:0),bottom,
       X+(dx?width:b-a),Y+(dy?width:b-a),top,color);
  }
  if(kind==='wall'){
   let n=Math.ceil((z-lo)/.52);
   for(let j=0;j<n;j++){
    const t=lo+j*(z-lo)/n;
    if(j%2){bar(.01,.49,t,t+(z-lo)/n-.025,.025,'c28055');bar(.51,.99,t,t+(z-lo)/n-.025,.025,'d59360')}
    else bar(.01,.99,t,t+(z-lo)/n-.025,.025,'cc8859');
   }
   bar(0,1,z-.25,z-.11,.085,stone);
  }else if(kind==='step'){
   count.gradini++;bar(0,1,z-.12,z+.015,.055,light);
  }else{
   count.parapetti++;bar(0,1,z,z+.23,.12,stone);
   for(let a of [.18,.68])bar(a,a+.13,z+.23,z+.89,.075,'ecd3a4');
   bar(0,1,z+.89,z+1.06,.14,light);
  }
 }
 function arch(x,y,vertical,width,z){
  count.archi++;
  const r=width/2, spring=z+2.7;
  const point=(u,v,h)=>vertical?[x+v,y+u,h]:[x+u,y+v,h];
  for(let side of [-1,1]){
   const [X,Y]=point(side*(r+.18),0,0);
   box(X-.19,Y-.19,z,X+.19,Y+.19,spring,stone);
   box(X-.28,Y-.28,spring-.18,X+.28,Y+.28,spring,light);
  }
  for(let j=0;j<13;j++){
   let a=j*Math.PI/13+.004,b=(j+1)*Math.PI/13-.004;
   let ring=d=>[[r,a],[r+.38,a],[r+.38,b],[r,b]].map(([R,t])=>point(R*Math.cos(t),d,spring+R*Math.sin(t)));
   let A=ring(-.24),B=ring(.24),color=j%2?stone:light;
   quad(color,...A);quad(color,...B);
   for(let k=0;k<4;k++)quad(color,A[k],A[(k+1)%4],B[(k+1)%4],B[k]);
  }
 }
 function build(room,grid,instances,ox,oy){
  const [f,rx,ry,n]=room,baseX=rx*16,baseY=ry*16;
  const motifs=new Map();
  if(cfg.decor)for(const inst of instances){
   if(inst[0]<13||inst[0]>16)continue;
   for(const [u,v] of inst[11])motifs.set(u+256*v,inst[0])
  }
  function pattern(i,j,h){
   const [P,Q]=[[i,j],[16-j,i],[16-i,16-j],[j,16-i]][instances[0][4]];
   const u=Math.round((P-Q+30)/2),v=Math.round((P+Q+23-h)/2);
   return motifs.get(u+256*v)
  }
  const raw=(x,y)=>grid.get((baseX+x)+256*(baseY+y));
  const get=(x,y)=>n===23&&x>=0&&x<16&&y>=0&&y<16&&raw(x,y)===15?0:raw(x,y);
  const dirs=[[1,0],[0,1],[-1,0],[0,-1]];
  for(let x=0;x<16;x++)for(let y=0;y<16;y++){
   let h=get(x,y),X=x+ox,Y=y+oy;
   if(!cfg.detail){
    box(X,Y,-1,X+1,Y+1,raw(x,y)>=14?5:raw(x,y)*.6,raw(x,y)>=14?'b97549':'8ebdb2');continue
   }
   let adj=dirs.map(([i,j])=>get(x+i,y+j));
   let z=h*.6;
   if(h>=14){
    z=cfg.height+Math.max(0,...adj.filter(v=>v<14).map(v=>v*.6));
    wall(X,Y,z);
   }else floor(X,Y,z,f,cfg.decor&&cfg.floorMap?cfg.floorMap(baseX+x,baseY+y):pattern(x+.5,y+.5,h));
   dirs.forEach(([dx,dy],i)=>{
    let v=adj[i];
    if(h>=14&&v<14)edge(X,Y,dx,dy,z,v*.6,'wall');
    if(h<14&&v===h-1)edge(X,Y,dx,dy,z,v*.6,'step');
    if(cfg.rails&&h<14&&v<h-1)edge(X,Y,dx,dy,z,v*.6,'rail');
   })
  }
  if(!cfg.detail)return;
  // Only short, level runs between two obstacles qualify as possible portals.
  if(cfg.arches)for(let vertical of [false,true])for(let row=1;row<15;row++){
   const at=(i,j=row)=>vertical?get(j,i):get(i,j);
   for(let start=1;start<14;start++){
    if(at(start-1)<14||at(start)>=14)continue;
    let end=start;while(end<16&&at(end)===at(start))end++;
    if(end>=16||at(end)<14||end-start<2||end-start>5)continue;
    const pass=d=>Array.from({length:end-start},(_,i)=>Math.abs(at(start+i,row+d)-at(start))<=1).every(Boolean);
    if(!pass(1)||!pass(-1))continue;
    if(at(start-1,row+1)>=14&&at(end,row+1)>=14)continue;
    let mid=(start+end)/2;
    arch(ox+(vertical?row+.5:mid),oy+(vertical?mid:row+.5),vertical,end-start,at(start)*.6);
   }
  }
  if(cfg.columns)for(let [type,,,,cam,u,v,g,k,height] of instances){
   if(type!==9&&type!==10)continue;
   for(let j=0;j<=k;j++){
    let P=v+u-26.5+(height??0)/2-(type===10?2*j:0),Q=v-u+3.5+(height??0)/2-(type===9?2*j:0);
    let [i,l]=[[P,Q],[Q,16-P],[16-P,16-Q],[16-Q,P]][cam];
    if(n===22){i=u===20?1:15;l=6.5+j*2}
    if(n===23){i=u===15?12.5:3.5;l=13.5-j*2}
    if(i<0||l<0||i>=16||l>=16)continue;
    let z=get(Math.floor(i),Math.floor(l));if(z>=14)continue;
    column(ox+i,oy+l,z*.6,g+3);count.colonne++;
   }
  }
 }
 return {build,count};
}

// Interpretive geometry. The traced drawing footprint remains available separately.
function prototype(t,p,q){
 const [kind]=labels[t],cream='f2cf92',wood='ac6034',brick='c37b50',dark='215665',teal='388e8e';
 const B=box,N=Math.min(5,p+1),L=2+Math.min(7,p+q),H=3+q*.5;
 function post(x,y,z,h,r=.1,color=cream){B(x-r,y-r,z,x+r,y+r,z+h,color)}
 function ring(x,z,r,start,end,offset=0,col=cream){
  let P=(u,a,y)=>[x+u*Math.cos(a),y,z+u*Math.sin(a)];
  for(let i=0;i<16;i++){
   let a=start+(end-start)*i/16,b=start+(end-start)*(i+1)/16;
   let A=[P(r,a,0),P(r+.18,a,0),P(r+.18,b,0),P(r,b,0)],C=A.map(([X,Y,Z])=>[X,.28,Z]);
   quad(col,...A);quad(col,...C);for(let j=0;j<4;j++)quad(i%2?col:'d49965',A[j],A[(j+1)%4],C[(j+1)%4],C[j])
  }
 }
 function disc(x,y,z,r,h,c){
  const pt=(i,Z)=>[x+r*Math.cos(i*Math.PI/10),y+r*Math.sin(i*Math.PI/10),Z];
  for(let i=0;i<20;i++){quad(c,pt(i,z),pt(i+1,z),pt(i+1,z+h),pt(i,z+h));quad(c,[x,y,z+h],pt(i,z+h),pt(i+1,z+h),[x,y,z+h])}
 }
 function masonry(width,height){
  for(let j=0;j<height;j++)for(let i=-(j%2)*.5;i<width;i++)B(Math.max(i,0),0,j*.48,Math.min(width,i+.98),.65,j*.48+.46,j%2?brick:'d99762')
 }
 switch(kind){
 case 'column':for(let i=0;i<=q;i++)column(i*2,0,0,p+3);break;
 case 'arch':case 'arcade':
  for(let i=0;i<N;i++)ring(3*i+1.5,4,1.4,0,Math.PI);
  if(kind==='arcade')for(let i=0;i<=N;i++)column(3*i,.14,0,4);break;
 case 'window':
  for(let i=0;i<N;i++){
   let x=i*2.7;
   B(x,0,0,x+2,.16,3,dark);
   for(let j=0;j<4;j++)post(x+j*2/3,.2,0,3,.047);
   for(let j=0;j<3;j++)B(x,.16,1+j*.9,x+2,.26,1.08+j*.9,cream);
   for(let sign of [-1,1]){
    let A=[x+1+sign,0,3],C=[x+1,0,4.35];
    quad(dark,A,C,C,[x+1,0,3]);quad(cream,A,C,[x+1,.2,4.45],[A[0]+sign*.12,.2,3])
   }
   post(x+1,.15,3,1.35,.055)
  }break;
 case 'wall':case 'corner':case 'pier':
  masonry(kind==='pier'?1:L,Math.round(H*2));if(kind==='corner')B(0,.65,0,.65,3,Math.round(H*2)*.48,brick);break;
 case 'open':case 'lintel':
  for(let j=0;j<=(kind==='lintel'?1:N);j++)post(2.6*j,0,0,H,.36,brick);
  B(-.36,-.36,H,2.6*(kind==='lintel'?1:N)+.36,.36,H+.7,brick);break;
 case 'rail':case 'railcorner':case 'trim':case 'trimcorner':case 'teeth':case 'teethcorner':
  for(let j=0;j<(kind.endsWith('corner')?2:1);j++){
   const bar=(a,b,z,h)=>B(j?0:a,j?a:0,z,j?.32:b,j?b:.32,z+h,cream);
   bar(0,L,1,.23);if(!kind.startsWith('trim')){
    if(kind.startsWith('rail'))bar(0,L,0,.18);
    for(let i=0;i<L;i+=.5)bar(i,i+.15,kind.startsWith('rail')?0:.64,kind.startsWith('rail')?1:.36)
   }
  }break;
 case 'stairs':case 'landing':case 'slope':
  for(let j=0;j<q+2;j++)B(0,j,0,p+3,j+1,(j+1)*.52,j%2?brick:cream);
  if(kind==='landing')B(0,q+2,0,p+3,q+5,(q+2)*.52,teal);break;
 case 'floor':case 'platform':
  for(let i=0;i<p+2;i++)for(let j=0;j<q+2;j++){
   B(i,j,0,i+.99,j+.99,kind==='floor'?.14:1,(i+j)%2?cream:t===14?brick:teal);
   if([16,56,57,80,82].includes(t))disc(i+.5,j+.5,kind==='floor'?.14:1,.25,.03,dark)
  }break;
 case 'table':
  B(0,0,1.5,L,1.7,1.77,wood);
  for(let x of [.25,L-.25])for(let y of [.22,1.48])post(x,y,0,1.5,.14,wood);break;
 case 'cloth':case 'bed':
  B(0,0,0,L,2,1,teal);B(0,0,1,L,2,1.12,cream);
  if(kind==='bed'){B(0,0,0,.18,2,2.1,wood);B(.2,.25,1.12,1,1.75,1.4,cream)}break;
 case 'pyramid':case 'gable':
  for(let j=0;j<12;j++){let i=j*.12;B(i,kind==='gable'?0:i,j*.15,3-i,kind==='gable'?.65:3-i,j*.15+.15,brick)}break;
 case 'candles':
  post(0,0,0,1.4);disc(0,0,0,.42,.12,wood);B(-.85,-.06,1.35,.85,.06,1.46,cream);
  for(let i of (t===59?[-.75,0,.75]:[-.75,.75])){post(i,0,1.46,.86);post(i,0,2.32,.19,.05,'ff8c35')}break;
 case 'plates':case 'bowls':
  for(let i=0;i<=q;i++){disc(1.3*i,0,0,.5,kind==='bowls'?.32:.12,cream);disc(1.3*i,0,kind==='bowls'?.32:.12,.36,.02,teal)}break;
 case 'bucket':case 'vessel':
  disc(0,0,0,.58,1,wood);disc(0,0,1,.62,.12,cream);disc(0,0,1.12,.5,.015,dark);
  if(kind==='bucket')ring(0,1,.55,0,Math.PI);else for(let i of [-.56,.56])ring(i,.72,.21,0,Math.PI*2);break;
 default:throw Error(kind)
 }
}
function frameModel(){
 const points=tris.flatMap(t=>t.slice(2)),axis=i=>{let v=points.map(p=>p[i]);return [Math.min(...v),Math.max(...v)]};
 let dims=[0,1,2].map(axis);[cx,cy,cz]=dims.map(([a,b])=>(a+b)/2);
 span=Math.max(2,Math.hypot(...dims.map(([a,b])=>b-a))*1.36)
}
// Guess a support point from the lower envelope of each occupied tile column.
// Do not fill missing depth or move a feature into a neighbouring room.
function placeDetails(selected,rx,ry,records=data){
 let placed=0,skipped=0;
 for(let [f,X,Y,n] of selected){
  for(let [t,num,,,cam,,,p,q,h,,cells] of records){
   if(num!==n||![19,20,30,31,32,59,60,61,69,70,74,76,77].includes(t))continue;
   if(h===null){skipped++;continue}
   let bottom=new Map();
   for(let [x,y] of cells)bottom.set(x,Math.max(y,bottom.get(x)??-Infinity));
   let u=0,v=0;
   for(let [x,y] of bottom){u+=x+y-26.5+h/2;v+=y-x+3.5+h/2}
   u/=bottom.size;v/=bottom.size;
   let [x,y]=[[u,v],[v,16-u],[16-u,16-v],[16-v,u]][cam];
   let height=lookup[f].get(16*X+Math.floor(x)+256*(16*Y+Math.floor(y)));
   if(x<0||x>=16||y<0||y>=16||height==null||height>=14||Math.abs(height-h)>2){skipped++;continue}
   let start=tris.length;prototype(t,p,q);
   let points=tris.slice(start).flatMap(r=>r.slice(2)),unique=new Set(points);
   let bounds=[0,1,2].map(k=>{let vs=points.map(pt=>pt[k]);return [Math.min(...vs),Math.max(...vs)]});
   let [U,V]=bounds.map(([a,b])=>(a+b)/2),swap=([19,31,70].includes(t)?1:0)^(cam%2);
   let dx=bounds[swap][1]-bounds[swap][0],dy=bounds[1-swap][1]-bounds[1-swap][0];
   let fits=true;
   for(let i=Math.floor(x-dx/2);i<=Math.floor(x+dx/2);i++)for(let j=Math.floor(y-dy/2);j<=Math.floor(y+dy/2);j++)
    if(i<0||j<0||i>15||j>15||lookup[f].get(X*16+i+256*(Y*16+j))!==height)fits=false;
   if(!fits){tris.length=start;skipped++;continue}
   for(let pt of unique){
    let a=pt[0]-U,b=pt[1]-V;
    pt[0]=16*(X-rx)+x+(swap?b:a);pt[1]=16*(Y-ry)+y+(swap?a:b);pt[2]+=height*.6
   }
   placed++
  }
 }
 return [placed,skipped]
}

const labels=window.ATLAS_DATA.labels;
const fits=window.ATLAS_DATA.fits;
const statuses={candidate:'Candidata',weak:'Debole',ambiguous:'Ambigua',no_depth:'Quota assente',excluded:'Nessuna sovrapposizione valida'};
const percent=v=>(100*v).toFixed(1)+'%';
const options=Object.entries(fits).sort((a,b)=>b[1].score-a[1].score);
$('#results').innerHTML='<option value="">Esamina 97 confronti…</option>'+options.map(([key,r])=>opt(key,percent(r.score)+' · '+statuses[r.status]+' · '+r.n+'/'+r.o+' · tipo '+r.t)).join('');
function inspectFit(key){
 if(!key)return;$('#projectOne').checked=false;
 let r=fits[key];view=1;index=data.findIndex(i=>i[1]===r.n&&i[3]===r.o);id=r.n;
 $('#area').selectedIndex=0;$('#detail').checked=true;$('#decor').checked=true;
 $('#method').selectedIndex=2;mode(1)
}
function overlay(row){
 let r=fits[row[1]+'-'+row[3]];
 if(!r)return '';
 let orig=new Set(row[11].map(p=>p.join(','))),pred=new Set(r.mask.map(p=>p.join(',')));
 let cells=[...new Set([...orig,...pred])].map(p=>p.split(',').map(Number)),xs=cells.map(c=>c[0]),ys=cells.map(c=>c[1]);
 let viewBox=[Math.min(...xs)-1,Math.min(...ys)-1,Math.max(...xs)-Math.min(...xs)+3,Math.max(...ys)-Math.min(...ys)+3].join(' ');
 let svg=cells.map(([x,y])=>{let key=x+','+y;return '<rect x="'+x+'" y="'+y+'" width=".96" height=".96" fill="'+(orig.has(key)?pred.has(key)?'#83d4c3':'#ffa263':'#aaaaff')+'"/>'}).join('');
 return '<h2>'+percent(r.score)+' IoU</h2><p>Vecchia proiezione · '+percent(r.prior)+'</p>'+statuses[r.status]+' · '+(r.scale?'scala ×'+r.scale+' · margine '+percent(r.margin):'nessuna posa')+'<svg viewBox="'+viewBox+'">'+svg+'</svg><span style="color:#83d4c3">Comuni</span> · <span style="color:#ffa263">Solo motore</span> · <span style="color:#aaaaff">Solo modello</span><p>Scala 1 ottimizzata '+percent(r.fixed)+(r.previous===null?'':' · Precedente '+percent(r.previous))+'</p>'
}
function fitted(selected,rx,ry){
 let rule=$('#method').selectedIndex;
 if(rule===1)return placeDetails(selected,rx,ry);
 let added=0,total=0;
 for(let [,X,Y,n] of selected)for(let [key,r] of options){
  if(r.n!==n)continue;total++;
  if(rule===0?r.status!=='candidate':key!==id+'-'+data[index][3]||!r.scale)continue;
  const row=data.find(v=>v[1]===n&&v[3]===r.o);
  const start=tris.length;prototype(r.t,row[7],row[8]);
  const pts=new Set(tris.slice(start).flatMap(t=>t.slice(2)));
  let [u,v]=[0,1].map(k=>{let values=Array.from(pts,p=>p[k]);return (Math.min(...values)+Math.max(...values))/2});
  for(let pt of pts){
   let a=(pt[0]-u)*r.scale,b=(pt[1]-v)*r.scale;
   pt[0]=16*(X-rx)+r.x+(r.swap?b:a);pt[1]=16*(Y-ry)+r.y+(r.swap?a:b);pt[2]=r.z*.6+pt[2]*r.scale
  }
  added++
 }
 return [added,total-added]
}

const geometry=window.ATLAS_DATA.geometry;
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

// Repeating procedural materials shared by the software renderer and glTF.
const finishes={
 bd8660:['Fasce sfalsate',5,4,0xc89062,0x966145,0x604435],
 '509497':['Reticolo',4,4,0x458182,0x276167,0x163e46],
 a4563c:['Mattoni minuti',3.6,2.4,0xb9684a,0x966048,0xe3b98a],
 a45840:['Mattoni lunghi',4.8,4.8,0xb9684a,0x966048,0xe3b98a],
 b06c48:['Laterizio',4,4,0xb9684a,0x966048,0xe3b98a],
 e3b57f:['Pietra di coronamento',4,2,0xe3c89d,0xc3a77c,0x9a805e],
 '8bbfb0':['Lastricato',4,4,0xb2ab96,0x888d80,0x6a685e],
 d8c6a9:['Scacchi',4,4,0xb26a4b,0xe3c9a3,0x866549],
 '95b7d2':['Rosette',4,4,0x527581,0x89a1a1,0x435f68],
 '934d38':['Coppi',3,3,0x90412e,0xc06b48,0x713421],
 c2ab8b:['Conci',4,4,0xd3c09d,0xb29c7b,0x907454]
};
const tileCache={};
function texture(key){
 if(tileCache[key])return tileCache[key];
 const [name,s,t,A,B,M]=finishes[key],pixels=new Uint32Array(128*128);
 const blend=(a,b,k)=>[16,8,0].reduce((v,n)=>v|(Math.max(0,Math.min(255,((a>>n)&255)*(1-k)+((b>>n)&255)*k))<<n),0);
 const brick=['b06c48','a4563c','a45840','bd8660'].includes(key),roof=key==='934d38',chess=key==='d8c6a9',rose=key==='95b7d2';
 const cols=brick?3:roof?8:4,rows=brick?8:roof?6:4;
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  let v=y*rows/128,j=Math.floor(v),u=x*cols/128+((brick||key==='c2ab8b')&&j%2?.5:0),i=Math.floor(u)%cols;
  u%=1;v%=1;
  let k=chess?(i+j)%2:((37*i+17*j+13*i*j)%19)/20;
  if(rose)k=Math.abs(u-.5)+Math.abs(v-.5)<.28?.92:.18;
  let color=blend(A,B,rose||roof?k:.5+(k-.5)*.52),noise=((x*7+y*41+x*y*3)%29)/29;
  if(rose&&Math.abs(u-.5)+Math.abs(v-.5)<.1)color=0xdbb57b;
  if(u<cols/128||v<rows/128)color=blend(color,M,roof?.55:.23);
  else if(roof)color=blend(color,0x48251b,.33*(.5+.5*Math.cos(u*6.283)));
  else if(u<cols/64||v<rows/64)color=blend(color,0xffefd5,.05);
  pixels[x+y*128]=blend(color,noise>.5?0xffffff:0,Math.abs(noise-.5)*.09)
 }
 return tileCache[key]={pixels,s,t,avg:blend(A,B,.5)}
}
function projectUV(key,X,Y,Z){
 const {s,t}=texture(key);
 return Math.abs(Z)>=Math.max(Math.abs(X),Math.abs(Y))?p=>[p[0]/s,p[1]/t]:
 Math.abs(X)>Math.abs(Y)?p=>[p[1]/s,-p[2]/t]:p=>[p[0]/s,-p[2]/t]
}
function occlude(pix,depth,W,H,scale){
 const radius=Math.min(18,Math.max(2,Math.round(scale*.55)));
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=x+y*W,z=depth[i];if(z< -90000)continue;
  let shade=0;
  for(let r=2;r<=radius;r*=2){
   for(const step of [r,-r,r*W,-r*W]){
    const diff=depth[i+step]-z;
    if(diff>r/scale*1.65&&diff<6)shade+=.048
   }
  }
  const k=1-Math.min(.39,shade);
  pix[i*4]*=k;pix[i*4+1]*=k;pix[i*4+2]*=k
 }
}
let stoneDetail=false;
function carvedColumn(x,y,z,h){
 const bands=[[0,.5],[.13,.5],[.19,.43],[.24,.46],[.32,.37],[.39,.31],[h-.66,.275],[h-.6,.33],[h-.53,.31],[h-.26,.47],[h-.18,.48],[h-.16,.52],[h,.52]];
 const point=(i,j)=>{
  const [a,r]=bands[j],theta=i*Math.PI/12;
  const radius=dressedStone?r*(1+.012*Math.sin(3*theta+x+y)):r*((j===5||j===6)&&i%2?.91:1);
  return [x+radius*Math.cos(theta),y+radius*Math.sin(theta),z+a]
 };
 for(let i=0;i<24;i++){
  for(let j=1;j<bands.length;j++)quad('ecd5a4',point(i,j-1),point(i+1,j-1),point(i+1,j),point(i,j));
  tris.push([0,'f8dfaf',[x,y,z+h],point(i,12),point(i+1,12)])
 }
 for(const i of [-1,1])for(const j of [-1,1]){
  const X=x+i*.27,Y=y+j*.27;
  stoneBlock(X-.088,Y-.088,z+h-.42,X+.088,Y+.088,z+h-.18,'ecd5a4')
 }
}
function cover(row,base,roof){
 const [f,axis,x,y,w,d,h]=row;
 const point=(u,v,t)=>[x+(axis?v:u),y+(axis?u:v),base+h+t];
 const rise=Math.min(2.4,w*.34);
 function arc(i,v,r=0){
  let angle=i*Math.PI/24;
  return point(w/2-(w/2-r)*Math.cos(angle),v,(rise-r)*Math.sin(angle))
 }
 for(let i=0;i<24;i++){
  quad('c2ab8b',arc(i,0),arc(i+1,0),arc(i+1,d),arc(i,d));
  for(let j=0;j<=d;j+=d/Math.ceil(d/4)){
   const a=Math.max(0,j-.10),b=Math.min(d,j+.10);
   quad('e6c18a',arc(i,a,.12),arc(i+1,a,.12),arc(i+1,b,.12),arc(i,b,.12));
   for(const v of [a,b])quad('d6ae79',arc(i,v),arc(i+1,v),arc(i+1,v,.12),arc(i,v,.12))
  }
 }
 if(!roof)return;
 for(let side of [0,w]){
  const ridge=w/2,peak=rise*1.45+.35;
  quad('934d38',point(side,0,rise*.46),point(side,d,rise*.46),point(ridge,d,peak),point(ridge,0,peak));
  quad('c2ab8b',point(side,0,0),point(side,d,0),point(side,d,rise*.46),point(side,0,rise*.46))
 }
 for(const v of [0,d])for(let i=0;i<24;i++){
  const top=k=>{const u=w/2*(1-Math.cos(k*Math.PI/24));return point(u,v,rise*.46+(rise*.99+.35)*(1-Math.abs(2*u/w-1)))};
  quad('b06c48',arc(i,v),arc(i+1,v),top(i+1),top(i))
 }
}

function modelGLB(){
 const doc={asset:{version:'2.0',generator:'Abadia Atlas'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],images:[],textures:[],bufferViews:[],accessors:[],buffers:[]};
 const parts=[],materials=new Map(),layers=new Map();let total=0;
 function add(bytes,target){
  const v=doc.bufferViews.push({buffer:0,byteOffset:total,byteLength:bytes.length,target})-1;
  parts.push([total,bytes]);total+=(bytes.length+3)&~3;return v
 }
 function accessor(values,size,position){
  const array=new Float32Array(values);
  const a={bufferView:add(new Uint8Array(array.buffer),34962),componentType:5126,count:array.length/size,type:'VEC'+size};
  if(position){
   a.min=[Infinity,Infinity,Infinity];a.max=a.min.map(x=>-x);
   for(let i=0;i<array.length;i++){a.min[i%3]=Math.min(a.min[i%3],array[i]);a.max[i%3]=Math.max(a.max[i%3],array[i])}
  }
  return doc.accessors.push(a)-1
 }
 function material(key){
  if(materials.has(key))return materials.get(key);
  const pbr={metallicFactor:0,roughnessFactor:.91};
  if(finishes[key]){
   const c=document.createElement('canvas');c.width=c.height=128;
   const ctx=c.getContext('2d'),im=ctx.createImageData(128,128);
   texture(key).pixels.forEach((v,i)=>im.data.set([v>>16,(v>>8)&255,v&255,255],4*i));
   ctx.putImageData(im,0,0);
   const png=Uint8Array.from(atob(c.toDataURL('image/png').split(',')[1]),s=>s.charCodeAt(0));
   const source=doc.images.push({mimeType:'image/png',bufferView:add(png)})-1;
   pbr.baseColorTexture={index:doc.textures.push({source})-1}
  }else{
   const v=parseInt(key,16);
   pbr.baseColorFactor=[16,8,0].map(k=>Math.pow(((v>>k)&255)/255,2.2)).concat(1)
  }
  const i=doc.materials.push({name:finishes[key]?.[0]||'Atlas '+key,doubleSided:true,pbrMetallicRoughness:pbr})-1;
  materials.set(key,i);return i
 }
 for(const [group,col,p,q,r] of tris){
  const [a,b,c]=q.map((v,i)=>v-p[i]),[d,e,f]=r.map((v,i)=>v-p[i]);
  const X=b*f-c*e,Y=c*d-a*f,Z=a*e-b*d,n=Math.hypot(X,Y,Z);
  if(n<1e-9)continue;
  const name=group||'Route';
  if(!layers.has(name))layers.set(name,new Map());
  const layer=layers.get(name);
  if(!layer.has(col))layer.set(col,{v:[],uv:[],norm:[]});
  const part=layer.get(col),uv=finishes[col]?projectUV(col,X,Y,Z):null;
  for(const pt of [p,q,r]){
   part.v.push(pt[0],pt[2],-pt[1]);part.norm.push(X/n,Z/n,-Y/n);
   if(uv)part.uv.push(...uv(pt))
  }
 }
 for(const [name,layer] of layers){
  const primitives=[];
  for(const [col,{v,uv,norm}] of layer){
   const attributes={POSITION:accessor(v,3,true),NORMAL:accessor(norm,3)};
   if(uv.length)attributes.TEXCOORD_0=accessor(uv,2);
   primitives.push({material:material(col),attributes})
  }
  const mesh=doc.meshes.push({name,primitives})-1;
  doc.scenes[0].nodes.push(doc.nodes.push({mesh,name})-1)
 }
 doc.buffers.push({byteLength:total});
 const json=new TextEncoder().encode(JSON.stringify(doc)),len=(json.length+3)&~3;
 const out=new Uint8Array(28+len+total),dv=new DataView(out.buffer);
 [0x46546c67,2,out.length,len,0x4e4f534a].forEach((v,i)=>dv.setUint32(i*4,v,true));
 out.fill(32,20,20+len);out.set(json,20);dv.setUint32(20+len,total,true);dv.setUint32(24+len,0x004e4942,true);
 for(const [offset,bytes] of parts)out.set(bytes,28+len+offset);
 return out
}
function exportGLB(){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([modelGLB()],{type:'model/gltf-binary'}));
 a.download='Atlas-'+$('#extent').selectedIndex+'.glb';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}

const spatial=window.ATLAS_DATA.spatial;
function portal(row,base){
 const [,kind,a,x,y,w,d,z,h]=row,isWindow=kind==='window';
 const sill=z+(isWindow?.8:0),crown=Math.min(h-.38,z+(isWindow?4.3:4.5));
 const jamb=.17,rise=kind==='door'?0:Math.min((w-2*jamb)/2,crown-sill-2);
 const point=(u,v,t)=>[x+(a?v:u),y+(a?u:v),base+t];
 const block=(u,U,v,V,t,T,color)=>{
  box(...point(u,v,t),...point(U,V,T),color)
 };
 for(const u of [0,w-jamb])block(u,u+jamb,0,d,sill,h,'c08051');
 const count=rise?24:1;
 const curve=i=>{
  let t=Math.PI*i/count;
  if(isWindow){const k=i/count*2-1;return [w/2+(w/2-jamb)*k,crown-rise+rise*Math.sqrt(1-Math.abs(k))]}
  return [w/2-(w/2-jamb)*Math.cos(t),crown-rise+rise*Math.sin(t)]
 };
 for(let i=0;i<count;i++){
  const [u,t]=curve(i),[U,T]=curve(i+1);
  for(const v of [0,d]){
   quad('b06c48',point(u,v,t+.21),point(U,v,T+.21),point(U,v,h),point(u,v,h));
   quad(i%2?'f6d79e':'dfb47b',point(u,v,t),point(U,v,T),point(U,v,T+.21),point(u,v,t+.21))
  }
  quad('86533c',point(u,0,t),point(U,0,T),point(U,d,T),point(u,d,t));
 }
 quad('e3b57f',point(jamb,0,h),point(w-jamb,0,h),point(w-jamb,d,h),point(jamb,d,h));
 if(isWindow){
  block(w/2-.055,w/2+.055,d/2-.06,d/2+.06,sill,crown,'f5da99');
  block(0,w,-.07,d+.07,sill,sill+.12,'f5da99')
 }
}
// Merge only coplanar faces with matching outward normal, material and elevation.
function wallStrips(edges,emit){
 const groups=new Map();
 for(const [x,y,dx,dy,lo,hi,col] of edges){
  const key=[dx,dy,dx?x:y,lo,hi,col].join('/');
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(dx?y:x);
 }
 let count=0;
 for(const [key,cells] of groups){
  const [dx,dy,fixed,lo,hi,col]=key.split('/');
  cells.sort((a,b)=>a-b);
  for(let i=0;i<cells.length;){
   const start=cells[i++];
   while(i<cells.length&&cells[i]===cells[i-1]+1)i++;
   const end=cells[i-1]+1;
   if(+dx)emit(+fixed,start,+fixed,end,+lo,+hi,col,+dx,+dy);
   else emit(start,+fixed,end,+fixed,+lo,+hi,col,+dx,+dy);
   count++;
  }
 }
 return count;
}
var inferredBeam=false;
function focusBeam(){
 const [l,x,y,z]=spatial.beams[0];
 $('#gwall').checked=true;$('#roof').selectedIndex=0;
 $('#beamToggle').checked=inferredBeam=true;
 $('#contactMap').checked=false;
 goExtent(l+2);
 cx=x+1;cy=y+1;cz=l*6.6+z-1.6;span=13;zoom=1;px=py=0;a=-1.24;b=.48;render()
}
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

function globalModel(refit,joined=-1){
 const walking=arguments[2]===true,landing=arguments[3];
 if(joined<0){
 const both=united();$("#unityPanel").hidden=!both;
 const exterior=outside();$('#exteriorPanel').hidden=!exterior;$('#indoorPanel').hidden=exterior;$('#outsideBtn').hidden=exterior;$('#heading').textContent=exterior?'Abbazia · esterno':'Modello 3D';
 if(both){$('#exteriorPanel').hidden=$('#indoorPanel').hidden=true;$('#heading').textContent='Abbazia unificata';unityModel(refit);return}
 if(exterior){facadeModel(refit);return}
 }
 if(joined<0&&$("#extent").selectedIndex===24){portalDetail(refit);return}
 const bay=joined<0&&$('#extent').selectedIndex===23?spatial.ceilings[$('#bay').selectedIndex]:null;
 const area=bay?bay[0]+2:joined>=0?1:$('#extent').selectedIndex,showWalls=joined>=0||$('#gwall').checked,marks=joined<0&&$('#gmarks').checked;
 const explode=area===0?Number($('#spacing').value):0;
 const detailed=showWalls&&$("#facades").checked;let openings=0;
 const levels=walking?[joined]:joined>=0?[0,1,2].slice(0,joined+1):area>=10?[0]:area<2?[0,1,2]:area<5?[area-2]:area===5?[0]:[area===9?1:0,area===9?2:1];
 const gates=[[24,35],[27.5,103],[91,99.5],[94.5,38],[169,65],[37,84],[43,35],[89,120],...doorLines().map(p=>[p.x+.5,p.y+.5])];
 let [ox,oy]=area>=6?gates[area-6]:area===5?[136,152]:area===3||area===4?[56,72]:[112,96];
 const visible=(x,y)=>landing?Math.abs(x-landing.x)<=48&&Math.abs(y-landing.y)<=48:bay?(x>=bay[2]-(bay[1]?0:1)&&x<bay[2]+(bay[1]?bay[5]:bay[4]+1)&&y>=bay[3]-(bay[1]?1:0)&&y<bay[3]+(bay[1]?bay[4]+1:bay[5])):area>=14?Math.abs(x-ox)<5&&Math.abs(y-oy)<5:area===13?Math.abs(x-ox)<10&&Math.abs(y-oy)<7:area>=10?Math.abs(x-ox)<9&&Math.abs(y-oy)<5:area<5||Math.abs(x-ox)<(area===5?16:11)&&Math.abs(y-oy)<(area===5?25:11);
 const pos=f=>6.6*f+explode*f;
 const lines=(x,y,X,Y,z,Z,col)=>quad(col,[x,y,z],[X,Y,z],[X,Y,Z],[x,y,Z]);
 const top=(x,y,w,d,h,col)=>quad(col,[x,y,h],[x+w,y,h],[x+w,y+d,h],[x,y+d,h]);
 let num=0,saved=0,drops=0,steps=0,ties=0;
 tris=[];coarse=[];doorPins=[];
 for(let f of levels){
  const floorStart=tris.length;let faces=new Map(),base=pos(f);
  for(let [x,y,h] of spatial.floors[f])if(visible(x,y))faces.set(256*y+x,[h*.6+base,0]);
  if(explode||levels.length===1){
   for(let [l,x,y,h] of spatial.coincident)if(l+1===f&&visible(x,y))faces.set(256*y+x,[base+(h-11)*.6,0]);
   for(let [l,x,y,dx,dy] of spatial.stairs)if(l+1===f)for(let k of [0,1])if(visible(x-k*dx,y-k*dy))faces.set((y-k*dy)*256+x-k*dx,[base+(2-k)*.6,0])
  }
  if(showWalls)for(let [x,y,h] of (detailed?spatial.facades:spatial.walls)[f])if(visible(x,y))faces.set(256*y+x,[base+(area>=14?Math.min(h,2.1):h),1]);
  if(detailed&&area<14)for(const row of spatial.holes){
   const [l,kind,axis,x,y,w,d,z]=row;
   if(l!==f||!visible(x,y)||!visible(x+(axis?d:w)-1,y+(axis?w:d)-1))continue;
   if(kind==='window')for(let i=0;i<w;i++)for(let j=0;j<d;j++)
    faces.set(x+(axis?j:i)+256*(y+(axis?i:j)),[base+z+.8,1]);
   if(masonry)stonePortal(spatial.portals[spatial.holes.indexOf(row)],base);
   else portal(row,base);
   openings++;
  }
  if(f===0&&masonry&&showWalls)leafRecesses(faces);
  if(walking&&tour.envelope)stairFaces(f,faces);
  const useStairs=stoneStairs&&!bay&&area<14;
  if(useStairs)stairCuts(f,faces,visible);
  if(f===0)drawDoors(visible);
  addEdges(f,base,visible,0,0,$('#gprops').checked,showWalls&&area<14);
  const visited=new Set(),edges=[];
  for(let [key,[h,wall]] of faces){
   const x=key%256,y=Math.floor(key/256);
   if(!visited.has(key)){
    const same=k=>!visited.has(k)&&faces.get(k)?.[0]===h&&faces.get(k)[1]===wall&&(wall||patternAt(f,x,y)===patternAt(f,k%256,Math.floor(k/256)));
    let w=1,d=1;while(same(key+w))w++;
    outer:while(true){for(let i=0;i<w;i++)if(!same(key+256*d+i))break outer;d++}
    for(let i=0;i<w;i++)for(let j=0;j<d;j++)visited.add(key+i+256*j);
    const color=wall?'e3b57f':motifColors[patternAt(f,x,y)]||['8bbfb0','d8c6a9','95b7d2'][f];
    top(x,y,w,d,h,color);coarse.push(...tris.slice(-2))
   }
   for(let [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
    const other=faces.get(key+dx+256*dy);
    let lo=other?other[0]:wall?base:h-.16;
    if(lo>=h)continue;
    let i=x+(dx===1),j=y+(dy===1);
    if(wall&&$('#mergeWalls').checked){edges.push([i,j,dx,dy,lo,h,wallKey(f,x,y)]);continue}
    lines(i,j,i+Math.abs(dy),j+Math.abs(dx),lo,h,wall?wallKey(f,x,y):'51757b');
   }
  }
  saved+=edges.length-wallStrips(edges,masonry&&dressedStone?stoneWall:lines);
  if(joined<0&&showWalls&&$('#contactMap').checked){
   for(const [l,n,m,x,y,dx,dy,a,b,k] of spatial.contacts){
    if(f!==l||!visible(x,y)||!visible(x+dx,y+dy))continue;
    const z=Math.max(faces.get(x+256*y)?.[0]??base,faces.get(x+dx+256*(y+dy))?.[0]??base);
    top(x+.79*dx,y+.79*dy,dx?.42:1,dy?.42:1,z+.045,{level:'39ffba',step:'ffc338',end:'fc65d2'}[k]);
   }
  }
  if(marks){
   for(let [l,n,m,x,y,dx,dy,a,b,k] of spatial.seams)if(f===l&&visible(x,y)&&k==='drop'){
    drops++;let z=base+.6*Math.max(a,b)+.025;
    top(x+dx*.92,y+dy*.92,dx?.16:1,dy?.16:1,z,'ff5347')
   }
   for(let [l,x,y,h] of spatial.coincident)if(f===l&&visible(x,y)){
    ties++;top(x,y,1,1,base+h*.6+.02,'bf88f7')
   }
   for(let [l,x,y,dx,dy] of spatial.stairs)if((l===f||l+1===f)&&visible(x,y)){
    if(l===f)steps++;
    for(let k of [-1,0,1])if((l===f&&k<=0)||(l+1===f&&(k===1||explode||levels.length===1))){
      top(x+k*dx,y+k*dy,1,1,base+((l===f?13:2)+k)*.6+.035,'ffbd26')
    }
   }
  }
  for(const [floor,n,o,kind,shift,bb] of ($('#optimized').checked?spatial.refined:spatial.objects)){
   if(detailed&&kind==='window'&&n===44)continue;
   if(f!==floor||!$('#gprops').checked||!visible((bb[0]+bb[3])/2,(bb[1]+bb[4])/2))continue;
   const row=data.find(r=>r[1]===n&&r[3]===o),[,X,Y]=rooms.find(r=>r[3]===n),start=tris.length;
  if(furnished&&kind==='furniture'&&furnishingPlan.some(p=>p[0]===f&&p[1]===n&&(p[2]==='bed'?row[0]===30:[69,70].includes(row[0]))))continue;
   const [dx,dy,dz,s,x,y,z]=shift;
   stoneDetail=masonry||$('#carved').checked;
   geometricModel(row,true);stoneDetail=false;
   const pts=new Set(tris.slice(start).flatMap(r=>r.slice(2)));
   for(const p of pts){
    if(shift[7]) [p[0],p[1]]=[x-(p[1]-y),y+(p[0]-x)];
    p[0]=(p[0]-x)*s+x+dx+16*X;p[1]=(p[1]-y)*s+y+dy+16*Y;p[2]=(p[2]-z)*s+z+dz+base
   }
   for(let k=start;k<tris.length;k++)tris[k][1]=({columns:'f5e2ac',arcade:'ffdb97',window:'22689a',furniture:'9f4d36'})[kind];
   if(kind==="furniture"&&$("#evidence").checked)dressFurniture(row,bb,explode*f);
   num++
  }
  if(f===2&&literary&&!bay)symbolMesh(base);
  if(furnished&&$('#gprops').checked)for(const plan of furnishingPlan){
   if(plan[0]===f&&visible(plan[3],plan[4])){renderFurniture(plan,base);num++}
  }
  if(useStairs)for(const g of flights()){
   const upper=f===g.f+1;
   if(!visible(g.x,g.y)||!(f===g.f||upper&&(walking||explode||!levels.includes(g.f))))continue;
   if(landing&&landing.x===g.x&&landing.y===g.y)continue;
   buildFlight(g,explode*f,showWalls&&(walking?tour.envelope:$('#roof').selectedIndex===3||masonry))
  }
  if(!f&&showCourts&&showWalls&&!bay&&area<14)for(const court of courts){
   const [,x,y,w,d]=court;
   if(visible(x+w/2,y+d/2))drawCourt(court)
  }
  if(!f&&showMeals&&showWalls&&!bay&&area<14&&(visible(165,57)||visible(152,39)))mealMesh(walking?tour.envelope:masonry||$("#roof").selectedIndex===3);
  if(!f&&showChurch&&showWalls&&!bay&&area<14&&visible(136,75))churchMesh(walking?tour.envelope:$('#roof').selectedIndex===3||masonry);
  const beamStart=tris.length;
  if(inferredBeam&&showWalls&&area<14)for(const [l,x,y,z,h] of spatial.beams){
   if(f===l&&visible(x,y)&&visible(x+1,y+1)){box(x,y,base+z,x+2,y+2,base+h,'25e1cc');quad('158779',[x,y,base+z],[x,y+2,base+z],[x+2,y+2,base+z],[x+2,y,base+z])}
  }
  const end=tris.length;
  const inner=walking|| (joined>=0?$('#uInside').checked:$('#roof').selectedIndex===3);
  if(inner&&area<14&&showWalls){
   for(const row of bay?[bay]:spatial.ceilings){
    const [l,t,x,y,w,d]=row;
    if(l===f&&visible(x,y)&&visible(x+(t?d:w)-1,y+(t?w:d)-1)){
     const part=bay?Number($('#bayPart').value)/100:1;
     if(part>0)ceilingMesh(row,base,part)
    }
   }
  }else if(joined<0&&area<14&&showWalls&&$('#roof').selectedIndex>0)
   for(const row of spatial.roofs){
    const [l,a,x,y,w,d]=row;
    if(l===f&&visible(x,y)&&visible(x+(a?d:w)-1,y+(a?w:d)-1))cover(row,base,$('#roof').selectedIndex===2)
   }
  for(let k=floorStart;k<tris.length;k++)tris[k][0]=k>=beamStart&&k<end?'Hypothesis - lintel':(k<end?'Level ':inner?'Interior hypothesis ':'Cover ')+f;
 }
 if(joined>=0)return;
 if(bay){
  $('#bayTools').open=true;$('#quickDoor').hidden=true;$('#separation').hidden=true;
  const [l,t,x,y,w,d,g,h,r,s,k]=bay;
  $('#partLabel').textContent=$('#bayPart').value+'%';
  $('#bayInfo').textContent=vaultNames[k]+' · '+vaultFloors[l]+' ('+x+', '+y+'). Altezza interna '+(h-g).toFixed(2)+' · rialzo '+r+' · spessore '+s+'. '+(k==='flat'?'Quota dal piano superiore.':'Forma dedotta dalle proporzioni.');
  $('#msg').textContent='Sezione ipotetica · Trascina per ruotare. Porta il cursore a zero per vedere la base.';
  $('#gstats').textContent=tris.length+' triangoli';$('#mergeStats').textContent='';
  if(refit)bayCamera(bay);else render();return
 }
 traceRoute(levels,pos,visible);
 if(refit){cx=ox;cy=oy;cz=levels.length===1?pos(levels[0])+3:area>=6?pos(levels[0])+7:pos(1)+2;span=area>=14?15:area===13?24:area===10?19:area>=11?16:area>=6?35:area===5?63:area===3||area===4?116:265;reset();if(area>=10){a=area===11?-.38:-.19;b=area>=14?1.06:.29;cz=area>=14?2:area===10?4.6:3.5;render()}}else render();
 $('#quickDoor').hidden=area<14||area>18;
 if(area>=14&&area<=18)$('#quickDoor').textContent=(doorLines()[area-14].open?'Chiudi':'Apri')+' P'+(area-14);
 $('#separation').hidden=area!==0;
 $('#spacingText').textContent=explode;$('#spacing').disabled=area!==0;
 $('#mergeStats').textContent=saved?('Riduzione di '+saved.toLocaleString('it')+' facce verticali'):'Nessuna fusione';
 $('#gstats').textContent=( $('#optimized').checked?'Ottimizzato · ':'Spatial · ')+num+' gruppi · '+openings+' aperture · '+tris.length.toLocaleString('it')+' triangoli';
 $('#msg').textContent=area>=14?'Sezione con muri abbassati · P'+(area-14)+(doorLines()[area-14].open?' aperta':' chiusa')+(area===15?' · fuori dalla griglia rilevata':''):marks?'Rosso · dislivelli ai confini ('+drops+'). Viola · quote coincidenti da verificare ('+ties+'). Oro · raccordi verticali.':'Coordinate comuni ai tre piani. Le posizioni degli oggetti sono ipotesi vincolate alla griglia.';
}

function saveEnds(){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob(['floor,wall_room,adjacent_room,wall_x,wall_y,floor_x,floor_y,cap,floor_height_raw,gap_up_to_5,evidence,scenarios,overhead\r\n'+spatial.ends.map(r=>r.join(',')).join('\r\n')+'\r\n'],{type:'text/csv'}));
 a.download='Discontinuities.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}

const [patternCells,edgeDetails,wallPeriod]=spatial.surface;
const tileKey=(x,y)=>x+256*y;
const patternMap=[0,1,2].map(f=>new Map(patternCells.filter(p=>p[0]===f).map(([,x,y,m])=>[tileKey(x,y),m])));
const screenIndex=new Map(rooms.map(([f,x,y,n])=>[f*256+x+16*y,n]));
const motifColors={13:'bd8660',14:'d8c6a9',15:'509497',16:'95b7d2'};
function patternAt(f,x,y){return $('#evidence').checked?patternMap[f].get(tileKey(x,y)):0}
function wallKey(f,x,y){
 const n=screenIndex.get(f*256+(x>>4)+16*(y>>4));
 return $('#evidence').checked?({4:'a4563c',8:'a45840'}[wallPeriod[n]]||'b06c48'):'b06c48'
}
function addEdges(f,base,visible,ox=0,oy=0,rails=true,trims=true){
 if(!$('#evidence').checked)return;
 for(const [floor,n,kind,x,y,dx,dy,z] of edgeDetails){
  if(floor!==f||!visible(x,y))continue;
  const X=x+(dx===1)-ox,Y=y+(dy===1)-oy;
  function bar(a,b,h,t,w,c){
   box(X+(dx?-w:a),Y+(dy?-w:a),base+z+h,X+(dx?w:b),Y+(dy?w:b),base+z+t,c)
  }
  if(kind==='rail'&&rails){
   bar(0,1,0,.15,.1,'ca965d');bar(0,1,.91,1.05,.11,'e6c79a');
   for(let a of [.18,.68]){
    bar(a,a+.13,.15,.9,.065,'efd5a8');bar(a-.03,a+.16,.77,.91,.095,'d39b66')
   }
  }else if(kind==='trim'&&trims){
   bar(0,1,-.12,.01,.065,'ddb17a');bar(0,1,.01,.08,.105,'f4d6a5')
  }
 }
}
function dressFurniture(row,bb,explode){
 const [x,y,z,X,Y,Z]=bb,t=row[0];
 if(t===30){
  const inset=(X-x)*.12,margin=(Y-y)*.12;
  box(x+inset,y+margin,z+.55*(Z-z)+explode,X-inset,Y-margin,z+.62*(Z-z)+explode,'507d82')
 }
 if([69,70,74].includes(t)&&data.some(r=>r[1]===row[1]&&r[0]===75)){
  const r=Math.min(.22,(X-x)/6,(Y-y)/6);
  for(const a of [.28,.72]){
   const u=x+(X-x)*(X-x>Y-y?a:.5),v=y+(Y-y)*(X-x>Y-y?.5:a);
   const p=i=>[u+r*Math.cos(i*Math.PI/8),v+r*Math.sin(i*Math.PI/8),Z+explode+.045];
   for(let i=0;i<16;i++)tris.push([0,'f0d7ac',[u,v,Z+explode+.01],p(i),p(i+1)])
  }
 }
}
let doorBits=0,doorPins=[],routeRequested=false;
function doorLines(){
 return routing.doors.map(([x,y,d,t],i)=>{
  const open=!t||!!(doorBits&(1<<i));
  const [dx,dy]=[[1,0],[0,-1],[-1,0],[0,1]][(4+d+(open?t:0))%4];
  return {x,y,dx,dy,open,i,z:t?1.2:0}
 })
}
function drawDoors(visible,ox=0,oy=0){
 if(!$('#showDoors').checked)return;
 for(const {x,y,dx,dy,open,i,z} of doorLines()){
  if(visible(x,y))doorPins.push([i,[x-ox+.5,y-oy+.5,z+2.55],[x-ox+.5+2.5*dx,y-oy+.5+2.5*dy,z+2.55],open]);
  if(masonry&&visible(x,y)){timberLeaf(x,y,dx,dy,z,open,ox,oy);continue}
  for(let m=0;m<3;m++){
   const X=x+m*dx,Y=y+m*dy;
   if(!visible(X,Y))continue;
   const a=X-ox+.5,b=Y-oy+.5,w=dx?.5:.105,d=dy?.5:.105;
   box(a-w,b-d,z,a+w,b+d,z+2.42,open?'287eaa':'c94d36');
   for(let h of [.3,1.98])box(a-w-.02,b-d-.02,z+h,a+w+.02,b+d+.02,z+h+.11,'ffc36d');
   if(!m)box(a-.16,b-.16,z,a+.16,b+.16,z+2.64,'ffcf83')
  }
 }
}
function doorInfo(){
 const doors=doorLines();
 $('#doorTotal').textContent=doors.slice(0,5).filter(p=>p.open).length+' / 5';
 for(let i=0;i<5;i++){
  $('#leaf'+i).checked=doors[i].open;
  $('#state'+i).textContent=doors[i].open?'Aperta':'Chiusa'
 }
 return {lab:inLab,atlasDoors:doors,show:$('#showDoors').checked}
}
function syncFrame(){
 const packet=doorInfo();
 if(view===0||view===5)$('iframe').contentWindow?.postMessage(packet,'*')
}
function changeDoors(bits){
 doorBits=bits;syncFrame();
 if(routeRequested)findRoute(false);else routePaint();
 if(view===4)globalModel(false);
 if(view===1)rebuild();
}
function inspectDoor(i){
 const p=doorLines()[i];panel(false);
 $('#showDoors').checked=true;$('#extent').selectedIndex=14+i;
 $('#gwall').checked=true;$('#roof').selectedIndex=0;
 mode(4)
}
function focusRoom(){
 const [f,x,y]=rooms.find(r=>r[3]===id);
 $('#extent').selectedIndex=2+f;mode(4);
 cx=16*x+8;cy=16*y+8;cz=6.6*f+4;span=34;reset()
}
function jumpRoom(n){
 $('#camera').selectedIndex=0;$('#area').selectedIndex=0;$('#projectOne').checked=false;
 id=n;index=data.findIndex(r=>r[1]===n);mode(1)
}
function doorControls(){
 const entries=doorLines().map(({x,y,i})=>{
  const n=screenIndex.get((x>>4)+16*(y>>4))??56;
  return '<div class="leaf"><label>'+(i<5?'<input id="leaf'+i+'" type="checkbox" onchange="changeDoors(doorBits^(1<<'+i+'))">':'')+'P'+i+' <span id="state'+i+'">Fissa aperta</span></label><button onclick="inspectDoor('+i+')">Inquadra</button><button onclick="jumpRoom('+n+')">'+(i===1?'Vicino a ':'Stanza ')+n+'</button></div>'
 });
 $('#doorSet').innerHTML=entries.join('');
 $('#extent').innerHTML+=doorLines().map(p=>'<option>Porta P'+p.i+' · dettaglio</option>').join('');
 $('iframe').onload=syncFrame;doorInfo()
}
doorControls()
function doorOverlay(project){
 if((view!==1&&view!==4)||!$('#showDoors').checked)return;
 ctx.save();ctx.lineCap='round';ctx.font='bold 14px system-ui';ctx.textAlign='center';
 for(const [i,p,q,open] of doorPins){
  const [x,y]=project(p),[X,Y]=project(q),color=open?'#60d8ff':'#ff846b';
  if(Math.hypot(X-x,Y-y)<5)continue;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);
  ctx.strokeStyle='#0c2431';ctx.lineWidth=7;ctx.stroke();
  ctx.strokeStyle=color;ctx.lineWidth=4;ctx.stroke();
  if(Math.hypot(X-x,Y-y)>24){
   ctx.fillStyle='#0c2431';ctx.fillRect(x-16,y-22,32,22);
   ctx.fillStyle=color;ctx.fillText('P'+i,x,y-6)
  }
 }
 ctx.restore()
}

// Interpretive exterior. Bay rectangles refer to the 16-unit screen grid.
const outsideIndex=21;
$('#extent').innerHTML+='<option>Esterno · abbazia completa</option>';
function outside(){return view===4&&$('#extent').selectedIndex===outsideIndex}
function facadeView(i=0){
 const poses=[[112,95,9,292,-.48,.68],[136,158,9,70,-.38,.36],[56,76,15,144,.72,.56],[182,81,14,140,-.68,.46],[112,96,0,274,0,Math.PI/2],[112,92,10,296,2.52,.62]];
 [cx,cy,cz,span,a,b]=poses[i];px=py=0;zoom=1;render()
}
function facadeModel(refit,joined=false){
 tris=[];coarse=[];doorPins=[];
 const roof=joined||$('#pitch').checked,grounds=joined||$('#land').checked,reference=!joined&&$('#footprint').checked;
 const stone='c2ab8b',cream='efd5a2',dark='352e2b',tile='934d38',edge='b38b63';
 let group='Terrain',first=0;
 function layer(name){
  for(let i=first;i<tris.length;i++)tris[i][0]=group;
  first=tris.length;group=name
 }
 function tri(c,A,B,C){tris.push([0,c,A,B,C])}
 function rect(x,y,X,Y,z,c){quad(c,[x,y,z],[X,y,z],[X,Y,z],[x,Y,z])}
 function turn(x,y,z,r,R,h,n,c){
  const pt=(i,t,Z)=>[x+t*Math.cos(i*2*Math.PI/n),y+t*Math.sin(i*2*Math.PI/n),Z];
  for(let i=0;i<n;i++){
   const u=pt(i,r,z),v=pt(i+1,r,z),w=pt(i+1,R,z+h),t=pt(i,R,z+h);
   if(!R)tri(c,u,v,t);else{quad(c,u,v,w,t);tri(c,[x,y,z+h],t,w)}
  }
 }
 function tree(x,y,h){
  turn(x,y,0,.33,.2,2,7,'66432d');
  turn(x,y,1,.62,h*.125,h*.29,8,'334c38');
  turn(x,y,1+h*.29,h*.125,h*.083,h*.36,8,'385638');
  turn(x,y,1+h*.65,h*.083,0,h*.35,8,'506438')
 }
 function avenue(x,y,X,Y,n){
  for(let i=0;i<n;i++)tree(x+(X-x)*i/(n-1),y+(Y-y)*i/(n-1),8+3*Math.sin(i*9.5+x)**2)
 }
 if(grounds){
  // Stepped limestone model base with clipped corners.
  const contour=(r,z)=>[[13-r,8-r,z],[210+r,8-r,z],[222+r,20-r,z],[222+r,164+r,z],[207+r,179+r,z],[12-r,179+r,z],[1-r,168+r,z],[1-r,20-r,z]];
  let prev=contour(3,-5);
  for(const [r,z,c] of [[3,-4,'625849'],[2,-3.3,'ac9467'],[2,-1,'877860'],[0,-.18,'9c946b']]){
   const pts=contour(r,z);
   for(let i=0;i<8;i++){const j=(i+1)%8;quad(c,prev[i],prev[j],pts[j],pts[i]);if(r===0)tri('86905d',[110,90,z],pts[i],pts[j])}
   prev=pts
  }
  rect(131,137,141,179,.02,'e3b57f');
  for(const x of [122,150])avenue(x,150,x,174,5);
  for(const x of [9,215])avenue(x,34,x,143,12);
  for(const y of [23,120])avenue(26,y,75,y,7);
  for(const y of [33,54,76,98]){rect(99,y,125,y+16,.03,'758254');for(let x=101;x<=124;x+=4)box(x,y,.04,x+1.6,y+16,.43,'526b43')}
  avenue(157,72,157,115,6);
  rect(98,66,128,69,.04,'d0b882');
  rect(166,121,207,146,.02,'8bbfb0');avenue(172,144,202,144,6)
 }
 layer('Arcades');
 // Window recess on a vertical facade. The frame follows the arch.
 function opening(x,y,dx,dy,z,w,h,gate=false){
  const P=(u,t,v=0)=>[x+dx*u+dy*v,y+dy*u-dx*v,z+t],r=w/2,k=h-r;
  const band=gate?.54:.22;
  // Window recesses use a colour 34 2e xx whose last byte identifies the window, so the landscape
  // can light individual windows at night. xx stays within 20..3f: visually the same dark recess.
  const recess=gate?dark:'342e'+(0x20+(Math.floor(x*3+y*5+z*11)&31)).toString(16);
  const panel=(a,b,c,d,off,col)=>quad(col,P(a,b,off),P(c,b,off),P(c,d,off),P(a,d,off));
  panel(-r,0,r,k,.06,gate?'49332a':recess);
  for(let sign of [-1,1])panel(sign*r,0,sign*(r+band),k,.14,cream);
  if(!gate)panel(-r-.3,-.24,r+.3,0,.18,cream);
  if(gate){for(let i=1;i<8;i++)panel(-r+w*i/8-.04,0,-r+w*i/8+.04,k,.09,'765035');
   for(const H of [k*.29,k*.8])panel(-r,H,r,H+.19,.12,'211e1a')
  }
  for(let i=0;i<10;i++){
   const A=i*Math.PI/10,B=(i+1)*Math.PI/10;
   const arc=(a,R,v)=>P(R*Math.cos(a),k+R*Math.sin(a),v);
   tri(recess,P(0,k,.06),arc(A,r,.06),arc(B,r,.06));
   quad(i%2?cream:'e4bf87',arc(A,r,.14),arc(B,r,.14),arc(B,r+band,.14),arc(A,r+band,.14))
  }
 }
 function house(name,x,y,X,Y,H,tiers=1,hip=false,windows=true,mat=stone,base=0){
  layer(name);
  const w=X-x,d=Y-y;
  // Outward vectors are (dy,-dx).
  for(const [u,v,dx,dy,len] of [[x,y,1,0,w],[X,y,0,1,d],[X,Y,-1,0,w],[x,Y,0,-1,d]]){
   const P=(i,z,t=0)=>[u+dx*i+dy*t,v+dy*i-dx*t,z];
   quad(mat,P(0,base),P(len,base),P(len,H),P(0,H));
   if(!windows)continue;
   const count=Math.max(1,Math.floor(len/6));
   for(let i=0;i<count;i++)for(let j=0;j<tiers;j++){
    const [a,b]=P((i+.5)*len/count,0);
    const step=(H-base)/tiers;
    opening(a,b,dx,dy,base+(j+.3)*step,Math.min(1.7,step*.23),Math.min(4.5,step*.45))
   }
  }
  for(let j=0;j<=tiers;j++){
   const z=j===0?base:base+j*(H-base)/tiers-.55;
   if(joined){
    for(const i of [x,X])box(i-.29,y-.29,z,i+.29,Y+.29,z+.5,edge);
    for(const i of [y,Y])box(x-.29,i-.29,z,X+.29,i+.29,z+.5,edge)
   }else box(x-.29,y-.29,z,X+.29,Y+.29,z+(j===0?.85:.55),j===0?edge:'e3b57f')
  }
  if(!roof)return;
  layer('Roofs');
  const along=w>=d,midX=(X+x)/2,midY=(Y+y)/2,rise=Math.min(8,Math.min(w,d)*.33);
  const A=[x-.65,y-.65,H],B=[X+.65,y-.65,H],C=[X+.65,Y+.65,H],D=[x-.65,Y+.65,H];
  const l=hip?Math.min(d,w)/2:0;
  let m=along?[x+l,midY,H+rise]:[midX,y+l,H+rise],n=along?[X-l,midY,H+rise]:[midX,Y-l,H+rise];
  const [a,b,c,d0]=along?[A,B,C,D]:[B,C,D,A];
  quad(tile,a,b,n,m);quad(tile,c,d0,m,n);
  tri(hip?tile:mat,a,m,d0);tri(hip?tile:mat,b,c,n);
  box(m[0]-.19,m[1]-.19,m[2]-.14,n[0]+.19,n[1]+.19,n[2]+.16,'bc6a42');
  // Stone chimneys on the larger ranges (hypothetical, like the roofs): a lived-in skyline.
  if(w*d>420&&((x*7+y*13)&3)!==0){
   const t=.28+.44*(((x*31+y*17)%10)/10),cxp=m[0]+(n[0]-m[0])*t,cyp=m[1]+(n[1]-m[1])*t;
   box(cxp-.55,cyp-.55,H+rise-1.2,cxp+.55,cyp+.55,H+rise+2.1,'a98f6d');
   box(cxp-.72,cyp-.72,H+rise+2.1,cxp+.72,cyp+.72,H+rise+2.45,'8c7658')
  }
 }
 function tower(name,x,y,w,h,spire=false){
  house(name,x,y,x+w,y+w,h,spire?3:4,true,true);
  layer(name);
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){
   const X=x+i*w,Y=y+j*w;
   box(X-.54,Y-.54,0,X+.54,Y+.54,h-.55,'d7b688')
  }
  for(let i=0;i<w;i+=2){
   for(const [X,Y] of [[x+i,y],[x+i,y+w],[x,y+i],[x+w,y+i]])box(X-.47,Y-.47,h-1.42,X+.47,Y+.47,h-.42,'e3b57f')
  }
  if(spire&&roof){
   layer('Roofs');
   const X=x+w/2,Y=y+w/2;
   turn(X,Y,h+2,w*.34,0,11,8,'496459');
   box(X-.14,Y-.14,h+12,X+.14,Y+.14,h+16,'6c4a26');box(X-1.1,Y-.12,h+14.9,X+1.1,Y+.12,h+15.2,'6c4a26')
  }
 }
 // The screen layout is the footprint guide. These volumes are not surveyed.
 const version=joined?2-$('#uRoof').selectedIndex:$('#ecoVersion').selectedIndex;
 if(version){
  const high=version===2,point=(p,h)=>[56+p[0],72+p[1],h];
  const rotate=([u,v],k)=>[[u,v],[-v,u],[-u,-v],[v,-u]][k];
  const ring=[[24,-16],[24,16],[16,24],[-16,24],[-24,16],[-24,-16],[-16,-24],[16,-24]];
  const court=ring.map(p=>p.map(x=>x/3));
  function face(p,q,H,n){
   const A=point(p,0),B=point(q,0),dx=B[0]-A[0],dy=B[1]-A[1],L=Math.hypot(dx,dy);
   quad(stone,A,B,point(q,H),point(p,H));
   for(const z of [0,9,18,H-1]){
    const pt=(v,h)=>[56+v[0]+dy*.19/L,72+v[1]-dx*.19/L,h];
    quad(edge,pt(p,z),pt(q,z),pt(q,z+.65),pt(p,z+.65))
   }
   for(let j=0;j<n;j++)for(const z of [3,12,21]){
    const t=(j+.5)/n;opening(A[0]+dx*t,A[1]+dy*t,dx/L,dy/L,z,1.55,3.8)
   }
  }
  for(let i=0;i<8;i++){
   const j=(i+1)%8,p=ring[i],q=ring[j],u=court[i],v=court[j];
   layer('Edificio - octagon');
   face(p,q,27,i%2?0:5);face(v,u,27,1);
   quad(edge,point(p,27),point(q,27),point(v,27),point(u,27));
   if(roof){
    layer('Roofs');
    if(joined)layer('West roofs');
    const ridge=P=>point(P.map(x=>x*2/3),high?34:29);
    quad(tile,point(p,27),point(q,27),ridge(q),ridge(p));
    quad(tile,ridge(p),ridge(q),point(v,27),point(u,27))
   }
  }
  for(let k=0;k<4;k++){
   const poly=[[24,16],[38,20],[40,32],[32,40],[20,38],[16,24],[16,16]].map(p=>rotate(p,k));
   for(let i=0;i<7;i++){
    const p=poly[i],q=poly[(i+1)%7],center=rotate([28,28],k);
    layer('Edificio - tower '+(k+1));
    face(p,q,31,i<5?1:0);
    tri(edge,point(p,31),point(q,31),point(center,31));
    if(roof){layer(joined?'West roofs':'Roofs');tri(high?'496459':tile,point(p,31),point(q,31),point(center,high?42:34))}
   }
  }
 }else{
 const west='Library wing';
 house(west,32,32,48,112,25,3);
 house(west,64,32,80,112,25,3);
 for(const y of [48,80])house(west,46,y,66,y+16,24,3);
 for(const x of [16,76])for(const y of [32,92])tower(west,x,y,20,30);
 }
 house('North range',joined?96:80,32,162,64,12,2,true);
 house('North range',128,16,144,34,14,2);
 house('North range',160,16,176,35,12,2);
 house('East court',160,32,208,64,11,1,true);
 house('East court',160,64,174,112,12,2);
 house('East court',194,64,208,112,12,2);
 house('East court',160,98,208,112,12,2);
 house('South range',48,joined?112:101,112,126,11,1,true);
 house('South range',96,80,112,106,12,2);
 house('South range',96,125,176,144,10,1,true);
 house('East court',160,112,176,128,10);
 // A conjectural high nave aligned with the long north-south run.
 house('Chapel',128,52,144,131,21,2);
 house('Chapel',124,70,148,114,10,1,true);
 house('Chapel',117,60,155,73,16);
 for(const x of [126,146])for(let y=78;y<114;y+=7)box(x-1,y,0,x+1,y+1.1,14,edge);
 // Belfry and rose window are architectural hypotheses (evidence level 3): neither the game
 // data nor Eco's description, as reported in this project, mentions a bell tower or a rose.
 // They are the historically plausible reading of a north-Italian Benedictine abbey church of
 // 1327, kept in the hypothetical exterior layer like the chapel volumes themselves.
 tower('Belfry',143,112,12,36,true);
 layer('Belfry');
 for(const [x,y,dx,dy] of [[149,112,1,0],[155,118,0,1],[149,124,-1,0],[143,118,0,-1]])
  opening(x,y,dx,dy,27.5,2.7,5.4);
 // Rose window on the south gable of the hypothetical nave, facing the gate approach.
 layer('Chapel');
 {const P=(u,v,t=.16)=>[136-u,131+t,17.3+v],r=2.45;
  for(let i=0;i<24;i++){
   const A=i*Math.PI/12,B=(i+1)*Math.PI/12;
   tri('342e2a',P(0,0,.1),P(r*Math.cos(A),r*Math.sin(A),.1),P(r*Math.cos(B),r*Math.sin(B),.1));
   quad(i%2?cream:'e4bf87',P(r*Math.cos(A),r*Math.sin(A)),P(r*Math.cos(B),r*Math.sin(B)),P((r+.42)*Math.cos(B),(r+.42)*Math.sin(B)),P((r+.42)*Math.cos(A),(r+.42)*Math.sin(A)));
   if(i%2===0)quad(cream,P(.32*Math.cos(A),.32*Math.sin(A),.14),P(.32*Math.cos(B),.32*Math.sin(B),.14),P(r*Math.cos(B),r*Math.sin(B),.14),P(r*Math.cos(A),r*Math.sin(A),.14))
  }
  for(let i=0;i<16;i++){const A=i*Math.PI/8,B=(i+1)*Math.PI/8;tri(cream,P(0,0,.15),P(.34*Math.cos(A),.34*Math.sin(A),.15),P(.34*Math.cos(B),.34*Math.sin(B),.15))}}
 house('Gatehouse',128,144,144,176,10,1,false,false);
 for(let x of [123,141])house('Gatehouse',x,165,x+8,177,15,2,true);
 layer('Gatehouse');opening(136,176,-1,0,.08,6.6,8.2,true);
 for(const y of [148,154,160])for(const x of [128,144])opening(x,y,0,x===128?-1:1,3,1.8,4);
 // Open colonnade around the smaller eastern garden.
 layer('Cloister');
 rect(174,64,194,98,.1,'e3b57f');
 rect(177,70,191,94,.25,'638253');
 for(const [x,y,dx,dy,N] of [[174,67,1,0,5],[174,95,1,0,5],[176,67,0,1,7],[192,67,0,1,7]]){
  const p=(u,v,z)=>[x+u*dx+dy*v,y+u*dy+dx*v,z];
  for(let i=0;i<=N;i++)column(x+4*i*dx,y+4*i*dy,.12,4);
  for(let i=0;i<N;i++)for(let j=0;j<12;j++){
   const A=j*Math.PI/12,B=(j+1)*Math.PI/12;
   const arc=(a,v)=>p(4*i+2+1.87*Math.cos(a),v,4+1.87*Math.sin(a));
   for(const v of [-.24,.24])quad(cream,arc(A,v),arc(B,v),p(4*i+2+1.87*Math.cos(B),v,6.3),p(4*i+2+1.87*Math.cos(A),v,6.3));
   quad(edge,arc(A,-.24),arc(B,-.24),arc(B,.24),arc(A,.24))
  }
 }
 turn(184,82,.29,3.8,3.8,.85,16,cream);turn(184,82,1.15,3.3,3.3,.04,16,'498388');turn(184,82,1.19,.47,.3,1.7,10,cream);
 for(const y of [72,92])for(const x of [179,189])tree(x,y,6);
 if(reference){
  layer('Screen grid');
  for(const [f,x,y] of rooms){
   const U=x*16,V=y*16,h=54+f*2;
   const c=['ffc452','78e4df','f5f8ff'][f];
   box(U,V,h,U+16,V+.26,h+.05,c);box(U,V,h,U+.26,V+16,h+.05,c);
   box(U+16,V,h,U+16.26,V+16,h+.05,c);box(U,V+16,h,U+16,V+16.26,h+.05,c)
  }
 }
 layer('Done');if(joined)return tris;coarse=tris;
 $('#quickDoor').hidden=true;$('#separation').hidden=true;
 $('#gstats').textContent=tris.length.toLocaleString('it')+' triangoli · involucro ipotetico';
 $('#msg').textContent='Studio esterno · i volumi seguono la disposizione delle schermate. Proporzioni e facciate sono interpretative.';
 if(refit)facadeView();else render()
}

// One coordinate frame for the analytical interiors and the inferred shell.
const unityIndex=22;
$('#extent').innerHTML+='<option>Abbazia unificata</option>';
function united(){return view===4&&$('#extent').selectedIndex===unityIndex}
function unityView(i){
 const h=[9,15,8,2][$('#uLevel').selectedIndex];
 [cx,cy,cz,span,a,b]=[[112,95,9,292,-.48,.68],[56,72,h,143,.55,.88],[56,72,h,109,0,Math.PI/2],[36,101,15,48,-.4,1.05],[94,38,14,39,.63,.89]][i];
 px=py=0;zoom=1;render()
}
function unityOpen(stage=1,dest=114){
 $('#uAxis').selectedIndex=0;$('#uLevel').selectedIndex=stage;
 $('#uPath').selectedIndex=dest===115?2:dest===114?1:0;
 goExtent(unityIndex)
}
// Clip each face against a horizontal or vertical section plane.
function sliceMesh(mesh,axis,max){
 const out=[];
 for(const t of mesh){
  const [name,color,...pts]=t;
  if(pts.every(p=>p[axis]<=max)){out.push(t);continue}
  const poly=[];
  for(let i=0;i<3;i++){
   const p=pts[i],q=pts[(i+1)%3],v=p[axis]-max,w=q[axis]-max;
   if(v<=0)poly.push(p);
   if(v*w<0)poly.push(p.map((x,j)=>x+(q[j]-x)*v/(v-w)))
  }
  for(let i=2;i<poly.length;i++)out.push([name,color,poly[0],poly[i-1],poly[i]])
 }
 return out
}
// Low perimeter galleries inferred from the library screen mask.
function gridJoins(closed){
 tris=[];
 const mask=new Set(rooms.filter(r=>r[0]===2).map(([,x,y])=>x+256*y));
 for(const key of mask){
  const x=(key%256)*16,y=Math.floor(key/256)*16;
  if(closed)quad('984e35',[x,y,18.3],[x+16,y,18.3],[x+16,y+16,18.3],[x,y+16,18.3]);
  for(const [delta,X,Y,dx,dy] of [[-256,x,y,1,0],[1,x+16,y,0,1],[256,x+16,y+16,-1,0],[-1,x,y+16,0,-1]]){
   if(mask.has(key+delta))continue;
   const point=(u,z,v=0)=>[X+u*dx+dy*v,Y+u*dy-dx*v,z];
   const band=(l,r,h,H,v,c)=>quad(c,point(l,h,v),point(r,h,v),point(r,H,v),point(l,H,v));
   // Leave the central well to the octagonal shell.
   if(key+delta===3+256*4)continue;
   band(0,16,0,18.3,0,'b38b63');
   for(let h of [0,6.6,13.2]){
    band(0,16,h,h+.4,.08,'efd5a2');
    for(let i=2;i<16;i+=4){
     band(i-.66,i+.66,h+1.85,h+4.05,.1,'e3b57f');
     band(i-.44,i+.44,h+2,h+3.9,.15,'352e2b')
    }
   }
   band(0,16,17.85,18.3,.12,'efd5a2')
  }
 }
 for(const t of tris)t[0]='Inferred perimeter';
 return tris
}
function unityModel(refit){
 const stage=$('#uLevel').selectedIndex,level=stage?3-stage:2;
 const cap=[Infinity,17.1,10.5,3.9][stage],cut=$('#uCut').value;
 const cross=$('#uAxis').selectedIndex;
 let shell=facadeModel(false,true);
 const west=t=>t[0].startsWith('Edificio')||t[0]==='West roofs';
 const scaled=shell.filter(west).map(([l,c,...pts])=>[l,c,...pts.map(([x,y,z])=>[x,y,z*6.6/9])]);
 const rest=shell.filter(t=>!west(t));
 // Only remove the western covering on upper floors. Keep the lower wings intact.
 shell=stage===3?sliceMesh(rest.filter(t=>t[0]!=='Roofs'),2,cap):rest;
 if($('#uSkin').checked)shell=shell.concat(stage?sliceMesh(scaled.filter(t=>t[0]!=='West roofs'),2,cap):scaled);
 else shell=shell.filter(t=>t[0]==='Terrain');
 if($('#uSkin').checked&&$('#uJoin').checked){
  const joins=gridJoins(!stage);
  shell=shell.concat(stage?sliceMesh(joins,2,cap):joins)
 }
 globalModel(false,level);
 let inside=stage?sliceMesh(tris,2,cap):tris;
 if(stage!==3)doorPins=[];
 const route=$('#uPath').selectedIndex;
 $('#uPath').disabled=stage!==1;
 if(stage===1&&route){
  const path=mazeData.paths[route===1?114:115].path;
  const heights=new Map(routing.points.filter(p=>p[0]===2).map(p=>[p[1]+256*p[2],p[3]*.6]));
  tris=[];
  for(const [x,y] of path){
   const z=heights.get(Math.floor(x)+256*Math.floor(y))+.14;
   box(x-.52,y-.52,z-.12,x+.52,y+.52,z,'ff5029')
  }
  for(const [i,col] of [[0,'25fbc6'],[path.length-1,'ffce36']]){
   const [x,y]=path[i];box(x-.6,y-.6,15,x+.6,y+.6,19,col)
  }
  for(const t of tris)t[0]='Maze path';
  inside=inside.concat(tris)
 }
 tris=shell.concat(inside);
 $('#uCut').disabled=!cross;
 if(cross){
  const limit=Number(cut)*(cross===1?2.24:1.92);
  tris=sliceMesh(tris,cross-1,limit);
  doorPins=doorPins.filter(([,p,q])=>Math.max(p[cross-1],q[cross-1])<=limit)
 }
 coarse=tris.filter(t=>t[0]==='Maze path'||t[0].startsWith('Level')&&t[2][2]===t[3][2]&&t[3][2]===t[4][2]||t[0].includes('roof')||t[0]==='Roofs'||t[0].startsWith('Edificio'));
 if(!stage||cross)coarse=tris;
 $('#gstats').textContent=tris.length.toLocaleString('it')+' triangoli · scena unificata';
 $('#msg').textContent=stage===1&&route?'Verde · scale. Oro · '+(route===1?'schermata 114 dello specchio':'schermata 115 ipotizzata oltre lo specchio')+'. Corallo · percorso statico.':'Involucro ipotetico e piani Atlas · sezioni aperte senza superfici di chiusura.';
 if(refit)unityView(stage===1||stage===2?1:0);else render()
}

// Orthogonal elliptical barrels meet along the diagonals of groin vaults.
const vaultNames={flat:'Soffitto a travi',barrel:'Volta a botte',groin:'Volta a crociera'};
const vaultFloors=['Terra','Scriptorium','Biblioteca'];
$('#extent').innerHTML+='<option>Coperture · sezione</option>';
$('#bay').innerHTML=spatial.ceilings.map(([f,t,x,y,w,d,g,h,r,s,k],i)=>'<option>'+ (i+1)+' · '+vaultFloors[f]+' · '+vaultNames[k]+' · '+w+' × '+d+'</option>').join('');
function openBay(kind){
 if(kind){
  const area=r=>r[4]*r[5];
  const options=spatial.ceilings.filter(r=>r[10]===kind);
  $('#bay').selectedIndex=spatial.ceilings.indexOf(options.sort((a,b)=>area(b)-area(a))[0]);
 }
 $('#bayPart').value=100;
 $('#roof').selectedIndex=3;$('#gwall').checked=true;goExtent(23)
}
function bayCamera(row,below=false){
 const [f,t,x,y,w,d,g,h,r]=row;
 cx=x+(t?d:w)/2;cy=y+(t?w:d)/2;cz=f*6.6+(g+h+r)/2;
 a=(t?Math.PI/2:0)-.22;b=below?-.36:row[10]==='flat'?-.15:.17;
 span=Math.max(w+4,d*.82,(h+r-g+2+d*Math.abs(Math.sin(b)))*1.31);
 px=py=0;zoom=1;render()
}
function ceilingMesh(row,base,part=1,segments=24){
 const [f,t,x,y,w,d,g,h,r,s,kind]=row;
 const point=(u,v,z)=>[x+(t?v:u),y+(t?u:v),base+h+z];
 const arch=p=>Math.sqrt(Math.max(0,1-(2*p-1)**2));
 const z=(u,v)=>r*Math.max(arch(u/w),kind==='groin'?arch(v/d):0);
 const last=d*part;
 const shell=(u,U,v,V,bottom,top,face,edge,left,right,back,front)=>{
  const p=(i,j,offset)=>point(i,j,z(i,j)+offset);
  const corners=e=>[p(u,v,e),p(U,v,e),p(U,V,e),p(u,V,e)];
  const low=corners(bottom),high=corners(top);
  // Flip the diagonal where the second groin crosses a grid square.
  const shift=kind==='groin'&&(u<w/2)!==(v<d/2)?1:0;
  const panel=(col,pts)=>quad(col,...pts.slice(shift),...pts.slice(0,shift));
  panel(face,low);panel(kind==='flat'?'a87449':'cda77f',high);
  for(const [i,visible] of [back,right,front,left].entries()){
   const j=(i+1)%4;
   if(visible)quad(edge,low[i],low[j],high[j],high[i])
  }
 };
 if(kind==='flat'){
  const n=Math.ceil(w/.6);
  for(let i=0;i<n;i++)shell(w*i/n,w*(i+1)/n,0,last,0,s,i%2?'b47b50':'c69262','815234',!i,i===n-1,true,true);
  const count=Math.ceil(d/2);
  for(let j=0;j<count;j++){
   const v=d*(j+.5)/count;
   if(v-.11>=last)break;
   const P=point(0,v-.11,-.28),Q=point(w,Math.min(last,v+.11),0);
   box(...P,...Q,'78452f');
   quad('583323',P,point(w,v-.11,-.28),point(w,Math.min(last,v+.11),-.28),point(0,Math.min(last,v+.11),-.28))
  }
  return
 }
 if(masonry&&kind==='groin'){
  for(const flip of [false,true])for(let i=0;i<segments&&i/segments<part;i++){
   const A=i/segments,B=Math.min(part,(i+1)/segments);
   const p=(q,t)=>point(Math.min(w,Math.max(0,w*(flip?1-q:q)+.095*Math.cos(t*Math.PI/4))),d*q,r*arch(q)-.155*Math.sin(t*Math.PI/4));
   for(let j=0;j<4;j++)quad(dressedStone?'edc891':i%2?'f5ce90':'c8965c',p(A,j),p(B,j),p(B,j+1),p(A,j+1))
  }
  if(part>=.5)stoneBlock(...point(w/2-.2,d/2-.2,r-.235),...point(w/2+.2,d/2+.2,r),'bd8842')
 }
 if(masonry&&dressedStone&&r>0){
  // Continuous spring moulding and a flared seat at each rib foot.
  for(const side of [0,w]){
   const sign=side?-1:1;
   const mould=[[0,-.17],[.065,-.14],[.14,-.045],[.14,.015],[0,.055]];
   for(let j=1;j<mould.length;j++){
    const p=(k,v)=>point(side+sign*mould[k][0],v,mould[k][1]);
    quad('d6b38d',p(j-1,0),p(j-1,last),p(j,last),p(j,0))
   }
   for(const v of part===1?[0,d]:[0]){
    const seat=[[0,-.54],[.06,-.48],[.12,-.29],[.21,-.19],[.21,-.11],[.14,0]];
    const p=(j,i)=>point(side+sign*seat[j][0]*Math.cos(i*Math.PI/16),v+(v?-1:1)*seat[j][0]*Math.sin(i*Math.PI/16),seat[j][1]);
    for(let j=1;j<seat.length;j++)for(let i=0;i<8;i++)if(j===1)tris.push([0,'edc891',p(0,i),p(1,i+1),p(1,i)]);else quad('edc891',p(j-1,i),p(j-1,i+1),p(j,i+1),p(j,i))
   }
  }
 }
 const n=segments,m=kind==='groin'?n:Math.ceil(d/1.5);
 for(let j=0;j<m&&j/m<part;j++){
  const v=d*j/m,V=Math.min(last,d*(j+1)/m);
  for(let i=0;i<n;i++){
   const u=w*i/n,U=w*(i+1)/n;
   const rib=kind==='groin'&&(i===j||i+j===n-1);
   shell(u,U,v,V,0,s,rib?'edc891':(i*13+j*7)%5===0?'c9a783':'d6b38d',i%2?'f6d69d':'dfae72',!i,i===n-1,!j,V===last)
  }
 }
}

function lookUnder(){
 if($('#extent').selectedIndex!==23)openBay();
 bayCamera(spatial.ceilings[$('#bay').selectedIndex],true)
}

var masonry=false;
const profileNames={lintel:'Portale con architrave',round:'Arco a tutto sesto',segmental:'Arco ribassato',pointed:'Finestra ogivale'};
$('#extent').innerHTML+='<option>Facciate · dettaglio</option>';
$('#openingId').innerHTML=spatial.portals.map(p=>'<option>'+p[0]+' · '+profileNames[p[14]]+' · '+p[6]+' × '+p[7]+'</option>').join('');
function setMasonry(on){
 masonry=on;$('#rich').checked=$('#richUnity').checked=on
}
function openPortal(type){
 if(type)$('#openingId').selectedIndex=spatial.portals.findIndex(p=>p[14]===type);
 setMasonry(true);$('#facades').checked=$('#gwall').checked=true;goExtent(24)
}
function portalDetail(refit){
 const i=$('#openingId').selectedIndex,row=spatial.portals[i];
 const [id,f,k,t,x,y,w,d,s,l,c,h,j,e,style]=row;
 tris=[];coarse=[];doorPins=[];
 if(masonry)stonePortal(row,6.6*f);else portal(spatial.holes[i],6.6*f);
 for(const q of tris)q[0]='Portal '+id;
 $('#openingTools').open=true;$('#quickDoor').hidden=true;$('#separation').hidden=true;
 $('#openingRead').textContent=profileNames[style]+' · '+x+', '+y+' · imposta '+l+' · sommità '+c+' · spessore '+d+' unità';
 $('#gstats').textContent=tris.length+' triangoli';$('#mergeStats').textContent='';
 $('#msg').textContent='Dettaglio isolato · '+(masonry?'Ricostruzione ipotetica':'Geometria di base')+' · Trascina per osservare entrambi i lati';
 if(refit){
  cx=x+(t?d:w)/2;cy=y+(t?w:d)/2;cz=f*6.6+(s+h)/2;
  a=(t?Math.PI/2:0)-.39;b=.16;span=Math.max(w+1.6,(h-s+1.2)*1.3);px=py=0;zoom=1
 }
 render()
}
function stonePortal(row,base){
 const [,f,k,t,x,y,w,d,s,l,c,h,j,e,style]=row;
 const P=(u,v,z)=>[x+(t?v:u),y+(t?u:v),base+z];
 const block=(u,U,v,V,z,Z,col)=>stoneBlock(...P(u,v,z),...P(U,V,Z),col);
 const stone=['cfaa78','eccb93','dcb584','ebc697'];
 const n=k==='door'?1:24,mid=w/2,r=mid-j,rise=c-l;
 // Circular segments through spring and crown. Pointed arcs have mirrored centres.
 function curve(i,v){
  const q=2*i/n-1,off=e*(1-Math.abs(2*v/d-1));
  if(!rise)return P(mid+q*r,v,c);
  let u,z;
  if(e){
   const R=(r*r+rise*rise)/(2*r),angle=Math.acos(1-r/R)*(1-Math.abs(q));
   u=Math.sign(q)*(r-R+R*Math.cos(angle));z=l+R*Math.sin(angle)
  }else{
   const R=(r*r+rise*rise)/(2*rise),angle=q*Math.asin(Math.min(1,r/R));
   u=R*Math.sin(angle);z=c-R+R*Math.cos(angle)
  }
  return P(mid+u*(1-off/r),v,z-off*(z-l)/rise)
 }
 const lift=(p,z)=>[p[0],p[1],p[2]+z];
 const depths=e?[0,d/2,d]:[0,d];
 for(let side of [0,1]){
  const edge=side?w:0,sign=side?-1:1;
  for(let m=1;m<depths.length;m++){
   const A=depths[m-1],B=depths[m];
   const edgeAt=v=>edge+sign*(j+e*(1-Math.abs(2*v/d-1)));
   const u=edgeAt(A),U=edgeAt(B);
   quad('a87852',P(u,A,s),P(U,B,s),P(U,B,l),P(u,A,l));
   quad('a77553',P(edge,A,s),P(edge,B,s),P(edge,B,h),P(edge,A,h));
   quad('bd9565',P(edge,A,s),P(u,A,s),P(U,B,s),P(edge,B,s))
  }
  const u=side?w-j:0;
  block(u,u+j,0,d,l,h,'b06c48');
  for(const face of [0,d]){
   const dir=face?1:-1;
   const band=(a,b,z,Z,dep,col)=>dressedStone&&dep<.06?jambFace(P,a,b,z,Z,face,dir,dep,col):block(a,b,Math.min(face,face+dir*dep),Math.max(face,face+dir*dep),z,Z,col);
   const count=Math.ceil((l-s)/.48);
   for(let i=0;i<count;i++)band(u,u+j,s+i*(l-s)/count,s+(i+1)*(l-s)/count,.055,stone[i%4]);
   band(u-.06,u+j+.06,s,s+.17,.16,'b58a54');
   band(u-.075,u+j+.075,l-.13,l+.025,.18,'f2d5a1');
   if(k==='arch'){
    const a=u+j/2,v=face+dir*.09;
    const rings=dressedStone?[[s+.17,.128],[s+.195,.14],[s+.235,.14],[s+.27,.122],[s+.31,.096],[s+.4,.088],[(s+l)/2,.093],[l-.41,.088],[l-.36,.111],[l-.32,.111],[l-.29,.096],[l-.20,.15],[l-.16,.155],[l-.13,.149]]:[[s+.17,.14],[s+.26,.14],[s+.36,.088],[l-.4,.088],[l-.34,.115],[l-.29,.096],[l-.14,.155],[l-.13,.155]];
    for(let i=1;i<rings.length;i++)for(let m=0;m<10;m++){
     const pt=(b,q)=>P(a+rings[b][1]*Math.cos(q*Math.PI/5),v+rings[b][1]*Math.sin(q*Math.PI/5),rings[b][0]);
     quad((dressedStone?i>=5&&i<=7:i===3)?'e8c694':'c99b66',pt(i-1,m),pt(i-1,m+1),pt(i,m+1),pt(i,m))
    }
   }
  }
 }
 for(let i=0;i<n;i++){
  for(let m=1;m<depths.length;m++){
   const A=depths[m-1],B=depths[m];
   quad('99704c',curve(i,A),curve(i+1,A),curve(i+1,B),curve(i,B))
  }
  for(const v of [0,d]){
   const A=curve(i,v),B=curve(i+1,v);
   const H=p=>[p[0],p[1],base+h];
   const up=q=>.26+(n>1&&Math.abs(q-n/2)<=1?.105:0);
   const U=lift(A,up(i)),V=lift(B,up(i+1));
   quad('b06c48',U,V,H(B),H(A));
   quad(n===1?'dab17e':Math.abs(i+.5-n/2)<1?'ffdfa4':stone[Math.floor(i/2)%4],A,B,V,U)
  }
 }
 quad('deb581',P(j,0,h),P(w-j,0,h),P(w-j,d,h),P(j,d,h));
 if(e){
  block(-.08,w+.08,-.14,d+.14,s-.09,s+.08,'edd09b');
  block(mid-.052,mid+.052,d/2-.07,d/2+.07,s,c-e,'e4bc83');
  block(j+e,w-j-e,d/2-.06,d/2+.06,l-.09,l,'d1a878')
 }
}
function timberLeaf(x,y,dx,dy,z,open,ox,oy){
 const p=(u,v,h)=>[x-ox+.5+dx*u-dy*v,y-oy+.5+dy*u+dx*v,z+h];
 function piece(a,b,c,d,h,H,col){
  const A=p(a,c,h),B=p(b,d,H);
  box(Math.min(A[0],B[0]),Math.min(A[1],B[1]),A[2],Math.max(A[0],B[0]),Math.max(A[1],B[1]),B[2],col)
 }
 for(let i=0;i<9;i++)piece(-.5+i/3,-.5+(i+1)/3,-.105,.105,0,2.42,['8d5130','a9693b','945733'][i%3]);
 for(const h of [.31,1.96]){
  piece(-.5,2.47,-.13,.13,h,h+.12,'434047');
  for(const v of [-1,1])for(let i=0;i<6;i++)piece(-.31+i*.51,-.25+i*.51,v*.13,v*.152,h+.03,h+.09,'ddb873')
 }
 piece(-.15,.15,-.16,.16,0,2.64,'514841');
 piece(1.95,2.13,-.19,.19,1,1.24,open?'287eaa':'c94d36')
}
function locatePortal(){
 const [,f,k,t,x,y,w,d,s,l,c,h]=spatial.portals[$('#openingId').selectedIndex];
 $('#roof').selectedIndex=0;$('#facades').checked=$('#gwall').checked=true;
 goExtent(2+f);
 cx=x+(t?d:w)/2;cy=y+(t?w:d)/2;cz=f*6.6+(s+h)/2;
 a=(t?Math.PI/2:0)-.36;b=.84;span=Math.max(16,w*3);zoom=1;px=py=0;render()
}
function timberView(){
 setMasonry(true);inspectDoor(0);
 const p=doorLines()[0];
 cx=p.x+.5+p.dx;cy=p.y+.5+p.dy;cz=p.z+1.35;
 a=(p.dy?Math.PI/2:0)-.36;b=.39;span=6.9;px=py=0;zoom=1;render()
}
// Fixed clearance for the union of both poses, independent of the current mask.
function leafRecesses(faces){
 const seen=new Set();
 for(const [x,y,d,t] of routing.doors){
  const z=t?1.2:0;
  for(const angle of [d,d+t]){
   const [dx,dy]=[[1,0],[0,-1],[-1,0],[0,1]][(angle+4)%4];
   for(let i=0;i<3;i++){
    const X=x+dx*i,Y=y+dy*i,key=X+256*Y;
    if(seen.has(key)||!faces.get(key)?.[1])continue;
    seen.add(key);
    const cap=faces.get(key)[0],head=z+2.86;
    faces.set(key,[z,0]);
    if(cap>head){
     box(X,Y,head,X+1,Y+1,cap,'b06c48');
     quad('c69c67',[X,Y,head],[X,Y+1,head],[X+1,Y+1,head],[X+1,Y,head])
    }
   }
  }
 }
 return seen
}

// Floor, source screen, object, centre, local ground height and direction towards the reader.
// IDs >= 200 identify proposed bays, independent of source screens.
const furnishingPlan=[
 [1, 200, 'desk', 20.5, 96.5, 2.4, 0, 1],
 [1, 201, 'desk', 24.5, 96.5, 2.4, 0, 1],
 [1, 202, 'desk', 28.5, 96.5, 2.4, 0, 1],
 [1, 203, 'desk', 36.5, 48.5, 2.4, 0, 1],
 [1, 204, 'desk', 40.5, 48.5, 2.4, 0, 1],
 [1, 205, 'desk', 47.5, 48.5, 2.4, 0, 1],
 [1, 206, 'desk', 51.5, 48.5, 2.4, 0, 1],
 [1, 207, 'desk', 55.5, 48.5, 2.4, 0, 1],
 [1, 208, 'desk', 32.5, 49.5, 2.4, 1, 0],
 [1, 209, 'desk', 32.5, 53.5, 2.4, 1, 0],
 [1, 210, 'desk', 32.5, 57.5, 2.4, 1, 0],
 [2, 211, 'shelf', 16.5, 33.5, 2.4, 1, 0],
 [2, 212, 'shelf', 16.5, 37.5, 1.2, 1, 0],
 [2, 213, 'shelf', 16.5, 41.5, 1.2, 1, 0],
 [2, 214, 'shelf', 16.5, 105.5, 1.2, 1, 0],
 [2, 215, 'shelf', 16.5, 109.5, 1.2, 1, 0],
 [2, 216, 'shelf', 21.5, 104.5, 1.2, 0, 1],
 [2, 217, 'shelf', 92.5, 32.5, 2.4, 0, 1],

 [1,64,'desk',66,97,0,0,1],
 [1,76,'desk',64,93.48,4.8,0,-1],
 [1,75,'desk',69.49,73,1.2,-1,0],
 [1,76,'desk',69.49,77,1.2,-1,0],
 [1,77,'desk',70.46,101,2.4,1,0],
 [1,78,'desk',79.54,101,2.4,-1,0],
 [1,67,'desk',32.46,64,4.8,1,0],
 [1,77,'bench',72.45,98.46,2.4,0,1],
 [2,115,'shelf',16.43,99.37,1.2,1,0],
 [2,115,'shelf',18.96,101.57,1.2,0,-1],
 [0,61,'bed',98,84.46,2.4,0,1],
 [0,13,'bed',88.46,62,2.4,1,0],
 [0,62,'bed',164,22.46,2.4,0,1]
];
let furnished=true;
function setFurniture(on){
 furnished=on;
 $('#modelFurn').checked=$('#walkFurn').checked=on;
 if(on)$('#gprops').checked=true;
 if(tour.open){tour.changed=true;tour.mesh=null;tourPaint()}else globalModel(false)
}
function renderFurniture(row,base){
 const [f,n,kind,x,y,h,dx,dy]=row,begin=tris.length;
 const oak='945733',dark='6c4a26',rim='a9693b',brass='d6a652',ink='482b24',vellum='f4dfa5';
 const covers=['71292a','28504c','894326','4b3027','384559','85372f'];
 const B=(u,v,z,w,d,H,c=oak)=>box(u-w/2,v-d/2,z,u+w/2,v+d/2,z+H,c);
 function turned(u,v,rings,col){
  const pt=(i,j)=>[u+rings[j][1]*Math.cos(i*Math.PI/6),v+rings[j][1]*Math.sin(i*Math.PI/6),rings[j][0]];
  for(let j=1;j<rings.length;j++)for(let i=0;i<12;i++)
   quad(col,pt(i,j-1),pt(i+1,j-1),pt(i+1,j),pt(i,j))
 }
 function candle(u,v,z){
  turned(u,v,[[z,.13],[z+.035,.13],[z+.08,.06],[z+.13,.035],[z+.33,.032],[z+.38,.108],[z+.405,.105],[z+.405,.046]],brass);
  B(u,v,z+.4,.077,.077,.21,'f9d890');
  turned(u,v,[[z+.61,.006],[z+.66,.033],[z+.745,.001]],'ffef98')
 }
 function codex(u,v,z,w,d,c){
  B(u,v,z,w,d,.022,c);B(u,v,z+.022,w-.025,d-.024,.068,vellum);
  B(u,v,z+.09,w,d,.022,c);B(u,v+d/2-.012,z,w,.03,.11,c);
  for(const a of [-1,1])B(u+a*w*.31,v+d/2,z+.006,.019,.016,.102,brass)
 }
 if(kind==='desk'||kind==='bench'){
  const desk=kind==='desk',w=desk?2.84:1.85,d=desk?.75:.39,H=desk?.93:.48;
  for(const a of [-1,1]){
   const u=a*(w/2-.19);
   B(u,0,0,.18,d,.09,dark);B(u,0,.09,.13,d*.58,H-.16);B(u,0,H-.12,.2,d,.09,rim)
  }
  B(0,0,.19,w-.2,.09,.11,dark);B(0,0,H-.08,w,d,.08);
  if(desk){
   if(n>=200){
    // Recessed paired lancets. Keep the stone reveal inside the desk footprint.
    const pane=(u,U,z,Z,v,c)=>quad(c,[u,v,z],[U,v,z],[U,v,Z],[u,v,Z]);
    for(const a of [-1,1]){
     B(a*.95,-.23,1.19,.18,.27,2.2,'c9a783');
     B(a*.95,-.23,3.28,.25,.31,.12,'edc891');
     const mid=a*.43;
     for(let j=0;j<12;j++){
      const l=-.42+j*.07,r=l+.07;
      const tip=t=>3.29+.72*Math.sqrt(Math.max(0,1-(.5+Math.abs(t)/.84)**2));
      const L=tip(l),R=tip(r);
      quad('b4d2cd',[mid+l,-.35,1.32],[mid+r,-.35,1.32],[mid+r,-.35,R],[mid+l,-.35,L]);
      quad('edc891',[mid+l,-.18,L],[mid+r,-.18,R],[mid+r,-.18,R+.12],[mid+l,-.18,L+.12]);
      quad('ae895d',[mid+l,-.18,L],[mid+r,-.18,R],[mid+r,-.35,R],[mid+l,-.35,L])
     }
     for(const u of [-.35,.35])pane(mid+u-.03,mid+u+.03,1.32,3.39,-.32,'517ea0');
     for(let j=0;j<5;j++){
      const z=1.36+j*.38;
      for(const sign of [-1,1]){
       const u=mid+sign*.31;
       quad('6b6154',[mid,-.31,z],[u,-.31,z+.19],[u,-.31,z+.21],[mid,-.31,z+.02]);
       quad('6b6154',[mid,-.31,z+.38],[u,-.31,z+.19],[u,-.31,z+.21],[mid,-.31,z+.4])
      }
      quad(j%2?'deb568':'517ea0',[mid,-.3,z+.1],[mid+.09,-.3,z+.19],[mid,-.3,z+.28],[mid-.09,-.3,z+.19])
     }
    }
    B(0,-.24,1.29,.092,.22,2.14,'d6b38d');B(0,-.235,1.22,2.2,.27,.11,'edc891')
   }
   // Sloped lectern, raised spine, two curved leaves and rubricated lines.
   const page=(u,v,t)=>[u,v,H+.225-.48*v+t];
   const patch=(u,U,v,V,t,c)=>quad(c,page(u,v,t),page(U,v,t),page(U,V,t),page(u,V,t));
   patch(-.62,.62,-.34,.34,0,dark);
   for(const a of [-1,1]){
    const u=a*.58;
    quad(oak,[u,-.33,H],[u,.33,H],page(u,.33,0),page(u,-.33,0));
    const leaf=(s,v,t)=>page(a*(.01+.49*s),v,.04+.049*Math.sin(Math.PI*s)+t);
    for(let i=0;i<8;i++){
     const l=i/8,r=(i+1)/8;
     quad(vellum,leaf(l,-.29,0),leaf(r,-.29,0),leaf(r,.29,0),leaf(l,.29,0));
     quad('c19758',leaf(l,.29,0),leaf(r,.29,0),leaf(r,.29,-.036),leaf(l,.29,-.036));
     if(i>0&&i<7)for(let j=0;j<10;j++){
      if(a<0&&j<5&&i>=4)continue;
      const v=-.235+j*.05;if(j%4===3&&i>4)continue;
      quad(j===0?'aa2822':ink,leaf(l,v,.003),leaf(r,v,.003),leaf(r,v+.011,.003),leaf(l,v+.011,.003))
     }
    }
   }
   // Blue and gold illuminated initial on the verso.
   const pigment=(u,U,v,V,c)=>{
    const point=(s,t)=>page(-.01-.49*s,t,.048+.049*Math.sin(Math.PI*s));
    quad(c,point(u,v),point(U,v),point(U,V),point(u,V))
   };
   for(let j=4;j<7;j++)pigment(j/8,(j+1)/8,-.25,-.013,'244268');
   for(const u of [.55,.78])pigment(u,u+.04,-.23,-.04,'e1b54f');
   for(const v of [-.23,-.15,-.06])pigment(.55,.82,v,v+.016,'e1b54f');
   pigment(.63,.74,-.2,-.165,'aa2822');
   {
    for(let i=0;i<2;i++){
     const v=.12+i*.102;
     const P=(u,j,r)=>[u,v+r*Math.cos(j*Math.PI/6),H+.049+r*Math.sin(j*Math.PI/6)];
     for(let j=0;j<12;j++){
      quad(vellum,P(-1.35,j,.046),P(-.76,j,.046),P(-.76,j+1,.046),P(-1.35,j+1,.046));
      quad('993e2d',P(-1.08,j,.048),P(-1.04,j,.048),P(-1.04,j+1,.048),P(-1.08,j+1,.048))
     }
    }
   }
   B(0,.34,H+.043,1.26,.05,.077,rim);
   candle(-1.12,-.12,H);
   codex(.97,-.08,H,.54,.38,covers[n%6]);codex(.91,-.06,H+.112,.48,.34,covers[(n+1)%6]);
   turned(.74,.245,[[H,.078],[H+.105,.086],[H+.14,.042],[H+.17,.045]],'202226');
   quad('e5d6ad',[.74,.245,H+.16],[.85,.24,H+.48],[.96,.24,H+.65],[.93,.245,H+.45])
  }
 }else if(kind==='shelf'){
  // Oil lamp in a pierced brass cage.
  turned(0,.1,[[2.625,.17],[2.68,.17],[2.72,.1],[2.8,.12]],brass);
  turned(0,.1,[[2.8,.054],[2.88,.085],[3.1,.008]],'ffef98');
  for(const a of [-1,1])B(a*.16,.1,2.68,.026,.03,.44,brass);
  turned(0,.1,[[3.12,.21],[3.15,.21],[3.28,.042],[3.34,.025]],brass);
  // Cornice, labels and brass fittings on the armaria.
  B(0,0,2.47,2.86,.67,.085,rim);
  B(0,0,2.555,2.84,.71,.07,dark);
  for(const a of [-1,1]){
   B(a*.65,.31,2.33,.46,.022,.126,brass);
   B(a*.65,.328,2.346,.4,.02,.092,ink);
   for(let i=0;i<1+n%4;i++)B(a*.65+(i-n%4/2)*.064,.343,2.36,.018,.012,.064,vellum)
  }
  B(0,-.235,.06,2.64,.065,2.33,dark);
  for(const u of [-1.29,0,1.29])B(u,0,.04,.084,.55,2.35);
  for(let j=0;j<=4;j++)B(0,0,.11+j*.55,2.67,.57,.07,rim);
  B(0,0,2.38,2.77,.61,.09,dark);B(0,0,0,2.75,.61,.13,dark);
  for(let j=0;j<4;j++)for(const a of [-1,1]){
   const z=.18+j*.55;
   if((j+2*a+n)%5===0){
    for(let k=0;k<4;k++){
     const u=a*.63+(k%2-.5)*.49,z0=z+.105+.21*Math.floor(k/2);
     B(u,.015,z0-.09,.43,.39,.18,k%2?vellum:'d9b685');
     for(const side of [-1,1])B(u+.12*side,.02,z0-.094,.027,.41,.19,dark);
     B(u,.22,z0-.037,.08,.028,.074,'9d372b')
    }
   }else if((j+a+3+n)%3===0){
    for(let k=0;k<3;k++)codex(a*.65,.015,z+k*.112,.77-.055*k,.45,covers[(j+k)%6]);
   }else for(let k=0;k<7;k++){
    const u=a*(.155+.159*k),H=.31+.025*((k*7+j*3)%6),v=.19+.02*((k+j)%4);
    B(u,v-.175,z,.142,.35,H,covers[(n+k+j*2+(a+1))%6]);
    for(const t of [.18,.8])B(u,v,z+t*H,.145,.018,.018,brass);
    if(k%3===0)B(u,v,z+.4*H,.095,.019,.068,vellum)
   }
  }
 }else{
  for(const a of [-1,1])for(const b of [-1,1])B(a*1.1,b*.33,0,.087,.087,a<0?.93:.57,dark);
  B(-1.1,0,.26,.08,.72,.57);B(0,0,.19,2.22,.73,.14);
  B(0,0,.33,2.1,.69,.15,'dcc89c');B(-.81,0,.48,.37,.57,.115,'f1dfb6');
  B(.32,0,.48,1.42,.74,.06,'486b67');
  for(const a of [-1,1])B(.32,a*.37,.24,1.42,.034,.3,'395952');
  for(const u of [-.32,-.24,.88])B(u,0,.54,.032,.74,.009,'cda56c')
 }
 for(const p of new Set(tris.slice(begin).flatMap(t=>t.slice(2)))){
  const [u,v]=p;p[0]=x+dy*u+dx*v;p[1]=y-dx*u+dy*v;p[2]+=base+h
 }
}

// Display geometry only. Keep the route grid and measured opening bounds intact.
let dressedStone=true;
function dressStone(on){
 dressedStone=on;
 $('#walkStone').checked=$('#modelStone').checked=on;
 if(tour.open){tour.mesh=null;tourPaint()}
 else {if(on)setMasonry(true);globalModel(false)}
}
function stoneNoise(x,y){
 const q=Math.sin(x*31.57+y*5.79)*43758.54;
 return q-Math.floor(q)
}
// Clipped corners and eased upper and lower rims.
function stoneBlock(x,y,z,X,Y,Z,col){
 if(!dressedStone)return box(x,y,z,X,Y,Z,col);
 const r=Math.min(.042,(X-x)*.23,(Y-y)*.23,(Z-z)*.22)*(.8+.2*stoneNoise(x+y,z));
 if(r<.003)return box(x,y,z,X,Y,Z,col);
 const ring=(h,b)=>{
  const a=x+b,c=X-b,d=y+b,e=Y-b,t=r-b*.6;
  return [[a+t,d],[c-t,d],[c,d+t],[c,e-t],[c-t,e],[a+t,e],[a,e-t],[a,d+t]].map(([u,v])=>[u,v,h])
 };
 const rows=[ring(z,r*.66),ring(z+r,0),ring(Z-r,0),ring(Z,r*.66)];
 for(let i=0;i<8;i++){
  const j=(i+1)%8;
  for(let k=1;k<4;k++)quad(col,rows[k-1][i],rows[k-1][j],rows[k][j],rows[k][i]);
  for(const k of [0,3])tris.push([0,col,[(x+X)/2,(y+Y)/2,k?Z:z],rows[k][k?i:j],rows[k][k?j:i]])
 }
}
// Keep strip endpoints on the shared wall plane. Relief fades into jambs.
function stoneWall(x,y,X,Y,z,Z,col,dx,dy){
 const length=X-x+Y-y,h=Z-z;
 if(h<1.6||length<3)return quad(col,[x,y,z],[X,Y,z],[X,Y,Z],[x,y,Z]);
 const n=Math.ceil(length/2.8),profile=[[0,.065],[.18,.065],[.25,.01],[h*.52,.012],[h-.19,.008],[h-.10,.075],[h,.075]];
 let prev;
 for(let i=0;i<=n+2;i++){
  const u=i===0?0:i===n+2?1:(.105+(length-.21)*(i-1)/n)/length;
  const a=x+(X-x)*u,b=y+(Y-y)*u;
  const row=profile.map(([v,r],j)=>{
   const relief=!i||i===n+2?0:r+(j===3?.048:.008)*(stoneNoise(a+v,b)-.5);
   return [a+dx*relief,b+dy*relief,z+v]
  });
  if(prev)for(let k=1;k<row.length;k++)quad(col,prev[k-1],row[k-1],row[k],prev[k]);
  prev=row
 }
}
// Thin jamb courses are backed by the wall. Only model the exposed cap and bevel.
function jambFace(P,a,b,z,Z,face,dir,depth,col){
 const r=Math.min((b-a)*.16,(Z-z)*.12,.014+.005*stoneNoise(a,z));
 const corners=(v,t)=>[P(a+t,v,z+t),P(b-t,v,z+t),P(b-t,v,Z-t),P(a+t,v,Z-t)];
 const base=corners(face,0),lip=corners(face+dir*(depth-r),0),front=corners(face+dir*depth,r);
 quad(col,...front);
 for(let i=0;i<4;i++){
  const j=(i+1)%4;
  quad(col,base[i],base[j],lip[j],lip[i]);
  quad(col,lip[i],lip[j],front[j],front[i])
 }
}

// Grid channels in RGBA order: daylight, wall proximity, window spill and candlelight.
const interiorLight={enabled:true,mask:-1,field:null,revision:0,lamps:[],windows:[]};
function setInteriorLight(on){
 interiorLight.enabled=on;
 $('#walkLight').checked=$('#modelLight').checked=on;
 if(tour.open){tour.mesh=null;tourPaint()}else render()
}
function lightIndex(f,x,y){return f*65536+y*256+x}
function lightGrid(){
 const deskLight=furnished&&(tour.open||$('#gprops').checked);
 if(interiorLight.desk===deskLight&&interiorLight.mask===doorBits&&interiorLight.field)return interiorLight.field;
 const size=3*65536,field=new Uint8Array(size*4),floor=new Uint8Array(size),cover=new Uint8Array(size),solid=new Uint8Array(size);
 const windowSeeds=[],fireSeeds=[],skySeeds=[],D=[1,-1,256,-256];
 const mark=(f,x,y,w,d)=>{for(let j=y;j<y+d;j++)cover.fill(1,lightIndex(f,x,j),lightIndex(f,x+w,j))};
 spatial.floors.forEach((list,f)=>{for(const [x,y] of list)floor[lightIndex(f,x,y)]=1});
 spatial.facades.forEach((list,f)=>{for(const [x,y] of list)solid[lightIndex(f,x,y)]=1});
 for(const [f,x,y,w,d] of spatial.shellPanels)mark(f,x,y,w,d);
 for(const [f,t,x,y,w,d] of spatial.ceilings)mark(f,x,y,t?d:w,t?w:d);
 for(const [f,x,y] of spatial.stairs)for(const l of [f,f+1])mark(l,x-2,y-2,5,5);
 if(showCourts)courtLight(floor,cover);
 for(const [x,y,d,t] of routing.doors)for(const dir of [d,d+t]){
  const [u,v]=[[1,0],[0,-1],[-1,0],[0,1]][(4+dir)%4];
  for(let i=0;i<3;i++){const k=lightIndex(0,x+i*u,y+i*v);solid[k]=0;floor[k]=1;cover[k]=1}
 }
 for(const {x,y,dx,dy} of doorLines())for(let i=0;i<3;i++)solid[lightIndex(0,x+i*dx,y+i*dy)]=1;
 const windows=spatial.portals.filter(p=>p[2]==='window');
 interiorLight.windows=windows;
 for(const [,f,,axis,x,y,w,d] of windows){
  for(let u=0;u<w;u++)for(const v of [-1,d]){
   const k=lightIndex(f,x+(axis?v:u),y+(axis?u:v));
   if(floor[k]&&!solid[k])windowSeeds.push(k)
  }
 }
 for(let k=0;k<size;k++)if(floor[k]&&!solid[k]){
  if(!cover[k]&&k<65536)skySeeds.push(k);
  let proximity=0;
  for(const d of D)proximity+=solid[k+d]?1:solid[k+2*d]?.25:0;
  field[k*4+1]=Math.min(255,Math.round(proximity*163))
 }
 const lamps=[];
 interiorLight.desk=deskLight;
 if(deskLight)for(const [f,source,kind,x,y,,dx,dy] of furnishingPlan){
  if(kind==='desk'&&source>=200)windowSeeds.push(lightIndex(f,Math.floor(x),Math.floor(y)));
  if(kind==='shelf')fireSeeds.push(lightIndex(f,Math.floor(x+dx),Math.floor(y+dy)));
  if(kind==='desk')fireSeeds.push(lightIndex(f,Math.floor(x-1.12*dy-.12*dx),Math.floor(y+1.12*dx-.12*dy)))
 }
 for(const [f,a,x,y,w,d,g] of spatial.ceilings){
  const u=x+(a?d/2:.38),v=y+(a?.38:d/2),k=lightIndex(f,Math.floor(u),Math.floor(v));
  if(!floor[k]||solid[k])continue;
  lamps.push([u,v,6.6*f+g,0,f]);fireSeeds.push(k)
 }
 // Additional sconces on long enclosed runs, kept away from the mapped stairs.
 const reserved=new Set();
 for(const [f,x,y] of spatial.stairs)for(const l of [f,f+1])for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)reserved.add(lightIndex(l,x+i,y+j));
 for(const [f,x,y,h] of spatial.floors.flatMap((rows,l)=>rows.map(r=>[l,...r]))){
  const k=lightIndex(f,x,y);
  if(!cover[k]||solid[k]||reserved.has(k)||(17*x+31*y)%7!==0)continue;
  const dir=D.find(t=>solid[k+t]&&floor[k-t]&&!solid[k-t]);
  if(!dir||lamps.some(([u,v,,,l])=>l===f&&(x+.5-u)**2+(y+.5-v)**2<14*14))continue;
  lamps.push([x+.5+(Math.abs(dir)===1?.32*dir:0),y+.5+(Math.abs(dir)===256?.32*Math.sign(dir):0),6.6*f+h*.6,0,f]);
  fireSeeds.push(k)
 }
 interiorLight.lamps=lamps;
 function spread(seeds,channel,falloff){
  const q=seeds.slice(),dist=new Int16Array(size).fill(-1);
  for(const k of q)dist[k]=0;
  for(let i=0;i<q.length;i++){
   const k=q[i],d=dist[k],strength=Math.round(255*Math.exp(-d/falloff));
   field[k*4+channel]=strength;
   if(strength<=4)continue;
   for(const u of D){
    const j=k+u;
    if(floor[j]&&!solid[j]&&dist[j]<0){q.push(j);dist[j]=d+1}
   }
  }
 }
 if(showMeals)mealLights(fireSeeds);
 if(showChurch)churchLight(fireSeeds,windowSeeds);
 spread(skySeeds,0,4.7);spread(windowSeeds,2,3.8);spread(fireSeeds,3,2.1);
 // Give wall faces the illumination of their neighbouring rooms.
 for(let k=0;k<size;k++)if(solid[k]){
  field[4*k+1]=255;
  for(const d of D)if(floor[k+d]&&!solid[k+d])for(const c of [0,2,3])field[4*k+c]=Math.max(field[4*k+c],field[4*(k+d)+c])
 }
 interiorLight.mask=doorBits;interiorLight.field=field;interiorLight.revision++;
 return field
}
function lightSample(grid,f,x,y,c){
 x-=.5;y-=.5;
 const i=Math.floor(x),j=Math.floor(y),k=4*lightIndex(f,i,j)+c;
 if(i<0||j<0||i>254||j>254)return 0;
 const u=x-i,v=y-j;
 return ((grid[k]*(1-u)+grid[k+4]*u)*(1-v)+(grid[k+1024]*(1-u)+grid[k+1028]*u)*v)/255
}
// The six measured window candidates lie along the same east court wall.
// Trace to the narrowest section of the reveal, including the stone mullion.
function sunPatch(x,y,z,hour){
 if(hour===2||y>=63||y<48||x<156||x>191)return 0;
 const a=hour===0?-.19:.26,b=hour===0?.73:.36;
 const u=x+(65-y)*a,t=z+(65-y)*b;
 if(t<2||t>5.22)return 0;
 let light=0;
 for(const p of interiorLight.windows){
  const center=p[4]+p[6]/2,d=Math.abs(center-u);
  if(d>.56)continue;
  const edge=.55*Math.sqrt(Math.max(0,1-Math.max(0,t-p[9])/(p[10]-p[9]-.28)));
  light=Math.max(light,Math.max(0,Math.min(1,(edge-d)*10,(d-.045)*13,(t-p[8])*6)))
 }
 return light
}
function gardenSun(x,y,z,hour){
 if(!showCourts||hour===2||x<48||x>64||y<64||y>80||z>5.6)return 0;
 const a=hour===0?.68:-1.22,b=hour===0?.37:.55,depth=5.38-z;
 const edge=Math.min(6-Math.abs(x-56-a*depth),6-Math.abs(y-72-b*depth));
 if(edge<=0)return 0;
 let light=Math.min(1,edge*3);
 if(z<1.6)for(const u of [53,59])for(const v of [69,75]){
  const t=Math.max(0,Math.min(3.35,((x-u)*a+(y-v)*b)/(a*a+b*b)));
  const d=Math.hypot(x-u-t*a,y-v-t*b);
  light*=.19+.81*Math.min(1,Math.max(0,(d-.48+.075*t)*6))
 }
 return light*.38
}
function litPixel(rgb,x,y,z,f,hour,normal,grid){
 const sky=lightSample(grid,f,x,y,0),contact=lightSample(grid,f,x,y,1);
 const daylight=lightSample(grid,f,x,y,2),flame=lightSample(grid,f,x,y,3);
 const ground=aging.field[4*lightIndex(f,Math.floor(x),Math.floor(y))]*.6||0;
 const height=Math.abs(z-ground);
 const occlusion=1-contact*(.08+.41*Math.exp(-1.9*height));
 const sun=f===0?(daylight>.012?sunPatch(x,y,z,hour):0)+gardenSun(x,y,z,hour):0;
 // Scriptorium (floor 1) reads brighter and neutral through colourless glass, the
 // library (floor 2) darker and warmer: claritas above, guarded shadow below.
 const floorGlow=f===1?1.22:f===2?.82:1;
 const ambient=(.48+.38*sky+.29*daylight)*normal*floorGlow;
 const warmth=flame*atmosphere.gain*(hour===0?.46:hour===1?1.26:1.75)/(1+.19*(height-1.42)**2)*(f===1?.55:f===2?1.25:1);
 const r=ambient*(hour===0?.99:hour===1?1.08:.73)+warmth*1.65+sun*1.22;
 const g=ambient*(hour===0?1:hour===1?.95:.87)+warmth*.83+sun*(hour===0?1.1:.77);
 const b=ambient*(hour===0?1.07:hour===1?.88:1.23)+warmth*.31+sun*(hour===0?.78:.4);
 return (Math.min(255,(rgb>>16)*r*occlusion)<<16)|(Math.min(255,((rgb>>8)&255)*g*occlusion)<<8)|Math.min(255,(rgb&255)*b*occlusion)
}
function visitCandles(f){
 const start=tris.length;
 for(const [x,y,z,,l] of interiorLight.lamps){
  if(l!==f)continue;
  box(x-.105,y-.105,z,x+.105,y+.105,z+.11,'514841');
  box(x-.047,y-.047,z+.11,x+.047,y+.047,z+.92,'765035');
  box(x-.12,y-.12,z+.92,x+.12,y+.12,z+1,'514841');
  box(x-.06,y-.06,z+1,x+.06,y+.06,z+1.26,'e8c694');
  for(let i=0;i<6;i++){
   const p=k=>[x+.065*Math.cos(k*Math.PI/3),y+.065*Math.sin(k*Math.PI/3),z+1.3];
   tris.push(['Flame','ffef98',p(i),p(i+1),[x+.02,y,z+1.51]])
  }
 }
 for(let i=start;i<tris.length;i++)tris[i][0]='Light '+f
}
function bakedLight(T){
 const texture=new T.DataTexture(lightGrid(),256,768);
 texture.magFilter=texture.minFilter=T.LinearFilter;texture.needsUpdate=true;
 return {texture,revision:interiorLight.revision,enabled:{value:0},hour:{value:0},flicker:{value:1},
  centers:{value:new Float32Array(interiorLight.windows.map(p=>p[4]+p[6]/2))}}
}
function installLight(shader,bake){
 Object.assign(shader.uniforms,{courtOn:{get value(){return Number(showCourts)}},atlasIrradiance:{value:bake.texture},atlasLightOn:bake.enabled,atlasHour:bake.hour,atlasFlicker:bake.flicker,atlasCenters:bake.centers});
 shader.fragmentShader='uniform sampler2D atlasIrradiance; uniform float courtOn,atlasLightOn,atlasHour,atlasFlicker,atlasCenters[6];\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
 if(atlasLightOn>.5){
  vec2 atlasCoord=vec2(ageXYZ.x,ageXYZ.y+ageType.y*256.)/vec2(256.,768.);
  vec4 lightGridSample=texture2D(atlasIrradiance,atlasCoord);
  float h=abs(ageXYZ.z-153.*texture2D(ageField,atlasCoord).r);
  float ao=1.-lightGridSample.g*(.12+.55*exp(-1.9*h));
  float floorGlow=ageType.y>.5&&ageType.y<1.5?1.22:ageType.y>1.5?.82:1.;
  float ambient=(.38+.60*lightGridSample.r+.32*lightGridSample.b)*floorGlow;
  float warm=lightGridSample.a*atlasFlicker*(atlasHour<.5?.24:atlasHour<1.5?.86:1.04)/(1.+.19*(h-1.42)*(h-1.42))*(ageType.y>.5&&ageType.y<1.5?.55:ageType.y>1.5?1.25:1.);
  float beam=0.;
  if(ageType.y<.5&&atlasHour<1.5&&ageXYZ.y<63.&&ageXYZ.y>48.&&lightGridSample.b>.012){
   float dist=65.-ageXYZ.y;
   float t=ageXYZ.z+dist*(atlasHour<.5?.73:.36);
   float u=ageXYZ.x+dist*(atlasHour<.5?-.19:.26);
   if(t>2.&&t<5.22){
    float widthAtHeight=.55*sqrt(max(0.,1.-max(0.,t-4.2965)/.9235));
    for(int k=0;k<6;k++){
     float d=abs(u-atlasCenters[k]);
     beam=max(beam,clamp(min(min((widthAtHeight-d)*10.,(d-.045)*13.),(t-2.)*6.),0.,1.));
    }
   }
  }
  if(courtOn>.5&&ageType.y<.5&&atlasHour<1.5&&ageXYZ.z<5.6&&abs(ageXYZ.x-56.)<8.&&abs(ageXYZ.y-72.)<8.){
   vec2 slope=atlasHour<.5?vec2(.68,.37):vec2(-1.22,.55);
   vec2 edge=6.-abs(ageXYZ.xy-vec2(56.,72.)-slope*(5.38-ageXYZ.z));
   float garden=.38*clamp(min(edge.x,edge.y)*3.,0.,1.);
   if(ageXYZ.z<1.6)for(int j=0;j<4;j++){
    vec2 delta=ageXYZ.xy-vec2(j<2?53.:59.,(j==0||j==2)?69.:75.);
    float t=clamp(dot(delta,slope)/dot(slope,slope),0.,3.35);
    garden*=.19+.81*clamp((length(delta-slope*t)-.48+.075*t)*6.,0.,1.);
   }
   beam+=garden;
  }
  outgoingLight=(ambient*outgoingLight+diffuseColor.rgb*(vec3(1.7,.67,.2)*warm+vec3(2.,1.45,.85)*beam))*ao;
 }
 #include <opaque_fragment>`)
}
function useInteriorField(){
 const i=$('#extent').selectedIndex;
 return i<=13||i===22&&$('#uLevel').selectedIndex>0||i===23
}

// SPDX-License-Identifier: AGPL-3.0-or-later
// Atmosphere: volumetric light shafts, suspended dust, living flames and depth haze.
// Local Atlas XY, Z up. Everything here is an interpretive visual layer: shaft sources are the
// window openings of the existing reconstruction; blocking by interior walls is not simulated
// beyond the renderers' own depth test. The pure functions below have no DOM dependency.
const atmosphere={enabled:true,shafts:true,dust:true,flames:true,animate:true,haze:.45,time:0,gain:1,cost:0,timer:0,key:'',all:[],floorSets:null};
// Interior air tint per time of day (morning, vespers, night).
const atmoAir=[[188,196,189],[175,129,97],[38,51,70]];
function atmoRandom(seed){
 let a=seed>>>0;
 return()=>{a=(a+0x6d2b79f5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}
}
// Flame intensity multiplier: three incommensurate sines, deterministic, bounded in [0.8, 1.16].
function atmoFlicker(t,seed=0){
 const p=seed*1.713;
 return .98+.07*Math.sin(7.3*t+p)+.05*Math.sin(12.9*t+2.1*p)+.03*Math.sin(23.7*t+3.3*p)
}
// Light travel direction (from sky into the building), colour and strength for a time of day.
function atmoLight(time,hour){
 const toward=[time.dir[0],-time.dir[1],time.dir[2]],l=Math.hypot(...toward);
 return {
  travel:toward.map(v=>-v/l),
  color:[(time.sun>>16)&255,(time.sun>>8)&255,time.sun&255],
  strength:[1,.85,.22][hour]??1
 }
}
// Window sources. env: {portals, church, naveBays, floorHas(f,x,y)}.
function atmoSources(env){
 const out=[];
 for(const p of env.portals||[]){
  if(p[2]!=='window')continue;
  const [,f,,t,x,y,w,d,s,,c]=p,a=t?[x+d/2,y]:[x,y+d/2],b=t?[x+d/2,y+w]:[x+w,y+d/2];
  const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  const sides=(t?[[1,0],[-1,0]]:[[0,1],[0,-1]]).filter(n=>!env.floorHas||env.floorHas(f,Math.floor(mid[0]+n[0]*(d/2+1.2)),Math.floor(mid[1]+n[1]*(d/2+1.2))));
  if(sides.length!==1)continue;
  out.push({f,a,b,z1:6.6*f+s,z2:6.6*f+c,n:sides[0],z0:6.6*f,label:'finestra '+p[0]})
 }
 if(env.church){
  const bays=env.naveBays;
  for(let i=0;i<bays.length-1;i++){
   const yc=(bays[i]+bays[i+1])/2;
   for(const [x,n] of [[128,[1,0]],[144,[-1,0]]])out.push({f:0,a:[x,yc-.8],b:[x,yc+.8],z1:1.6,z2:7.2,n,z0:0,label:'navata laterale'})
  }
  for(const [y,n] of [[bays[0],[0,1]],[bays.at(-1),[0,-1]]])
   for(const i of [-1,0,1]){
    const xc=136+1.68*i;
    out.push({f:0,a:[xc-.68,y],b:[xc+.68,y],z1:5.5,z2:i?8.2:9.2,n,z0:0,label:'vetrata di testata'})
   }
 }
 return out
}
// Prism of light behind each window that the sun (or moon) shines through.
function atmoBeams(sources,light,env={},maxLength=18){
 const [lx,ly,lz]=light.travel,horizontal=Math.hypot(lx,ly),beams=[];
 if(lz>-.05)return beams;
 for(const s of sources){
  const facing=lx*s.n[0]+ly*s.n[1];
  if(facing<.12)continue;
  const near=[[s.a,s.z1],[s.b,s.z1],[s.b,s.z2],[s.a,s.z2]].map(([p,z])=>[p[0],p[1],z]);
  const far=near.map(p=>{
   const k=Math.min((p[2]-s.z0)/-lz,maxLength/(horizontal||1e-9));
   return [p[0]+lx*k,p[1]+ly*k,p[2]+lz*k]
  });
  const cx=far.reduce((q,p)=>q+p[0],0)/4,cy=far.reduce((q,p)=>q+p[1],0)/4;
  if(env.floorHas&&!env.floorHas(s.f,Math.floor(cx),Math.floor(cy)))continue;
  beams.push({f:s.f,near,far,strength:light.strength*Math.min(1,facing*1.4),color:light.color,label:s.label})
 }
 return beams
}
function atmoBilinear(q,s,v){
 return [0,1,2].map(i=>(1-s)*(1-v)*q[0][i]+s*(1-v)*q[1][i]+s*v*q[2][i]+(1-s)*v*q[3][i])
}
// Dust motes drifting through one beam. Each mote returns [x,y,z,alpha].
function atmoDust(beam,count,time,seed=1){
 const out=[],rnd=atmoRandom(seed*7919+Math.round(beam.near[0][0]*13+beam.near[0][1]*29));
 for(let i=0;i<count;i++){
  const s=rnd(),v=rnd(),t0=rnd(),speed=.012+.03*rnd(),phase=rnd()*6.283;
  const tau=(t0+time*speed)%1,ss=Math.min(1,Math.max(0,s+.05*Math.sin(.6*time+phase))),vv=Math.min(1,Math.max(0,v+.05*Math.sin(.45*time+2*phase)));
  const A=atmoBilinear(beam.near,ss,vv),B=atmoBilinear(beam.far,ss,vv);
  out.push([A[0]+(B[0]-A[0])*tau,A[1]+(B[1]-A[1])*tau,A[2]+(B[2]-A[2])*tau,(.35+.65*(.5+.5*Math.sin(1.9*time+6*phase)))*Math.pow(Math.sin(Math.PI*tau),.7)])
 }
 return out
}
function atmoFloorHas(f,x,y){
 if(!atmosphere.floorSets)atmosphere.floorSets=spatial.floors.map(list=>new Set(list.map(([i,j])=>256*j+i)));
 return atmosphere.floorSets[f]?.has(256*y+x)||false
}
// Beams for the current time of day, cached until the hour or the church layer changes.
function atmoCurrentBeams(hour,floor){
 const church=typeof showChurch!=='undefined'&&showChurch,key=hour+'/'+church;
 if(atmosphere.key!==key){
  const env={portals:spatial.portals,church,naveBays,floorHas:atmoFloorHas};
  atmosphere.all=atmoBeams(atmoSources(env),atmoLight(timesOfDay[hour],hour),env);
  atmosphere.key=key
 }
 return atmosphere.all.filter(b=>b.f===floor)
}
function atmoActive(){return atmosphere.enabled&&(atmosphere.shafts||atmosphere.dust||atmosphere.flames||atmosphere.haze>0)}
// Called at the start of each first-person paint.
function atmoTick(){
 atmosphere.time=atmosphere.animate?performance.now()/1000:0;
 atmosphere.gain=atmosphere.enabled&&atmosphere.flames?.5*(atmoFlicker(atmosphere.time,3)+atmoFlicker(atmosphere.time,8)):1
}
// Animated frames are throttled and stop on their own when drawing is too expensive.
function atmoSchedule(){
 if(atmosphere.timer||!tour.open||!atmosphere.enabled||!atmosphere.animate||document.hidden||landscape.outdoor)return;
 if(!(atmosphere.shafts||atmosphere.dust||atmosphere.flames))return;
 atmosphere.timer=setTimeout(()=>{
  atmosphere.timer=0;
  if(!tour.open)return;
  if(!tour.raf&&!tour.drag){
   const start=performance.now();tourPaint();atmosphere.cost=performance.now()-start;
   if(atmosphere.cost>900){atmosphere.animate=false;$('#atmoAnimate').checked=false;return}
  }
  atmoSchedule()
 },Math.max(100,atmosphere.cost*1.5));
 // Node (tests) returns an object with unref(): an animation timer must never keep a process alive.
 if(typeof atmosphere.timer==='object')atmosphere.timer.unref?.()
}
function atmoChange(){
 const on=id=>$(id).checked;
 Object.assign(atmosphere,{enabled:on('#atmoOn'),shafts:on('#atmoShafts'),dust:on('#atmoDust'),flames:on('#atmoFlames'),animate:on('#atmoAnimate'),haze:Number($('#atmoHaze').value)/100});
 clearTimeout(atmosphere.timer);atmosphere.timer=0;
 if(tour.open)tourPaint()
}
// ---------------------------------------------------------------- Canvas renderer
// Rasterised on top of the finished colour and depth buffers. Depth holds 1/d (larger = nearer).
function atmoHaze(pix,depth,W,H,eye){
 const amount=atmosphere.haze;if(amount<=0)return;
 const air=atmoAir[eye.hour].map(v=>v*(eye.outdoor?1:.62)),k=(eye.outdoor?.002:.02)*amount*2.2;
 for(let i=0,n=W*H;i<n;i++){
  const D=depth[i];if(D<=0)continue;
  const m=1-Math.exp(-k/D),j=4*i;
  pix[j]+=(air[0]-pix[j])*m;pix[j+1]+=(air[1]-pix[j+1])*m;pix[j+2]+=(air[2]-pix[j+2])*m
 }
}
function atmoTriangle(pix,depth,W,H,a,b,c,color,gain){
 const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],det=dx*ey-dy*ex;
 if(Math.abs(det)<.001)return;
 const left=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),right=Math.min(W-1,Math.ceil(Math.max(a[0],b[0],c[0])));
 const top=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),bottom=Math.min(H-1,Math.ceil(Math.max(a[1],b[1],c[1])));
 for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
  const B=((i-a[0])*ey-(j-a[1])*ex)/det,C=((j-a[1])*dx-(i-a[0])*dy)/det,A=1-B-C;
  if(A<-1e-5||B<-1e-5||C<-1e-5)continue;
  const k=j*W+i,D=A*a[2]+B*b[2]+C*c[2];
  if(D<depth[k])continue;
  const w=(A*a[3]+B*b[3]+C*c[3])/D*gain,p=4*k;
  pix[p]=Math.min(255,pix[p]+color[0]*w);pix[p+1]=Math.min(255,pix[p+1]+color[1]*w);pix[p+2]=Math.min(255,pix[p+2]+color[2]*w)
 }
}
// Clip a camera-space polygon [x,y,d,attr] to d >= near, then project to the screen.
function atmoScreen(poly,W,H,scale,near=.075){
 const clip=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length];
  if(a[2]>=near)clip.push(a);
  if((a[2]>=near)!==(b[2]>=near)){const t=(near-a[2])/(b[2]-a[2]);clip.push(a.map((v,j)=>v+(b[j]-v)*t))}
 }
 return clip.map(([x,y,d,w])=>[W/2+x*scale/d,H/2-y*scale/d,1/d,w/d])
}
function atmoBeamsCanvas(pix,depth,W,H,eye,project,scale,beams){
 for(const beam of beams){
  if(Math.hypot(beam.near[0][0]-eye.x,beam.near[0][1]-eye.y)>44)continue;
  const near=beam.near.map(p=>project(p)),far=beam.far.map(p=>project(p));
  const V=(p,w)=>[p[0],p[1],p[2],w];
  for(let i=0;i<4;i++){
   const j=(i+1)%4;
   for(const tri of [[V(near[i],1),V(near[j],1),V(far[j],.3)],[V(near[i],1),V(far[j],.3),V(far[i],.3)]]){
    const poly=atmoScreen(tri,W,H,scale);
    for(let k=2;k<poly.length;k++)atmoTriangle(pix,depth,W,H,poly[0],poly[k-1],poly[k],beam.color,.085*beam.strength)
   }
  }
 }
}
function atmoDustCanvas(pix,depth,W,H,eye,project,scale,beams){
 const count=Math.round(70*Math.min(1,beams.length?1:0));
 for(const beam of beams){
  if(Math.hypot(beam.near[0][0]-eye.x,beam.near[0][1]-eye.y)>40)continue;
  for(const [x,y,z,alpha] of atmoDust(beam,count,atmosphere.time)){
   const [u,v,d]=project([x,y,z]);if(d<.3)continue;
   const sx=Math.round(W/2+u*scale/d),sy=Math.round(H/2-v*scale/d);
   if(sx<1||sy<1||sx>=W-1||sy>=H-1||1/d<depth[sy*W+sx])continue;
   const r=Math.max(.5,Math.min(2.2,scale*.011/d)),a=alpha*beam.strength*.85;
   for(let j=Math.floor(sy-r);j<=Math.ceil(sy+r);j++)for(let i=Math.floor(sx-r);i<=Math.ceil(sx+r);i++){
    if((i-sx)**2+(j-sy)**2>r*r+.3)continue;
    const p=4*(j*W+i);
    pix[p]=Math.min(255,pix[p]+255*a);pix[p+1]=Math.min(255,pix[p+1]+236*a);pix[p+2]=Math.min(255,pix[p+2]+205*a)
   }
  }
 }
}
function atmoFlamesCanvas(pix,depth,W,H,eye,project,scale){
 const lamps=eye.lamps.filter(l=>Math.hypot(l[0]-eye.x,l[1]-eye.y)<30).slice(0,16);
 lamps.forEach((lamp,n)=>{
  const [u,v,d]=project([lamp[0],lamp[1],lamp[2]+1.38]);
  if(d<.3)return;
  const sx=W/2+u*scale/d,sy=H/2-v*scale/d,k=Math.round(sy)*W+Math.round(sx);
  if(sx<0||sy<0||sx>=W||sy>=H||1/d<depth[k])return;
  const flick=atmosphere.flames?atmoFlicker(atmosphere.time,n+1):1,R=Math.max(3,Math.min(140,scale*.34/d*flick)),tilt=atmosphere.flames?.05*R*Math.sin(atmosphere.time*9+n):0;
  for(let j=Math.max(0,Math.floor(sy-R));j<=Math.min(H-1,Math.ceil(sy+R));j++)for(let i=Math.max(0,Math.floor(sx-R));i<=Math.min(W-1,Math.ceil(sx+R));i++){
   const q=((i-sx-tilt*(sy-j)/R)**2+(j-sy)**2)/(R*R);
   if(q>=1)continue;
   const w=(1-q)*(1-q)*.5*flick,core=Math.max(0,1-q*60)*.9,p=4*(j*W+i);
   if(1/d<depth[j*W+i]&&q>.02)continue;
   pix[p]=Math.min(255,pix[p]+255*(w*.9+core));pix[p+1]=Math.min(255,pix[p+1]+170*(w*.8)+235*core);pix[p+2]=Math.min(255,pix[p+2]+70*w*.6+140*core)
  }
 })
}
function atmoCanvas(pix,depth,W,H,eye,project,scale){
 if(!atmosphere.enabled)return;
 atmoHaze(pix,depth,W,H,eye);
 if(eye.outdoor)return;
 const beams=atmosphere.shafts||atmosphere.dust?atmoCurrentBeams(eye.hour,eye.floor):[];
 if(atmosphere.shafts)atmoBeamsCanvas(pix,depth,W,H,eye,project,scale,beams);
 if(atmosphere.dust)atmoDustCanvas(pix,depth,W,H,eye,project,scale,beams);
 if(atmosphere.flames)atmoFlamesCanvas(pix,depth,W,H,eye,project,scale)
}
// ---------------------------------------------------------------- Three.js renderer
function atmosphereRig(T,scene){
 const root=new T.Group(),MAX=600;root.visible=false;let attached=false;
 const shafts=new T.Group();root.add(shafts);
 const dustPositions=new Float32Array(3*MAX),dustGeometry=new T.BufferGeometry();
 dustGeometry.setAttribute('position',new T.BufferAttribute(dustPositions,3));dustGeometry.setDrawRange(0,0);
 const dust=new T.Points(dustGeometry,new T.PointsMaterial({color:0xfff0d2,size:.05,sizeAttenuation:true,transparent:true,opacity:.75,blending:T.AdditiveBlending,depthWrite:false}));
 dust.frustumCulled=false;root.add(dust);
 // Original procedural glow texture, drawn at run time on first first-person use.
 let glow=null;const sprites=[];
 function ensureGlow(){
  if(glow)return;
  const c=document.createElement('canvas');c.width=c.height=64;
  const g=c.getContext('2d'),grad=g.createRadialGradient(32,32,0,32,32,32);
  grad.addColorStop(0,'rgba(255,238,190,1)');grad.addColorStop(.2,'rgba(255,170,80,.55)');grad.addColorStop(1,'rgba(255,120,30,0)');
  g.fillStyle=grad;g.fillRect(0,0,64,64);
  glow=new T.CanvasTexture(c);
  for(let i=0;i<12;i++){
   const sprite=new T.Sprite(new T.SpriteMaterial({map:glow,blending:T.AdditiveBlending,depthWrite:false,transparent:true}));
   sprite.visible=false;root.add(sprite);sprites.push(sprite)
  }
 }
 let key='';
 function build(beams){
  for(const m of shafts.children.slice()){shafts.remove(m);m.geometry.dispose();m.material.dispose()}
  for(const b of beams){
   const pos=[],col=[],V=(p,w)=>{pos.push(p[0],-p[1],p[2]);col.push(b.color[0]/255*w,b.color[1]/255*w,b.color[2]/255*w)};
   for(let i=0;i<4;i++){
    const j=(i+1)%4;
    V(b.near[i],1);V(b.near[j],1);V(b.far[j],.3);V(b.near[i],1);V(b.far[j],.3);V(b.far[i],.3)
   }
   const geometry=new T.BufferGeometry();
   geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));geometry.setAttribute('color',new T.Float32BufferAttribute(col,3));
   shafts.add(new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.2*b.strength,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide})))
  }
 }
 function update(eye){
  if(!atmosphere.enabled||eye.outdoor){root.visible=false;return false}
  if(!attached){scene.add(root);attached=true}
  ensureGlow();
  root.visible=true;
  const beams=atmosphere.shafts||atmosphere.dust?atmoCurrentBeams(eye.hour,eye.floor):[],k=atmosphere.key+'/'+eye.floor;
  if(k!==key){key=k;build(beams)}
  shafts.visible=atmosphere.shafts;
  let n=0;
  if(atmosphere.dust)for(const b of beams){
   if(Math.hypot(b.near[0][0]-eye.x,b.near[0][1]-eye.y)>40)continue;
   for(const [x,y,z] of atmoDust(b,Math.min(70,Math.floor((MAX-n)/Math.max(1,beams.length))||0),atmosphere.time)){
    if(n>=MAX)break;
    dustPositions.set([x,-y,z],3*n++)
   }
  }
  dustGeometry.setDrawRange(0,n);dustGeometry.attributes.position.needsUpdate=true;
  const lamps=atmosphere.flames?eye.lamps.filter(l=>Math.hypot(l[0]-eye.x,l[1]-eye.y)<30).slice(0,12):[];
  sprites.forEach((s,i)=>{
   const l=lamps[i];s.visible=!!l;
   if(!l)return;
   const f=atmoFlicker(atmosphere.time,i+1);
   s.position.set(l[0],-l[1],l[2]+1.38);s.scale.setScalar(.95*f);s.material.opacity=.55*f
  });
  return true
 }
 return {update,dispose(){if(attached)scene.remove(root);build([]);dustGeometry.dispose();dust.material.dispose();glow?.dispose();for(const s of sprites)s.material.dispose()}}
}
if(typeof module!=='undefined')module.exports={atmosphere,atmoFlicker,atmoLight,atmoSources,atmoBeams,atmoDust,atmoBilinear,atmoRandom};

// Periodic colour, micro-occlusion, roughness and height, generated locally.
const surfacesByColor=new Map();
for(const [kind,colors] of Object.entries({
 masonry:'b06c48 a4563c a45840 c2ab8b b38b63 86533c',
 limestone:'dfc8a4 ba9877 d7b995 ac8e6e b39471 c4a583 ccb18e c8ac89 ad8a68 e3b57f d7b688 efd5a2 f6d79e dfb47b c08051 ecd5a4 cfaa78 eccb93 dcb584 ebc697 f2d5a1 b58a54 e8c694 c99b66 dab17e ffdfa4 edd09b e4bc83 d1a878 deb581 a87852 a77553 bd9565 99704c e3b57f cda77f edc891 c9a783 d6b38d f6d69d dfae72 f5ce90 c8965c',
 oak:'925831 66381f bb824d 765035 543521 8d5130 a9693b 945733 6c4a26 a87449 b47b50 c69262 815234 78452f 583323',
 iron:'373433 434047 514841 352e2b',
 clay:'934d38 d8c6a9 bd8660 bc6a42',
 flagstone:'509497 8bbfb0 95b7d2 51757b'
}))for(const key of colors.split(' '))surfacesByColor.set(key,kind);
const historicPalette={
 masonry:[164,137,107],limestone:[213,185,143],oak:[138,83,44],
 iron:[105,99,90],clay:[160,102,72],flagstone:[133,132,117],
 // Landscape kinds: weathered roof tile, living ground and foliage, all procedural.
 roof:[132,82,62],ground:[100,102,76],foliage:[70,88,62]
};
function patina(kind,N){
 const tile=new Uint8Array(N*N*4),relief=new Uint8Array(tile.length);
 const hash=(x,y)=>{let h=Math.imul(x,1597334677)^Math.imul(y,3812015801);h=Math.imul(h^(h>>>16),2246822519);return ((h^(h>>>13))>>>0)/4294967296};
 const mix=(a,b,t)=>a+(b-a)*t;
 function noise(u,v,n,m=n){
  let x=u*n,y=v*m,i=Math.floor(x),j=Math.floor(y);
  x-=i;y-=j;x*=x*(3-2*x);y*=y*(3-2*y);
  const a=i%n,b=j%m,c=(i+1)%n,d=(j+1)%m;
  return mix(mix(hash(a,b),hash(c,b),x),mix(hash(a,d),hash(c,d),x),y)
 }
 const rgb=historicPalette[kind],clamp=x=>Math.max(0,Math.min(255,Math.round(x)));
 const grid=kind==='masonry'?[4,7]:kind==='clay'?[6,6]:kind==='flagstone'?[4,4]:kind==='roof'?[9,7]:null;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const u=x/N,v=y/N,i=4*(y*N+x);
  const fine=hash(x,y)-.5,fog=noise(u,v,8)-.5,grain=noise(u,v,64)-.5;
  let tone=1+.15*fog+.105*grain+.052*fine,bump=.62+.07*grain+.04*fine,ao=1,rough=.84+.1*grain;
  if(grid){
   const [cols,rows]=grid;
   const V=v*rows+.04*noise(u,v,13),j=Math.floor(V);
   const U=u*cols+(kind!=='clay'?hash(64,j%rows)*.8:0)+.035*noise(u,v,17),k=Math.floor(U);
   const gap=Math.min(U-k,1-U+k,V-j,1-V+j);
   const rim=Math.max(0,Math.min(1,(gap-.002)*39)),cell=hash(k%cols+20,j%rows+1);
   tone=mix(.946+.04*fine+.09*fog,tone+.082*(cell-.5),rim);
   bump=mix(.56,bump+.028*cell,rim);ao=.956+.044*rim;rough+=.07*(1-rim)
  }else if(kind==='oak'){
   const vein=noise(u,v,18,3),ring=Math.sin(6.283185*(u*46+vein*2+noise(u,v,7,2)));
   tone+=.28*(vein-.5)+.095*ring+.15*(noise(u,v,160,6)-.5);
   bump+=.05*ring;rough=.62+.09*ring
  }else if(kind==='iron'){
   rough=.4+.25*grain+.18*fog;tone+=.3*grain+.24*fine
  }else if(kind==='ground'){
   // Leaf litter, moss and damp soil in broad blotches over a fine grain: no tile rhythm.
   const litter=noise(u,v,5)-.5,moss=noise(u,v,11)-.5;
   tone+=.26*litter+.18*moss+.07*grain;bump+=.05*grain+.04*litter;rough=.95
  }else if(kind==='foliage'){
   // Clustered leaf masses: bright crowns, deep shadow between them.
   const clump=noise(u,v,14)-.5,leaf=noise(u,v,72)-.5;
   tone+=.62*clump+.3*leaf+.18*fine;bump+=.16*clump;ao=.72+.28*Math.max(0,clump*2+.5);rough=.9
  }
  for(let c=0;c<3;c++)tile[i+c]=clamp(rgb[c]*tone);
  tile[i+3]=255;relief[i]=clamp(ao*255);relief[i+1]=clamp(rough*255);relief[i+2]=clamp(bump*255);relief[i+3]=255
 }
 return {tile,relief,N}
}
function historicUV(kind,X,Y,Z){
 const s=kind==='masonry'?5:kind==='oak'?2:kind==='limestone'?2.4:kind==='roof'?3.2:kind==='ground'?7:kind==='foliage'?2.6:4;
 return Math.abs(Z)>=Math.max(Math.abs(X),Math.abs(Y))?p=>[p[0]/s,p[1]/s]:
 Math.abs(X)>Math.abs(Y)?p=>[p[1]/s,-p[2]/s]:p=>[p[0]/s,-p[2]/s]
}
const timesOfDay=[
 {name:'Mattino',sun:0xffe6c6,power:3.1,sky:0xc9e0ff,fill:1.55,dir:[-.58,-.8,.74],fire:.12,bg:0x293d45},
 {name:'Vespro',sun:0xffae68,power:2.55,sky:0xb8c9f3,fill:.93,dir:[.88,-.65,.32],fire:1,bg:0x352e38},
 {name:'Notte',sun:0x9bbfff,power:.57,sky:0x95b5ff,fill:.43,dir:[.4,-.78,.85],fire:1.55,bg:0x101928}
];
function hearths(){
 const area=$('#extent').selectedIndex;
 if(area>=5&&area<=13)return [];
 if(area===24){
  const [,f,k,t,x,y,w,d,s,l]=spatial.portals[$('#openingId').selectedIndex];
  return [[x+(t?d+.46:.16),y+(t?.16:d+.46),6.6*f+s+1.48,1]]
 }
 if(area===23){
  const [f,t,x,y,w,d,g]=spatial.ceilings[$('#bay').selectedIndex];
  return [[.5,d*.75],[w-.5,d*.3]].map(([u,v])=>[x+(t?v:u),y+(t?u:v),6.6*f+g,0])
 }
 if(area>=14&&area<=20){
  const p=doorLines()[area-14];return [[p.x+1.3,p.y+1.3,p.z,0]]
 }
 if(area===21||area===22&&$('#uLevel').selectedIndex===0)return [];
 const floors=area===22?[0,1,2].slice(0,4-$('#uLevel').selectedIndex):area>=2&&area<=4?[area-2]:[0,1,2];
 const list=[];
 for(const [f,t,x,y,w,d,g] of spatial.ceilings){
  if(!floors.includes(f))continue;
  const X=x+(t?d*.5:.45),Y=y+(t?.45:d*.5),Z=g+f*(6.6+(area===0?Number($('#spacing').value):0));
  list.push([X,Y,Z,0])
 }

 return list
}
function medievalMaps(T,kind,N){
 const {tile,relief}=patina(kind,N);
 function tex(pixels,srgb=false){
  const t=new T.DataTexture(pixels,N,N);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
  if(srgb)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t
 }
 const heights=new Uint8Array(N*N);
 for(let i=0;i<heights.length;i++)heights[i]=relief[4*i+2];
 const bump=tex(heights);bump.format=T.RedFormat;bump.unpackAlignment=1;
 return {color:tex(tile,true),orm:tex(relief),bump}
}
function lightRig(T,scene,limit){
 const root=new T.Group();scene.add(root);
 const lamps=[];
 function add(mesh,x,y,z){
  mesh.position.set(x,-y,z);root.add(mesh);return mesh
 }
 for(let i=0;i<limit;i++){
  const flame=add(new T.Mesh(new T.SphereGeometry(.068,8,6),new T.MeshBasicMaterial({color:0xffdc83})),0,0,0);
  flame.scale.z=2;
  const stem=add(new T.Mesh(new T.CylinderGeometry(.065,.09,1,8),new T.MeshStandardMaterial({color:0xb9915d})),0,0,0);
  stem.rotation.x=Math.PI/2;
  const foot=add(new T.Mesh(new T.CylinderGeometry(.12,.22,.14,8),new T.MeshStandardMaterial({color:0x594337,metalness:.45,roughness:.5})),0,0,0);
  foot.rotation.x=Math.PI/2;
  const bracket=add(new T.Mesh(new T.BoxGeometry(1,1,.09),new T.MeshStandardMaterial({color:0x49392a,metalness:.5})),0,0,0);
  lamps.push({flame,stem,foot,bracket,light:add(new T.PointLight(0xff9c42,0,9,2),0,0,0)})
 }
 function place(time,eye){
  const list=eye?eye.lamps:candlePositions(limit);
  for(let i=0;i<limit;i++){
   const {flame,stem,foot,bracket,light}=lamps[i],p=list[i];
   flame.visible=stem.visible=foot.visible=!!p&&!(eye&&interiorLight.enabled);
   bracket.visible=!!p?.[3];light.intensity=0;
   if(!p)continue;
   const [x,y,z,torch]=p,h=torch?.72:1.13;
   if(torch){
    const t=spatial.portals[$('#openingId').selectedIndex][3];
    bracket.scale.set(t?.5:.11,t?.11:.5,1);
    bracket.position.set(x-(t?.23:0),-y+(t?0:.23),z+.06)
   }
   stem.scale.y=h;stem.position.set(x,-y,z+h/2);foot.position.set(x,-y,z+.065);
   flame.position.set(x,-y,z+h+.1);light.position.set(x,-y,z+h+.27);
   light.intensity=eye&&interiorLight.enabled?0:(torch?5.8:8.2)*time.fire
  }
 }
 return {place,root,dispose(){scene.remove(root);for(const obj of root.children)if(obj.isMesh){obj.geometry.dispose();obj.material.dispose()}}}
}
// The 2D preview samples the same albedo. Its lighting is evaluated in camera space.
let medievalPreview=false;
const canvasTiles=new Map();
function canvasFinish(kind){
 if(canvasTiles.has(kind))return canvasTiles.get(kind);
 const {tile,relief}=patina(kind,256),pixels=new Uint32Array(65536);
 let R=0,G=0,B=0;
 for(let i=0;i<65536;i++){
  const p=i*4,shade=relief[p]/255*(1+(relief[p+2]-relief[((i+255)&65535)*4+2])*.0016);
  const a=Math.min(255,tile[p]*shade)|0,b=Math.min(255,tile[p+1]*shade)|0,c=Math.min(255,tile[p+2]*shade)|0;
  R+=a;G+=b;B+=c;pixels[i]=a<<16|b<<8|c
 }
 const result={pixels,avg:(R>>16)<<16|(G>>16)<<8|(B>>16)};
 canvasTiles.set(kind,result);return result
}
function previewMedieval(){
 selectEngine(false);medievalPreview=true;engineLabel();render()
}
function candlePositions(limit){
 const area=$('#extent').selectedIndex;
 return hearths().sort((p,q)=>Math.hypot(p[0]-cx,p[1]-cy,p[2]-cz)-Math.hypot(q[0]-cx,q[1]-cy,q[2]-cz)).slice(0,limit)
}
function previewLights(project){
 const lamps=candlePositions(3),faces=[];
 const saved=tris;tris=faces;
 try{
  for(const [x,y,z,torch] of lamps){
   const h=z+(torch?.72:1.13);
   if(torch){
    const t=spatial.portals[$('#openingId').selectedIndex][3];
    box(x-(t?.47:.05),y-(t?.05:.47),z+.02,x+.05,y+.05,z+.11,'564034')
   }
   box(x-.075,y-.075,z,x+.075,y+.075,h,'bb8847');
   box(x-.15,y-.15,z,x+.15,y+.15,z+.13,'564034');
   for(let i=0;i<6;i++){
    const circle=j=>[x+.085*Math.cos(j*Math.PI/3),y+.085*Math.sin(j*Math.PI/3),h+.04];
    faces.push(['Light','ffef98',circle(i),circle(i+1),[x+.035,y,h+.29]])
   }
  }
 }finally{tris=saved}
 return {faces,lights:lamps.map(([x,y,z,t])=>project([x,y,z+(t?.99:1.4)]))}
}


// Fixed world coordinates keep marks stationary when orbiting and walking.
const roomFinish={value:1};
function setFinishes(on){
 roomFinish.value=Number(on);
 for(const id of ['#modelFinish','#walkFinish'])$(id).checked=on;
 if(tour.open)tourPaint();else render()
}
const aging={amount:{value:.68},field:null,grain:null};
function changeAge(v){
 aging.amount.value=Number(v);
 for(const id of ['#finishAge','#visitAge'])$(id).value=String(v);
 if(tour.open)tourPaint();else render()
}
// Nearest combustion source in each cell. Store sub-cell offsets and local elevation.
// Marks stay in place when illumination or the time of day changes.
function depositField(){
 const out=new Uint8Array(256*768*4),dist=new Float32Array(256*768).fill(100);
 function mark(f,x,y,z,w=1){
  for(let i=Math.floor(x)-3;i<=x+3;i++)for(let j=Math.floor(y)-3;j<=y+3;j++){
   const k=lightIndex(f,i,j),u=x-i-.5,v=y-j-.5,d=(u*u+v*v)/(w*w);
   if(d>=dist[k]||d>6)continue;
   dist[k]=d;
   out.set([Math.round(128+u*32),Math.round(128+v*32),Math.round(16*z),Math.round(96*w)],4*k)
  }
 }
 for(const [x,y,z,,f] of interiorLight.lamps)mark(f,x,y,z-6.6*f+1.38);
 if(furnished)for(const [f,,kind,x,y,h,dx,dy] of furnishingPlan){
  if(kind==='desk')mark(f,x-1.12*dy-.12*dx,y+1.12*dx-.12*dy,h+1.61);
  if(kind==='shelf')mark(f,x+.1*dx,y+.1*dy,h+2.94)
 }
 if(showMeals){
  for(const x of tables)for(const y of rows)mark(0,x,y,3);
  for(const x of [151.55,152.5,153.45])mark(0,x,32.55,1.82,1.85)
 }
 if(showChurch)for(const x of [134.5,137.5])mark(0,x,63.66,4.35);
 return out
}
function deposits(){
 const key=Number(furnished)+2*Number(showMeals)+4*Number(showChurch);
 if(aging.key!==key){
  if(!interiorLight.lamps.length)lightGrid();
  aging.soot=depositField();aging.key=key
 }
 return aging.soot
}
function sootAt(k,x,y,z,n,m){
 const data=aging.soot,w=data[k+3]/96;
 if(!w)return 0;
 const rise=z-data[k+2]/16;
 if(rise<0||rise>5)return 0;
 const u=x-Math.floor(x)-.5-(data[k]-128)/32+.21*(m-.5);
 const v=y-Math.floor(y)-.5-(data[k+1]-128)/32+.15*(n-.5);
 const radius=w*(.32+.25*rise);
 return Math.max(0,1-(u*u+v*v)/(radius*radius))*Math.min(1,rise*2,5-rise)*(.8+.4*n)
}

function ageFields(){
 deposits();
 if(aging.field)return aging;
 const packed=atob(spatial.wear),field=new Uint8Array(256*768*4);
 let k=0;
 for(let i=0;i<packed.length;i+=5){
  const n=packed.charCodeAt(i)+1;
  for(let j=0;j<n;j++){
   field[k++]=packed.charCodeAt(i+1);field[k++]=packed.charCodeAt(i+2);
   field[k++]=packed.charCodeAt(i+3);field[k++]=packed.charCodeAt(i+4)
  }
 }
 if(k!==field.length)throw Error('Wear grid');
 const grain=new Uint8Array(512*512*4),noise=new Float32Array(512*512);
 let seed=8734389;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(const n of [4,8,16,32,64,128,256]){
  const h=Float32Array.from({length:n*n},rand);
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
   const X=x*n/512,Y=y*n/512,i=X|0,j=Y|0,a=(i+1)%n,b=(j+1)%n;
   let u=X-i,v=Y-j;u*=u*(3-2*u);v*=v*(3-2*v);
   noise[y*512+x]+=((1-v)*(h[j*n+i]*(1-u)+h[j*n+a]*u)+v*(h[b*n+i]*(1-u)+h[b*n+a]*u)-.5)*Math.pow(4/n,.51)
  }
 }
 for(let i=0;i<noise.length;i++){
  grain[4*i]=Math.min(255,Math.max(0,128+171*noise[i]+22*(rand()-.5)));
  grain[4*i+1]=Math.min(255,Math.max(0,128+160*noise[(i*3+2317)%noise.length]));
  grain[4*i+2]=rand()*255;grain[4*i+3]=255
 }
 aging.field=field;aging.grain=grain;return aging
}
function ageLayer(label){
 const m=/^(?:Level|Walk envelope|Interior hypothesis|Cover|Light) ([012])$/.exec(label);
 return m?Number(m[1]):0
}
function ageSurface(kind,X,Y,Z){
 if(kind==='masonry'&&Math.abs(Z)<Math.max(Math.abs(X),Math.abs(Y)))return Math.abs(X)>Math.abs(Y)?6:1;
 if((kind==='flagstone'||kind==='clay')&&Math.abs(Z)>Math.max(Math.abs(X),Math.abs(Y)))return 2;
 return kind==='iron'?3:kind==='oak'?4:kind==='limestone'?7:kind==='flagstone'?8:kind?5:0
}
function agedColor(rgb,type,f,x,y,z){
 const amount=aging.amount.value;
 if(!type||(!amount&&!roomFinish.value))return rgb;
 const {field,grain}=aging;
 const k=4*((Math.floor(x)&255)+256*(Math.floor(y)&255)+65536*f);
 const u=type===1?x+.67*y:type===6?y+.67*x:type>=7&&roomFinish.value?x+.77*y:x;
 const v=type===1?z+.43*y:type===6?z+.43*x:type>=7&&roomFinish.value?z+.53*y:y+.73*z;
 const a=4*((Math.floor(u*32)&511)+512*(Math.floor(v*32)&511));
 const n=grain[a]/255,m=grain[a+1]/255,dust=grain[a+2]/255-.5;
 let R=rgb>>16,G=(rgb>>8)&255,B=rgb&255;
 if(roomFinish.value){
  const zone=field[k+3],traffic=type===2?lightSample(field,f,x,y,1):0;
  let mix=0,L=0,A=0,C=0;
  if(type===1||type===6){
   const plaster=zone===2||zone===3||zone===4;
   const band=Math.min(1,Math.max(0,(z-.6*field[k]-.34+.55*(m-.5))*1.6));
   mix=plaster?.22+.68*band:zone===1?.36:zone===5?.49:.27;
   L=(plaster?210:zone===5?142:172)+49*(n-.5)+13*dust;
   A=L-(zone===4?10:17);C=A-(zone===1?10:24)
  }else if(type===2){
   mix=.30+.35*traffic;
   L=(zone===1?143:zone===5?131:zone===3?181:zone===2?166:156)+25*traffic+32*(m-.5);
   A=L-(zone===2?35:zone===1?3:12);C=A-(zone===1?9:19)
  }else if(type===4){
   const fiber=Math.sin(58*(x+.83*y)+4*n+2*m);
   mix=.42;L=(zone===5?98:129)+18*fiber+42*(m-.5);A=L*.64;C=L*.39
  }else if(type===8){
   mix=zone===4?.77:zone===5?.51:.38;
   L=(zone===4?194:zone===5?124:155)+52*(n-.5)+12*dust;A=L-12;C=A-19
  }else if(type===7){
   mix=.45;L=(zone===1?181:207)+57*(n-.5)+16*dust;A=L-17;C=A-25
  }
  R+=(L-R)*mix;G+=(A-G)*mix;B+=(C-B)*mix
 }
 const heat=f===0&&showMeals?Math.max(0,1-((x-152.5)**2+(y-32.5)**2)/10):0;
 const tint=1+.29*(n-.5)+.055*dust;
 let r=R*tint,g=G*tint,b=B*tint;
 if(type===1||type===6){
  const base=z-.6*field[k],wet=(1-heat)*Math.min(1,Math.max(0,(.58+1.33*m-base)*.92));
  const lime=Math.min(1,Math.max(0,(n+.15*m-.53-.24*wet)*7))*.78;
  r=(r+(211+15*dust-r)*lime)*(1-.41*wet);
  g=(g+(191+14*dust-g)*lime)*(1-.33*wet);
  b=(b+(155+12*dust-b)*lime)*(1-.39*wet);
 }else if(type===2){
  const wear=roomFinish.value?lightSample(field,f,x,y,1):field[k+1]/255*field[k+2]/255;
  const polish=wear*(.55+.45*m);
  r=r*(.9+.16*polish)+20*polish;g=g*(.9+.16*polish)+22*polish;b=b*(.89+.15*polish)+19*polish
 }else if(type===3){
  const rust=Math.max(0,(n-.59)*1.6);r+=68*rust;g+=7*rust;b*=1-.56*rust
 }else if(type===4){
  const streak=Math.sin(30*(x+.83*y)+4*n+.6*m);
  const stain=.57+.38*m+.07*streak,scuff=Math.max(0,(n-.6)*2)*(.6+dust*.4);
  r=r*stain+66*scuff;g=g*stain+53*scuff;b=b*stain+39*scuff
 }
 if(type===1||type===6||type===7||type===8){
  const above=z-.6*field[k],wet=(1-heat)*Math.min(1,Math.max(0,(.72+.82*n+.45*m-above)*1.6));
  const crust=Math.min(1,Math.max(0,(.35-n+.09*dust)*8));
  const chip=crust*(.38+.35*wet),soot=sootAt(k,x,y,z,n,m);
  const scale=1-.52*soot;
  r=(r*(1-chip)+137*chip)*(1-.32*wet)*scale;
  g=(g*(1-chip)+106*chip)*(1-.23*wet)*scale;
  b=(b*(1-chip)+78*chip)*(1-.31*wet)*scale
 }else if(type===2){
  const polish=lightSample(field,f,x,y,1);
  const edge=1-.23*(1-polish)*(.48+.65*m);
  r=(r+(183-r)*.36*polish)*edge;
  g=(g+(169-g)*.36*polish)*edge;
  b=(b+(146-b)*.36*polish)*edge
 }else if(type===4){
  const scale=1-.45*sootAt(k,x,y,z,n,m);
  r*=scale;g*=scale;b*=scale
 }
 return Math.min(255,R+(r-R)*amount)<<16|Math.min(255,G+(g-G)*amount)<<8|Math.min(255,B+(b-B)*amount)
}
function ageTextures(T){
 const {field,grain}=ageFields();
 function texture(data,w,h,repeat){
  const t=new T.DataTexture(data,w,h);
  if(repeat){t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true}
  t.needsUpdate=true;return t
 }
 return {soot:texture(aging.soot,256,768,false),field:texture(field,256,768,false),grain:texture(grain,512,512,true)}
}
function weatherShader(mat,maps,bake){
 mat.customProgramCacheKey=()=> 'atlas-weather-2';
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{hearthOn:{get value(){return Number(showMeals)}},roomFinish,ageAmount:aging.amount,sootField:{value:maps.soot},ageField:{value:maps.field},ageGrain:{value:maps.grain}});
  shader.vertexShader='attribute vec3 ageInfo; varying vec3 ageXYZ; varying vec2 ageType;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  ageXYZ=vec3(position.x,-position.y,position.z-ageInfo.z);
  ageType=ageInfo.xy;`);
  shader.fragmentShader='uniform float hearthOn,ageAmount,roomFinish; uniform sampler2D ageField, ageGrain, sootField; varying vec3 ageXYZ; varying vec2 ageType;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
  if((ageAmount>0.0||roomFinish>.5) && ageType.x>0.5){
   vec4 localData=texture2D(ageField,vec2(ageXYZ.x,ageXYZ.y+256.0*ageType.y)/vec2(256.0,768.0));vec3 grid=localData.rgb;
   vec2 fields=ageXYZ.xy+vec2(0.,.73*ageXYZ.z);
   if(ageType.x<1.5)fields=ageXYZ.xz+vec2(.67,.43)*ageXYZ.y;
   if(ageType.x>5.5&&ageType.x<6.5)fields=ageXYZ.yz+vec2(.67,.43)*ageXYZ.x;
   if(roomFinish>.5&&ageType.x>6.5)fields=ageXYZ.xz+vec2(.77,.53)*ageXYZ.y;
   vec3 grit=texture2D(ageGrain,fields/16.0).rgb;
   if(roomFinish>.5){
    float zone=floor(localData.a*255.+.5),traffic=grid.g*grid.b;
    float blend=0.,L=0.,A=0.,C=0.;
    if(ageType.x>7.5){
     blend=zone==4.?.77:zone==5.?.51:.38;
     L=(zone==4.?194.:zone==5.?124.:155.)+52.*(grit.r-.5)+12.*(grit.b-.5);A=L-12.;C=A-19.;
    }else if(ageType.x>6.5){
     blend=.45;L=(zone==1.?181.:207.)+57.*(grit.r-.5)+16.*(grit.b-.5);A=L-17.;C=A-25.;
    }else if(ageType.x<1.5||ageType.x>5.5){
     bool plaster=zone>=2.&&zone<=4.;
     float band=clamp((ageXYZ.z-153.*grid.r-.34+.55*(grit.g-.5))*1.6,0.,1.);
     blend=plaster?.22+.68*band:zone==1.?.36:zone==5.?.49:.27;
     L=(plaster?210.:zone==5.?142.:172.)+49.*(grit.r-.5)+13.*(grit.b-.5);
     A=L-(zone==4.?10.:17.);C=A-(zone==1.?10.:24.);
     roughnessFactor=mix(roughnessFactor,.94,blend);
    }else if(ageType.x<2.5){
     vec2 cell=ageXYZ.xy+vec2(0.,256.*ageType.y)-.5;
     vec2 delta=1./vec2(256.,768.),origin=(floor(cell)+.5)*delta,t=fract(cell);
     traffic=mix(mix(texture2D(ageField,origin).g,texture2D(ageField,origin+vec2(delta.x,0.)).g,t.x),
                 mix(texture2D(ageField,origin+vec2(0.,delta.y)).g,texture2D(ageField,origin+delta).g,t.x),t.y);
     grid.gb=vec2(traffic,1.);blend=.30+.35*traffic;
     L=(zone==1.?143.:zone==5.?131.:zone==3.?181.:zone==2.?166.:156.)+25.*traffic+32.*(grit.g-.5);
     A=L-(zone==2.?35.:zone==1.?3.:12.);C=A-(zone==1.?9.:19.);
     roughnessFactor=mix(roughnessFactor,.53,traffic);
    }else if(ageType.x>3.5&&ageType.x<4.5){
     float fiber=sin(58.*(ageXYZ.x+.83*ageXYZ.y)+4.*grit.r+2.*grit.g);
     blend=.42;L=(zone==5.?98.:129.)+18.*fiber+42.*(grit.g-.5);A=L*.64;C=L*.39;
    }
    diffuseColor.rgb=mix(diffuseColor.rgb,pow(max(vec3(0.),vec3(L,A,C)/255.),vec3(2.2)),blend);
   }
   vec2 hearthDelta=ageXYZ.xy-vec2(152.5,32.5);
   float dry=ageType.y<.5?hearthOn*max(0.,1.-dot(hearthDelta,hearthDelta)/10.):0.;
   vec3 aged=diffuseColor.rgb*(1.0+.42*(grit.r-.5)+.09*(grit.b-.5));
   if(ageType.x<1.5||(ageType.x>5.5&&ageType.x<6.5)){
    float wet=(1.-dry)*clamp((.58+1.33*grit.g-ageXYZ.z+153.0*grid.r)*.92,0.,1.);
    float lime=.78*smoothstep(.53,.68,grit.r+.15*grit.g-.24*wet);
    aged=mix(aged,vec3(.65,.52,.33)+.09*(grit.b-.5),lime)*(1.-vec3(.65,.55,.63)*wet);
    roughnessFactor=mix(roughnessFactor,.57,wet*ageAmount);
   }else if(ageType.x<2.5){
    float polish=grid.g*grid.b*(.55+.45*grit.g);
    aged=aged*(.81+.35*polish)+.06*polish;
    roughnessFactor=mix(roughnessFactor,.44,polish*ageAmount);
   }else if(ageType.x<3.5){
    float oxide=smoothstep(.59,.95,grit.r);
    aged=mix(aged,vec3(.31,.09,.028),oxide);
    roughnessFactor=mix(roughnessFactor,.9,oxide*ageAmount);
   }else if(ageType.x<4.5){
    float streak=sin(30.*(ageXYZ.x+.83*ageXYZ.y)+4.*grit.r+.6*grit.g);
    float stain=.57+.38*grit.g+.07*streak;
    aged=aged*stain*stain+vec3(.18,.12,.07)*max(0.,grit.r-.6);
   }
   bool mineral=ageType.x<1.5||ageType.x>5.5;
   if(mineral){
    float wet=(1.-dry)*clamp((.72+.82*grit.r+.45*grit.g-ageXYZ.z+153.*grid.r)*1.6,0.,1.);
    float chip=clamp((.35-grit.r+.09*(grit.b-.5))*8.,0.,1.)*(.38+.35*wet);
    aged=mix(aged,vec3(.25,.145,.075),chip)*(1.-vec3(.53,.41,.52)*wet);
    roughnessFactor=mix(roughnessFactor,.62,wet*ageAmount);
   }else if(ageType.x<2.5){
    float polish=grid.g*grid.b;
    aged=mix(aged,vec3(.48,.40,.29),.36*polish)*(1.-.4*(1.-polish)*(.48+.65*grit.g));
   }
   if(mineral||(ageType.x>3.5&&ageType.x<4.5)){
    vec4 src=255.*texture2D(sootField,vec2(ageXYZ.x,ageXYZ.y+256.*ageType.y)/vec2(256.,768.));
    float rise=ageXYZ.z-src.z/16.;
    if(src.w>0.&&rise>0.&&rise<5.){
     vec2 offset=fract(ageXYZ.xy)-.5-(src.xy-128.)/32.+vec2(.21,.15)*(grit.gr-.5);
     float radius=src.w/96.*(.32+.25*rise);
     float soot=max(0.,1.-dot(offset,offset)/(radius*radius))*min(1.,min(rise*2.,5.-rise))*(.8+.4*grit.r);
     aged*=pow(1.-.5*soot,2.);
    }
   }
   diffuseColor.rgb=mix(diffuseColor.rgb,aged,ageAmount);
  }`)
  installLight(shader,bake)
 }
}

// The renderer is lazy. A detached WebGL surface is copied to the existing
// 2D canvas so pointer interaction, door annotations and PNG export are shared.
let gpu=null,threeActive=false,engRun=0,threeLib;
let candidate=null;
function disposeGpu(g){if(g){g.clear();g.renderer.dispose();g.renderer.forceContextLoss()}}
function resetProbe(){
 engRun++;const old=candidate;candidate=null;disposeGpu(old);
 $('#medHelp').hidden=$('#engProfile').selectedIndex!==1;
 $('#engTest').disabled=false;$('#engUse').disabled=true;
 $('#engUse').textContent=$('#medHelp').hidden?'Attiva Three.js':'Attiva Realistico medievale';
 $('#engResult').textContent='Valuta le prestazioni per attivare il profilo scelto.'
}
function chooseMedieval(){
 $('#engProfile').selectedIndex=1;resetProbe();$('#engDialog').showModal()
}
function closeBenchmark(){if(candidate||$('#engTest').disabled)resetProbe()}
function engineLabel(){
 const model=view===4,rich=model&&threeActive&&gpu?.quality>0;
 $('#engine').textContent=rich?'Motore · Medievale':threeActive&&model?'Motore · Three.js':'Motore · Canvas';
 $('#lightControl').hidden=!model||(!threeActive&&!medievalPreview&&$('#style').selectedIndex!==4);
 $('#finishAge').hidden=!model||(!threeActive&&!medievalPreview&&$('#style').selectedIndex!==4);
 $('#visitBtn').hidden=!model;$('#engine').hidden=!model;$('#realBtn').hidden=!model||rich;$('#daylight').hidden=!(rich||model&&medievalPreview);
 if(model&&medievalPreview)$('#engine').textContent='Canvas · Medievale';
 $('#style').hidden=(threeActive||medievalPreview)&&model;
 if(typeof journeyUpdate==='function')journeyUpdate()
}
function releaseEngine(){
 const old=gpu;gpu=null;threeActive=false;disposeGpu(old);resetProbe();engineLabel()
}
function engineError(message){
 releaseEngine();$('#engResult').textContent=message+' Canvas attivo.';
 $('#engine').textContent='Canvas · verifica WebGL'
}
function selectEngine(on,automatic){
 if(on&&(!candidate||$('#engUse').disabled))return;
 // A choice made in the dialog is remembered; the start-up choice is not.
 if(!automatic)try{localStorage.setItem('atlas.engine',on?'three':'canvas')}catch(e){}
 medievalPreview=false;
 engRun++;
 if(!on){releaseEngine();$('#engResult').textContent='Canvas attivo. Ripeti la prova per usare Three.js.'}
 else {const old=gpu;gpu=candidate;candidate=null;threeActive=true;disposeGpu(old);$('#engUse').disabled=true}
 $('#engTest').disabled=false;engineLabel();$('#engDialog').close();render()
}
async function loadThree(){
 if(threeLib)return threeLib;
 const block=$('#threeCode'),text=block.textContent.replaceAll('<\\/script','</script');
 if(!text.trim()&&block.dataset.src)return threeLib=await import(new URL(block.dataset.src,location.href).href);
 const url=URL.createObjectURL(new Blob([text],{type:'text/javascript'}));
 try{return threeLib=await import(url)}finally{URL.revokeObjectURL(url)}
}
function makeEngine(T,surface,gl,quality=0){
 const renderer=new T.WebGLRenderer({canvas:surface,context:gl,alpha:true,antialias:true});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,2200);
 const sun=new T.DirectionalLight(0xffe6c6,2.25);
 sun.castShadow=true;const dim=[1024,512,1024,2048][quality];sun.shadow.mapSize.set(dim,dim);
 sun.shadow.normalBias=.09;sun.shadow.bias=-.00015;
 const sky=new T.HemisphereLight(0xe4f2ff,0xd4b89b,1.7);
 scene.add(sun,sun.target,sky);
 const wearMaps=ageTextures(T),bake=bakedLight(T);
 const cache=new Map(),rig=quality?lightRig(T,scene,[0,1,3,5][quality]):null,atmo=atmosphereRig(T,scene);
 let lastTime=-1,center,radius,focus='';
 // Filmic tone mapping in every profile: highlights roll off instead of clipping,
 // which is most of the cinematic read. The medieval profile exposes a touch hotter.
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=quality?1.16:1.08;
 sun.shadow.radius=4;
 if(quality){
  sky.position.set(0,0,1);
  sun.shadow.normalBias=.035
 }
 const meshes=[];let source=null;
 function clear(){
  for(const m of meshes){scene.remove(m);m.geometry.dispose();if(!quality)m.material.map?.dispose();m.material.dispose()}
  meshes.length=0;source=null
 }
 const eyeCamera=new T.PerspectiveCamera(68,1,.065,1800);
 // The visitor is a small dynamic mesh rebuilt at each paint, drawn cartoon style: three-band toon shading plus a dark
 // outline (the back faces of a slightly inflated copy). It never casts shadows.
 let figure=null,outline=null,ramp=null,models=[],modelSource=null;
 // Dollhouse cut for the high cameras: a clipping plane shared by the scene materials only, so the figure stays whole.
 const cutPlanes=[];let cutOn=false;
 const modelTextures=new WeakMap();
 function figureGeo(faces,textured){
  const pos=new Float32Array(faces.length*9),col=new Float32Array(faces.length*9),nor=new Float32Array(faces.length*9),uvs=textured?new Float32Array(faces.length*6):null,color=new T.Color();
  let o=0,u=0;
  for(const f of faces){
   const key=f[1],p=f[2],q=f[3],r=f[4];
   // A textured model face carries its UVs (f[5]) and a tint (f[7]) that multiplies the texture.
   if(textured&&f[5]){color.setRGB(f[7][0]/255,f[7][1]/255,f[7][2]/255,T.SRGBColorSpace);const t=f[5];uvs.set([t[0],t[1],t[4],t[5],t[2],t[3]],u);u+=6}
   else{color.setHex(parseInt(key,16));if(textured)u+=6}
   // Faces carry analytic vertex normals (smooth shading); plain boxes fall back to the face normal.
   const ux=q[0]-p[0],uy=q[1]-p[1],uz=q[2]-p[2],vx=r[0]-p[0],vy=r[1]-p[1],vz=r[2]-p[2];
   let fx=uy*vz-uz*vy,fy=uz*vx-ux*vz,fz=ux*vy-uy*vx;const fl=Math.hypot(fx,fy,fz)||1;fx/=fl;fy/=fl;fz/=fl;
   for(const v of [p,r,q]){
    pos[o]=v[0];pos[o+1]=-v[1];pos[o+2]=v[2];col[o]=color.r;col[o+1]=color.g;col[o+2]=color.b;
    if(v.length>5){nor[o]=v[3];nor[o+1]=-v[4];nor[o+2]=v[5]}else{nor[o]=fx;nor[o+1]=-fy;nor[o+2]=fz}
    o+=3
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('color',new T.BufferAttribute(col,3));geo.setAttribute('normal',new T.BufferAttribute(nor,3));
  if(textured)geo.setAttribute('uv',new T.BufferAttribute(uvs,2));
  return geo
 }
 function figureSync(faces){
  if(!faces||!faces.length){
   for(const m of [figure,outline,...models])if(m){scene.remove(m);m.geometry.dispose();m.material.dispose()}
   figure=outline=null;models=[];modelSource=null;if(ramp){ramp.dispose();ramp=null}return
  }
  const body=faces.filter(f=>f[0]==='Visitor'),line=faces.filter(f=>f[0]==='VisitorLine'),loaded=faces.filter(f=>f[0]==='VisitorModel');
  // A loaded model keeps its own look: ordinary lit material, no toon bands, no outline.
  // One mesh per texture (plus one for untextured faces); the materials are rebuilt only when the model changes.
  const source=loaded.length?loaded[0][8]:null;
  if(source!==modelSource){
   for(const m of models){scene.remove(m);m.geometry.dispose();m.material.dispose()}
   models=[];modelSource=source
  }
  if(loaded.length){
   const groups=new Map();
   for(const f of loaded){const k=f[6]>=0&&f[5]?f[6]:-1;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(f)}
   if(!models.length){
    // One mesh per texture of the source (a view of an illustrated sprite is a texture too), made once; faces are redistributed each frame.
    const keys=[-1,...source.textures.map((_,i)=>i)];
    for(const k of keys){
     let map=null;
     const tex=k>=0?source.textures[k]:null;
     if(tex){map=modelTextures.get(tex);if(!map){map=new T.CanvasTexture(tex.canvas);map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;modelTextures.set(tex,map)}}
     // Sprites are painted flat and cut out by their alpha; a plain model is lit like the scene.
     const material=tex&&tex.alpha?new T.MeshBasicMaterial({vertexColors:true,map,alphaTest:.5,side:T.DoubleSide}):new T.MeshStandardMaterial({vertexColors:true,map,roughness:.85,side:T.DoubleSide});
     const m=new T.Mesh(new T.BufferGeometry(),material);
     m.frustumCulled=false;m.userData.tex=k;scene.add(m);models.push(m)
    }
   }
   for(const m of models){
    const part=groups.get(m.userData.tex)||[];
    m.geometry.dispose();m.geometry=figureGeo(part,m.userData.tex>=0);m.visible=part.length>0
   }
  }
  if(!figure){
   ramp=new T.DataTexture(new Uint8Array([105,180,255]),3,1,T.RedFormat);ramp.minFilter=ramp.magFilter=T.NearestFilter;ramp.needsUpdate=true;
   figure=new T.Mesh(figureGeo(body),new T.MeshToonMaterial({vertexColors:true,gradientMap:ramp,side:T.DoubleSide}));
   outline=new T.Mesh(figureGeo(line),new T.MeshBasicMaterial({color:0x1b1210,side:T.BackSide}));
   for(const m of [figure,outline]){m.frustumCulled=false;scene.add(m)}
  }else{
   figure.geometry.dispose();figure.geometry=figureGeo(body);
   outline.geometry.dispose();outline.geometry=figureGeo(line)
  }
 }
 function rebuildMesh(meshData,walking){
  const spacing=!walking&&$("#extent").selectedIndex===0?Number($("#spacing").value):0;
  clear();lastTime=-1;focus="";
  const buckets=new Map();
  for(const t of meshData){
   // Landscape faces carry their material kind in the label, so stone, tile, ground
   // and foliage get procedural surfaces even in the classic profile.
   const lk=typeof landscapeKind==='function'?landscapeKind(t[0]):null;
   const col=t[1]+'|'+(lk||'');if(!buckets.has(col))buckets.set(col,[]);
   buckets.get(col).push(t)
  }
  for(const [bucket,faces] of buckets){
   const key=bucket.split('|')[0],labelKind=bucket.split('|')[1]||null;
   const pos=new Float32Array(faces.length*9),kind=(quality&&surfacesByColor.get(key))||labelKind,tex=kind||finishes[key],uv=tex?new Float32Array(faces.length*6):null;
   const historic=surfacesByColor.get(key),info=historic?new Float32Array(pos.length):null;
   let pi=0,ui=0;
   for(const [label,,p,q,r] of faces){
    if(historic){
     const f=ageLayer(label),x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2],i=r[0]-p[0],j=r[1]-p[1],k=r[2]-p[2];
     const type=ageSurface(historic,y*k-z*j,z*i-x*k,x*j-y*i);
     for(let v=pi;v<pi+9;v+=3){info[v]=type;info[v+1]=f;info[v+2]=f*(6.6+spacing)}
    }
    let project;
    if(tex){
     const x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2],i=r[0]-p[0],j=r[1]-p[1],k=r[2]-p[2];
     project=kind?historicUV(kind,y*k-z*j,z*i-x*k,x*j-y*i):projectUV(key,y*k-z*j,z*i-x*k,x*j-y*i)
    }
    for(const v of [p,r,q]){
     pos[pi++]=v[0];pos[pi++]=-v[1];pos[pi++]=v[2];
     if(tex){const [u,w]=project(v);uv[ui++]=u;uv[ui++]=w}
    }
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.computeVertexNormals();
   // Landscape vertices may carry analytic normals (x,y,z,nx,ny,nz); use them for smooth ground.
   if(faces.some(f=>f[2].length>5)){
    const normal=geo.getAttribute('normal');let ni=0;
    for(const [,,p,q,r] of faces){
     for(const v of [p,r,q]){if(v.length>5)normal.setXYZ(ni,v[3],-v[4],v[5]);ni++}
    }
    normal.needsUpdate=true
   }
   let map=null;
   if(kind){
    geo.setAttribute('uv',new T.BufferAttribute(uv,2));
    if(!cache.has(kind))cache.set(kind,medievalMaps(T,kind,[256,256,512,1024][quality]));
    map=cache.get(kind).color
   }else if(tex){
    geo.setAttribute('uv',new T.BufferAttribute(uv,2));
    const pixels=new Uint8Array(128*128*4);
    texture(key).pixels.forEach((v,i)=>pixels.set([v>>16,(v>>8)&255,v&255,255],i*4));
    map=new T.DataTexture(pixels,128,128);map.wrapS=map.wrapT=T.RepeatWrapping;
    map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
    map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true
   }
   const material=new T.MeshStandardMaterial({color:tex?0xffffff:parseInt(key,16),map,roughness:.92,side:T.DoubleSide});
   if(kind){
    const layout=cache.get(kind);
    material.roughness=1;material.roughnessMap=layout.orm;
    material.aoMap=layout.orm;material.aoMapIntensity=.92;
    material.metalness=kind==='iron'?.72:0;
    material.bumpMap=layout.bump;material.bumpScale=kind==='masonry'?.037:kind==='oak'?.024:.026;
    if(kind==='oak'||kind==='limestone')material.color.setHex(parseInt(key,16)).lerp(new T.Color(0xffffff),.67);
    // Landscape buckets keep their baked hour/fog tint, brightened to compensate the map.
    if(labelKind){const c=new T.Color(parseInt(key,16));material.color.setRGB(Math.min(1.6,c.r*1.9+.25),Math.min(1.6,c.g*1.9+.25),Math.min(1.6,c.b*1.9+.25))}
   }
   if(historic){geo.setAttribute('ageInfo',new T.BufferAttribute(info,3));weatherShader(material,wearMaps,bake)}
   if(churchGlass.includes(key)){material.emissive.setHex(parseInt(key,16));material.emissiveIntensity=.58}
   if(key==='ffef98'){material.emissive.setHex(0xffbb52);material.emissiveIntensity=2}
   material.shadowSide=T.DoubleSide;
   material.clippingPlanes=cutPlanes;const mesh=new T.Mesh(geo,material);mesh.castShadow=mesh.receiveShadow=true;meshes.push(mesh);scene.add(mesh)
  }
  if(rig)scene.remove(rig.root);
  const extent=new T.Box3().setFromObject(scene);
  if(rig)scene.add(rig.root);
  center=extent.getCenter(new T.Vector3());radius=Math.max(8,extent.getSize(new T.Vector3()).length()*.53);
  sun.target.position.copy(center);sun.position.copy(center).add(new T.Vector3(-.6,-.5,1).normalize().multiplyScalar(radius*2));
  Object.assign(sun.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:.1,far:4*radius});sun.shadow.camera.updateProjectionMatrix();
  renderer.shadowMap.needsUpdate=true;source=meshData
 }
 function frame(angle,W,H,eye=null){
  if(gl.isContextLost())throw Error('context');
  const meshData=eye?eye.mesh:tris;
  bake.enabled.value=interiorLight.enabled&&!eye?.outdoor&&(eye||useInteriorField())?1:0;
  bake.hour.value=eye?eye.hour:quality?$('#daylight').selectedIndex:0;
  if(bake.enabled.value){
   const field=lightGrid();
   if(bake.revision!==interiorLight.revision){
    bake.texture.image.data=field;bake.texture.needsUpdate=true;bake.revision=interiorLight.revision
   }
  }
  if(wearMaps.soot.image.data!==deposits()){
   wearMaps.soot.image.data=aging.soot;wearMaps.soot.needsUpdate=true
  }
  if(source!==meshData)rebuildMesh(meshData,!!eye);
  figureSync(eye?.figure);
  const exterior=typeof landscape!=='undefined'&&(eye?.outdoor||landscapeActive());
  const hourOutside=exterior?landscape.hour:0;
  if(exterior){
   const colors=[0xa6b7bb,0xb19a88,0x263346,0xa9a7b5];
   scene.fog=$('#lsFog').checked?new T.FogExp2(colors[hourOutside],eye?.outdoor ? .004 : .0012):null;
   scene.background=new T.Color(colors[hourOutside]);
   if(!quality){
    // Warm key, cool fill, per landscape hour (morning, vespers, night, dawn).
    const rig=[{sun:0xffe2b8,p:2.6,sky:0xbdd3e8,g:0x6d6a52,f:1.05,dir:[-.55,-.62,.56]},
               {sun:0xffb066,p:2.4,sky:0xa8b4d8,g:0x5d5044,f:.72,dir:[.82,-.5,.3]},
               {sun:0x9bbfff,p:.55,sky:0x5d76a8,g:0x2c3444,f:.42,dir:[.35,-.6,.72]},
               {sun:0xffc496,p:2.1,sky:0xb4b8d4,g:0x655c4c,f:.85,dir:[-.85,-.42,.34]}][hourOutside];
    sun.color.setHex(rig.sun);sun.intensity=rig.p;
    sky.color.setHex(rig.sky);sky.groundColor.setHex(rig.g);sky.intensity=rig.f;
    sun.target.position.set(cx,-cy,cz);
    sun.position.copy(sun.target.position).add(new T.Vector3(...rig.dir).normalize().multiplyScalar(2*radius));
    renderer.shadowMap.needsUpdate=true
   }
  }else if(eye&&atmosphere.enabled&&atmosphere.haze>0){
   const air=atmoAir[eye.hour];
   scene.fog=new T.FogExp2((air[0]<<16)|(air[1]<<8)|air[2],.004+.02*atmosphere.haze);scene.background=new T.Color(scene.fog.color)
  }else scene.fog=null;
  bake.flicker.value=eye?atmosphere.gain:1;
  if(quality){
   const hour=eye?eye.hour:$('#daylight').selectedIndex,time=timesOfDay[hour];
   const reach=eye?26:Math.min(radius,Math.max(9,span/zoom*Math.max(1,W/H,H/W)));
   const key=eye?'eye/'+Math.floor(eye.x/6)+'/'+Math.floor(eye.y/6):[cx,cy,cz,reach].join('/');
   if(hour!==lastTime||key!==focus){
    lastTime=hour;focus=key;
    sun.color.setHex(time.sun);sun.intensity=time.power;
    sky.color.setHex(time.sky);sky.intensity=time.fill;
    scene.background=new T.Color(time.bg);
    if(eye)sun.target.position.set(eye.x,-eye.y,eye.z);else sun.target.position.set(cx,-cy,cz);
    sun.position.copy(sun.target.position).add(new T.Vector3(...time.dir).normalize().multiplyScalar(3*radius));
    Object.assign(sun.shadow.camera,{left:-reach,right:reach,top:reach,bottom:-reach,far:6*radius});
    sun.shadow.camera.updateProjectionMatrix();renderer.shadowMap.needsUpdate=true;
    rig.place(time,eye)
   }
  }
  // Orbit views of the landscape are composited over a 2D backdrop (landscapeBackdrop): leave the clear colour transparent.
  if(exterior&&!eye)scene.background=null;
  const ratio=Math.min(1,Math.sqrt([1500000,650000,1400000,2400000][quality]/(W*H))),w=Math.max(1,Math.round(W*ratio)),h=Math.max(1,Math.round(H*ratio));
  if(surface.width!==w||surface.height!==h)renderer.setSize(w,h,false);
  {
   const on=eye?.cut!==undefined;
   renderer.localClippingEnabled=true;
   cutPlanes.length=0;if(on)cutPlanes.push(new T.Plane(new T.Vector3(0,0,-1),eye.cut));
   if(on!==cutOn){cutOn=on;for(const m of meshes){m.material.clippingPlanes=cutPlanes;m.material.needsUpdate=true}}
  }
  if(eye){
   eyeCamera.aspect=W/H;eyeCamera.updateProjectionMatrix();eyeCamera.up.set(0,0,1);
   eyeCamera.position.set(eye.x,-eye.y,eye.z);
   eyeCamera.lookAt(eye.x+Math.cos(angle),-eye.y-Math.sin(angle),eye.z+Math.tan(eye.pitch));
   atmo.update(eye);
   renderer.render(scene,eyeCamera);return surface
  }
  const s=zoom*Math.min(W/span,H/(span*.86)),A=Math.cos(angle),B=Math.sin(angle),C=Math.cos(b),D=Math.sin(b);
  Object.assign(camera,{left:(-W/2-px)/s,right:(W/2-px)/s,top:(H/2+py)/s,bottom:(-H/2+py)/s});
  camera.position.set(cx+1000*B*C,-cy-1000*A*C,cz+1000*D);
  camera.up.set(-B*D,A*D,C);camera.lookAt(cx,-cy,cz);camera.updateProjectionMatrix();
  renderer.render(scene,camera);return surface
 }
 return {renderer,frame,quality,clear(){
  clear();figureSync(null);sun.shadow.dispose();rig?.dispose();atmo.dispose();
  for(const entry of cache.values())for(const t of Object.values(entry))t.dispose();
  bake.texture.dispose();cache.clear();wearMaps.soot.dispose();wearMaps.field.dispose();wearMaps.grain.dispose()
 },gl,metrics:()=>({...renderer.info.render,memory:{...renderer.info.memory}})}
}
let engineLast=null;
async function benchEngine(){
 resetProbe();engineLast=null;
 const ticket=engRun,report=$('#engResult'),use=$('#engUse'),rich=$('#engProfile').selectedIndex===1;
 $('#engTest').disabled=true;report.textContent='Prova in corso sulla scena attuale…';
 let gl;
 try{
  const surface=document.createElement('canvas');
  gl=surface.getContext('webgl2',{alpha:true,antialias:true});
  if(!gl)throw Error('webgl');
  const T=await loadThree();
  if(ticket!==engRun){gl.getExtension('WEBGL_lose_context')?.loseContext();return}
  surface.addEventListener('webglcontextlost',e=>{
   if(gpu?.gl===gl){e.preventDefault();engineError('Contesto WebGL perso.');render()}
   else if(candidate?.gl===gl){e.preventDefault();resetProbe();report.textContent='Contesto di prova perso. Ripeti la valutazione.'}
  });
  const W=canvas.clientWidth,H=canvas.clientHeight,probe=new Uint8Array(4);
  if(!W||!H)throw Error('size');
  const paint=i=>{
   const surf=candidate.frame(a+.018*i,W,H);
   gl.readPixels(surf.width>>1,surf.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,probe);
   if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('render')
  };
  let quality=rich?1:0,ms,n;
  const labels=['Classico','Medievale leggero','Medievale bilanciato','Medievale alto'];
  function configure(q){
   if(candidate){candidate.clear();candidate.renderer.dispose();candidate=null}
   candidate=makeEngine(T,surface,gl,q);
   report.textContent=labels[q]+' · misurazione sulla scena attuale…';
   paint(0)
  }
  async function measure(limit){
   let cost=0;n=0;
   while(n<limit&&cost<1200){
    await new Promise(resolve=>requestAnimationFrame(resolve));
    if(ticket!==engRun)return;
    const start=performance.now();paint(++n);cost+=performance.now()-start
   }
   ms=cost/n
  }
  configure(quality);await measure(rich?8:20);
  if(ticket!==engRun)return;
  if(rich&&n>=6&&ms<32){
   quality=ms<13&&gl.getParameter(gl.MAX_TEXTURE_SIZE)>=4096?3:2;
   configure(quality);await measure(12);if(ticket!==engRun)return;
   while(ms>48&&quality>1){
    configure(--quality);await measure(10);if(ticket!==engRun)return
   }
  }
  report.textContent=labels[quality]+' · WebGL 2 · '+gl.drawingBufferWidth+' × '+gl.drawingBufferHeight+' · '+tris.length.toLocaleString('it')+' triangoli · '+ms.toFixed(1)+' ms/fotogramma ('+n+' campioni). '+(ms<=33&&n>=8?'Consigliato Three.js.':ms<=55&&n>=8?'Three.js utilizzabile con possibili rallentamenti.':'Consigliato Canvas. Puoi provare Three.js comunque.');
  engineLast={ms,n,quality};use.disabled=false
 }catch(e){
  if(ticket===engRun){
   if(gl&&!candidate)gl.getExtension('WEBGL_lose_context')?.loseContext();
   resetProbe();report.textContent=(e.message==='webgl'?'WebGL 2 non disponibile.':'Prova grafica non riuscita.')+' '+(threeActive?'Motore attuale invariato.':'Canvas attivo.')
  }
 }finally{if(ticket===engRun)$('#engTest').disabled=false}
}

// Start-up engine choice, without a dialog: try Three.js on the current scene and keep it only when WebGL 2
// runs smoothly on real graphics hardware; otherwise stay on the lightweight Canvas renderer.
// ?engine=canvas|three|auto and the choice made in the Motore dialog (localStorage "atlas.engine") override it.
// Automated browsers (navigator.webdriver) stay on Canvas unless ?engine=three or ?engine=auto asks otherwise.
function engineSoftware(){
 try{
  const gl=document.createElement('canvas').getContext('webgl2');
  if(!gl)return true;
  const info=gl.getExtension('WEBGL_debug_renderer_info'),name=info?String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)):'';
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name)
 }catch(e){return true}
}
const engineSmooth=()=>!!engineLast&&engineLast.ms<=33&&engineLast.n>=8&&!$('#engUse').disabled;
async function engineStartup(){
 try{
  if(typeof location==='undefined'||typeof requestAnimationFrame==='undefined'||threeActive)return;
  const asked=new URLSearchParams(location.search).get('engine');
  let saved=null;try{saved=localStorage.getItem('atlas.engine')}catch(e){}
  const mode=asked||saved||'auto';
  if(mode==='canvas'||(mode==='auto'&&!asked&&navigator.webdriver))return;
  if(view!==4)return;
  if(mode==='auto'&&engineSoftware())return;
  $('#engine').textContent='Motore · verifica grafica…';
  let ok=false;
  for(const profile of [1,0]){
   $('#engProfile').selectedIndex=profile;
   await benchEngine();
   if(engineSmooth()){ok=true;break}
  }
  if(ok)selectEngine(true,true);else{resetProbe();engineLabel()}
 }catch(e){engineLabel()}
}
function engineAutomatic(){
 try{localStorage.removeItem('atlas.engine')}catch(e){}
 $('#engDialog').close();engineStartup()
}
setTimeout(engineStartup,900);

/* lazy chunk: i18n-en */
// Interface language (Italian / English).
//
// Italian is the source language of every string in the code, the tests and the generated pages.
// English is applied by looking up the exact (whitespace-normalised) text in `i18nEnglish`
// (src/i18n-en.js). Three lookup forms exist:
//   1. exact text            "Esplora"                      -> "Explore"
//   2. pattern with {0} {1}  "Porte · {0} / {1}"            -> "Doors · {0} / {1}"
//   3. numbers abstracted   "{#} istanze" matches "12 istanze"; the numbers are copied in order
//   4. " · " / " → " segments  "A · B" is translated part by part when the whole string is unknown
//   5. sentences             "Frase uno. Frase due." is translated sentence by sentence when still unknown
// A MutationObserver keeps text generated later by the application translated. Original Italian
// text is remembered per node, so switching back restores it exactly. While the language is Italian
// nothing is observed and nothing changes, so Italian pages behave exactly as before.
// Text drawn on a <canvas> is not part of the DOM: call t() for it.
const i18n={lang:'it',cache:new Map(),patterns:null,store:new WeakMap(),attrStore:new WeakMap(),observers:new Map(),missing:new Set(),queue:new Set(),timer:0};
const I18N_SEPARATORS=/( · | → )/,I18N_SENTENCES=/(?<=[.!?]) +(?=\S)/;
const I18N_ATTRIBUTES=['title','aria-label','placeholder','alt','aria-description'];
function i18nNormalise(text){return text.replace(/\s+/g,' ').trim()}
function i18nPatterns(){
 if(i18n.patterns)return i18n.patterns;
 i18n.patterns=Object.keys(i18nEnglish).filter(key=>/\{\d+\}/.test(key)).map(key=>{
  const source=key.replace(/[.*+?^$()|[\]\\]/g,'\\$&').replace(/\{\d+\}/g,'(.+?)');
  return [new RegExp('^'+source+'$'),i18nEnglish[key]]
 });
 return i18n.patterns
}
function i18nHas(key){return typeof i18nEnglish!=='undefined'&&Object.prototype.hasOwnProperty.call(i18nEnglish,key)}
// Entry for the text with its numbers replaced by {#}; the numbers are put back in order.
function i18nNumeric(core){
 const numbers=[],abstract=core.replace(/\d+(?:[.,]\d+)?/g,n=>{numbers.push(n);return '{#}'});
 if(!numbers.length||!i18nHas(abstract))return null;
 let k=0;
 return i18nEnglish[abstract].replace(/\{#\}/g,()=>numbers[k++]??'')
}
function i18nLookup(core){
 if(i18nHas(core))return i18nEnglish[core];
 for(const [pattern,value] of i18nPatterns()){
  const match=core.match(pattern);
  if(match)return value.replace(/\{(\d+)\}/g,(_,i)=>i18nText(match[+i+1]))
 }
 const numeric=i18nNumeric(core);
 if(numeric!==null)return numeric;
 if(I18N_SEPARATORS.test(core)){
  const parts=core.split(I18N_SEPARATORS),translated=parts.map((part,i)=>{if(i%2)return part;const found=i18nLookup(part);return found===null?part:found});
  if(translated.some((part,i)=>part!==parts[i]))return translated.join('')
 }
 if(I18N_SENTENCES.test(core)){
  const parts=core.split(I18N_SENTENCES),translated=parts.map(part=>{const found=i18nLookup(part);return found===null?part:found});
  if(translated.some((part,i)=>part!==parts[i]))return translated.join(' ')
 }
 return null
}
// Italian source text -> text in the current language. Leading and trailing whitespace is preserved.
function i18nText(text){
 if(i18n.lang==='it'||typeof text!=='string')return text;
 const core=i18nNormalise(text);
 if(!core)return text;
 let out=i18n.cache.get(core);
 if(out===undefined){out=i18nLookup(core);i18n.cache.set(core,out)}
 if(out===null){
  if(/[A-Za-zÀ-ÿ]{3,}/.test(core))i18n.missing.add(core);
  return text
 }
 return text.match(/^\s*/)[0]+out+text.match(/\s*$/)[0]
}
// Development aid: the pieces of an Italian text that still have no English entry (numbers abstracted).
function i18nGaps(text){
 const core=i18nNormalise(text);
 if(!/[A-Za-zÀ-ÿ]{3,}/.test(core)||i18nLookupQuiet(core))return [];
 if(I18N_SEPARATORS.test(core))return core.split(I18N_SEPARATORS).filter((_,i)=>i%2===0).flatMap(i18nGaps);
 if(I18N_SENTENCES.test(core))return core.split(I18N_SENTENCES).flatMap(i18nGaps);
 return [core.replace(/\d+(?:[.,]\d+)?/g,'{#}')]
}
function i18nLookupQuiet(core){
 if(i18nHas(core)||i18nNumeric(core)!==null)return true;
 return i18nPatterns().some(([pattern])=>pattern.test(core))
}
// Translate a string used by code (canvas labels, dynamic messages); {0}, {1}… are filled from the arguments.
function t(text,...values){
 const out=i18nText(text);
 return values.length?out.replace(/\{(\d+)\}/g,(_,i)=>values[+i]??''):out
}
function i18nSkipped(element){
 for(let e=element;e&&e.nodeType===1;e=e.parentNode){
  const tag=e.tagName;
  if(tag==='SCRIPT'||tag==='STYLE'||tag==='TEXTAREA'||tag==='CANVAS'||e.getAttribute?.('translate')==='no')return true
 }
 return false
}
function i18nTextNode(node){
 if(!node.parentNode||i18nSkipped(node.parentNode))return;
 const record=i18n.store.get(node),now=node.nodeValue;
 if(i18n.lang==='it'&&!record)return;
 if(record&&now===record.shown){
  const want=i18nText(record.source);
  if(want!==now){node.nodeValue=want;record.shown=want}
  return
 }
 // New node, or the application wrote fresh Italian text into it.
 const shown=i18nText(now);
 i18n.store.set(node,{source:now,shown});
 if(shown!==now)node.nodeValue=shown
}
function i18nElementAttributes(element){
 if(i18nSkipped(element))return;
 let records=i18n.attrStore.get(element);
 if(i18n.lang==='it'&&!records)return;
 for(const name of I18N_ATTRIBUTES){
  const now=element.getAttribute(name);
  if(now===null)continue;
  if(!records)i18n.attrStore.set(element,records={});
  const record=records[name];
  if(record&&now===record.shown){
   const want=i18nText(record.source);
   if(want!==now){element.setAttribute(name,want);record.shown=want}
   continue
  }
  const shown=i18nText(now);
  records[name]={source:now,shown};
  if(shown!==now)element.setAttribute(name,shown)
 }
}
function i18nWalk(root){
 if(!root)return;
 if(root.nodeType===3){i18nTextNode(root);return}
 if(root.nodeType!==1&&root.nodeType!==9)return;
 const doc=root.nodeType===9?root:root.ownerDocument;
 if(root.nodeType===1)i18nElementAttributes(root);
 const walker=doc.createTreeWalker(root,5);
 for(let node=walker.nextNode();node;node=walker.nextNode()){
  if(node.nodeType===3)i18nTextNode(node);else i18nElementAttributes(node)
 }
}
function i18nFlush(){
 i18n.timer=0;
 const batch=[...i18n.queue];i18n.queue.clear();
 for(const item of batch){
  if(item.nodeType===1&&!item.isConnected)continue;
  if(item.nodeType===3)i18nTextNode(item);else i18nWalk(item)
 }
}
function i18nObserve(doc){
 if(!doc||typeof MutationObserver==='undefined'||i18n.observers.has(doc))return;
 const observer=new MutationObserver(records=>{
  for(const record of records){
   if(record.type==='childList')record.addedNodes.forEach(n=>i18n.queue.add(n));
   else if(record.type==='characterData')i18n.queue.add(record.target);
   else if(record.type==='attributes')i18n.queue.add(record.target)
  }
  if(!i18n.timer)i18n.timer=setTimeout(i18nFlush,0)
 });
 observer.observe(doc.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:I18N_ATTRIBUTES});
 i18n.observers.set(doc,observer)
}
function i18nRelease(){
 for(const [doc,observer] of i18n.observers)if(!doc.defaultView||i18n.lang==='it'){observer.disconnect();i18n.observers.delete(doc)}
}
function i18nDocuments(){
 const docs=[document];
 for(const frame of document.querySelectorAll?.('iframe')||[]){try{if(frame.contentDocument?.documentElement)docs.push(frame.contentDocument)}catch(e){}}
 return docs
}
function i18nApply(){
 for(const doc of i18nDocuments()){
  i18nWalk(doc.documentElement);
  if(i18n.lang!=='it')i18nObserve(doc)
 }
 i18nRelease()
}
function setLanguage(lang){
 if(lang!=='it'&&lang!=='en')lang='it';
 if(lang==='en'&&typeof i18nEnglish==='undefined'&&typeof atlasLoadChunk==='function'){
  atlasLoadChunk('i18n-en').then(()=>setLanguage('en'));return}
 i18n.lang=lang;
 try{localStorage.setItem('atlas.lang',lang)}catch(e){}
 document.documentElement.setAttribute('lang',lang);
 i18nApply();
 for(const code of ['it','en'])document.getElementById?.('lang'+code[0].toUpperCase()+code[1])?.setAttribute('aria-pressed',String(code===lang));
 if(typeof render==='function')try{render()}catch(e){}
 document.dispatchEvent?.(new CustomEvent('atlaslanguage',{detail:lang}))
}
// Preferred language: ?lang=, then the saved choice; Italian otherwise (the welcome dialog offers English
// to visitors whose browser is not Italian).
function i18nInit(){
 try{
  if(typeof document==='undefined'||!document.documentElement||!document.documentElement.setAttribute)return;
  const asked=new URLSearchParams(location.search).get('lang');
  let saved=null;try{saved=localStorage.getItem('atlas.lang')}catch(e){}
  // First visit: follow the browser language (English unless it is Italian); automated browsers stay Italian.
  const browser=/^it\b/i.test(navigator.language||'it')||navigator.webdriver?'it':'en';
  const lang=asked||saved||browser;
  // Frames are rebuilt when the view changes: translate each new document as soon as it loads.
  for(const frame of document.querySelectorAll('iframe'))frame.addEventListener('load',()=>{if(i18n.lang!=='it')i18nApply()});
  setLanguage(lang)
 }catch(e){}
}
setTimeout(i18nInit,0);

// First-visit welcome (three short steps) and the "Il progetto" page. The welcome shows once; the choice is
// kept in localStorage ("atlas.welcome"). Automated browsers skip it unless the address has ?welcome=1.
const welcome={step:0,count:3};
function welcomeOpen(){
 welcome.step=-1;welcomeStep(1);
 for(const code of ['It','En'])$('#welcome'+code)?.setAttribute('aria-pressed',String((i18n?.lang||'it')===code.toLowerCase()));
 $('#welcome').showModal()
}
function welcomeStep(delta){
 const step=Math.max(0,Math.min(welcome.count-1,welcome.step+delta));
 if(delta>0&&welcome.step===welcome.count-1){welcomeClose();return}
 welcome.step=step;
 document.querySelectorAll('#welcome .step').forEach(s=>{s.hidden=Number(s.dataset.step)!==step});
 document.querySelectorAll('#welcome .dots i').forEach((dot,i)=>dot.classList.toggle('on',i===step));
 $('#welcomeBack').hidden=step===0;
 $('#welcomeNext').textContent=step===welcome.count-1?'Inizia':'Avanti'
}
function welcomeSave(){try{if($('#welcomeSkip').checked)localStorage.setItem('atlas.welcome','1')}catch(e){}}
function welcomeClose(){$('#welcome').close()}
function aboutOpen(){$('#aboutDialog').showModal()}
function welcomeStart(){
 try{
  if(typeof location==='undefined'||!$('#welcome')?.showModal)return;
  const forced=new URLSearchParams(location.search).get('welcome')==='1';
  if(!forced&&navigator.webdriver)return;
  let seen=null;try{seen=localStorage.getItem('atlas.welcome')}catch(e){}
  if(seen&&!forced)return;
  welcomeOpen()
 }catch(e){}
}
document.addEventListener?.('atlaslanguage',()=>{for(const code of ['It','En'])$('#welcome'+code)?.setAttribute('aria-pressed',String(i18n.lang===code.toLowerCase()))});
setTimeout(welcomeStart,1200);

// Registry of control groups: the single declaration of what each side-panel group is, where it belongs and who sees it.
//
//  stages    journey stages the group belongs to ('*' = every stage); see journey.js
//  explore   shown in the guided Explore workspace (only the groups of the current stage)
//  lab       shown in the Laboratory (the groups of the current stage, or every group with "all tools")
//  link      Explore-only pointer to the Laboratory (exempt from the parity rule)
//  levels    evidence levels the controls act on: original, deduced, hypothetical, literary
//
// Rules, enforced by tests/registry.cjs and tests/registry-firefox.py:
//  1. every control in the side panel lives inside a registered group (no orphans);
//  2. whatever Explore shows for a stage the Laboratory shows too (explore implies lab), plus the expert groups;
//  3. Explore never shows an expert group (openings, bays, geometry, downloads, method notes).
// Both workspaces act on one scene; only which groups are visible changes.
const controlGroups=[
 {id:'stage',title:'Tappa',sel:'#stageCard',stages:'*',explore:true,lab:true,levels:[]},
 {id:'labguide',title:'Strumenti di analisi',sel:'#labGuide',stages:'*',explore:false,lab:true,levels:[]},
 {id:'entrance',title:'Studio dell’ingresso',sel:'#entranceHelp',stages:['rooms'],explore:true,lab:true,levels:['original','deduced']},
 {id:'selectors',title:'Schermate',sel:'#selectors',stages:['rooms'],explore:true,lab:true,levels:['original']},
 {id:'parts',title:'Schermata',sel:'#parts',stages:['rooms'],explore:true,lab:true,levels:['original','deduced']},
 {id:'roomHelp',title:'Analizza questa stanza',sel:'#roomHelp',stages:['rooms'],explore:true,lab:false,link:true,levels:[]},
 {id:'inspect',title:'Blocchi',sel:'#inspect',stages:['rooms'],explore:false,lab:true,levels:['original']},
 {id:'route',title:'Trova un percorso',sel:'#routePanel',stages:['sections'],explore:true,lab:true,levels:['deduced']},
 {id:'landscape',title:'Paesaggio',sel:'#landscapePanel',stages:['outside'],explore:true,lab:true,levels:['hypothetical']},
 {id:'exterior',title:'Abbazia dall’esterno',sel:'#exteriorPanel',stages:['outside'],explore:true,lab:true,levels:['deduced','hypothetical','literary']},
 {id:'exteriorLink',title:'Esterno · abbazia completa',sel:'#outsideBtn',stages:['sections'],explore:true,lab:true,levels:['hypothetical']},
 {id:'unityOpen',title:'Abbazia unificata · sezioni 3D',sel:'#unityBtn',stages:['sections'],explore:true,lab:true,levels:['original','deduced','hypothetical']},
 {id:'unity',title:'Abbazia unificata',sel:'#unityPanel',stages:['sections'],explore:true,lab:true,levels:['original','deduced','hypothetical']},
 {id:'where',title:'Dove vuoi andare?',sel:'[data-group=where]',stages:['sections'],explore:true,lab:true,levels:['original']},
 {id:'planes',title:'Vista e piani',sel:'[data-group=planes]',stages:['sections'],explore:true,lab:true,levels:['original','deduced']},
 {id:'layers',title:'Elementi e livelli',sel:'[data-group=layers]',stages:['sections'],explore:true,lab:true,levels:['original','deduced','hypothetical','literary']},
 {id:'studies',title:'Studi',sel:'[data-group=studies]',stages:['outside','sections'],explore:true,lab:true,levels:['literary','hypothetical']},
 {id:'openings',title:'Facciate interne · aperture',sel:'[data-group=openings]',stages:['sections'],explore:false,lab:true,levels:['hypothetical']},
 {id:'bays',title:'Soffitti e volte · sezioni',sel:'[data-group=bays]',stages:['sections'],explore:false,lab:true,levels:['hypothetical']},
 {id:'geometry',title:'Geometria e controlli',sel:'[data-group=geometry]',stages:['sections'],explore:false,lab:true,levels:['original','deduced']},
 {id:'download',title:'Scarica modello',sel:'[data-group=download]',stages:['outside','sections'],explore:false,lab:true,levels:[]},
 {id:'method',title:'Metodo e fonti',sel:'[data-group=method]',stages:'*',explore:false,lab:true,levels:[]},
];
const registry={all:false};
const registryStages=['outside','sections','maps','rooms','visit'];
// Is the group offered in this workspace at this stage? (also used by the tests, without a DOM)
function registryFits(group,stage,lab,all=false){
 const here=group.stages==='*'||group.stages.includes(stage);
 if(lab)return group.lab&&(here||all);
 return group.explore&&here
}
function registryApply(){
 try{
  if(typeof document==='undefined'||typeof document.querySelector!=='function')return;
  const stage=journeyCurrent();
  for(const group of controlGroups){
   const el=group.el||(group.el=document.querySelector(group.sel));
   if(!el||typeof el.toggleAttribute!=='function')continue;
   if(!el.dataset.group)el.dataset.group=group.id;
   el.toggleAttribute('data-nofit',!registryFits(group,stage,inLab,registry.all))
  }
 }catch(e){}
}

// Guided path of the Explore workspace: Fuori → Sezioni → Mappe → Stanze → Visita.
// Each stage opens one of the existing views (nothing is duplicated) and shows a card that says what the
// visitor is looking at and how much of it is original, deduced, hypothetical or literary.
// The Laboratory keeps the technical tabs; both act on the same scene and state.
const stageState={key:''};
const journeyStages=[
 {key:'outside',label:'Fuori',title:'L’abbazia sulla montagna',
  text:'Il luogo: un’abbazia benedettina isolata su un promontorio, in una giornata di tardo autunno del 1327. L’impronta e le quote dell’edificio vengono dal gioco; terreno, strada, bosco e mura sono ipotesi storiche.',
  levels:['original','hypothetical'],
  subs:()=>['Abbazia sulla montagna','Vista dalla valle','Sentiero di accesso','Porta dell’abbazia','Vista aerea','Bosco','Promontorio','Tramonto sulla valle'].map((name,i)=>[name,()=>landscapeView(i)])},
 {key:'sections',label:'Sezioni',title:'Dentro l’edificio, in sezione',
  text:'Togli i tetti, scegli un piano o taglia l’abbazia lungo un asse per vedere come si sovrappongono ambienti, scale e cortili. Piani, scale e porte vengono dai dati del gioco; facciate e volte sono dedotte.',
  levels:['original','deduced','hypothetical'],
  subs:()=>[['Con i tetti',0],['Biblioteca',1],['Scriptorium',2],['Piano terra',3]].map(([name,i])=>[name,()=>unityOpen(i,0),()=>united()&&$('#uLevel').selectedIndex===i])},
 {key:'maps',label:'Mappe',title:'Piante e ambienti',
  text:'Le schermate del gioco sulla loro griglia e gli ambienti dell’abbazia con i collegamenti. Clicca un numero per aprire la schermata, oppure scegli due punti per trovare un percorso.',
  levels:['original','deduced'],
  subs:()=>[['Mappa',()=>mode(0),()=>view===0],['Ambienti',()=>mode(5),()=>view===5]]},
 {key:'rooms',label:'Stanze',title:'Le singole stanze',
  text:'Una stanza alla volta, con superfici, aperture e arredi. Scorri le stanze con Avanti e Indietro oppure studia l’ingresso. Le funzioni degli ambienti sono ipotesi.',
  levels:['original','deduced','hypothetical'],
  subs:()=>[['Stanze',()=>mode(1),()=>view===1],['Ingresso',()=>mode(3),()=>view===3]]},
 {key:'visit',label:'Visita',title:'Visita con Guglielmo o Adso',
  text:'Cammina nell’abbazia con WASD o con i tasti freccia e guarda con il mouse. Con il tasto C passi dalla prima persona alla terza, all’isometria e alla vista dall’alto. Dal portale puoi uscire sul sentiero e nel bosco. Luce, polvere e fiamme seguono l’ora del giorno.',
  levels:['original','deduced','hypothetical','literary'],
  subs:()=>[]},
];
const journeyLevels={
 original:['Originale','dati del gioco'],deduced:['Dedotto','vincoli architettonici'],
 hypothetical:['Ipotetico','ricostruzione storica'],literary:['Letterario','lettura di Eco']
};
// Which stage the current view belongs to.
function journeyCurrent(){
 if(typeof tour!=='undefined'&&tour.open)return 'visit';
 if(view===0||view===5)return 'maps';
 if(view===1||view===2||view===3)return 'rooms';
 if(view===4)return (typeof landscapeActive==='function'&&landscapeActive())||outside()?'outside':'sections';
 return 'sections'
}
function journeyGo(key){
 if(typeof tour!=='undefined'&&tour.open&&key!=='visit')tourClose();
 if(inLab)workspace(false);
 if((key==='outside'||key==='sections')&&view!==4)mode(4);
 if(key==='outside')landscapeOpen();
 else if(key==='sections')unityOpen(0,0);
 else if(key==='maps')mode(0);
 else if(key==='rooms')mode(1);
 else if(key==='visit')tourOpen();
 journeyUpdate()
}
function journeyUpdate(){
 if(typeof registryApply==='function')registryApply();
 const bar=$('#journey');
 if(!bar||!bar.querySelectorAll)return;
 const key=journeyCurrent(),stage=journeyStages.find(s=>s.key===key);
 bar.querySelectorAll('button[data-stage]').forEach(b=>b.setAttribute('aria-current',String(b.dataset.stage===key)));
 // Sub-choices of the stage (camera presets, floors, map kinds). Rebuilt only when the stage changes.
 const subs=$('#journeySub'),sub=stage.subs();
 if(stageState.key!==key){
  stageState.key=key;
  subs.replaceChildren(...sub.map(([name,run],i)=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>{run();journeyUpdate()};return b}));
  const card=$('#stageCard');
  card.innerHTML='<div class="kicker">Tappa '+(journeyStages.indexOf(stage)+1)+' di '+journeyStages.length+'</div><h3>'+stage.title+'</h3><p>'+stage.text+'</p>'+
   '<div class="levels" aria-label="Livelli di evidenza">'+stage.levels.map(l=>'<span class="lvl lvl-'+l+'" title="'+journeyLevels[l][1]+'">'+journeyLevels[l][0]+'</span>').join('')+'</div>'+
   '<div class="bridge"><button class="inline exploreOnly" onclick="workspace(true)">Strumenti avanzati · Laboratorio</button>'+
   '<button class="inline labOnly" onclick="workspace(false)">Torna a Esplora</button>'+
   '<label class="labOnly"><input type="checkbox" onchange="registry.all=this.checked;registryApply()"> Mostra gli strumenti di tutte le tappe</label></div>'
 }
 registryApply();
 [...subs.children].forEach((b,i)=>{const test=sub[i]?.[2];b.setAttribute('aria-pressed',String(!!test&&!!test()))})
}
// Runs synchronously at the end of the page script, before the first paint: the opening
// stage is set up directly, so the default section view is never drawn first. Returns
// false when the caller should open the default view instead (automated browsers without
// an explicit stage keep the historical start).
function journeyStart(){
 try{
  if(typeof location==='undefined'||!$('#journey'))return false;
  const asked=new URLSearchParams(location.search).get('stage');
  if(!asked&&navigator.webdriver)return false;
  journeyGo(journeyStages.some(s=>s.key===asked&&s.key!=='visit')?asked:'outside');
  return true
 }catch(e){return false}
}
if(typeof MutationObserver!=='undefined'&&typeof document!=='undefined'&&document.querySelector?.('#heading')){
 new MutationObserver(()=>requestAnimationFrame(journeyUpdate)).observe(document.querySelector('#heading'),{childList:true,characterData:true,subtree:true})
}


// Interpretive furnishings on the level platform in sector 0-002.
let showMeals=true;
const tables=[156.5,165.5,174.5],rows=[53.5,60.5];
function mealBlocked(a,b){
 if(!showMeals||a[0]||b[0])return false;
 const x=(a[1]+b[1])/2,y=(a[2]+b[2])/2;
 if(x<146||x>179||y>63||y<32)return false;
 return rows.some(r=>[r,r-1,r+1].includes(y)&&tables.some(t=>Math.abs(t-x)<3.8))||
 (y===39.5&&x>=149&&x<=154)||(x===157.5&&y>=35&&y<=40)||(y===32.5&&x>=150&&x<=155)
}
function setMeals(on){
 showMeals=on;interiorLight.mask=-1;
 $('#walkMeals').checked=$('#modelMeals').checked=on;
 if(tour.open){tour.mesh=null;tour.changed=true;tourPlan();tourPaint()}else globalModel(false)
}
function mealLights(f){
 for(const x of tables)for(const y of rows)f.push(Math.floor(x)+256*Math.floor(y));
 for(let x=151;x<=154;x++)f.push(x+256*33)
}
function mealMesh(covered=true,study=false){
 let start=tris.length;
 function group(name){
  if(study)for(let i=start;i<tris.length;i++)tris[i][0]=name;
  start=tris.length
 }
 const oak='925831',edge='66381f',pine='bb824d',iron='373433',rock='ba9877',copper='b56035',wax='ffe1a0';
 const B=(x,y,z,w,d,h,c)=>box(x-w/2,y-d/2,z,x+w/2,y+d/2,z+h,c);
 function turn(x,y,z,c,...rings){
  const pt=(r,h,i)=>[x+r*Math.cos(i*Math.PI/6),y+r*Math.sin(i*Math.PI/6),z+h];
  for(let j=2;j<rings.length;j+=2)for(let i=0;i<12;i++){
   const a=k=>pt(rings[j-2],rings[j-1],k),b=k=>pt(rings[j],rings[j+1],k);
   if(!rings[j])tris.push([0,c,a(i),a(i+1),b(i)]);
   else quad(c,a(i),a(i+1),b(i+1),b(i))
  }
 }
 function jug(x,y,z,c){
  turn(x,y,z,c,.102,0,.165,.13,.15,.23,.076,.31,.077,.39,.093,.405,.06,.405,.055,.33,0,.32);
  B(x+.18,y,z+.2,.036,.045,.15,c);B(x+.136,y,z+.33,.12,.045,.035,c)
 }
 function flame(x,y,z,h){
  turn(x,y,z,'da5120',h*.17,0,h*.22,h*.3,0,h);
  turn(x,y,z,'ffef98',h*.19,.01,h*.23,h*.22,0,h*.68)
 }
 function bench(x,y,len,seat){
  const h=seat?.45:.88,d=seat?.4:.84;
  for(const s of [-1,1]){
   const u=x+s*(len/2-.62);
   B(u,y,1.2,.23,d,.1,edge);B(u,y,1.3,.16,d*.55,h-.1,oak);
   B(u,y,1.2+h-.1,.22,d,.1,edge)
  }
  B(x,y,1.38,len-.7,.09,.11,oak);
  B(x,y,1.2+h,len,d,.1,seat?oak:pine)
 }
 if(study){B(166,57,1,32,14,.2,rock);B(152.5,41,1,11,18,.2,rock)}
 for(const x of tables)for(const y of rows){
  bench(x,y,7.36,false);
  for(const s of [-1,1]){
   bench(x,y+s,7.16,true);
   for(const i of [-3,-1.3,1.3,3]){
    turn(x+i,y+.21*s,2.18,'c38a59',.1,0,.19,.09,.165,.102,.093,.032,0,.032);
    turn(x+i+.35,y+.22*s,2.18,edge,.077,0,.088,.155,.069,.156,0,.116)
   }
   jug(x+2*s,y,2.18,copper);
   turn(x+.72*s,y,2.18,'d7994e',.16,0,.19,.065,.13,.14,0,.17)
  }
  turn(x,y,2.18,'c58e46',.16,0,.14,.045,.06,.08,.04,.32,.115,.39,0,.4);
  B(x,y,2.58,.105,.105,.31,wax);flame(x,y,2.89,.2)
 }
 group('Tables and benches');
 if(covered)for(let x=151;x<=181;x+=5){
  B(x,57,4.35,.24,14,.26,edge);B(x,57,4.6,.24,.25,1.6,oak);
  for(const s of [-1,1]){
   for(const [a,b,z,h] of [[0,7,6.03,4.48],[3,5,4.52,4.92]]){
    const p=(u,v)=>[x+u,57+s*a,z+v],q=(u,v)=>[x+u,57+s*b,h+v];
    for(const k of [-.11,.11]){
     quad(oak,p(k,-.11),q(k,-.11),q(k,.11),p(k,.11));
     quad(edge,p(-.11,k),p(.11,k),q(.11,k),q(-.11,k))
    }
   }
   B(x,57+s*5.8,4.31,.27,.25,.35,iron)
  }
 }
 group('King post trusses');
 const X=152.5;
 B(X,32.45,1.2,5.1,.78,.2,rock);B(X,32.12,1.4,4.6,.15,2.2,'473730');
 for(const s of [-1,1])for(let i=0;i<6;i++)B(X+s*2.08,32.5,1.4+.34*i,.55,.81,.335,i%2?rock:'ad8a68');
 B(X,32.5,3.44,5,.88,.25,edge);
 const hood=(w,d,z)=>[[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>[X+u,32.48+v,z]);
 const base=hood(2.4,.4,3.69),top=hood(.975,.29,5.13);
 for(let i=0;i<4;i++){const j=(i+1)%4;quad(rock,base[i],base[j],top[j],top[i])}
 B(X,32.48,5.13,1.95,.58,1.07,rock);
 for(let i=-6;i<=6;i++){
  B(X+i*.24,32.55,1.4,.2,.56,.14,edge);
  for(let k=0;k<3;k++){
   const t=i*3+k,x=X+i*.24+.078*(k-1),y=32.59+.14*Math.sin(7*t);
   const h=.14+.26*Math.cos(t*2.7)**2+.36*Math.sin(i*.65)**4;
   const mark=tris.length;
   turn(x,y,1.52,'da5120',.09,0,.115,h*.25,.068,h*.62,0,h);
   turn(x,y,1.52,'ffef98',.115,0,.12,h*.2,.06,h*.41,0,h*.53);
   const seen=new Set();
   for(let j=mark;j<tris.length;j++)for(const p of tris[j].slice(2))if(!seen.has(p)){
    seen.add(p);p[0]+=.105*Math.sin(t+5*p[2])*(p[2]-1.52)/h
   }
  }
 }
 turn(X,32.56,2,iron,.25,0,.38,.16,.34,.47,.4,.52,.33,.55,0,.47);
 for(const s of [-1,1])B(X+s*.28,32.56,2.45,.042,.042,1,iron);
 group('Hearth and cauldron');
 bench(151.5,39.5,5.7,false);
 for(let i=0;i<5;i++){
  jug(149.5+i,39.5,2.18,i%2?copper:rock);
  B(157.51,37.5,1.5+i*.86,.78,5.9,.09,oak);
  for(let j=0;j<8;j++)jug(157.44,35+j*.69,1.59+i*.86,[copper,'76815e',rock][(i+j)%3])
 }
 for(const y of [34.62,40.38])B(157.5,y,1.2,.73,.15,3.99,edge);
 for(let i=0;i<5;i++){
  const x=150+i*.75;
  B(x,39.5,3.61,.045,.045,1.01,iron);
  turn(x,39.5,3.32,i%2?iron:copper,.08,0,.21,.08,.235,.31,.19,.33,0,.12)
 }
 B(151.5,39.5,4.6,5.65,.18,.18,oak);
 for(const x of [149,154])B(x,39.5,4.78,.06,.06,1.42,iron);
 group('Kitchen and pantry')
}

// Interpretive church using the two height changes in front of zone 0-015.
let showChurch=true;
const naveBays=[64.5,69.5,74.5,79.5,85.5];
const churchGlass=['b4d2cd','517ea0','9d3e42','deb568','deebe1'];
function setChurch(on){
 showChurch=on;interiorLight.mask=-1;
 $('#walkChurch').checked=$('#modelChurch').checked=on;
 if(tour.open){tour.mesh=null;tour.changed=true;tourPaint()}else globalModel(false)
}
function churchArea(x,y){return showChurch&&x>=128&&x<144&&y>=63&&y<86}
function churchLight(fires,windows){
 for(let i=0;i<4;i++){
  const y=Math.floor((naveBays[i]+naveBays[i+1])/2);
  for(const x of [128,132,139,143])windows.push(x+256*y)
 }
 for(const x of [134,137])fires.push(x+256*63)
}
function churchMesh(covered=true,study=false){
 let mark=tris.length;
 function group(name){
  if(!study)return;
  for(let i=mark;i<tris.length;i++)tris[i][0]=name;
  mark=tris.length
 }
 const stone='d6b38d',trim='edc891',shade='c9a783',oak='945733',dark='6c4a26',gold='d6a652',red='882e32';
 const B=(x,y,z,w,d,h,c)=>box(x-w/2,y-d/2,z,x+w/2,y+d/2,z+h,c);
 const floor=y=>y<67?2.4:y<68?1.8:1.2;
 if(study){
  B(136,76.5,1,16,19,.2,'8bbfb0');B(136,67.5,1.2,16,1,.6,'8bbfb0');
  B(136,65.5,1,16,3,1.4,'8bbfb0');B(136,63.5,1,12,1,1.4,'8bbfb0')
 }
 group("Presbytery and floor");
 // A two-centred lancet. The glass, stone reveals and lead mullions share the same profile.
 function lancet(x,y,axis,side,z,r,h,left,right,foot,head){
  const pt=(a,b,c)=>axis?[x+side*b,y+a,z+c]:[x+a,y+side*b,z+c];
  const high=a=>h+Math.sqrt(Math.max(0,4*r*r-(Math.abs(a)+r)**2));
  // Build the surrounding wall around the profile, leaving an actual opening.
  const panel=(a,b,l,L)=>quad(stone,pt(a,0,l),pt(b,0,l),pt(b,0,L),pt(a,0,L));
  panel(left,-r,foot-z,head-z);panel(r,right,foot-z,head-z);
  panel(-r,r,foot-z,0);
  for(const a of [-r,r])quad(shade,pt(a,0,0),pt(a,.14,0),pt(a,.14,h),pt(a,0,h));
  for(let i=0;i<12;i++){
   const a=r*(i/6-1),b=r*((i+1)/6-1),A=high(a),C=high(b);
   quad(stone,pt(a,0,A),pt(b,0,C),pt(b,0,head-z),pt(a,0,head-z));
   const pane=i===0||i===11?1:i===1||i===10?3:i===5||i===6?1:4;
   quad(churchGlass[pane],pt(a,.032,0),pt(b,.032,0),pt(b,.032,C),pt(a,.032,A));
   quad(trim,pt(a,.15,A),pt(b,.15,C),pt(b,.15,C+.14),pt(a,.15,A+.14));
   quad(shade,pt(a,.02,A),pt(b,.02,C),pt(b,.15,C),pt(a,.15,A))
  }
  for(const sign of [-1,1]){
   const u=sign*r*.48;
   for(let j=0;j<5;j++){
    const v=(j+.5)*h/5;
    for(const [w,H,t,c] of [[.33,.106,.049,'384042'],[.296,.096,.056,churchGlass[j%2?1:2]],[.118,.041,.067,churchGlass[3]]]){
     quad(c,pt(u-w*r,t,v),pt(u,t,v-H*h),pt(u+w*r,t,v),pt(u,t,v+H*h))
    }
   }
  }
  for(const [size,t,c] of [[.32,.05,'384042'],[.28,.06,churchGlass[2]],[.15,.07,churchGlass[3]]]){
   const rose=i=>pt(size*r*Math.cos(i*Math.PI/8),t,h+r*(.66+size*Math.sin(i*Math.PI/8)));
   for(let i=0;i<16;i++)tris.push([0,c,pt(0,t,h+r*.66),rose(i),rose(i+1)])
  }
  for(const a of [-r,0,r]){
   const w=a?.085:.036;
   quad(trim,pt(a-w,.14,0),pt(a+w,.14,0),pt(a+w,.14,a?high(a)+.11:h),pt(a-w,.14,a?high(a)+.11:h))
  }
  for(const t of [0,.5,1])quad(t?dark:trim,pt(-r,.08,t*h),pt(r,.08,t*h),pt(r,.08,t*h+.045),pt(-r,.08,t*h+.045))
 }
 function columnAt(x,y){
  const z=floor(y);
  const rings=[[z,.38],[z+.16,.38],[z+.24,.31],[z+.32,.33],[z+.44,.255],[5.06,.22],[5.12,.28],[5.21,.25],[5.44,.37],[5.52,.38]];
  const p=(j,i)=>[x+rings[j][1]*Math.cos(i*Math.PI/8),y+rings[j][1]*Math.sin(i*Math.PI/8),rings[j][0]];
  for(let j=1;j<rings.length;j++)for(let i=0;i<16;i++)quad(j===5?stone:shade,p(j-1,i),p(j-1,i+1),p(j,i+1),p(j,i));
  B(x,y,5.52,.79,.79,.15,trim)
 }
 for(const x of [132.5,139.5]){
  const side=x<136?1:-1;
  for(const y of naveBays){
   columnAt(x,y);
   if(covered)B(x+side*.22,y,5.65,.23,.35,3.55,trim)
  }
  for(let i=0;i<4;i++){
   const a=naveBays[i],b=naveBays[i+1],m=(a+b)/2,r=(b-a)/2;
   const arc=(j,t,lift=0)=>[x+t,m-r*Math.cos(j*Math.PI/20),5.65+2.15*Math.sin(j*Math.PI/20)+lift];
   for(let j=0;j<20;j++){
    quad(shade,arc(j,-.22),arc(j+1,-.22),arc(j+1,.22),arc(j,.22));
    for(const t of [-.22,.22]){
     const p=arc(j,t,.21),q=arc(j+1,t,.21);
     quad(trim,arc(j,t),arc(j+1,t),q,p);
     if(covered)quad(stone,p,q,[q[0],q[1],8.12],[p[0],p[1],8.12])
    }
   }
   if(covered){
    lancet(x+side*.22,m,1,side,8.35,.58,1.42,-r,r,8.12,12.31);
    lancet(x<136?128:144,m,1,side,3.72,.81,1.92,i===0?-r-.5:-r,i===3?r+.5:r,1.2,8.05)
   }
  }
 }
 group("Nave and arcades");
 if(covered){
  for(const y of [64.5,85.5]){
   for(const x of [128,139.5])quad(stone,[x,y,5.5],[x+4.5,y,5.5],[x+4.5,y,8.07],[x,y,8.07]);
   for(const i of [-1,0,1])lancet(136+1.68*i,y,0,y<70?1:-1,6.34,.68,i?2.7:3.74,i===-1?-1.82:-.84,i===1?1.82:.84,5.5,12.34)
  }
  group("End windows");
  const old=masonry;masonry=true;
  try{
   for(let i=0;i<4;i++)for(const [x,w,h,r] of [[128,4.5,5.65,2.15],[132.5,7,9.2,3.1],[139.5,4.5,5.65,2.15]]){
    const y=naveBays[i];ceilingMesh([0,0,x,y,w,naveBays[i+1]-y,1.2,h,r,.2,'groin'],0,1,16)
   }
  }finally{masonry=old}
  for(const [a,b,z] of [[63,64.5,7.2],[85.5,86,6.2]])quad(stone,[128,a,z],[144,a,z],[144,b,z],[128,b,z])
 }
 group("Groin vaults");
 // Inlaid procession path follows both floor changes.
 for(const [a,b,z] of [[64,67,2.4],[67,68,1.8],[68,86,1.2]]){
  const strip=(x,X,c)=>quad(c,[x,a,z+.012],[X,a,z+.012],[X,b,z+.012],[x,b,z+.012]);
  strip(134.83,137.17,'7c3734');
  for(const x of [134.88,134.99,136.98,137.09])strip(x,x+.03,'cda56c')
 }
 for(const [y,z] of [[67,1.8],[68,1.2]]){
  quad('7c3734',[134.83,y+.009,z],[137.17,y+.009,z],[137.17,y+.009,z+.61],[134.83,y+.009,z+.61])
 }
 // Stalls stand between route lines, facing the processional aisle.
 for(const side of [-1,1])for(const y of [65.5,66.5,67.5,68.5,69.5,70.5]){
  const x=136+side*2.5,z=floor(y);
  B(x,y,z,.70,.80,.13,dark);B(x+side*.28,y,z,.10,.82,1.86,dark);
  B(x+side*.214,y,z+.7,.04,.62,.97,oak);
  for(const a of [-.24,.24])B(x+side*.176,y+a,z+.76,.04,.027,.88,'c58e50');
  for(const H of [.75,1.62])B(x+side*.176,y,z+H,.04,.5,.036,'c58e50');
  B(x,y,z+.46,.67,.78,.105,oak);B(x+side*.14,y,z+1.82,.46,.86,.11,oak);
  for(const a of [-.36,.36]){
   B(x,y+a,z,.6,.078,.81,dark);B(x,y+a,z+.81,.69,.095,.075,oak);
   B(x+side*.19,y+a,z+.85,.08,.08,.97,oak)
  }
 }
 group("Choir");
 // The mensa and reredos stay in the untraversed strip at y=63.
 B(136,63.47,2.4,4.6,.87,.13,shade);
 B(136,63.5,2.53,3.72,.67,.82,stone);B(136,63.5,3.35,4.16,.83,.15,trim);
 B(136,63.909,2.6,2.42,.022,.86,red);
 B(136,63.928,2.71,.075,.016,.65,gold);B(136,63.928,3.09,.45,.016,.071,gold);
 B(136,63.11,3.49,3.08,.12,1.74,dark);
 for(const i of [-1,0,1]){
  B(136+i,63.16,3.58,.91,.05,1.54,i?red:'29445b');
  B(136+i,63.21,3.65,.07,.07,1.35,gold);B(136+i,63.21,4.54,.56,.07,.072,gold)
 }
 for(const x of [134.5,135.5,136.5,137.5])B(x,63.207,3.54,.052,.055,1.72,gold);
 B(136,63.1,5.23,3.27,.2,.11,gold);
 for(const side of [-1,1])for(let i=0;i<3;i++){
  const x=136+side*(1.32+i*.29),h=.44+i*.12;
  B(x,63.66,3.5,.19,.19,.07,gold);B(x,63.66,3.57,.055,.055,h,gold);
  B(x,63.66,3.57+h,.09,.09,.31,'f6d69d');B(x,63.66,3.88+h,.064,.064,.13,'ffef98')
 }
 group("Altar");
}

// Plan hypotheses [zone, x, y, width, depth, floor]. The central void has no route anchors.
const courts=[[0,48,64,16,16,1.2],[4,128,16,16,16,1.2],[8,98,52,22,12,1.2],[9,181,36,9,12,0],[10,70,112,12,10,0],[11,48,98,10,20,1.2],[12,192,34,16,14,0]];
let showCourts=true;
function setCourts(on){
 showCourts=on;
 $('#walkCourt').checked=$('#modelCourt').checked=on;
 interiorLight.mask=-1;
 if(tour.open){tour.mesh=null;tour.changed=true;tourPaint()}else globalModel(false)
}
function courtEdge(x,y,dx,dy){
 return showCourts&&((dx&&(y===64||y===80)&&x>=48&&x<64)||(dy&&(x===48||x===64)&&y>=64&&y<80))
}
function courtCeiling(x,y,w,d,h,col){
 const cuts=courts.slice(1).filter(([,a,b,W,D])=>x<a+W&&x+w>a&&y<b+D&&y+d>b);
 if(!cuts.length)return false;
 const xs=[x,x+w],ys=[y,y+d];
 for(const [,a,b,W,D] of cuts){
  for(const u of [a,a+W])if(u>x&&u<x+w)xs.push(u);
  for(const v of [b,b+D])if(v>y&&v<y+d)ys.push(v)
 }
 xs.sort((a,b)=>a-b);ys.sort((a,b)=>a-b);
 for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++){
  const a=xs[i-1],A=xs[i],b=ys[j-1],B=ys[j];
  if(a===A||b===B)continue;
  if(!cuts.some(([,u,v,W,D])=>a>=u&&a<u+W&&b>=v&&b<v+D))quad(col,[a,b,h],[a,B,h],[A,B,h],[A,b,h])
 }
 return true
}
function courtLight(floor,cover){
 for(const [id,x,y,w,d] of courts)for(let i=0;i<w;i++)for(let j=0;j<d;j++){
  const k=x+i+256*(y+j);floor[k]=1;
  cover[k]=Number(id?j<3:i<2||j<2||i>=w-2||j>=d-2)
 }
}
function drawCourt([id,x,y,w,d,z]){
 let seed=1801+id;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const B=(u,v,h,W,D,H,c)=>box(u-W/2,v-D/2,z+h,u+W/2,v+D/2,z+h+H,c);
 const cap='edc891',rock='d6b38d',tan='c9a783',oak='945733';
 function lathe(u,v,profile,c,n=12){
  const pt=(i,[h,r])=>[u+r*Math.cos(i*2*Math.PI/n),v+r*Math.sin(i*2*Math.PI/n),z+h];
  for(let j=1;j<profile.length;j++)for(let i=0;i<n;i++)quad(c,pt(i,profile[j-1]),pt(i+1,profile[j-1]),pt(i+1,profile[j]),pt(i,profile[j]))
 }
 function tree(u,v,H,R){
  lathe(u,v,[[0,.07],[H*.5,.044]],oak,7);
  // Narrow, uneven crown with overlapping spray clusters.
  const rings=[.21,.69,.86,.92,.84,.75,.66,.54,.39,.19,.015].map((r,k)=>
   Array.from({length:11},(_,i)=>{
    const a=2*Math.PI*i/11+.13*k,d=R*r*(.945+.11*rand());
    return [u+d*Math.cos(a),v+d*Math.sin(a),z+H*(.13+.086*k+.014*rand())]
   }));
  for(let j=1;j<rings.length;j++)for(let i=0;i<11;i++){
   const k=(i+1)%11;
   quad(['36573b','395c3d','3d603e','355637'][Math.floor(rand()*4)],rings[j-1][i],rings[j-1][k],rings[j][k],rings[j][i])
  }
 }
 function herbs(u,v,r){
  for(let i=0;i<24;i++){
   const a=rand()*6.28,h=.16+rand()*.28,s=r*(.4+rand()*.6);
   const P=(m,t)=>[u+Math.cos(a)*s*t+Math.sin(a)*m,v+Math.sin(a)*s*t-Math.cos(a)*m,z+.15+h*t];
   tris.push([0,['687c39','809047','486836','a59d52'][i%4],P(-.055,0),P(.055,0),P(0,1)])
  }
 }
 function well(u,v,r){
  const a=r/.86;
  lathe(u,v,[[0,r],[.11*a,r],[.15*a,r*.88],[.76*a,r*.88],[.8*a,r],[.95*a,r],[.95*a,.7*r],[.18*a,.7*r]],tan,20);
  lathe(u,v,[[.2*a,.7*r],[.2*a,0]],'32686a',20);
  for(const sign of [-1,1])B(u+sign*r*.88,v,.88*a,.12*a,.14*a,1.47*a,oak);
  B(u,v,2.25*a,2.2*r,.2*a,.16*a,oak);
  B(u,v,.24*a,.028,.028,2.04*a,'af9258');
  lathe(u,v,[[1.10*a,.14*a],[1.38*a,.19*a],[1.39*a,.15*a]],oak)
 }
 function arcade(X,Y,ax,ay,L,N,depth,central){
  const p=(u,v,h)=>[X+ax*u-ay*v,Y+ay*u+ax*v,z+h];
  const q=(c,...a)=>quad(c,...a.map(b=>p(...b)));
  const span=L/N,base=2.24,top=base+span*.5+.35;
  for(let i=0;i<=N;i++){
   const [u,v]=p(Math.round(i*span),0,0);
   if(!central||i<N){
    B(u,v,0,.49,.49,.17,tan);
    lathe(u,v,[[.17,.23],[.23,.23],[.31,.158],[base-.34,.128],[base-.29,.17],[base-.23,.145],[base-.10,.234]],rock);
    B(u,v,base-.12,.50,.50,.15,cap)
   }
   if(!i)continue;
   const left=Math.round(span*(i-1)),right=Math.round(span*i),mid=(left+right)/2,r=(right-left)/2-.155;
   const arc=(j,t,b)=>[mid-(r+b)*Math.cos(Math.PI*j/16),t,base+(r+b)*Math.sin(Math.PI*j/16)];
   for(let j=0;j<16;j++){
    const k=j+1;
    q(tan,arc(j,-.155,0),arc(k,-.155,0),arc(k,.155,0),arc(j,.155,0));
    for(const t of [-.155,.155]){
     const A=arc(j,t,.15),C=arc(k,t,.15);
     q(j%4===0?cap:rock,arc(j,t,0),arc(k,t,0),C,A);
     q(tan,A,C,[C[0],t,top],[A[0],t,top])
    }
   }
   const a=left,b=right;
   q(oak,[a,.24,top],[b,.24,top],[b,-depth,top+.38],[a,-depth,top+.38]);
   q('934d38',[a,.31,top+.13],[b,.31,top+.13],[b,-depth,top+.51],[a,-depth,top+.51]);
   q('78452f',[a,.31,top],[b,.31,top],[b,.31,top+.14],[a,.31,top+.14]);
   q('c9a783',[a,-depth,top+.37],[b,-depth,top+.37],[b,-depth,5],[a,-depth,5]);
   for(const e of [a,a+.09])q('78452f',[e,.26,top-.12],[e,.26,top],[e,-depth,top+.38],[e,-depth,top+.26])
  }
 }
 if(!id){
  B(56,72,-.16,16,16,.16,'8bbfb0');
  for(const [u,v,a,b] of [[50,66,1,0],[62,66,0,1],[62,78,-1,0],[50,78,0,-1]])arcade(u,v,a,b,12,4,2,true);
  for(const u of [53,59])for(const v of [69,75]){
   B(u,v,0,3.98,3.98,.14,tan);B(u,v,.14,3.68,3.68,.03,'667644');
   tree(u,v,3.25+rand()*.65,.62);
   for(let i=0;i<41;i++)herbs(u+rand()*3.14-1.57,v+rand()*3.14-1.57,.26)
  }
  // Continuous terracotta hip strips at the corners of the cloister roof.
  for(const a of [-1,1])for(const b of [-1,1]){
   const u=56+a*6,v=72+b*6;
   const C=(i,j)=>[u+a*i,v+b*j,z+4.22+.19*Math.max(i,j)];
   quad('934d38',C(0,0),C(2,0),C(2,2),C(0,2))
  }
  well(56,72,.86)
 }else{
  arcade(x+.5,y+2.5,1,0,w-1,({4:5,8:7,9:2,10:3,11:3,12:5})[id],2.5,false);
  for(const u of [x+1.5,x+w-1.5])for(const v of [y+d-1.5,y+4.5]){
   B(u,v,0,.63,.63,.16,tan);herbs(u,v,.29);tree(u,v,2+rand(),.32)
  }
  if(id===4||id===12)well(x+Math.floor(w/2)+.5,y+Math.floor(d/2)+.5,.37)
 }
}

// The same world-space mesh serves both directions of travel.
let joinedLandings=true;
function landingAt(eye){
 if(!tour.envelope||!stoneStairs)return null;
 for(const g of flights()){
  if(eye.floor!==g.f&&eye.floor!==g.f+1)continue;
  const u=(g.dy?eye.x-g.x:eye.y-g.y),v=(eye.x-g.x)*g.dx+(eye.y-g.y)*g.dy;
  if(u<.25||u>g.w-.25||v< -5||v>5)continue;
  if(eye.floor===g.f&&v>0||eye.floor===g.f+1&&v< -1)continue;
  if(Math.abs(eye.z-1.62-g.h*.6) > 3.05)continue;
  return g
 }
 return null
}
function otherLanding(){
 const g=landingAt(tourPosition());if(!g)return;
 const up=walkPoints[tour.node][0]===g.f,k=up?2:-1;
 const u=Math.floor(g.w/2);
 const id=walkAnchor(g.f+Number(up),g.x+g.dx*k+(g.dy?u:0),g.y+g.dy*k+(g.dx?u:0));
 if(!walkOK(id))return;
 tourStop();tour.step=null;tour.node=id;tour.pitch=up?-.42:.10;
 tour.yaw=Math.atan2(g.dy,g.dx)+(up?Math.PI:0);
 $('#walkPlace').value='free';tourPlan();tourPaint()
}
function landingHalf(out,faces,g,upper){
 const axis=g.dx?0:1,cut=axis?g.y:g.x,dir=upper?-1:1;
 // Clip only the triangles crossing the common vertical section.
 for(const tri of faces){
  const [label,c,a,b,d]=tri;
  if([a,b,d].every(p=>Math.abs(p[0]-g.x)>48&&Math.sign(p[0]-g.x)===Math.sign(a[0]-g.x))||
     [a,b,d].every(p=>Math.abs(p[1]-g.y)>48&&Math.sign(p[1]-g.y)===Math.sign(a[1]-g.y)))continue;
  const A=dir*(a[axis]-cut),B=dir*(b[axis]-cut),D=dir*(d[axis]-cut);
  if(Math.max(A,B,D)<=0)continue;
  if(Math.min(A,B,D)>=0){out.push(tri);continue}
  const poly=[],pts=[a,b,d],v=[A,B,D];
  for(let i=0;i<3;i++){
   const j=(i+1)%3;
   if(v[i]>=0)poly.push(pts[i]);
   if(v[i]*v[j]<0){
    const t=v[i]/(v[i]-v[j]);
    poly.push(pts[i].map((p,k)=>p+t*(pts[j][k]-p)))
   }
  }
  for(let i=2;i<poly.length;i++)out.push([label,c,poly[0],poly[i-1],poly[i]])
 }
}
function joinLanding(g){
 const both=[];
 for(const f of [g.f,g.f+1]){
  globalModel(false,f,true,g);
  walkShell(f,true);
  if(f===g.f)landingReturns(g);
  if(interiorLight.enabled){lightGrid();visitCandles(f)}
  landingHalf(both,tris,g,f!==g.f)
 }
 tris=both;
 const start=tris.length;
 buildFlight(g,0,true);
 const {x,y,w,dx,dy,h}=g;
 const P=(u,v,z)=>[x+dx*v+(dy?u:0),y+dy*v+(dx?u:0),.6*h+z];
 // Stone returns behind the parapets, leaving the full centre passage open.
 for(const u of [0,w]){
  if(g.f!==1)quad('d6b38d',P(u,-1,.19),P(u,1.94,1.96),P(u,1.94,3.64),P(u,-1,1.88));
  const edge=u===0?-1:1;
  for(const v of [-1,1.94]){
   const z=.6*v;
   quad('c9a783',P(u,v,z-.3),P(u+edge*.18,v,z-.3),P(u+edge*.18,v,z+2.49),P(u,v,z+2.49))
  }
 }
 for(let i=start;i<tris.length;i++){
  const t=tris[i];t[0]='Level '+(g.f+Number(t[2][2]+t[3][2]+t[4][2]>=3*.6*h))
 }
}
// Exposed edges of the elevated galleries. The lateral exits at y=39 and y=105..107 remain open.
function landingReturns(g){
 const {x,y,h,w}=g,H=.6*h,start=tris.length;
 if(g.f===1){
  // The mapped stair approaches a void on its east side.
  quad('d6b38d',[96,39,H-1.8],[96,41,H-1.8],[96,41,H+5.4],[96,39,H+5.4]);
 }else if(g.dy===-1){
  const west=x===23,Y=west?42:108,X=west?20:23,W=west?6:7,base=H-.6;
  const Q=(c,...p)=>quad(c,...p.map(([u,v,z])=>[X+u,Y+v,base+z]));
  // The upper return meets the existing canopy three cells behind the stair.
  Q('d6b38d',[0,y+3-Y,6],[0,0,6],[W,0,6],[W,y+3-Y,6]);
  Q('d6b38d',[0,0,0],[W,0,0],[W,0,6],[0,0,6]);
  const end=(u,a,b)=>Q('d6b38d',[u,a-Y,0],[u,b-Y,0],[u,b-Y,6],[u,a-Y,6]);
  end(W,west?40:y+1,Y);
  if(west){end(W,y+1,38);end(x-X,y+1,38)}
  // Shallow blind arcade on the end wall, clear of the last row of route anchors.
  const span=W/3;
  for(let i=0;i<4;i++){
   const u=X+span*i;
   stoneBlock(u-.105,Y-.23,base,u+.105,Y+.01,base+2.62,'c9a783');
   stoneBlock(u-.17,Y-.29,base+2.47,u+.17,Y+.01,base+2.65,'edc891');
   if(i===3)continue;
   const arc=(j,r,v)=>[span*(i+.5)-r*Math.cos(j*Math.PI/16),v,2.63+r*Math.sin(j*Math.PI/16)];
   for(let j=0;j<16;j++){
    const r=span/2-.115;
    Q('c9a783',arc(j,r,-.20),arc(j+1,r,-.20),arc(j+1,r+.18,-.20),arc(j,r+.18,-.20));
    for(const R of [r,r+.18])Q('d6b38d',arc(j,R,-.20),arc(j+1,R,-.20),arc(j+1,R,0),arc(j,R,0))
   }
  }
  stoneBlock(X,Y-.32,base,X+W,Y,base+.24,'c9a783')
 }
 for(let i=start;i<tris.length;i++)tris[i][0]='Walk envelope '+g.f
}

// Bundle adjacent lanes. Local u spans the stair, v increases uphill.
let stoneStairs=true;
function changeStairs(on){
 stoneStairs=on;$('#modelStairs').checked=$('#walkStairs').checked=on;
 if(tour.open){tour.mesh=null;tour.changed=true;tourPaint()}else globalModel(false)
}
function flights(){
 const groups=[];
 for(const [f,x,y,dx,dy,,,h] of spatial.stairs){
  const u=dx?y:x;
  let g=groups.find(g=>g.f===f&&g.dx===dx&&g.dy===dy&&g.h===h&&(dx?g.x===x:g.y===y)&&u>=g.u-1&&u<=g.u+g.w);
  if(!g){groups.push({f,x,y,dx,dy,h,u,w:1});continue}
  g.u=Math.min(g.u,u);g.w++;if(dx)g.y=g.u;else g.x=g.u
 }
 return groups
}
function stairCuts(f,faces,visible){
 for(const g of flights()){
  if((f!==g.f&&f!==g.f+1)||!visible(g.x,g.y))continue;
  for(let i=0;i<g.w;i++)for(let k=0;k<=2;k++){
   const X=g.x+g.dx*k+(g.dy?i:0),Y=g.y+g.dy*k+(g.dx?i:0);
   if(k===2&&f===g.f)continue;
   faces.delete(X+256*Y)
  }
 }
}
function buildFlight(g,offset=0,arch=true){
 const {x,y,dx,dy,w,h}=g,H=.6*h+offset;
 const P=(u,v,z)=>[x+dx*v+(dy?u:0),y+dy*v+(dx?u:0),H+z];
 const Q=(c,...pts)=>quad(c,...pts.map(p=>P(...p)));
 const block=(u,U,v,V,z,Z,c)=>{
  const a=P(u,v,z),b=P(U,V,Z);
  stoneBlock(Math.min(a[0],b[0]),Math.min(a[1],b[1]),a[2],Math.max(a[0],b[0]),Math.max(a[1],b[1]),b[2],c)
 };
 // Each third riser matches one original route height. The worn lip is a shallow bevel.
 for(let i=0;i<9;i++){
  const a=-1+i/3,b=-1+(i+1)/3,z=(i-2)*.2;
  for(let j=0;j<2*w;j++){
   const u=j/2,U=u+.5;
   const lip=t=>z-.014-.017*Math.sin(Math.PI*t/w)**2;
   Q('c9a783',[u,a,z-.20],[U,a,z-.20],[U,a,lip(U)],[u,a,lip(u)]);
   Q('edc891',[u,a,lip(u)],[U,a,lip(U)],[U,a+.047,z],[u,a+.047,z]);
   Q('d6b38d',[u,a+.047,z],[U,a+.047,z],[U,b,z],[u,b,z])
  }
  for(const u of [0,w])Q('a87852',[u,a,.6*a-.24],[u,b,.6*b-.24],[u,b,z],[u,a,z])
 }
 Q('c9a783',[0,-1,-.84],[w,-1,-.84],[w,2,.96],[0,2,.96]);
 for(const v of [-1,2])Q('a87852',[0,v,.6*v-.24],[w,v,.6*v-.24],[w,v,.6*v],[0,v,.6*v]);
 for(const v of [-1.6,2]){
  const z=v<0?-.6:1.2;
  Q('d6b38d',[0,v,z+.009],[w,v,z+.009],[w,v+.6,z+.009],[0,v+.6,z+.009]);
  if(v>0)Q('a87852',[0,v,z-.15],[w,v,z-.15],[w,v+.6,z-.15],[0,v+.6,z-.15])
 }
 for(const u of [0,w-.16]){
  const U=u+.16;
  for(const t of [u,U])Q('c9a783',[t,-1,-.61],[t,1.94,1.14],[t,1.94,1.99],[t,-1,.23]);
  for(const t of [u-.025,U+.025])Q('a87852',[t,-1,.23],[t,1.94,1.99],[t,1.94,2.1],[t,-1,.34]);
  Q('edc891',[u-.025,-1,.34],[U+.025,-1,.34],[U+.025,1.94,2.1],[u-.025,1.94,2.1]);
  for(const v of [-.89,1.83]){
   const z=.6*v;
   block(u-.035,U+.035,v-.12,v+.12,z-.19,z+1,'c9a783');
   block(u-.066,U+.066,v-.145,v+.145,z+1,z+1.095,'edc891')
  }
 }
 if(!arch)return;
 // Inclined barrel vault between the two spring lines.
 const arc=(i,v,r)=>{const a=Math.PI*i/20;return [w/2-(w/2+r)*Math.cos(a),v,2.48+.6*v+(.29*w+r)*Math.sin(a)]};
 for(let i=0;i<20;i++){
  const j=i+1;
  Q('d6b38d',arc(i,-1,0),arc(j,-1,0),arc(j,1.94,0),arc(i,1.94,0));
  Q('c9a783',arc(i,-1,.13),arc(j,-1,.13),arc(j,1.94,.13),arc(i,1.94,.13));
  for(const v of [-1,1.94])Q('edc891',arc(i,v,0),arc(j,v,0),arc(j,v,.13),arc(i,v,.13))
 }
 // Recessed stone spandrels screen the open sides of the narrow library stair.
 if(g.f===1)for(const u of [0,w]){
  Q('c9a783',[u,-1,.19],[u,1.94,1.96],[u,1.94,3.64],[u,-1,1.88])
 }
 for(const u of [0,w-.14]){
  for(const v of [-.89,1.83])block(u,u+.14,v-.09,v+.09,.6*v+1.08,.6*v+2.49,'d6b38d');
  for(const t of [u,u+.14])Q('edc891',[t,-1,1.77],[t,1.94,3.54],[t,1.94,3.68],[t,-1,1.91]);
  Q('c9a783',[u,-1,1.77],[u+.14,-1,1.77],[u+.14,1.94,3.54],[u,1.94,3.54])
 }
}
// Look through the stairwell into the next level. Limit the preview to the far side of the landing.
function stairOutlook(f){
 const start=tris.length;
 for(const g of flights()){
  if(f!==g.f)continue;
  const {x,y,dx,dy,w,h}=g;
  const upper=f+1,datum=h*.6,top=datum+5.4;
  const floors=new Map(spatial.floors[upper].map(([a,b,z])=>[a+256*b,6.6*upper+.6*z]));
  const walls=new Map(spatial.facades[upper].map(([a,b,z])=>[a+256*b,6.6*upper+z]));
  const P=(u,v,z)=>[x+dx*v+(dy?u:0),y+dy*v+(dx?u:0),z];
  const key=(u,v)=>{const [a,b]=P(u+.5,v+.5,0);return Math.floor(a)+256*Math.floor(b)};
  const height=(u,v)=>walls.get(key(u,v))??floors.get(key(u,v));
  for(let v=2;v<15;v++)for(let u=-9;u<w+9;u++){
   const z=height(u,v);
   if(z===undefined)continue;
   if(v>4||u<0||u>=w)quad('8bbfb0',P(u,v,z),P(u+1,v,z),P(u+1,v+1,z),P(u,v+1,z));
   const H=Math.max(top,z+3.8);
   quad('d6b38d',P(u,v,H),P(u,v+1,H),P(u+1,v+1,H),P(u+1,v,H));
   for(const [a,b] of [[0,1],[1,0],[-1,0],[0,-1]]){
    if(v===2&&b<0)continue;
    const Z=height(u+a,v+b),i=u+Number(a===1),j=v+Number(b===1);
    const edge=(l,r,c)=>quad(c,P(i,j,l),P(i+Math.abs(b),j+Math.abs(a),l),P(i+Math.abs(b),j+Math.abs(a),r),P(i,j,r));
    if(Z===undefined)edge(z,H,'b06c48');
    else{
     if(Z<z)edge(Z,z,'c9a783');
     if(Math.max(top,Z+3.8)<H)edge(Math.max(top,Z+3.8),H,'d6b38d')
    }
   }
  }
 }
 for(let i=start;i<tris.length;i++)tris[i][0]='Walk envelope '+(f+1)
}

// The connector is repeated on both levels. Never replace a different
// walkable surface below the upper landing.
function stairFaces(f,faces){
 for(const [l,x,y,dx,dy,from,to,level] of spatial.stairs){
  if(f!==l&&f!==l+1)continue;
  for(const k of [-1,0,1]){
   const X=x+dx*k,Y=y+dy*k;
   faces.set(X+256*Y,[(level+k)*.6,0])
  }
 }
}
function walkShell(f,joining=false){
 const start=tris.length,heights=new Map();
 for(const [l,x,y,w,d,h,rule] of spatial.shellPanels){
  if(f!==l)continue;
  if(!f&&churchArea(x,y)&&x+w<=144&&y+d<=86)continue;
  const col=rule==='upper'&&!f?'a87449':'d6b38d';
  if(f||!showCourts||!courtCeiling(x,y,w,d,h,col))quad(col,[x,y,h],[x,y+d,h],[x+w,y+d,h],[x+w,y,h]);
  for(let i=0;i<w;i++)for(let j=0;j<d;j++)heights.set(x+i+256*(y+j),h)
 }
 for(const [l,x,y,dx,dy,lo,hi,kind] of spatial.shellEdges){
  if(f===l&&(f||!churchArea(x,y))&&(f||!courtEdge(x,y,dx,dy)))quad(kind==='boundary'?'b06c48':'c9a783',[x,y,lo],[x+dx,y+dy,lo],[x+dx,y+dy,hi],[x,y,hi])
 }
 // A coved plaster return along the inside of long wall/ceiling joints.
 const joints=new Map();
 for(const [l,x,y,dx,dy,lo,hi,kind] of spatial.shellEdges){
  if(l!==f||(!f&&churchArea(x,y))||(!f&&courtEdge(x,y,dx,dy))||hi-lo<.55||kind==='change')continue;
  const sign=heights.get(x+256*y)===hi?1:-1;
  const key=[dx,dx?y:x,hi,sign].join('/');
  if(!joints.has(key))joints.set(key,[]);
  joints.get(key).push(dx?x:y)
 }
 for(const [key,starts] of joints){
  const [horizontal,fixed,cap,sign]=key.split('/').map(Number);
  starts.sort((a,b)=>a-b);
  for(let i=0;i<starts.length;){
   const a=starts[i++];while(i<starts.length&&starts[i]===starts[i-1]+1)i++;
   const b=starts[i-1]+1;
   if(b-a<2)continue;
   const point=(u,j)=>{
    const angle=j*Math.PI/10;
    const v=fixed+sign*.23*(1-Math.cos(angle)),z=cap-.23*(1-Math.sin(angle));
    return horizontal?[u,v,z]:[v,u,z]
   };
   for(let j=0;j<5;j++)quad('d6b38d',point(a,j),point(b,j),point(b,j+1),point(a,j+1))
  }
 }
 // Follow the barrel or groin curve at the junction with a lower ceiling.
 const walls=new Map(spatial.facades[f].map(([x,y,h])=>[x+256*y,6.6*f+h]));
 for(const [l,t,x,y,w,d,g,h,r,s,kind] of spatial.ceilings){
  if(l!==f)continue;
  const pos=(u,v,z)=>[x+(t?v:u),y+(t?u:v),z];
  for(let side=0;side<4;side++){
   const length=side<2?w:d,far=side%2;
   const edge=(u,out,z)=>side<2?pos(u,far?d+out:-out,z):pos(far?w+out:-out,u,z);
   const cap=u=>6.6*f+h+(kind==='groin'||side<2?r*Math.sqrt(Math.max(0,1-(2*u/length-1)**2)):0);
   const n=r?24:Math.ceil(length);
   for(let j=0;j<n;j++){
    const a=length*j/n,b=length*(j+1)/n;
    const [X,Y]=edge((a+b)/2,.1,0),k=Math.floor(X)+256*Math.floor(Y);
    const z=heights.get(k)??walls.get(k);
    if(z===undefined)continue;
    const A=cap(a),B=cap(b);
    if(Math.max(Math.abs(z-A),Math.abs(z-B))<.01)continue;
    const low=Math.max(z,6.6*f+g+3.5);
    quad('d6b38d',edge(a,0,A),edge(b,0,B),edge(b,0,low),edge(a,0,low))
   }
  }
 }
 // Carry the wall head across both discrete leaf positions.
 if(!f){
  const done=new Set();
  for(const [x,y,a,t] of routing.doors)for(const d of [a,a+t]){
   const [dx,dy]=[[1,0],[0,-1],[-1,0],[0,1]][(d+4)%4];
   for(let i=0;i<3;i++){
    const X=x+dx*i,Y=y+dy*i,k=X+Y*256;
    if(done.has(k)||!walls.has(k))continue;
    done.add(k);
    const head=(t?1.2:0)+2.86;
    quad('c9a783',[X,Y,head-.01],[X,Y+1,head-.01],[X+1,Y+1,head-.01],[X+1,Y,head-.01])
   }
  }
 }
 const upper=new Map((spatial.floors[f+1]||[]).map(([x,y,h])=>[x+256*y,(11*f+11+h)*.6]));
 const canopy=new Map(),landings=new Set(),groundCells=new Set(spatial.floors[f].map(([x,y])=>x+256*y));
 const safe=new Map();
 for(const [l,u,v,z] of routing.points)if(f===l)
  for(const a of [u-1,u])for(const b of [v-1,v]){
   const k=a+256*b;safe.set(k,Math.max(safe.get(k)||0,z*.6+2.1))
  }
 for(const [l,x,y,dx,dy,from,to,level] of spatial.stairs){
  if(f!==l&&f!==l+1)continue;
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
   const k=x+i+256*(y+j);
   canopy.set(k,level*.6+5.4);if(f===l+1)landings.add(k)
  }
  if(!stoneStairs)for(const k of [-1,0,1]){
   const X=x+k*dx,Y=y+k*dy,z=(level+k)*.6+.008;
   const P=(u,v)=>[X+(dx?v:u),Y+(dy?v:u),z];
   quad('e3b57f',P(0,.9),P(1,.9),P(1,1),P(0,1))
  }
  if(l===f&&!joining){
   for(let k=stoneStairs?3:2;k<=4;k++){
    const X=x+k*dx,Y=y+k*dy,z=upper.get(X+256*Y);
    if(z===undefined)break;
    box(X,Y,z-(k===2?.6:.16),X+1,Y+1,z,'8bbfb0')
   }
  }
 }
 for(const [k,h] of canopy){
  const x=k%256,y=Math.floor(k/256);
  quad('a87449',[x,y,h],[x,y+1,h],[x+1,y+1,h],[x+1,y,h]);
  for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
   const neighbour=k+dx+256*dy;
   if(canopy.has(neighbour))continue;
   let H=heights.get(neighbour);
   if(H===undefined&&landings.has(k)&&!groundCells.has(neighbour)&&!safe.has(neighbour)){
    // Return the exposed side of an upper landing down to the adjacent wall or stair base.
    H=walls.get(neighbour)??(h-6.6);
    if(H<h){
     const u=x+Number(dx===1),v=y+Number(dy===1),U=u+Math.abs(dy),V=v+Math.abs(dx);
     quad('d6b38d',[u,v,H],[U,V,H],[U,V,h],[u,v,h])
    }
    continue
   }
   if(H===undefined||H===h)continue;
   const X=x+Number(dx===1),Y=y+Number(dy===1),u=X+Math.abs(dy),v=Y+Math.abs(dx);
   // Close both directions of a stair head without lowering it into a route.
   const z=Math.max(H,safe.get(k)||0,safe.get(k+dx+256*dy)||0);
   if(z>Math.max(h,H)+.001)continue;
   quad('c9a783',[X,Y,h],[u,v,h],[u,v,z],[X,Y,z])
  }
 }
 for(let i=start;i<tris.length;i++)tris[i][0]='Walk envelope '+f
}

// The same anchors, movement edges and door masks drive routing and the tour.
const tour={open:false,envelope:true,keys:new Set(),yaw:0,pitch:0,node:routing.start,step:null,auto:false,raf:0,stamp:0,mask:0,mesh:null,drag:null};
const walkPoints=routing.points;
function walkOK(i,mask=doorBits){return !!(walkPoints[i]?.[5]&(1<<mask))}
function walkNext(i,dx,dy,mask=doorBits){
 const [,x,y]=walkPoints[i];
 return walkPoints[i][6].find(j=>walkOK(j,mask)&&!mealBlocked(walkPoints[i],walkPoints[j])&&walkPoints[j][1]===x+dx&&walkPoints[j][2]===y+dy)
}
function walkAnchor(f,x,y){
 let id,dist=Infinity;
 walkPoints.forEach(([l,u,v],i)=>{
  const d=(u-x)**2+(v-y)**2;
  if(l===f&&walkOK(i)&&d<dist){dist=d;id=i}
 });return id
}
function tourScene(f,landing=null){
 const old=[tris,coarse,doorPins,masonry,stoneDetail],flags=['#gprops','#facades','#showDoors'];
 const state=flags.map(k=>$(k).checked);
 try{
  masonry=true;for(const k of flags)$(k).checked=true;
  if(landing)joinLanding(landing);else{
  globalModel(false,f,true);
  if(tour.envelope){walkShell(f);if(stoneStairs&&f<2){stairOutlook(f);if(joinedLandings)for(const g of flights())if(g.f===f)landingReturns(g)}}
  if(interiorLight.enabled){lightGrid();visitCandles(f)}
  }
  tour.joint=landing?.x;
  tour.mesh=tris;tour.layer=f;tour.mask=doorBits;
  tour.tiles=new Map();
  for(const tri of tris){
   const [,,p,q,r]=tri;
   for(let x=Math.floor(Math.min(p[0],q[0],r[0])/8);x<=Math.floor(Math.max(p[0],q[0],r[0])/8);x++)
    for(let y=Math.floor(Math.min(p[1],q[1],r[1])/8);y<=Math.floor(Math.max(p[1],q[1],r[1])/8);y++){
     const k=x+256*y;if(!tour.tiles.has(k))tour.tiles.set(k,[]);tour.tiles.get(k).push(tri)
    }
  }
  tour.candles=spatial.ceilings.filter(p=>landing?(p[0]===landing.f||p[0]===landing.f+1):p[0]===f).map(([l,t,x,y,w,d,g])=>[x+(t?d/2:.45),y+(t?.45:d/2),g+6.6*l,0]);
 }finally{
  [tris,coarse,doorPins,masonry,stoneDetail]=old;flags.forEach((k,i)=>$(k).checked=state[i])
 }
}
function tourPosition(){
 if(landscape.outdoor){const p=landscape.outdoor;return {floor:0,x:p.x,y:p.y,z:landscapeField().terrainHeight(p.x,p.y)+1.62,pitch:tour.pitch,hour:$('#lsHour').selectedIndex===3?0:$('#lsHour').selectedIndex,outdoor:true}}
 const A=walkPoints[tour.node],B=tour.step?walkPoints[tour.step.to]:A,t=tour.step?.t||0;
 const mix=i=>A[i]+(B[i]-A[i])*t;
 return {floor:A[0],x:mix(1),y:mix(2),z:mix(3)*.6+1.62,pitch:tour.pitch,hour:$('#tourHour').selectedIndex}
}
function tourPlan(){
 const result=shortest(tour.node,tour.target,doorBits);
 tour.path=result.path||[];
 if(!tour.path.length)tour.auto=false;
 return tour.path
}
function tourJump(place){
 if(place==='outdoor'){landscapeExit();return}
 landscape.outdoor=null;
 const dest={folio:walkAnchor(1,24,98),gallery:walkAnchor(1,18,99),copyists:walkAnchor(1,37,51),archive:walkAnchor(2,19,38),stacks:walkAnchor(2,19,108),hall:walkAnchor(0,151,57),table:walkAnchor(0,160,56),kitchen:walkAnchor(0,152,41),hearth:walkAnchor(0,152,36),pantry:walkAnchor(0,154,38),church:walkAnchor(0,136,83),choir:walkAnchor(0,135,72),altar:walkAnchor(0,136,67),ribs:walkAnchor(0,136,78),aisle:walkAnchor(0,141,83),flight:walkAnchor(0,28,107),west:walkAnchor(0,24,38),east:walkAnchor(0,94,100),books:walkAnchor(1,95,40),desk:walkAnchor(1,73,100),shelf:walkAnchor(2,19,99),bed:walkAnchor(0,98,87),windows:walkAnchor(0,164,59),start:routing.start,vault:walkAnchor(0,107,129),door:walkAnchor(0,100,56),stairs:walkAnchor(0,29,104),script:walkAnchor(1,75,103),library:walkAnchor(2,95,38),route:tour.origin};
 let i=dest[place];
 const number=place.startsWith('rubric')?+place.slice(6):0,sign=rubrics[number-100];
 if(sign){
  const [x,y,a,b]=sign,d=3;
  i=walkAnchor(2,Math.floor(x+a*d),y+b*d);
  literary=true;mirrorOpen=number===115;tour.changed=true;tour.mesh=null;
  $('#walkSymbols').checked=$('#modelSymbols').checked=true;$('#symbolControls').hidden=false
 }
 const court=courts.find(c=>place==='court'+c[0]);
 if(court)i=walkAnchor(0,court[1]+Math.floor(court[3]/2)-1,court[2]+court[4]-3);
 if(place==='cloister')i=walkAnchor(0,55,81);
 if(place==='cloisterSide')i=walkAnchor(0,47,73);
 if(!walkOK(i))return;
 tour.node=i;tour.step=null;tour.auto=false;tour.keys.clear();tour.pitch=place==='books'?.22:place==='east'||place==='west'?.16:place==='flight'?.05:place==='desk'?-.19:place==='shelf'?-.12:place==='bed'?-.11:place==='windows'?-.12:place==='vault'?.35:place==='stairs'?-.24:place==='start'?.07:-.065;tour.err=0;tour.message='';
 tour.yaw=({west:-1.45,east:Math.PI,books:-Math.PI/2,flight:-Math.PI/2,desk:2.76,shelf:2.94,bed:-1.57,windows:.82,start:-Math.PI/2,vault:Math.PI/2,door:Math.PI,stairs:-Math.PI/2,script:-2.58,library:Math.PI,route:-Math.PI/2})[place];
 if(court||place==='cloister'||place==='cloisterSide'){
  tour.yaw=place==='cloisterSide'?-.29:place==='cloister'?-1.42:-1.45;tour.pitch=.04
 }
 const churchCamera={folio:[-1.25,-0.28],gallery:[-0.25,0.04],copyists:[-0.82,0.05],archive:[-2.94,0.06],stacks:[2.78,0.06],hall:[0,0.03],table:[-1.98,-0.21],kitchen:[-1.5,0.01],hearth:[-1.43,-0.1],pantry:[-0.16,0.05],church:[-1.57,.22],choir:[-1.45,.21],altar:[-1.57,.15],ribs:[-1.57,1.22],aisle:[-1.50,.22]}[place];
 if(churchCamera)[tour.yaw,tour.pitch]=churchCamera;
 if(sign){tour.yaw=Math.atan2(-sign[3],-sign[2]);tour.pitch=number===114?.29:.39}
 $('#walkPlace').value=place;tourPlan();
 if(place==='route'&&tour.path.length>1)tour.yaw=walkDirection(i,tour.path[1]);
 tourPaint()
}
function walkDirection(i,j){return Math.atan2(walkPoints[j][2]-walkPoints[i][2],walkPoints[j][1]-walkPoints[i][1])}
function tourOpen(){
 if(tour.open)return;
 tour.open=true;tour.changed=false;tour.origin=activeRoute?.path[0]??routing.start;
 tour.target=activeRoute?.path.at(-1)??'2-164';tour.stamp=0;
 $('#tourHour').selectedIndex=threeActive||medievalPreview?$('#daylight').selectedIndex:0;
 $('#tour').showModal();tourJump(activeRoute?'route':'start');journeyUpdate();visitorFirstOpen()
}
function tourStop(){tour.keys.clear();tour.auto=false;tour.drag=null}
function tourClose(){
 if(!tour.open)return;
 landscape.outdoor=null;
 tourStop();tour.open=false;cancelAnimationFrame(tour.raf);tour.raf=0;
 tour.mesh=tour.tiles=tour.step=null;
 if(tour.changed){tour.changed=false;changeDoors(doorBits)}
 else render();
 journeyUpdate()
}
function tourNearby(){
 const [f,x,y]=walkPoints[tour.node];if(f!==0)return -1;
 let best=4.6,id=-1;
 routing.doors.slice(0,5).forEach(([u,v],i)=>{const d=Math.hypot(u+.5-x,v+.5-y);if(d<best){best=d;id=i}});return id
}
function tourDoor(){
 if(landscape.outdoor){landscapeEnter();return}
 const id=tourNearby();if(id<0||tour.step)return;
 const mask=doorBits^(1<<id);
 if(!walkOK(tour.node,mask)){tour.message='Fai un passo indietro per liberare l’anta.';tourPaint();return}
 doorBits=mask;tour.changed=true;tour.message='';tour.auto=false;tourPlan();tourPaint()
}
function tourGuide(){
 tour.auto=!tour.auto&&tourPlan().length>1;
 tour.keys.clear();tour.message='';tourPaint();tourSchedule()
}
function tourSchedule(){if(!tour.raf&&tour.open)tour.raf=requestAnimationFrame(tourTick)}
function tourTick(now){
 tour.raf=0;if(!tour.open)return;
 if(landscape.outdoor){landscapeTick(now);return}
 if($('#lsEnabled').checked&&tour.node===routing.start&&tour.keys.has('s')&&!tour.step){landscapeExit();tourSchedule();return}
 const dt=Math.max(.001,Math.min(.1,(now-(tour.stamp||now-17))/1000));tour.stamp=now;
 const held=k=>+tour.keys.has(k);
 tour.yaw+=(held('arrowright')-held('arrowleft'))*dt*2;
 if(!tour.step){
  let to;
  if(tour.auto){
   to=tour.path[1];
   if(to===undefined)tour.auto=false;
   else{
    const delta=walkDirection(tour.node,to)-tour.yaw;
    const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
    tour.yaw+=Math.sign(turn)*Math.min(Math.abs(turn),dt*4);
    if(Math.abs(turn)>.12)to=undefined
   }
  }else{
   const p=held('w')+held('arrowup')-held('s')-held('arrowdown'),q=held('d')-held('a');
   if(p||q){
    const c=Math.cos(tour.yaw),s=Math.sin(tour.yaw),x=p*c-q*s,y=p*s+q*c;
    const horizontal=walkNext(tour.node,Math.sign(x),0),vertical=walkNext(tour.node,0,Math.sign(y));
    const weight=Math.abs(x)/(Math.abs(x)+Math.abs(y));
    tour.err+=weight;
    if(tour.err>=.5){tour.err--;to=horizontal??(weight<.84?vertical:undefined)}
    else to=vertical??(weight>.16?horizontal:undefined);
    tour.message=to===undefined?'Passaggio bloccato.':''
   }
  }
  if(mirrorEdge(tour.node,to)){tour.auto=false;tour.message='Usa Rivela passaggio per attraversare lo specchio.';to=undefined}
  if(to!==undefined)tour.step={to,t:0}
 }
 if(tour.step){
  tour.step.t+=dt*4.4;
  if(tour.step.t>=1){
   tour.node=tour.step.to;tour.step=null;$('#walkPlace').value='free';
   if(tour.path[1]===tour.node)tour.path.shift();else tourPlan();
   if(tour.path.length<2)tour.auto=false
  }
 }
 tourPaint();
 if(tour.step||tour.keys.size||tour.auto)tourSchedule();else tour.stamp=0
}
function tourMap(eye){
 if(eye.outdoor){landscapeTourMap(eye);return}
 const m=$('#radar');if(m.hidden)return;
 const g=m.getContext('2d'),U=x=>180+(x-eye.x)*9,V=y=>180+(y-eye.y)*9;
 g.fillStyle='#0c202aef';g.fillRect(0,0,360,360);
 for(const [x,y] of spatial.floors[eye.floor]){
  if(Math.abs(x-eye.x)>21||Math.abs(y-eye.y)>21)continue;
  g.fillStyle='#44616a';g.fillRect(U(x),V(y),9.5,9.5)
 }
 for(const i of tour.path){
  const [f,x,y]=walkPoints[i];if(f===eye.floor){g.fillStyle='#ffd38a';g.fillRect(U(x)-3,V(y)-3,6,6)}
 }
 for(const [l,x,y] of spatial.stairs)if(eye.floor===l||eye.floor===l+1){g.fillStyle='#71d9ff';g.fillRect(U(x)-5,V(y)-5,10,10)}
 if(!eye.floor)for(const {x,y,dx,dy,open} of doorLines()){
  g.strokeStyle=open?'#87ecc5':'#ff7162';g.lineWidth=6;g.beginPath();g.moveTo(U(x+.5),V(y+.5));g.lineTo(U(x+.5+dx*2.5),V(y+.5+dy*2.5));g.stroke()
 }
 g.save();g.translate(180,180);g.rotate(tour.yaw);g.fillStyle='#8cffe6';g.beginPath();g.moveTo(20,0);g.lineTo(-11,11);g.lineTo(-6,0);g.lineTo(-11,-11);g.fill();g.restore();
 g.fillStyle='#fff';g.font='bold 22px system-ui';g.fillText('N ↑',14,30)
}
// Keep the part of a polygon at or below the height z = cut (dollhouse cutaway for the high visitor cameras).
function cutPolygon(points,cut){
 if(points.every(v=>v[2]<=cut))return points;
 const out=[];
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length],ain=a[2]<=cut,bin=b[2]<=cut;
  if(ain)out.push(a);
  if(ain!==bin){const t=(cut-a[2])/(b[2]-a[2]);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,cut])}
 }
 return out
}
function tourRaster(g,W,H,eye){
 const img=g.createImageData(W,H),pix=img.data,depth=new Float32Array(W*H);
 const time=timesOfDay[eye.hour],sky=[0x92adbb,0xb47c58,0x141f32][eye.hour],fog=[0xbcc4bd,0xaf8161,0x263346][eye.hour];
 const scale=H/(2*Math.tan(34*Math.PI/180)),co=Math.cos(tour.yaw),si=Math.sin(tour.yaw),cp=Math.cos(eye.pitch),sp=Math.sin(eye.pitch);
 const red=sky>>16,green=(sky>>8)&255,blue=sky&255;
 for(let y=0;y<H;y++){
  const t=y/H+.68;
  for(let i=4*y*W;i<4*(y+1)*W;i+=4){pix[i]=red*t;pix[i+1]=green*t;pix[i+2]=blue*t;pix[i+3]=255}
 }
 const lighting=interiorLight.enabled&&!eye.outdoor?lightGrid():null;
 if(aging.amount.value||roomFinish.value||lighting)ageFields();
 const nearby=new Set();
 const reach=eye.outdoor?14:5;
 for(let i=-reach;i<=reach;i++)for(let j=-reach;j<=reach;j++){
  const list=tour.tiles.get(Math.floor(eye.x/8)+i+256*(Math.floor(eye.y/8)+j));
  if(list&&i*co+j*si>=-2)for(const t of list)nearby.add(t)
 }
 if(eye.figure)for(const t of eye.figure)nearby.add(t);
 const shade=[1,.72,.35][eye.hour];
 function project(p){
  const x=p[0]-eye.x,y=p[1]-eye.y,z=p[2]-eye.z,f=co*x+si*y;
  return [co*y-si*x,z*cp-f*sp,f*cp+z*sp]
 }
 for(const tri of nearby){
  const [label,key,p,q,r]=tri;
  const surfaceFloor=tour.joint===undefined?tour.layer:ageLayer(label);
  let world=[p,q,r];
  if(eye.cut!==undefined&&!label.startsWith('Visitor')){world=cutPolygon(world,eye.cut);if(world.length<3)continue}
  let poly=world.map(project);
  if(poly.every(v=>v[2]<.075)||poly.every(v=>v[2]>(eye.outdoor?115:38))||poly.every(v=>v[0]*scale>v[2]*W/2)||poly.every(v=>v[0]*scale< -v[2]*W/2)||poly.every(v=>v[1]*scale>v[2]*H/2)||poly.every(v=>v[1]*scale< -v[2]*H/2))continue;
  const x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2],u=r[0]-p[0],v=r[1]-p[1],w=r[2]-p[2];
  let X=y*w-z*v,Y=z*u-x*w,Z=x*v-y*u;if(p.length>5&&q.length>5&&r.length>5){X=p[3]+q[3]+r[3];Y=p[4]+q[4]+r[4];Z=p[5]+q[5]+r[5]}const len=Math.hypot(X,Y,Z);if(!len)continue;
  if(label==='VisitorLine'&&X*(eye.x-p[0])+Y*(eye.y-p[1])+Z*(eye.z-p[2])>0)continue;
  const kind=surfacesByColor.get(key),mat=kind?canvasFinish(kind):null,smooth=(label==='Visitor'||label==='VisitorLine'||label==='VisitorModel')&&p.length>5;
  const wearType=!eye.outdoor&&(aging.amount.value||roomFinish.value)?ageSurface(kind,X,Y,Z):0;
  const uv=kind?historicUV(kind,X,Y,Z):()=>[0,0];
  // A loaded model carries its own texture coordinates (and its texture); everything else derives them from position.
  const modelTex=label==='VisitorModel'&&tri[5]&&tri[6]>=0?tri[8].textures[tri[6]]:null;
  if(modelTex)world.forEach((t,i)=>poly[i].push(tri[5][2*i],tri[5][2*i+1]));
  else world.forEach((t,i)=>poly[i].push(...uv(t)));
  if(poly.some(t=>t[2]<.075)){
   const clip=[];
   for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length];
    if(a[2]>=.075)clip.push(a);
    if((a[2]>=.075)!==(b[2]>=.075))clip.push(a.map((e,j)=>e+(b[j]-e)*(.075-a[2])/(b[2]-a[2])))
   }
   poly=clip
  }
  const pts=poly.map(([x,y,d,U,V])=>[W/2+x*scale/d,H/2-y*scale/d,1/d,U/d,V/d]);
  const L=shade*(.55+.47*Math.abs(X*.42-Y*.46+Z*.78)/len),base=parseInt(key,16);
  for(let i=2;i<pts.length;i++){
   const [a,b,c]=[pts[0],pts[i-1],pts[i]];
   const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],det=dx*ey-dy*ex;
   if(Math.abs(det)<.001)continue;
   const left=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),right=Math.min(W-1,Math.ceil(Math.max(a[0],b[0],c[0]))),bottom=Math.min(H-1,Math.ceil(Math.max(a[1],b[1],c[1])));
   for(let j=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1])));j<=bottom;j++)for(let h=left;h<=right;h++){
    const B=((h-a[0])*ey-(j-a[1])*ex)/det,C=((j-a[1])*dx-(h-a[0])*dy)/det,A=1-B-C;
    if(A<-.00001||B<-.00001||C<-.00001)continue;
    const k=j*W+h,D=A*a[2]+B*b[2]+C*c[2];if(D<depth[k]||D<1/(eye.outdoor?115:38))continue;
    // A textured model (or an illustrated sprite) is sampled first: transparent texels leave the pixel and the depth untouched.
    let texel=-1;
    if(modelTex){
     const U=(A*a[3]+B*b[3]+C*c[3])/D,V=(A*a[4]+B*b[4]+C*c[4])/D,tw=modelTex.w,th=modelTex.h;
     const tx=Math.min(tw-1,Math.floor((((U%1)+1)%1)*tw)),ty=Math.min(th-1,Math.floor((((V%1)+1)%1)*th)),at=4*(ty*tw+tx),tt=tri[7];
     if(modelTex.alpha&&modelTex.d[at+3]<128)continue;
     texel=((modelTex.d[at]*tt[0]/255)<<16)|((modelTex.d[at+1]*tt[1]/255)<<8)|(modelTex.d[at+2]*tt[2]/255)
    }
    depth[k]=D;
    const d=1/D,fade=Math.min(1,d*d/(eye.outdoor?20000:1444));
    // The visitor is shaded per pixel from interpolated vertex normals so its round forms read as smooth.
    let Lc=L;
    if(smooth){const nx=A*p[3]+B*q[3]+C*r[3],ny=A*p[4]+B*q[4]+C*r[4],nz=A*p[5]+B*q[5]+C*r[5],nl=Math.hypot(nx,ny,nz)||1;const lit=Math.abs(nx*.42-ny*.46+nz*.78)/nl;Lc=label==='VisitorLine'?shade*.4:label==='VisitorModel'?shade*(.5+.62*lit):shade*(lit>.7?1.12:lit>.38?.92:.74)}
    let rgb=base;
    if(modelTex){
     rgb=texel;
     if(modelTex.alpha)Lc=.95 // illustrated sprites are painted flat: no extra shading
    }else if(mat){
     const U=(A*a[3]+B*b[3]+C*c[3])*d,V=(A*a[4]+B*b[4]+C*c[4])*d;
     rgb=mat.pixels[(Math.floor(U*256)&255)+256*(Math.floor(V*256)&255)]
    }
    if(wearType||lighting){
     const right=(h-W/2)*d/scale,up=(H/2-j)*d/scale,front=d*cp-up*sp;
     const Xw=eye.x+front*co-right*si,Yw=eye.y+front*si+right*co,Zw=eye.z+up*cp+d*sp-6.6*surfaceFloor;
     if(wearType)rgb=agedColor(rgb,wearType,surfaceFloor,Xw,Yw,Zw);
     if(lighting){
      const value=churchGlass.includes(key)&&eye.hour!==2?rgb:key==='ffef98'?0xffed9b:litPixel(rgb,Xw,Yw,Zw,surfaceFloor,eye.hour,Lc,lighting);
      const haze=fade*(eye.hour===2?.35:.68);
      pix[k*4]=(value>>16)*(1-haze)+(fog>>16)*haze;
      pix[k*4+1]=((value>>8)&255)*(1-haze)+((fog>>8)&255)*haze;
      pix[k*4+2]=(value&255)*(1-haze)+(fog&255)*haze;
      continue
     }
    }
    const fire=time.fire*.95/(1+.08*d*d);
    pix[k*4]=(rgb>>16)*(Lc+fire)*(1-fade)+(fog>>16)*fade;
    pix[k*4+1]=((rgb>>8)&255)*(Lc+fire*.53)*(1-fade)+((fog>>8)&255)*fade;
    pix[k*4+2]=(rgb&255)*(Lc+fire*.19)*(1-fade)+(fog&255)*fade
   }
  }
 }
 atmoCanvas(pix,depth,W,H,eye,project,scale);
 g.putImageData(img,0,0)
}
function tourPaint(){
 if(!tour.open)return;
 atmoTick();
 const eye=tourPosition(),el=$('#eye'),g=el.getContext('2d');
 tour.floor=eye.floor;
 if(eye.outdoor){
  const p=landscape.tourCenter;
  if(!tour.mesh||!p||Math.hypot(p[0]-eye.x,p[1]-eye.y)>24)landscapeTourScene();
  eye.mesh=tour.mesh;eye.lamps=[];const cam=visitorEye(eye);
  const w=el.clientWidth||800,h=el.clientHeight||480,ratio=Math.min(1,Math.sqrt((tour.keys.size?165000:380000)/(w*h)));
  const W=el.width=Math.round(w*ratio),H=el.height=Math.round(h*ratio);
  if(threeActive)try{g.drawImage(gpu.frame(tour.yaw,W,H,cam),0,0,W,H)}catch(e){engineError('Visita esterna WebGL interrotta.')}
  if(!threeActive)tourRaster(g,W,H,cam);
  tourMap(eye);$('#where').textContent='Esterno · sentiero e bosco · '+(threeActive?'Three.js':'Canvas');
  $('#tourNote').textContent='WASD · segui il sentiero · Porta dell’abbazia per rientrare';$('#walkDoor').disabled=false;$('#walkDoor').textContent='Porta dell’abbazia · E';$('#guideBtn').disabled=true;return
 }
 const [,X,Y]=walkPoints[tour.node];
 const ascending=walkPoints[tour.node][6].some(i=>{
  const [f,x,y]=walkPoints[i];
  return f>eye.floor&&walkOK(i)&&(x-X)*Math.cos(tour.yaw)+(y-Y)*Math.sin(tour.yaw)>.5
 });
 const layer=eye.floor+Number(!tour.envelope&&ascending);
 const nearbyFlight=landingAt(eye),landing=joinedLandings?nearbyFlight:null;
 $('#joinLevels').disabled=!stoneStairs||!tour.envelope;
 $('#otherLanding').hidden=!nearbyFlight;
 if(!tour.mesh||tour.joint!==landing?.x||(!landing&&layer!==tour.layer)||tour.mask!==doorBits)tourScene(layer,landing);
 tour.layer=layer;
 eye.mesh=tour.mesh;eye.lamps=tour.candles.slice().sort((p,q)=>Math.hypot(p[0]-eye.x,p[1]-eye.y)-Math.hypot(q[0]-eye.x,q[1]-eye.y));
 const cam=visitorEye(eye),w=el.clientWidth||800,h=el.clientHeight||480;
 const ratio=Math.min(1,Math.sqrt((threeActive?1500000:tour.step||tour.keys.size||tour.drag?165000:510000)/(w*h)));
 const W=el.width=Math.max(1,Math.round(w*ratio)),H=el.height=Math.max(1,Math.round(h*ratio));
 if(threeActive)try{
  g.fillStyle=['#a1bccd','#dba679','#102235'][eye.hour];g.fillRect(0,0,W,H);g.drawImage(gpu.frame(tour.yaw,W,H,cam),0,0,W,H)
 }catch(e){engineError('Visita WebGL interrotta.')}
 if(!threeActive)tourRaster(g,W,H,cam);
 tourMap(eye);
 const door=tourNearby(),room=screenIndex.get(eye.floor*256+Math.floor(eye.x/16)+16*Math.floor(eye.y/16));
 symbolUpdate(room);
 $('#where').textContent=vaultFloors[eye.floor]+(room===undefined?'':' · Stanza '+room)+' · '+(threeActive?'Three.js':'Canvas');
 $('#walkDoor').disabled=door<0;$('#walkDoor').textContent=door<0?'Porta · E':((doorBits&(1<<door))?'Chiudi':'Apri')+' P'+door+' · E';
 $('#guideBtn').disabled=tour.path.length<2;$('#guideBtn').textContent=tour.auto?'Pausa':'Segui percorso';
 atmoSchedule();
 $('#tourNote').textContent=tour.message||(tour.path.length>1?(tour.path.length-1)+' passi · '+(tour.target==='2-164'?'Biblioteca':'Destinazione scelta'):tour.path.length?'Destinazione raggiunta':'Nessun percorso con queste porte.');
}
function tourKey(key,down){
 if(down){tour.keys.add(key);tour.auto=false;if(!tour.raf&&!tour.step)tourTick(performance.now());else tourSchedule()}
 else tour.keys.delete(key)
}
function tourBind(){
 const eye=$('#eye');
 eye.onpointerdown=e=>{eye.setPointerCapture(e.pointerId);tour.drag=[e.clientX,e.clientY,tour.yaw,tour.pitch];tour.auto=false};
 eye.onpointermove=e=>{if(!tour.drag)return;const [x,y,a,b]=tour.drag;
  tour.yaw=a+(e.clientX-x)*.006;tour.pitch=Math.min(visitor.cam?1.5:1.15,Math.max(visitor.cam?-1.5:-1.15,b-(e.clientY-y)*.005));tourSchedule()};
 eye.onpointerup=eye.onpointercancel=()=>{tour.drag=null;tourSchedule()};
 document.querySelectorAll('[data-walk]').forEach(btn=>{
  btn.onpointerdown=e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);tourKey(btn.dataset.walk,true)};
  btn.onlostpointercapture=btn.onpointerup=btn.onpointercancel=()=>tourKey(btn.dataset.walk,false)
 });
 window.addEventListener('keydown',e=>{
  if(!tour.open||e.altKey||e.metaKey||e.ctrlKey)return;
  const k=e.key.toLowerCase();
  if(k==='e'){if(!e.repeat)tourDoor();return}
  if(k==='c'){if(!e.repeat)visitorCamera((visitor.cam+1)%4);return}
  if(!['a','s','w','d','arrowright','arrowleft','arrowup','arrowdown'].includes(k))return;
  if(e.target.tagName==='SELECT'&&k.startsWith('arrow'))return;
  e.preventDefault();tourKey(k,true)
 });
 window.addEventListener('keyup',e=>{if(tour.open)tourKey(e.key.toLowerCase(),false)});
 window.addEventListener('blur',()=>{if(tour.open)tourStop()});
 window.addEventListener('resize',()=>{if(tour.open)tourSchedule()})
}
tourBind()

// SPDX-License-Identifier: AGPL-3.0-or-later
// Local Atlas XY, Z up. All landscape geometry is hypothetical.
;(function(root){
'use strict';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
function create({seed=1327,rects=[],entrance=[136,168,0],quality=1,density=.65,snow=false}={}){
 seed=Number(seed)>>>0;
 function hash(x,y,k=0){let a=Math.imul(x^seed,374761393)^Math.imul(y,668265263)^Math.imul(k,1442695041);a=Math.imul(a^(a>>>13),1274126177);return ((a^(a>>>16))>>>0)/4294967296}
 function noise(x,y,k=0){const X=Math.floor(x),Y=Math.floor(y),u=smooth(x-X),v=smooth(y-Y);return (1-v)*((1-u)*hash(X,Y,k)+u*hash(X+1,Y,k))+v*((1-u)*hash(X,Y+1,k)+u*hash(X+1,Y+1,k))}
 function fbm(x,y){let s=0,w=.55;for(let i=0;i<5;i++){s+=w*(noise(x,y,i)-.5);x*=2.07;y*=2.07;w*=.49}return s}
 const bounds={minX:-400,maxX:624,minY:-360,maxY:664};
 // Conservative union: measured screen envelopes plus inferred facade envelopes.
 // Distance lookup is cached on a two-unit raster, shared by every consumer.
 const step=2,n=513,dist=new Float32Array(n*n).fill(1e6),support=new Float32Array(n*n).fill(-.18);
 for(const r of rects){
  const [x,y,X,Y,z=-.18]=r;
  for(let j=Math.max(0,Math.floor((y-bounds.minY)/step));j<=Math.min(n-1,Math.ceil((Y-bounds.minY)/step));j++)
   for(let i=Math.max(0,Math.floor((x-bounds.minX)/step));i<=Math.min(n-1,Math.ceil((X-bounds.minX)/step));i++){
    const k=j*n+i;dist[k]=0;support[k]=Math.min(support[k],z)
   }
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i;if(i)dist[k]=Math.min(dist[k],dist[k-1]+step);if(j)dist[k]=Math.min(dist[k],dist[k-n]+step);if(i&&j)dist[k]=Math.min(dist[k],dist[k-n-1]+step*Math.SQRT2);if(j&&i<n-1)dist[k]=Math.min(dist[k],dist[k-n+1]+step*Math.SQRT2)}
 for(let j=n-1;j>=0;j--)for(let i=n-1;i>=0;i--){const k=j*n+i;if(i<n-1)dist[k]=Math.min(dist[k],dist[k+1]+step);if(j<n-1)dist[k]=Math.min(dist[k],dist[k+n]+step);if(i<n-1&&j<n-1)dist[k]=Math.min(dist[k],dist[k+n+1]+step*Math.SQRT2);if(i&&j<n-1)dist[k]=Math.min(dist[k],dist[k+n-1]+step*Math.SQRT2)}
 const index=(x,y)=>clamp(Math.round((y-bounds.minY)/step),0,n-1)*n+clamp(Math.round((x-bounds.minX)/step),0,n-1);
 function distanceFromAbbey(x,y){return dist[index(x,y)]}
 function baseHeight(x,y){
  const d=distanceFromAbbey(x,y);
  if(d===0)return support[index(x,y)];
  const warp=fbm(x/87,y/87),u=x+38*warp,v=y+30*fbm(x/93+7,y/93);
  const ridge=1-Math.abs(2*noise(u/97,v/97,9)-1);
  const valley=Math.exp(-(((x-250-45*Math.sin(y/90))/105)**2))*smooth((y-190)/180);
  // Organic shoulder: the distance that drives the plateau blend is warped by noise, so the
  // ground leaves the abbey along irregular spurs and hollows instead of a squared platform
  // edge, and the fall is gradual (no moat-like drop around the footprint).
  const dw=Math.max(0,d+26*fbm(x/41,y/41)+10*fbm(x/17+3,y/17));
  const spur=Math.pow(ridge,3)*30*Math.exp(-d/300);
  // The promontory is one shoulder of a real massif: relief rises again with distance,
  // strongest to the north and flanks, so the terrain itself climbs into the surrounding
  // mountains and only the road valley stays open to the south.
  const r=Math.hypot(x-112,y-96),far=smooth((r-200)/340);
  const north=clamp((110-y)/320),flank=clamp((Math.abs(x-112)-120)/320);
  const massif=far*(26+86*Math.pow(ridge,1.6))*(.22+.78*Math.max(north,flank*.85));
  // The shoulder stays high against the walls and only then falls: a building whose ground
  // drops away immediately reads as floating, however organic the outline.
  const h=-1.1-.07*dw+24*fbm(u/55,v/55)+spur+massif-30*valley+7*Math.sin(u/90)*Math.cos(v/85);
  const t=smooth((dw-1)/46);
  return support[index(x,y)]*(1-t)+h*t
 }
 // A constrained smooth switchback corridor. The first tangent preserves the gate axis.
 const [ex,ey,ez]=entrance,knots=[[ex,ey],[ex,ey+24],[ex+3,ey+58],[ex-28,ey+96],[ex-80,ey+133],[ex-109,ey+161],[ex-64,ey+187],[ex+2,ey+199],[ex+65,ey+220],[ex+97,ey+251],[ex+60,ey+285],[ex-4,ey+307],[ex-65,ey+341],[ex-83,ey+382]];
 const road=[];let length=0;
 for(let i=0;i<knots.length-1;i++){
  const a=knots[Math.max(0,i-1)],b=knots[i],c=knots[i+1],d=knots[Math.min(knots.length-1,i+2)];
  for(let j=0;j<12;j++){
   const t=j/12,t2=t*t,t3=t2*t,p=[0,1].map(k=>.5*(2*b[k]+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t2+(-a[k]+3*b[k]-3*c[k]+d[k])*t3));
   if(road.length)length+=Math.hypot(p[0]-road.at(-1)[0],p[1]-road.at(-1)[1]);
   // Flat threshold, then <= 11% longitudinal grade, with smooth onset.
   const s=Math.max(0,length-24),z=ez-.105*(s-12*(1-Math.exp(-s/12)));
   road.push([...p,z,2.1+.3*noise(length/16,0,20),length])
  }
 }
 {const p=knots.at(-1),a=road.at(-1),s=length+Math.hypot(p[0]-a[0],p[1]-a[1])-24;road.push([...p,ez-.105*(s-12*(1-Math.exp(-s/12))),2.2,s+24])}
 // Segment table with bounding boxes lets the nearest-segment search reject most of the road cheaply.
 const seg=[];for(let i=1;i<road.length;i++){const a=road[i-1],b=road[i],dx=b[0]-a[0],dy=b[1]-a[1];seg.push([a[0],a[1],dx,dy,dx*dx+dy*dy,Math.min(a[0],b[0]),Math.max(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[1],b[1]),i])}
 function roadAt(x,y,blend=false){
  let best=Infinity,bi=0,bt=0;
  for(let k=0;k<seg.length;k++){
   const s=seg[k],ox=x<s[5]?s[5]-x:x>s[6]?x-s[6]:0,oy=y<s[7]?s[7]-y:y>s[8]?y-s[8]:0;
   if(ox*ox+oy*oy>=best)continue;
   let t=((x-s[0])*s[2]+(y-s[1])*s[3])/s[4];t=t<0?0:t>1?1:t;
   const ex=x-s[0]-s[2]*t,ey=y-s[1]-s[3]*t,d=ex*ex+ey*ey;
   if(d<best){best=d;bi=k;bt=t}
  }
  const a=road[seg[bi][9]-1],b=road[seg[bi][9]],dmin=Math.sqrt(best);
  let z=a[2]+bt*(b[2]-a[2]);
  if(blend&&dmin>2){
   // Neighbouring switchback legs share influence with compact support, so the ground has no seam
   // where the nearest leg changes. The weight of the nearest leg is 1; others vanish R units farther.
   const R=22;let sw=0,sz=0;
   for(let k=0;k<seg.length;k++){
    const q=seg[k],ox=x<q[5]?q[5]-x:x>q[6]?x-q[6]:0,oy=y<q[7]?q[7]-y:y>q[8]?y-q[8]:0,lim=dmin+R;
    if(ox*ox+oy*oy>=lim*lim)continue;
    let t=((x-q[0])*q[2]+(y-q[1])*q[3])/q[4];t=t<0?0:t>1?1:t;
    const ex=x-q[0]-q[2]*t,ey=y-q[1]-q[3]*t,d=Math.sqrt(ex*ex+ey*ey),f=1-(d-dmin)/R;
    if(f<=0)continue;
    const A=road[q[9]-1],B=road[q[9]];sw+=f*f;sz+=f*f*(A[2]+t*(B[2]-A[2]))
   }
   z=sz/sw
  }
  return {distance:dmin,z,width:a[3]+bt*(b[3]-a[3]),index:seg[bi][9]}
 }
 function terrainHeight(x,y){
  const h=baseHeight(x,y),r=roadAt(x,y,true),d=distanceFromAbbey(x,y);
  if(d===0&&!(Math.abs(x-ex)<3&&y>=ey&&y<ey+26))return h;
  // Cut-and-fill: the ground departs from the road level no faster than a
  // bounded embankment slope, so no vertical steps appear beside the track.
  const dev=h-r.z,reach=.85*Math.max(0,r.distance-r.width);
  if(reach<1e-6)return r.z;
  return r.z+dev/Math.pow(1+Math.pow(Math.abs(dev)/reach,3),1/3)
 }
 function terrainNormal(x,y){const e=.45,dx=(terrainHeight(x+e,y)-terrainHeight(x-e,y))/(2*e),dy=(terrainHeight(x,y+e)-terrainHeight(x,y-e))/(2*e),l=Math.hypot(dx,dy,1);return [-dx/l,-dy/l,1/l]}
 function terrainSlope(x,y){return Math.acos(clamp(terrainNormal(x,y)[2]))}
 function terrainMaterial(x,y){
  const z=terrainHeight(x,y),normal=terrainNormal(x,y),s=1-normal[2],r=roadAt(x,y),wet=noise(x/29,y/29,31),grain=noise(x/11,y/11,32);
  // Rocky scree apron against the walls, fading irregularly into soil and moss: the
  // building sits in the slope instead of on a clean platform.
  const apron=(1-smooth((distanceFromAbbey(x,y)+14*fbm(x/23,y/23)-3)/30))*.85;
  // Baked contact shadow: the ground darkens against the walls and down-sun of the mass
  // (sun from the south-west in both renderers), anchoring the building to its slope.
  // Canvas has no shadow map, so without this the abbey hovers on a pale patch.
  const contact=1-.42*(1-smooth((distanceFromAbbey(x+13,y+10)+10*fbm(x/19,y/19)-2)/30));
  const rock=clamp(s*3.4+.3*grain-.12+apron),mud=clamp((wet-.36)*1.6),path=1-smooth((r.distance-r.width)/1.8);
  const leaf=clamp(noise(x/21,y/21,33)*1.2-.22)*(1-rock),moss=(1-rock)*(1-path)*wet;
  const frost=snow?clamp((z+35)/85+.38*normal[1]+.28*wet)*clamp((normal[2]-.65)*4):0;
  const blend=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*clamp(t));
  // Scree streaks running downhill and autumn leaf drifts break the uniform slope colour.
  const streak=clamp(noise(x/6,y/34,34)*1.3-.35)*rock,drift=clamp(noise(x/15+9,y/15,35)*1.35-.42)*(1-rock);
  let rgb=blend([84,90,62],[122,114,96],rock);rgb=blend(rgb,[66,60,48],mud*.55);rgb=blend(rgb,[122,88,52],leaf*.52);rgb=blend(rgb,[58,78,56],moss*.3);rgb=blend(rgb,[104,98,84],streak*.5);rgb=blend(rgb,[134,94,54],drift*.4);rgb=blend(rgb,[126,111,88],path);rgb=blend(rgb,[202,211,207],frost);
  const q=(.9+.16*grain)*contact;rgb=rgb.map(v=>Math.round(v*q/4)*4);
  return {color:rgb.map(v=>clamp(v,0,255).toString(16).padStart(2,'0')).join(''),rock,soil:1-rock,moisture:wet,mud,moss,leaves:leaf,snow:frost,path,normal}
 }
 const vegetation=[];
 const count=[320,1050,2100][quality];
 // Jittered rejection sampling with variable-radius separation and coherent forest stands.
 const bins=new Map(),cell=9;
 for(let i=0;i<count*18&&vegetation.length<count*density;i++){
  const x=bounds.minX+35+hash(i,1,71)*954,y=bounds.minY+35+hash(i,2,71)*954,d=distanceFromAbbey(x,y),r=roadAt(x,y);
  // Trees approach the walls along irregular stands (noise-warped clearance), so no
  // squared clearing is readable around the footprint.
  if(d<5+8*noise(x/31,y/31,41)||r.distance<r.width+5||noise(x/80,y/80,39)<.36||terrainSlope(x,y)>.67)continue;
  const bx=Math.floor(x/cell),by=Math.floor(y/cell);let occupied=false;
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const p of bins.get((bx+a)+','+(by+b))||[])if(Math.hypot(x-p.x,y-p.y)<7.5)occupied=true;
  if(occupied)continue;
  const v=hash(i,4,71),species=v<.23?'abete':v<.43?'peccio':v<.72?'faggio':v<.87?'spoglio':'castagno';
  const p={x,y,z:terrainHeight(x,y),height:9+hash(i,5,71)*12,radius:.2+hash(i,6,71)*.4,angle:hash(i,7,71)*Math.PI*2,species,seed:i};
  vegetation.push(p);const key=bx+','+by;if(!bins.has(key))bins.set(key,[]);bins.get(key).push(p)
 }
 function isWalkableTerrain(x,y){
  if(x<bounds.minX+10||x>bounds.maxX-10||y<bounds.minY+10||y>bounds.maxY-10)return false;
  if(distanceFromAbbey(x,y)<2&&!(Math.abs(x-ex)<2.8&&y>=ey-1&&y<ey+26))return false;
  if(terrainSlope(x,y)>.48)return false;
  return !vegetation.some(p=>Math.hypot(p.x-x,p.y-y)<p.radius+.55)
 }
 return {seed,quality,density,snow,bounds,rects,entrance,road,vegetation,noise,hash,baseHeight,terrainHeight,terrainNormal,terrainSlope,terrainMaterial,distanceFromAbbey,isWalkableTerrain,roadAt};
}
root.AtlasTerrain={create};if(typeof module!=='undefined')module.exports=root.AtlasTerrain;
})(globalThis);

// SPDX-License-Identifier: AGPL-3.0-or-later
// Optional landscape adapter; the analytical graph and both renderers remain shared.
const landscape={field:null,mesh:null,shell:null,stats:null,outdoor:null,key:'',hour:0};
const landscapeIndex=25;
$('#extent').innerHTML+='<option>Abbazia · paesaggio naturale</option>';
const originalGlobalModel=globalModel,originalDraw=draw,originalReset=reset;
function landscapeActive(){return view===4&&$('#extent').selectedIndex===landscapeIndex&&$('#lsEnabled').checked}
// Procedural material kind per mesh label, shared by the Canvas and Three.js renderers so the
// landscape reads with lived-in surfaces (tile, stone, ground, foliage) instead of flat colour.
function landscapeKind(label){
 if(!label||typeof label!=='string')return null;
 if(/roof/i.test(label))return 'roof';
 if(label==='Terrain'||label==='Access road'||label==='Drainage')return 'ground';
 if(label==='Vegetation'||label==='Understory')return 'foliage';
 if(label==='Rocks'||label==='Foundations'||label==='Retaining structures'||/perimeter|buttress/i.test(label))return 'masonry';
 if(label==='Gatehouse'||label==='Chapel'||label==='Belfry'||/range|court|wing|Edificio|Arcades|Cloister/i.test(label))return 'limestone';
 return null
}
function landscapeShade(color,f){
 const rgb=[16,8,0].map(k=>Math.max(0,Math.min(255,Math.round(((parseInt(color,16)>>k)&255)*f))));
 return rgb.map(v=>v.toString(16).padStart(2,'0')).join('')
}
function landscapeOptions(){return {seed:Number($('#lsSeed').value)||1327,quality:$('#lsQuality').selectedIndex,density:Number($('#lsDensity').value)/100,snow:$('#lsSnow').checked}}
function landscapeGate(mesh){
 const result=[];
 for(const t of mesh){
  if(t[0]!=='Gatehouse'){result.push(t);continue}
  let pending=[t.slice(2)];
  for(const [axis,limit,sign] of [[0,132.7,1],[0,139.3,-1],[1,143,1],[1,178,-1],[2,-.5,1],[2,8.1,-1]]){
   const next=[];
   for(const poly of pending){
    const inside=[],outside=[];
    for(let i=0;i<poly.length;i++){
     const a=poly[i],b=poly[(i+1)%poly.length],d=(a[axis]-limit)*sign,e=(b[axis]-limit)*sign;
     (d>=0?inside:outside).push(a);
     if(d*e<0){const p=a.map((v,j)=>v+(b[j]-v)*d/(d-e));inside.push(p);outside.push(p)}
    }
    for(let i=2;i<outside.length;i++)result.push([t[0],t[1],outside[0],outside[i-1],outside[i]]);
    if(inside.length>=3)next.push(inside)
   }
   pending=next
  }
 }
 return result
}
function landscapeConstraints(){
 const rects=rooms.filter(r=>r[0]===0).map(([,x,y])=>[16*x,16*y,16*x+16,16*y+16,-.18]);
 const old=[tris,coarse,doorPins],pitch=$('#pitch').checked,land=$('#land').checked,ref=$('#footprint').checked;
 try{
  $('#pitch').checked=true;$('#land').checked=false;$('#footprint').checked=false;
  facadeModel(false,true);
  landscape.shell=landscapeGate(tris.filter(t=>t[0]!=='Terrain'&&t[0]!=='Screen grid'));
  const groups=new Map();
  for(const [name,,...pts] of landscape.shell){
   if(!pts.some(p=>Math.abs(p[2])<.05)||!pts.some(p=>p[2]>1))continue;
   if(!groups.has(name))groups.set(name,[Infinity,Infinity,-Infinity,-Infinity,-.18]);
   const r=groups.get(name);for(const [x,y] of pts){r[0]=Math.min(r[0],x);r[1]=Math.min(r[1],y);r[2]=Math.max(r[2],x);r[3]=Math.max(r[3],y)}
  }
  rects.push(...groups.values());
 }finally{[tris,coarse,doorPins]=old;$('#pitch').checked=pitch;$('#land').checked=land;$('#footprint').checked=ref}
 // Every measured low floor contributes a conservative terrain ceiling.
 for(const [x,y,h] of spatial.floors[0])if(h*.6<0)rects.push([x,y,x+1,y+1,h*.6-.18]);
 const p=walkPoints[routing.start];return {rects,entrance:[p[1],p[2],p[3]*.6]}
}
function landscapeField(){
 const opts=landscapeOptions(),key=JSON.stringify(opts);
 if(!landscape.field||key!==landscape.key){
  const start=performance.now(),constraints=landscapeConstraints();
  landscape.field=AtlasTerrain.create({...opts,...constraints});landscape.key=key;landscape.mesh=null;
  landscape.generationMs=performance.now()-start
 }return landscape.field
}
function landscapeTint(color,x,y,z){
 const hour=landscape.hour,night=hour===2,evening=hour===1,dawn=hour===3;
 const rgb=[16,8,0].map(k=>(parseInt(color,16)>>k)&255),tint=night?[.34,.43,.61]:evening?[1.08,.78,.60]:dawn?[.88,.80,.86]:[1.04,.97,.88];
 const d=Math.hypot(x-112,y-96),edge=Math.pow(Math.min(1,Math.max(0,(Math.max(Math.abs(x-112),Math.abs(y-96))-270)/230)),1.5)*.97,fog=Math.max(edge,$('#lsFog').checked?Math.min(.6,Math.max(0,(d-125)/700)+Math.max(0,-z-15)/320):Math.min(.45,d/2200));
 const air=night?[29,40,57]:evening?[155,127,114]:dawn?[150,153,168]:[151,167,174];
 return rgb.map((v,i)=>Math.round(Math.max(0,Math.min(255,v*tint[i]*(1-fog)+air[i]*fog))/8)*8).map(v=>Math.min(255,v).toString(16).padStart(2,'0')).join('')
}
// Snow on the hypothetical roofs: shallow pitches keep it, steep ones shed it, and a deterministic
// per-triangle hash breaks the cover into patches. Returns the colour blended towards cold white.
function landscapeRoofSnow(F,label,color,a,b,d){
 if(!/roof/i.test(label)||!$('#lsSnow').checked)return color;
 const u=b.map((v,i)=>v-a[i]),v=d.map((x,i)=>x-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;
 const flat=Math.abs(n[2])/l,t=Math.min(1,Math.max(0,(flat-.12)/.45)),hold=t*t*(3-2*t);
 const cx=(a[0]+b[0]+d[0])/3,cy=(a[1]+b[1]+d[1])/3,cover=Math.min(1,hold*(.62+.5*F.hash(Math.floor(cx*.7),Math.floor(cy*.7),91)));
 if(cover<.08)return color;
 const white=[0xe4,0xe9,0xec],rgb=[16,8,0].map(k=>(parseInt(color,16)>>k)&255);
 return rgb.map((x,i)=>Math.round(x+(white[i]-x)*cover*.88).toString(16).padStart(2,'0')).join('')
}
// Lit windows seen from outside: recesses coloured 34 2e xx (see exterior.js opening()) become warm
// and emissive (not darkened by the night tint). A deterministic share of them is lit per hour.
function landscapeWindowGlow(F,color){
 const hour=landscape.hour;
 if(!$('#lsWindows').checked||color.slice(0,4)!=='342e'||hour===0)return null;
 const id=parseInt(color.slice(4),16)-0x20,share=[0,.78,.38,.55][hour],glow=['','dea05c','ffc46b','c4965c'][hour];
 return F.hash(id,7,63)<share?glow:null
}
function landscapeGeometry(){
 const F=landscapeField(),out=[],q=F.quality,terrain=$('#lsTerrain').checked;
 landscape.hour=$('#lsHour').selectedIndex;
 function tri(label,c,a,b,d){const x=(a[0]+b[0]+d[0])/3,y=(a[1]+b[1]+d[1])/3,z=(a[2]+b[2]+d[2])/3;out.push([label,landscapeTint(c,x,y,z),a,b,d])}
 function quadL(label,c,a,b,d,e){tri(label,c,a,b,d);tri(label,c,a,d,e)}
 function rock(label,x,y,z,r,h,c,seed){
  const n=6,ring=[];for(let i=0;i<n;i++){const a=i*Math.PI*2/n,s=.8+.4*F.hash(seed,i,82);ring.push([x+Math.cos(a)*r*s,y+Math.sin(a)*r*s,z+.2*h*F.hash(seed,i,83)])}
  const top=[x+r*.23,y-r*.16,z+h];for(let i=0;i<n;i++)tri(label,landscapeShade(c,.72+.5*F.hash(seed,i,84)),ring[i],ring[(i+1)%n],top)
 }
 function branch(a,b,r,c){
  const d=b.map((v,i)=>v-a[i]),l=Math.hypot(...d),u=Math.abs(d[2]/l)>.9?[1,0,0]:[-d[1]/Math.hypot(d[0],d[1]),d[0]/Math.hypot(d[0],d[1]),0],v=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]].map(x=>x/l);
  const point=(p,t,k)=>p.map((x,j)=>x+r*t*(u[j]*Math.cos(k*Math.PI/2)+v[j]*Math.sin(k*Math.PI/2)));
  for(let i=0;i<4;i++)quadL('Vegetation',c,point(a,1,i),point(a,1,i+1),point(b,.45,i+1),point(b,.45,i))
 }
 if(terrain){
  // Adaptive tessellation: a warped, jittered base grid whose cells are subdivided near the
  // road and the abbey. Shared edges use the coarser neighbour's polyline, so there are no cracks.
  const n=[44,64,84][q],maxLevel=[1,2,3][q],corner=[];
  const axis=t=>Math.sign(t)*Math.pow(Math.abs(t),1.35)*690;
  for(let j=0;j<=n;j++){
   corner.push([]);
   for(let i=0;i<=n;i++){
    const u=(i/n-.5)*2,v=(j/n-.5)*2,stepX=Math.max(2,Math.abs(axis(Math.min(1,u+2/n))-axis(u))),stepY=Math.max(2,Math.abs(axis(Math.min(1,v+2/n))-axis(v)));
    corner[j].push([112+axis(u)+(F.hash(i,j,80)-.5)*stepX*.45,96+axis(v)+(F.hash(i,j,81)-.5)*stepY*.45])
   }
  }
  const level=[];
  for(let j=0;j<n;j++){
   level.push([]);
   for(let i=0;i<n;i++){
    const c=[corner[j][i],corner[j][i+1],corner[j+1][i],corner[j+1][i+1]],cx=(c[0][0]+c[3][0])/2,cy=(c[0][1]+c[3][1])/2;
    const size=(Math.hypot(c[1][0]-c[0][0],c[1][1]-c[0][1])+Math.hypot(c[2][0]-c[0][0],c[2][1]-c[0][1]))/2;
    const rd=F.roadAt(cx,cy).distance-size*.7,ad=F.distanceFromAbbey(cx,cy)-size*.7,target=rd<14?3.5:rd<34?7:ad<45?3.5:ad<130?8:rd<90?16:1e9;
    level[j].push(Math.max(0,Math.min(maxLevel,Math.ceil(Math.log2(size/target)))))
   }
  }
  const vertex=(x,y)=>{const nrm=F.terrainNormal(x,y);return [x,y,F.terrainHeight(x,y),nrm[0],nrm[1],nrm[2]]};
  const lerp=(A,B,t)=>A.map((v,k)=>v+(B[k]-v)*t);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const L=level[j][i],m=1<<L,c00=corner[j][i],c10=corner[j][i+1],c01=corner[j+1][i],c11=corner[j+1][i+1];
   // Edge levels: south, north, west, east. Missing neighbours keep the cell level.
   const eS=j?Math.min(L,level[j-1][i]):L,eN=j<n-1?Math.min(L,level[j+1][i]):L,eW=i?Math.min(L,level[j][i-1]):L,eE=i<n-1?Math.min(L,level[j][i+1]):L;
   const cache=new Map(),at=(a,b)=>{
    const key=a*1000+b;if(cache.has(key))return cache.get(key);
    const u=a/m,v=b/m,x=(1-v)*((1-u)*c00[0]+u*c10[0])+v*((1-u)*c01[0]+u*c11[0]),y=(1-v)*((1-u)*c00[1]+u*c10[1])+v*((1-u)*c01[1]+u*c11[1]);
    let P=null;
    const edge=(index,e)=>{const step=1<<(L-e);if(index%step===0)return null;const lo=index-index%step;return [lo,lo+step,(index-lo)/step]};
    let along=null,wing=null;
    if(b===0)along=edge(a,eS),wing=[0];else if(b===m)along=edge(a,eN),wing=[1];else if(a===0)along=edge(b,eW),wing=[2];else if(a===m)along=edge(b,eE),wing=[3];
    if(along){
     const [lo,hi,t]=along;
     const pick=k=>wing[0]<2?(wing[0]===0?[k,0]:[k,m]):(wing[0]===2?[0,k]:[m,k]);
     const A=at(...pick(lo)),B=at(...pick(hi));P=lerp(A,B,t);P[0]=x;P[1]=y;
    }else P=vertex(x,y);
    cache.set(key,P);return P
   };
   for(let b=0;b<m;b++)for(let a=0;a<m;a++){
    const A=at(a,b),B=at(a+1,b),C=at(a+1,b+1),D=at(a,b+1);
    const face=(U,V,W)=>{const x=(U[0]+V[0]+W[0])/3,y=(U[1]+V[1]+W[1])/3;tri('Terrain',F.terrainMaterial(x,y).color,U,V,W)};
    if((a+b+i+j)%2){face(A,B,D);face(B,C,D)}else{face(A,B,C);face(A,C,D)}
   }
  }
 }
 if($('#lsRoad').checked){
  for(let i=1;i<F.road.length;i++){
   const a=F.road[i-1],b=F.road[i],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),nx=-dy/l,ny=dx/l;
   const side=(p,s,w,z)=>[p[0]+nx*s*w,p[1]+ny*s*w,z];
   quadL('Access road','887c68',side(a,1,a[3],a[2]+.045),side(a,-1,a[3],a[2]+.045),side(b,-1,b[3],b[2]+.045),side(b,1,b[3],b[2]+.045));
   // Worn wheel ruts and a grassy crown: the track reads as used, not painted.
   const off=(p,o,z)=>[p[0]+nx*o,p[1]+ny*o,z];
   for(const s of [-1,1])quadL('Access road','6d604c',off(a,s*1.12+.18,a[2]+.06),off(a,s*1.12-.18,a[2]+.06),off(b,s*1.12-.18,b[2]+.06),off(b,s*1.12+.18,b[2]+.06));
   quadL('Access road','77734f',off(a,.32,a[2]+.055),off(a,-.32,a[2]+.055),off(b,-.32,b[2]+.055),off(b,.32,b[2]+.055));
   for(const s of [-1,1]){
    const A=side(a,s,a[3],a[2]),B=side(b,s,b[3],b[2]);
    const U=side(a,s,a[3]+.25,a[2]-.1),V=side(b,s,b[3]+.25,b[2]-.1);
    quadL('Drainage','53584e',A,B,V,U);
    // Dry-stone retaining face only on the downhill side and never taller than a plausible wall.
    const drop=Math.min(A[2]-F.terrainHeight(A[0]+nx*s*1.8,A[1]+ny*s*1.8),B[2]-F.terrainHeight(B[0]+nx*s*1.8,B[1]+ny*s*1.8));
    if(drop>.7){const H=Math.min(drop+.2,2.6);quadL('Retaining structures','8a8374',B,A,[A[0],A[1],A[2]-H],[B[0],B[1],B[2]-H])}
    // Dry-stone parapet blocks on the exposed downhill edge near the abbey: the steep
    // mule track reading (Sacra di San Michele as historical inspiration, level 3).
    if(i<44&&drop>1.4&&i%3===0)rock('Retaining structures',A[0]+nx*s*.4,A[1]+ny*s*.4,A[2]-.2,.34,.42,'7d7462',i*2+s)
   }
  }
 }
 if($('#lsTrees').checked)for(const p of F.vegetation){
  const {x,y,z,height:h,radius:r,angle:a,species,seed}=p,conifer=species==='abete'||species==='peccio',near=Math.hypot(x-136,y-210)<190;
  branch([x,y,z],[x+.25,y-.15,z+h*.9],r,'554c40');
  const levels=near?[5,7,10][q]:4;
  for(let j=0;j<levels;j++){
   const t=.23+j*.66/levels,theta=a+j*2.399,reach=(conifer?(1-t)*.33:.20)*h*(.7+.45*F.hash(seed,j,88)),A=[x,y,z+h*t],B=[x+Math.cos(theta)*reach,y+Math.sin(theta)*reach,z+h*(t+(conifer?-.07:.14))];
   branch(A,B,r*(1-t)*.5,'665949');
   if(species==='spoglio'||(!conifer&&F.hash(seed,j,89)<.37)){
    if(near)branch(B,[B[0]+Math.cos(theta+.4)*1.8,B[1]+Math.sin(theta+.4)*1.8,B[2]+1.7],.07,'6b6154');
   }else{
    const c=conifer?(F.hash(seed,j,86)<.5?'35493f':'41584a'):species==='faggio'?(F.hash(seed,j,86)<.5?'77654a':'8a6a44'):(F.hash(seed,j,86)<.5?'7c704c':'6d6a42');
    rock('Vegetation',B[0],B[1],B[2]-.6,reach*(conifer?.64:.80),conifer?1.5:2.6,c,seed+j);
    // A second, offset crown mass breaks the single-blob silhouette on nearby trees.
    if(near)rock('Vegetation',B[0]+Math.cos(theta+1.7)*reach*.42,B[1]+Math.sin(theta+1.7)*reach*.42,B[2]-.2,reach*.5,conifer?1.1:1.9,landscapeShade(c,1.12),seed+40+j)
   }
  }
  if(near&&F.hash(seed,0,90)<.45)rock('Understory',x+2,y-2,z,1.2,.7,'5b6350',seed);
  if(near&&F.hash(seed,1,90)<.3)rock('Understory',x-2.4,y+1.6,z,.9,.55,'66543e',seed+9)
 }
 if($('#lsRocks').checked)for(let i=0;i<[65,130,240][q];i++){
  const x=-230+F.hash(i,1,93)*700,y=-200+F.hash(i,2,93)*760;
  if(F.distanceFromAbbey(x,y)<2.5||F.roadAt(x,y).distance<8)continue;
  if(F.terrainSlope(x,y)<.22)continue;
  rock('Rocks',x,y,F.terrainHeight(x,y)-1,2+F.hash(i,3,93)*4,2+F.hash(i,4,93)*6,'928e80',i)
 }
 if($('#lsMountains').checked){
  // Distant mountains as stacked silhouette layers, like cut paper with mist between the planes: five near-vertical curtains around the
  // abbey, each with its own ridge line (ridged noise: sharp peaks, wide saddles). Nearer layers are darker and greener, farther ones
  // paler and bluer; every layer dissolves into the air colour towards its foot, so the ridges read against each other. Vertical
  // curtains have no sloping flank to stripe, so there are no radial streaks.
  const LAYERS=5,N=200,ROWS=4,snowOn=$('#lsSnow').checked,noise=F.noise;
  const rgb=c=>[16,8,0].map(k=>(c>>k)&255),mixc=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const near=rgb(0x3f5048),far=rgb(0x8d9faa),rockC=rgb(0x7f8584),snowC=rgb(0xdfe5e8),air=rgb(0xa9b8c0);
  const hexc=c=>c.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('');
  for(let j=0;j<LAYERS;j++){
   const f=j/(LAYERS-1),r0=900+j*110,amp=60+j*30,foot=-150,crest=[];
   for(let k=0;k<=N;k++){
    const kk=k%N,a=kk*Math.PI*2/N,c=Math.cos(a),s=Math.sin(a);
    let sum=0,tot=0,w=1,fr=1;
    for(let o=0;o<3;o++){const n=1-Math.abs(2*noise(2.3*fr*c+7+j*13,2.3*fr*s+5+o*5,60+o)-1);sum+=w*n*n;tot+=w;w*=.5;fr*=2.3}
    crest.push({c,s,z:-10+amp*(.25+.75*Math.pow(sum/tot,1.4)),rr:r0+40*(noise(1.5*c+9,1.5*s+9+j,97)-.5)})
   }
   const at=(k,t)=>{const p=crest[k],z=p.z+(foot-p.z)*t,rr=p.rr-(p.z-foot)*.25*t;return [112+rr*p.c,96+rr*p.s,z]};
   const base=mixc(near,far,f);
   for(let k=0;k<N;k++)for(let r=0;r<ROWS;r++){
    const t0=r/ROWS,t1=(r+1)/ROWS,A=at(k,t0),B=at(k+1,t0),C=at(k+1,t1),D=at(k,t1);
    const light=.92+.14*(noise(k*.04+j*3,r*.5,93)-.5),u=noise(k*.09+j*5,r*.7,95);
    let col=mixc(base,rockC,(1-t0)*(.25+.45*f)+.2*u);
    // Snow on the highest crests (a little always, more with "Neve e brina").
    const zc=(crest[k].z+crest[k+1].z)/2,snowT=Math.max(0,(zc-(snowOn?50:105)))/90;
    if(r===0&&snowT>0)col=mixc(col,snowC,Math.min(.95,.35+snowT*1.2));
    else if(r===1&&snowT>.5)col=mixc(col,snowC,Math.min(.6,snowT-.4));
    col=mixc(col.map(x=>x*light),air,Math.min(.93,.1+.45*f+.62*t0*t0));
    quadL('Distant mountains',hexc(col),A,B,C,D)
   }
  }
 }
 if($('#lsWalls').checked){
  // Conservative boundary near the facade footprint, leaving the gate corridor open.
  for(const [a,b] of [[[7,12],[214,12]],[[7,12],[7,165]],[[214,12],[214,165]],[[7,165],[126,165]],[[146,165],[214,165]]]){
   const len=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(len/6);
   for(let i=0;i<n;i++){
    const p=a.map((v,j)=>v+(b[j]-v)*i/n),r=a.map((v,j)=>v+(b[j]-v)*(i+1)/n),h=F.terrainHeight(...p)-.3,H=F.terrainHeight(...r)-.3;
    quadL('Hypothetical perimeter','948c78',[...p,h],[...r,H],[...r,H+2.7],[...p,h+2.7]);
    if(i%4===0)rock('Hypothetical buttress',p[0],p[1],h,.9,2.4,'8c8370',i)
   }
  }
 }
 // Foundation skirts close the shell's zero-elevation base in dark rubble stone, and a
 // scree apron spreads from the wall foot over the slope: the visible contact that stops
 // the building reading as a model placed on the terrain.
 for(const [label,c,a,b,d] of landscape.shell){
  const edge=[a,b,d].filter(p=>Math.abs(p[2])<.05);
  if(edge.length!==2||Math.hypot(edge[0][0]-edge[1][0],edge[0][1]-edge[1][1])<=.1)continue;
  const [A,B]=edge;
  quadL('Foundations','6f6250',A,B,[B[0],B[1],F.terrainHeight(B[0],B[1])-.7],[A[0],A[1],F.terrainHeight(A[0],A[1])-.7]);
  const mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2,dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy);
  let nx=-dy/l,ny=dx/l;
  if((mx+nx-112)**2+(my+ny-96)**2<(mx-112)**2+(my-96)**2){nx=-nx;ny=-ny}
  const out=(P,w)=>[P[0]+nx*w,P[1]+ny*w,F.terrainHeight(P[0]+nx*w,P[1]+ny*w)+.06];
  quadL('Foundations','5d5648',out(A,.1),out(B,.1),out(B,2.6),out(A,2.6))
 }
 return out
}
// Diagnostic used by tests. Edges of mixed-level cells form T-junctions, so openness is judged
// geometrically: across every unmatched interior edge the mesh height must agree within 3 cm-units.
function landscapeIntegrity(){
 landscapeField();if(!landscape.mesh)landscapeModel();
 const key=p=>Math.round(p[0]*500)+','+Math.round(p[1]*500)+','+Math.round(p[2]*500),edges=new Map(),faces=[],bins=new Map(),cell=24;let invalid=0;
 for(const [label,,...v] of landscape.mesh){
  if(label!=='Terrain')continue;faces.push(v);
  if(v.some(p=>!p.slice(0,3).every(Number.isFinite)))invalid++;
  for(let i=0;i<3;i++){
   const a=v[i],b=v[(i+1)%3],ka=key(a),kb=key(b),k=ka<kb?ka+'|'+kb:kb+'|'+ka;
   const e=edges.get(k)||{n:0,a,b};e.n++;edges.set(k,e)
  }
  const xs=v.map(p=>p[0]),ys=v.map(p=>p[1]);
  for(let i=Math.floor(Math.min(...xs)/cell);i<=Math.floor(Math.max(...xs)/cell);i++)for(let j=Math.floor(Math.min(...ys)/cell);j<=Math.floor(Math.max(...ys)/cell);j++){const k=i+','+j;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(v)}
 }
 const height=(x,y)=>{
  for(const [A,B,C] of bins.get(Math.floor(x/cell)+','+Math.floor(y/cell))||[]){
   const d=(B[1]-C[1])*(A[0]-C[0])+(C[0]-B[0])*(A[1]-C[1]),u=((B[1]-C[1])*(x-C[0])+(C[0]-B[0])*(y-C[1]))/d,v=((C[1]-A[1])*(x-C[0])+(A[0]-C[0])*(y-C[1]))/d;
   if(u>=-1e-9&&v>=-1e-9&&u+v<=1+1e-9)return u*A[2]+v*B[2]+(1-u-v)*C[2]
  }return null
 };
 let open=0,overshared=0,worst=0;
 for(const {n,a,b} of edges.values()){
  if(n>2)overshared++;
  const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;
  if(n!==1||Math.max(Math.abs(x-112),Math.abs(y-96))>=560)continue;
  const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l*.01,ny=(b[0]-a[0])/l*.01,L=height(x+nx,y+ny),R=height(x-nx,y-ny);
  if(L===null||R===null){open++;continue}
  worst=Math.max(worst,Math.abs(L-R));if(Math.abs(L-R)>.03)open++
 }
 return {terrainTriangles:faces.length,invalid,interiorOpenEdges:open,overSharedEdges:overshared,worstSeamHeight:+worst.toFixed(4)}
}
function landscapeModel(refit=false){
 const start=performance.now();
 landscape.mesh=landscapeGeometry();
 const FS=landscapeField();landscape.hour=$('#lsHour').selectedIndex;
 tris=landscape.shell.map(([l,c,a,b,d])=>[l,landscapeWindowGlow(FS,c)||landscapeTint(landscapeRoofSnow(FS,l,c,a,b,d),(a[0]+b[0]+d[0])/3,(a[1]+b[1]+d[1])/3,(a[2]+b[2]+d[2])/3),a,b,d]).concat(landscape.mesh);coarse=tris;doorPins=[];
 // Orbit views draw the scene without the curtain geometry (first person keeps it): see landscapeBackdrop.
 landscape.base=tris.filter(t=>t[0]!=='Distant mountains');
 landscape.stats={generationMs:landscape.generationMs,meshMs:performance.now()-start,triangles:tris.length,landscapeTriangles:landscape.mesh.length,trees:landscape.field.vegetation.length,materialBuckets:new Set(tris.map(t=>t[1])).size,geometryBytes:tris.length*9*4};
 $('#lsStats').textContent=tris.length.toLocaleString('it')+' triangoli · '+landscape.stats.trees+' alberi · generazione '+landscape.stats.generationMs.toFixed(0)+' ms · geometria '+landscape.stats.meshMs.toFixed(0)+' ms';
 $('#heading').textContent='Abbazia · paesaggio naturale';$('#gstats').textContent=$('#lsStats').textContent;
 for(const id of ['#unityPanel','#exteriorPanel','#indoorPanel'])$(id).hidden=true;
 $('#msg').textContent='Paesaggio ipotetico · fine autunno 1327 · nessuna georeferenziazione reale.';
 if(refit)landscapeView(0);else render()
}
globalModel=function(refit,joined=-1){if(joined<0&&view===4&&$('#extent').selectedIndex===landscapeIndex){if($('#lsEnabled').checked)return landscapeModel(refit);$('#extent').selectedIndex=unityIndex}return originalGlobalModel(...arguments)};
function landscapeOpen(){ $('#lsEnabled').checked=true;$('#landscapePanel').open=true;goExtent(landscapeIndex);landscapeView(0)}
function landscapeHide(){ $('#lsEnabled').checked=false;landscape.outdoor=null;goExtent(unityIndex)}
function landscapeChange(){
 landscape.field=null;landscape.mesh=null;tour.mesh=null;
 if(!$('#lsEnabled').checked){if(landscape.outdoor){landscape.outdoor=null;tourJump('start')}if($('#extent').selectedIndex===landscapeIndex)goExtent(unityIndex);return}
 if(tour.open&&landscape.outdoor){const p=landscapeField().road[0];landscape.outdoor={x:p[0],y:p[1]+3};landscapeModel(false);tourPaint();return}
 goExtent(landscapeIndex)
}
function landscapeView(i=0){
 if(!landscapeActive()){landscapeOpen();if(!i)return}
 const poses=[[112,110,-6,385,-.42,.55],[118,138,-2,430,2.9,.24],[132,242,-6,190,.12,.55],[136,178,5,118,.22,.32],[112,160,-20,800,0,1.49],[-26,260,-12,230,-.55,.28],[80,100,-18,590,1.1,.48],[112,220,-15,1050,2.7,.26]];
 [cx,cy,cz,span,a,b]=poses[i];px=py=0;zoom=1;
 if(i===7&&$('#lsHour').selectedIndex!==1){$('#lsHour').selectedIndex=1;landscapeModel(false)}
 $('#lsCamera').selectedIndex=i;render()
}
reset=function(){if(landscapeActive())landscapeView(0);else originalReset()};
// Orbit views (orthographic, both engines) cannot show distant mountains as geometry: a far ring is either cropped by the frame or reads as
// a crater. They are painted as a backdrop instead: five layers of ridge silhouettes (cut-paper look) with mist between the planes,
// scrolled by the viewing azimuth. First person (perspective) keeps the curtain geometry of 'Distant mountains'.
function landscapeBackdrop(g,W,H,under){
 if(!landscapeActive())return;
 const h=landscape.hour,F=landscapeField(),noise=F.noise,mountains=$('#lsMountains').checked,snowOn=$('#lsSnow').checked;
 const sky=h===2?['#091322','#354656']:h===1?['#555264','#b39781']:h===3?['#666d89','#c7b9aa']:['#536c81','#b7c1bc'];
 const pal=[
  {near:[63,80,72],far:[141,159,170],air:[183,193,188],snow:[222,228,232]},
  {near:[74,62,70],far:[170,140,136],air:[179,151,129],snow:[238,214,200]},
  {near:[14,22,34],far:[34,47,66],air:[53,70,86],snow:[95,112,132]},
  {near:[58,60,78],far:[150,150,172],air:[199,185,170],snow:[226,222,230]}][h]||{};
 const mix=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t),css=c=>'rgb('+c.map(v=>Math.round(v)).join(',')+')';
 // Where the far horizon sits: low pitch shows it high up the frame, a steep top-down view hides it.
 const yh=H*Math.max(-.3,Math.min(.5,.5-.6*(b-.2))),fov=1.75,K=W/fov;
 const paintSky=()=>{
  const gr=g.createLinearGradient(0,0,0,H);
  gr.addColorStop(0,sky[0]);gr.addColorStop(.38,sky[1]);gr.addColorStop(.72,css(mix(pal.air,pal.far,.45)));gr.addColorStop(1,css(mix(pal.air,pal.near,.78)));
  g.fillStyle=gr;g.fillRect(0,0,W,H);
  // Low sun (or moon) with a wide halo, placed by hour and scrolled with the azimuth:
  // the warm key light the whole scene is graded around.
  const sunA=[-.7,2.2,.4,-2.4][h],rel=((sunA-a+Math.PI*3)%(Math.PI*2))-Math.PI;
  if(Math.abs(rel)<1.15&&h!==2){
   const sx=W/2+rel*K,sy=yh-H*(h===0?.34:h===1?.13:.2),warm=h===1?'255,176,102':h===3?'255,196,150':'255,226,178';
   const halo=g.createRadialGradient(sx,sy,0,sx,sy,H*.55);
   halo.addColorStop(0,`rgba(${warm},.85)`);halo.addColorStop(.12,`rgba(${warm},.38)`);halo.addColorStop(1,`rgba(${warm},0)`);
   g.fillStyle=halo;g.fillRect(0,0,W,H);
   g.beginPath();g.arc(sx,sy,Math.max(7,H*.018),0,7);g.fillStyle=`rgba(${warm},.95)`;g.fill()
  }
  // Slow cloud bands, deterministic in azimuth so they scroll with the view.
  g.save();
  for(let band=0;band<3;band++){
   const cy=yh-H*(.42-band*.13);
   for(let i=0;i<26;i++){
    const th=-Math.PI/2+((i*97+band*41)%260)/100-a,c=Math.cos(th),s=Math.sin(th);
    const n=noise(1.8*c+band*7,1.8*s+3,71+band);
    if(n<.52)continue;
    const x=W/2+(((i*97+band*41)%260)/100-1.3)*K,y=cy+(n-.65)*H*.05,r=H*(.05+.09*n);
    const cg=g.createRadialGradient(x,y,0,x,y,r);
    const tone=h===2?'160,180,205':h===1?'232,190,160':'238,242,240';
    cg.addColorStop(0,`rgba(${tone},${.16+.2*n})`);cg.addColorStop(1,`rgba(${tone},0)`);
    g.fillStyle=cg;g.beginPath();g.ellipse(x,y,r*2.6,r*.42,0,0,7);g.fill()
   }
  }
  g.restore()
 };
 g.save();
 if(!under)paintSky();
 g.globalCompositeOperation=under?'destination-over':'source-over';
 if(mountains&&yh>-H*.1){
  const L=5,order=[...Array(L).keys()];
  if(!under)order.reverse();   // painted over: far first; painted under: near first
  for(const j of order){
   // The terrain itself now climbs into a massif, so the painted backdrop only carries
   // the far horizon: lower, paler and mistier, meeting the real slopes instead of
   // floating behind a bowl.
   const f=j/(L-1),amp=H*(.085+.04*j),ridge=x=>{
    const th=-Math.PI/2+(x-W/2)/K-a,c=Math.cos(th),s=Math.sin(th);
    let sum=0,tot=0,w=1,fr=1;
    for(let o=0;o<3;o++){const n=1-Math.abs(2*noise(2.1*fr*c+7+j*13,2.1*fr*s+5+o*5,60+o)-1);sum+=w*n*n;tot+=w;w*=.5;fr*=2.3}
    return .2+.8*Math.pow(sum/tot,1.35)
   };
   const top=mix(pal.near,pal.far,.35+.65*f),foot=mix(top,pal.air,.55+.4*f),base=yh+H*.03-j*H*.012;
   const gr=g.createLinearGradient(0,base-amp,0,base+H*.12);gr.addColorStop(0,css(mix(top,pal.air,.12+.2*f)));gr.addColorStop(.55,css(mix(top,pal.air,.4+.2*f)));gr.addColorStop(1,css(mix(foot,pal.air,.8)));
   const ys=[];for(let x=0;x<=W;x+=3)ys.push(base-amp*ridge(x));
   g.beginPath();g.moveTo(0,H);ys.forEach((y,i)=>g.lineTo(i*3,y));g.lineTo(W,H);g.closePath();g.fillStyle=gr;g.fill();
   // Snow on the highest crests (a little always, more with "Neve e brina"): smooth caps that follow the ridge line.
   const thr=snowOn?.52:.8;g.fillStyle=css(mix(pal.snow,pal.air,.25+.3*f));g.globalAlpha=.88;
   for(let i=0;i<ys.length;){
    if((base-ys[i])/amp<=thr){i++;continue}
    let k=i;while(k<ys.length&&(base-ys[k])/amp>thr)k++;
    g.beginPath();g.moveTo(i*3,ys[i]);
    for(let m=i;m<k;m++)g.lineTo(m*3,ys[m]);
    for(let m=k-1;m>=i;m--){const r=(base-ys[m])/amp,drop=Math.min(amp*.3,(r-thr)*amp*1.1+2)*(.7+.5*noise(m*.17+j*5,j,80));g.lineTo(m*3,ys[m]+drop)}
    g.closePath();g.fill();i=k
   }
   g.globalAlpha=1;
   // A mist stratum pooled at the foot of each ridge: layered depth instead of cut paper.
   const mg=g.createLinearGradient(0,base-amp*.34,0,base+H*.1);
   mg.addColorStop(0,'rgba(0,0,0,0)');mg.addColorStop(.62,css(mix(pal.air,pal.far,.3)).replace('rgb','rgba').replace(')',`,${.28+.3*f})`));mg.addColorStop(1,'rgba(0,0,0,0)');
   g.fillStyle=mg;g.fillRect(0,base-amp*.34,W,amp*.34+H*.1)
  }
 }
 if(under)paintSky();
 g.restore()
}
draw=function(){
 // Orbit views never draw the curtain geometry: the backdrop stands in for it (see landscapeBackdrop).
 const saved=[tris,coarse],orbit=landscapeActive()&&landscape.base;
 if(orbit)tris=coarse=landscape.base;
 try{originalDraw()}finally{if(orbit)[tris,coarse]=saved}
 if(!landscapeActive()||threeActive)return;
 landscapeBackdrop(ctx,canvas.width,canvas.height,true)
};
function landscapeDownload(data,name,type){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function landscapeExport(kind){
 landscapeField();if(!landscape.mesh)landscapeModel();const old=tris;
 try{tris=kind==='AbbeyLandscape'?landscape.shell.concat(landscape.mesh):kind==='Landscape'?landscape.mesh:landscape.mesh.filter(t=>kind==='Vegetation'?['Vegetation','Understory'].includes(t[0]):['Terrain','Access road','Drainage','Retaining structures'].includes(t[0]));landscapeDownload(modelGLB(),kind+'.glb','model/gltf-binary')}finally{tris=old}
}
function landscapeDataset(){
 const F=landscapeField(),features=[],add=(geometry,properties)=>features.push({type:'Feature',geometry,properties});
 for(const [x,y,X,Y,z] of F.rects)add({type:'Polygon',coordinates:[[[x,y],[X,y],[X,Y],[x,Y],[x,y]]]},{kind:'footprint',terrainCeiling:z,evidence:'conservative spatial and inferred facade envelope'});
 add({type:'LineString',coordinates:F.road.map(p=>p.slice(0,3))},{kind:'road',evidence:'hypothetical',maxLongitudinalGrade:.105});
 for(const p of F.vegetation)add({type:'Point',coordinates:[p.x,p.y,p.z]},{...p,kind:'vegetation'});
 for(let y=-300;y<=600;y+=20)for(let x=-340;x<=580;x+=20)add({type:'Point',coordinates:[x,y,F.terrainHeight(x,y)]},{kind:'terrainSample',slopeRadians:F.terrainSlope(x,y),walkable:F.isWalkableTerrain(x,y),material:F.terrainMaterial(x,y)});
 return {type:'FeatureCollection',atlas:{coordinateSystem:'Local Atlas XY, Z up; not WGS84; no geographic coordinates',units:'model units; not surveyed metres',seed:F.seed,quality:F.quality,density:F.density,snow:F.snow,algorithmVersion:1,sampleSpacing:20,bounds:F.bounds},features}
}
function landscapeData(){landscapeDownload(JSON.stringify(landscapeDataset()),'Landscape-local.geojson','application/geo+json')}
// Outdoor movement is continuous and never adds or edits original routing nodes.
function landscapeWalk(){landscapeOpen();tourOpen();landscapeExit()}
function landscapeExit(){
 if(!$('#lsEnabled').checked)return;const F=landscapeField();
 if(!landscape.mesh)landscapeModel();landscape.outdoor={x:F.entrance[0],y:F.entrance[1]+2};tour.step=null;tour.auto=false;tour.keys.clear();tour.mesh=null;tour.yaw=Math.PI/2;tour.pitch=.04;tourPaint()
}
function landscapeEnter(){landscape.outdoor=null;tour.mesh=null;tourJump('start')}
function landscapeMove(dx,dy){
 const p=landscape.outdoor,F=landscapeField(),n=Math.ceil(Math.hypot(dx,dy)/.3)||1;
 for(let i=0;i<n;i++){
  const x=p.x+dx/n,y=p.y+dy/n;
  if(Math.hypot(x-F.entrance[0],y-F.entrance[1])<1.6&&dy<0){landscapeEnter();return true}
  if(F.isWalkableTerrain(x,y)&&Math.abs(F.terrainHeight(x,y)-F.terrainHeight(p.x,p.y))<.35){p.x=x;p.y=y}
 }return false
}
function landscapeTick(now){
 const dt=Math.max(.001,Math.min(.1,(now-(tour.stamp||now-17))/1000));tour.stamp=now;
 const held=k=>+tour.keys.has(k);tour.yaw+=(held('arrowright')-held('arrowleft'))*dt*2;
 const p=held('w')+held('arrowup')-held('s')-held('arrowdown'),q=held('d')-held('a'),d=Math.hypot(p,q)||1,c=Math.cos(tour.yaw),s=Math.sin(tour.yaw);
 landscapeMove((p*c-q*s)*dt*4/d,(p*s+q*c)*dt*4/d);tourPaint();
 if(tour.keys.size)tourSchedule();else tour.stamp=0
}
function landscapeTourScene(){
 const F=landscapeField(),p=landscape.outdoor;
 if(!landscape.mesh)landscapeModel();
 tour.layer=0;tour.joint=undefined;tour.mask=doorBits;tour.candles=[];
 const faces=landscape.shell.concat(landscape.mesh),r=115;
 tour.mesh=faces.filter(t=>!t[0].startsWith('Distant')&&t.slice(2).some(v=>Math.abs(v[0]-p.x)<r&&Math.abs(v[1]-p.y)<r));
 tour.tiles=new Map();
 for(const t of tour.mesh){
  const pts=t.slice(2),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
  for(let x=Math.floor(Math.min(...xs)/8);x<=Math.floor(Math.max(...xs)/8);x++)for(let y=Math.floor(Math.min(...ys)/8);y<=Math.floor(Math.max(...ys)/8);y++){const k=x+256*y;if(!tour.tiles.has(k))tour.tiles.set(k,[]);tour.tiles.get(k).push(t)}
 }
 landscape.tourCenter=[p.x,p.y]
}
function landscapeTourMap(eye){
 const el=$('#radar');if(el.hidden)return;const g=el.getContext('2d'),F=landscapeField(),U=x=>180+(x-eye.x)*1.2,V=y=>180+(y-eye.y)*1.2;
 g.fillStyle='#283b40';g.fillRect(0,0,360,360);
 g.fillStyle='#818778';for(const [x,y,X,Y] of F.rects)g.fillRect(U(x),V(y),(X-x)*1.2,(Y-y)*1.2);
 g.strokeStyle='#e2c99a';g.lineWidth=4;g.beginPath();F.road.forEach((p,i)=>i?g.lineTo(U(p[0]),V(p[1])):g.moveTo(U(p[0]),V(p[1])));g.stroke();
 g.fillStyle='#a7c998';for(const p of F.vegetation)g.fillRect(U(p.x),V(p.y),2,2);
 g.fillStyle='#97ffe2';g.beginPath();g.arc(180,180,5,0,7);g.fill();g.strokeStyle='#97ffe2';g.beginPath();g.moveTo(180,180);g.lineTo(180+22*Math.cos(tour.yaw),180+22*Math.sin(tour.yaw));g.stroke();g.fillStyle='#fff';g.font='20px system-ui';g.fillText('N ↑',12,26)
}

// The visitor: William of Baskerville or Adso of Melk walking inside the visit, followed by four cameras: first person (figure
// hidden), third person, isometric, top-down. Two looks: the painted 3D models (assets/characters/<kind>-3d.glb, fetched on a web
// server) and the illustrated sprites (the maintainer's drawings, embedded). Neither copies the 1987 game sprite or the likeness of
// an actor. The figure moves only because the visit's walker moves: it does not touch the routing graph and it has no goals.

const visitorKinds={
 william:{name:'Guglielmo da Baskerville',height:1.9},
 adso:{name:'Adso da Melk',height:1.64}
};
const visitor={kind:'william',style:1,cam:0,heading:0,phase:0,moving:false,last:null,firstPitch:.07,fresh:true};
// [orbit distance, preset pitch] for first person, third person, isometric, top-down.
const visitorOrbit=[[0,0],[3,-.16],[6.8,-.62],[7.5,-1.42]];
// Height above the figure's feet at which the scene is cut away in the high cameras.
const visitorCut=[0,0,1.55,2.3];

// A loaded model keeps its own shape; only a small stride bob and sway are added so it does not slide.
// Walk cycle without a skeleton. The models are static meshes (feet at z=0, lateral axis y, A-pose arms), so the walk is a weighted
// deformation made per vertex: the robe hem swings about the hips, opposite sides in opposite phase, and the arms swing about the
// shoulders against the legs. The weights come from the model itself (skirt and shoulder widths measured once) and are cached on each
// vertex, so a model loaded from any GLB with the same conventions walks too. Amplitudes are small on purpose.
const visitorWalk={legAngle:.10,armAngle:.3,hip:.46,shoulder:.78};
function visitorRig(model){
 if(model.rig)return model.rig;
 const H=model.height||1.8;let skirt=0,shoulder=0;
 for(const f of model.faces)for(let i=1;i<4;i++){const v=f[i],z=v[2]/H,a=Math.abs(v[1]);if(z<.25)skirt=Math.max(skirt,a);else if(z>.72&&z<.8)shoulder=Math.max(shoulder,a)}
 return model.rig={H,skirt:skirt||.3*H/1.9,shoulder:shoulder||.2*H/1.9}
}
function visitorWeights(v,rig){
 const sm=(a,b,t)=>{t=Math.max(0,Math.min(1,(t-a)/(b-a)));return t*t*(3-2*t)};
 const z=v[2]/rig.H,y=v[1],body=rig.skirt+(rig.shoulder-rig.skirt)*Math.max(0,Math.min(1,(z-.25)/.53));
 // Arms: outside the body envelope, between the shoulder and the hands. Legs: the robe below the hip, except where the arms are.
 const arm=sm(0,.05*rig.H/1.9,Math.abs(y)-body-.015*rig.H/1.9)*sm(.8,.56,z)*sm(.2,.3,z);
 const leg=sm(visitorWalk.hip,visitorWalk.hip-.14,z)*(1-arm);
 return v.rw=[leg,arm,Math.tanh(y/(.07*rig.H/1.9))]
}
function visitorModelFigure(model,x,y,z,heading,phase,moving,marker){
 const sw=moving?Math.sin(phase):0,rig=moving&&model.faces.length?visitorRig(model):null,bob=moving?.02*Math.abs(Math.sin(phase)):0,wob=.045*sw,cw=Math.cos(wob),sn=Math.sin(wob);
 const co=Math.cos(heading),si=Math.sin(heading);
 const place=v=>{
  let vx=v[0];
  if(rig){const w=v.rw||visitorWeights(v,rig),H=rig.H;vx+=w[2]*sw*(w[0]*visitorWalk.legAngle*(visitorWalk.hip*H-v[2])-w[1]*visitorWalk.armAngle*(visitorWalk.shoulder*H-v[2]))}
  const a=vx*cw-v[1]*sn,b=vx*sn+v[1]*cw,n0=v[3]*cw-v[4]*sn,n1=v[3]*sn+v[4]*cw;
  return [x+a*co-b*si,y+a*si+b*co,z+v[2]+bob,n0*co-n1*si,n0*si+n1*co,v[5]]
 };
 const out=model.faces.map(([c,p,q,r,uv,tex,tint])=>['VisitorModel',c,place(p),place(q),place(r),uv,tex,tint,model]);
 for(let i=0;i<12;i++){const a=2*Math.PI*i/12,b=2*Math.PI*(i+1)/12,p=(t,d)=>[x+Math.cos(t)*d,y+Math.sin(t)*d*.8,z+.012];out.push(['Visitor','4a3b32',[x,y,z+.012],p(a,.3),p(b,.3)])}
 if(marker)for(let i=0;i<24;i++){
  const a=2*Math.PI*i/24,b=2*Math.PI*(i+1)/24,R=.62,r=.5,at=(t,d)=>[x+Math.cos(t)*d,y+Math.sin(t)*d,z+.035];
  out.push(['Visitor','f0c06a',at(a,R),at(b,R),at(a,r)],['Visitor','f0c06a',at(b,R),at(b,r),at(a,r)])
 }
 return out
}
// The figure at a place: the loaded model (custom file first, then the painted one) with its ground shadow and, from the high
// cameras, the warm ring. Without a model only the shadow and the ring remain.
function visitorFigure(kind,x,y,z,heading,phase,moving,marker,style){
 const model=visitorCustom[kind]||(style===1?visitorPainted[kind]:null)||{faces:[]};
 return visitorModelFigure(model,x,y,z,heading,phase,moving,marker)
}

function visitorOn(){return visitor.cam>0}
// The first time the visit opens, people start behind the character (third person) so they see who they are walking with.
// Automated browsers keep first person (the weathering tests compare plain first-person frames).
function visitorFirstOpen(){
 if(visitor.opened)return;
 visitor.opened=true;
 if(typeof navigator!=='undefined'&&navigator.webdriver===false&&!visitor.cam)visitorCamera(1)
}
// Camera chosen in the visit: 0 first person, 1 third person, 2 isometric, 3 top-down.
function visitorCamera(n){
 n=Math.max(0,Math.min(3,Math.floor(+n)||0));
 const was=visitor.cam;if(n===was)return;
 if(!was)visitor.firstPitch=tour.pitch;
 visitor.cam=n;visitor.last=null;
 tour.pitch=n?visitorOrbit[n][1]:visitor.firstPitch;
 // Isometric: diagonal azimuth; top-down: grid-aligned.
 if(n===2)tour.yaw=Math.round((tour.yaw-Math.PI/4)/(Math.PI/2))*Math.PI/2+Math.PI/4;
 if(n===3)tour.yaw=Math.round(tour.yaw/(Math.PI/2))*Math.PI/2;
 if(n===1)visitor.heading=tour.yaw;
 const select=$('#visitorCam');if(select&&select.selectedIndex!==n)select.selectedIndex=n;
 tour.mesh=null;
 if(typeof tourPaint==='function'&&tour.open)tourPaint()
}
function visitorStyle(n){
 visitor.style=[0,1].includes(+n)?+n:1;
 const select=$('#visitorStyle');if(select&&select.selectedIndex!==visitor.style)select.selectedIndex=visitor.style;
 try{localStorage.setItem('atlas.visitorLook',String(visitor.style))}catch(e){}
 if(typeof tourPaint==='function'&&tour.open)tourPaint()
}
function visitorWho(kind){
 if(!visitorKinds[kind])return;
 visitor.kind=kind;
 const select=$('#visitorWho');if(select&&select.value!==kind)select.value=kind;
 try{localStorage.setItem('atlas.visitor',kind)}catch(e){}
 if(typeof tourPaint==='function'&&tour.open)tourPaint()
}
// Called by every visit paint with the body (the walker's position). Returns the camera to render with: the body itself
// in first person, otherwise an orbiting camera that also carries the figure's faces.
function visitorEye(body){
 if(!visitor.cam){visitor.last=null;return body}
 const feet=body.z-1.62,last=visitor.last;
 if(last&&last.floor===body.floor&&last.outdoor===!!body.outdoor){
  const dx=body.x-last.x,dy=body.y-last.y,d=Math.hypot(dx,dy);
  if(d>.002&&d<3){
   visitor.moving=true;visitor.phase+=d*2.7;
   visitor.heading=visitorTurn(visitor.heading,Math.atan2(dy,dx),.5)
  }else{
   visitor.moving=false;
   if(visitor.cam===1)visitor.heading=visitorTurn(visitor.heading,tour.yaw,.2)
  }
 }else visitor.moving=false;
 visitor.last={floor:body.floor,x:body.x,y:body.y,outdoor:!!body.outdoor};
 const [far,]=visitorOrbit[visitor.cam];
 let distance=far;
 if(visitor.cam===1&&!body.outdoor)distance=visitorRoom(far);
 const pitch=body.pitch,cp=Math.cos(pitch),sp=Math.sin(pitch),co=Math.cos(tour.yaw),si=Math.sin(tour.yaw);
 const target=[body.x,body.y,feet+(visitor.cam===1?1.45:1.1)];
 const eye=Object.assign({},body,{
  x:target[0]-distance*co*cp,y:target[1]-distance*si*cp,z:target[2]-distance*sp,
  cut:visitor.cam>=2&&!body.outdoor?feet+visitorCut[visitor.cam]:undefined,
  figure:visitorSpriteSet()?visitorSpriteFigure(visitorSpriteSet(),visitor.kind,body.x,body.y,feet,visitor.heading,visitor.phase,visitor.moving,visitor.cam>=2,tour.yaw,body.pitch)
   :visitorFigure(visitor.kind,body.x,body.y,feet,visitor.heading,visitor.phase,visitor.moving,visitor.cam>=2,visitor.style)
 });
 return eye
}
// ---- Illustrated sprites: the maintainer's character sheets (front / side / back, see assets/characters/README.md) as camera-facing
// billboards, like the sprites of the 1987 game. A sprite is two textured triangles; the Canvas rasteriser and Three.js already know how to
// draw those (texture + alpha cut-out), so there is no separate sprite renderer.
const visitorSprites={},visitorPainted={}; // visitorPainted: the textured 3D models of assets/characters/<kind>-3d.glb (look 3)
function visitorSpriteLoad(){
 if(typeof Image==='undefined'||typeof document==='undefined')return;
 if(typeof visitorSpriteData==='undefined'){
  if(typeof atlasLoadChunk==='function'&&!visitorSpriteLoad.pending){
   visitorSpriteLoad.pending=true;
   atlasLoadChunk('sprites').then(()=>{visitorSpriteLoad.pending=false;visitorSpriteLoad()})}
  return}
 for(const kind of Object.keys(visitorSpriteData)){
  if(visitorSprites[kind])continue;
  const set=visitorSprites[kind]={textures:[],sprite:true,ready:false};let done=0;
  ['front','side','back'].forEach((name,i)=>{
   const info=visitorSpriteData[kind][name],img=new Image();
   img.onload=()=>{
    const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
    const g=c.getContext('2d');g.drawImage(img,0,0);
    set.textures[i]={w:c.width,h:c.height,d:g.getImageData(0,0,c.width,c.height).data,canvas:c,alpha:true};
    if(++done===3){set.ready=true;if(typeof tourPaint==='function'&&tour.open)tourPaint()}
   };
   img.src=info.uri
  })
 }
}
// The sprite set to draw now, or null (procedural figure) while the images decode, in Node, or when another look is chosen.
function visitorSpriteSet(){
 if(!(visitor.style===0||!visitorPainted[visitor.kind])||visitorCustom[visitor.kind])return null;
 visitorSpriteLoad();
 const set=visitorSprites[visitor.kind];
 return set&&set.ready?set:null
}
function visitorSpriteFigure(set,kind,x,y,z,heading,phase,moving,marker,yaw,pitch){
 const H=visitorKinds[kind].height*1.04,cy=Math.cos(yaw),sy=Math.sin(yaw);
 // Which view: compare where the figure faces with where the camera looks (screen right in the Atlas plane is (-sin yaw, cos yaw)).
 const fx=Math.cos(heading),fy=Math.sin(heading),toCamera=-(fx*cy+fy*sy),toRight=-fx*sy+fy*cy;
 const view=toCamera>.8?0:toCamera<-.8?2:1,mirror=view===1&&toRight>0;
 const tex=set.textures[view],w=H*tex.w/tex.h;
 // From above the sprite leans back (like a standing card seen from a tilted camera) instead of collapsing to a line.
 const phi=Math.max(0,Math.min(1,-pitch)),sp=Math.sin(phi),cp=Math.cos(phi);
 const sway=moving?.035*Math.sin(phase):0,bob=moving?.02*Math.abs(Math.sin(phase)):0;
 const Rx=-sy,Ry=cy,Ux=cy*sp,Uy=sy*sp,Uz=cp,n=[-cy,-sy,.35];
 const at=(s,t)=>[x+Rx*w*s+Ux*H*t+Rx*sway*H*t,y+Ry*w*s+Uy*H*t+Ry*sway*H*t,z+bob+Uz*H*t,n[0],n[1],n[2]];
 const BL=at(-.5,0),BR=at(.5,0),TR=at(.5,1),TL=at(-.5,1),tint=[236,232,226];
 const u0=mirror?1:0,u1=mirror?0:1;
 const out=[
  ['VisitorModel','ffffff',BL,BR,TR,[u0,1,u1,1,u1,0],view,tint,set],
  ['VisitorModel','ffffff',BL,TR,TL,[u0,1,u1,0,u0,0],view,tint,set]
 ];
 // Contact shadow (always) and the warm ring that marks the figure from the high cameras.
 const disc=(R,col,lift)=>{for(let i=0;i<12;i++){const a=2*Math.PI*i/12,b=2*Math.PI*(i+1)/12,p=(t,d)=>[x+Math.cos(t)*d,y+Math.sin(t)*d*.8,z+lift];out.push(['Visitor',col,[x,y,z+lift],p(a,R),p(b,R)])}};
 disc(.3,'4a3b32',.012);
 if(marker)for(let i=0;i<24;i++){
  const a=2*Math.PI*i/24,b=2*Math.PI*(i+1)/24,R=.62,r=.5,p=(t,d)=>[x+Math.cos(t)*d,y+Math.sin(t)*d,z+.035];
  out.push(['Visitor','f0c06a',p(a,R),p(b,R),p(a,r)],['Visitor','f0c06a',p(b,R),p(b,r),p(a,r)])
 }
 return out
}
function visitorTurn(from,to,rate){
 const delta=Math.atan2(Math.sin(to-from),Math.cos(to-from));
 return from+Math.sign(delta)*Math.min(Math.abs(delta),rate)
}
// Third person indoors: pull the camera in when the cells behind the figure are blocked.
function visitorRoom(far){
 const co=Math.cos(tour.yaw),si=Math.sin(tour.yaw),dx=-co,dy=-si;
 const sx=Math.abs(dx)>=Math.abs(dy)?Math.sign(dx):0,sy=sx?0:Math.sign(dy);
 let node=tour.node,free=0;
 for(let i=0;i<3;i++){
  const next=walkNext(node,sx,sy);
  if(next===undefined)break;
  node=next;free++
 }
 return Math.min(far,.75+free*.75)
}
function visitorRestore(){
 try{const k=localStorage.getItem('atlas.visitor');if(visitorKinds[k])visitor.kind=k}catch(e){}
 const select=$('#visitorWho');if(select)select.value=visitor.kind;
 try{const v=localStorage.getItem('atlas.visitorLook');if(['0','1'].includes(v))visitor.style=+v}catch(e){}
 const look=$('#visitorStyle');if(look)look.selectedIndex=visitor.style
}
if(typeof $==='function'&&typeof document!=='undefined')visitorRestore();

// ---- Blender round trip: download the model in use (a custom file first, then the painted one) and load a better one ---------
// glTF is Y-up and faces +Z; the Atlas figure is Z-up and faces +x: ours=(Zg,Xg,Yg), a proper rotation.
function visitorExport(){
 const model=visitorCustom[visitor.kind]||visitorPainted[visitor.kind],note=$('#visitorModelNote');
 if(!model||!model.buffer){if(note)note.textContent='nessun modello 3D caricato (serve un server web)';return}
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([model.buffer],{type:'model/gltf-binary'}));
 a.download=visitor.kind+'-3d.glb';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}

// Custom models: kind -> {faces:[[hex,p,q,r]] in the figure frame (feet at z=0, facing +x), triangles}.
const visitorCustom={};
const visitorLimit=40000;
async function visitorParseGLB(buffer,height){
 const dv=new DataView(buffer);
 if(dv.getUint32(0,true)!==0x46546c67)throw Error('Non è un file GLB.');
 let json=null,bin=null;
 for(let o=12;o<dv.byteLength;){
  const n=dv.getUint32(o,true),t=dv.getUint32(o+4,true),body=new Uint8Array(buffer,o+8,n);
  if(t===0x4e4f534a)json=JSON.parse(new TextDecoder().decode(body));else if(t===0x004e4942)bin=body;
  o+=8+((n+3)&~3)
 }
 if(!json||!bin)throw Error('GLB incompleto.');
 const sizes={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16},bytes={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};
 const read=i=>{
  const a=json.accessors[i],v=json.bufferViews[a.bufferView],n=sizes[a.type],w=bytes[a.componentType],stride=v.byteStride||n*w;
  const base=bin.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),d=new DataView(bin.buffer,0,bin.buffer.byteLength),out=new Float32Array(a.count*n);
  const get=[null,null,null,null].map(()=>null);
  for(let k=0;k<a.count;k++)for(let c=0;c<n;c++){
   const at=base+k*stride+c*w;let x;
   switch(a.componentType){case 5126:x=d.getFloat32(at,true);break;case 5125:x=d.getUint32(at,true);break;case 5123:x=d.getUint16(at,true);if(a.normalized)x/=65535;break;case 5121:x=d.getUint8(at);if(a.normalized)x/=255;break;case 5122:x=d.getInt16(at,true);if(a.normalized)x=Math.max(x/32767,-1);break;default:x=d.getInt8(at);if(a.normalized)x=Math.max(x/127,-1)}
   out[k*n+c]=x
  }
  return out
 };
 // Texture colours: sampled at each triangle centroid when the browser can decode the images.
 const images=[];
 if(typeof createImageBitmap==='function'&&typeof document!=='undefined'){
  for(const im of json.images||[]){
   try{
    const v=json.bufferViews[im.bufferView],blob=new Blob([new Uint8Array(bin.buffer,bin.byteOffset+(v.byteOffset||0),v.byteLength)],{type:im.mimeType||'image/png'});
    const bmp=await createImageBitmap(blob),c=document.createElement('canvas'),k=Math.min(1,1024/Math.max(bmp.width,bmp.height));
    c.width=Math.max(1,Math.round(bmp.width*k));c.height=Math.max(1,Math.round(bmp.height*k));
    const g=c.getContext('2d');g.drawImage(bmp,0,0,c.width,c.height);images.push({w:c.width,h:c.height,d:g.getImageData(0,0,c.width,c.height).data,canvas:c})
   }catch(e){images.push(null)}
  }
 }
 const srgb=l=>Math.round(255*Math.pow(Math.max(0,Math.min(1,l)),1/2.2));
 const mul=(m,v)=>[m[0]*v[0]+m[4]*v[1]+m[8]*v[2]+m[12],m[1]*v[0]+m[5]*v[1]+m[9]*v[2]+m[13],m[2]*v[0]+m[6]*v[1]+m[10]*v[2]+m[14]];
 const mulN=(m,v)=>{const x=m[0]*v[0]+m[4]*v[1]+m[8]*v[2],y=m[1]*v[0]+m[5]*v[1]+m[9]*v[2],z=m[2]*v[0]+m[6]*v[1]+m[10]*v[2],l=Math.hypot(x,y,z)||1;return [x/l,y/l,z/l]};
 const matmul=(a,b)=>{const o=new Array(16).fill(0);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)o[j*4+i]+=a[k*4+i]*b[j*4+k];return o};
 const local=n=>{
  if(n.matrix)return n.matrix;
  const [x,y,z,w]=n.rotation||[0,0,0,1],[sx,sy,sz]=n.scale||[1,1,1],[tx,ty,tz]=n.translation||[0,0,0];
  return [(1-2*(y*y+z*z))*sx,(2*(x*y+z*w))*sx,(2*(x*z-y*w))*sx,0,(2*(x*y-z*w))*sy,(1-2*(x*x+z*z))*sy,(2*(y*z+x*w))*sy,0,(2*(x*z+y*w))*sz,(2*(y*z-x*w))*sz,(1-2*(x*x+y*y))*sz,0,tx,ty,tz,1]
 };
 const tris=[];
 const walk=(index,parent)=>{
  const n=json.nodes[index],m=matmul(parent,local(n));
  if(n.mesh!==undefined)for(const prim of json.meshes[n.mesh].primitives){
   if(prim.mode!==undefined&&prim.mode!==4)continue;
   const P=read(prim.attributes.POSITION),N=prim.attributes.NORMAL!==undefined?read(prim.attributes.NORMAL):null;
   const C=prim.attributes.COLOR_0!==undefined?read(prim.attributes.COLOR_0):null,cs=C?C.length/(P.length/3):0;
   const U=prim.attributes.TEXCOORD_0!==undefined?read(prim.attributes.TEXCOORD_0):null;
   const I=prim.indices!==undefined?read(prim.indices):Array.from({length:P.length/3},(_,i)=>i);
   const mat=json.materials?.[prim.material]?.pbrMetallicRoughness||{},f=mat.baseColorFactor||[1,1,1,1];
   const texIndex=mat.baseColorTexture?json.textures[mat.baseColorTexture.index].source:-1,img=texIndex>=0?images[texIndex]:null;
   for(let t=0;t+2<I.length;t+=3){
    const ids=[I[t],I[t+1],I[t+2]],verts=ids.map(i=>{
     const p=mul(m,[P[3*i],P[3*i+1],P[3*i+2]]),nn=N?mulN(m,[N[3*i],N[3*i+1],N[3*i+2]]):null;return {p,n:nn}
    });
    if(!verts[0].n){
     const a=verts[0].p,b=verts[1].p,c=verts[2].p,u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
     const x=u[1]*w[2]-u[2]*w[1],y=u[2]*w[0]-u[0]*w[2],z=u[0]*w[1]-u[1]*w[0],l=Math.hypot(x,y,z)||1;
     for(const v of verts)v.n=[x/l,y/l,z/l]
    }
    let r=f[0],g=f[1],b=f[2];
    if(C){let cr=0,cg=0,cb=0;for(const i of ids){cr+=C[cs*i];cg+=C[cs*i+1];cb+=C[cs*i+2]}r*=cr/3;g*=cg/3;b*=cb/3}
    let R=srgb(r),G=srgb(g),B=srgb(b);
    const tint=[R,G,B];
    if(img&&U){
     const u=(U[2*ids[0]]+U[2*ids[1]]+U[2*ids[2]])/3,v=(U[2*ids[0]+1]+U[2*ids[1]+1]+U[2*ids[2]+1])/3;
     const x=Math.floor(((u%1)+1)%1*img.w),y=Math.floor(((v%1)+1)%1*img.h),at=4*(y*img.w+x);
     R=Math.round(R*img.d[at]/255);G=Math.round(G*img.d[at+1]/255);B=Math.round(B*img.d[at+2]/255)
    }
    tris.push([((R<<16)|(G<<8)|B).toString(16).padStart(6,'0'),verts,img&&U?[U[2*ids[0]],U[2*ids[0]+1],U[2*ids[1]],U[2*ids[1]+1],U[2*ids[2]],U[2*ids[2]+1]]:null,img&&U?texIndex:-1,tint])
   }
   if(tris.length>visitorLimit)throw Error('Il modello ha troppi triangoli (massimo '+visitorLimit+'). Riducilo in Blender con Decimate.')
  }
  for(const c of n.children||[])walk(c,m)
 };
 const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
 for(const n of json.scenes[json.scene||0].nodes)walk(n,identity);
 if(!tris.length)throw Error('Nessuna mesh di triangoli nel file.');
 // Frame: feet on the ground, centred, scaled to the character's height; glTF (X,Y,Z) -> ours (Z,X,Y).
 let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const [,vs] of tris)for(const {p} of vs)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],p[k]);hi[k]=Math.max(hi[k],p[k])}
 const k=height/Math.max(1e-6,hi[1]-lo[1]),cx=(lo[0]+hi[0])/2,cz=(lo[2]+hi[2])/2;
 const faces=tris.map(([col,vs,uv,tex,tint])=>[col,...vs.map(({p,n})=>[(p[2]-cz)*k,(p[0]-cx)*k,(p[1]-lo[1])*k,n[2],n[0],n[1]]),uv,tex,tint]);
 return {faces,triangles:faces.length,height,textures:images}
}
async function visitorSetModel(kind,buffer){
 const model=await visitorParseGLB(buffer,visitorKinds[kind].height*.95);
 model.buffer=buffer;visitorCustom[kind]=model;return model
}
function visitorClearModel(kind){delete visitorCustom[kind||visitor.kind];if(typeof tourPaint==='function'&&tour.open)tourPaint()}
async function visitorModelFile(input){
 const file=input.files&&input.files[0];if(!file)return;
 const note=$('#visitorModelNote');
 try{
  const model=await visitorSetModel(visitor.kind,await file.arrayBuffer());
  if(note)note.textContent=file.name+' · '+model.triangles+' triangoli';
  if(typeof tourPaint==='function'&&tour.open)tourPaint()
 }catch(e){if(note)note.textContent=String(e.message||e);else throw e}
 input.value=''
}
// The painted 3D models (look 3, the default) are separate files: ~1.2 MB each, fetched on a web server only. From file:// the
// illustrated sprites are used instead.
async function visitorPaintedSet(kind,buffer){
 const model=await visitorParseGLB(buffer,visitorKinds[kind].height*1.0);
 model.buffer=buffer;visitorPainted[kind]=model;
 if(typeof tourPaint==='function'&&tour.open)tourPaint()
}
async function visitorPaintedLoad(){
 if(typeof location==='undefined'||!/^https?:/.test(location.protocol)||typeof fetch!=='function')return;
 for(const kind of Object.keys(visitorKinds)){
  try{
   const r=await fetch('assets/characters/'+kind+'-3d.glb');
   if(r.ok)await visitorPaintedSet(kind,await r.arrayBuffer())
  }catch(e){}
 }
}
// On a web server, models placed in assets/characters/<kind>.glb replace every look (see its README).
async function visitorAutoload(){
 if(typeof location==='undefined'||!/^https?:/.test(location.protocol)||typeof fetch!=='function')return;
 await visitorPaintedLoad();
 for(const kind of Object.keys(visitorKinds)){
  try{
   const r=await fetch('assets/characters/'+kind+'.glb');
   if(r.ok)await visitorSetModel(kind,await r.arrayBuffer())
  }catch(e){}
 }
}
if(typeof navigator!=='undefined'&&!navigator.webdriver)visitorAutoload();

/* lazy chunk: sprites */
// Original broad-nib ductus. Coordinates run from cap line 0 to baseline 10.
// Each digit pair is a point. A space lifts the pen. The colon encodes 10.
const bookHands={
 A:[10,'0933547989 546779 2767 132354'],
 F:[9,'0321417182 31382819 155564 6163'],
 I:[6,'01124151 313819 193959'],
 L:[9,'03214161 31382819 1939688977 1252'],
 M:[11,'0918272142444849 3443636569 6573919599:8'],
 N:[10,'0918292142658899 7180818989 1131'],
 P:[9,'0928332131517284755636 272119 0939'],
 S:[9,'82714122132456677859391807 1234557678 2464'],
 U:[10,'0211222718396887 7181889979 8190'],
 V:[10,'021122273859788581 719180'],
 a:[7,'1323445869 44535869 45162728394858'],
 b:[7,'102128394858544324 0121'],
 c:[6,'53331418294859'],
 e:[6,'165443331418294859'],
 f:[5,'2922314051 0444 292:'],
 g:[7,'533314172838475443 54594:2;1:'],
 i:[3,'03141829 1110'],
 l:[3,'01101829'],
 m:[10,'031419 14334449 4473747989'],
 n:[7,'031419 1433545869'],
 o:[7,'331418394958544333'],
 p:[7,'03141: 143354584919'],
 r:[5,'031419 143344'],
 s:[6,'534333141526475859391809 153647 1534'],
 t:[5,'2114182948 0343'],
 u:[7,'0314182948 43545869'],
 x:[7,'031425485969 5344230919'],
 ' ':[3,'']
};
function writeRubric(title,W,paint,mural=false){
 const text=title[0]+title.slice(1).toLowerCase().replace(' africae',' Africae');
 const advance=c=>bookHands[c][0]+1.25;
 const extra=title==="FINIS AFRICAE"?5:0;
 const width=Array.from(text).reduce((sum,c)=>sum+advance(c),0)+2+extra;
 const sx=Math.min(.034,(W-.4)/width),sy=Math.min(.032,sx*1.35);
 const panel=(l,r,b,t,v,c)=>quad(c,[l,v,b],[r,v,b],[r,v,t],[l,v,t]);
 const gilt='f4cb69',red='a02828',ink='321e21',cream='ffe8b7';
 if(!mural)panel(-W/2+.1,W/2-.1,2.18,2.68,.09,cream);
 if(!mural)for(const z of [2.208,2.648])panel(-W/2+.11,W/2-.11,z,z+.009,.093,red);
 let offset=-width/2+1;
 for(let i=0;i<text.length;i++){
  const ch=text[i],[w,path]=bookHands[ch],initial=!i;
  const col=initial?gilt:ch==='A'?red:ink;
  const pt=(x,y)=>[(offset+x*(initial?1+extra/w:1))*sx,.104,2.43+(5-y)*(initial?.032:sy)];
  if(initial){
   const l=(offset-1)*sx,r=(offset+w+extra+.9)*sx;
   panel(l-.013,r+.013,2.232,2.633,.095,red);
   panel(l,r,2.245,2.62,.098,paint==='793b36'?'263d63':paint);
   for(const a of [l+.024,r-.024])for(const z of [2.267,2.597]){
    quad(gilt,[a-.013,.101,z],[a,.101,z+.013],[a+.013,.101,z],[a,.101,z-.013])
   }
  }
  for(const stroke of path.split(' ')){
   let prev;
   for(let j=0;j<stroke.length;j+=2){
    const x=stroke.charCodeAt(j)-48,y=stroke.charCodeAt(j+1)-48;
    const nib=(a,b)=>[pt(a-.78,b+.31),pt(a+.68,b-.51),pt(a+.78,b-.31),pt(a-.68,b+.51)];
    const p=nib(x,y);
    quad(col,...p);
    if(prev){
     const [a,b]=prev,dx=x-a,dy=y-b;
     const e=.7*dy+.41*dx>0?1:-1;
     const f=.1*dy-.2*dx>0?1:-1;
     const u=e*.73+f*.05,v=-e*.41+f*.1;
     quad(col,pt(a-u,b-v),pt(a+u,b+v),pt(x+u,y+v),pt(x-u,y-v))
    }
    prev=[x,y]
   }
  }
  offset+=advance(ch)+(initial?1.8+extra:0)
 }
 for(const sign of [-1,1]){
  const mid=sign*(W/2+width*sx/2-.09)/2,rad=Math.min(.072,(W-width*sx-.32)/6);
  if(rad<.04)continue;
  for(let i=0;i<8;i++){
   const point=(k,r)=>[mid+rad*r*Math.cos(k*Math.PI/4),.103,2.43+rad*r*Math.sin(k*Math.PI/4)];
   quad(i%2?red:paint,point(i,1),point(i+.5,.42),point(i,0),point(i-.5,.42))
  }
 }
}
// Optional reading of the library. One invented Latin rubric per game screen.
let literary=false,mirrorOpen=false;
const rubrics=[
 [91,38,-1,0,24,'LUX','Luce'],[72,34,-1,0,32,'VOX','Voce'],
 [35,36,-1,0,30,'SIGILLUM','Sigillo'],[27,44,-1,0,26,'IGNIS','Fuoco'],
 [67,49,-1,0,34,'STELLA','Stella'],[59,51,-1,0,26,'MARE','Mare'],
 [34,56,0,-1,32,'LIBER','Libro'],[66,76,0,-1,34,'VIA','Via'],
 [43,72,0,-1,32,'NOX','Notte'],[73,83,0,-1,30,'UMBRA','Ombra'],
 [57,94,-1,0,34,'SILENTIUM','Silenzio'],[41,92,-1,0,32,'VERBUM','Parola'],
 [93,99,-1,0,32,'PORTA','Porta'],[72,107,-1,0,28,'ARCANUM','Segreto'],
 [31.5,105,1,0,26,'SPECULUM','Specchio'],[29,100,-1,0,26,'FINIS AFRICAE','Ipotesi letteraria']
];
const rubricColors=['245467','793b36','41604d','583a59'];
function setLiterary(on){
 literary=on;mirrorOpen=false;
 $('#walkSymbols').checked=$('#modelSymbols').checked=on;
 $('#symbolControls').hidden=!on;
 if(tour.open){tour.mesh=null;tour.changed=true;tour.auto=false;tourPaint()}else globalModel(false)
}
function mirrorSwitch(){
 mirrorOpen=!mirrorOpen;tour.mesh=null;tour.auto=false;tourPaint()
}
function mirrorEdge(i,j){
 if(!literary||mirrorOpen||j===undefined)return false;
 const a=walkPoints[i],b=walkPoints[j];
 return a[0]===2&&b[0]===2&&a[1]+b[1]===63&&a[2]>=101&&a[2]<=109&&a[2]===b[2]
}
function visitSymbol(n){
 n=+n;
 if($('#libStudy').open)$('#libStudy').close();
 if(!tour.open){mode(4);tourOpen()}

 tourJump('rubric'+n)
}
function symbolLabel(n){
 const r=rubrics[n-100];
 return r?n+' · '+r[5]+' · '+r[6]:''
}
function symbolUpdate(room){
 $('#mirrorButton').hidden=!literary||![114,115].includes(room);
 $('#mirrorButton').textContent=mirrorOpen?'Richiudi specchio':'Rivela passaggio';
 $('#symbolName').textContent=literary?symbolLabel(room):'';
}
// Local portal. The front face is lime plaster over the stone arch.
function frescoBay(idx,title,paint,B){
 const W=idx===15?2.64:2.88,plaster='dfc8a4',stone='c9a783';
 let seed=2381+idx*177;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const spring=x=>1.94+.54*Math.sqrt(Math.max(0,1-(x/1.32)**2));
 const face=(x,h,v=.20)=>[x,v,h];
 const crown=x=>spring(Math.min(1.32,Math.abs(x)))+.18;
 for(const side of [-1,1]){
  const X=side*1.5;
  B(X,0,0,.39,.45,1.84,stone);
  B(X,0,0,.52,.52,.16,'ac8e6e');
  B(X,0,1.78,.44,.47,.085,'b39471');
  B(X,0,1.865,.54,.53,.095,'d7b995');
  B(X,0,1.96,.4,.4,1.81,plaster)
 }
 for(let i=0;i<32;i++){
  const l=-1.32+i*.0825,r=l+.0825;
  const front=x=>face(x,spring(x),.229),rear=x=>face(x,spring(x),-.2);
  const lip=x=>face(x,crown(x),.229),top=x=>face(x,3.77);
  quad(stone,front(l),rear(l),rear(r),front(r));
  quad(i===15||i===16?'dabc92':['c4a583','ccb18e','c8ac89'][Math.floor(i/2)%3],front(l),front(r),lip(r),lip(l));
  quad(plaster,face(l,spring(l)),face(r,spring(r)),top(r),top(l));
  quad(stone,rear(l),rear(r),face(r,3.77,-.2),face(l,3.77,-.2));
  if(i%2===0)quad('977c61',front(l),front(l+.009),lip(l+.009),lip(l))
 }
 B(0,0,3.77,3.4,.4,.035,stone);
 const curve=u=>3.04-.125*u*u;
 const start=tris.length;
 writeRubric(title,W,paint,true);
 const palette={'321e21':['483329','52392d','614339'],'a02828':['9e4634','a5553d'],'f4cb69':['d9ae60','e4bd72']};
 for(const t of tris.slice(start)){
  const tones=palette[t[1]];
  if(tones)t[1]=tones[Math.floor(rand()*tones.length)]
 }
 for(const p of new Set(tris.slice(start).flatMap(t=>t.slice(2)))){
  p[1]=.202+(p[1]-.09)*.52;
  p[2]=curve(p[0])+1.08*(p[2]-2.43)
 }
 // Broken red ruling follows the arch. Lime losses sit above the pigment.
 for(const side of [-1,1])for(let i=0;i<68;i++){
  const u=(i-34)*.043,v=u+.043;
  if(rand()<.15)continue;
  const edge=(x,d)=>face(x,curve(x)+side*.264+d,.205);
  quad(rand()<.4?'bb7859':'a4523b',edge(u,0),edge(v,0),edge(v,.011),edge(u,.011))
 }
 for(let i=0;i<590;i++){
  const u=(rand()-.5)*3.18,h=i<300?curve(u)+(rand()-.5)*.57:2.14+rand()*1.59;
  if(h<crown(u)+.04)continue;
  const r=i<300?.003+.015*rand()**2:.008+.058*rand()**3;
  const c=['d5bc98','e4ceaa','ceb493',plaster][i%4];
  const p=(a,b)=>face(u+r*a,h+r*b,.213);
  quad(c,p(-1,-.28),p(.31,-.82),p(1,.08),p(-rand(),.8))
 }
 for(const side of [-1,1]){
  let x=side*(.8+rand()*.45),h=3.77;
  for(let i=0;i<14;i++){
   const X=x+(rand()-.5)*.106,H=h-.025-rand()*.042;
   quad('ba9e7e',face(x,h,.215),face(x+.008,h,.215),face(X+.007,H,.215),face(X,H,.215));
   x=X;h=H
  }
 }
}

function symbolMesh(base,study=false){
 for(const [idx,[x,y,a,b,h,title]] of rubrics.entries()){
  const start=tris.length,z=base+.6*(h-22),gold='e8bc66',dark='543521',paint=rubricColors[idx%4];
  const B=(u,v,H,w,d,t,c)=>box(u-w/2,v-d/2,H,u+w/2,v+d/2,H+t,c);
  frescoBay(idx,title,paint,B);
  const endBay=tris.length;
  if(idx!==14)for(const p of new Set(tris.slice(start,endBay).flatMap(t=>t.slice(2))))p[1]+=.5;
  if(idx===14){
   // Movable screen across the nine existing crossing edges. No new map edges.
   for(let j=-4;j<=4;j++){
    if(mirrorOpen)continue;
    B(j,0,0,1,.13,2.47,dark);
    B(j,.077,.14,.91,.032,2.23,'587580');
    for(let i=0;i<3;i++){
     const l=j-.42+i*.18,r=l+.07;
     quad('97b7be',[l,.1,.23],[r,.1,.23],[r+.38,.1,2.24],[l+.38,.1,2.24])
    }
    for(const H of [.08,2.03])B(j,.08,H,1,.07,.055,gold)
   }
  }
  if(idx===15){
   for(const s of [-1,1]){
    for(let i=0;i<5;i++){
     const u=s*(1.12+i*.045);
     B(u,.5+i%2*.035,.37,.056,.035,1.77,i%2?'802c32':'632338');
     B(u,.5+i%2*.035,.42,.056,.041,.048,gold)
    }
   }
   for(let i=0;i<20;i++){
    const pt=(j,r)=>[r*Math.cos(j*Math.PI/10),.72,3.52+r*Math.sin(j*Math.PI/10)];
    quad(gold,pt(i,.14),pt(i,.166),pt(i+1,.166),pt(i+1,.14));
    tris.push([0,i%2?paint:gold,pt(i,.14),pt(i+1,.14),pt(0,0)])
   }
  }
  for(const p of new Set(tris.slice(start).flatMap(t=>t.slice(2)))){
   const [u,v]=p;p[0]=x+b*u+a*v;p[1]=y-a*u+b*v;p[2]+=z
  }
  if(study)for(let k=start;k<tris.length;k++)tris[k][0]=(idx+100)+' '+title
 }
}

/* lazy chunk: library */
let coarse=[];const lookup=maps.map(m=>new Map(m.map(([x,y,h])=>[x+256*y,h])));
function rebuild(){
 doorPins=[];
 const [f,rx,ry]=rooms.find(r=>r[3]===id),area=$('#area').selectedIndex;
 let cfg={floorMap:(x,y)=>patternMap[f].get(tileKey(x,y)),height:Number($('#height').value)};
 for(let key of ['detail','columns','rails','arches','decor'])cfg[key]=$('#'+key).checked;
 $('#value').textContent=cfg.height;
 const selected=rooms.filter(([p,x,y])=>p===f&&(area===2||Math.max(Math.abs(x-rx),Math.abs(y-ry))<=area));
 tris=[];
 if($('#projectOne').checked){cfg.columns=false;cfg.arches=false}
 const parts=architecture({box,quad,column},cfg);
 for(let room of selected)parts.build(room,lookup[f],data.filter(i=>i[1]===room[3]),(room[1]-rx)*16,(room[2]-ry)*16);
 const one=$('#projectOne').checked;
 if(f===0&&!one)drawDoors((x,y)=>selected.some(([,u,v])=>x>=16*u-3&&x<16*u+19&&y>=16*v-3&&y<16*v+19),rx*16,ry*16);
 if(cfg.decor&&cfg.detail&&!one)addEdges(f,0,(x,y)=>selected.some(([,u,v])=>u===(x>>4)&&v===(y>>4)),rx*16,ry*16,false,true);
 if(one)cfg.columns=false;
 const estimates=!one&&cfg.detail&&$('#decor').checked?fitted(selected,rx,ry):null;
 if(one)geometricModel(data[index],true);
 coarse=[];
 if(area===2){
  let detailed=tris;tris=[];
  for(let room of selected){
   let [,x,y]=room;
   for(let i=0;i<16;i+=2)for(let j=0;j<16;j+=2){
    let u=(x-rx)*16+i,v=(y-ry)*16+j,h=lookup[f].get(16*x+i+256*(16*y+j)),z=h>=14?5:h*.6;
    quad(h>=14?'c28752':'8fb6ad',[u,v,z],[u+2,v,z],[u+2,v+2,z],[u,v+2,z])
   }
  }
  coarse=tris;tris=detailed
 }
 const bounds=axis=>{let a=selected.map(r=>(r[axis]-(axis===1?rx:ry))*16);return [(Math.min(...a)+Math.max(...a))/2+8,Math.max(...a)-Math.min(...a)+16]};
 let [x,w]=bounds(1),[y,h]=bounds(2);
 cx=x;cy=y;cz=4;span=Math.max(28,Math.hypot(w,h)*1.12);
 const metrics=parts.count;$('#stats').textContent=(estimates?metrics.motivi+' celle con motivo · '+estimates[0]+' dettagli stimati · '+estimates[1]+' non mostrati. ':'')+selected.length+' schermate · '+tris.length.toLocaleString('it')+' triangoli';
 let k=parts.count;
 $('#msg').textContent=cfg.detail?k.colonne+' colonne stimate · '+k.archi+' archi ipotetici · '+k.parapetti+' tratti di parapetto · '+k.gradini+' bordi di gradino. Geometrie indicative.':'Griglia di movimento. Ostacoli 14 e 15 ad altezza convenzionale 5. Quote locali × 0,6.';
 if(one)$('#msg').textContent='Arancio · tipo '+data[index][0]+', ordine '+data[index][3]+'. '+(data[index][9]===null?'Quota mancante, ipotesi zero.':'Quota grafica usata come base ipotetica.')+' Posizione sperimentale, possibili intersezioni.';
 render()
}
function obj(){
 const out=['# Abadia Atlas | Z up | game units | interpretive geometry'];
 let i=1;
 for(let [,,p,q,r] of tris){
  for(let pt of [p,q,r])out.push('v '+pt.map(v=>v.toFixed(5)).join(' '));
  out.push('f '+i+' '+(i+1)+' '+(i+2));i+=3;
 }
 let el=document.createElement('a');el.href=URL.createObjectURL(new Blob([out.join('\n')],{type:'text/plain'}));el.download=view===4?'Atlas-global-'+$('#extent').selectedIndex+'.obj':'Atlas-'+(view===2?'tipo-'+data[index][0]+'-':'')+id+'-'+$('#area').selectedIndex+'.obj';el.click();setTimeout(()=>URL.revokeObjectURL(el.href),5000);
}
function update(){
 $('#inspect').hidden=view!==1&&view!==2;$('#globalPanel').hidden=view!==4;
 if(view===4){$('#heading').textContent='Modello 3D';for(let key of ['#parts','#selectors','#model'])$(key).hidden=true;$('#note').textContent='Scala verticale × 0,6. I muri sono ricavati dagli ostacoli. Le ante del motore sono distinte dai vani ricostruiti.';globalModel(true);return}
  $('#parts').hidden=view!==1;$('#model').hidden=view!==2;
let [t,n,f,o,c,x,y,p,q,h,count,cells]=data[index],same=data.filter(r=>r[0]===t),local=data.filter(r=>r[1]===n),col=t===9||t===10;
$('#selectors').hidden=view===3;$('#rooms').value=n;$('#link').href='https://visor.abadiadelcrimenextensum.com/#room='+n+'&floor='+f+'&tileset=0&map=0';
$('#types').innerHTML=types.filter(v=>view===2||local.some(r=>r[0]===v)).map(v=>opt(v,v+' · '+labels[v][2]+' · '+data.filter(r=>r[0]===v).length+' istanze')).join('');$('#types').value=t;
$('#instances').innerHTML=data.map((r,i)=>r[0]===t&&(view===2||n===r[1])?opt(i,'Sch. '+r[1]+' · ordine '+r[3]+' · P '+r[7]+' / '+r[8]):'').join('');$('#instances').value=index;
$('#heading').textContent=view===1?'Schermata '+n:view===2?'Tipo '+t:'23 → 22 → 21';
$('#switcher').textContent=view===1?'Isola il blocco 3D':'Apri la schermata 3D';
let xx=cells.map(r=>r[0]),yy=cells.map(r=>r[1]),X=Math.min(...xx),Y=Math.min(...yy),w=Math.max(...xx)-X+1,d=Math.max(...yy)-Y+1;
$('#info').innerHTML='<p>'+same.length+' istanze in '+new Set(same.map(r=>r[1])).size+' schermate<br>Camera '+c+' · quota grafica '+(h??'assente')+'<br>Origine ('+x+', '+y+') · parametri '+p+' / '+q+'</p><svg viewBox="'+[X-1,Y-1,w+2,d+2].join(' ')+'">'+cells.map(([i,j])=>'<rect x="'+i+'" y="'+j+'" width=".94" height=".94" fill="#83d4c3"/>').join('')+'<circle cx="'+(x+.5)+'" cy="'+(y+.5)+'" r=".29" fill="#f49653"/></svg><p>'+w+' × '+d+' celle · '+cells.length+' posizioni · '+count+' disegni. Punto arancio = origine.</p>';
const [original,projected,overlap,priorHits,hits]=spatial.floorCheck[n];
$('#floorReport').textContent=overlap?'Motivo concorde su '+hits.toLocaleString('it')+' di '+overlap.toLocaleString('it')+' pixel comuni ('+percent(hits/overlap)+'). Copertura del riferimento '+percent(overlap/original)+'. Confronto della sola superficie, senza occlusioni.':'Nessun campione sovrapposto.';
$('#results').value=n+'-'+o;
$('#info').innerHTML=(view===2?'':overlay(data[index]))+geometryInfo(data[index])+$('#info').innerHTML;
$('#note').textContent=view===3?'Ingresso interpretato manualmente.':labels[t][2]+' · Confidenza '+({A:'alta',M:'media',B:'bassa'})[labels[t][1]]+' sul riconoscimento visivo. Posizione e misure restano ipotesi.';
tris=[];cx=cy=8;cz=3;span=27;
if(view===3){tris=window.ATLAS_ENTRANCE||entrance;cx=136;cy=155;cz=2;span=55;$('#msg').textContent='Studio di dettaglio dell’ingresso. La geometria è stata interpretata manualmente.'}
else if(view===2){
 if(!$('#repr').selectedIndex){geometricModel(data[index]);frameModel()}
 else if($('#repr').selectedIndex===1){prototype(t,p,q);frameModel()}
 else{for(let [i,j] of cells)box(i-X,0,Y-j,i-X+.96,.55,Y-j+.96,'7ec0b4');cx=w/2;cy=0;cz=1-d/2;span=Math.max(w,d)*1.45+1}
 $('#msg').textContent=$('#repr').selectedIndex===2?'Celle effettivamente disegnate, con spessore convenzionale.':'Modello parametrico. La sovrapposizione misura la sagoma proiettata, non la profondità reale.'}

else{
 $('#parts').hidden=false;
 rebuild()}
 reset()}
function reset(){if(view===4&&$("#extent").selectedIndex===24){portalDetail(true);return}if(view===4&&$("#extent").selectedIndex===23){bayCamera(spatial.ceilings[$("#bay").selectedIndex]);return}if(united()){unityView(0);return}if(outside()){facadeView();return}a=view===3?.86:view===2?.35:-.52;b=view===2?.32:.72;px=py=0;zoom=1;render()}
function save(){let el=document.createElement('a');el.download='Atlas-'+view+'-'+id+'-'+index+'.png';el.href=canvas.toDataURL();el.click()}
function render(){if(!req){req=true;requestAnimationFrame(draw)}}
function draw(){
req=false;let W=canvas.width=canvas.clientWidth,H=canvas.height=canvas.clientHeight,im=ctx.createImageData(W,H),pix=im.data,dep=new Float32Array(W*H).fill(-1e5),A=Math.cos(a),B=Math.sin(a),C=Math.cos(b),D=Math.sin(b),s=zoom*Math.min(W/span,H/(span*.86));
const locked=view===1?$('#camera').selectedIndex:0,cam=data[index][4],unit=Math.min(W/256,H/160)*zoom;
const x0=(W-256*unit)/2+px,y0=(H-160*unit)/2+py;
$('#readout').textContent=locked?'Camera '+cam+' · 256 × 160 px · Trascina per spostare. La vista usa la geometria stimata.':'';
function proj([x,y,z]){
 if(locked){
  const [u,v]=cpcPixel(x,y,z/.6,cam),[P,Q]=cpcAxes(x,y,cam);
  return [x0+(u-(locked===2?8:0))*unit,y0+(v-(locked===2?4:0))*unit,P+Q+z/.6]
 }
 x-=cx;y-=cy;z-=cz;return [W/2+px+s*(x*A-y*B),H/2+py+s*((x*B+y*A)*D-z*C),(x*B+y*A)*C+z*D]}
if(threeActive&&view===4&&W&&H){
 try{if(typeof landscapeBackdrop==='function')landscapeBackdrop(ctx,W,H,false);ctx.drawImage(gpu.frame(a,W,H),0,0,W,H);doorOverlay(proj);return}
 catch(e){engineError('Rendering interrotto.')}
}
const med=view===4&&medievalPreview,light=med?previewLights(proj):null,hour=med?$('#daylight').selectedIndex:0;
const cine=view===4&&typeof landscapeActive==='function'&&landscapeActive()&&!med;
const cineHour=cine?landscape.hour:0;
const cineSun=[[-.55,.62,.56],[.82,.5,.3],[.35,.6,.72],[-.85,.42,.34]][cineHour];
const cineTint=[[1.05,.99,.9],[1.18,.85,.63],[.55,.68,1.05],[1.07,.93,.82]][cineHour];
const time=timesOfDay[hour],tint=[[1.07,1,.92],[1.16,.88,.68],[.57,.72,1.05]][hour];
let style=med?5:$("#style").selectedIndex;
const localLight=view===4&&interiorLight.enabled&&useInteriorField()&&(style===4||med)&&!drag?lightGrid():null;
if(localLight)ageFields();
const agingOn=view===4&&(aging.amount.value>0||roomFinish.value)&&(style===4||med)&&!drag;
if(agingOn)ageFields();
const spacingAge=$('#extent').selectedIndex===0?Number($('#spacing').value):0;
const sceneMesh=drag&&(view===1||view===4)&&coarse.length?coarse:tris;
for(let [l,col,p,q,r] of (med&&light.faces.length?sceneMesh.concat(light.faces):sceneMesh)){
 
 let [x,y,z]=proj(p),[u,v,w]=proj(q),[i,j,k]=proj(r),det=(u-x)*(j-y)-(i-x)*(v-y);
 if(Math.abs(det)<.001)continue;
 let [m,n,o]=q.map((d,h)=>d-p[h]),[e,f,g]=r.map((d,h)=>d-p[h]),X=n*g-o*f,Y=o*e-m*g,Z=m*f-n*e;if(r.length>5&&p.length>5&&q.length>5){X=p[3]+q[3]+r[3];Y=p[4]+q[4]+r[4];Z=p[5]+q[5]+r[5]}let L=.45+.55*Math.abs((X*-.45+Y*.35+Z*.82)/Math.hypot(X,Y,Z)),rgb=parseInt(col,16);
 const kind=med?surfacesByColor.get(col):cine?landscapeKind(l):null;
 const wearType=(agingOn||localLight)?ageSurface(surfacesByColor.get(col),X,Y,Z):0,wearFloor=wearType?ageLayer(l):0;
 if(med){
  const [dx,dy,dz]=time.dir;
  L=[.56,.42,.26][hour]+[.57,.55,.29][hour]*Math.abs(X*dx-Y*dy+Z*dz)/(Math.hypot(X,Y,Z)*Math.hypot(dx,dy,dz))
 }
 if(cine){
  // Cinematic key light: warm directional sun with a soft wrap terminator, cool sky
  // hemisphere from above and a faint ground bounce, instead of flat absolute shading.
  const nl=Math.hypot(X,Y,Z)||1,nx=X/nl,ny=Y/nl,nz=Z/nl;
  const ndl=(nx*cineSun[0]+ny*cineSun[1]+nz*cineSun[2]);
  const wrap=Math.pow(Math.max(0,(ndl+.55)/1.55),1.6);
  const hemi=.37+.26*Math.max(0,nz)+.09*Math.max(0,-nz);
  L=hemi+[.58,.66,.24,.55][cineHour]*wrap;
 }
 const mat=kind?canvasFinish(kind):style===4&&finishes[col]?texture(col):null;
 let uv0,du,dv;
 if(mat){
  const uv=kind?historicUV(kind,X,Y,Z):projectUV(col,X,Y,Z);
  uv0=uv(p);du=uv(q).map((v,j)=>v-uv0[j]);dv=uv(r).map((v,j)=>v-uv0[j])
 }
 if(style===1)rgb=0xeee7d9;
 if(style===2){rgb=rgb>>16>180?(Z===0?0xe5721c:0xffe6a3):0x159d9e;L=Math.round(L*4)/4}
 if(style===3){let frac=Math.min(1,Math.max(0,((p[2]+q[2]+r[2])/3-cz)/span*2+.5));rgb=(Math.floor(40+215*frac)<<16)+(178<<8)+Math.floor(220-150*frac)}
 let left=Math.max(0,Math.floor(Math.min(x,u,i))),right=Math.min(W-1,Math.ceil(Math.max(x,u,i))),bottom=Math.min(H-1,Math.ceil(Math.max(y,v,j)));
 for(let h=Math.max(0,Math.floor(Math.min(y,v,j)));h<=bottom;h++)for(let t=left;t<=right;t++){
 let U=((t-x)*(j-y)-(i-x)*(h-y))/det,V=((u-x)*(h-y)-(t-x)*(v-y))/det;
 if(U<-.00001||V<-.00001||U+V>1.00001)continue;
 let idx=h*W+t,d=z+U*(w-z)+V*(k-z);if(dep[idx]>d)continue;dep[idx]=d;idx*=4;
 if(mat){
  const size=kind?256:128,a=(uv0[0]+U*du[0]+V*dv[0])*size,b=(uv0[1]+U*du[1]+V*dv[1])*size;
  const texel=cine&&s<5?mat.avg:mat.pixels[(Math.floor(a)&(size-1))+size*(Math.floor(b)&(size-1))];
  if(cine){
   // Blend the procedural surface into the baked colour so hour tint and distance
   // fog survive, while stone, tile, ground and foliage gain lived-in detail.
   const base=rgb,k=kind==='roof'?.78:kind==='ground'?.34:kind==='foliage'?.5:kind==='limestone'?.38:.55;
   rgb=(((base>>16)*(1-k)+(texel>>16)*k)<<16)|((((base>>8)&255)*(1-k)+((texel>>8)&255)*k)<<8)|((base&255)*(1-k)+(texel&255)*k);
  }else{rgb=texel;if(s<24||drag)rgb=mat.avg}
 }
 if(wearType)rgb=agedColor(rgb,wearType,wearFloor,p[0]+U*m+V*e,p[1]+U*n+V*f,p[2]+U*o+V*g-wearFloor*(6.6+spacingAge));
 if(localLight&&wearType){
  const v=litPixel(rgb,p[0]+U*m+V*e,p[1]+U*n+V*f,p[2]+U*o+V*g-wearFloor*(6.6+spacingAge),wearFloor,hour,L,localLight);
  pix[idx]=v>>16;pix[idx+1]=(v>>8)&255;pix[idx+2]=v&255;pix[idx+3]=255;continue
 }
 if(med){
  let fire=0;
  for(let n=0;n<light.lights.length;n++){
   const P=light.lights[n],dist=((t-P[0])**2+(h-P[1])**2)/(s*s)+(d-P[2])**2;
   if(dist<64)fire+=time.fire*1.52*(1-dist/64)/(.85+dist)
  }
  pix[idx]=(rgb>>16)*(L*tint[0]+fire);pix[idx+1]=((rgb>>8)&255)*(L*tint[1]+fire*.57);pix[idx+2]=(rgb&255)*(L*tint[2]+fire*.22);pix[idx+3]=255;
  if(col==='ffef98'){pix[idx]=255;pix[idx+1]=231;pix[idx+2]=148}
  continue
 }
 if(cine){
  pix[idx]=(rgb>>16)*L*cineTint[0];pix[idx+1]=((rgb>>8)&255)*L*cineTint[1];pix[idx+2]=(rgb&255)*L*cineTint[2];pix[idx+3]=255;
  continue
 }
 pix[idx]=(rgb>>16)*L;pix[idx+1]=((rgb>>8)&255)*L;pix[idx+2]=(rgb&255)*L;pix[idx+3]=255
 }}
if(cine&&!drag){
 // Filmic grade: gentle S-curve, split tone (cool shadows, warm highlights), vignette.
 const cxp=W/2,cyp=H/2,maxd2=cxp*cxp+cyp*cyp,lut=new Uint8Array(768);
 for(let c=0;c<3;c++)for(let n=0;n<256;n++){
  let v=n/255;v=v*v*(3-2*v)*.32+v*.68;v=Math.max(0,Math.min(1,(v-.5)*1.14+.5));
  const warm=(v-.5)*.09;v+=c===0?warm:c===2?-warm*.85:0;
  lut[c*256+n]=Math.max(0,Math.min(255,v*255))
 }
 for(let y=0;y<H;y++){
  const dy=y-cyp;
  for(let x=0;x<W;x++){
   const i=(y*W+x)*4;if(!pix[i+3])continue;
   const dx=x-cxp,vig=1-.34*Math.pow((dx*dx+dy*dy)/maxd2,1.1);
   pix[i]=lut[pix[i]]*vig;pix[i+1]=lut[256+pix[i+1]]*vig;pix[i+2]=lut[512+pix[i+2]]*vig
  }
 }
}
if((style===4||med)&&!drag&&$('#ao').checked)occlude(pix,dep,W,H,s);
ctx.putImageData(im,0,0);if(!locked)doorOverlay(proj);
if(locked){
 const w=256*unit,h=160*unit;
 ctx.clearRect(0,0,W,y0);ctx.clearRect(0,y0+h,W,H);
 ctx.clearRect(0,0,x0,H);ctx.clearRect(x0+w,0,W,H);
 ctx.strokeStyle='#edc693';ctx.strokeRect(x0,y0,w,h);
 if($('#tilegrid').checked){
 ctx.strokeStyle='rgba(255,255,255,.32)';ctx.beginPath();
 for(let i=1;i<16;i++){ctx.moveTo(x0+i*16*unit,y0);ctx.lineTo(x0+i*16*unit,y0+h)}
 for(let i=1;i<20;i++){ctx.moveTo(x0,y0+i*8*unit);ctx.lineTo(x0+w,y0+i*8*unit)}
 ctx.stroke()}
}
}
const atlasPointers=new Map();
let panMode=false,panGesture=null;
function panToggle(){
 panMode=!panMode;
 $('#panBtn').setAttribute('aria-pressed',String(panMode));
 canvas.style.cursor=panMode?'move':'grab';
 panBegin()
}
function panCenter(){px=py=0;panBegin();render()}
function panBegin(){
 const [first,second]=atlasPointers.values();
 if(!first){drag=null;panGesture=null;return}
 drag=[first.x,first.y,a,b,px,py];
 panGesture=second?{x:(first.x+second.x)/2,y:(first.y+second.y)/2,
  size:Math.max(1,Math.hypot(first.x-second.x,first.y-second.y)),zoom}:null
}
canvas.onpointerdown=e=>{
 if(e.button!==0&&e.button!==1)return;
 e.preventDefault();canvas.setPointerCapture(e.pointerId);
 atlasPointers.set(e.pointerId,{x:e.clientX,y:e.clientY,middle:e.button===1});
 panBegin()
};
canvas.onpointermove=e=>{
 const p=atlasPointers.get(e.pointerId);if(!p||!drag)return;
 p.x=e.clientX;p.y=e.clientY;
 if(panGesture){
  const [u,v]=atlasPointers.values(),g=panGesture;
  zoom=Math.max(.35,Math.min(6,g.zoom*Math.hypot(u.x-v.x,u.y-v.y)/g.size));
  const rect=canvas.getBoundingClientRect(),factor=1-zoom/g.zoom;
  px=drag[4]+(u.x+v.x)/2-g.x+(g.x-rect.left-rect.width/2-drag[4])*factor;
  py=drag[5]+(u.y+v.y)/2-g.y+(g.y-rect.top-rect.height/2-drag[5])*factor
 }else if(panMode||p.middle||e.shiftKey||(view===1&&$('#camera').selectedIndex)){
  px=drag[4]+p.x-drag[0];py=drag[5]+p.y-drag[1]
 }else{
  a=drag[2]+(p.x-drag[0])*.009;b=Math.min(Math.PI/2,Math.max(.05,drag[3]+(p.y-drag[1])*.007))
 }
 render()
};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
 if(atlasPointers.delete(e.pointerId)){panBegin();render()}
};
canvas.onwheel=e=>{e.preventDefault();zoom=Math.max(.35,Math.min(6,zoom*Math.exp(-e.deltaY*.001)));render()};window.onresize=render;

window.addEventListener('keydown',e=>{if(e.key==='Escape')panel(false)});
window.addEventListener('pointerdown',e=>{if(!e.target.closest('#doorPanel,#doorButton'))panel(false)});
if(!journeyStart())mode(4)
