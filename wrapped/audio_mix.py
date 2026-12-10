# Audio for wrapped/wrapped.html. Input: sage.mp3 (Ritviz - Sage, not committed) in the working directory.
# Outputs wr_raw.wav (music + SFX; master with loudnorm I=-14 TP=-1.5) and wr_fx.wav (SFX only).
# Wrapped reel audio: one continuous cut of Sage (3:13.451 -> end) + light SFX locked to the picture.
import numpy as np, soundfile as sf, subprocess, os
from scipy.signal import butter, sosfilt
SR=48000; T0=193.4514; END=41.4
HB=1.22458; T1=.4592; T2=.9184
g=lambda n,o=0: n*HB+o
if not os.path.exists('sage48.wav'):
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i','sage.mp3','-ar','48000','-ac','2','sage48.wav'],check=True)
x,_=sf.read('sage48.wav'); N=int(round(END*SR)); a=int(round(T0*SR))
mus=x[a:a+N].copy()
t=np.arange(N)/SR
fi=np.clip(t/.05,0,1); fo=np.clip((41.3-t)/1.1,0,1); fo=.5-.5*np.cos(np.pi*fo)
mus*= (fi*fo)[:,None]
rng=np.random.default_rng(11)
sfx=np.zeros(N)
def bp(sig,lo,hi,o=2): return sosfilt(butter(o,[lo,hi],btype='band',fs=SR,output='sos'),sig)
def hp(sig,f,o=2): return sosfilt(butter(o,f,btype='high',fs=SR,output='sos'),sig)
def lp(sig,f,o=2): return sosfilt(butter(o,f,btype='low',fs=SR,output='sos'),sig)
def put(at,sig,amp=1.):
    i=int(round(at*SR));j=min(N,i+len(sig))
    if i<N: sfx[i:j]+=amp*sig[:j-i]
def tick(f=2900,tau=.005,amp=1.):
    n=int(.05*SR);tt=np.arange(n)/SR
    s=.55*np.sin(2*np.pi*f*tt)*np.exp(-tt/tau)+.45*hp(rng.standard_normal(n),1800)*np.exp(-tt/(tau*.45))
    return amp*s/np.max(np.abs(s))
def clunk():
    n=int(.35*SR);tt=np.arange(n)/SR
    s=.5*np.sin(2*np.pi*820*tt)*np.exp(-tt/.022)+.75*np.sin(2*np.pi*150*tt)*np.exp(-tt/.07)+.4*hp(rng.standard_normal(n),900)*np.exp(-tt/.004)
    return s/np.max(np.abs(s))
def clap():
    n=int(.5*SR);tt=np.arange(n)/SR;nz=rng.standard_normal(n)
    crack=hp(nz,2500)*np.exp(-tt/.0025)
    body=bp(nz,900,3200)*np.exp(-tt/.028)
    wood=np.sin(2*np.pi*1380*tt)*np.exp(-tt/.016)+.6*np.sin(2*np.pi*2270*tt)*np.exp(-tt/.011)
    thump=np.sin(2*np.pi*140*tt)*np.exp(-tt/.045)
    s=1.0*crack/np.max(np.abs(crack))+.8*body/np.max(np.abs(body))+.45*wood+.5*thump
    return s/np.max(np.abs(s))
# year digits land on the pickup fill
for at in [.308,.458,.609,.923]: put(at,tick(3300,.004),.10)
# stat numbers land on the kick
for at in [g(3,T1),g(5,T1),g(7,T2)]: put(at,tick(2500,.006),.12)
# slot-machine ratchet: the ones drum of "short films you actually made" (spin() from the page, scene starts at g(12))
def spin(lt,s,L,D,acc=.35,dec=1.1):
    T=L-s;vm=D/(T-acc/2-dec/2)
    if lt<=s: return 0.
    x=lt-s
    if x<acc: return .5*vm/acc*x*x
    d1=.5*vm*acc
    if x<T-dec: return d1+vm*(x-acc)
    if x<T: y=x-(T-dec); return d1+vm*(T-dec-acc)+vm*y-.5*vm/dec*y*y
    return D
S0=g(12); L=[g(14)-S0,g(15)-S0,g(16)-S0]
for col,(Lc,Dc,amp) in enumerate([(L[0],30,.035),(L[1],50,.045),(L[2],70,.075)]):
    prev=0
    for k in range(int(T1*1000),int(Lc*1000)+2):
        lt=k/1000;p=spin(lt,T1,Lc,Dc)
        if int(p)>prev:
            prev=int(p);put(S0+lt,tick(2700+col*350+rng.uniform(-120,120),.0035),amp*rng.uniform(.8,1.1))
put(g(14),clunk(),.10);put(g(15),clunk(),.12);put(g(16),clunk(),.30)
# 0 -> 1 on the drop
put(g(17)+.30,tick(2400,.007),.16)
# "Roll camera.": a film camera running in the silence (24 fps shutter clatter + motor), cut by the clap
a0,a1=g(24)+.10,g(25)-.015;n=int((a1-a0)*SR);tt=np.arange(n)/SR
mot=(np.sin(2*np.pi*96*tt)+.5*np.sin(2*np.pi*192*tt)+.25*np.sin(2*np.pi*288*tt))*.18
clat=np.zeros(n)
for k in range(int((a1-a0)*24)):
    i=int((k/24+rng.uniform(-.002,.002))*SR)
    if 0<=i<n:
        m=min(n-i,int(.012*SR));clat[i:i+m]+=hp(rng.standard_normal(m),2000)[:m]*np.exp(-np.arange(m)/SR/.0025)
cam=mot+.9*clat/np.max(np.abs(clat));env=np.clip(tt/.25,0,1)*np.clip((a1-a0-tt)/.02,0,1)
put(a0,cam*env,.11)
# the clap, on the downbeat after the silence
put(g(25)-.004,clap(),.55)
sfx2=np.stack([sfx,sfx],1)
sf.write('wr_raw.wav',mus+sfx2,SR,subtype='FLOAT')
pk=np.max(np.abs(sfx));sf.write('wr_fx.wav',sfx2*(.7/pk),SR,subtype='FLOAT')
print('len',N/SR,'sfx peak',round(pk,3),'mus peak',round(float(np.max(np.abs(mus))),3))
