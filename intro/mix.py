# the sound: one light, stripes, a lift, CLACK, leaves, curtain, one deep drum with a tanpura. No voice, no words.
import numpy as np,librosa,soundfile as sf,pyloudnorm as pyln,glob
from scipy.signal import butter,sosfilt,sosfiltfilt,fftconvolve,resample_poly
from anim import DOT,OUT0,LIFT0,LIFT1,SLAM,CLAP,GROW,HIT,DUR
SR=48000;N=int(DUR*SR);rng=np.random.default_rng(3);st={}
def load(n): return librosa.load(glob.glob(f'audio/{n}*.mp3')[0],sr=SR,mono=True)[0]
def bus(k): return st.setdefault(k,np.zeros((N,2)))
def put(k,x,t,db=0,pan=0.):
    x=x*10**(db/20);x=np.c_[x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)]*2**.5 if x.ndim==1 else x
    i=int(round(t*SR));a=max(0,-i);x=x[a:];i=max(i,0);n=min(len(x),N-i);bus(k)[i:i+n]+=x[:n]
def nrm(x): return x/np.abs(x).max()
def fade(x,a=.002,b=.02):
    x=x.copy();n=int(a*SR);m=int(b*SR);x[:n]*=np.linspace(0,1,n);x[-m:]*=np.linspace(1,0,m)**1.5;return x
def bp(x,lo=None,hi=None,o=2): return sosfiltfilt(butter(o,[lo,hi] if lo and hi else lo or hi,'band' if lo and hi else 'high' if lo else 'low',fs=SR,output='sos'),x,axis=0)
def attack(x,th=.25): return int(np.argmax(np.abs(x)>th*np.abs(x).max()))
def hall(sec,lo,hi,seed):                      # a big empty room
    r=np.random.default_rng(seed);n=int(sec*SR);h=r.normal(0,1,(n,2))*np.exp(-6.9*np.arange(n)/n)[:,None];h=bp(h,lo,hi);k=int(.012*SR);h[:k]*=np.linspace(0,1,k)[:,None];return h/np.sqrt((h**2).sum(0))
# single wood clicks, cut out of the recorded runs: the clean, short ones
T=[]
for f in sorted(glob.glob('audio/ticks_*.mp3')):
    y=librosa.load(f,sr=SR,mono=True)[0];y=bp(y,180);e=np.abs(y);on=librosa.onset.onset_detect(y=y,sr=SR,hop_length=64,units='samples',delta=.1,backtrack=False)
    for o in on:
        i=o-int(.012*SR)+int(np.argmax(e[max(0,o-int(.012*SR)):o+int(.02*SR)]));
        if i<int(.05*SR) or i+int(.09*SR)>len(y): continue
        p=e[i];q=np.sqrt(np.mean(y[i-int(.045*SR):i-int(.006*SR)]**2));d=np.sqrt(np.mean(y[i+int(.045*SR):i+int(.085*SR)]**2));T.append((20*np.log10(p/(q+d+1e-6)),fade(y[i-int(.0025*SR):i+int(.075*SR)],.001,.05)/p))
T.sort(key=lambda a:-a[0]);T=[x for _,x in T[:16]];print('clean clicks found',len(T))
# 0.30 the light comes on: a small camera beep on A, with a soft click
n=int(.075*SR);b=np.sin(2*np.pi*880*np.arange(n)/SR)*np.hanning(n)**.6;put('dot',b,DOT+.01,-25);put('dot',T[9],DOT,-23)
# stripes slide out in pairs, left and right
for j in range(4): put('stripes',T[j%8],OUT0+.0625*j+.045,-12.5+j*1.1,-.25-.17*j);put('stripes',T[(j+4)%8],OUT0+.0625*j+.049,-13+j*1.1,.25+.17*j)
# the stick lifts
h=nrm(load('hinge_sIh0'));pk=int(np.argmax(np.abs(h)));h=fade(h[pk-int(.42*SR):pk+int(.12*SR)],.05,.09);put('lift',fade(bp(h,260),.04,.06),LIFT1-.41,-13.5,-.15)
# and comes down
n=int(.13*SR);w=bp(rng.normal(0,1,n),500,5200)*np.linspace(0,1,n)**2.4;w[-60:]*=np.linspace(1,0,60);put('air',nrm(w),CLAP-.13,-17)
c=nrm(load('clap_tUzP'));a=attack(c);c=fade(c[max(0,a-int(.0015*SR)):],.0008,.2);put('clap',c,CLAP,-1.5)
c2=nrm(load('clap_xM6T'));a=attack(c2);c2=c2[max(0,a-int(.0015*SR)):];put('clap',fade(librosa.effects.pitch_shift(c2,sr=SR,n_steps=-5),.0008,.2),CLAP,-9)
d0=nrm(load('final_ojsP'));a=attack(d0,.12);d0=d0[max(0,a-int(.002*SR)):];th=fade(resample_poly(d0,10,16)[:int(.28*SR)],.001,.2);put('clap',nrm(th),CLAP,-10)
# stripes break into leaves: a quick wooden run, rising
for i in range(8):
    x=T[(i*3+1)%14];k=int(100*2**(-(i-3)*.9/12));put('leaves',fade(resample_poly(x,k,100)),GROW+.02+.36*i/7+.055,-15+i*.75,-.5+.12*i)
