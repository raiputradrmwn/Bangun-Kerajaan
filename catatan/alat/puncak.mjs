// Langkah hitungan yang paling lama di sebuah simpanan, dan pencarian jalan yang menyebabkannya. Butuh build tanpa minify (vite build --minify false).
// Pakai: node puncak.mjs <html tanpa minify> <simpanan.json> [detik permainan] [batas ms]
import {buka} from './peramban.mjs';import fs from 'node:fs';import path from 'node:path';const[,,f,json,detik=240,batas=8]=process.argv;
let h=fs.readFileSync(f,'utf8');const n0=h.length;
/* mencatat tiap pencarian: banyak petak, berhasil atau tidak, siapa yang meminta */
h=h.replace(/((?:const |var |let |, ?|\t)search[\w$]* = \(sx, sz, r, adj, taken\) => \{)/,'$1 const __t=performance.now();const __o=__cari(sx,sz,r,adj,taken);const __d=performance.now()-__t;(window.CR??=[]).push([__d,__o.ok,sisi,Math.round(Math.hypot(sx-r[0],sz-r[1])),__o.ex,__d>4?new Error().stack.split("\\n").slice(2,9).map(s=>s.trim().split(" ")[1]).join("<"):""]);return __o};const __cari=(sx, sz, r, adj, taken) => {').replace(/ok(: ok)?,\s*end: best/,m=>'ex: ex,'+m);
if(!h.includes('__cari=('))throw new Error('search tidak ketemu');const g=path.join(process.env.POTRET_TMP||'.','puncak'+process.pid+'.html');fs.writeFileSync(g,h);const{halaman,tutup}=await buka({jam:true});
try{const p=await halaman(g,'laptop');await p.ev(`(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());rts.leaveHome();__benih(3);performance.now=__asli;rts.load(JSON.parse(${JSON.stringify(fs.readFileSync(json,'utf8'))}));window.LK=[];return 1})()`);
 for(let k=0;k<detik/10;k++)await p.ev(`(()=>{for(let i=0;i<300;i++){CR=[];const t=__asli(),m=rts.mlm;rts.step(1/30);const d=__asli()-t;LK.push([d,m.n+m.f+Math.round(m.t-rts.S.time),CR.length,CR.reduce((a,c)=>a+c[0],0),d>${batas}?CR.sort((a,b)=>b[0]-a[0]).slice(0,2):0])}return 1})()`);
 const L=JSON.parse(await p.ev('JSON.stringify(LK)')),s=L.map(a=>a[0]).sort((a,b)=>a-b),q=x=>s[Math.min(s.length-1,Math.floor(s.length*x))].toFixed(1);
 console.log('langkah',s.length,'tengah',q(.5),'p99',q(.99),'p99,9',q(.999),'terburuk',q(1),'| di atas',batas+'ms:',s.filter(x=>x>batas).length,'| di atas 16ms:',s.filter(x=>x>16).length,'| di atas 30ms:',s.filter(x=>x>30).length);
 for(const a of L.sort((a,b)=>b[0]-a[0]).slice(0,+(process.env.BANYAK||14)))console.log(a[0].toFixed(0)+'ms',a[1],'pencarian',a[2],a[3].toFixed(0)+'ms',(a[4]||[]).map(c=>`[${c[0].toFixed(0)}ms ${c[1]?'ketemu':'BUNTU'} pihak${c[2]} jarak${c[3]} petak${c[4]} ${c[5]}]`).join(' '));console.log(p.errs.slice(0,2));
}finally{await tutup()}
