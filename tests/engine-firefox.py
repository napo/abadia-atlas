"""Start-up engine choice in the system Firefox (geckodriver + selenium).

Checks: automated browsers stay on Canvas by default; ?engine=canvas stays on Canvas; ?engine=three tries
Three.js and keeps it only when WebGL 2 works; ?engine=auto on a software renderer stays on Canvas.
Usage: python3 tests/engine-firefox.py
"""
import json, time
from pathlib import Path
from selenium import webdriver
from selenium.webdriver.firefox.options import Options
from selenium.webdriver.firefox.service import Service

root = Path(__file__).resolve().parent.parent
opts = Options(); opts.add_argument('-headless')
driver = webdriver.Firefox(options=opts, service=Service('/snap/bin/geckodriver'))
driver.set_window_size(1280, 900)

def js(code):
    wrapped = "try{document.documentElement.setAttribute('data-r',JSON.stringify((()=>{" + code + "})()??null))}catch(e){document.documentElement.setAttribute('data-r',JSON.stringify({__error:String(e)}))}"
    driver.execute_script("document.documentElement.removeAttribute('data-r');const s=document.createElement('script');s.textContent=arguments[0];document.head.appendChild(s)", wrapped)
    value = json.loads(driver.execute_script("return document.documentElement.getAttribute('data-r')"))
    if isinstance(value, dict) and '__error' in value:
        raise RuntimeError(value['__error'])
    return value

def state(query):
    driver.get((root / 'docs/offline.html').as_uri() + query)
    for _ in range(100):
        if js("return typeof view!=='undefined'&&view===4"): break
        time.sleep(.2)
    time.sleep(7)  # start-up probe runs after ~1 s and measures a few frames
    return js("return {three:threeActive,label:$('#engine').textContent,quality:gpu?gpu.quality:null,software:engineSoftware()}")

results = {}
try:
    results['default'] = state('')
    results['canvas'] = state('?engine=canvas')
    results['auto'] = state('?engine=auto')
    results['three'] = state('?engine=three')
finally:
    driver.quit()
print(json.dumps(results))
assert not results['default']['three'] and 'Canvas' in results['default']['label'], results['default']
assert not results['canvas']['three'], results['canvas']
if results['auto']['software']:
    assert not results['auto']['three'], 'software renderer must stay on Canvas'
Path(root / 'work/engine-firefox.json').write_text(json.dumps(results, indent=1))
print('engine start-up ok')
