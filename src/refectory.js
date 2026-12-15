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
