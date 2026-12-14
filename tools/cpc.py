"""Read the pinned CPC disk's screen index and expand its block descriptions.

The disk stays local. The decoder only produces numerical observations used by
Atlas. Coordinates are kept before viewport clipping, including negative rows.
"""
from pathlib import Path

def read_banks(disk):
    # Extended DSK track sizes in units of 256 bytes. Each payload has 15 sectors.
    def bank(start, count):
        data=bytearray()
        for track in range(start,start+count):
            offset=512+256*sum(disk[52:52+track])
            data.extend(disk[offset:offset+3840])
        return data
    first=bank(1,17)
    m=bytearray(131072)
    m[256:16384]=first[49152:][::-1]
    m[0x1c000:]=first[32768:49152][::-1]
    m[0x18000:0x1c000]=bank(18,5)[:16384][::-1]
    return m,first[0x4000:0x8000][::-1]

def screen_index(m):
    # Floor zero uses the full stride. The upper floors share each 16-byte row.
    rows=[[0]*16 for _ in range(45)]
    for y in range(1,11):
        addr=0x2255+16*y
        rows[y]=list(m[addr:addr+16])
    for floor in (1,2):
        for y in range(2,7):
            addr=0x2305+(y-2)*16+8*(floor-1)
            rows[15*floor+y][:8]=m[addr:addr+8]
    return rows

def expand(m,block):
    kind,x,y,u,v,height=block
    def word(i):return m[i]+256*m[i+1]
    pen=[];saved=[];loops=[];calls=[]
    pc=word(0x156d+kind*2)
    slots={0x6d:u,0x6e:v,0x6f:255 if height is None else height}
    direction=1
    def enter(i,palette=True):
        if palette:
            addr=word(i)
            slots.update(enumerate(m[addr:addr+12],0x61))
        if height is None:slots[112]=slots[113]=0
        else:
            slots[112]=x+y+height//2-15
            slots[113]=16-x+y+height//2
        return i+2
    def byte():
        nonlocal pc
        pc+=1
        return m[pc-1]
    def register(t):
        return t^int(direction<0 and t>=112)
    def value():
        t=byte()
        if t==130:return byte()
        if t<96:return t
        return slots[register(t)]
    def expression():
        n=value()
        while m[pc]<200:
            if m[pc]==132:
                byte();n=-n
            else:n+=value()
        return n
    pc=enter(pc)
    for _ in range(20000):
        op=byte()
        if op==255:
            if not calls:return pen
            pc,x,y,direction,old=calls.pop()
            slots.update(old)
        elif op in (254,253):
            count=slots[109 if op==254 else 110]
            if count>0:loops.append([pc,count])
            else:
                depth=1
                while depth:
                    k=byte()
                    if k==130:byte()
                    elif k in (253,254):depth+=1
                    elif k==250:depth-=1
        elif op==250:
            loops[-1][1]-=1
            if loops[-1][1]:pc=loops[-1][0]
            else:loops.pop()
        elif op==252:saved.append((x,y))
        elif op==251:x,y=saved.pop()
        elif op in (249,248,235):
            dx,dy={249:(0,-1),248:(direction,0),235:(-1,0)}[op]
            while True:
                tile=value()
                code=m[pc]
                if code<200:byte()
                count=1 if code>=200 or code in (128,129) else value()
                for _ in range(count):
                    pen.append((x,y,tile))
                    if code!=129:x+=dx;y+=dy
                if m[pc]>=200:break
                if code not in (128,129):byte()
        elif op==247:
            key=register(byte());n=expression()
            if key<112 or slots[key]:slots[key]=n if key<112 or 0<=n<100 else 0
        elif op in (246,244):y+=op-245
        elif op in (245,243):x+=direction*(op-244)
        elif op==242:y+=expression()
        elif op==241:x+=expression()
        elif 237<=op<=240:slots[109+(op%2)]+=1 if op>=239 else -1
        elif op in (236,228):
            calls.append((pc+2,x,y,direction,{i:slots[i] for i in range(109,114)}))
            pc=enter(word(pc),op==236)
        elif op==234:pc=word(pc)
        elif 229<=op<=233:direction=-1
        else:raise ValueError((kind,hex(pc-1),hex(op)))
    raise ValueError('Block expansion exceeded its instruction limit')

def write_trace(m,graph,path):
    with Path(path).open("w",newline="\n") as stream:
        for screen,blocks in enumerate(graph):
            print('R',screen,file=stream)
            for block in blocks:
                print('B',block[0],file=stream)
                for pos in expand(m,block):print(*pos,file=stream)
