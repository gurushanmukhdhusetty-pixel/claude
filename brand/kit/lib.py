# shared: the two logos as real curves, and text as outlines (with kerning)
import re,sys,os,numpy as np,uharfbuzz as hb,skia
from fontTools.ttLib import TTFont
from fontTools.svgLib.path import parse_path
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.varLib.instancer import instantiateVariableFont as inst
ROOT='/home/user/claude';KIT=ROOT+'/brand/Cinematy_Brand_Kit';FT='/tmp/claude-0/s/958498968384/scratchpad/kit/fonts'
VB=(287.78,495.61,924.73,507.8)
class Rec:                                             # list of (op, points) in final units
    def __init__(s): s.v=[]
    def add(s,val,a=1,d=1,x=0,y=0):
        for op,p in val: s.v.append((op,[(q[0]*a+x,q[1]*d+y) for q in p]))
        return s
    def d(s):
        o=[];n=lambda q:'%s %s'%(('%.2f'%q[0]).rstrip('0').rstrip('.'),('%.2f'%q[1]).rstrip('0').rstrip('.'))
        for op,p in s.v:
            if op=='moveTo': o.append('M'+n(p[0]))
            elif op=='lineTo': o.append('L'+n(p[0]))
            elif op=='curveTo': o.append('C'+' '.join(map(n,p)))
            elif op=='qCurveTo': o.append('Q'+' '.join(map(n,p)))
            else: o.append('Z')
        return ''.join(o)
    def path(s):
        k=skia.Path()
        for op,p in s.v:
            if op=='moveTo': k.moveTo(*p[0])
            elif op=='lineTo': k.lineTo(*p[0])
            elif op=='curveTo': k.cubicTo(*p[0],*p[1],*p[2])
            elif op=='qCurveTo': k.quadTo(*p[0],*p[1])
            else: k.close()
        return k
def dec(draw,gs=None):
    r=DecomposingRecordingPen(gs or {});draw(r);out=[]
    for op,p in r.value:
        if op=='qCurveTo' and p[-1] is None:           # contour with no on-curve point
            q=p[:-1];mid=lambda a,b:((a[0]+b[0])/2,(a[1]+b[1])/2);out.append(('moveTo',[mid(q[-1],q[0])]));out+=[('qCurveTo',[q[i],mid(q[i],q[(i+1)%len(q)])]) for i in range(len(q))]
        elif op=='qCurveTo' and len(p)>2:                # split TrueType splines into single quadratics
            for i in range(len(p)-1):
                e=p[-1] if i==len(p)-2 else ((p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2);out.append((op,[p[i],e]))
        elif op=='endPath': pass
        else: out.append((op,list(p)))
    return out
def svgpath(d): return dec(lambda pen:parse_path(d,pen))
_s=open(ROOT+'/launch-video/assets/logo.svg').read();_b=_s[_s.index('</defs>'):]
_big=max(re.findall(r' d="([^"]+)"',_b),key=len);_W=[]
for m in re.finditer(r'<g transform="matrix\(1, 0, 0, 1, ([\d.]+), ([\d.]+)\)">(.*?)(?=<g transform="matrix|</svg>)',_b,re.S):
    r=Rec()
    for g in re.finditer(r'<g transform="translate\(([-\d.]+), ([-\d.]+)\)"><g>(?:<path d="([^"]+)"></path>)?</g>',m[3]):
        if g[3]: r.add(svgpath(g[3]),x=float(m[1])+float(g[1]),y=float(m[2])+float(g[2]))
    _W.append(r)
def _op():                                             # ORIGINAL PRODUCTION: same numbers as the approved intro
    f=inst(TTFont(ROOT+'/intro/original/RobotoSlab.ttf'),{'wght':700});gs=f.getGlyphSet();cm=f.getBestCmap();cap,width,cx,base,sp=27,590.6,753.56,834.05,15
    k=cap/f['OS/2'].sCapHeight;G=[];x=0
    for wi,w in enumerate('ORIGINAL PRODUCTION'.split()):
        for c in w: g=gs[cm[ord(c)]];v=dec(g.draw,gs);X=[q[0] for _,p in v for q in p];G.append((v,x*k,wi,min(X)*k,max(X)*k));x+=g.width
        x+=sp/k
    step=lambda i,g,t:g[1]+t*(i+g[2]*1.1);ink=lambda t:(min(g[3]+step(i,g,t) for i,g in enumerate(G)),max(g[4]+step(i,g,t) for i,g in enumerate(G)))
    lo,hi=-50.,200.
    for _ in range(60):
        t=(lo+hi)/2;a,b=ink(t);lo,hi=(t,hi) if b-a<width else (lo,t)
    a,b=ink(t);r=Rec()
    for i,g in enumerate(G): r.add(g[0],k,-k,step(i,g,t)-(a+b)/2+cx,base)
    return r
def logo(name):
    r=Rec().add(svgpath(_big));r.v+=_W[0].v;r.v+=(_W[1] if name=='Hyderabad' else _op()).v;return r
_F={}
def text(s,font,size,x=0,y=0,track=0,anchor='l'):
    """outlined text; returns Rec, ink left, ink right"""
    if font not in _F: t=TTFont(font);_F[font]=(t,hb.Font(hb.Face(open(font,'rb').read())),t.getGlyphSet(),t.getGlyphOrder())
    t,h,gs,go=_F[font];b=hb.Buffer();b.add_str(s);b.guess_segment_properties();hb.shape(h,b,{'liga':track==0});k=size/t['head'].unitsPerEm;v=[];cx=0
    for i,p in zip(b.glyph_infos,b.glyph_positions): v.append((dec(gs[go[i.codepoint]].draw,gs),cx+p.x_offset*k));cx+=p.x_advance*k+track*size
    X=[q[0]*k+o for d,o in v for _,p in d for q in p];a,e=min(X),max(X);dx={'l':x-a,'m':x-(a+e)/2,'r':x-e}[anchor];r=Rec()
    for d,o in v: r.add(d,k,-k,o+dx,y)
    return r,a+dx,e+dx
