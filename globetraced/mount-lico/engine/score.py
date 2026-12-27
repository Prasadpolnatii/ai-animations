"""Original score for the Short (no samples, no licence needed): low drone, slow strings, soft piano, pulse; follows the story."""
import numpy as np; from scipy.signal import butter,sosfilt,fftconvolve; from scipy.io import wavfile
import sys; SR=48000; D=66; N=SR*D; t=np.arange(N)/SR; rng=np.random.default_rng(4); L=np.zeros(N); R=np.zeros(N)
hz=lambda m:440*2**((m-69)/12)
def add(x,at,pan=0,g=1.):
    i=int(at*SR); 
    if i>=N: return
    x=x[:N-i]; L[i:i+len(x)]+=x*g*np.sqrt((1-pan)/2); R[i:i+len(x)]+=x*g*np.sqrt((1+pan)/2)
def lp(x,f,o=2): return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x)
def pad(m,at,d,g,bright=900):
    n=int(d*SR); q=np.arange(n)/SR; e=np.minimum(1,q/1.6)*np.minimum(1,(d-q)/1.8)
    for pan in(-.6,.6):
        x=sum(sum(np.sin(2*np.pi*hz(m)*k*(1+dt)*q+rng.uniform(0,6.28)+.002*np.sin(2*np.pi*4.7*q)*k)/k**1.25 for k in range(1,9)) for dt in(-.0022,.0004,.0026)); add(lp(x*e,bright),at,pan,g)
def piano(m,at,g,d=3.5):
    q=np.arange(int(d*SR))/SR; x=sum(np.sin(2*np.pi*hz(m)*k*np.sqrt(1+.0004*k*k)*q)*np.exp(-q*(1.1+.55*k))/k**1.5 for k in range(1,8)); x*=np.minimum(1,q/.004); add(lp(x,3200),at,rng.uniform(-.35,.35),g)
def pulse(at,g,m=33): q=np.arange(int(.5*SR))/SR; add(np.sin(2*np.pi*hz(m)*q)*np.exp(-q*9)*np.minimum(1,q/.006),at,0,g)
# A minor, opening to F/C at the forest, D minor for the pots
CH=[(0,7,[45,52,60,64]),(6.6,5.4,[41,53,60,65]),(11.4,7.8,[45,52,59,64]),(19,6.4,[43,50,59,62]),(25,5,[40,52,59,64]),(29.4,3.9,[41,53,60,64]),(32.7,6.9,[45,57,60,64]),(39.2,4.8,[41,57,60,69]),(43.6,3.6,[48,55,64,67]),(46.7,6.2,[38,50,57,65]),(52.5,5,[38,53,57,62]),(57,6.4,[41,53,60,64]),(62.8,3.2,[45,52,59,64])]
for a,d,ms in CH:
    bright=1500 if 39<a<46 else 650 if 46<a<56 else 950
    for j,m in enumerate(ms): pad(m,max(0,a-.5),d+1.6,.020 if j else .034,bright)
mel=[(0.1,76),(1.95,72),(3.8,71),(6.95,77),(8.9,72),(11.6,76),(13.9,71),(17.9,79),(39.35,77),(40.2,81),(40.95,84),(41.9,81),(43.9,79),(44.6,84),(45.5,88),(46.9,74),(48.7,69),(51.2,65),(52.7,62),(54.0,65),(55.1,69),(57.4,72),(59.1,77),(61.1,76),(63.25,69)]
for a,m in mel: piano(m,a,.10); piano(m-12,a+.02,.05)
for i in range(int((39.2-19)/.5)): a=19+i*.5; pulse(a,.10+.07*(i%4==0)+.09*max(0,(a-29.4)/9.8))
for i in range(int((62.5-57.4)/.5)): pulse(57.4+i*.5,.12+.06*(i%4==0))
dr=lp(rng.standard_normal(N),110)*.5+np.sin(2*np.pi*55*t)*.10*(1+.3*np.sin(2*np.pi*.11*t)); g=np.interp(t,[0,3,19,39,40,46,48,57,62.6,64.8,66],[.5,.8,.8,1,.3,.3,1,1,.8,.4,0]); L+=dr*g*.22; R+=np.roll(dr,2100)*g*.22
q=np.arange(int(2.6*SR))/SR; ir=lp(rng.standard_normal(len(q))*np.exp(-q*2.3),4200); ir/=np.sqrt((ir**2).sum())
L=L+.34*fftconvolve(L,ir)[:N]; R=R+.34*fftconvolve(R,np.roll(ir,700))[:N]
x=np.stack([L,R],1)*np.minimum(1,t/.25)[:,None]; x*=np.clip((65.3-t)/1.2,0,1)[:,None]; x/=np.abs(x).max()/.7; wavfile.write(sys.argv[1],SR,(x*32767).astype('i2'))
