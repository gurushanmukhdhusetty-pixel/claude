const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('file://'+__dirname+'/workshop_sponsorship.html');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);
await p.pdf({path:__dirname+'/Cinematy_Workshop_Sponsorship_Proposal.pdf',format:'A4',printBackground:true,preferCSSPageSize:true,displayHeaderFooter:true,headerTemplate:'<span></span>',
footerTemplate:'<div style="width:100%;padding:0 18mm;font-family:monospace;font-size:7pt;letter-spacing:.16em;color:#999;display:flex;justify-content:space-between;text-transform:uppercase"><span>Cinematy · Workshop sponsorship</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>'});await b.close()})();
