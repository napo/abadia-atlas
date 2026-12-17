"""Control groups in the real page (system Firefox): no orphan controls, Explore is a subset of the Laboratory
at every stage, expert groups stay out of Explore, and the stage card bridges the two workspaces.
Usage: python3 tests/registry-firefox.py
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

# Controls of the side panel that are on screen (open <details> only), keyed by id or tag+text.
VISIBLE = """
const out=[];
for(const e of document.querySelectorAll('aside button,aside input,aside select,aside summary')){
 if(!e.getClientRects().length)continue;
 let hidden=false;
 for(let p=e.parentElement;p&&p.tagName!=='ASIDE';p=p.parentElement)if(p.tagName==='DETAILS'&&!p.open&&!(p===e.parentElement&&e.tagName==='SUMMARY'))hidden=true;
 if(hidden)continue;
 out.push({key:e.id?'#'+e.id:e.tagName+':'+(e.textContent||e.getAttribute('aria-label')||e.type||'').replace(/\\s+/g,' ').trim().slice(0,40),group:e.closest('[data-group]')?.dataset.group||null,link:!!e.closest('.exploreOnly')})
}
return out"""
OPEN = "for(const d of document.querySelectorAll('aside details'))d.open=true;return 1"
ORPHANS = "return [...document.querySelectorAll('aside button,aside input,aside select,aside summary,aside textarea')].filter(e=>!e.closest('[data-group],dialog')).map(e=>e.tagName+(e.id?'#'+e.id:'')+':'+(e.textContent||'').trim().slice(0,30))"

report = {}
try:
    driver.get((root / 'docs/offline.html').as_uri())
    for _ in range(100):
        if js("return typeof view!=='undefined'&&view===4"): break
        time.sleep(.2)
    orphans = js(ORPHANS)
    assert not orphans, 'controls outside any registered group: ' + str(orphans[:10])
    for stage, setup in (('outside', ''), ('sections', ''), ('sections', 'goExtent(0)'), ('maps', ''), ('rooms', '')):
        js("workspace(false);journeyGo('" + stage + "');" + setup); time.sleep(2.2); js(OPEN)
        explore = js(VISIBLE)
        js("workspace(true)"); time.sleep(.8); js(OPEN)
        lab = js(VISIBLE)
        assert not js(ORPHANS), 'orphans appeared at ' + stage
        ekeys, lkeys = {c['key'] for c in explore}, {c['key'] for c in lab}
        # The path buttons and the Explore-only bridge are not part of the side panel; links to the Laboratory are exempt.
        missing = sorted(k for k in ekeys - lkeys if not any(c['key'] == k and (c['link'] or c['group'] in ('roomHelp',)) for c in explore))
        assert not missing, stage + ': in Explore but not in the Laboratory: ' + str(missing[:8])
        expert = [c for c in explore if c['group'] in ('openings', 'bays', 'geometry', 'download', 'method', 'labguide', 'inspect')]
        assert not expert, stage + ': expert groups in Explore: ' + str(expert[:5])
        name = stage + ('/interni' if setup else '')
        report[name] = {'explore': len(explore), 'lab': len(lab), 'groups': sorted({c['group'] for c in explore})}
        # All tools: widens the Laboratory to every group.
        js("registry.all=true;registryApply()"); time.sleep(.3); js(OPEN)
        report[name]['labAll'] = len(js(VISIBLE)); js("registry.all=false;registryApply()")
    # The stage card bridges the two workspaces.
    js("workspace(false);journeyGo('sections')"); time.sleep(1.5)
    assert js("return getComputedStyle($('#stageCard .bridge button.exploreOnly')).display!=='none'")
    js("$('#stageCard .bridge button.exploreOnly').click()"); time.sleep(.6)
    assert js("return inLab===true&&journeyCurrent()==='sections'")
    assert js("return getComputedStyle($('#stageCard .bridge button.labOnly')).display!=='none'")
    js("$('#stageCard .bridge button.labOnly').click()"); time.sleep(.6)
    assert js("return inLab===false")
    print(json.dumps(report))
    Path(root / 'work/registry-firefox.json').write_text(json.dumps(report, indent=1))
    print('registry ok')
finally:
    driver.quit()
