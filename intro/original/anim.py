# Cinematy intro: a clapperboard whose two sticks become the laurel wreath. All positions in logo units, centre of the wreath = (0,0).
import numpy as np, skia
from geom import WREATH,WORDS
FPS=30; DUR=5.0
DOT,OUT0,OUT1=.30,.55,.80; LIFT0,LIFT1,SLAM=1.02,1.40,1.70; CLAP=1.80; GROW=1.98; HIT=2.80; FADE=4.62
C0=np.array([750.15,749.45]); LS=800.; W=92.; GAP=5.; Z0=48.; N=160; NS=7; SH=.80*W        # stick: length, height, gap, where the stripes start, slant
P=(LS-Z0)/7.54; SW=P*.5
clip=lambda x,a=0.,b=1.: np.minimum(np.maximum(x,a),b)
def smooth(u): u=clip(u);return u*u*(3-2*u)
def io(u): u=clip(u);return np.where(u<.5,4*u**3,1-(-2*u+2)**3/2)
def outx(u): u=clip(u);return np.where(u>=1,1.,(1-2.**(-9*u))/(1-2.**-9))
def back(u,k=1.7): u=clip(u)-1;return 1+(k+1)*u**3+k*u*u
def arrive(t,a,b,v,A_hz=2.1,damp=6.5):          # speeds up, lands on b while still moving, swings past a little, settles
    T=b-a;u=clip((t-a)/T);k=v*T;f=(3*u*u-2*u**3)+k*(u**3-u*u);w=2*np.pi*A_hz;d=np.maximum(t-b,0)
    return np.where(t<b,f,1+v/w*np.exp(-damp*d)*np.sin(w*d))
def rs(p,n):
    d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];q=np.linspace(0,d[-1],n);return np.c_[np.interp(q,d,p[:,0]),np.interp(q,d,p[:,1])]
def rot(a): c,s=np.cos(a),np.sin(a);return np.array([[c,-s],[s,c]])
M=40
def twoside(p,ib,it):                          # outline as base->tip side then tip->base side
    q=np.roll(p,-ib,0);j=(it-ib)%len(p);return np.vstack([rs(q[:j+1],M),rs(np.vstack([q[j:],q[:1]]),M)[1:-1]])
def seg(p,n):
    d=np.hypot(*np.diff(p,axis=0).T);c=np.maximum(1,np.round(d/d.sum()*(n-1)).astype(int));c[np.argmax(c)]+=n-1-c.sum();o=[p[:1]]
    for a,b,k in zip(p[:-1],p[1:],c): o.append(a+(b-a)*(np.arange(1,k+1)/k)[:,None])
    return np.vstack(o)
