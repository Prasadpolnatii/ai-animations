// shot.mjs SITE OUT "i:v,i:v,..." [workers]  : stills by scene index and local progress; or raw frames "f123"
import {createRequire} from 'module';import http from 'http';import fs from 'fs';import path from 'path';
const load=p=>createRequire(p)('playwright');let pw;try{pw=load(import.meta.url)}catch{pw=load('/opt/node22/lib/node_modules/')}const {chromium}=pw;const [,,root,out,spec,nw='2']=process.argv;
const mime={'.html':'text/html','.jpg':'image/jpeg','.png':'image/png','.woff2':'font/woff2','.js':'text/javascript'};
const srv=http.createServer((q,r)=>{const f=path.join(root,path.normalize(decodeURIComponent(q.url.split('?')[0])));if(!f.startsWith(root)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(0);await new Promise(r=>srv.on('listening',r));
fs.mkdirSync(out,{recursive:true});const jobs=spec.split(',');const t0=Date.now();let done=0;
await Promise.all(Array.from({length:Math.min(+nw,jobs.length)},async()=>{const b=await chromium.launch({args:process.env.GPU?['--ignore-gpu-blocklist','--enable-gpu']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message.slice(0,600)));p.on('console',m=>m.type()=='error'&&console.log('C',m.text().slice(0,300)));
 await p.goto(`http://localhost:${srv.address().port}/renderer.html`);await p.waitForFunction(()=>window.ready||window.failure,null,{timeout:120000}).catch(e=>console.log('timeout'));const f=await p.evaluate(()=>window.failure);if(f){console.log('FAIL',f.slice(0,1500));await b.close();return}
 while(jobs.length){const j=jobs.shift();const t=Date.now();try{const d=await p.evaluate(j=>{let k;if(j[0]=='f')k=+j.slice(1);else{const [i,v]=j.split(':').map(Number),s=TIMING.scenes[i];k=s.s+Math.round(v*(s.e-s.s-1))}return [k,(j[0]=='f'?renderAtlas(k):tall(...j.split(':').map(Number))).toDataURL('image/jpeg',.9)]},j);
  fs.writeFileSync(`${out}/${String(d[0]).padStart(5,'0')}.jpg`,Buffer.from(d[1].split(',')[1],'base64'));done+=Date.now()-t}catch(e){console.log(j,String(e.message).slice(0,400))}}await b.close()}));
console.log('done',Date.now()-t0,'ms total; mean',done/spec.split(',').length);srv.close();
