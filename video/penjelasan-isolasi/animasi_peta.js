const { chromium } = require('playwright'); const fs=require('fs'), path=require('path'), {execSync}=require('child_process');
const ROOT='/tmp/at', BASE='http://situs.lokal/';
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.geojson':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
const [,, nama, q, durasi, fps] = process.argv;
const RUTE=JSON.parse(fs.readFileSync('/tmp/vid/anim/rute.json'));
const DESA=JSON.parse(fs.readFileSync('/tmp/at/data/daerah-terisolasi.geojson')).features.filter(f=>f.properties.jenis==='desa'&&f.properties.status_akses==='terputus').map(f=>[f.geometry.coordinates[1],f.geometry.coordinates[0]]);
(async()=>{
 const b=await chromium.launch();
 const ctx=await b.newContext({viewport:{width:540,height:960},deviceScaleFactor:2,serviceWorkers:'block'});
 await ctx.route('**/*',r=>{const u=new URL(r.request().url()); if(u.host!=='situs.lokal') return r.abort();
   let p=path.join(ROOT,decodeURIComponent(u.pathname)); if(p.endsWith('/'))p+='index.html';
   if(!fs.existsSync(p)) return r.fulfill({status:404,body:''});
   r.fulfill({status:200,contentType:mime[path.extname(p)]||'application/octet-stream',body:fs.readFileSync(p)});});
 await ctx.addInitScript(()=>{let _L;Object.defineProperty(window,'L',{configurable:true,get(){return _L},set(v){_L=v;const m=v.map;v.map=function(...a){const x=m.apply(this,a);window.__peta=x;return x}}})});
 const p=await ctx.newPage(); await p.goto(BASE+(q==='-'?'':q),{waitUntil:'load'}); await p.waitForTimeout(3000);
 await p.evaluate(([RUTE,DESA,nama])=>{
  const m=window.__peta; m.options.zoomSnap=0; const L=window.L;
  const pane=m.createPane('anim'); pane.style.zIndex=650; pane.style.pointerEvents='none';
  const ren=L.svg({pane:'anim'});
  const ease=x=>x<0?0:x>1?1:x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2;
  const lerp=(a,b,t)=>a+(b-a)*t;
  const prog=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
  const line=(c,w,dash)=>L.polyline([],{renderer:ren,color:c,weight:w,opacity:.95,dashArray:dash,lineCap:'round',lineJoin:'round'}).addTo(m);
  const halo=(c)=>L.polyline([],{renderer:ren,color:c,weight:14,opacity:.35,lineCap:'round'}).addTo(m);
  function grow(pl,hl,pts,f){const n=Math.max(0,Math.round(pts.length*f));const s=pts.slice(0,n);pl.setLatLngs(s);if(hl)hl.setLatLngs(s);}
  const rings=[];
  function ring(ll,c,start){const r=L.circleMarker(ll,{renderer:ren,radius:10,color:c,weight:4,fill:false,opacity:0}).addTo(m);const dot=L.circleMarker(ll,{renderer:ren,radius:7,color:'#fff',weight:3,fillColor:c,fillOpacity:1,opacity:0,fill:true}).addTo(m);rings.push({r,dot,start});}
  function upd(t){for(const g of rings){if(t<g.start){g.r.setStyle({opacity:0});g.dot.setStyle({opacity:0,fillOpacity:0});continue;}const ph=((t-g.start)%1.2)/1.2;g.r.setRadius(10+ph*26);g.r.setStyle({opacity:1-ph});g.dot.setStyle({opacity:1,fillOpacity:1});}}
  function cam(t,keys){let i=0;while(i<keys.length-2&&t>keys[i+1][0])i++;const [t0,c0,z0]=keys[i],[t1,c1,z1]=keys[i+1];const e=ease(prog(t,t0,t1));m.setView([lerp(c0[0],c1[0],e),lerp(c0[1],c1[1],e)],lerp(z0,z1,e),{animate:false});}
  if(nama==='jalan'){
    const B=RUTE['Bergang'],K=RUTE['Karang Ampar'],AP=RUTE['Arul Pertik'];
    const bBiru=B.pts.slice(0,B.putus+1), bMerah=B.pts.slice(B.putus);
    const kMerah=K.pts.slice(K.putus);
    const hb=halo('#1d4e9e'),lb=line('#1d4e9e',5),lbm=line('#c8102e',5,'10 9'),lkm=line('#c8102e',5,'10 9');
    const ha=halo('#1d4e9e'),la=line('#1d4e9e',5);
    ring([4.8171,96.707],'#c8102e',4.4);
    ring([4.84021,96.64441],'#c8102e',7.0);ring([4.89101,96.59609],'#c8102e',7.7);ring([4.80209,96.59998],'#c8102e',8.4);
    ring([4.6322,96.6463],'#c8102e',15.2);ring([4.68812,96.548],'#c8102e',16.0);
    const keys=[[0,[4.73,96.80],10.4],[4.6,[4.78,96.71],11.7],[6.6,[4.78,96.71],11.7],[8.6,[4.815,96.64],11.4],[12.1,[4.815,96.64],11.4],[13.9,[4.65,96.66],10.9],[17.8,[4.645,96.62],11.3]];
    window.__frame=t=>{cam(t,keys);grow(lb,hb,bBiru,ease(prog(t,0.4,4.4)));grow(lbm,null,bMerah,prog(t,4.5,5.6));grow(lkm,null,kMerah,prog(t,6.6,8.6));grow(la,ha,AP.pts,ease(prog(t,12.4,15.8)));upd(t);};
  } else {
    DESA.forEach((ll,i)=>ring(ll,'#c8102e',0.4+i*0.17));
    const keys=[[0,[4.5,96.9],9.0],[9.1,[4.53,96.88],9.4]];
    window.__frame=t=>{cam(t,keys);upd(t);};
  }
  return 1;
 },[RUTE,DESA,nama]);
 const dir='/tmp/vid/anim/'+nama; fs.rmSync(dir,{recursive:true,force:true}); fs.mkdirSync(dir,{recursive:true});
 const N=Math.round(parseFloat(durasi)*parseInt(fps));
 for(let i=0;i<N;i++){ await p.evaluate(t=>{window.__frame(t);return 1},i/parseInt(fps)); await p.screenshot({path:`${dir}/f${String(i).padStart(4,'0')}.jpg`,type:'jpeg',quality:88}); }
 await b.close();
 execSync(`ffmpeg -v error -y -framerate ${fps} -i ${dir}/f%04d.jpg -c:v libx264 -pix_fmt yuv420p -crf 20 -movflags +faststart /tmp/vid/anim/${nama}.mp4`);
 console.log('ok',N);
})();
