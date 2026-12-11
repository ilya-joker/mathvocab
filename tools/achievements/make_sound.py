import numpy as np, wave
sr=44100; T=1.6; t=np.arange(int(sr*T))/sr; out=np.zeros_like(t)
def bell(f0,start,amp,dec=1.6):
    tt=t-start; m=tt>=0; x=np.zeros_like(t); a=tt[m]
    env=np.exp(-a*dec)*(1-np.exp(-a*400))
    for k,(h,g) in enumerate([(1,1),(2.0,.35),(3.01,.18),(4.2,.08)]):
        x[m]+=g*np.sin(2*np.pi*f0*h*a)*np.exp(-a*dec*(1+k*.8))
    x[m]*=env/ np.exp(-a*dec); return amp*x
# soft swoosh: band-limited noise rising
rng=np.random.default_rng(3); n=rng.standard_normal(len(t))
sw=np.zeros_like(t); L=int(sr*.35)
nn=n[:L]; k=np.fft.rfft(nn); fr=np.fft.rfftfreq(L,1/sr); k*=np.exp(-((fr-2500)/1800)**2); nn=np.fft.irfft(k,L)
env=np.sin(np.pi*np.linspace(0,1,L))**2; sw[:L]=nn/np.abs(nn).max()*env*.18
out+=sw
out+=bell(659.25,.12,.45)   # E5
out+=bell(987.77,.24,.40)   # B5
out+=bell(1318.5,.36,.30,2.0) # E6
out/=np.abs(out).max()*1.12
fade=np.ones_like(t); fade[-int(sr*.2):]=np.linspace(1,0,int(sr*.2)); out*=fade
w=wave.open('/home/user/ach/unlock.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
w.writeframes((out*32767).astype('<i2').tobytes()); w.close()
