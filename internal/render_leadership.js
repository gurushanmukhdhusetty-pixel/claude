const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('file://'+__dirname+'/leadership.html');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);
await p.pdf({path:__dirname+'/Cinematy_Team_Leadership.pdf',format:'A4',printBackground:true,preferCSSPageSize:true,displayHeaderFooter:true,headerTemplate:'<span></span>',
footerTemplate:'<div style="width:100%;padding:0 20mm;font-family:monospace;font-size:7pt;letter-spacing:.16em;color:#999;display:flex;justify-content:space-between;text-transform:uppercase"><span>Cinematy · Team leadership</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>'});await b.close()})();
