# outro.py : 4 outros (2 names x 2 shapes), 5 s, 30 fps, same design as the existing end card, own sound
import sys,subprocess,cv2;from lib import *;from multiprocessing import Process
F=KIT+'/4_Fonts/';IT,GM=F+'Instrument_Serif/InstrumentSerif-Italic.ttf',F+'Geist_Mono/GeistMono-Regular.ttf';FPS,N=30,150
ease=lambda t,a,d:1-2**(-10*min(1,max(0,(t-a)/d))) if t<a+d else 1.
sm=lambda t,a,b:(lambda u:u*u*(3-2*u))(min(1,max(0,(t-a)/(b-a))))
def fit(s,f,w,tr):
    r,a,b=text(s,f,100,0,0,tr,'m');return text(s,f,100*w/(b-a),0,0,tr,'m')[0].path()
def run(key,shape,out,wav):
    W,H,LW=dict(h=(1920,1080,640),v=(1080,1920,760))[shape];x0,y0,vw,vh=VB;k=LW/914.;L=logo(key).path();U=LW/393.
    tag=fit('Find your crew.',IT,354*U,0);url=fit('CINEMATY.IN',GM,221*U,.16);top=H/2-(423*U)/2;s=2
    ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','gray','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',wav,'-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','medium','-crf','13','-profile:v','high','-g','30','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-color_range','tv','-c:a','aac','-b:a','320k','-ar','48000','-t','5','-movflags','+faststart',out],stdin=subprocess.PIPE)
    a=np.zeros((H*s,W*s),np.uint8);sf=skia.Surface.MakeRasterDirect(skia.ImageInfo.MakeA8(W*s,H*s),a,W*s);c=sf.getCanvas()
    P=lambda o:skia.Paint(AntiAlias=True,Color=skia.ColorSetARGB(int(round(255*o)),255,255,255))
    for f in range(N):
        t=f/FPS;c.clear(skia.ColorTRANSPARENT);c.save();c.scale(s,s);z=1+.022*t/5;c.translate(W/2,H/2);c.scale(z,z);c.translate(-W/2,-H/2);end=1-sm(t,4.35,4.85)
        o=sm(t,.10,.42)*end;q=.955+.045*ease(t,.10,.9);c.save();c.translate(W/2,top+107*U);c.scale(k*q,k*q);c.translate(-(x0+vw/2),-(y0+vh/2));c.drawPath(L,P(o));c.restore()
        u=ease(t,.85,.75);by=top+360*U;c.save();c.clipRect(skia.Rect.MakeLTRB(0,top+296*U,W,top+382*U));c.translate(W/2,by+(1-u)*80*U);c.drawPath(tag,P(end if t>=.85 else 0));c.restore()
        c.save();c.translate(W/2,top+423*U);c.drawPath(url,P(.92*sm(t,1.35,1.85)*end));c.restore();c.restore();sf.flushAndSubmit()
        ff.stdin.write(cv2.resize(a,(W,H),interpolation=cv2.INTER_AREA).tobytes())
    ff.stdin.close();ff.wait()
def sound(wav):                                       # the intro's own deep drum and tanpura, softer, left to ring
    import librosa,soundfile as sf,pyloudnorm as pyln,glob;from scipy.signal import butter,sosfiltfilt,fftconvolve,resample_poly
    SR=48000;n=5*SR;ld=lambda x:(lambda y:y/np.abs(y).max())(librosa.load(glob.glob(f'{ROOT}/intro/audio/{x}*.mp3')[0],sr=SR,mono=True)[0]);hp=lambda x,f:sosfiltfilt(butter(2,f,'high',fs=SR,output='sos'),x,axis=0)
    m=np.zeros((n,2));at=int(.16*SR)
    def put(x,db,pan,o=0):
        x=x[max(0,int(np.argmax(np.abs(x)>.15*np.abs(x).max()))-96):][:n-at-o].copy();x[:48]*=np.linspace(0,1,48);e=min(len(x),int(.6*SR));x[-e:]*=np.linspace(1,0,e)**1.5;g=10**(db/20)*2**.5
        m[at+o:at+o+len(x)]+=np.c_[x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)]*g
    d=resample_poly(ld('final_ojsP'),1000,1183);put(d*np.exp(-np.maximum(np.arange(len(d))/SR-.1,0)/.4),-5,0);put(hp(ld('note_zPNe'),70),-3.4,-.55);put(hp(ld('note_xowc'),70),-3.4,.55,288)
    r=np.random.default_rng(2);q=int(2.8*SR);h=r.normal(0,1,(q,2))*np.exp(-6.9*np.arange(q)/q)[:,None];h=sosfiltfilt(butter(2,[200,6500],'band',fs=SR,output='sos'),h,axis=0);h/=np.sqrt((h**2).sum(0));m+=fftconvolve(hp(m,160),h,axes=0)[:n]*10**(-8/20)
    m*=np.interp(np.arange(n)/SR,[0,3.9,4.9,5],[1,1,0,0])[:,None]**1.3;M=pyln.Meter(SR);m*=10**((-16-M.integrated_loudness(m))/20);pk=np.abs(resample_poly(m,4,1,axis=0)).max();m*=min(1,10**(-2/20)/pk);sf.write(wav,m,SR,subtype='PCM_24')
    print('LUFS %.1f peak %.1f'%(M.integrated_loudness(m),20*np.log10(np.abs(m).max())),[round(20*np.log10(m[int(i*SR/2):int((i+1)*SR/2)].std()+1e-6)) for i in range(10)])
if __name__=='__main__':
    wav='/tmp/claude-0/s/958498968384/scratchpad/kit/outro.wav';sound(wav);J=[]
    for key,n in(('Hyderabad','Cinematy_Hyderabad'),('Original','Cinematy_Original_Production')):
        for sh,r in(('h','16x9'),('v','9x16')): J.append(Process(target=run,args=(key,sh,f'{KIT}/5_Intro_and_Outro_Videos/{n}/{n}_Outro_{r}.mp4',wav)))
    for p in J:p.start()
    for p in J:p.join()
