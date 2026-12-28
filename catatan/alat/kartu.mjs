// Mengukur beban kartu grafis: segitiga, perintah gambar, dan gambar per detik di beberapa jarak kamera, untuk tiap tingkat kualitas.
// Pakai: node kartu.mjs <html> [jarak,jarak] [gfx,gfx]   (LEMAH=1 memakai kartu grafis bawaan prosesor, BK_ANGLE=swiftshader tanpa kartu grafis, TK=ukuran layar)
import {buka} from './peramban.mjs';import fs from 'node:fs';
const [,,F,Z='30,60,115,170',Q='1,2']=process.argv,{halaman,tutup}=await buka();
const AWAL=`(()=>{const P=WebGL2RenderingContext.prototype,H=window.__h={tri:0,cmd:0,bay:0,fb:null};
const gc=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,o){const c=gc.call(this,t,o&&${process.env.LEMAH?1:0}?{...o,powerPreference:'low-power'}:o);if(/webgl/.test(t)&&c)window.__gl=c;return c};
const b=P.bindFramebuffer;P.bindFramebuffer=function(t,f){H.fb=f;return b.call(this,t,f)};
const w=(n,f)=>{const a=P[n];P[n]=function(...x){const k=f(x)/3;H.cmd++;H.tri+=k;if(H.fb)H.bay+=k;return a.apply(this,x)}};
w('drawElements',x=>x[1]);w('drawArrays',x=>x[2]);w('drawElementsInstanced',x=>x[1]*x[4]);w('drawArraysInstanced',x=>x[2]*x[3])})()`;
try{const p=await halaman(F,process.env.TK||'laptop',AWAL);
await p.ev(`(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());rts.leaveHome();${process.env.MUAT?`rts.load(${fs.readFileSync(process.env.MUAT,'utf8')});const H=rts.blds.find(b=>!b.foe&&b.type==="hall");`:`rts.load(null,{map:'besar',slot:0,bots:Array.from({length:11},(_,i)=>[i+1,1+(i+1)%3,null,null,null,null,0,0,null,1,i+1,'Bot'+(i+2),'']),me:[1,0,'Kamu'],mode:'malam',hero:'knight'});
const H=rts.blds.find(b=>!b.foe&&b.type==='hall');for(let i=0;i<45;i++)rts.addUnit(['soldier','archer','mage'][i%3],H.x-7+i%15,H.z+7+Math.floor(i/15));for(let i=0;i<300;i++)rts.step(1/30);`}return 1})()`);
console.log(await p.ev(`(()=>{const g=__gl,e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e.UNMASKED_RENDERER_WEBGL)+' '+g.drawingBufferWidth+'x'+g.drawingBufferHeight})()`));
for(const q of Q.split(','))for(const z of Z.split(',')){
 await p.ev(`(()=>{const s=document.getElementById('w-gfx');s.value=${q};s.dispatchEvent(new Event('change',{bubbles:true}));s.dispatchEvent(new Event('input',{bubbles:true}));const H=rts.blds.find(b=>!b.foe&&b.type==='hall'),e=rts.eye;e.x=e.tx=H.x;e.z=e.tz=H.z;e.d=e.td=${z};return 1})()`);
 if(process.env.CPU)await p.cmd('Emulation.setCPUThrottlingRate',{rate:+process.env.CPU});if(process.env.PROFIL){await p.cmd('Profiler.enable');await p.cmd('Profiler.setSamplingInterval',{interval:300});await p.cmd('Profiler.start')}
 const r=await p.ev(`new Promise(ok=>setTimeout(()=>{let n=0,t0=performance.now(),l=t0,m=0;Object.assign(__h,{tri:0,cmd:0,bay:0});const f=()=>{const t=performance.now();m=Math.max(m,t-l);l=t;n++;if(t-t0>1800)ok({fps:Math.round(n/(t-t0)*1000),ribuSegitiga:Math.round(__h.tri/n/1000),bayangan:Math.round(__h.bay/n/1000),perintah:Math.round(__h.cmd/n),piksel:__gl.drawingBufferWidth+'x'+__gl.drawingBufferHeight});else requestAnimationFrame(f)};requestAnimationFrame(f)},900))`);
 if(process.env.PROFIL){const{profile:P}=await p.cmd('Profiler.stop'),N=new Map(P.nodes.map(n=>[n.id,n])),up=new Map,T={},I={};for(const n of P.nodes)for(const c of n.children||[])up.set(c,n.id);const nm=n=>n.callFrame.functionName+':'+n.callFrame.lineNumber;for(const i of P.samples){T[nm(N.get(i))]=(T[nm(N.get(i))]||0)+1;const s=new Set;for(let k=i;k;k=up.get(k))s.add(nm(N.get(k)));for(const k of s)I[k]=(I[k]||0)+1}const f=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,22).map(([k,v])=>k+' '+(v/P.samples.length*100).toFixed(1)+'%').join(', ');console.log('sendiri:',f(T),'\ntermasuk:',f(I))}
 console.log('gfx',q,'jarak',z,JSON.stringify(r));if(process.env.FOTO)await p.foto(`${process.env.FOTO}-${q}-${z}.png`)}
if(p.errs.length)console.log(p.errs.slice(0,3))}finally{await tutup()}
