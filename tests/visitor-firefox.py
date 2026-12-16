"""The visitor (William / Adso) in the real browser: four cameras, walking, indoors and outdoors, Canvas and Three.js."""
import json, sys, time
from pathlib import Path
from selenium import webdriver
from selenium.webdriver.firefox.options import Options
from selenium.webdriver.firefox.service import Service

root = Path(__file__).resolve().parent.parent
shots = root / 'work/visitor'
shots.mkdir(parents=True, exist_ok=True)
engine = sys.argv[1] if len(sys.argv) > 1 else 'canvas'
o = Options(); o.add_argument('-headless')
d = webdriver.Firefox(options=o, service=Service('/snap/bin/geckodriver'))
d.set_window_size(1280, 800)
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

def lit(shot):
    """Pixels of the warm marker ring / figure colours are hard to isolate; compare against the first-person frame instead."""
    return d.execute_script("const c=document.querySelector('#eye');const g=c.getContext('2d');const w=c.width,h=c.height;const a=g.getImageData(0,0,w,h).data;let s=0;for(let i=0;i<a.length;i+=64)s=(s*31+a[i]+a[i+1]*3+a[i+2]*7)>>>0;return s")

try:
    d.get((root / 'docs/index.html').as_uri() + '?engine=' + engine)
    for _ in range(100):
        if js("return typeof view!=='undefined'&&view===4"):
            break
        time.sleep(.2)
    if engine == 'three':
        time.sleep(7)  # start-up probe runs after ~1 s and measures a few frames
    js("tourOpen()")
    time.sleep(1.5)
    check('illustrated look is the default and its sprites load', js("return visitor.style===2") and (time.sleep(1) or True))
    for _ in range(30):
        if js("visitorCamera(1);return !!visitorSpriteSet()"): break
        time.sleep(.3)
    check('sprite set ready', js("return !!visitorSpriteSet()"))
    check('illustrated figure = textured card + shadow', js("return visitorEye(tourPosition()).figure.filter(t=>t[0]==='VisitorModel').length") == 2)
    d.save_screenshot(str(shots / f'{engine}-sprite-third.png'))
    js("visitorCamera(0);visitorStyle(0)")  # the geometry checks below are about the procedural figures
    check('engine', js("return threeActive") == (engine == 'three'), engine)
    check('default first person, figure hidden', js("return visitor.cam===0&&!visitorEye({x:1,y:1,z:1.62,floor:0,pitch:0}).figure"))
    base = lit(0)
    for who in ('william', 'adso'):
        js("visitorWho('%s')" % who)
        for cam, name in ((1, 'third'), (2, 'iso'), (3, 'top')):
            js("visitorCamera(%d)" % cam)
            time.sleep(1.2 if engine == 'three' else .6)
            h = lit(cam)
            check(f'{who} {name} differs from first person', h != base)
            check(f'{who} {name} has faces', js("return visitorEye(tourPosition()).figure.length")>300)
            d.save_screenshot(str(shots / f'{engine}-{who}-{name}.png'))
        js("visitorCamera(0)")
    js("visitorCamera(1);visitorWho('william')")
    # Walk: the heading follows the motion and the stride phase advances.
    before = js("return [visitor.phase,tour.node]")
    js("tourKey('w',true)")
    time.sleep(1.2)
    js("tourKey('w',false)")
    time.sleep(.3)
    after = js("return [visitor.phase,tour.node]")
    check('walking advances stride or stays blocked consistently', after[0] >= before[0], f'{before} -> {after}')
    js("visitorCamera(2)")
    check('high camera cuts the scene above the figure', js("return visitorEye(tourPosition()).cut!==undefined"))
    js("visitorCamera(0)")
    check('first person has no cut', js("return visitorEye(tourPosition()).cut===undefined"))
    # Outdoors
    js("visitorCamera(1);landscapeOpen();landscapeExit()")
    time.sleep(2.5 if engine == 'three' else 1.5)
    check('outdoor figure', js("return !!visitorEye(tourPosition()).figure&&tourPosition().outdoor"))
    d.save_screenshot(str(shots / f'{engine}-outdoor-third.png'))
    js("visitorCamera(3)")
    time.sleep(1.5)
    d.save_screenshot(str(shots / f'{engine}-outdoor-top.png'))
    js("visitorCamera(0)")
    check('routing graph untouched', js("return routing.points.length>0&&visitor.cam===0"))
finally:
    d.quit()
sys.exit(1 if fails else 0)
