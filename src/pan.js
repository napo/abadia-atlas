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
