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
function ageFields(){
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
 const tint=1+.22*(n-.5)+.055*dust;
 let r=R*tint,g=G*tint,b=B*tint;
 if(type===1||type===6){
  const base=z-.6*field[k],wet=Math.min(1,Math.max(0,(.58+1.33*m-base)*.92));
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
  const stain=.7+.3*m;r*=stain;g*=stain;b*=stain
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
 return {field:texture(field,256,768,false),grain:texture(grain,512,512,true)}
}
function weatherShader(mat,maps,bake){
 mat.customProgramCacheKey=()=> 'atlas-weather-1';
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{roomFinish,ageAmount:aging.amount,ageField:{value:maps.field},ageGrain:{value:maps.grain}});
  shader.vertexShader='attribute vec3 ageInfo; varying vec3 ageXYZ; varying vec2 ageType;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  ageXYZ=vec3(position.x,-position.y,position.z-ageInfo.z);
  ageType=ageInfo.xy;`);
  shader.fragmentShader='uniform float ageAmount,roomFinish; uniform sampler2D ageField, ageGrain; varying vec3 ageXYZ; varying vec2 ageType;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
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
   vec3 aged=diffuseColor.rgb*(1.0+.42*(grit.r-.5)+.09*(grit.b-.5));
   if(ageType.x<1.5||(ageType.x>5.5&&ageType.x<6.5)){
    float wet=clamp((.58+1.33*grit.g-ageXYZ.z+153.0*grid.r)*.92,0.,1.);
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
   }else if(ageType.x<4.5)aged*=.49+.51*grit.g;
   diffuseColor.rgb=mix(diffuseColor.rgb,aged,ageAmount);
  }`)
  installLight(shader,bake)
 }
}
