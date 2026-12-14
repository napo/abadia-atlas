const fits=@@FITS@@;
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
