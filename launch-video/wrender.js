// node wrender.js <page.html[?query]> <startFrame> <endFrame> <out.mp4> [width] [height]
// Renders a render(t) page at 30fps (default 1920x1080). init(logo) may be async.
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');const {spawn}=require('child_process');
(async()=>{const [html,s,e,file]=[process.argv[2],+process.argv[3],+process.argv[4],process.argv[5]];
 const W=+(process.argv[6]||1920),H=+(process.argv[7]||1080);
 const [p0,q]=html.split('?');
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:W,height:H}});
 p.on('pageerror',x=>console.error('PAGEERR',x.message));
 p.on('console',m=>{if(m.type()==='error')console.error('CONSOLE',m.text())});
 await p.goto('file://'+path.resolve(p0)+(q?'?'+q:''));
 await p.evaluate(()=>document.fonts.ready);
 await p.evaluate(l=>init(l),fs.readFileSync(path.join(__dirname,'assets/logo.svg'),'utf8'));
 const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','14','-pix_fmt','yuv420p',file],{stdio:['pipe','inherit','inherit']});
 for(let f=s;f<e;f++){await p.evaluate(t=>render(t),f/30);const buf=await p.screenshot({type:'jpeg',quality:97});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));if(f%150===0)console.log('frame',f);}
 ff.stdin.end();await new Promise(r=>ff.on('close',r));await b.close();})();
