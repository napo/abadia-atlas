"""Render both roof hypotheses with identical camera, scale and lighting."""
from pathlib import Path
src=Path('scripts/exterior.py').read_text().split('target=Vector((136')[0]
for number in ['1','2']:
    program=src.replace('Exterior','Eco'+number).replace('112,96,10','56,72,16').replace('scale=292','scale=148').replace('-175,310,230','-175,310,265').replace('1440','1080').replace('resolution_y=1080','resolution_y=810')
    exec(program)
