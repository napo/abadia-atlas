"""Compare the viewer with direct affine matrices independently of its inverse."""
from pathlib import Path
import subprocess
root=Path(__file__).resolve().parents[1]
# u = ax + by + c, v = dx + ey + f - 4h
matrices=[(8,-8,128,4,4,36),(-8,-8,256,4,-4,100),
          (-8,8,128,-4,-4,164),(8,8,0,-4,4,100)]
def samples():
    for k,(a,b,c,d,e,f) in enumerate(matrices):
        for x in range(-12,28):
            for y in range(-12,28):
                for h in range(13):
                    yield f'{k} {x} {y} {h} {a*x+b*y+c} {d*x+e*y+f-4*h}'
program=(root/'src/camera.js').read_text()+r"""
const rows=require('fs').readFileSync(0,'utf8').trim().split('\n');
for(const row of rows){
 const [k,x,y,h,u,v]=row.split(' ').map(Number);
 const [a,b]=cpcPixel(x,y,h,k),[i,j]=cpcInverse(u,v,h,k);
 if(a!==u||b!==v||x!==i||y!==j)throw Error(row)
}
console.log(rows.length,'camera positions passed')
"""
subprocess.run(['node','-e',program],input='\n'.join(samples()),text=True,check=True)
