"""Review measured drawing-cell coverage with a browser, without CPC assets."""
from pathlib import Path
import json,csv,html
root=Path(__file__).resolve().parents[1]
graph=json.loads((root/'work/graph.json').read_text())
tr={}
for line in (root/'work/trace').read_text().splitlines():
    key,*args=line.split()
    if key=='R':seq=tr[int(args[0])]=[]
    elif key=='B':seq.append([])
    else:seq[-1].append(tuple(map(int,line.split())))
cards=[]
for r in csv.DictReader((root/'docs/Tipi.csv').open()):
    n=int(r['esempio']);o=int(r['ordine'])-1
    t,x,y,p,q,h=graph[n][o]
    assert int(r['tipo'])==t
    pts=set((i,j) for i,j,z in tr[n][o])
    X,Y=zip(*pts)
    f=r['piani'].split('/')[0] if n<63 else '1' if n<100 else '2'
    url=f'https://visor.abadiadelcrimenextensum.com/#room={n}&amp;floor={f}&amp;tileset=0&amp;map=0'
    cells=''.join(f'<rect x="{a}" y="{b}" width=".95" height=".95" fill="#56958e"/>' for a,b in sorted(pts))
    cards.append(f"""<article><b>{t} · {html.escape(r['interpretazione'])}</b>
    <svg viewBox="{min(X)-1} {min(Y)-1} {max(X)-min(X)+3} {max(Y)-min(Y)+3}">{cells}</svg>
    <a href="{url}" target="_blank">Schermata {n}</a> · Elementos {o} → {o+1}<br> P1 {p} · P2 {q} · Confidenza {r['confidenza']}</article>""")
(root/'docs/review.html').write_text("""<!doctype html><meta charset=utf-8><title>Abadía Atlas | Verifica</title>
<style>body{background:#102831;color:#f5eede;font:16px system-ui;margin:4%}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(245px,1fr));gap:16px}article{padding:16px;background:#193945;border-radius:10px}svg{display:block;width:100%;height:130px}a{color:#ffcb86}</style>
<h1>Verifica degli 82 tipi</h1><p>Apri la schermata CPC e sposta il cursore Elementos fra i due valori. Confronta la variazione con le celle occupate, incluse quelle fuori schermo. Per il primo elemento usa 1 se il cursore non scende a 0.</p>
<p>Confidenza sulla forma · A alta · M media · B bassa. Un esempio per tipo, al 75° percentile ordinato per numero di disegni.</p><main>"""+''.join(cards)+'</main>')
