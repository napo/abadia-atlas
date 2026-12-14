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
