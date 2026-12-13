// node render.js <startFrame> <endFrame> <out.mp4> [query] [fps=60]
// Renders reel.html at 1080x1920. Frames are 1/fps apart; the final encode blends pairs of 60 fps frames into 30 fps (motion blur).
const {chromium}=require('playwright');const path=require('path');const {spawn}=require('child_process');
(async()=>{const [s,e,file,q='',fps='60']=process.argv.slice(2);const F=+fps;
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:+(process.env.W||1080),height:+(process.env.H||1920)}});
 p.on('pageerror',x=>console.error('PAGEERR',x.message));
 await p.goto('file://'+path.resolve(__dirname,process.env.PAGE||'reel.html')+(q?'?'+q.replace(/^\?/,''):''));await p.waitForFunction(()=>window.READY);
 const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(F),'-c:v','png','-i','-','-c:v','libx264','-preset','medium','-crf','10','-pix_fmt','yuv420p',file],{stdio:['pipe','inherit','inherit']});
 for(let f=+s;f<+e;f++){await p.evaluate(t=>render(t),f/F);const buf=await p.screenshot({type:'png'});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));}
 ff.stdin.end();await new Promise(r=>ff.on('close',r));await b.close();})();
