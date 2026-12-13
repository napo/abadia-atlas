from math import sin,cos,pi
T=[]
def quad(a,b,c,d,col):
 T.extend([[layer,col,a,b,c],[layer,col,a,c,d]])
def prism(bottom,top,col):
 for i in range(len(top)):
  quad(bottom[i-1],bottom[i],top[i],top[i-1],col)
 for i in range(2,len(top)):
  T.extend([[layer,col,top[0],top[i-1],top[i]],[layer,col,bottom[0],bottom[i],bottom[i-1]]])
def box(x,y,X,Y,z,Z,col):
 prism(*[[(x,y,h),(X,y,h),(X,Y,h),(x,Y,h)] for h in [z,Z]],col)
def pillar(x,y,z,H):
 for l,u,b,t,col in [(0,.25,.72,.72,'bd9565'),(.25,.5,.61,.45,'f0d7a8'),(.5,H-.65,.4,.34,'ffe9ba'),(H-.65,H-.5,.45,.45,'ad7746'),(H-.5,H-.15,.42,.67,'ecd197'),(H-.15,H,.72,.72,'f6d8a2')]:
  prism(*[[(x+rad*cos(i*pi/8),y+rad*sin(i*pi/8),z+h) for i in range(16)] for rad,h in [(b,l),(t,u)]],col)
layer=0
for y in range(128,176):
 for x in range(128,144):
  z=0
  if y<132 and not 134<=x<138:continue
  if y<143:z=1.2 if y<136 or 131<=x<=140 else .6 if x in (130,141) else 0
  if y==143:z=.6
  if 142<=y<150 or 160<=y<164:
   if not 132<=x<140:continue
  box(x,y,x+1,y+1,-1,z,(['d3a66d','eed5a6'] if z else ['79b5ac','70aaa3'])[(x+y)%2])
layer=1
for x in [131.5,140.5]:
 for y in [171.5,173.5]:pillar(x,y,0,3.8)
layer=2
for x in [129,143]:
 for y in [151,153,155,157,159]:pillar(x,y,0,5)
layer=3
def wall(x,y,X,Y,h,z=0):
 box(x,y,X,Y,-1,z+h,'be7249');box(x-.08,y-.08,X+.08,Y+.08,z+h,z+h+.22,'efd3a1')
for a,b in [(128,132),(140,144)]:
 wall(a,160,b,164,5.6);wall(a,142,b,150,1.35);wall(a,135,b,135.6,1,1.2)
for x in [128,143.5]:
 wall(x,164,x+.5,176,1.15);wall(x,150,x+.5,160,1.1)
for a,b in [(128,134),(138,144)]:wall(a,128,b,132,7,1.2)
for x in [133.5,138.5]:
 for y in [131,133.5]:pillar(x,y,1.2,4.4)
for i in range(17):
 a=i*pi/17+.007;b=(i+1)*pi/17-.007
 prism(*[[(136+rad*cos(t),y,5.6+rad*sin(t)) for rad,t in [(2.1,a),(3,a),(3,b),(2.1,b)]] for y in [134,130.5]],['f6d7a4','e7bd87'][i%2])
layer=4
for i in range(6):box(132,176+i,140,177+i,-3.3,-.48*(i+1),'dcbd89')
