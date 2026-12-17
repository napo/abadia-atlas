"""Language test in the system Firefox (geckodriver + selenium, dev-only dependencies).

Usage: python3 tests/i18n-firefox.py [--harvest]
Walks the application through its views and panels in Italian, collecting every visible text and
accessible label (main page and frames). Then switches to English and checks that
  * every collected Italian text has an English entry (or is a name/number that needs none),
  * switching back restores the Italian text exactly.
--harvest only writes work/i18n/corpus.json and work/i18n/missing.json (the to-do list).
"""
import json, sys, time
from pathlib import Path
from selenium import webdriver
from selenium.webdriver.firefox.options import Options
from selenium.webdriver.firefox.service import Service

root = Path(__file__).resolve().parent.parent
out = root / 'work/i18n'
out.mkdir(parents=True, exist_ok=True)
opts = Options(); opts.add_argument('-headless')
driver = webdriver.Firefox(options=opts, service=Service('/snap/bin/geckodriver'))
driver.set_window_size(1400, 1000); driver.set_script_timeout(120)

def js(code, *args):
    body = 'const arguments_=' + json.dumps(list(args)) + ';' + code.replace('arguments[', 'arguments_[')
    wrapped = "try{document.documentElement.setAttribute('data-r',JSON.stringify((()=>{" + body + "})()??null))}catch(e){document.documentElement.setAttribute('data-r',JSON.stringify({__error:String(e)}))}"
    driver.execute_script("document.documentElement.removeAttribute('data-r');const s=document.createElement('script');s.textContent=arguments[0];document.head.appendChild(s)", wrapped)
    raw = driver.execute_script("return document.documentElement.getAttribute('data-r')")
    value = json.loads(raw) if raw is not None else None
    if isinstance(value, dict) and '__error' in value:
        raise RuntimeError(value['__error'])
    return value

COLLECT = """
const found=new Set(),attrs=['title','aria-label','placeholder','alt','aria-description'];
const docs=[document];for(const f of document.querySelectorAll('iframe')){try{if(f.contentDocument?.documentElement)docs.push(f.contentDocument)}catch(e){}}
for(const d of docs){
 const w=d.createTreeWalker(d.documentElement,5);
 for(let n=w.nextNode();n;n=w.nextNode()){
  if(n.nodeType===3){
   let skip=false;for(let e=n.parentNode;e&&e.nodeType===1;e=e.parentNode)if(['SCRIPT','STYLE','TEXTAREA'].includes(e.tagName)||e.getAttribute('translate')==='no')skip=true;
   if(!skip){const s=n.nodeValue.replace(/\\s+/g,' ').trim();if(s)found.add(s)}
  }else{
   let skip=false;for(let e=n;e&&e.nodeType===1;e=e.parentNode)if(['SCRIPT','STYLE','TEXTAREA'].includes(e.tagName)||e.getAttribute('translate')==='no')skip=true;
   if(!skip)for(const a of attrs){const v=n.getAttribute(a);if(v){const s=v.replace(/\\s+/g,' ').trim();if(s)found.add(s)}}
  }
 }
}
return [...found]"""

corpus = set()
def harvest():
    corpus.update(js(COLLECT))

