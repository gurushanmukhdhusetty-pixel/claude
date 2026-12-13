// node shot.js <outdir> <prefix> t1 t2 ...   stills of reel.html at 1080x1920
const {chromium}=require('playwright');const path=require('path');
(async()=>{const [out,pre,...ts]=process.argv.slice(2);
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:+(process.env.W||1080),height:+(process.env.H||1920)}});
 p.on('pageerror',x=>console.error('PAGEERR',x.message));p.on('console',m=>{if(m.type()==='error')console.error('CONSOLE',m.text())});
 await p.goto('file://'+path.resolve(__dirname,process.env.PAGE||'reel.html')+(process.env.Q?'?'+process.env.Q.replace(/^\?/,''):''));await p.waitForFunction(()=>window.READY);
 for(const t of ts){await p.evaluate(t=>render(t),+t);await p.screenshot({path:path.join(out,`${pre}_${(+t).toFixed(2).padStart(5,'0')}.png`)})}
 await b.close()})();
