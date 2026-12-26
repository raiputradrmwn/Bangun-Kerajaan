// Memotret layar game lewat Chrome headless. Pakai: node potret.mjs <file html> <folder hasil> [desktop,hp] [nama adegan,...]
// Tidak menyentuh tab yang sedang dipakai, dan memblokir PeerJS.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {spawn} from 'node:child_process';
const [,,file,out,sizes='desktop,hp',only='']=process.argv;
const SIZE={desktop:[1440,860,1,false],laptop:[1280,720,1,false],hp:[375,812,2,true],lebar:[1920,1080,1,false],miring:[812,375,2,true]};
const srv=http.createServer((q,r)=>{r.setHeader('content-type','text/html; charset=utf-8');r.setHeader('cache-control','no-store');r.end(fs.readFileSync(file))}).listen(0,'127.0.0.1');
await new Promise(r=>srv.once('listening',r));const url=`http://127.0.0.1:${srv.address().port}/`;
const prof=fs.mkdtempSync(path.join(process.env.POTRET_TMP||os.tmpdir(),'bk-'));
const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--remote-debugging-port=0',`--user-data-dir=${prof}`,'--no-first-run','--mute-audio','--hide-scrollbars','--use-angle=d3d11','--ignore-gpu-blocklist','about:blank'],{stdio:['ignore','ignore','pipe']});
const ws=await new Promise((ok,no)=>{let s='';const t=setTimeout(()=>no(new Error('chrome tidak jalan '+s)),20000);chrome.stderr.on('data',d=>{s+=d;const m=/ws:\/\/\S+/.exec(s);if(m){clearTimeout(t);ok(m[0])}})});
const sock=new WebSocket(ws);await new Promise(r=>sock.onopen=r);let id=0;const wait=new Map,errs=[];
sock.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const w=wait.get(m.id);wait.delete(m.id);m.error?w[1](new Error(JSON.stringify(m.error))):w[0](m.result)}else if(m.method==='Runtime.exceptionThrown')errs.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);else if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errs.push(m.params.args.map(a=>a.value||a.description).join(' '))};
const send=(method,params={},sessionId)=>new Promise((a,b)=>{const i=++id;wait.set(i,[a,b]);sock.send(JSON.stringify({id:i,method,params,sessionId}))});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const {ADEGAN}=await import('./adegan.mjs');fs.mkdirSync(out,{recursive:true});
try{for(const z of sizes.split(',')){const[w,h,d,mob]=SIZE[z];const{targetId}=await send('Target.createTarget',{url:'about:blank'}),{sessionId:s}=await send('Target.attachToTarget',{targetId,flatten:true});
 const cmd=(m,p)=>send(m,p,s);await cmd('Page.enable');await cmd('Runtime.enable');await cmd('Network.enable');await cmd('Network.setBlockedURLs',{urls:['*peerjs*']});
 await cmd('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:d,mobile:mob});if(mob)await cmd('Emulation.setTouchEmulationEnabled',{enabled:true});
 const ev=async x=>{const r=await cmd('Runtime.evaluate',{expression:x,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw new Error((r.exceptionDetails.exception?.description||r.exceptionDetails.text)+'\n'+x.slice(0,200));return r.result.value};
 await cmd('Page.navigate',{url});for(let i=0;i<150&&!await ev('!!window.rts&&!document.getElementById("boot")');i++)await sleep(200);await ev('document.fonts.ready.then(()=>1)');
 for(const a of ADEGAN){if(only&&!only.split(',').includes(a.n)&&!a.wajib)continue;if(a.hanya&&a.hanya!==(mob?'hp':'desktop'))continue;await ev(`(async()=>{${a.js}})()`);await sleep(a.ms||700);if(only&&!only.split(',').includes(a.n))continue;
  const r=await cmd('Page.captureScreenshot',{format:'jpeg',quality:88});fs.writeFileSync(path.join(out,`${z}-${a.n}.jpg`),Buffer.from(r.data,'base64'));
  const over=await ev(`JSON.stringify([...document.querySelectorAll('button,h2,.pn,footer,dialog[open]')].filter(e=>e.offsetParent&&(()=>{const r=e.getBoundingClientRect();return r.right>innerWidth+1||r.left<-1})()).slice(0,5).map(e=>e.id||e.className||e.textContent.slice(0,20)))`);if(over!=='[]')console.log(z,a.n,'keluar layar:',over)}
 await send('Target.closeTarget',{targetId})}
 console.log('selesai',out,'error:',errs.length?errs:'tidak ada')}finally{sock.close();chrome.kill();srv.close();await sleep(500);try{fs.rmSync(prof,{recursive:true,force:true})}catch{}}
