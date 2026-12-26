// NODE_PATH=$(npm root -g) node make.cjs -> post (4:5) and story (9:16)
const {chromium}=require('playwright'),path=require('path');(async()=>{const b=await chromium.launch();await Promise.all([['',1350,'Post_4x5'],['#story',1920,'Story_9x16']].map(async([h,H,n])=>{
const p=await b.newPage({viewport:{width:1080,height:H},deviceScaleFactor:2});await p.goto('file://'+path.join(__dirname,'tree.html')+h);await p.waitForFunction(()=>document.title.startsWith('ready'));await p.evaluate(()=>document.fonts.ready);if(!h)console.log(await p.title());
await p.screenshot({path:path.join(__dirname,`Cinematy_Christmas_${n}.png`)})}));await b.close()})()
