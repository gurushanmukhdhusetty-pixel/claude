const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1800,height:900},deviceScaleFactor:1});
await p.goto('file://'+__dirname+'/'+(process.argv[2]||'concepts.html'));await p.evaluate(()=>document.fonts.ready);
await p.screenshot({path:__dirname+'/'+(process.argv[3]||'Cinematy_Logo_Concepts.png'),fullPage:true});await b.close()})();