class Branch:
    """one laurel branch, described along its own stem, so that the stem can be straight (a clapper stick) or curved (the wreath)"""
    def __init__(b,ids,mirror):
        g=[ (WREATH[k]-C0)*np.array([-1 if mirror else 1,1]) for k in ids]
        tip,outer,inner,stem=g[0],g[1:8],g[8:15],g[15]
        it=np.argmin(stem[:,1]);d=np.r_[0,np.cumsum(np.hypot(*np.diff(np.vstack([stem,stem[:1]]),axis=0).T))]
        ib=np.argmax(np.hypot(*(stem-stem[it]).T))
        r=np.roll(stem,-ib,0);j=(it-ib)%len(stem);A=rs(r[:j+1],N+1);B=rs(np.vstack([r[j:],r[:1]]),N+1)[::-1];c=(A+B)/2
        for _ in range(3): c[1:-1]=(c[:-2]+2*c[1:-1]+c[2:])/4
        v=np.diff(c,axis=0);b.l=np.hypot(*v.T);b.th=np.unwrap(np.arctan2(v[:,1],v[:,0]));b.c=c;b.p0=c[0]
        b.stem=b.local(np.vstack([A,B[::-1]]));b.leaves=[]
        half=W/2;sh=SH/2
        for i in range(NS):
            a=Z0+i*P;z=a+SH/2+SW/2
            up=np.array([[z-SW/2,0],[z-SW/2+sh,half],[z+SW/2+sh,half],[z+SW/2,0]]);lo=np.array([[z-SW/2,0],[z-SW/2-sh,-half],[z+SW/2-sh,-half],[z+SW/2,0]])
            b.add(outer[i],up,z,1,i);b.add(inner[6-i],lo,z,-1,i)
        a=Z0+NS*P;k=(LS-a)/SH*W                # the cut-off last stripe becomes the top leaf
        b.add(tip,np.array([[a+(LS-a)*.35,-half+.35*k],[a,-half],[LS,-half],[LS,-half+k]]),a+(LS-a)*.6,0,NS)
    def at(b,q):                               # nearest place on the stem
        d=np.hypot(*(b.c[None]-q[:,None]).transpose(2,0,1));return d.argmin(1)
    def local(b,q):
        k=np.minimum(b.at(q),N-1);r=q-b.c[k];c,s=np.cos(b.th[k]),np.sin(b.th[k]);return k,np.c_[r[:,0]*c+r[:,1]*s,r[:,0]*s-r[:,1]*c]
    def add(b,leaf,par,z,side,i):
        # leaf: its base is the pointed end nearest the stem
        cen=leaf.mean(0);u,sv,vt=np.linalg.svd(leaf-cen,full_matrices=False);pr=(leaf-cen)@vt[0];e=[np.argmin(pr),np.argmax(pr)]
        if side: dd=[np.hypot(*(b.c-leaf[x]).T).min() for x in e]
        else: dd=[np.hypot(*(b.c[-1]-leaf[x])) for x in e]
        ib,it=(e if dd[0]<dd[1] else e[::-1]);o=twoside(leaf,ib,it);k,_=b.local(leaf[ib:ib+1]);k=int(k[0])
        if not side: k=N-1
        T=b.th[k];c,s=np.cos(T),np.sin(T);r=o-b.c[k];L=np.c_[r[:,0]*c+r[:,1]*s,r[:,0]*s-r[:,1]*c]     # (along stem, outwards)
        ax=L[M-1]-L[0];ang=np.arctan2(ax[1],ax[0])
        # the piece of stripe: base edge on the stem line, far edge on the edge of the stick
        q=par.copy();base=(q[0]+q[3])/2;far=(q[1]+q[2])/2;sd=np.array([seg(np.vstack([base,q[0],q[1],far]),M),seg(np.vstack([far,q[2],q[3],base]),M)]);S=np.vstack([sd[0],sd[1][1:-1]])
        cr=lambda o:np.sum(o[:,0]*np.roll(o[:,1],-1)-np.roll(o[:,0],-1)*o[:,1])
        if cr(S)*cr(L)<0: S=np.vstack([S[:1],S[1:][::-1]])
        S=S-np.array([z,0]);a2=np.arctan2((far-base)[1],(far-base)[0])
        if side<0 and a2>0:a2-=2*np.pi
        un=lambda o,a,b0:(o-b0)@np.array([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]])
        b.leaves.append(dict(i=i,side=side,s1=k/N,s0=(z-Z0)/(LS-Z0),L=un(L,ang,L[0]),S=un(S,a2,S[0]),bl=L[0],bs=S[0],al=ang,as_=a2,k=k))
    def curve(b,p,bend):                       # p: how far apart the two sticks are, bend: per piece of stem
        lt=(LS-Z0)/N;ls=lt+(b.l-lt)*bend;up=-np.pi/2;th=up+(b.th[0]-up)*p+(np.r_[0,np.cumsum(np.diff(b.th))*(bend[1:]+bend[:-1])/2] if N>1 else 0)
        st=np.array([-(W+GAP)/2,LS/2-Z0]);o=st+(b.p0-st)*p;c=np.vstack([o,o+np.cumsum(np.c_[ls*np.cos(th),ls*np.sin(th)],0)]);return c,th
BR=[Branch(list(range(0,16)),False),Branch(list(range(16,32)),True)]
def bend_at(t,s): 
    a=GROW+.17+s*.10;return arrive(t,a,HIT-.05+s*.09,1.25,2.2,6.2)
def part(t): return arrive(t,GROW+.25,HIT,1.25,2.0,6.8)
def turn(t): return 90*(1-io((t-GROW)/.56))
def openang(t):
    if t<LIFT0: return 0.
    if t<SLAM: return 27*float(back((t-LIFT0)/(LIFT1-LIFT0),1.1))+2.*float(smooth((t-LIFT1)/(SLAM-LIFT1)))
    if t<CLAP: return 29.*(1-((t-SLAM)/(CLAP-SLAM))**2.6)
    d=t-CLAP-1/FPS
    if d<0: return 0.
    for h,T in((3.0,.10),(.8,.055)):
        if d<T: return 4*h*(d/T)*(1-d/T)
        d-=T
    return 0.
