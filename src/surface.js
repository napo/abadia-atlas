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
