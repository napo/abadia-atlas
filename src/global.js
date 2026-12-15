const spatial=@@SPATIAL@@;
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
