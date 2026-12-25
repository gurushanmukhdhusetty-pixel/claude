# the logo, taken apart: every leaf as its own outline, every letter as its own shape
import re,numpy as np
SVG='/home/user/claude/launch-video/assets/logo.svg'
def parse(d,n=30):
    t=re.findall(r'[MLHVCSQZmlhvcsqz]|-?\d*\.?\d+(?:e-?\d+)?',d);i=0;P=[];cur=None;out=[];cmd=None
    def num(k):
        nonlocal i
        v=[float(x) for x in t[i:i+k]];i+=k;return v
    while i<len(t):
        if re.match('[A-Za-z]',t[i]): cmd=t[i];i+=1
        if cmd in'Zz':
            if P: out.append(np.array(P));P=[]
            continue
        if cmd=='M':
            if P: out.append(np.array(P))
            cur=num(2);P=[cur];cmd='L'
        elif cmd=='L': cur=num(2);P.append(cur)
        elif cmd=='H': cur=[num(1)[0],cur[1]];P.append(cur)
        elif cmd=='V': cur=[cur[0],num(1)[0]];P.append(cur)
        elif cmd=='C':
            a=num(6);p0=np.array(cur);p1,p2,p3=np.array(a[:2]),np.array(a[2:4]),np.array(a[4:])
            for u in np.linspace(0,1,n+1)[1:]: P.append(list((1-u)**3*p0+3*(1-u)**2*u*p1+3*(1-u)*u*u*p2+u**3*p3))
            cur=list(p3)
        elif cmd=='Q':
            a=num(4);p0=np.array(cur);p1,p2=np.array(a[:2]),np.array(a[2:])
            for u in np.linspace(0,1,n+1)[1:]: P.append(list((1-u)**2*p0+2*(1-u)*u*p1+u*u*p2))
            cur=list(p2)
        else: raise ValueError(cmd)
    if P: out.append(np.array(P))
    return out
s=open(SVG).read();body=s[s.index('</defs>'):]
big=max(re.findall(r' d="([^"]+)"',body),key=len)
WREATH=[p for p in parse(big) if len(p)>3]
def letters():
    L=[]
    for m in re.finditer(r'<g transform="matrix\(1, 0, 0, 1, ([\d.]+), ([\d.]+)\)">(.*?)(?=<g transform="matrix|</svg>)',body,re.S):
        ox,oy=float(m[1]),float(m[2]);w=[]
        for g in re.finditer(r'<g transform="translate\(([-\d.]+), ([-\d.]+)\)"><g>(?:<path d="([^"]+)"></path>)?</g>',m[3]):
            if g[3]: w.append([c+np.array([ox+float(g[1]),oy+float(g[2])]) for c in parse(g[3])])
        L.append(w)
    return L
WORDS=letters()
import tag
HYD=WORDS[1];WORDS=[WORDS[0],tag.line('ORIGINAL PRODUCTION',27,590.6,753.56,834.05,670,15)]   # same place, same edges as the name above it
def area(p): x,y=p[:,0],p[:,1];return .5*np.sum(x*np.roll(y,-1)-np.roll(x,-1)*y)
if __name__=='__main__':
    print(sorted(set(re.findall('[A-Za-z]',big))),len(WREATH),[len(w) for w in WORDS])
    for k,p in enumerate(WREATH): 
        a=area(p);c=p.mean(0);q=p-c;u,sv,vt=np.linalg.svd(q,full_matrices=False);ax=vt[0];pr=q@ax;wd=q@vt[1]
        print(k,'c',c.round(0).tolist(),'len %.0f wid %.0f area %.0f ang %.0f'%(np.ptp(pr),np.ptp(wd),a,np.degrees(np.arctan2(ax[1],ax[0]))),'n',len(p))
    b=np.vstack(WREATH);print('wreath box',b.min(0).round(1),b.max(0).round(1))
    for w in WORDS: b=np.vstack([np.vstack(l) for l in w]);print('word box',b.min(0).round(1),b.max(0).round(1))
