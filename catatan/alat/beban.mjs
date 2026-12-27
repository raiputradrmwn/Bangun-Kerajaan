// Menghitung kerja per gambar yang beratnya berbeda-beda di tiap browser: tulisan di kanvas, tulisan panel yang ditulis ulang padahal sama, pembacaan ukuran, dan kiriman ke WebGL.
// Jumlahnya sama di semua browser, waktunya milik Chrome. Perintah gambar WebGL dilewati supaya komputer tanpa kartu grafis tetap bisa mengukur. Pakai: node beban.mjs <ukuran> <html...>   (build dengan --minify false supaya nama fungsinya terbaca)
import {buka} from './peramban.mjs';const[,,uk,...F]=process.argv,{halaman,tutup}=await buka();
const HITUNG=`(()=>{const h=window.__h={},a=k=>h[k]=(h[k]||0)+1,C=CanvasRenderingContext2D.prototype,G=WebGL2RenderingContext.prototype;
for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])G[k]=()=>{a('perintah gambar')};
const b=(o,k,n)=>{const f=o[k];o[k]=function(...x){a(n||k);return f.apply(this,x)}};for(const k of ['strokeText','fillText','measureText','drawImage','roundRect'])b(C,k);
const s=G.bufferSubData;G.bufferSubData=function(...x){a('bufferSubData');h.KB=(h.KB||0)+(x[4]?x[4]*4:x[2]?.byteLength||0)/1024;return s.apply(this,x)};
b(Element.prototype,'getBoundingClientRect','baca ukuran');const g=window.getComputedStyle;window.getComputedStyle=(...x)=>{a('baca ukuran');return g(...x)};
for(const[o,k]of[[HTMLElement.prototype,'offsetHeight'],[HTMLElement.prototype,'offsetWidth'],[Element.prototype,'clientWidth'],[Element.prototype,'clientHeight'],[Element.prototype,'scrollTop'],[Element.prototype,'scrollLeft']]){const d=Object.getOwnPropertyDescriptor(o,k);Object.defineProperty(o,k,{...d,get(){a('baca ukuran');return d.get.call(this)}})}
const sama=(o,k)=>{const d=Object.getOwnPropertyDescriptor(o,k);Object.defineProperty(o,k,{...d,set(v){a(d.get.call(this)===String(v)?'tulis sama '+k:'tulis baru '+k);d.set.call(this,v)}})};sama(Node.prototype,'textContent');sama(Element.prototype,'innerHTML')})()`;
try{for(const f of F){const p=await halaman(f,uk,HITUNG);/* acakan berbenih dan gambarnya ditahan selama maju, supaya dua versi diukur di keadaan yang sama */ await p.ev(`(()=>{let s=777;Math.random=()=>{s=s+0x6D2B79F5|0;let x=Math.imul(s^s>>>15,1|s);x=x+Math.imul(x^x>>>7,61|x)^x;return((x^x>>>14)>>>0)/4294967296};const asli=window.requestAnimationFrame.bind(window),tahan=[];window.requestAnimationFrame=f=>tahan.push(f);window.__lepas=()=>{window.requestAnimationFrame=asli;tahan.forEach(f=>asli(f))};document.querySelectorAll('dialog[open]').forEach(d=>d.close());rts.leaveHome();
rts.load(null,{map:'besar',slot:0,bots:Array.from({length:11},(_,i)=>[i+1,1+(i+1)%3,null,null,null,null,0,0,null,1,i+1,'Bot'+(i+2),'']),me:[1,0,'Kamu'],mode:'malam',hero:'knight'});
const H=rts.blds.find(b=>!b.foe&&b.type==='hall');for(let i=0;i<45;i++)rts.addUnit(['soldier','archer','mage'][i%3],H.x-7+i%15,H.z+7+Math.floor(i/15));rts.mlm.n=9;rts.mlm.t=rts.S.time+240;return 1})()`);
 for(let k=0;k<53;k++)await p.ev('(()=>{for(let i=0;i<150;i++)rts.step(1/30);return 1})()');
 await p.ev(`(()=>{const H=rts.blds.find(b=>!b.foe&&b.type==='hall'),e=rts.eye;e.x=e.tx=H.x;e.z=e.tz=H.z;e.d=e.td=48;__lepas();return new Promise(r=>setTimeout(r,1500))})()`);
 await p.cmd('Performance.enable');const M=async()=>Object.fromEntries((await p.cmd('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
 await p.cmd('Profiler.enable');await p.cmd('Profiler.setSamplingInterval',{interval:200});await p.cmd('Profiler.start');const a=await M();
 const r=JSON.parse(await p.ev(`new Promise(ok=>{for(const k in __h)delete __h[k];let n=0;const t0=performance.now(),f=()=>{n++;const t=performance.now()-t0;t>8000?ok(JSON.stringify({n,t,h:__h})):requestAnimationFrame(f)};requestAnimationFrame(f)})`));
 const z=await M(),{profile:P}=await p.cmd('Profiler.stop'),N=new Map(P.nodes.map(n=>[n.id,n])),up=new Map,I={};for(const n of P.nodes)for(const c of n.children||[])up.set(c,n.id);
 for(const i of P.samples){const d=new Set;for(let x=i;x!=null;x=up.get(x))d.add(N.get(x).callFrame.functionName);for(const k of d)I[k]=(I[k]||0)+1}
 const q=(P.endTime-P.startTime)/1000/P.samples.length,ms=k=>+((I[k]||0)*q/r.n).toFixed(3),dt=r.t/1000;
 console.log(uk,f.split('/').slice(-2).join('/'),r.n,'gambar dalam',dt.toFixed(1),'detik');
 console.log('  per gambar',JSON.stringify(Object.fromEntries(['strokeText','fillText','drawImage','measureText','bufferSubData','KB','perintah gambar'].map(k=>[k,+((r.h[k]||0)/r.n).toFixed(1)]))));
 console.log('  per detik',JSON.stringify(Object.fromEntries(['baca ukuran','roundRect','tulis sama textContent','tulis baru textContent','tulis sama innerHTML','tulis baru innerHTML'].map(k=>[k,+((r.h[k]||0)/dt).toFixed(1)]))));
 console.log('  ms per gambar',JSON.stringify(Object.fromEntries(['overlay','label','visuals','susun','watchG','frame'].map(k=>[k,ms(k)]))),'ms per detik',JSON.stringify(Object.fromEntries(['drawMini','wilayah','ui'].map(k=>[k,+(ms(k)*r.n/dt).toFixed(1)]))),'gaya+tata letak ms per detik',+(((z.RecalcStyleDuration+z.LayoutDuration)-(a.RecalcStyleDuration+a.LayoutDuration))*1000/dt).toFixed(1),p.errs.slice(0,2));
 await p.cmd('Page.navigate',{url:'about:blank'})}}finally{await tutup()}
