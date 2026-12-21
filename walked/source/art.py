from models import *
import models as mod
def base():
 cyl(0,0,-.62,3.03,.66,black,130);ring(3.075,.05,-.51,.034,light)
 for r,z,h,c in [(3.08,-.29,.04,gold),(3.04,-.21,.15,bronze),(3.065,-.06,.056,gold),(2.99,.01,.14,black),(2.76,.15,.06,gold),(2.65,.2,.06,black),(2.6,.26,.05,black)]:
  cyl(0,0,z,r,h,c,128)
 for r,w,z,h,c in [(3.084,.04,-.406,.02,lamp),(3.05,.062,-.19,.024,light),(2.995,.05,.15,.04,light),(2.725,.071,.21,.06,light),(2.63,.021,.27,.039,gold)]:
  ring(r,w,z,h,c,128)
 for i in range(120):
  spoke(tau*i/120,3.021,.045,.046,-.5,.2,gold)
def dial():
 for i in range(120):
  a=tau*i/120
  spoke(a,2.853,.148 if i%5==0 else .086,.024,.154,.02,light if i%5==0 else gold)
  if i%10==0:cyl(2.854*cos(a),2.854*sin(a),.177,.052,.024,gem,9)
 ring(3.44,.082,-.26,.091,gold);ring(3.32,.02,-.262,.109,light)
 for i in range(20):
  a=i*tau/20;spoke(a,3.19,.406,.078,-.239,.053,bronze)
  cyl(3.39*cos(a),3.39*sin(a),-.173,.032,.029,lamp,9)
 for i in range(144):spoke(i*tau/144,3.45,.092,.066,-.26,.087,bronze)
def compass():rose()
def nativity():bethlehem()
def town():village()
water=(.015,.255,.31,-1)
olive=(.26,.41,.15,0)
def pool():
 cyl(0,0,.31,2.53,.1,teal,96)
 for j in range(-21,22):
  y=j*.112
  for k in range(-13,14):
   x=k*.18
   if hypot(x,y)>2.42:continue
   box(x,y,.41,.181,.113,.013+random.random()*.006,tint(water,random.uniform(.81,1.05)))
 ring(2.55,.048,.341,.089,light,96)
def bank(x,y,z,s,cl=stone):
 for i in range(11):
  a=2.4*i;r=s*random.random()**.6*.75
  ball(x+r*cos(a),y+r*sin(a),z,s*.352,s*.371,s*random.uniform(.23,.45),tint(cl,random.uniform(.6,1.14)),7)
def palm(x,y,z,h):
 for i in range(9):cyl(x,y,z+h*.078*i,h*(.051-.0015*i),h*.081,tint(sand,random.uniform(.8,1.11)),8,1.18)
 for i in range(11):
  a=i*2.4
  u=(.1*i% .31)
  def leaf(k,j):return (k*.44,j*sin(k*pi)*.099,.694+(.27+u)*sin(k*2.69)-k*.149-abs(j)*.046)
  for j in range(6):
   for d in [-1,1]:
    v=np.array(quad(leaf(j/6,0),leaf((j+1)/6,0),leaf((j+1)/6,d),leaf(j/6,d)))*h
    mesh(np.vstack([v,v[::-1]]),tint(olive,.68+.27*d+.22*u),(x,y,z),a)
def reeds(x,y):
 for i in range(18):
  a=random.random()*tau;h=random.uniform(.37,.87);r=random.random()*.34
  beam((x+r*.5*cos(a),y+r*.5*sin(a),.41),(x+r*cos(a),y+r*sin(a),.41+h),.026,.026,random.choice([olive,gold,light]))
def egypt():
 pool()
 for i in range(3):bank(-1.58+i*1.54,.814,.444,1.02,sand)
 for x,y,h in [(-1.35,.37,2.23),(-.82,.78,1.9),(1.57,.78,2.55)]:palm(x,y,.54,h)
 house(.26,1.09,.671,1.19,.91,1.)
 for x,y in [(-1.98,-.49),(.89,.244),(1.93,-.56)]:reeds(x,y)
 canoe(0,-.94,.421,.583,False)
