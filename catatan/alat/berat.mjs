// Bagian kode yang paling berat di sebuah simpanan, dan jeda-jeda terpanjangnya. Hasilnya milidetik per gambar.
// Pakai: node berat.mjs <html> <simpanan.json> [detik] [lambat] [zoom] [ukuran]
import {buka} from './peramban.mjs';import fs from 'node:fs';const[,,f,json,detik=10,lambat=1,zoom=48,uk='lebar']=process.argv,{halaman,tutup}=await buka();
try{const p=await halaman(f,uk);await p.ev(`(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());rts.leaveHome();rts.load(JSON.parse(${JSON.stringify(fs.readFileSync(json,'utf8'))}));const H=rts.blds.find(b=>!b.foe&&b.type==='hall'),e=rts.eye;e.x=e.tx=H.x;e.z=e.tz=H.z;e.d=e.td=${zoom};return 1})()`);await p.ev('new Promise(r=>setTimeout(r,2500))');
 await p.cmd('Emulation.setCPUThrottlingRate',{rate:+lambat});await p.cmd('Profiler.enable');await p.cmd('Profiler.setSamplingInterval',{interval:250});await p.cmd('Profiler.start');
 const r=JSON.parse(await p.ev(`new Promise(ok=>{const g=[];let l=performance.now();const t0=l;const f=()=>{const t=performance.now();g.push(t-l);l=t;t-t0>${detik}*1000?ok(JSON.stringify(g)):requestAnimationFrame(f)};requestAnimationFrame(f)})`));
 const{profile:P}=await p.cmd('Profiler.stop'),N=new Map(P.nodes.map(n=>[n.id,n])),up=new Map;for(const n of P.nodes)for(const c of n.children||[])up.set(c,n.id);
 const I={},X={},M={};let t=P.startTime,task=null;const nm=n=>(n.callFrame.functionName||'?')+':'+n.callFrame.lineNumber+':'+n.callFrame.columnNumber;
 const T=[];P.samples.forEach((s,i)=>{const d=P.timeDeltas[i]/1000;t+=P.timeDeltas[i];const st=[];for(let x=s;x!=null;x=up.get(x))st.push(N.get(x));const top=st.length>1&&!/idle|program/.test(st[0].callFrame.functionName);X[nm(st[0])]=(X[nm(st[0])]||0)+d;for(const k of new Set(st.map(nm)))I[k]=(I[k]||0)+d;if(top){if(!task)T.push(task={d:0,m:{}});task.d+=d;for(const k of new Set(st.map(nm)))task.m[k]=(task.m[k]||0)+d}else task=null});
 const G=[...r].sort((a,b)=>a-b),n=r.length,ls=(o,b)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,b).map(([k,v])=>k+' '+(v/n).toFixed(2)).join(' | ');
 console.log('gambar',n,'fps',(n/detik).toFixed(0),'jeda50',G[n>>1].toFixed(1),'jeda99',G[Math.floor(n*.99)].toFixed(1),'terlama',G.slice(-6).map(x=>x.toFixed(0)).join(','),'unit',await p.ev('rts.units.length'),'panggilan',await p.ev('rts.R.info.render.calls'),'segitiga',await p.ev('rts.R.info.render.triangles'));
 console.log('TERMASUK ANAK:',ls(I,42));console.log('SENDIRI:',ls(X,28));
 for(const o of T.sort((a,b)=>b.d-a.d).slice(0,4))console.log('JEDA',o.d.toFixed(0)+'ms:',Object.entries(o.m).sort((a,b)=>b[1]-a[1]).slice(0,14).map(([k,v])=>k+' '+v.toFixed(0)).join(' > '));
}finally{await tutup()}
