"""Overlays and AI stills on top of the 3D frames, one picture at a time, at any size.
   compose.py FRAMES_DIR AI_DIR W H first last OUT.mp4   (frames named %05d.ppm by picture number)"""
import sys,json,os,subprocess,math
import numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shots import cam,shot,project,FPS,DUR
HERE=os.path.dirname(os.path.abspath(__file__)); GOLD=(245,199,54); WHITE=(255,255,255); NAVY=(8,14,30)
FD='/usr/share/fonts/opentype/inter/' if os.path.exists('/usr/share/fonts/opentype/inter/') else os.path.join(HERE,'fonts/')
_f={}
def font(w,s):
    k=(w,int(s)); 
    if k not in _f: _f[k]=ImageFont.truetype(FD+f'InterDisplay-{w}.otf',int(s))
    return _f[k]
def ease(x): x=min(max(x,0),1); return x*x*(3-2*x)
def pop(t,a,b,i=.18,o=.18): return 0 if t<a or t>b else min(ease((t-a)/i),ease((b-t)/o))
# AI stills: a,b, file, camera drift (zoom from,to, pan x, pan y), parallax strength
AI=[(32.75,35.95,'climbers',1.04,1.13,0,-.03,.022),(35.95,39.2,'climb_up',1.12,1.03,.0,.03,.022),(39.2,43.75,'forest',1.02,1.16,0,0,.030),(43.75,46.65,'butterfly',1.10,1.03,.02,0,.020),
    (46.65,50.9,'stream',1.03,1.12,-.02,.02,.028),(50.9,53.95,'pot',1.02,1.16,0,.02,.026),(53.95,57.0,'pots',1.13,1.03,.03,0,.026)]
