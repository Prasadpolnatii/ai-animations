from math import *
import numpy as np,random
from functools import lru_cache
gold=(.86,.51,.18,1);light=(1,.78,.39,1);bronze=(.49,.24,.09,1);dark=(.19,.094,.042,1);black=(.036,.085,.12,.65);teal=(.02,.29,.31,.55);gem=(.026,.51,.55,.55)
ivory=(.98,.85,.64,0);stone=(.78,.57,.37,0);sand=(.55,.343,.197,0);wood=(.31,.142,.06,0);red=(.42,.053,.033,0)
lamp=(2.4,1.16,.28,2);glow=(3.5,2.4,1.05,2)
def tint(c,f):return (*[a*f for a in c[:3]],c[3])
def rot(a):
 c,s=cos(a),sin(a)
 return np.array([[c,-s,0],[s,c,0],[0,0,1.]])
def mesh(v,cl,p=(0,0,0),a=0):
 v=np.asarray(v,dtype='f').reshape(-1,3,3)
 if a:v=v@rot(a).T
 v=v+p
 normal=np.cross(v[:,1]-v[:,0],v[:,2]-v[:,0])
 normal/=np.maximum(1e-10,np.linalg.norm(normal,axis=1)[:,None])
 b=np.empty((len(v),3,10),'f');b[:,:,:3]=v;b[:,:,3:6]=normal[:,None];b[:,:,6:]=cl
 lst.append(b.reshape(-1,10))
def quad(a,b,c,d):return [a,b,c,c,d,a]
@lru_cache(None)
def cuboid():
 v=np.array([[x,y,z] for z in [-.5,.5] for y in [-.5,.5] for x in [-.5,.5]])
 return v[sum([quad(*f) for f in [(0,2,3,1),(4,5,7,6),(0,1,5,4),(1,3,7,5),(3,2,6,7),(2,0,4,6)]],[])]
def box(x,y,z,w,d,h,c,a=0):mesh(cuboid()*[w,d,h],c,(x,y,z+h/2),a)
def beam(p,q,w,d,c):
 v=np.subtract(q,p);l=np.linalg.norm(v);v/=l
 a=np.cross(v,[0,0,1] if abs(v[2])<.99 else [1,0,0]);a/=np.linalg.norm(a)
 mesh(cuboid()@np.array([a*w,np.cross(v,a)*d,v*l]),c,np.add(p,q)/2)
@lru_cache(None)
def cylshape(n,ratio):
 v=[]
 for i in range(n):
  a,b=tau*i/n,tau*(i+1)/n
  p,q=(cos(a),sin(a),0),(cos(b),sin(b),0)
  u,t=(cos(a)*ratio,sin(a)*ratio,1),(cos(b)*ratio,sin(b)*ratio,1)
  v+=quad(p,q,t,u)+[(0,0,1),u,t,(0,0,0),q,p]
 return np.array(v)
def cyl(x,y,z,r,h,c,n=20,ratio=1):mesh(cylshape(n,ratio)*[r,r,h],c,(x,y,z))
def ring(r,w,z,h,c,n=160,x=0,y=0):
 v=[]
 for i in range(n):
  def q(t,R,H):return R*cos(t),R*sin(t),H
  a,b=tau*i/n,tau*(i+1)/n
  aa,bb,cc,dd=[q(t,R,h) for t,R in [(a,r),(b,r),(b,r-w),(a,r-w)]]
  v+=quad(aa,bb,cc,dd)+quad(q(a,r,0),q(b,r,0),bb,aa)+quad(q(b,r-w,0),q(a,r-w,0),dd,cc)
 mesh(v,c,(x,y,z))
