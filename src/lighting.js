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