def canoe(x,y,z,s=1,sail=True):
 def v(k,w,h):
  t=k/10
  return (x+1.98*s*t,y+s*(1-t*t)*w,z+s*(.235*t*t+h))
 for i in range(-10,10):
  for j in [-1,1]:
   for b in range(6):
    def pt(i,b):return v(i,j*(.225+.066*b),.086*b)
    q=quad(pt(i,b),pt(i+1,b),pt(i+1,b+1),pt(i,b+1))
    mesh(q+q[::-1],tint(wood,1+b*.12))
   beam(pt(i,6),pt(i+1,6),.048*s,.058*s,light)
   if i%2==0:beam(pt(i,0),pt(i,6),.046*s,.045*s,bronze)
 for i in range(-7,8,2):beam(v(i,.56,.437),v(i,-.56,.437),.115*s,.058*s,stone)
 for i in [-1,1]:beam(v(9*i,0,.39),v(10*i,0,.736),.088*s,.08*s,gold)
 lantern(*v(-4,0,.51),s*.93)
 if sail:
  beam(v(0,0,.19),v(0,0,2.86),.075*s,.072*s,wood)
  beam(v(-7,0,2.42),v(7,0,2.42),.052*s,.05*s,gold)
  for j in [-1,1]:beam(v(0,0,2.77),v(10*j,0,.61),.013*s,.013*s,light)
  def vv(i,j):return (x+s*(i-8)*.142,y-s*(.07+.425*sin(j*pi/10)*(.73+.27*sin(i*pi/16))),z+s*(.9+.16*j+.057*((i-8)/8)**2))
  for i in range(16):
   for j in range(10):
    q=quad(vv(i,j),vv(i+1,j),vv(i+1,j+1),vv(i,j+1))
    mesh(q+q[::-1],tint(ivory,.95+.044*(i%2)) if i not in [1,14] else red)
  beam(v(3,-.55,.59),v(-3,-1.73,-.03),.066,.057,sand)
  beam(v(-2,-1.55,.06),v(-4,-1.925,-.04),.167,.047,gold)
def boat():
 pool();canoe(0,0,.423)
def river():
 pool()
 for j in [-1,1]:
  for i in range(4):
   y=-1.58+i*1.03;x=j*(1.98-.18*y*y)
   bank(x,y,.448,.556,sand)
   if i!=1:reeds(x,y)
  palm(j*1.49,1.095,.51,1.928 if j<0 else 2.55)
 for i in range(5):ring(.335+i*.186,.018,.435,.005,light,56,0,-.344)
def wild():
 cyl(0,0,.314,2.55,.13,sand,100)
 for j in range(10):
  a=(j-.4)*pi/9;r=1.62
  for k in range(3):
   cyl(r*cos(a),r*sin(a),.433,.537-k*.115,.46+.5*k*(.59+.5*sin(3.1*a)),tint(stone,.74+.13*k),7,.651)
 for j in range(18):
  a=pi+j*pi/18;bank(2.087*cos(a),2.087*sin(a),.45,.33,sand)
 for j in range(5):ball(.468*cos(2.4*j),.45*sin(2.4*j)-.38,.57,.279,.208,.178,stone)
def steps(y=-1.8,w=1.3):
 for i in range(6):box(0,y+.121*i,.454,w,.122,.055*(i+1),tint(ivory,.82+.026*i))
def col(x,y,z,h,r=.117):
 for H,s,c in [(0,1.35,stone),(.053,1.23,light),(.103,1,ivory),(.89,1.11,stone),(.945,1.35,light)]:
  cyl(x,y,z+H*h,s*r,h*(.8 if H==.103 else .056),c,14)
def arcade(y,h=1.78,count=3,span=1.12):
 for i in range(count+1):
  x=(i-count*.5)*span
  col(x,y,.45,h,.131)
  if i<count:arch(x+span/2,y,.45+h,.41*span,.136,.24,stone,11)