_c={}
def ai(t,W,H,d):
    for a,b,n,z0,z1,px,py,par in AI:
        if a<=t<b: break
    else: return None
    if n not in _c:
        _c.clear(); im=cv2.imread(f'{d}/{n}.png')[...,::-1]; dp=cv2.imread(f'{d}/{n}_depth.png',0).astype('f4')/255; s=1.0*H/im.shape[0]
        im=cv2.resize(im,None,fx=s,fy=s,interpolation=cv2.INTER_LANCZOS4 if s>1 else cv2.INTER_AREA); dp=cv2.GaussianBlur(cv2.resize(dp,(im.shape[1],im.shape[0])),(0,0),H*.004); _c[n]=(im,dp)
    im,dp=_c[n]; h,w=im.shape[:2]; k=(t-a)/(b-a); k=k*.85+.15*ease(k); z=z0+(z1-z0)*k; s=max(W/w,H/h)*z; sw=(k-.5)*2
    yy,xx=np.mgrid[0:H,0:W].astype('f4'); X=(xx-W/2)/s+w/2+px*w*sw*.5; Y=(yy-H/2)/s+h/2+py*h*sw*.5
    D=cv2.remap(dp,X,Y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)-.5
    X+=D*par*w*sw+0*Y; q=1-D*par*1.6*k; X=w/2+(X-w/2)*q; Y=h/2+(Y-h/2)*q
    return cv2.remap(im,X,Y,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
CAP=json.load(open(os.path.join(HERE,'captions.json')))   # [start,end,[[word,start,gold],...]]
def text(dr,xy,s,f,fill,u,anchor='mm',stroke=True,a=1.):
    x,y=xy
    if stroke: dr.text((x,y+u*.10),s,font=f,fill=(0,0,0,int(150*a)),anchor=anchor,stroke_width=int(u*.13),stroke_fill=(0,0,0,int(110*a)))
    dr.text((x,y),s,font=f,fill=(*fill,int(255*a)),anchor=anchor)
def pill(dr,cx,y,s,W,a,dot=True):
    f=font('SemiBold',W*.030); w=dr.textlength(s,font=f); p=W*.022; h=W*.054; x0=cx-w/2-p-(W*.02 if dot else 0)
    dr.rounded_rectangle((x0,y-h/2,cx+w/2+p,y+h/2),h/2,fill=(*NAVY,int(190*a)))
    if dot: r=W*.007; dr.ellipse((x0+p*.8-r,y-r,x0+p*.8+r,y+r),fill=(*GOLD,int(255*a)))
    dr.text((cx+(0 if not dot else 0),y),s,font=f,fill=(255,255,255,int(255*a)),anchor='mm')
def statue(h):   # simplified Statue of Liberty on its pedestal, to scale: ground to torch = 1 (93 m). (colour, points)
    ped=[(-.15,0),(-.15,.045),(-.125,.045),(-.112,.20),(-.125,.205),(-.125,.235),(-.098,.24),(-.088,.44),(-.105,.45),(-.105,.49),(.105,.49),(.105,.45),(.088,.44),(.098,.24),(.125,.235),(.125,.205),(.112,.20),(.125,.045),(.15,.045),(.15,0)]
    robe=[(-.072,.49),(-.066,.60),(-.074,.70),(-.105,.715),(-.112,.775),(-.082,.785),(-.052,.805),(-.026,.818),(-.026,.832),(.024,.832),(.030,.818),(.050,.822),(.080,.885),(.092,.945),(.112,.940),(.104,.870),(.082,.800),(.066,.760),(.062,.68),(.068,.60),(.074,.49)]
    head=[(-.026,.828),(-.030,.862),(-.062,.892),(-.028,.880),(-.040,.918),(-.012,.888),(-.002,.930),(.008,.888),(.034,.918),(.024,.880),(.054,.892),(.026,.862),(.024,.828)]
    torch=[(.082,.944),(.090,.962),(.120,.958),(.122,.940)]; fl=[(.090,.962),(.086,.978),(.104,1.0),(.120,.976),(.118,.958)]
    f=lambda L:[(x*h,-y*h) for x,y in L]
    return [((214,203,184),f(ped)),((126,190,170),f(robe)),((126,190,170),f(head)),((126,190,170),f(torch)),((255,206,84),f(fl))]
def overlay(t,W,H):
    S=2 if W<1000 else 1; w,h=W*S,H*S; im=Image.new('RGBA',(w,h),(0,0,0,0)); dr=ImageDraw.Draw(im); s=shot(t); c=cam(s,t) if s else None; u=w*.074
    # country name on the globe
    a=pop(t,8.0,9.35)
    if a and c is not None:
        x,y,z=project(c,(-60000,330000,-9000),w,h); text(dr,(w*.55,y),'MOZAMBIQUE',font('Black',w*.066),GOLD,u,a=a)
        text(dr,(w*.55,y+w*.058),'south-east Africa',font('SemiBold',w*.034),WHITE,u*.5,a=a)
    # what the scientist saw: map search box
    a=pop(t,4.75,6.75)
    if a:
        y=h*.16; ww=w*.70; hh=w*.095; dr.rounded_rectangle((w/2-ww/2,y-hh/2,w/2+ww/2,y+hh/2),hh/2,fill=(255,255,255,int(238*a))); f=font('SemiBold',w*.040); full='15.79° S, 37.36° E'; n=int(len(full)*min(max((t-4.9)/.9,0),1)); x0=w/2-ww/2+w*.10
        r=w*.016; cx=w/2-ww/2+w*.052; dr.ellipse((cx-r,y-r-r*.2,cx+r,y+r-r*.2),outline=(60,70,90,int(255*a)),width=max(2,int(w*.006))); dr.line((cx+r*.7,y+r*.5,cx+r*1.5,y+r*1.3),fill=(60,70,90,int(255*a)),width=max(2,int(w*.007)))
        dr.text((x0,y),full[:n]+('|' if int(t*4)%2 else ''),font=f,fill=(25,32,48,int(255*a)),anchor='lm')
    # height comparison, to scale in the 3D scene
    if s and s['k']=='wall' and t>19.8:
        base=np.array(BASE); g=ease((t-20.0)/1.1); a=pop(t,19.8,25.1); p=lambda q:project(c,q,w,h); x0,y0,_=p(base); x1,y1,_=p(base+[0,0,125*g]); lw=max(2,int(w*.009))
        for col,ww in(((0,0,0,int(130*a)),lw*2),((*GOLD,int(255*a)),lw)):
            dr.line((x0,y0,x1,y1),fill=col,width=ww); dr.line((x0-w*.03,y0,x0+w*.03,y0),fill=col,width=ww); dr.line((x1-w*.03,y1,x1+w*.03,y1),fill=col,width=ww)
        if t>20.5: text(dr,(x1+w*.02,y1-w*.055),'125 m +',font('Black',w*.075),GOLD,u,a=a)
        a2=pop(t,22.8,25.1,.3)
        if a2:
            b2=base+np.array(ALONG)*105; X,Y,_=p(b2); X2,Y2,_=p(b2+[0,0,93]); hp=(Y-Y2)*ease((t-22.8)/.5); 
            for ow in (1,0):
                for col,L in statue(hp):
                    L=[(X+q,Y+r) for q,r in L]
                    if ow: dr.line(L+L[:2],fill=(16,30,44,int(235*a2)),width=int(w*.012),joint='curve')
                    else: dr.polygon(L,fill=(*col,int(255*a2)))
            text(dr,(X,Y+w*.042),'93 m',font('Black',w*.052),WHITE,u*.7,a=a2)
    # locals
    a=pop(t,25.5,29.2)
    if a: pill(dr,w/2,h*.13,'Alto Molócuè, Mozambique',w,a)
    # years
    if 29.6<t<32.7:
        a=pop(t,29.6,32.7); y=2012+min(6,int(max(0,(t-30.0))/1.9*6.999)); text(dr,(w/2,h*.17),str(y),font('Black',w*.21),GOLD if y==2018 else WHITE,u*1.6,a=a); 
        x0,x1=w*.24,w*.76; yy=h*.255; k=min(1,max(0,(t-30.0)/1.9)); dr.line((x0,yy,x1,yy),fill=(255,255,255,int(110*a)),width=max(2,int(w*.007))); dr.line((x0,yy,x0+(x1-x0)*k,yy),fill=(*GOLD,int(255*a)),width=max(2,int(w*.011)))
    a=pop(t,55.3,56.95)
    if a: text(dr,(w/2,h*.17),'~400',font('Black',w*.20),GOLD,u*1.6,a=a); text(dr,(w/2,h*.17+w*.13),'YEARS OLD?',font('Black',w*.062),WHITE,u*.8,a=a)
    # honesty label on every AI picture
    if any(q[0]<=t<q[1] for q in AI):
        s2='AI illustration, not the real species' if 43.75<=t<46.65 else 'AI recreation'; f=font('SemiBold',w*.026); ww=dr.textlength(s2,font=f); dr.rounded_rectangle((w*.045,h*.052,w*.045+ww+w*.036,h*.052+w*.048),w*.024,fill=(*NAVY,150)); dr.text((w*.063,h*.052+w*.024),s2,font=f,fill=(255,255,255,225),anchor='lm')
    # captions
    for a0,b0,ws in CAP:
        if a0<=t<b0 and ws[0][0]!='called':   # the name lies on the land here
            f=font('Black',w*.076); sp=dr.textlength(' ',font=f); rows=[[]]; x=0
            for q in ws:
                l=dr.textlength(q[0],font=f)
                if x and x+l>w*.84: rows.append([]); x=0
                rows[-1].append((q,l)); x+=l+sp
            y=h*.70-(len(rows)-1)*w*.046
            for r in rows:
                tw=sum(l for _,l in r)+sp*(len(r)-1); x=(w-tw)/2
                for q,l in r:
                    k=ease((t-q[1]+.03)/.12)
                    if k>0: text(dr,(x+l/2,y+(1-k)*w*.018),q[0],f,GOLD if q[2] else WHITE,u,a=k)
                    x+=l+sp
                y+=w*.092
            break
    # watermark
    f=font('Bold',w*.028); dr.text((w*.955,h*.945),'@GlobeTraced',font=f,fill=(255,255,255,165),anchor='rm')
    if S>1: im=im.resize((W,H),Image.LANCZOS)
    return np.asarray(im)
BASE=(-560,-380,640); ALONG=(.63,-.77,0)
if os.path.exists(os.path.join(HERE,'anchor.json')): BASE,ALONG=json.load(open(os.path.join(HERE,'anchor.json')))
CUT=[19.05,25.0,29.4,32.75,35.95,39.2,43.75,46.65,50.9,53.95,57.0]
def finish(im,t,W,H):
    x=im.astype('f4')
    if not hasattr(finish,'v') or finish.v.shape[:2]!=(H,W):
        yy,xx=np.mgrid[-1:1:H*1j,-1:1:W*1j]; finish.v=(1-.20*np.clip((xx**2+yy**2)/2,0,1)**1.4).astype('f4')[...,None]
    d=min([t-c for c in CUT if t>=c-1e-6] or [9]); x=x*finish.v*(1+.35*max(0,1-d/.13))
    return np.clip(x,0,255)
def picture(i,fd,ad,W,H):
    t=i/FPS; im=ai(t,W,H,ad)
    if im is None:
        im=cv2.imread(f'{fd}/{i:05d}.ppm')
        if im is None: raise SystemExit(f'missing frame {i}')
        im=im[...,::-1]
        if im.shape[:2]!=(H,W): im=cv2.resize(im,(W,H),interpolation=cv2.INTER_LANCZOS4)
    x=finish(im,t,W,H); o=overlay(t,W,H).astype('f4'); a=o[...,3:]/255; return (x*(1-a)+o[...,:3]*a+.5).clip(0,255).astype('u1')
if __name__=='__main__':
    fd,ad,W,H,a,b,out=sys.argv[1],sys.argv[2],*map(int,sys.argv[3:7]),sys.argv[7]
    if out.endswith('.mp4'):
        p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset',os.environ.get('PRESET','medium'),'-crf',os.environ.get('CRF','17'),'-g','30','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',out],stdin=subprocess.PIPE)
        for i in range(a,b): p.stdin.write(picture(i,fd,ad,W,H).tobytes())
        p.stdin.close(); sys.exit(p.wait())
    for i in sys.argv[8:]: Image.fromarray(picture(int(i),fd,ad,W,H)).save(out%int(i))
