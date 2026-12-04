const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
await p.goto('file://'+path.join(__dirname,'story.html'));const A=path.join(__dirname,'../launch-video/assets');
await p.evaluate(([l,q])=>init(l,q),[fs.readFileSync(A+'/logo.svg','utf8'),fs.readFileSync(A+'/qr.svg','utf8')]);await p.evaluate(()=>document.fonts.ready);
for(const [id,n] of [['s1','Cinematy_Story_Join_Dark.png'],['s2','Cinematy_Story_Join_Light.png']]) await (await p.$('#'+id)).screenshot({path:path.join(__dirname,n)});
await b.close()})();
