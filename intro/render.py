# python3 render.py h|v  -> build/<k>_<part>.mkv, lossless, 4 parts at once
import sys,subprocess,os
from multiprocessing import Process
from still import *
def part(k,i,fr):
    w,h,S=SIZES[k];g=Stage(w,h,S);p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{w}x{h}','-r',str(FPS),'-i','-','-c:v','ffv1','-threads','1',f'build/{k}_{i}.mkv'],stdin=subprocess.PIPE)
    for f in fr: p.stdin.write(frame(g,f).tobytes())
    p.stdin.close();p.wait()
if __name__=='__main__':
    k=sys.argv[1];n=int(DUR*FPS);w=[56 if (CLAP-.12<f/FPS<HIT+.25 or OUT0-.05<f/FPS<LIFT1) else 6 for f in range(n)];c=np.cumsum(w)/sum(w);cut=[0]+[int(np.searchsorted(c,q)) for q in(.25,.5,.75)]+[n]
    P=[Process(target=part,args=(k,i,range(a,b))) for i,(a,b) in enumerate(zip(cut[:-1],cut[1:]))]
    for p in P:p.start()
    for p in P:p.join()
    open(f'build/{k}.txt','w').write(''.join(f"file '{k}_{i}.mkv'\n" for i in range(4)));print(k,'done',cut)
