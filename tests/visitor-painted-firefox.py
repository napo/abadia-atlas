"""The painted 3D visitor models (assets/characters/<kind>-3d.glb) served over HTTP, as on GitHub Pages: both characters,
both engines, plus the cost of a repaint.  Usage: python3 tests/visitor-painted-firefox.py [canvas|three]"""
import functools, http.server, json, sys, threading, time
from pathlib import Path
from selenium import webdriver
from selenium.webdriver.firefox.options import Options
from selenium.webdriver.firefox.service import Service

root = Path(__file__).resolve().parent.parent
shots = root / 'work/visitor'
shots.mkdir(parents=True, exist_ok=True)
engine = sys.argv[1] if len(sys.argv) > 1 else 'canvas'

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root / 'docs')))
threading.Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_address[1]}/index.html?engine={engine}'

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

try:
    d.get(url)
    for _ in range(100):
        if js("return typeof view!=='undefined'&&view===4"):
            break
        time.sleep(.2)
    if engine == 'three':
        time.sleep(7)
    js("tourOpen();$('#radar').hidden=true")
    check('default look is the 3D model', js("return visitor.style===1"))
    # Automated browsers skip the automatic fetch; ask for it explicitly.
    js("visitorPaintedLoad();return 1")
    r = None
    for _ in range(150):
        r = js("return Object.keys(visitorPainted).map(k=>[k,visitorPainted[k].triangles,visitorPainted[k].textures.length])")
        if len(r) == 2: break
        time.sleep(.2)
    check('both models fetched and parsed', bool(r) and len(r) == 2 and all(t > 15000 and n == 1 for _, t, n in r), str(r))
    js("visitorCamera(1)")
    for who in ('william', 'adso'):
        js(f"visitorWho('{who}');visitorCamera(2);visitorOrbit[2][0]=2.2;visitorOrbit[2][1]=-.15")
        js("visitor.heading=tour.yaw+Math.PI+.4;tourPaint()")
        time.sleep(1.5 if engine == 'three' else .8)
        n = js("return visitorEye(tourPosition()).figure.filter(t=>t[0]==='VisitorModel').length")
        check(f'{who}: textured model drawn', n > 15000, f'{n} triangles')
        ms = js("const t0=performance.now();for(let i=0;i<5;i++)tourPaint();return (performance.now()-t0)/5")
        print(f'     {who}: {ms:.0f} ms per repaint ({engine})')
        d.save_screenshot(str(shots / f'painted-{engine}-{who}.png'))
    js("visitorStyle(0);visitorCamera(2)"); time.sleep(1)
    ms = js("const t0=performance.now();for(let i=0;i<5;i++)tourPaint();return (performance.now()-t0)/5")
    print(f'     sprites for comparison: {ms:.0f} ms per repaint ({engine})')
    js("visitorStyle(1)")
    # Without the model the sprites take over.
    js("delete visitorPainted.william;visitorWho('william');visitorCamera(2);tourPaint()")
    time.sleep(.5)
    check('fallback to the illustrated sprites', js("return !!visitorSpriteSet()||visitorEye(tourPosition()).figure.length>0"))
finally:
    d.quit()
    server.shutdown()
print('FAILED: ' + ', '.join(fails) if fails else 'all good')
sys.exit(1 if fails else 0)
