const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const ROOT='/tmp/at', BASE='http://situs.lokal/';
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.geojson':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
const views=JSON.parse(process.argv[2]);
(async()=>{
 const b=await chromium.launch();
 const ctx=await b.newContext({viewport:{width:540,height:960},deviceScaleFactor:2,serviceWorkers:'block'});
 await ctx.route('**/*',r=>{const u=new URL(r.request().url());
   if(u.host!=='situs.lokal') return r.abort();
   let p=path.join(ROOT,decodeURIComponent(u.pathname)); if(p.endsWith('/'))p+='index.html';
   if(!fs.existsSync(p)) return r.fulfill({status:404,body:''});
   r.fulfill({status:200,contentType:mime[path.extname(p)]||'application/octet-stream',body:fs.readFileSync(p)});});
 await ctx.addInitScript(()=>{let _L;Object.defineProperty(window,'L',{configurable:true,get(){return _L},set(v){_L=v;const m=v.map;v.map=function(...a){const x=m.apply(this,a);window.__peta=x;return x}}})});
 for(const v of views){
  const p=await ctx.newPage(); await p.goto(BASE+(v.q||''),{waitUntil:'load'}); await p.waitForTimeout(2500);
  if(v.js) await p.evaluate(v.js); 
  if(v.view) await p.evaluate(([c,z])=>{window.__peta.setView(c,z,{animate:false});return 1},v.view);
  await p.waitForTimeout(1500); await p.screenshot({path:'/tmp/vid/peta/'+v.n+'.png'}); await p.close();
 }
 await b.close();})();