def spoke(a,r,l,w,z,h,c):box(r*cos(a),r*sin(a),z,l,w,h,c,a)
def gear(x,y,r,z,n):
 ring(r,r*.16,z,.095,bronze,n*2,x,y);ring(r*.975,r*.033,z+.095,.018,light,n*2,x,y)
 for i in range(n):
  a=i*tau/n
  box(x+r*cos(a),y+r*sin(a),z,r*3.5/n,r*2.7/n,.092,gold,a)
 for i in range(6):
  a=i*tau/6;box(x+r*.5*cos(a),y+r*.5*sin(a),z,.78*r,.09*r,.075,gold,a)
 for rad,dz,h,c in [(.23,0,.11,gold),(.16,.11,.04,dark),(.095,.15,.06,light)]:cyl(x,y,z+dz,r*rad,h,c)
def stand():
 for r,z,h,c in [(3.94,-.62,.22,bronze),(3.88,-.4,.15,black),(3.95,-.25,.05,gold),(3.84,-.2,.22,dark),(3.82,.02,.04,black)]:
  cyl(0,0,z,r,h,c,160)
 for r,w,z,h,c in [(3.82,.07,.05,.09,gold),(3.715,.018,.05,.08,light),(3.38,.03,.05,.085,light),(3.31,.09,.05,.11,gold),(3.19,.035,.05,.07,bronze),(3.89,.035,-.35,.03,lamp)]:
  ring(r,w,z,h,c)
 for i in range(180):
  a=tau*i/180
  spoke(a,3.54,.24 if i%5==0 else .118,.026,.06,.035,light if i%5==0 else gold)
  spoke(a,3.851,.044,.047,-.2,.2,gold)
  if i%15==0:cyl(3.54*cos(a),3.54*sin(a),.096,.065,.04,gem,10)
 for i in range(12):
  a=i*tau/12;gear(2.75*cos(a),2.75*sin(a),.645,.063,28)
 cyl(0,0,.06,2.69,.21,bronze,128);ring(2.69,.05,.27,.03,light)
 cyl(0,0,.27,2.59,.04,black,128)
def rose():
 for r in [2.50,2.44,2.1,1.92,1.84,1.45,.86]:ring(r,.022,.31,.022,gold)
 for i in range(64):
  a=i*tau/64;spoke(a,2.272,.29,.017 if i%4 else .052,.316,.023,gold)
 for i in range(16):
  a=i*tau/16
  R=[2.53,1.32,1.98,1.32][i%4];p=(R,0,.37);u=(.52,.215,.37);v=(.52,-.215,.37);t=(.37,0,.62)
  mesh([t,p,u],light,(0,0,0),a);mesh([p,t,v],bronze,(0,0,0),a)
  if i%2:spoke(a,1.69,.55,.012,.34,.016,light)
  if i%2: cyl(2.265*cos(a),2.265*sin(a),.36,.064,.05,teal,10)
 for r,z,h,c in [(.61,.35,.16,gold),(.5,.51,.1,dark),(.42,.61,.06,light),(.35,.67,.24,gem),(.21,.91,.04,gold),(.12,.95,.06,glow)]:cyl(0,0,z,r,h,c,32,.6 if c==gem else 1)
@lru_cache(None)
def rock(n):
 t=[]
 def pt(i,j):
  a=tau*i/n;b=pi*(j/6-.5)
  return cos(a)*cos(b),sin(a)*cos(b),sin(b)
 for i in range(n):
  for j in range(6):t+=quad(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1))
 return np.array(t)
def ball(x,y,z,r,s,h,c,n=9):mesh(rock(n)*[r,s,h],c,(x,y,z))
def tree(x,y,z,h,cypress=False):
 cyl(x,y,z,.055*h,.65*h,wood,8,.45)
 if cypress:
  for j in range(3):ball(x,y,z+h*(.46+.195*j),h*(.135-j*.023),h*(.13-j*.021),h*.235,(.083,.23+.025*j,.146,0),8)
 else:
  for i in range(10):
   a=i*2.4;r=random.random()**.6*.33*h
   px=x+r*cos(a);py=y+r*sin(a);pz=z+h*(.91-.77*r/h)
   beam((x,y,z+.32*h),(px,py,pz),.043*h,.04*h,wood)
   ball(px,py,pz,.19*h,.185*h,.169*h,tint((.25,.39,.18,0),random.uniform(.56,1.24)),7)
