// node fshot.js <outdir> t1 t2 ...   renders film.html?v=tar at the given times (rendering every frame from 0 so state is right)
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
(async()=>{const [dir,...ts]=process.argv.slice(2);fs.mkdirSync(dir,{recursive:true});const T=ts.map(Number);
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
 p.on('pageerror',x=>console.error('PAGEERR',x.message));
 await p.goto('file://'+path.resolve(__dirname,'film.html')+'?'+(process.env.Q||'v=tar'));
 await p.evaluate(l=>init(l),fs.readFileSync(path.join(__dirname,'../launch-video/assets/logo.svg'),'utf8'));
 await p.evaluate(()=>document.fonts.ready);
 for(const t of T){await p.evaluate(t=>render(t),t);await p.screenshot({path:path.join(dir,'s_'+t.toFixed(2).padStart(6,'0')+'.png')})}
 await b.close()})();
