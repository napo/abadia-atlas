"""Atmosphere smoke test in the system Firefox (geckodriver + selenium, dev-only).

Usage: python3 tests/atmosphere-firefox.py [output_dir]
Checks shafts, dust, animated flames, hour dependence, haze outdoors and the other visit
places in the Canvas renderer, and saves screenshots plus metrics.
"""
import json
import sys
import time
from pathlib import Path

from selenium import webdriver
from selenium.webdriver.firefox.options import Options
from selenium.webdriver.firefox.service import Service

root = Path(__file__).resolve().parent.parent
out = Path(sys.argv[1] if len(sys.argv) > 1 else root / 'work/atmosphere')
out.mkdir(parents=True, exist_ok=True)
opts = Options()
opts.add_argument('-headless')
driver = webdriver.Firefox(options=opts, service=Service('/snap/bin/geckodriver'))
driver.set_window_size(1280, 800)


def js(code, *args):
    """Run code in the page's global scope (top-level const bindings visible); return JSON."""
    body = 'const arguments_=' + json.dumps(list(args)) + ';' + code.replace('arguments[', 'arguments_[')
    wrapped = ("try{document.documentElement.setAttribute('data-r',JSON.stringify((()=>{" + body +
               "})()??null))}catch(e){document.documentElement.setAttribute('data-r',JSON.stringify({__error:String(e)}))}")
    driver.execute_script("document.documentElement.removeAttribute('data-r');const s=document.createElement('script');"
                          "s.textContent=arguments[0];document.head.appendChild(s);s.remove()", wrapped)
    value = json.loads(driver.execute_script("return document.documentElement.getAttribute('data-r')"))
    if isinstance(value, dict) and '__error' in value:
        raise RuntimeError(value['__error'])
    return value


def paint(on=True, shafts=False, dust=False, flames=False, animate=False, haze=0, hour=0):
    return js("""
        $('#tourHour').selectedIndex=arguments[0].hour;
        for(const [id,v] of Object.entries({atmoOn:arguments[0].on,atmoShafts:arguments[0].shafts,atmoDust:arguments[0].dust,atmoFlames:arguments[0].flames,atmoAnimate:arguments[0].animate}))$('#'+id).checked=!!v;
        $('#atmoHaze').value=arguments[0].haze;atmoChange();tourPaint();
        const e=$('#eye'),d=e.getContext('2d').getImageData(0,0,e.width,e.height).data;let s=0;
        for(let i=0;i<d.length;i+=4)s+=d[i]+d[i+1]+d[i+2];
        window.__prev=window.__last||d.slice();window.__last=d.slice();
        let diff=0;for(let i=0;i<d.length;i++)diff+=Math.abs(window.__prev[i]-d[i]);
        return {brightness:s/(d.length/4*3),diff:diff/d.length}""",
        dict(on=on, shafts=shafts, dust=dust, flames=flames, animate=animate, haze=haze, hour=hour))


results = {'browser': driver.capabilities['browserName'] + ' ' + driver.capabilities['browserVersion']}
try:
    driver.get((root / 'docs/offline.html').as_uri())
    for _ in range(100):
        if js("return typeof view!=='undefined'&&view===4"):
            break
        time.sleep(.2)
    js("tourOpen();tourJump('church')")
    base = paint(on=False)
    shafts = paint(shafts=True)
    assert shafts['brightness'] > base['brightness'] and shafts['diff'] > .05, (base, shafts)
    driver.save_screenshot(str(out / 'firefox-church-morning-shafts.png'))
    assert paint(shafts=True, dust=True)['diff'] > 0, 'dust visible'
    paint(flames=True)
    results['beams'] = js("return [0,1,2].map(h=>atmoCurrentBeams(h,0).length)")
    assert all(n > 0 for n in results['beams'])
    morning = paint(shafts=True, hour=0)['brightness'] - paint(on=False, hour=0)['brightness']
    night = paint(shafts=True, hour=2)['brightness'] - paint(on=False, hour=2)['brightness']
    results['shaftGain'] = {'morning': round(morning, 3), 'night': round(night, 3)}
    assert night < morning, results['shaftGain']
    paint(shafts=True, dust=True, flames=True, hour=1)
    assert paint(shafts=True, dust=True, flames=True, hour=1)['diff'] == 0, 'static when animation is off'
    paint(shafts=True, dust=True, flames=True, animate=True, hour=1)
    time.sleep(.9)
    moving = js("tourPaint();const e=$('#eye'),d=e.getContext('2d').getImageData(0,0,e.width,e.height).data;let s=0;"
                "for(let i=0;i<d.length;i++)s+=Math.abs(window.__last[i]-d[i]);return s/d.length")
    assert moving > 0, 'animation changes the frame'
    results['animatedDiff'] = moving
    driver.save_screenshot(str(out / 'firefox-church-vespers-animated.png'))
    results['canvasMs'] = {}
    for name, kw in (('off', dict(on=False)), ('haze', dict(haze=45)), ('all', dict(shafts=True, dust=True, flames=True, haze=45))):
        paint(**kw, hour=1)
        results['canvasMs'][name] = round(js("const t=[];for(let i=0;i<3;i++){const s=performance.now();tourPaint();t.push(performance.now()-s)}return t.sort((a,b)=>a-b)[1]"))
    for place in ('cloister', 'hall', 'kitchen', 'script', 'library', 'start'):
        assert js("tourJump(arguments[0]);return tour.mesh.length>0", place), place
    js("tourJump('outdoor')")
    driver.save_screenshot(str(out / 'firefox-outdoor-haze.png'))
    (out / 'firefox-metrics.json').write_text(json.dumps(results, indent=2))
    print(json.dumps(results, indent=2))
finally:
    driver.quit()