def arch(x,y,z,r,w,d,c,n=15):
 for i in range(n):
  a,b=pi*(i+.012)/n,pi*(i+.988)/n
  v=[(x+R*cos(t),y+dy,z+R*sin(t)) for dy in [-d/2,d/2] for t,R in [(a,r),(a,r+w),(b,r+w),(b,r)]]
  mesh([v[k] for f in [(0,1,2,3),(4,7,6,5),(0,3,7,4),(1,5,6,2),(2,6,7,3),(0,4,5,1)] for k in quad(*f)],tint(c,random.uniform(.82,1.1)))
def jar(x,y,z,s):
 for r,h,f,zz in [(.18,.14,1.5,0),(.27,.23,.52,.14),(.14,.06,1.06,.37)]:cyl(x,y,z+zz*s,r*s,h*s,(.73,.28,.119,0),12,f)
 cyl(x,y,z+.431*s,.115*s,.01,wood,12)
def house(x,y,z,w,d,h):
 c=tint(stone,random.uniform(.8,1.35))
 box(x,y,z,w,d,h,c)
 for j in [-1,1]:
  box(x,y+j*(d-.051)/2,z+h,w+.03,.075,.12,c)
  box(x+j*(w-.055)/2,y,z+h,.07,d,.12,c)
 for i in range(6):box(x+(.42-.168*i)*w,y-d/2,z+h-.08,.052,.19,.064,wood)
 for j in [-1,1]:
  for k in [-.21,.21]:
   box(x+w*j*.5,y+d*k,z+h*.51,.024,.136,.22,wood)
   box(x+w*j*.51,y+d*k,z+h*.54,.026,.087,.15,lamp)
 box(x-.16*w,y-d/2,z,.239,.052,.505,wood)
 box(x-.16*w,y-d/2-.03,z,.166,.015,.45,lamp)
 box(x+.215*w,y-d/2,z+h*.426,.155,.027,.204,wood)
 box(x+.215*w,y-d/2-.017,z+h*.46,.102,.015,.14,lamp)
 if random.random()<.65:jar(x,y,z+h,.73)
def lantern(x,y,z,s=1):
 for rad,h,zz,c in [(.12,.07,0,gold),(.081,.18,.07,lamp),(.107,.036,.25,gold),(.069,.063,.286,bronze),(.025,.033,.35,light)]:cyl(x,y,z+zz*s,s*rad,h*s,c,8)
def floor():
 cyl(0,0,.31,2.54,.13,sand,96);ring(2.55,.035,.4,.06,gold,120)
 for i in range(-9,10):
  for j in range(-6,7):
   x=(j+(i%2)*.5)*.41;y=i*.251
   if hypot(x,y)<2.34:box(x,y,.426,.402,.244,.027,tint(stone,random.uniform(.81,1.01)))
def village():
 floor()
 for y,z,w in [(.57,.45,2.21),(1.39,.98,1.8)]:
  box(0,y,z,w*1.84,.92,.53,sand)
  for i in range(3):
   for j in range(-5,6):
    box(j*w/5.65,y-.46,z+i*.171,w/5.7,.12,.161,tint(stone,random.uniform(.7,1.06)))
 for x,y,z,w,d,h in [(-1.35,.65,.98,.9,.81,.84),(-.38,.74,.98,.93,.85,1.02),(.7,.64,.98,1.02,.85,.72),(1.55,.62,.98,.62,.77,.73),(-.55,1.43,1.51,1.02,.79,.88),(.44,1.41,1.51,.85,.79,.74),(-1.46,-.48,.45,.87,1,.91),(1.48,-.47,.45,.86,1.02,.87)]:house(x,y,z,w,d,h)
 for i in range(7):box(.57,-.68+i*.12,.453,.57,.13,.075*(i+1),ivory)
 for x,y,z,h in [(-1.99,.4,.46,1.72),(-1.25,1.49,1.51,1.19),(1.28,1.38,1.51,1.48),(-1.73,-1.29,.45,.99),(1.69,-1.27,.45,1.13),(-.05,1.94,.45,2.63),(2.13,0,.45,1.87)]:
  tree(x,y,z,h,y>0)
 ring(.34,.08,.45,.33,stone,20,-.34,-1.13)
 cyl(-.34,-1.13,.696,.29,.02,teal)
 for i in [-1,1]:box(-.34+.305*i,-1.13,.76,.052,.06,.56,wood)
 box(-.34,-1.13,1.29,.82,.065,.075,wood)
 for x,y in [(-.86,-1.24),(.19,-1.2),(-.84,-1.51),(.94,-.76),(-.82,-.33)]:jar(x,y,.46,.65)
 for x,y in [(-1.13,-1.22),(.94,-1.26),(-.81,-.12),(.31,-.74)]:lantern(x,y,.46,.74)
