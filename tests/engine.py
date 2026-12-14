"""Enumerate the flat and one-tick ramp templates, then test all combinations."""
from itertools import product
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from tools.routes import admissible
allowed=set()
for h in range(14):
    allowed.add((h,)*4)
    if h<13:
        for pattern in ((0,1,0,1),(1,0,1,0),(0,0,1,1),(1,1,0,0)):
            allowed.add(tuple(h+i for i in pattern))
for case in product(range(16),repeat=4):
    assert admissible(*case)==(case in allowed),case
print('65536 footprint cases passed, including unavailable heights')
