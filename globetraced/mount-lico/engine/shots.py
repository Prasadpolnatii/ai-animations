"""Camera plan, timed to the narration. Writes frames.txt for globe.cpp and gives compose.py the same camera."""
import numpy as np, sys
from scipy.interpolate import PchipInterpolator as Pc
FPS=30; DUR=65.0
# each 3D shot: keys (t, target x,y,z, distance m, pitch down deg, heading deg, fov) + fades {name:[(t,v)...]}
C=(40,20,930)
SHOTS=[
 dict(k='globe',a=0,b=19.05,keys=[
  (0.0,*C,3900,84,-14,40),(3.7,*C,2700,80,-4,40),(4.6,*C,9000,86,0,40),(5.9,0,0,500,1.6e6,89,0,38),(6.9,0,0,0,1.18e7,89.5,0,36),(7.7,0,0,0,9.0e6,89.5,0,36),
  (8.9,40000,-150000,0,2.5e6,86,0,38),(9.6,0,-20000,300,2.4e5,74,4,40),(10.5,60,-250,800,7600,38,6,42),(11.5,60,-200,800,5200,27,2,42),
  (12.8,40,20,880,2250,11,34,42),(14.9,40,20,880,1950,8,78,42),(16.4,40,20,900,1850,20,104,42),(17.9,40,20,960,1550,47,122,42),(19.05,40,20,960,1350,55,130,42)],
  ring=[(0,0),(1.9,0),(2.4,1),(3.6,.8),(4.4,0),(9.9,0),(10.5,.9),(12.2,0),(17.4,0),(17.95,1),(19.05,.6)],
  moz=[(0,0),(7.5,0),(8.0,1),(9.2,.9),(9.7,0)],txt=[(0,0),(10.1,0),(10.5,1),(12.0,1),(12.7,0)]),
 dict(k='wall',a=19.05,b=25.0,keys=[(19.05,-330,-330,800,900,-9,50,46),(22.3,-340,-380,785,760,-2,42,46),(25.0,-335,-395,775,640,3,37,46)]),
 dict(k='far',a=25.0,b=29.4,keys=[(25.0,40,0,800,4300,9,58,30),(27.0,40,0,820,3900,10,64,30),(29.4,40,20,860,3100,13,74,30)]),
 dict(k='years',a=29.4,b=32.75,keys=[(29.4,*C,2000,34,150,42),(32.75,*C,1650,20,48,42)]),
 dict(k='back',a=57.0,b=65.0,keys=[(57.0,60,40,960,330,70,20,46),(59.6,*C,1500,40,45,44),(61.1,-150,-150,850,1500,9,48,46),(62.6,-60,-60,900,1900,20,35,44),(63.4,*C,2500,60,10,42),(65.0,*C,3900,84,-14,40)],
  ring=[(57,0),(63.1,0),(63.7,.9),(64.6,.5),(65,0)]),
]
def shot(t):
    for s in SHOTS:
        if s['a']<=t<s['b'] or (t>=DUR-1e-6 and s['b']>=DUR): return s
def cam(s,t):
    k=np.array(s['keys'],float); T=k[:,0]; v=k[:,1:].copy(); v[:,3]=np.log(v[:,3]); p=Pc(T,v,axis=0)(np.clip(t,T[0],T[-1]))
    tx,ty,tz,ld,pi,he,fov=p; d=np.exp(ld); pi=np.radians(pi); he=np.radians(he); h=np.array([np.sin(he),np.cos(he),0]); z=np.array([0,0,1.])
    fw=h*np.cos(pi)-z*np.sin(pi); up=h*np.sin(pi)+z*np.cos(pi); at=np.array([tx,ty,tz]); return at-fw*d,at,up,fov
def fade(s,n,t):
    f=s.get(n); 
    if not f: return 0.
    x,y=zip(*f); i=np.interp(t,x,y); return float(i)
def project(c,p,W,H):
    o,at,up,fov=c; f=(at-o)/np.linalg.norm(at-o); r=np.cross(f,up); r/=np.linalg.norm(r); u=np.cross(r,f); q=np.asarray(p,float)-o; z=q@f; k=H/2/np.tan(np.radians(fov)/2); return W/2+q@r/z*k,H/2-q@u/z*k,z
def frames(out,fps=FPS,only=None):
    ids=[]
    with open(out,'w') as f:
        for i in range(int(round(DUR*fps))):
            t=i/fps; s=shot(t)
            if s is None or (only and i not in only): continue
            o,at,up,fov=cam(s,t); cl=float(np.clip((o[2]-14000)/60000,0,1)); f.write(' '.join(f'{x:.6g}' if abs(x)<1e4 else f'{x:.1f}' for x in (*o,*at,*up,fov,fade(s,'moz',t),fade(s,'ring',t),fade(s,'txt',t),cl,1,.8))+'\n'); ids.append(i)
    return ids
if __name__=='__main__':
    only=[int(float(x)*FPS) for x in sys.argv[2:]] or None; ids=frames(sys.argv[1],only=only); print(len(ids),'frames'); open(sys.argv[1]+'.ids','w').write(' '.join(map(str,ids)))
