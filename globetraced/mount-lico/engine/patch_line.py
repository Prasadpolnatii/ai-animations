"""patch_line.py OLD.mp3 LINE.mp3 OUT.wav : swap one sentence of the narration (55.0-57.2 s) for a new take, level and tone matched"""
import sys,subprocess,numpy as np
from scipy.signal import welch,firwin2,fftconvolve
SR=48000; rd=lambda f,af='anull':np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-af',af,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,'f4').astype('f8')
def span(x,th=.012):
    e=np.sqrt(np.convolve(x*x,np.ones(480)/480,'same')); i=np.where(e>th*e.max()/.12)[0]; return i[0],i[-1]
o=rd(sys.argv[1]); a,b=int(54.95*SR),int(57.30*SR); s=o[a:b]; i,j=span(s,.006); print('old line',round(54.95+i/SR,2),round(54.95+j/SR,2))
n=rd(sys.argv[2]); p,q=span(n,.006); d=(q-p)/SR; room=57.06-(54.95+i/SR); k=max(1.,d/room); print('new',round(d,2),'s, room',round(room,2),'speed',round(k,3))
if k>1: n=rd(sys.argv[2],f'atempo={k:.4f}'); p,q=span(n,.006)
n=n[max(0,p-int(.02*SR)):q+int(.06*SR)]
ref=np.concatenate([o[int(52.6*SR):int(54.6*SR)],s[i:j]]); f,A=welch(ref,SR,nperseg=2048); _,B=welch(n,SR,nperseg=2048); sm=lambda z:np.convolve(np.pad(np.log(z+1e-12),12,'edge'),np.ones(25)/25,'valid')
g=np.clip(np.exp(.5*(sm(A)-sm(B))),.5,2); g/=np.exp(np.mean(np.log(g[4:200]))); g[f>9000]=1; h=firwin2(1025,f/f[-1],g); n=fftconvolve(n,h)[512:512+len(n)]
rms=lambda x:np.sqrt(np.mean(x[np.abs(x)>.02*np.abs(x).max()]**2)); n*=rms(s[i:j])/rms(n)
fd=int(.012*SR); n[:fd]*=np.linspace(0,1,fd); n[-fd*3:]*=np.linspace(1,0,fd*3)
out=o.copy(); st=a+i-int(.02*SR); m0=a+max(0,i-int(.05*SR)); m1=a+min(len(s),j+int(.08*SR)); fl=o[int(54.68*SR):int(54.86*SR)]; room_tone=np.resize(np.concatenate([fl,fl[::-1]]),m1-m0); env=np.ones(m1-m0); env[:480]=np.linspace(0,1,480); env[-480:]=np.linspace(1,0,480); out[m0:m1]=o[m0:m1]*(1-env)+room_tone*env; out[st:st+len(n)]+=n
print('new line',round(st/SR,2),round((st+len(n))/SR,2),'next sentence starts 57.39')
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','pcm_s24le',sys.argv[3]],input=out.astype('f4').tobytes())
