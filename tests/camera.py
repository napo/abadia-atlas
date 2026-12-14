"""Execute the pinned Java camera code and compare all outputs with the JS implementation."""
from pathlib import Path
import os,subprocess,hashlib
os.chdir(Path(__file__).resolve().parents[1])
p=Path('input/MotorGrafico.java')
assert hashlib.sha256(p.read_bytes()).hexdigest() in Path('SHA256SUMS').read_text()
s=p.read_text()
a=s.index('boolean actualizaCoordCamara(')
b=s.index('int ajustaOrientacionSegunCamara',a)
c=s.index('int obtenerAlturaBasePlanta(int altura)')
d=s.index('int obtenerPlanta(int alturaBase)',c)
orientation=next(l for l in s.splitlines() if 'oriCamara =' in l)
Path('work').mkdir(exist_ok=True)
Path('work/CameraTest.java').write_text('''class CameraTest {
 int oriCamara,posXPantalla,posYPantalla,alturaBasePantalla;
 static class EntidadJuego {
  int posX,posY,altura,posXLocal,posYLocal,u,v;
  EntidadJuego sprite=this;
  void notificaVisibleEnPantalla(int x,int y,int depth){u=x;v=y;}
 }
'''+s[a:b]+s[c:d]+'''
 public static void main(String[] args){new CameraTest().run();}
 void run(){
  EntidadJuego e=new EntidadJuego();
  StringBuilder out=new StringBuilder();
  for(int sx=4;sx<6;sx++)for(int sy=4;sy<6;sy++){
   posXPantalla=sx*16;posYPantalla=sy*16;
   '''+orientation+'''
   for(int base:new int[]{0,11,22})for(int h=0;h<13;h++)
    for(int x=-12;x<28;x++)for(int y=-12;y<28;y++){
     alturaBasePantalla=base;e.altura=base+h;
     if(obtenerAlturaBasePlanta(e.altura)!=base)continue;
     e.posX=posXPantalla+x;e.posY=posYPantalla+y;
     if(actualizaCoordCamara(e))out.append(sx).append(" ").append(sy).append(" ").append(x).append(" ").append(y).append(" ").append(h).append(" ").append(e.u).append(" ").append(e.v).append("\\n");
    }
  }
  System.out.print(out);
 }
}''')
with open('work/points.txt','w') as f:subprocess.run(['java','work/CameraTest.java'],stdout=f,check=True)
Path('work/check-camera.cjs').write_text(Path('src/camera.js').read_text()+"""
const lines=require('fs').readFileSync('work/points.txt','utf8').trim().split('\\n');
let counts=[0,0,0,0],inside=0;
for(const line of lines){
 let [sx,sy,x,y,h,u,v]=line.split(' ').map(Number),c=(sx%2)*2+(sx%2^sy%2);
 let [a,b]=cpcPixel(x,y,h,c),[X,Y]=cpcInverse(a,b,h,c);
 if(a!==4*u-32||b!==v-40||X!==x||Y!==y)throw Error(line);
 counts[c]++;if(a>=0&&a<256&&b>=0&&b<160)inside++;
}
if(!counts.every(n=>n>0))throw Error('missing orientation');
console.log(lines.length,counts,inside)
""")
subprocess.run(['node','work/check-camera.cjs'],check=True)
