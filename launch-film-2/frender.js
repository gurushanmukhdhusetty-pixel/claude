// node frender.js <startFrame> <endFrame> <out.mp4> [v=tar] [fps=60]   renders film.html at 1920x1080
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');const {spawn}=require('child_process');
(async()=>{const [s,e,file,q='v=tar',fps='60']=process.argv.slice(2);const F=+fps;
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
 p.on('pageerror',x=>console.error('PAGEERR',x.message));
 await p.goto('file://'+path.resolve(__dirname,'film.html')+'?'+q.replace(/^\?/,''));
 await p.evaluate(l=>init(l),fs.readFileSync(path.join(__dirname,'../launch-video/assets/logo.svg'),'utf8'));
 await p.evaluate(()=>document.fonts.ready);
 const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(F),'-c:v','png','-i','-','-c:v','libx264','-preset','medium','-crf','10','-pix_fmt','yuv420p',file],{stdio:['pipe','inherit','inherit']});
 for(let f=+s;f<+e;f++){await p.evaluate(t=>render(t),f/F);const buf=await p.screenshot({type:'png'});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));}
 ff.stdin.end();await new Promise(r=>ff.on('close',r));await b.close();})();
