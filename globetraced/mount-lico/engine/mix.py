"""mix.py SND_DIR VO.mp3 OUT.wav : narration, ducked score, effects; master about -14.5 LUFS, true peak under -1.2"""
import sys,subprocess,numpy as np,re
from scipy.signal import butter,sosfilt
from scipy.ndimage import maximum_filter1d,uniform_filter1d
SR=48000; D=65.0; N=int(SR*D); snd,vo,out=sys.argv[1:4]
def load(f,af=None):
    r=subprocess.run(['ffmpeg','-v','error','-i',f]+(['-af',af] if af else [])+['-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True); return np.frombuffer(r.stdout,'f4').reshape(-1,2).astype('f8')
def lufs(x):
    p=subprocess.run(['ffmpeg','-nostats','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','ebur128=peak=true','-f','null','-'],input=x.astype('f4').tobytes(),capture_output=True).stderr.decode()[-900:]; return float(re.search(r'I:\s+(-?[\d.]+)',p)[1]),float(re.search(r'Peak:\s+(-?[\d.]+)',p)[1])
db=lambda x:10**(x/20)
fit=lambda x:np.vstack([x,np.zeros((max(0,N-len(x)),2))])[:N]
v=fit(load(vo,'highpass=f=70,equalizer=f=220:t=q:w=1:g=-1.5,equalizer=f=3600:t=q:w=1.2:g=2,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=140,afade=t=out:st=64.0:d=0.2')); v*=db(-16-lufs(v)[0])
m=fit(load(snd+'/lico_score.wav')); m*=db(-22-lufs(m)[0])
e=uniform_filter1d(maximum_filter1d(np.abs(v).max(1),int(.25*SR)),int(.18*SR)); m*=(1-.42*np.clip(e/.10,0,1))[:,None]
FX=[# time of the sound's loudest moment, file, peak dB, start trim, max length
 (.05,'j_boom',-13,3),(2.05,'m_sparkle',-22,1.8),(4.5,'m_whoosh-cinematic',-15,4),(6.95,'j_boom',-15,3),(8.0,'m_sparkle',-24,1.8),(9.75,'m_whoosh-cinematic',-14,4),(10.55,'j_thud',-13,.6),(12.4,'j_whoosh_long',-20,1.1),(17.95,'m_impact-bass-1',-16,2.1),
 (19.08,'j_whoosh_short',-19,.5),(21.05,'j_thud',-17,.6),(23.2,'j_thud',-17,.6),(25.0,'j_whoosh_long',-22,1.1),(29.4,'j_whoosh_short',-20,.5),(31.92,'j_thud',-14,.6),(32.77,'m_whoosh',-19,.6),(35.95,'m_whoosh',-21,.6),(39.25,'m_whoosh-cinematic',-20,3),(43.75,'j_whoosh_short',-23,.5),(46.65,'j_whoosh_long',-23,1.1),
 (50.9,'m_whoosh',-24,.6),(52.7,'m_impact-bass-2',-12,2.6),(53.95,'j_thud',-19,.6),(55.35,'j_thud',-16,.6),(57.02,'j_whoosh_long',-20,1.1),(61.1,'j_boom',-18,3),(63.2,'m_whoosh-cinematic',-20,3),(63.3,'j_boom',-15,1.7)]
FX+=[(30.0+1.9*k/6.9999,'j_tick',-24,.05) for k in range(1,7)]
f=np.zeros((N,2)); import os
for t,n,g,d in FX:
    p=f'{snd}/{n}'; p+='.wav' if os.path.exists(p+'.wav') else '.mp3'; x=load(p)[:int(3*SR)] if 'cinematic' in n else load(p); k=int(np.abs(x).max(1).argmax()); x=x/np.abs(x).max()*db(g); i=int(t*SR)-k
    if i<0: x=x[-i:]; i=0
    x=x[:min(int(d*SR)+k,N-i)].copy(); q=min(len(x),int(.08*SR)); x[-q:]*=np.linspace(1,0,q)[:,None]; f[i:i+len(x)]+=x
# places: wind outside, birds and water inside the forest (made here, no samples)
rng=np.random.default_rng(3); t=np.arange(N)/SR; amb=np.zeros((N,2)); bp=lambda x,a,b:sosfilt(butter(2,[a,b],'band',fs=SR,output='sos'),x)
gate=lambda a,b,r=.25:np.clip((t-a)/r,0,1)*np.clip((b-t)/r,0,1)
for c in(0,1):
    w=rng.standard_normal(N); wind=bp(w,180,900)*(.6+.4*np.sin(2*np.pi*.17*t+c)); amb[:,c]+=wind/np.std(wind)*db(-43)*(gate(11.5,39.2)+gate(57.2,64)*.8)
    st=bp(rng.standard_normal(N),900,4200)*(.7+.3*sosfilt(butter(1,7,fs=SR,output='sos'),rng.standard_normal(N))*30); amb[:,c]+=st/np.std(st)*db(-45)*gate(46.6,57.1); lv=bp(rng.standard_normal(N),2500,7000); amb[:,c]+=lv/np.std(lv)*db(-52)*gate(39.2,57.1)
for k in range(26):
    a=rng.uniform(39.3,56.4); n=int(rng.uniform(.07,.2)*SR); q=np.arange(n)/SR; f0=rng.uniform(2100,4300); fr=f0*(1+rng.uniform(-.25,.35)*q/q[-1]); x=np.sin(2*np.pi*np.cumsum(fr)/SR)*np.sin(np.pi*q/q[-1])**2; g=db(rng.uniform(-40,-32)); pn=rng.uniform(.2,.8)
    for r in range(rng.integers(1,4)):
        i=int((a+r*.24)*SR); amb[i:i+n,0]+=x*g*pn; amb[i:i+n,1]+=x*g*(1-pn)
x=v+m+f+amb
for _ in range(3):
    x*=db(-14.5-lufs(x)[0]); pk=maximum_filter1d(np.abs(x).max(1),int(.004*SR)); g=np.minimum(1,db(-2.2)/np.maximum(pk,1e-9)); g=uniform_filter1d(-maximum_filter1d(-g,int(.006*SR)),int(.006*SR)); x*=np.minimum(g,1)[:,None]
print('master',lufs(x),'voice',lufs(v)[0],'music',lufs(m)[0],'fx',lufs(f)[0])
p=subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','pcm_s24le',out],input=x.astype('f4').tobytes())