def state(t):
    """every shape at time t: list of (outline, kind), the curtain, letters, the red dot"""
    sh=[];curt=[];p=float(part(t));R=rot(np.radians(turn(t)));al=openang(t);mid=(np.arange(N)+.5)/N
    piv=np.array([0,LS/2]);grown=smooth((t-GROW)/(.5));ss=np.linspace(0,1,N+1)
    for side,b in enumerate(BR):
        be=bend_at(t,mid);c,th=b.curve(p,be);mir=np.array([-1. if side else 1.,1.]);tilt=rot(np.radians(-al if side==0 else al*.17)) # the lifted stick, and the lower one giving way a little
        def out(q):
            q=q*mir;q=(q-piv)@tilt.T+piv
            return q@R.T
        lag=b.curve(float(part(t-.045)),bend_at(t-.045,mid))[1]                                  # leaves trail behind the stem
        ring=np.exp(-5.2*max(t-HIT,0))*np.sin(2*np.pi*2.7*max(t-HIT,0)) if t>HIT else 0.
        for L in b.leaves:
            i=L['i'];s1=L['s1'];t0=GROW+.02+.36*(i/NS);u=(t-t0)/.40;m=float(back(u,1.15)) if u>0 else 0.;ms=float(smooth(u))
            s=L['s0']+(L['s1']-L['s0'])*ms;x=s*N;k=int(min(x,N-1));f=x-k;o=c[k]+(c[k+1]-c[k])*f
            T=lag[min(k,N-1)] if t<HIT+.3 else th[min(k,N-1)]
            if t>=CLAP and t<HIT+.3: w=float(smooth((t-HIT)/.3));T=lag[min(k,N-1)]*(1-w)+th[min(k,N-1)]*w
            ang=L['as_']+(L['al']-L['as_'])*m+L['side']*-.13*ring*(.6+.6*s1)
            base=L['bs']+(L['bl']-L['bs'])*ms;sc=1.
            if t<OUT1+.3:                                                                       # stripes slide out from the middle
                j=abs(i-3.5);ta=OUT0+(j-.5)*.0625;q=(t-ta)/.13
                if q<=0: continue
                sc=float(back(q,2.2))
            shp=L['S']+(L['L']-L['S'])*ms;ca,sa=np.cos(ang),np.sin(ang);loc=base+shp@np.array([[ca,sa],[-sa,ca]])
            if sc!=1.: loc=np.c_[loc[:,0],-W/2+(loc[:,1]+W/2)*sc]                               # grow away from the line where the sticks meet
            tc,ts=np.cos(T),np.sin(T);wd=np.c_[o[0]+loc[:,0]*tc+loc[:,1]*ts,o[1]+loc[:,0]*ts-loc[:,1]*tc]
            sh.append(out(wd))
        k=(SH-(P-SW))/SH*W;q=np.array([[0,W/2],[SH-(P-SW),W/2],[0,W/2-k]]);u=(t-OUT0-2.9*.0625)/.13
        if u>0 and t<GROW+.07:
            q=q*(1-float(smooth((t-GROW)/.07)));q[:,1]=-W/2+(q[:,1]+W/2)*float(back(u,2.2));sh.append(out(np.c_[c[0,0]-q[:,1],c[0,1]-q[:,0]]))
        if t>GROW:                                                                              # the stem runs up through the stripes and splits them
            k,q=b.stem;g=float(smooth((t-GROW)/.50));lim=g*(N+8);keep=np.minimum(k,lim);kk=np.minimum(keep.astype(int),N-1);wid=clip((lim-k)/26)*min(1,.55+.45*g)
            cc,ss_=np.cos(th[kk]),np.sin(th[kk]);o=c[kk];qx=q[:,0]*(k<=lim);qy=q[:,1]*wid;sh.append(out(np.c_[o[:,0]+qx*cc+qy*ss_,o[:,1]+qx*ss_-qy*cc]))
        cn=np.vstack([c[1:]-c[:-1],c[-1:]-c[-2:-1]]);cn/=np.hypot(*cn.T)[:,None];cu=c+np.c_[-cn[:,1],cn[:,0]]*62;cu[:,0]=np.minimum(cu[:,0],0);curt.append(out(cu))
    cur=np.vstack([curt[0],curt[1][::-1]]) if t>GROW+.25 else None
    # the red light: on in the middle, slides out to be the hinge, knocked out by the clap
    dot=None
    if DOT<=t<CLAP+.26:
        r=15*float(back((t-DOT)/.16,2.6));
        if t>CLAP: r*=float(1-smooth((t-CLAP-.05)/.20))
        e=float(outx((t-OUT0)/.36));dot=((piv*e)@R.T,r)
    # the name: opens outwards with the branches
    e=float(smooth((t-GROW-.30)/(HIT+.10-GROW-.30)));spread=.70+.30*e
    return dict(sh=sh,cur=cur,dot=dot,spread=spread)