OPEN_ALL = "for(const d of document.querySelectorAll('details'))d.open=true;for(const f of document.querySelectorAll('iframe')){try{for(const d of f.contentDocument.querySelectorAll('details'))d.open=true}catch(e){}};return 1"
try:
    driver.get((root / 'docs/offline.html').as_uri())
    for _ in range(100):
        if js("return typeof view!=='undefined'&&view===4"): break
        time.sleep(.2)
    js("setLanguage('it')")
    steps = [
        "workspace(false)", "workspace(true)", "mode(0)", "mode(5)", "mode(1)", "mode(3)", "mode(2)", "mode(4)",
        "workspace(false)",
    ]
    for lab in (False, True):
        js("workspace(arguments[0])", lab)
        for m in (4, 0, 5, 1, 3, 2):
            if m == 2 and not lab: continue
            js("mode(arguments[0])", m); time.sleep(.6); js(OPEN_ALL); harvest()
    js("workspace(true);mode(4)")
    # Every extent of the 3D model (floors, sections, exterior, landscape…).
    n = js("return $('#extent').options.length")
    for i in range(n):
        try:
            js("$('#extent').selectedIndex=arguments[0];$('#extent').dispatchEvent(new Event('change'))", i)
            time.sleep(.5); js(OPEN_ALL); harvest()
        except Exception as e:
            print('extent', i, 'skipped:', str(e)[:80])
        for dlg in ("#libStudy", "#engDialog", "#routeDialog"):
            pass
    js("workspace(false);mode(4);$('#extent').selectedIndex=0;$('#extent').dispatchEvent(new Event('change'))")
    for call in ("$('#engDialog').showModal()", "$('#engDialog').close()", "panel(true)", "panel(false)",
                 "$('#libStudy').showModal()", "mazeMode(true)", "$('#libStudy').close()",
                 "cmpOpen(0)", "libSelect(7)", "libKind('Cieca')", "libKind('Eptagono')", "libKind('Esterno')", "libKind('Pozzo')", "cmpTab(1)", "cmpTab(2)", "$('#libStudy').close()",
                 "landscapeOpen()", "tourOpen()", "tourClose?.()"):
        try:
            js(call); time.sleep(.5); js(OPEN_ALL); harvest()
        except Exception as e:
            print('call', call, 'skipped:', str(e)[:80])
    for hour in range(4):
        try:
            js("tourOpen();$('#lsHour')&&($('#lsHour').selectedIndex=arguments[0])", hour); time.sleep(.3); harvest()
        except Exception as e:
            pass
    # States that produce their own text: routes, visit stops, labyrinth, rooms, doors, hours.
    deep = ["workspace(false);journeyGo('sections');goExtent(0)", "workspace(true)", "registry.all=true;registryApply()", "registry.all=false;registryApply();workspace(false)",
            "journeyGo('outside')", "journeyGo('sections')", "journeyGo('maps')", "journeyGo('rooms')", "workspace(false)", "mode(4)",
            "welcomeOpen()", "welcomeStep(1)", "welcomeStep(1)", "$('#welcome').close()", "aboutOpen()", "$('#aboutDialog').close()",
            "workspace(false);mode(4);journey('2-164')", "workspace(true);mode(4)", "clearRoute?.()",
            "mazeShow(100)", "mazeShow(114)", "mazeShow(115)", "$('#libStudy').showModal();mazeMode(false)",
            "$('#libStudy').close()", "changeDoors(31)", "changeDoors(0)", "changeAge(0)", "changeAge(1)",
            "setMeals(false);setChurch(false)", "setMeals(true);setChurch(true)", "setLiterary(true)", "setLiterary(false)",
            "workspace(false);mode(1);jumpRoom(23)", "jumpRoom(114)", "jumpRoom(100)", "mode(3)", "mode(5)", "mode(0)",
            "workspace(true);mode(2)", "mode(1)", "mode(3)", "mode(4)"]
    for place in ('start', 'outdoor', 'church', 'cloister', 'hall', 'kitchen', 'script', 'library', 'folio', 'gallery'):
        deep.append("workspace(false);mode(4);tourOpen();tourJump('" + place + "')")
    for hour in range(4):
        deep.append("$('#hour')&&($('#hour').selectedIndex=" + str(hour) + ");tourPaint?.()")
    for call in deep:
        try:
            js(call); time.sleep(.45); js(OPEN_ALL); harvest()
        except Exception as e:
            print('deep', call[:50], 'skipped:', str(e)[:70])
    # Engine states: the probe report, Three.js (classic and medieval) and the fallback messages.
    for call, wait in (("$('#engProfile').selectedIndex=0;$('#engDialog').showModal();benchEngine()", 7), ("selectEngine(true)", 1.5),
                       ("$('#engDialog').showModal();$('#engProfile').selectedIndex=1;benchEngine()", 8), ("selectEngine(true)", 1.5),
                       ("tourOpen()", 1.5), ("tourClose?.()", .5), ("selectEngine(false)", 1)):
        try:
            js(call); time.sleep(wait); js(OPEN_ALL); harvest()
        except Exception as e:
            print('engine', call[:40], 'skipped:', str(e)[:70])
    corpus_list = sorted(corpus)
    (out / 'corpus.json').write_text(json.dumps(corpus_list, ensure_ascii=False, indent=1))
    # Which Italian texts have no English entry?
    missing = js("return [...new Set(arguments[0].flatMap(i18nGaps))].sort()", corpus_list)
    (out / 'missing.json').write_text(json.dumps(missing, ensure_ascii=False, indent=1))
    print('collected', len(corpus_list), 'texts;', len(missing), 'without English')
    if '--harvest' not in sys.argv:
        # Round trip on the live page.
        before = js(COLLECT)
        js("setLanguage('en')"); time.sleep(.8)
        english = js(COLLECT)
        js("setLanguage('it')"); time.sleep(.8)
        after = js(COLLECT)
        assert sorted(before) == sorted(after), 'switching back to Italian did not restore the page'
        assert english != before, 'English changed nothing'
        assert not missing, str(len(missing)) + ' texts have no English entry (see work/i18n/missing.json)'
        print('i18n ok:', len(before), 'texts on the live page')
finally:
    driver.quit()
