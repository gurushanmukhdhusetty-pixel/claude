from lib import *;import shutil
from fontTools.ttLib import TTFont
def st(src,axis,name,fam,out):
    f=inst(TTFont(src),{'wght':axis},updateFontNames=True);n=f['name'];ps=fam.replace(' ','')+'-'+name.replace(' ','');reg=name=='Regular'
    for r in list(n.names):
        if r.nameID in(1,2,3,4,6,16,17,25): n.removeNames(nameID=r.nameID)
    for i,v in {1:fam if reg else f'{fam} {name}',2:'Regular',3:ps,4:f'{fam} {name}',6:ps,**({} if reg else {16:fam,17:name})}.items(): n.setName(v,i,3,1,0x409);n.setName(v,i,1,0,0)
    f['OS/2'].usWeightClass=axis
    if 'STAT' in f: del f['STAT']
    f.save(out)
D=KIT+'/4_Fonts/'
for w,n in((400,'Regular'),(500,'Medium'),(600,'SemiBold')): st(FT+'/Geist[wght].ttf',w,n,'Geist',D+f'Geist/Geist-{n}.ttf')
for w,n in((400,'Regular'),(500,'Medium')): st(FT+'/GeistMono[wght].ttf',w,n,'Geist Mono',D+f'Geist_Mono/GeistMono-{n}.ttf')
for a in('Regular','Italic'): shutil.copy(FT+f'/InstrumentSerif-{a}.ttf',D+'Instrument_Serif/')
for a,b in(('InstrumentSerif','Instrument_Serif'),('Geist','Geist'),('GeistMono','Geist_Mono')): shutil.copy(FT+f'/{a}-OFL.txt',D+b+'/OFL_Licence.txt')
