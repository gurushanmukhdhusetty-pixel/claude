// node rrender.js <startFrame> <endFrame> <out.mp4>   renders ../tribute/tribute65.html (1080x1920, 30fps)
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');const {spawn}=require('child_process');
(async()=>{const [s,e,file]=[+process.argv[2],+process.argv[3],process.argv[4]];
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
 p.on('pageerror',x=>console.error('PAGEERR',x.message));
 await p.goto('file://'+path.resolve(__dirname,'../tribute/tribute65.html'));
 await p.evaluate(l=>init(l),fs.readFileSync(path.join(__dirname,'assets/logo.svg'),'utf8'));
 await p.evaluate(()=>document.fonts.ready);
 const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','16','-pix_fmt','yuv420p',file],{stdio:['pipe','inherit','inherit']});
 for(let f=s;f<e;f++){await p.evaluate(t=>render(t),f/30);const buf=await p.screenshot({type:'jpeg',quality:95});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));if(f%300===0)console.log('frame',f);}
 ff.stdin.end();await new Promise(r=>ff.on('close',r));await b.close();})();
