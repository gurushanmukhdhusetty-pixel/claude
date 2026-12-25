# the second line of the logo in the logo's own lettering, as outlines, like geom.WORDS
import numpy as np
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont as inst
from fontTools.pens.recordingPen import DecomposingRecordingPen
def fnt(w=700): return inst(TTFont('/home/user/claude/intro/original/RobotoSlab.ttf'),{'wght':w})
def glyph(f,ch,n=16):
    gs=f.getGlyphSet();g=gs[f.getBestCmap()[ord(ch)]];pen=DecomposingRecordingPen(gs);g.draw(pen);out=[];P=[]
    for op,a in pen.value:
        if op=='moveTo': P=[a[0]]
        elif op=='lineTo': P.append(a[0])
        elif op=='qCurveTo':
            pts=list(a)
            if pts[-1] is None: raise ValueError
            on=[];off=pts[:-1]
            for i,q in enumerate(off): on.append((q,pts[-1] if i==len(off)-1 else ((q[0]+off[i+1][0])/2,(q[1]+off[i+1][1])/2)))
            for q,e in on:
                s=P[-1]
                for u in np.linspace(0,1,n+1)[1:]: P.append(((1-u)**2*s[0]+2*u*(1-u)*q[0]+u*u*e[0],(1-u)**2*s[1]+2*u*(1-u)*q[1]+u*u*e[1]))
        elif op=='closePath': out.append(np.array(P,float));P=[]
    return out,g.width
def line(text,cap,width,cx,base,w=700,space=None):
    """cap height, full ink width, centre and baseline in logo units; letter gaps are worked out to give the width"""
    f=fnt(w);k=cap/f['OS/2'].sCapHeight;G=[];x=0
    for wi,wd in enumerate(text.split(' ')):
        for c in wd:
            o,a=glyph(f,c);G.append((o,x,wi));x+=a
        x+=(space or 0)/k
    # equal optical step: advance + t
    n=len(G);xs=np.array([g[1] for g in G],float)*k
    ink=lambda t:(min((g[0][0][:,0].min()*0+min(c[:,0].min() for c in g[0]))*k+xs[i]+t*(i+g[2]*1.1) for i,g in enumerate(G)),max(max(c[:,0].max() for c in g[0])*k+xs[i]+t*(i+g[2]*1.1) for i,g in enumerate(G)))
    lo,hi=-50.,200.
    for _ in range(60):
        t=(lo+hi)/2;a,b=ink(t)
        if b-a<width: lo=t
        else: hi=t
    a,b=ink(t);print('gap %.1f'%t);return [[np.c_[c[:,0]*k+xs[i]+t*(i+wi*1.1)-(a+b)/2+cx,base-c[:,1]*k] for c in o] for i,(o,_,wi) in enumerate(G)]
