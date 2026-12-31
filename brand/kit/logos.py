from lib import *;from PIL import Image;import struct
x0,y0,w,h=VB
def cover(path,W,H,mx,bg=None):                        # coverage 0..255, 4x supersampled
    s=2;a=np.zeros((H*s,W*s),np.uint8);im=skia.Image.fromarray(np.zeros((1,1,4),np.uint8));sf=skia.Surface.MakeRasterDirect(skia.ImageInfo.MakeA8(W*s,H*s),a,W*s);c=sf.getCanvas();c.scale(s,s);c.concat(mx);c.drawPath(path,skia.Paint(AntiAlias=True))
    return np.asarray(Image.fromarray(a).reduce(s))
def mat(k,tx,ty): m=skia.Matrix();m.setAll(k,0,tx,0,k,ty,0,0,1);return m
CH=92.                                                 # clear space = height of the C
if __name__=='__main__':
    for key,folder in(('Hyderabad','Cinematy_Hyderabad'),('Original','Cinematy_Original_Production')):
        L=logo(key);d=L.d();p=L.path();out=f'{KIT}/2_Logos/{folder}/{folder}_Logo_'
        for n,col in(('Black','#000000'),('White','#FFFFFF')):
            open(out+n+'.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}"><title>{folder.replace("_"," ")}</title><path transform="translate({-x0} {-y0})" fill="{col}" d="{d}"/></svg>\n')
        W=4000;k=W/w;H=round(h*k);a=cover(p,W,H,mat(k,-x0*k,-y0*k))
        for n,v in(('Black',0),('White',255)): Image.fromarray(np.dstack([np.full_like(a,v)]*3+[a]),'RGBA').save(out+n+'.png',optimize=True)
        k=W/(w+2*CH);H=round((h+2*CH)*k);a=cover(p,W,H,mat(k,(CH-x0)*k,(CH-y0)*k))
        Image.fromarray(255-a).convert('RGB').save(out+'Black_on_White.jpg',quality=95,subsampling=0,dpi=(300,300));Image.fromarray(a).convert('RGB').save(out+'White_on_Black.jpg',quality=95,subsampling=0,dpi=(300,300));print(folder,len(d),a.shape)
    # colours
    M=[('Ink','#000000','Main dark background. Text on white.'),('Paper','#FFFFFF','Main light background. Text on black.'),('Signal Red','#D92D20','One small accent only: a dot, one word.')]
    G=[('Grey 900','#121212'),('Grey 800','#2B2B2B'),('Grey 600','#4A4A4A'),('Grey 500','#6B6B6B'),('Grey 400','#8A8A8A'),('Grey 300','#B3B3B3'),('Grey 200','#D1D1D1'),('Grey 100','#E8E8E8'),('Grey 50','#F0F0F0')]
    F=KIT+'/4_Fonts/';IS,GS,GM,GR=F+'Instrument_Serif/InstrumentSerif-Regular.ttf',F+'Geist/Geist-SemiBold.ttf',F+'Geist_Mono/GeistMono-Regular.ttf',F+'Geist/Geist-Regular.ttf'
    rgb=lambda c:tuple(int(c[i:i+2],16) for i in(1,3,5))
    def cmyk(c):
        r=[v/255 for v in rgb(c)];k=1-max(r);return tuple(round(100*x) for x in([0,0,0] if k==1 else [(1-v-k)/(1-k) for v in r])+[k])
    S=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2400 1500" width="2400" height="1500"><title>Cinematy colours</title><rect width="2400" height="1500" fill="#FFFFFF"/>'];R=[]
    def T(s,f,z,x,y,col='#000000',tr=0): r=text(s,f,z,x,y,tr)[0];S.append(f'<path fill="{col}" d="{r.d()}"/>');R.append(('p',r.path(),col))
    def B(x,y,W,H,c,st=0): S.append(f'<rect x="{x}" y="{y}" width="{W}" height="{H}" rx="28" fill="{c}"'+(' stroke="#000000" stroke-width="3"' if st else '')+'/>');R.append(('r',(x,y,W,H,st),c))
    T('Colours',IS,150,100,205)
    for i,(n,c,u) in enumerate(M):
        x=100+i*745;B(x,290,710,430,c,c=='#FFFFFF');T(n,GS,40,x,790);T('HEX %s'%c,GM,28,x,842);T('RGB %d %d %d'%rgb(c),GM,28,x,884);T('CMYK %d %d %d %d'%cmyk(c),GM,28,x,926);T(u,GR,26,x,980,'#4A4A4A')
    for i,(n,c) in enumerate(G):
        x=100+i*245.6;B(x,1070,235,190,c);T(n,GS,25,x,1310);T(c,GM,23,x,1348);T('%d %d %d'%rgb(c),GM,23,x,1382,'#6B6B6B')
    S.append('</svg>');o=KIT+'/3_Colours/Cinematy_Colours';open(o+'.svg','w').write('\n'.join(S))
    A=np.zeros((3000,4800,4),np.uint8);sf=skia.Surface(A);c=sf.getCanvas();c.clear(skia.ColorWHITE);c.scale(2,2);hx=lambda s:skia.Color(*rgb(s))
    for t,g,col in R:
        if t=='p': c.drawPath(g,skia.Paint(AntiAlias=True,Color=hx(col)))
        else:
            rr=skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(*g[:4]),28,28);c.drawRRect(rr,skia.Paint(AntiAlias=True,Color=hx(col)))
            if g[4]: c.drawRRect(rr,skia.Paint(AntiAlias=True,Color=skia.ColorBLACK,Style=skia.Paint.kStroke_Style,StrokeWidth=3))
    im=Image.fromarray(sf.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType)[...,:3]);im.save(o+'.png',optimize=True);im.save(o+'.jpg',quality=95,subsampling=0)
    E=b''                                              # swatches for Photoshop, Illustrator, InDesign
    for n,c in[(a,b) for a,b,_ in M]+G:
        u=(n+'\0').encode('utf-16-be');q=struct.pack('>H',len(n)+1)+u+b'RGB '+struct.pack('>3f',*[v/255 for v in rgb(c)])+struct.pack('>H',0);E+=struct.pack('>HI',1,len(q))+q
    open(o+'.ase','wb').write(b'ASEF'+struct.pack('>HHI',1,0,len(M)+len(G))+E);print([(n,cmyk(c)) for n,c,_ in M])