l=nrm(load('leaves_AlGd'));l=fade(l[int(.12*SR):int(1.35*SR)],.12,.35);put('leaves',bp(l,350),HIT-.10-.65,-17.5)
c=nrm(load('curtain_yDyq'));c=c[int(.66*SR):int(1.78*SR)];g=np.interp(np.arange(len(c))/SR,[0,.25,.84,.93,1.12],[0,.45,1,.5,0]);put('curtain',bp(c,90)*g,HIT-.07-.84,-9.5)
m=int(.80*SR);u=np.arange(m)/m;r=rng.normal(0,1,(m,2));lo=bp(r,120,700)*(1-u)[:,None]+bp(r,300,2600)*u[:,None];put('curtain',lo/np.abs(lo).max()*(u**2.6*np.minimum(1,(1-u)/.05))[:,None],HIT-.80,-13.5)
# 2.80 the wreath locks: deep drum on A, tanpura left and right
dr=resample_poly(d0,1000,1183);dr=dr*np.exp(-np.maximum(np.arange(len(dr))/SR-.10,0)/.34);put('hit',fade(dr,.001,.3),HIT,-2.4)
for n_,pan,db in(('note_zPNe',-.55,-3.4),('note_xowc',.55,-3.4)):
    x=nrm(load(n_));a=attack(x,.2);x=fade(x[max(0,a-int(.002*SR)):],.001,.4);put('hit',bp(x,70),HIT+(0 if pan<0 else .006),db,pan)
put('clap',.5*fftconvolve(bus('clap'),hall(1.3,250,5200,1),axes=0)[:N],0,-7);put('hit',fftconvolve(bp(bus('hit'),160),hall(2.6,200,6500,2),axes=0)[:N],0,-9)
mix=sum(st.values());t=np.arange(N)/SR;mix*=np.interp(t,[0,HIT+1.0,4.55,4.96,DUR],[1,1,.72,0,0])[:,None]
def limit(x,ceil,rel=.06):                     # look-ahead limiter on true peaks
    up=np.abs(resample_poly(x,4,1,axis=0)).max(1);p=up[:len(up)//4*4].reshape(-1,4).max(1);g=np.minimum(1,ceil/np.maximum(p,1e-9));L=int(.0022*SR)
    from scipy.ndimage import minimum_filter1d,uniform_filter1d
    g=minimum_filter1d(g,2*L+1);o=np.empty_like(g);v=1.;a=np.exp(-1/(rel*SR))
    for i,q in enumerate(g): v=q if q<v else 1-(1-v)*a if 1-(1-v)*a<q else q;o[i]=v
    return x*uniform_filter1d(o,L)[:,None]
M=pyln.Meter(SR);L0=M.integrated_loudness(mix);y=mix
for _ in range(3): y=limit(mix*10**((-14.2-L0)/20),10**(-1.9/20));L0-=(-14.2-M.integrated_loudness(y))
tp=20*np.log10(np.abs(resample_poly(y,4,1,axis=0)).max());print('loudness %.1f LUFS, true peak %.1f dB'%(M.integrated_loudness(y),tp))
sf.write('build/mix.wav',y,SR,subtype='PCM_24')
for k,v in st.items(): sf.write(f'build/stem_{k}.wav',v,SR);e=np.abs(v).max(1);print(f'{k:8s} peak {20*np.log10(e.max()+1e-9):6.1f} dB at {e.argmax()/SR:.3f}')
