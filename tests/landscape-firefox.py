"""Landscape smoke test in the system Firefox (geckodriver + selenium, dev-only dependencies).

Usage: python3 tests/landscape-firefox.py [output_dir]
Loads docs/offline.html from disk, enables the landscape, checks both
quality profiles, the outdoor walk, the entrance transition and the return to the
analytical model, and saves screenshots and metrics.
"""
import json
import sys
import time
from pathlib import Path

from selenium import webdriver
from selenium.webdriver.firefox.options import Options
from selenium.webdriver.firefox.service import Service

root = Path(__file__).resolve().parent.parent
out = Path(sys.argv[1] if len(sys.argv) > 1 else root / 'work/landscape')
out.mkdir(parents=True, exist_ok=True)
opts = Options()
opts.add_argument('-headless')
driver = webdriver.Firefox(options=opts, service=Service('/snap/bin/geckodriver'))
driver.set_window_size(1280, 900)
driver.set_script_timeout(120)

def js(code, *args):
    """Run code in the page's own global scope (top-level const bindings are visible) and return JSON."""
    body = 'const arguments_=' + json.dumps(list(args)) + ';' + code.replace('arguments[', 'arguments_[')
    wrapped = "try{document.documentElement.setAttribute('data-r',JSON.stringify((()=>{" + body + "})()??null))}catch(e){document.documentElement.setAttribute('data-r',JSON.stringify({__error:String(e)}))}"
    driver.execute_script("document.documentElement.removeAttribute('data-r');const s=document.createElement('script');s.textContent=arguments[0];document.head.appendChild(s);s.remove()", wrapped)
    raw = driver.execute_script("return document.documentElement.getAttribute('data-r')")
    value = json.loads(raw) if raw is not None else None
    if isinstance(value, dict) and '__error' in value:
        raise RuntimeError(value['__error'])
    return value

results = {'browser': driver.capabilities['browserName'] + ' ' + driver.capabilities['browserVersion'], 'profiles': []}
try:
    start = time.time()
    driver.get((root / 'docs/offline.html').as_uri())
    for _ in range(100):
        if js("return typeof view!=='undefined'&&view===4"):
            break
        time.sleep(.2)
    results['initialLoadMs'] = round((time.time() - start) * 1000)
    graph = js('return JSON.stringify(routing)')
    js('landscapeOpen()')
    results['integrity'] = []
    for q in range(3):
        report = js("$('#lsQuality').selectedIndex=arguments[0];landscapeChange();return landscapeIntegrity()", q)
        assert report['interiorOpenEdges'] == 0 and report['invalid'] == 0 and report['overSharedEdges'] == 0, report
        results['integrity'].append(report)
    for q in range(3):
        results['profiles'].append(js("""
            $('#lsQuality').selectedIndex=arguments[0];const t=performance.now();landscapeChange();
            return Object.assign({},landscape.stats,{totalMs:performance.now()-t})""", q))
    js("$('#lsQuality').selectedIndex=1;landscapeChange()")
    shots = [('abbey', 0, 0, False), ('valley', 1, 0, False), ('road', 2, 0, False), ('entrance', 3, 0, False),
             ('forest', 5, 0, False), ('mountains', 6, 0, False), ('dawn', 0, 3, False), ('vespers', 7, 1, False),
             ('night', 0, 2, False), ('snow-fog', 0, 0, True)]
    for name, preset, hour, snow in shots:
        js("$('#lsHour').selectedIndex=arguments[1];$('#lsSnow').checked=arguments[2];landscapeChange();landscapeView(arguments[0])", preset, hour, snow)
        time.sleep(1.5)
        driver.save_screenshot(str(out / f'firefox-{name}.png'))
    # Lit windows appear only at vespers, night and dawn; snow whitens some roof triangles only when enabled.
    probe = """$('#lsHour').selectedIndex=arguments[0];$('#lsSnow').checked=arguments[1];landscapeChange();
        const lit=tris.filter(t=>['dea05c','ffc46b','c4965c'].includes(t[1])).length;
        const pale=tris.filter(t=>/roof/i.test(t[0])&&(parseInt(t[1],16)>>16)>0xb0&&(parseInt(t[1],16)&255)>0xb0).length;
        return [lit,pale]"""
    morning, night, snowy = js(probe, 0, False), js(probe, 2, False), js(probe, 0, True)
    assert morning[0] == 0 and night[0] > 0, (morning, night)
    assert snowy[1] > morning[1], (morning, snowy)
    results['windowsAndRoofSnow'] = {'morning': morning, 'night': night, 'snowy': snowy}
    js("$('#lsHour').selectedIndex=0;$('#lsSnow').checked=false;landscapeChange();landscapeWalk()")
    time.sleep(1.5)
    assert js('return !!landscape.outdoor'), 'outdoor walk did not start'
    driver.save_screenshot(str(out / 'firefox-first-person.png'))
    moved = js("""
        const F=landscapeField(),p=F.road[32];landscape.outdoor={x:p[0],y:p[1]};const b={...landscape.outdoor};
        landscapeMove(.3,.3);const d=Math.hypot(b.x-landscape.outdoor.x,b.y-landscape.outdoor.y);
        landscapeEnter();return [d,tour.node===routing.start,landscape.outdoor===null]""")
    assert moved[0] > 0 and moved[1] and moved[2], moved
    for place in ('church', 'cloister', 'hall', 'kitchen', 'script', 'library'):
        assert js("tourJump(arguments[0]);return tour.mesh.length>0", place), place
    js("$('#tour').close();landscapeHide()")
    assert js('return JSON.stringify(routing)') == graph, 'routing graph changed'
    assert not js('return landscapeActive()')
    js('landscapeOpen()')
    results['canvasFramesMs'] = js(
        "const m=[];for(let i=0;i<5;i++){a+=.01;const t=performance.now();draw();m.push(performance.now()-t)}return m")
    (out / 'firefox-metrics.json').write_text(json.dumps(results, indent=2))
    print(json.dumps(results, indent=2))
finally:
    driver.quit()
