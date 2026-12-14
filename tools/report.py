"""Generate an offline, sortable comparison for the calibrated prototype families."""
import csv,html
from pathlib import Path
P=Path
labels={r['tipo']:r['interpretazione'] for r in csv.DictReader(open('docs/Tipi.csv'))}
def percent(v):
    return '—' if v=='' else f'{float(v):.1%}'
table=[]
for r in csv.DictReader(open('docs/Geometry.csv')):
    t=r['type'];a,b=r['test_baseline'],r['test_iou']
    diff=float(b)-float(a) if b else None
    status='unverified' if diff is None else 'gain' if diff>0 else 'loss'
    delta='—' if diff is None else f'{diff*100:+.1f}'
    scales=' / '.join(r[x] for x in ('sx','sy','sz'))
    table.append(f"""<tr class="{status}"><td>{t}</td><td>{html.escape(labels[t])}</td><td>{r['train']}</td><td>{r['test']}</td><td>{percent(a)}</td><td>{percent(b)}</td><td>{delta}</td><td>{scales}</td><td>{'sì' if r['swap']=='1' else 'no'}</td></tr>""")
P('docs/Geometry.html').write_text("""<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Abadía Atlas · Calibrazione</title>
<style>body{font:15px system-ui;color:#153538;background:#faf9f2;margin:3%}h1{font:34px Georgia}table{width:100%;border-collapse:collapse;white-space:nowrap}td,th{padding:10px;text-align:right;border-bottom:1px solid #d6ddd9}td:nth-child(2){text-align:left}th{position:sticky;top:0;background:#14373c;color:white;cursor:pointer}tr:hover{background:#e2eee8}.loss td:nth-child(7){color:#ad350e}.gain td:nth-child(7){color:#006550}.unverified{color:#736d63}button,input,select{padding:10px;border:1px solid #809b98;border-radius:4px}div{overflow:auto;max-height:65vh;margin-top:12px}p{max-width:85ch;line-height:1.55}</style>
<h1>Abadía Atlas · 82 tipi di blocchi</h1>
<p>Confronto sulle schermate escluse dalla stima per ciascun tipo. L’IoU misura la sovrapposizione delle sagome viste dalla telecamera. Un valore alto non garantisce una profondità corretta. Δ indica la variazione in punti percentuali.</p>
<p>I sei tipi con una sola schermata hanno un trattino nelle colonne di verifica. Per ordinare la tabella, seleziona l’intestazione.</p>
<input placeholder="Tipo o descrizione" aria-label="Cerca" oninput="filterRows()">
<select onchange="filterRows()"><option value="">Tutti</option><option value="gain">Migliorano</option><option value="loss">Peggiorano</option><option value="unverified">Senza verifica</option></select>
<div><table><thead><tr><th>Tipo</th><th>Interpretazione</th><th>N stima</th><th>N verifica</th><th>IoU iniziale</th><th>IoU calibrata</th><th>Δ pp</th><th>Scala X / Y / Z</th><th>Assi scambiati</th></tr></thead><tbody>"""+''.join(table)+"""</tbody></table></div>
<script>const body=document.querySelector('tbody'),rows=[...body.rows];let dir=1;
function filterRows(){const q=document.querySelector('input').value.toLowerCase(),s=document.querySelector('select').value;for(const r of rows)r.hidden=!(r.cells[0].textContent+' '+r.cells[1].textContent).toLowerCase().includes(q)||!!s&&s!==r.className}
document.querySelectorAll('th').forEach((el,i)=>el.onclick=()=>{dir=-dir;rows.sort((a,b)=>{let x=a.cells[i].textContent,y=b.cells[i].textContent;if(x==='—'||y==='—')return (x==='—')-(y==='—');return dir*([1,7,8].includes(i)?x.localeCompare(y):parseFloat(x)-parseFloat(y))});body.append(...rows)})</script></html>""")
