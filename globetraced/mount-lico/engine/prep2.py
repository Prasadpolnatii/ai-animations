# forest map, forest outline, 5 m height grid, ground lettering, layer windows
import numpy as np,cv2,json
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import zoom,gaussian_filter,map_coordinates
M=json.load(open('data/meta.json')); open('raw/windows.txt','w').write(' '.join(repr(x) for k in('r8','e10','e12') for x in M[k]))
a=cv2.imread('data/s_near.png')[...,::-1].astype('f4'); s=a.sum(2); veg=np.clip((112-s)/34,0,1)*(a[...,1]>=a[...,2]*.88)
sub=(s[904:1144,904:1144]<95)&(a[904:1144,904:1144,1]>=a[904:1144,904:1144,2]*.9)
d=cv2.morphologyEx(sub.astype('u1'),cv2.MORPH_OPEN,np.ones((3,3))); k,lab,st,ce=cv2.connectedComponentsWithStats(d); f=(lab==lab[125,126]).astype('u1')*255
f=cv2.morphologyEx(f,cv2.MORPH_CLOSE,np.ones((9,9))); f=cv2.morphologyEx(f,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(11,11)))
b=cv2.GaussianBlur(cv2.resize(f,(1200,1200),interpolation=cv2.INTER_CUBIC),(0,0),9); m=(b>127).astype('u1')      # 2 m grid, 2.4 km wide
sd=(cv2.distanceTransform(m,cv2.DIST_L2,5)-cv2.distanceTransform(1-m,cv2.DIST_L2,5))*2.; cv2.GaussianBlur(sd,(0,0),3).astype('f4').tofile('raw/rim.f')
print('forest area ha',m.sum()*4/1e4)
yy,xx=np.mgrid[904:1144,904:1144]; veg=cv2.GaussianBlur(veg.astype('f4'),(0,0),.8)
rim=cv2.resize(sd.astype('f4'),(240,240),interpolation=cv2.INTER_AREA); w=np.clip(rim/12+.6,0,1); r=np.hypot(xx-1030,yy-1029)
loc=veg[904:1144,904:1144]; loc=np.where(rim>-6,w,np.where(rim>-210,loc*.25*(rim<-170)+0,loc)); sh=(a[904:1144,904:1144,2]>a[904:1144,904:1144,1]*.92)&(s[904:1144,904:1144]<330)&(rim<-150)&(rim>-420); loc=np.maximum(loc,cv2.GaussianBlur(sh.astype('f4'),(0,0),1.2)); veg[904:1144,904:1144]=loc; q=np.clip((veg-.22)/.36,0,1); veg=q*q*(3-2*q); veg.astype('f4').tofile('raw/forest.f')
z=np.load('data/d_near.npy').astype('f4'); z5=cv2.resize(z,(3072,3072),interpolation=cv2.INTER_CUBIC); z5=cv2.GaussianBlur(z5,(0,0),1.2); 
# the 30 m elevation grid blurs the cliffs: a shock filter steepens the walls without changing the heights at the top or the foot
c0,c1=1536-320,1536+320; q=z5[c0:c1,c0:c1].astype('f4'); yy2,xx2=np.mgrid[-320:320,-320:320]; rs=cv2.resize(sd.astype('f4'),(480,480),interpolation=cv2.INTER_AREA); mk=np.zeros((640,640),'f4'); mk[80:560,80:560]=np.clip((rs+190)/40,0,1)*np.clip((45-rs)/30,0,1); k3=np.ones((3,3),'u1')
for i in range(9):
    g=cv2.GaussianBlur(q,(0,0),3); L=cv2.Laplacian(g,cv2.CV_32F,ksize=3); sl=np.hypot(cv2.Sobel(g,cv2.CV_32F,1,0),cv2.Sobel(g,cv2.CV_32F,0,1))/40; w=np.clip((sl-.45)/.35,0,1)*mk*.55
    q=(q+w.astype('f4')*np.where(L<0,cv2.dilate(q,k3)-q,cv2.erode(q,k3)-q)).astype('f4')
q=cv2.GaussianBlur(q,(0,0),.9); z5[c0:c1,c0:c1]=q; z5.astype('f4').tofile('raw/d_near.f'); np.save('data/lico5.npy',q)
# trees do not stand on the walls
f5=cv2.resize(veg[640:1408,640:1408].astype('f4'),(1536,1536),interpolation=cv2.INTER_LINEAR); zz=cv2.GaussianBlur(z5[768:2304,768:2304],(0,0),1.5); sl=np.hypot(*np.gradient(zz,5.)); sl=cv2.dilate(sl.astype('f4'),np.ones((3,3)))
rr=cv2.resize(sd.astype('f4'),(480,480),interpolation=cv2.INTER_AREA); far=np.ones((1536,1536),'f4'); far[528:1008,528:1008]=np.clip((-rr-215)/40,0,1); f5=np.maximum(f5,.11*far); f5*=1-np.clip((sl-.85)/.45,0,1); veg=np.maximum(veg,.11); veg[640:1408,640:1408]=cv2.resize(f5,(768,768),interpolation=cv2.INTER_AREA); veg.astype('f4').tofile('raw/forest.f')
c=512; p=[z[512-int(r*np.sin(t)/15), 512+int(r*np.cos(t)/15)] for t in (0,np.pi/2,np.pi,3*np.pi/2,5*np.pi/4) for r in (0,200,400,500,600,700,900,1200)]; print(np.round(np.array(p).reshape(5,8)))
im=Image.new('L',(2048,2048),0); dr=ImageDraw.Draw(im); ft=ImageFont.truetype(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'fonts/InterDisplay-Black.otf'),300)
t='MOUNT LICO'; w=dr.textlength(t,font=ft); dr.text(((2048-w)/2,860),t,font=ft,fill=255); im.save('raw/text.png'); np.array(im).tofile('raw/text.a')