def well():
 floor()
 for x in [-1.66,1.59]:tree(x,.96,.458,1.634,x>0)
 for j in range(4):
  for k in range(18):
   a=(k+.5*(j%2))*tau/18
   box(.741*cos(a),.735*sin(a),.46+.164*j,.224,.249,.158,tint(stone,random.uniform(.79,1.33)),a)
 ring(.897,.254,1.107,.08,ivory,36);cyl(0,0,.89,.65,.01,teal)
 for i in [-1,1]:box(.801*i,0,1.187,.097,.12,1.363,wood)
 box(0,0,2.42,2.05,.139,.136,wood)
 for x in np.arange(-.247,.25,.041):box(x,0,2.39,.034,.172,.185,gold)
 beam((.169,0,2.436),(.169,0,1.31),.032,.024,light)
 cyl(.17,0,1.046,.183,.279,bronze,16,1.193);ring(.232,.025,1.296,.034,light,32,.17,0)
 for x,y,s in [(-1.082,-.89,1.45),(-1.622,-.707,1.09),(1.223,-.623,1.78)]:jar(x,y,.46,s)
def cana():
 floor();arcade(1.013,1.5)
 for j in [-1,1]:
  tree(1.92*j,.48,.456,1.81,True)
  lantern(1.82*j,-.85,.46)
 for i in range(6):
  x=(i%3-1)*1.03;y=.24-(i//3)*1.14
  z=.456+(.324 if i<3 else 0)
  if i<3:box(x,y,.454,1.03,.83,.324,sand)
  for b,r,h,u in [(0,.27,.16,1.31),(.16,.36,.55,1.149),(.71,.411,.196,.633),(.906,.259,.144,.92)]:
   cyl(x,y,z+b,r,h,tint(ivory,.77+.052*(i%3)),20,u)
  ring(.265,.042,z+1.05,.062,light,28,x,y)
  cyl(x,y,z+1.062,.222,.019,red,24)
  for v in [0,.057]:ring(.42,.031,z+.645+v,.019,bronze,24,x,y)
  for j in [-1,1]:beam((x+j*.288,y,z+.89),(x+j*.475,y,z+.703),.06,.059,gold)
def gate():
 floor()
 for k in [-1,1]:
  x=k*1.104
  for i in range(12):
   box(x,.75,.454+i*.161,.773,.777,.154,tint(stone,random.uniform(.7,1.1)))
   box(x+k*.601,.75,.454+i*.119,.459,.477,.114,tint(stone,random.uniform(.72,1.17)))
  box(x,.75,2.38,.864,.91,.163,ivory)
  for n in [-1,0,1]:box(x+n*.296,.48,2.54,.17,.234,.236,sand)
  lantern(x,.23,.456,1.46)
  tree(1.745*k,-.67,.453,1.68,k<0)
 arch(0,.735,1.48,.713,.25,.652,ivory,15)
 for i in range(7):box(0,-1.684+.291*i,.457,1.15,.277,.031,tint(stone,1+i*.04))
def synagogue():
 floor();steps(-1.638,2.102)
 box(0,.106,.453,3.13,1.89,.321,sand)
 for j in [-1,1]:
  for k in [-1,1]:col(j*(.67+k*.523),-.529,.767,1.528,.114)
  box(j*1.37,.32,.77,.266,1.455,1.47,stone)
  lantern(j*1.435,-.992,.454,1.05)
 box(0,.927,.766,2.679,.21,1.529,ivory)
 box(0,.789,.769,1.126,.163,1.365,wood)
 box(0,.673,.774,.941,.072,1.232,red)
 for z,w,c in [(2.279,3.13,ivory),(2.43,3.22,gold),(2.47,3.18,stone)]:
  box(0,.099,z,w,1.84,.089,c)
 for i in range(-13,14):box(.109*i,-.803,2.558,.052,.105,.076,light)
def coast():
 pool()
 for j in range(-2,3):
  x=j*.72;y=1.13-.086*abs(j)
  box(x,y,.42,.739,.958,.342,stone)
  house(x,y,.763,.694,.74,random.uniform(.636,1.212))
 for x in [-1.61,1.61]:palm(x,.397,.47,1.736)
 canoe(-.13,-.901,.429,.676)
def loaves():
 floor()
 for j in [-1,1]:tree(j*1.43,1.08,.463,1.64)
 for i in range(11):ring(.628+.045*i,.082,.479+i*.059,.064,tint(sand,1.26-.13*(i%2)),42)
 for i in range(30):
  a=i*tau/30;beam((.59*cos(a),.59*sin(a),.458),(1.107*cos(a),1.107*sin(a),1.14),.027,.037,light)
 for i in range(5):
  a=i*tau/5;x=.561*cos(a);y=.556*sin(a)
  ball(x,y,1.173,.413,.373,.251,(.93,.524,.213,0),16)
  for j in [-1,0,1]:box(x+j*.131,y,1.417-.019*j*j,.04,.263,.021,ivory,.29)
 for x in [-.216,.295]:
  ball(x,-.06,1.507,.184,.683,.126,teal,16)
  ball(x+.093,-.514,1.579,.038,.044,.032,light)
  for k in [-1,1]:beam((x,.517,1.528),(x+k*.188,.839,1.574),.166,.097,gem)
def cliff():
 wild()
 for i in range(-2,3):col(i*.508,.216,.457,1.711)
 box(0,.21,2.137,2.41,.363,.113,ivory)
 for i in range(7):box(0,.21,2.25+.088*i,2.41-i*.322,.33,.088,stone)
 steps(-1.434,2.62)
def grove():
 floor()
 for x,y,h in [(-1.32,.66,2.11),(.28,1.52,2.304),(1.53,.35,1.78)]:tree(x,y,.456,h)
 bank(0,-.519,.57,.843,stone)
 for j in [-1,1]:
  lantern(1.022*j,-.961,.456,.84)
  for i in range(4):ball(j*(1.286+.419*cos(i*2.4)),-.794+.601*sin(i*2.4),.57,.198,.234,.186,olive,7)
def feast():
 floor();arcade(1.05,1.407)
 box(0,-.16,.747,3.276,1.755,.13,wood)
 box(0,-.16,.879,3.297,1.759,.037,ivory)
 for x in [-1.38,1.38]:
  for y in [-.803,.46]:box(x,y,.46,.123,.13,.29,wood)
  lantern(x,.024,.92,1.29);jar(x*.749,.34,.923,1.361)
 for x in [-.941,0,.941]:
  cyl(x,-.58,.924,.317,.034,gold);ball(x,-.587,1.027,.266,.231,.133,(.8,.471,.19,0))
 cyl(0,.157,.922,.156,.066,gold);cyl(0,.157,.988,.059,.246,gold)
 cyl(0,.157,1.222,.099,.222,light,24,2.41);cyl(0,.157,1.449,.221,.021,red)
def cross():
 cyl(0,0,.318,2.543,.149,sand,95)
 for i in range(20):
  a=i*2.4;r=random.random()**.5*2.069
  ball(r*cos(a),r*sin(a),.484,.529,.519,.433-.12*r,tint(sand,random.uniform(.73,1.35)),8)
 for x in [-1.38,0,1.38]:
  y=.64 if x else -.26
  h=1.974 if x else 2.986;w=.11 if x else .168
  box(x,y,.573,w,w,h,wood)
  box(x,y-.037,.573+h*.716,h*.533,w,w,wood)
  box(x-.037,y-w*.508,.618,.012,.015,h-.116,gold)
  if not x:box(x,y-.111,.573+h*.886,.457,.06,.21,ivory)
def tomb():
 floor()
 for x in [-1.91,1.72]:tree(x,1.14,.457,1.748,True)
 for i in range(14):
  a=i*pi/13
  ball(1.474*cos(a),.416,.652+1.486*sin(a),.641,.76,.642,tint(stone,random.uniform(.7,1.064)),8)
 box(0,.731,.458,1.662,.26,1.718,glow)
 for j in [-1,1]:box(j*.818,-.106,.45,.233,.342,1.36,ivory)
 arch(0,-.126,1.793,.695,.287,.328,ivory,13)
 for i in range(2):
  for j in range(42):
   a=j*tau/42;b=(j+1)*tau/42
   def p(a,y):return (1.224+.841*cos(a),y,1.303+.841*sin(a))
   y=-1.37+i*.37
   mesh([(1.224,y,1.303),p(a,y),p(b,y)],tint(stone,.88+random.random()*.12))
   mesh(quad(p(a,-1.37),p(a,-1),p(b,-1),p(b,-1.37)),sand)
 for i in range(12):ball(-.89+.24*cos(i*2.4),-1.102+.29*sin(i*2.4),.511,.118,.132,.102,olive)
def bethesda():
 floor()
 for y in [-.8,.8]:
  box(0,y,.452,3.14,1.348,.042,teal)
  for i in range(12):
   for j in range(22):box((j-10.5)*.131,y+(i-5.5)*.098,.494,.132,.099,.018,tint(water,random.uniform(.6,1.023)))
 for y in [-1.47,0,1.47]:
  box(0,y,.455,3.201,.192,.181,ivory)
  for j in range(-3,4):col(j*.498,y,.634,.925,.061)
  box(0,y,1.553,3.277,.271,.089,stone)
  box(0,y,1.637,3.355,.305,.046,light)
 for j in [-1,1]:
  box(1.49*j,0,.452,.153,2.9,.187,ivory)
  for i in [-1.07,-.6,.6,1.07]:col(1.49*j,i,.634,.925,.061)
  box(1.49*j,0,1.553,.249,2.944,.089,stone)
  box(1.49*j,0,1.641,.261,2.944,.041,light)
  tree(1.989*j,0,.455,1.793,True)
def trial():
 floor();steps(-1.4,2.42)
 box(0,.45,.457,3.674,2.335,.319,ivory)
 for j in [-1,1]:
  for x in [1.144,1.567]:col(j*x,.496,.769,1.793,.117)
  box(j*1.344,.917,1.098,.53,.05,1.323,red)
  box(j*1.344,.876,1.202,.53,.05,.053,gold)
  lantern(1.42*j,-.442,.77,1.05)
 box(0,.597,2.543,3.651,.527,.176,ivory)
 box(0,.597,2.711,3.741,.59,.064,gold)
 for j in [-1,1]:
  for k in [-.297,.29]:box(j*.472,k+.05,.767,.098,.09,.872,bronze)
  box(j*.472,.05,1.629,.114,.779,.06,light)
 box(0,.343,1.191,1.044,.084,.975,bronze);box(0,.289,1.311,.836,.083,.72,red)
 box(0,0,1.18,1.064,.75,.14,light);box(0,0,1.32,.91,.654,.046,red)
def jericho():
 floor()
 for j in [-1,1]:
  house(j*1.29,1.16,.461,.91,.8,.838)
  palm(j*1.825,-.19,.456,1.73)
 for k in range(6):
  a=k*2.4
  beam((.23*cos(a),.24*sin(a),.467),(.104*cos(a+.45),.124*sin(a+.45),1.37),.168,.157,wood)
  r=.723+.125*(k%3);p=(r*cos(a),r*sin(a),1.78+.142*(k%3))
  beam((0,0,1.194),p,.141,.152,wood)
  for j in range(6):
   b=j*2.4
   v=(p[0]+.361*cos(b),p[1]+.359*sin(b),p[2]+j*.138)
   beam(p,v,.07,.067,wood)
   ball(*v,.397,.371,.364,tint(olive,.739+j*.067),9)
 for j in [-1,1]:jar(j*.6,-.95,.46,1.13)
def hillside():
 cyl(0,0,.317,2.558,.127,olive,96)
 for i in range(6):
  x=.297*sin(i*1.65);y=.141*i
  cyl(x,y,.443+i*.22,2.224-i*.296,.223,tint(sand,.76+i*.076),16,.947)
  cyl(x,y,.663+i*.22,(2.224-i*.296)*.945,.052,tint(olive,.68+.073*i),16)
 for x,y,z,h in [(-1.197,.523,1.14,1.425),(-1.536,-.16,.87,1.417),(1.557,.277,1.113,1.133),(.64,1.448,.94,1.271)]:tree(x,y,z,h,True)
 for i in range(8):box(-.142+.1*sin(i),-1.873+.293*i,.532+.16*i,.672,.307,.14,stone)
def nets():
 pool()
 for i in range(10):box(-1.216,i*.366-1.687,.523,1.014,.352,.124,tint(sand,random.uniform(.693,1.03)))
 for x in [-1.588,-.895]:
  for y in [-1.46,0,1.46]:cyl(x,y,.415,.085,.524,wood,12)
 lantern(-1.23,-1.357,.647,.89);jar(-1.23,.946,.647,1.521)
 for j in [-1,1]:cyl(j*.843+.507,.649,.421,.062,1.534,wood)
 def point(x,y):return (.507+x*.841,.568-.928*y,1.866-y*1.477-.344*(1-x*x)*(1-y))
 for j in range(16):
  for k in range(13):
   u,v=j/8-1,k/13
   for m in [0,1]:beam(point(u,v),point(u+m/8,v+(1-m)/13),.015,.016,light if k%4 else gold)
  if j%2==0:ball(*point(u,0),.045,.047,.057,ivory)
 canoe(1.016,-1.218,.41,.406,False)
def ridge():
 wild()
 for i in range(4):bank(.892+i*.23,.529,.618,.546,stone)
 for x in [-1.43,-.74]:tree(x,.192,.456,1.58,True)
 for j in range(5):ball(-.653+j*.273,-1.66,.562,.241,.197,.213,olive)
def bridge():
 pool()
 for j in [-1,1]:
  bank(j*1.486,0,.449,.924)
  tree(j*1.705,.46,.656,1.635,True)
 arch(0,0,.501,1.167,.206,.955,stone,19)
 for j in range(-8,9):
  y=1.85-.0275*j*j
  box(.179*j,0,y,.188,1.101,.114,ivory)
def scroll():
 floor()
 for j in [-1,1]:
  box(j*.721,.307,.452,.147,.191,.987,wood)
  lantern(j*1.37,-.772,.454,1.186)
 box(0,.317,1.344,2.441,.661,.169,wood)
 for j in [-1,1]:
  for k in [-1,1]:
   tree(j*1.731,k*.663,.46,1.643,k>0)
  cyl(.861*j,.121,.977,.197,1.524,ivory)
  for z in [.897,2.504]:cyl(.861*j,.121,z,.218,.073,gold)
  for z in [.784,2.579]:cyl(.861*j,.121,z,.079,.142,bronze)
 box(0,.033,1.076,1.681,.076,1.373,ivory)
 for i in range(12):
  for k in [-1,1]:
   box(k*.336,-.011,1.182+.095*i,.463+random.random()*.121,.022,.014,sand)
def garden():
 floor()
 for x,y,h in [(-1.64,.663,1.61),(1.675,.617,2.075),(-.5,1.472,1.77)]:tree(x,y,.463,h)
 for j in [-1,1]:
  for i in range(16):
   a=i*2.4;x=j*(1.229+.662*sin(a));y=-.682+.716*cos(a)
   ball(x,y,.567,.184,.133,.152,tint(olive,random.uniform(.656,1.22)))
   if i%2==0:ball(x,y,.715,.078,.078,.045,random.choice([red,ivory,light]))
 for i in range(6):box(.077*sin(i*2.4),-.437*i+.597,.457,.957,.403,.054,tint(ivory,.79+random.random()*.21))
def shore():
 pool()
 for i in range(11):
  x=(i-5)*.329
  y=-.642-.29*cos(i*.572)
  bank(x,y,.443,.529,sand)
 for i in range(13):ball(.556*cos(i*.483),-.807+.514*sin(i*.483),.732,.134,.126,.109,stone)
 for i in range(10):
  a=i*2.4
  beam((.528*cos(a),-.81+.46*sin(a),.742),(-.145*cos(a),-.81-.156*sin(a),1.067),.089,.091,wood)
  cyl(.195*cos(a),-.81+.197*sin(a),.904,.129,.538+.212*sin(i),lamp,8,.044)
 canoe(.016,.713,.431,.534,True)
def door():
 floor()
 for j in [-1,1]:
  house(1.206*j,.64,.453,.931,1.163,1.331)
  tree(j*1.727,-.381,.453,1.713,True)
  lantern(.773*j,-.643,.455,1.037)
 for j in range(9):
  box((j-4)*.158,.422,.455,.154,.099,1.698+sqrt(.74**2-((j-4)*.158)**2),wood)
 for j in [-1,1]:
  box(.826*j,.414,.452,.181,.354,1.686,stone)
  for h in [.801,1.963]:box(j*.39,.35,h,.652,.065,.067,gold)
  cyl(.088*j,.312,1.342,.051,.169,light,10)
 arch(0,.407,2.13,.731,.209,.394,ivory)
def hills():
 hillside()
 for j in [-1,1]:house(j*.73,-.717,1.141,.738,.62,.649)
def orchard():
 floor()
 for j in range(5):
  a=j*pi/4;tree(1.637*cos(a),1.677*sin(a),.457,1.675+.144*(j%3),j%2==1)
 for i in range(4):
  a=i*pi/3;ball(1.282*cos(a),-.72-.802*sin(a),.641,.411,.286,.238,olive,9)
 for j in range(4):jar(-.68+.42*j,-.438,.454,1.043+.161*(j%2))
def supper():
 floor()
 for j in [-1,1]:house(j*1.328,.964,.46,.823,.836,.97)
 box(0,-.19,.766,2.237,1.39,.124,sand)
 for j in [-1,1]:
  for k in [-1,1]:box(j*.925,-.19+k*.527,.462,.137,.136,.32,wood)
  lantern(j*.889,.086,.891,.776)
 cyl(0,-.382,.891,.622,.051,light,36)
 for j in [-1,1]:
  ball(j*.242,-.386,1.032,.23,.385,.171,(.79,.466,.212,0),16)
  for h in [-1,0,1]:box(j*.245,-.382+.147*h,1.195-.016*h*h,.22,.034,.011,ivory,.087)
 jar(0,.254,.89,1.672)
def peak():
 cyl(0,0,.321,2.542,.119,stone,96)
 for i in range(12):
  a=i*2.4;r=random.uniform(.371,1.562)
  cyl(r*cos(a),r*sin(a),.412,.863,2.51-r*1.094,tint(sand,.701+i*.047),8,.329)
 for j in [-1,1]:
  for i in range(3):tree(j*(1.643+.09*i),.435-i*.56,.465,.897+.11*i,True)
 cyl(0,0,.419,1.067,2.193,stone,9,.267)
 cyl(0,0,2.612,.328,.113,ivory,10)
 for i in range(9):
  a=i*tau/9;ball(.855*cos(a),.459*sin(a),2.224+.108*cos(2*a),.463,.53,.236,tint(ivory,1.122))
def fire():
 floor()
 for j in [-1,1]:
  house(j*1.234,1.161,.468,.91,.66,1.22)
  col(j*1.734,.073,.45,1.693)
 for i in range(18):
  a=i*tau/18
  ball(.821*cos(a),-.51+.763*sin(a),.571,.159,.146,.137,stone)
  beam((.659*cos(a),-.51+.636*sin(a),.521),(-.211*cos(a),-.51-.214*sin(a),.912),.097,.081,wood)
  cyl(.286*cos(a),-.51+.29*sin(a),.733,.179,.611+.272*sin(i),lamp,9,.035)
def reedsbank():
 pool()
 for i in range(7):
  x=i*.547-1.58
  bank(x,1.074,.49,.69)
  if i%2==0:reeds(x,.85)
 tree(-1.08,1.061,.53,1.998)
 canoe(.16,-.549,.43,.697,False)
def harbor():
 pool()
 for j in [-1,1]:
  box(j*1.58,.547,.41,.73,1.697,.499,stone)
  house(j*1.595,.718,.893,.713,.866,1.082)
  lantern(j*1.554,-.087,.913)
 box(0,1.426,.41,2.877,.46,.558,stone)
 for i in range(6):col((i-2.5)*.462,1.423,.966,1.335,.086)
 box(0,1.423,2.296,2.853,.461,.179,ivory)
 canoe(.022,-1.128,.438,.599,False)
def arcades():
 floor();arcade(.94,1.837);arcade(-.26,1.245)
 for j in [-1,1]:
  tree(j*1.924,.236,.458,2.092,True)
  lantern(j*1.124,-1.063,.46,1.063)
def jetty():
 pool()
 for i in range(11):box(.759,(i-5)*.342,.558,.954,.335,.085,tint(wood,random.uniform(.82,1.27)))
 for x in [.392,1.143]:
  for y in [-1.58,-.53,.53,1.58]:cyl(x,y,.425,.069,.486,sand,9)
 for i in range(4):jar(.729,-1.142+.532*i,.644,.902+.25*(i%2))
 for i in range(3):bank(-1.31,.657*i-.29,.41,.59,stone);reeds(-1.41,.53*i-.216)
 lantern(.823,1.31,.646,1.155)
def border():
 hillside()
 for x in [-.924,.994]:house(x,-.824,.952,.671,.61,.747)
def lazarus():
 floor()
 for i in range(7):
  a=i*pi/6
  ball(1.135*cos(a),.916,.46+1.37*sin(a),.79,.927,.66,tint(stone,.71+.08*i))
 box(0,.746,.46,1.31,.14,1.52,black)
 for j in [-1,1]:
  box(j*.69,.083,.46,.269,.446,1.12,sand)
  tree(1.871*j,.445,.457,1.632,True)
  lantern(j*1.119,-.625,.46,.922)
 arch(0,.083,1.58,.576,.316,.417,ivory,12)
 for i in range(7):box(0,-1.83+.238*i,.454,.932,.233,.044,stone)
def retreat():
 floor()
 for i in [-1,0,1]:
  house(1.047*i,.211+.366*i,.466,.921,1.141,.93+.42*(1-abs(i)))
  tree(1.179*i-.22,1.288,.479,1.871,True)
 for i in range(7):bank(1.493*cos(pi*i/7),-1.344+.213*sin(i*2.4),.465,.36)
def palms():
 floor()
 for i in [-1,1]:
  palm(i*1.581,.453,.451,2.36)
  house(.742*i,1.425,.458,1.223,.761,.828)
  lantern(1.274*i,-.838,.463,1.113)
 for i in range(11):
  y=-1.879+.222*i
  box(0,y,.462,1.326,.219,.023,red)
  for j in [-1,1]:box(.617*j,y,.485,.032,.22,.017,light)
def olivehill():
 floor()
 for x in [-1.461,0,1.415]:
  house(x,.98,.458,.975,.894,.811)
  house(x*.75,1.13,1.263,.719,.637,.654)
 for x in [-1.204,1.259]:tree(x,-.683,.455,1.721)
def portico():
 floor();steps(-1.912,2.655)
 box(0,.007,.465,3.457,2.521,.312,ivory)
 for y in [-.883,.131,1.018]:
  for i in [-2,-1,0,1,2]:col(i*.754,y,.771,1.672,.116)
  box(0,y,2.44,3.364,.348,.103,stone)
  box(0,y,2.543,3.458,.371,.037,light)
 for x in [-1.51,1.51]:lantern(x,-1.32,.462,.831)
def valley():
 pool()
 for j in [-1,1]:
  for i in range(6):
   y=-1.498+.584*i;x=j*(1.267-.093*y*y)
   for k in range(3):
    ball(x+j*.32*k,y,.476+.212*k,.468,.421,.44+.106*k,tint(stone,.81+.075*k),7)
  for i in range(3):tree(1.557*j,.94-i*.813,.999,1.176+i*.174,True)
def court():
 floor();arcade(1.116,1.52)
 for i in [-1,1]:
  tree(i*1.68,.374,.461,1.92,True)
  col(i*1.721,-.485,.46,1.397)
  lantern(i*1.27,-1.112,.46,1.013)
  box(.928*i,.223,.457,.064,.1,2.034,gold)
  box(.928*i,.223,1.494,.673,.093,.934,red)
  box(.928*i,.162,1.566,.685,.02,.055,gold)
 for i in range(5):box(0,-1.546+i*.223,.461,1.477,.219,.024,red)
def summit():
 hillside()
 for i in range(5):bank(-.555+.248*i,.747,1.893,.411,stone)
def blessing():
 garden()
 for j in [-1,1]:tree(j*1.741,-.761,.462,1.444,True)