def bethlehem():
 floor()
 for j in [-1,1]:
  x=j*1.43
  for i in range(8):
   for k in range(3):
    box(x,.16+k*.48+(i%2)*.043,.45+i*.197,.406,.467,.19,tint(stone,random.uniform(.63,1.13)))
  box(x,.61,2.01,.52,1.68,.105,ivory)
  box(x,.61,.46,.54,1.7,.17,stone)
  tree(x*1.38,.66,.45,1.68,j<0)
  jar(x,-.44,.46,1.2);jar(x*1.2,-.63,.46,.8)
  lantern(j*.994,-.965,.46,1.2)
  lantern(j*1.32,1.29,.63)
  box(j*.783,1.37,.45,.19,.21,1.11,stone)
  box(j*.783,1.37,1.52,.25,.27,.09,ivory)
  for i in range(12):
   beam((j*.75,-.47,.47),(j*random.uniform(.68,1.2),random.uniform(-.4,.3),random.uniform(.74,1.07)),.03,.024,gold)
 arch(0,.18,2.114,1.204,.463,.69,stone,21)
 arch(0,-.176,2.114,1.192,.074,.055,light,29)
 arch(0,1.37,1.61,.69,.196,.23,stone)
 for x in [-.47,.47]:
  for j in [-1,1]:beam((x,.32*j-.32,.455),(x,-.35*j-.32,1.08),.092,.094,wood)
 for j in [-1,1]:
  for i in range(3):box(0,-.32+j*(.15+.057*i),.78+.098*i,1.35,.072,.091,tint(sand,1.18-i*.14))
  box(0,-.32+j*.326,1.067,1.419,.073,.068,gold)
  box(.643*j,-.32,.843,.071,.47,.229,sand)
 box(0,-.32,.842,1.25,.35,.153,sand)
 for i in range(145):
  x=random.uniform(-.65,.65);y=random.uniform(-.6,-.04)
  beam((x,y,1.015),(x*1.21,y*1.21+.063,random.uniform(1.08,1.21)),.018,.016,random.choice([gold,light,stone]))
 ball(0,-.32,1.15,.576,.242,.154,ivory,20)
 for i in range(5):
  x=-.396+.174*i
  ball(x,-.32,1.183,.147,.205-.017*abs(i-2),.121-.014*abs(i-2),tint(ivory,1.04-.04*(i%2)),14)
 for i in range(76):
  x=random.uniform(-1.41,1.41);y=random.uniform(-1.64,-.6)
  box(x,y,.456,.19,.017,.01,gold,random.random()*pi)
 for i in range(8):
  a=i*tau/8
  R=.71 if i in [2,6] else .50 if i%2==0 else .312
  def v(x,z,y=-.35):return (x*cos(a)-z*sin(a),y,2.61+x*sin(a)+z*cos(a))
  mesh([v(.012,0,-.456),v(R,0),v(.086,.061)],glow);mesh([v(.012,0,-.456),v(.086,-.061),v(R,0)],light)
