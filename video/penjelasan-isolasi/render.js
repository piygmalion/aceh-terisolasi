const { chromium } = require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
for(const f of fs.readdirSync('out').filter(x=>x.endsWith('.html'))){await p.goto('file:///tmp/vid/out/'+f);await p.waitForTimeout(300);await p.screenshot({path:'out/'+f.replace('.html','.png')});}
await b.close();})();
