import numpy as np, gzip, base64, json
from math import *
from places import rows
import art,models as m,random
def packed(a):
 return base64.b64encode(gzip.compress(a.tobytes(),compresslevel=5,mtime=0)).decode()
def woods(x,y,z,h,cypress=False):
 c=m.wood
 R=random.uniform
 m.cyl(x,y,z,.059*h,h*.45,c,10,.65)
 for i in range(6):
  a=i*2.4;u=.24*h*(.31 if cypress else 1)
  p=(x+u*cos(a),y+u*sin(a),z+h*(.52+i*.068))
  m.beam((x,y,z+h*.301),p,h*.039,h*.029,c)
  for j in range(7):
   b=2.4*j;d=R(.2,.83)*u
   q=p[0]+d*cos(b),p[1]+d*sin(b),p[2]+h*R(-.082,.13)
   if j%2:m.beam(p,q,.014*h,.012*h,c)
   m.ball(*q,h*(.057 if cypress else .139),h*(.073 if cypress else .126),h*(.18 if cypress else .113),m.tint((.205,.282,.107,0),R(.63,1.22)),5)
def hills():
 for i in range(8):
  a=i*2.4;x=1.85*cos(a);y=1.63*sin(a)+.6
  if y>-.64:woods(x,y,.45,.9+random.random()*.67,True)
def rockscape():
 for j in range(8):
  x=random.uniform(-2.7,2.7);y=random.uniform(.38,2.35)
  m.ball(x,y,.441,.52,.531,random.uniform(.17,.64),m.tint(m.stone,random.uniform(.65,1.02)),7)
 for i in range(27):m.ball(random.uniform(-2.11,2.11),random.uniform(-1.31,1.31),.445,.18,.139,random.uniform(.062,.172),m.sand,6)
def landscape():
 for i in range(24):
  a=i*2.4;r=random.uniform(1,2.11)
  m.ball(r*cos(a),r*sin(a),.412,.521,.633,.64-.173*r,m.tint(m.sand,random.uniform(.68,1.14)),7)
 for i in range(5):
  a=i*2.4
  m.ball(.41*cos(a),.41*sin(a),.571,.522,.378,.634,m.ivory,8)
def detail(i):
 R=random.uniform
 if i in [3,5,7,13,18,20,21,23,35,45,25]:return
 if i in [1,2,4,8,10,11,12,15,19,22,26,27,28,30,31,32,33,34,37,38,39,43,44]:
  for j in range(17):
   x=(j%9-4)*1.17+R(-.19,.19);y=3.32+(j//9)*1.32+R(-.27,.27)
   if i in [1,8,10,19,26,30] and abs(x)<1.4:continue
   m.house(x,y,.27,R(.78,1.34),R(.78,1.43),R(.75,1.55)+.63*(j//9))
  for j in [-1,1]:
   woods(j*2.76,2.09,.39,R(1.8,3.16),True)
 if i not in [2,27,28,34,37,38,39,43]:
  for _ in range(143):
   x=R(-3.6,3.6);y=R(-2.9,3.0)
   if abs(x)<.77 and i not in [6,14,46,40,16]:continue
   rad=R(.014,.091)
   m.ball(x,y,.446,rad,rad*R(.43,1.3),rad*R(.27,.77),m.tint(m.stone,R(.41,1.11)),5)
  for j in range(145):
   x=R(-3.5,3.5);y=R(-2.86,3.3)
   if abs(x)<1.72 and i not in [6,9,14,16,36,46]:continue
   if abs(x)<.51 and i!=14:continue
   for k in range(10):
    a=R(0,tau);u=x+R(-.12,.12);v=y+R(-.12,.12);h=R(.047,.24)
    m.mesh([(u,v,.418),(u+.023*cos(a),v+.023*sin(a),.42),(u+h*.57*sin(a),v+h*.57*cos(a),.46+h)],m.tint((.66,.52,.206,0) if i in [6,40] or k<3 else (.328,.383,.149,0),R(.64,1.37)))
def props():
 m.floor=art.floor=art.pool=lambda:None
 art.tree=m.tree=woods
 art.hillside=hills;art.wild=rockscape
 result={}
 for i,r in enumerate(rows,1):
  name=r[2]
  def build():
   func={6:rockscape,14:hills,25:landscape,46:hills,35:art.valley}.get(i,getattr(art,name))
   if i==31:
    for j in [-1,1]:m.house(j*1.431,1.41,.46,.872,.82,.871)
    woods(0,0,.45,2.98)
   elif i==19 or i==26:
    hills()
    for j in [-1,1]:m.house(j*.57,-.15,.45,.941,.994,1.088 if i==19 else .83)
   elif i==25:
    for k in range(70):
     m.ball(random.uniform(-3,3),random.uniform(-2.2,.5),.451,.102,.113,.065,m.sand,6)
   elif i==46:
    for j in [-1,1]:woods(j*1.98,1.63,.4,1.47)
   else:func()
   detail(i)
  a=m.make(build).reshape(-1,3,10)
  mask=(a[:,0,9]>=0)&(a[:,:,2].max(axis=1)>.448)
  a=a[mask]
  if name=='nativity':a=a[~((a[:,0,9]==2)&(a[:,:,2].mean(axis=1)>2.1))]
  if name=='cross':a=a[a[:,:,2].mean(axis=1)>.465]
  # 9 fixed-point positions + 4 material values
  data=np.column_stack((a[:,:,:3].reshape(-1,9)*4000,a[:,0,6:10]*4000))
  result[name]=packed(np.round(data).astype('<i2'))
 return result

if __name__=='__main__':
 with open("features.json") as fp: data=json.load(fp)
 data["mesh"]=props()
 with open("features.json","w") as fp: json.dump(data,fp,separators=(',',':'))
