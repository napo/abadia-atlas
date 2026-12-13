"""Collect reference metadata through the public viewer UI. No PNG files saved."""
import argparse,csv,hashlib,io
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
root=Path(__file__).resolve().parents[1]
ap=argparse.ArgumentParser()
ap.add_argument('rooms',type=int,nargs='*',default=[23,22,21])
ap.add_argument('--all',action='store_true')
ap.add_argument('--png-dir',type=Path,help='Optional directory of user-supplied abadia_room_N.png files')
args=ap.parse_args()
def fingerprint(data):
    im=Image.open(io.BytesIO(data)).convert('RGB')
    return im.size,hashlib.sha256(im.tobytes()).hexdigest()
rows=list(csv.DictReader((root/'docs/Schermate.csv').open()))
with sync_playwright() as pw,open('reference.csv','w',newline='') as stream:
    writer=csv.writer(stream);writer.writerow(['room','url','size','rgb_sha256','matches_local_png'])
    browser=pw.chromium.launch()
    page=browser.new_page(viewport={'width':1364,'height':940},device_scale_factor=1)
    for r in rows:
        n=int(r['room'])
        if r['viewer']!='1' or not(args.all or n in args.rooms):continue
        url=f"https://visor.abadiadelcrimenextensum.com/#room={n}&floor={r['floor']}&tileset=0&map=0"
        page.goto('about:blank');page.goto(url)
        page.wait_for_function("n=>document.body.innerText.includes('Habitación: '+n+' —')",arg=n,timeout=12000)
        page.wait_for_timeout(500)
        dims,digest=fingerprint(page.locator('#room-canvas').screenshot())
        path=args.png_dir/f'abadia_room_{n}.png' if args.png_dir else None
        match=fingerprint(path.read_bytes())==(dims,digest) if path and path.exists() else ''
        writer.writerow([n,url,dims,digest,match]);stream.flush()
    browser.close()
