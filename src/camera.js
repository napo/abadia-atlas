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
