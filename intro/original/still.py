import sys,numpy as np,cv2
from anim import *
def frame(g,f,K=None):
    t=f/FPS;acc=0;ad=0;hot=(CLAP-.12<t<HIT+.25) or (OUT0-.05<t<LIFT1) ;K=K or (56 if hot else 4)
    for k in range(K):
        a,d=g.draw(t+(k+.5)/K*.5/FPS);acc=acc+a
        if d is not None: ad=ad+d
    I=acc/K;D=(ad/K) if not np.isscalar(ad) else None;inv,lift=flash(t)
    if inv: I=1-I
    I=I+(1-I)*lift;fade=1-float(smooth((t-FADE)/(DUR-.06-FADE)));I=I*fade;rgb=np.repeat(I[...,None],3,2)
    if D is not None: rgb=rgb*(1-D[...,None])+RED*D[...,None]
    s=np.where(rgb<=.0031308,rgb*12.92,1.055*np.maximum(rgb,1e-9)**(1/2.4)-.055);return (clip(s)*255+.5).astype(np.uint8)
RED=np.array([((c/255+.055)/1.055)**2.4 for c in(0x20,0x2D,0xD9)],np.float32)                # Signal Red #D92D20, as light
SIZES={'h':(1920,1080,1.17),'v':(1080,1920,.985)}
if __name__=='__main__':
    k=sys.argv[1];g=Stage(*SIZES[k]);fr=[int(x) for x in sys.argv[3:]];ims=[]
    for f in fr:
        im=frame(g,f,12);im=cv2.resize(im,None,fx=.333,fy=.333,interpolation=cv2.INTER_AREA);cv2.putText(im,f'{f} {f/FPS:.2f}',(8,20),0,.5,(120,200,120),1);ims.append(cv2.copyMakeBorder(im,1,1,1,1,0,value=(60,60,60)))
    c=3 if k=='h' else 6
    while len(ims)%c: ims.append(ims[0]*0)
    cv2.imwrite(sys.argv[2],np.vstack([np.hstack(ims[i:i+c]) for i in range(0,len(ims),c)]))
