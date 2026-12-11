import numpy as np, wave, subprocess
sr=44100
def T(sec): return np.arange(int(sr*sec))/sr
def save(name,x):
    x=x/np.abs(x).max()*0.89
    f=np.ones_like(x); n=int(sr*.15); f[-n:]=np.linspace(1,0,n); x*=f
    w=wave.open(f'/tmp/{name}.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((x*32767).astype('<i2').tobytes()); w.close()
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'/tmp/{name}.wav','-c:a','libopus','-b:a','64k',f'/home/user/ach/snd/unlock_{name}.ogg'],check=True)
def tone(t,f,start,dec,parts=((1,1),),att=300):
    a=t-start; m=a>=0; x=np.zeros_like(t); aa=a[m]
    for h,g in parts: x[m]+=g*np.sin(2*np.pi*f*h*aa)
    x[m]*=np.exp(-aa*dec)*(1-np.exp(-aa*att)); return x
import os; os.makedirs('/home/user/ach/snd',exist_ok=True)
# crystal: high glassy arpeggio
t=T(1.8); x=sum(tone(t,f,s,2.2,((1,1),(2.76,.3),(5.4,.12))) for f,s in [(1046.5,0),(1318.5,.08),(1568,.16),(2093,.24)]); save('crystal',x)
# arcade: square-wave 8-bit rising jingle
t=T(0.9); x=np.zeros_like(t)
for i,f in enumerate([523.25,659.25,783.99,1046.5,1318.5]):
    s=i*.08; e=s+(.08 if i<4 else .35); m=(t>=s)&(t<e); x[m]+=np.sign(np.sin(2*np.pi*f*(t[m]-s)))*.5*np.exp(-(t[m]-s)*(1 if i<4 else 5))
save('arcade',x)
# fanfare: brass-like chord swell (saw-ish harmonics)
t=T(1.6); br=tuple((h,1/h) for h in range(1,8))
x=tone(t,392,0,3,br,60)*.6+tone(t,523.25,.12,2.5,br,60)*.6
x+=sum(tone(t,f,.28,1.6,br,40)*.5 for f in [523.25,659.25,783.99]); save('fanfare',x)
# soft: gentle low marimba two-note
t=T(1.4); mar=((1,1),(4,.25),(10,.05))
x=tone(t,392,0,4,mar)+tone(t,587.33,.15,3.5,mar); save('soft',x)