def temple():
 floor()
 box(0,.16,.45,3.89,2.59,.196,ivory)
 for j in [-1,1]:
  for x,y,dx,dy in [(1.84*j,.12,.21,2.58),(j*1.247,-1.06,1.39,.226)]:
   box(x,y,.636,dx,dy,.066,gold)
   box(x,y,1.164,dx+.076,dy+.076,.094,ivory)
   box(x,y,1.258,dx+.104,dy+.104,.053,gold)
   for k in range(1+(11 if dy>1 else 6)):
    u=x+(k/6-.5)*(dx-.136) if dx>1 else x
    v=y+(k/11-.5)*(dy-.14) if dy>1 else y
    cyl(u,v,.699,.049,.45,ivory,10,.8);cyl(u,v,1.111,.063,.06,stone,10)
  for y in [-1.07,1.19]:
   box(j*1.8,y,.645,.393,.431,.81,ivory);box(j*1.8,y,1.455,.44,.49,.071,gold)
   box(j*1.8,y-.22,.88,.14,.019,.345,bronze)
  tree(j*2.11,.58,.455,1.13,True)
 for i in range(6):
  box(0,-1.997+i*.146,.453,1.36,.16,.033*(i+1),ivory)
  box(0,-.912+i*.096,.648,1.265,.106,.051*(i+1),ivory)
 box(0,.395,.642,2.47,1.55,.306,stone)
 box(0,.64,.949,1.55,1.44,1.63,ivory)
 for j in [-1,1]:
  box(j*.86,-.033,.948,.67,.512,1.986,ivory)
  for k in range(6):
   box(j*(.592+k*.105),-.302,1.1,.01,.024,1.73,stone)
  for k in range(4):box(j*.794,.195+.306*k,2.076,.039,.143,.232,gold)
  for x in [j*.565,j*1.096]:
   cyl(x,-.354,.957,.075,1.796,ivory,12,.8)
   for z in [.95,1.047,2.669,2.73]:box(x,-.354,z,.184,.176,.055,gold)
 box(0,.023,2.477,2.351,.61,.46,ivory)
 for w,d,z,h,c in [(2.439,.71,2.775,.062,gold),(2.482,.725,2.871,.1,ivory),(2.55,.77,2.97,.049,gold),(2.47,.703,3.018,.085,light)]:
  box(0,-.05,z,w,d,h,c)
 for i in range(-11,12):
  cyl(i*.105,-.327,3.104,.036,.132,gold,6,.012)
  box(i*.104,-.41,2.833,.053,.08,.058,light)
 for w,y,z,h,c in [(1.034,-.107,.949,1.603,bronze),(.916,-.127,.949,1.477,gold),(.75,-.159,.949,1.389,wood),(.65,-.174,.949,1.334,red)]:
  box(0,y,z,w,.046,h,c)
 for i in range(12):cyl(-.302+i*.055,-.209,.958,.028,1.3,tint(red,random.uniform(.83,1.31)),9)
 for j in [-1,1]:
  box(j*.47,-.292,.948,.09,.234,1.56,light)
  lantern(j*.824,-.821,.648,1.27)
 box(0,-.31,2.481,1.021,.2,.085,gold)
 for i in range(13):ball(.42*cos(pi*i/12),-.431,2.622-.099*sin(pi*i/12),.048,.041,.061,light,7)
def ground():
 for i in range(295):
  a=random.random()*tau;r=random.uniform(4.38,14.7);x,y=r*cos(a),r*sin(a)
  z=-.67
  if random.random()<.29:tree(x,y,z,random.uniform(.41,1.04),True)
  else:
   w,d,h=[random.uniform(.18,.64) for _ in range(3)]
   box(x,y,z,w,d,h,tint((.083,.148,.193,.3),random.uniform(.6,1.66)))
   if random.random()<.75:
    for j in [-1,1]:box(x+j*.226*w,y-.51*d,z+.47*h,.039,.02,.078,tint(lamp,random.uniform(.3,.94)))
 for r in [4.41,4.48,6.3,9]:ring(r,.028,-.671,.012,bronze)
 box(0,0,-.76,180,180,.087,black)
def make(f):
 global lst
 random.seed(100)
 lst=[];f();return np.concatenate(lst)
