"""Section «Gioco e romanzo» in the real browser (Firefox via geckodriver): tabs, voices, plan highlight, 3D hand-off."""
import json, sys, time
from pathlib import Path
from selenium import webdriver
from selenium.webdriver.firefox.options import Options
from selenium.webdriver.firefox.service import Service

root = Path(__file__).resolve().parent.parent
shots = root / 'work/compare'
shots.mkdir(parents=True, exist_ok=True)
o = Options(); o.add_argument('-headless')
d = webdriver.Firefox(options=o, service=Service('/snap/bin/geckodriver'))
d.set_window_size(1280, 900)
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
    d.get((root / 'docs/offline.html').as_uri() + ('?lang=' + sys.argv[1] if len(sys.argv) > 1 else ''))
    for _ in range(100):
        if js("return typeof view!=='undefined'&&view===4"):
            break
        time.sleep(.2)
    check('header button', js("return !!$('#compareBtn')&&$('#compareBtn').getBoundingClientRect().width>0"))
    js("cmpOpen(0)")
    time.sleep(.5)
    check('opens full page', js("const r=$('#libStudy').getBoundingClientRect();return $('#libStudy').open&&r.width>=innerWidth-2&&r.height>=innerHeight-2"))
    check('legend has three voices', js("return $('.cmpLegend').children.length")==3)
    check('plan visible on tab 0', js("return !$('#cmpPlan').hidden&&$('#cmpBuilding').hidden&&!$('#libInfo').hidden&&$('#mazeInfo').hidden"))
    js("libSelect(7)")
    voices = js("return [...$('#libDetail').children].map(p=>p.className)")
    check('room voices', voices == ['vNovel', 'vGame', 'vHyp'], voices)
    js("libKind('Cieca')")
    lit = js("return [...document.querySelectorAll('#libEco > g')].filter(g=>+g.children[1].getAttribute('fill-opacity')>.5).length")
    check('kind chip highlights 8 blind rooms', lit == 8, lit)
    d.save_screenshot(str(shots / 'library.png'))
    js("cmpTab(1)")
    time.sleep(.5)
    check('maze tab', js("return !$('#mazeInfo').hidden&&$('#libInfo').hidden&&!$('#cmpPlan').hidden"))
    d.save_screenshot(str(shots / 'maze.png'))
    js("cmpTab(2)")
    time.sleep(.3)
    check('building tab', js("return !$('#cmpBuilding').hidden&&$('#cmpPlan').hidden&&$('#cmpBuilding').querySelectorAll('article').length===3"))
    d.save_screenshot(str(shots / 'building.png'))
    js("$('#cmpBuilding').querySelectorAll('article button')[2].click()")
    time.sleep(2)
    check('hand-off to 3D roofs', js("return !$('#libStudy').open&&view===4&&$('#ecoVersion').selectedIndex===2&&$('#pitch').checked"))
    js("mazeOpen()")
    check('mazeOpen lands on maze tab', js("return $('#libStudy').open&&!$('#mazeInfo').hidden"))
    js("$('#libStudy').close()")
    js("workspace(false)")
    check('Explore stage card still present', js("return !!$('#stageCard')"))
finally:
    d.quit()
sys.exit(1 if fails else 0)