def camera(t):
    d=t-CLAP-1/FPS;x=y=0.;y+=LS*.36*np.sin(np.radians(openang(t)))*(t<CLAP)
    if d>=0: y+=13*np.exp(-d/.075)*np.cos(2*np.pi*11*d);x+=4*np.exp(-d/.07)*np.sin(2*np.pi*13*d)
    h=t-HIT
    if h>=0: y+=4.5*np.exp(-h/.08)*np.cos(2*np.pi*9*h)
    z=1+.012*float(smooth((t-LIFT0)/(SLAM-LIFT0)))*(t<CLAP)+(.022*np.exp(-max(d,0)/.10) if d>=0 else 0)
    if h>=-.7: z*=1+.026*float(np.clip((h+.7)/3.0,0,1))-.0
    if h>=0: z*=1+.012*np.exp(-h/.13)
    return x,y,z
def flash(t):                                  # one white film-flash frame on the clap, then it dies away
    f=int(round((t-CLAP)*FPS));return (1.,0.) if f==0 else (0.,{1:.085,2:.022,3:.006}.get(f,0.)) if f>0 else (0.,0.)
def poly(p,q=None):
    x,y=p[:,0],p[:,1];p=p[::-1] if np.sum(x*np.roll(y,-1)-np.roll(x,-1)*y)<0 else p;q=q or skia.Path();q.addPoly([skia.Point(float(x),float(y)) for x,y in p],True);return q
LET=[]
for w in WORDS:
    for l in w:
        path=skia.Path();cx=(np.vstack(l).min(0)+np.vstack(l).max(0))/2-C0
        for c in l:
            if len(c)>2: poly(c-C0,path) if w is WORDS[0] else path.addPoly([skia.Point(float(x),float(y)) for x,y in c-C0],True)
        path.setFillType(skia.PathFillType.kEvenOdd if w is WORDS[0] else skia.PathFillType.kWinding)
        LET.append((path,float(cx[0])))
class Stage:
    def __init__(g,w,h,S): g.w,g.h,g.S=w,h,S;g.sf=skia.Surface.MakeRaster(skia.ImageInfo.Make(w,h,skia.kGray_8_ColorType,skia.kOpaque_AlphaType));g.sd=skia.Surface.MakeRaster(skia.ImageInfo.Make(w,h,skia.kGray_8_ColorType,skia.kOpaque_AlphaType))
    def draw(g,t):
        st=state(t);x,y,z=camera(t);wh=skia.Paint(AntiAlias=True,Color=skia.ColorWHITE);bk=skia.Paint(AntiAlias=True,Color=skia.ColorBLACK,Style=skia.Paint.kStroke_Style,StrokeWidth=9,StrokeJoin=skia.Paint.kRound_Join)
        out=[]
        for sf,lay in((g.sf,0),(g.sd,1)):
            c=sf.getCanvas();c.clear(skia.ColorBLACK)
            if lay and not st['dot']: out.append(None);continue
            c.save();c.translate(g.w/2+x*g.S,g.h/2+y*g.S);c.scale(g.S*z,g.S*z)
            if lay: (p,r)=st['dot'];c.drawCircle(float(p[0]),float(p[1]),r,wh)
            else:
                if st['cur'] is not None:
                    c.save();c.clipPath(poly(st['cur']),skia.ClipOp.kIntersect,True)
                    for pa,cx in LET: c.save();c.translate(cx*(st['spread']-1),0);c.drawPath(pa,wh);c.restore()
                    c.restore()
                ps=[poly(q) for q in st['sh']]
                if st['cur'] is not None and t<HIT+.6:
                    for q in ps: c.drawPath(q,bk)
                al=skia.Path()
                for q in st['sh']: poly(q,al)
                al.setFillType(skia.PathFillType.kWinding);c.drawPath(al,wh)
            c.restore();out.append(sf.toarray(colorType=skia.kGray_8_ColorType).reshape(g.h,g.w).astype(np.float32)/255)
        return out
