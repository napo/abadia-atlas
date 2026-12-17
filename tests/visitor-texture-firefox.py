"""A textured GLB loaded as the visitor: the texture must be sampled per pixel (red AND blue halves visible), Canvas and Three.js.
Usage: python3 tests/visitor-texture-firefox.py [canvas|three]"""
import io, json, sys, time
from pathlib import Path
from PIL import Image
from selenium import webdriver
from selenium.webdriver.firefox.options import Options
from selenium.webdriver.firefox.service import Service

root = Path(__file__).resolve().parent.parent
shots = root / 'work/visitor'
shots.mkdir(parents=True, exist_ok=True)
engine = sys.argv[1] if len(sys.argv) > 1 else 'canvas'
o = Options(); o.add_argument('-headless')
d = webdriver.Firefox(options=o, service=Service('/snap/bin/geckodriver'))
d.set_window_size(1100, 760)
fails = []

def js(code):
    wrap = "try{document.documentElement.setAttribute('data-r',JSON.stringify((()=>{" + code + "})()??null))}catch(e){document.documentElement.setAttribute('data-r',JSON.stringify({__error:String(e)}))}"
    d.execute_script("document.documentElement.removeAttribute('data-r');const s=document.createElement('script');s.textContent=arguments[0];document.head.appendChild(s)", wrap)
    r = json.loads(d.execute_script("return document.documentElement.getAttribute('data-r')"))
    if isinstance(r, dict) and '__error' in r:
        raise RuntimeError(r['__error'])
    return r

def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name, info)
    if not ok:
        fails.append(name)

# A flat 0.7 x 1.7 panel facing -x/+x with a 2x1 texture: left half pure red, right half pure blue. The vertex colour is white,
# so any red/blue seen on screen can only come from the texture.
BUILD = r"""
window.__done=null;
(async()=>{
 const c=document.createElement('canvas');c.width=2;c.height=1;const g=c.getContext('2d');g.fillStyle='#ff0000';g.fillRect(0,0,1,1);g.fillStyle='#0000ff';g.fillRect(1,0,1,1);
 const png=new Uint8Array(await (await new Promise(r=>c.toBlob(r,'image/png'))).arrayBuffer());
 // glTF is Y-up: x right, y up, z towards the viewer. Our figure maps ours=(Zg,Xg,Yg), so the panel stands on y=0..1.7.
 const P=new Float32Array([-.35,0,0, .35,0,0, .35,1.7,0, -.35,1.7,0]),N=new Float32Array([0,0,1, 0,0,1, 0,0,1, 0,0,1]),
  UV=new Float32Array([0,1, 1,1, 1,0, 0,0]),I=new Uint16Array([0,1,2,0,2,3]);
 const parts=[P,N,UV,I].map(a=>new Uint8Array(a.buffer));
 const pad=n=>(4-n%4)%4;
 let off=0;const views=[],blobs=[];
 for(const [i,p] of parts.entries()){views.push({buffer:0,byteOffset:off,byteLength:p.length,target:i===3?34963:34962});blobs.push(p);off+=p.length+pad(p.length);}
 views.push({buffer:0,byteOffset:off,byteLength:png.length});blobs.push(png);off+=png.length+pad(png.length);
 const json={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],
  meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1,TEXCOORD_0:2},indices:3,material:0}]}],
  materials:[{pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:0,roughnessFactor:1}}],
  textures:[{source:0}],images:[{bufferView:4,mimeType:'image/png'}],
  accessors:[{bufferView:0,componentType:5126,count:4,type:'VEC3',min:[-.35,0,0],max:[.35,1.7,0]},{bufferView:1,componentType:5126,count:4,type:'VEC3'},
   {bufferView:2,componentType:5126,count:4,type:'VEC2'},{bufferView:3,componentType:5123,count:6,type:'SCALAR'}],
  bufferViews:views,buffers:[{byteLength:off}]};
 let js=new TextEncoder().encode(JSON.stringify(json));const jp=pad(js.length);
 const total=12+8+js.length+jp+8+off;const out=new Uint8Array(total),dv=new DataView(out.buffer);
 dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,total,true);
 dv.setUint32(12,js.length+jp,true);dv.setUint32(16,0x4e4f534a,true);out.set(js,20);out.fill(32,20+js.length,20+js.length+jp);
 let at=20+js.length+jp;dv.setUint32(at,off,true);dv.setUint32(at+4,0x004e4942,true);at+=8;
 let o2=0;for(const b of blobs){out.set(b,at+o2);o2+=b.length+pad(b.length)}
 const m=await visitorSetModel('william',out.buffer);
 window.__done={triangles:m.triangles,textures:m.textures.length,tex:m.faces.filter(f=>f[5]>=0).length};
})().catch(e=>{window.__done={error:String(e)}});
"""

def colours(png):
    im = Image.open(io.BytesIO(png)).convert('RGB')
    w, h = im.size
    red = blue = 0
    for y in range(0, h, 2):
        for x in range(0, w, 2):
            r, g, b = im.getpixel((x, y))
            if r > 60 and r > 4 * max(g, b): red += 1
            if b > 60 and b > 4 * max(r, g): blue += 1
    return red, blue

try:
    d.get((root / 'docs/offline.html').as_uri() + '?engine=' + engine)
    for _ in range(100):
        if js("return typeof view!=='undefined'&&view===4"):
            break
        time.sleep(.2)
    if engine == 'three':
        time.sleep(7)
    js("tourOpen();$('#radar').hidden=true")
    time.sleep(1)
    d.execute_script("const s=document.createElement('script');s.textContent=arguments[0];document.head.appendChild(s)", BUILD)
    r = None
    for _ in range(100):
        r = js("return window.__done")
        if r is not None:
            break
        time.sleep(.2)
    check('textured GLB parsed', bool(r) and 'error' not in r and r.get('textures') == 1 and r.get('tex') == 2, str(r))
    js("visitorWho('william');visitorCamera(1);tourPaint()")
    time.sleep(1.5 if engine == 'three' else .8)
    check('model faces drawn', js("return visitorEye(tourPosition()).figure.filter(t=>t[0]==='VisitorModel').length") == 2)
    red, blue = colours(d.get_screenshot_as_png())
    check('texture sampled per pixel (red and blue both visible)', red > 30 and blue > 30, f'red={red} blue={blue}')
    d.save_screenshot(str(shots / f'texture-{engine}.png'))
    js("visitorClearModel('william')")
finally:
    d.quit()
print('FAILED: ' + ', '.join(fails) if fails else 'all good')
sys.exit(1 if fails else 0)
