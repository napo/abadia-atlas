"""Guided Explore path in the system Firefox: each stage opens its view, the card and sub-choices follow,
the Laboratory keeps the technical tabs, and the scene state is shared between the two workspaces.
Usage: python3 tests/journey-firefox.py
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

def visible(selector):
    return js("const e=$('" + selector + "');return !!e&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().height>0")

try:
    driver.get((root / 'docs/offline.html').as_uri())
    for _ in range(100):
        if js("return typeof view!=='undefined'&&view===4"): break
        time.sleep(.2)
    # Automated browsers do not auto-open the landscape: the model starts as before.
    assert js("return journeyCurrent()") == 'sections'
    expected = {'outside': ('landscape', 4), 'sections': ('united', 4), 'maps': ('map', 0), 'rooms': ('rooms', 1)}
    for key, (_, view) in expected.items():
        js("journeyGo('" + key + "')"); time.sleep(1.8)
        state = js("return {stage:journeyCurrent(),view:view,card:$('#stageCard h3').textContent,pressed:[...$('#journey').children].filter(b=>b.getAttribute('aria-current')==='true').map(b=>b.dataset.stage)}")
        assert state['stage'] == key and state['view'] == view and state['pressed'] == [key] and state['card'], (key, state)
    assert js("return landscapeActive()") is False
    js("journeyGo('outside')"); time.sleep(2.5)
    assert js("return landscapeActive()") is True
    assert js("return $('#journeySub').children.length") == 8
    assert visible('#journey') and not visible('nav'), 'Explore shows the path, not the technical tabs'
    # Maps: the sub-choice switches between the map and the spaces view.
    js("journeyGo('maps');[...$('#journeySub').children][1].click()"); time.sleep(1.2)
    assert js("return view") == 5 and js("return journeyCurrent()") == 'maps'
    # Laboratory: technical tabs return, the path is hidden, the scene and view are shared.
    js("workspace(true)"); time.sleep(.6)
    assert visible('nav') and not visible('#journey') and js("return view") == 5
    js("workspace(false)"); time.sleep(.6)
    assert visible('#journey') and not visible('nav') and js("return journeyCurrent()") == 'maps'
    # Visit: the first-person view opens and closes with the stage.
    js("journeyGo('visit')"); time.sleep(2)
    assert js("return tour.open") is True and js("return journeyCurrent()") == 'visit'
    js("tourClose()"); time.sleep(.8)
    assert js("return tour.open") is False and js("return journeyCurrent()") == 'maps'
    # Texts follow the language.
    js("setLanguage('en');journeyGo('sections')"); time.sleep(1.5)
    assert js("return $('#journey').textContent").startswith('1Outside'), js("return $('#journey').textContent")
    print('journey ok')
finally:
    driver.quit()
