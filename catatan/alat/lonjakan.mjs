// Mencari langkah hitungan yang lama dan fungsi penyebabnya, di Bertahan Malam dengan 12 kerajaan.
// Pakai: node lonjakan.mjs <malam> <html...>     (BATAS=8 batas ms, PETA=benua, DETIK=265 lama permainan. Untuk nama fungsi, build dengan --minify false)
import {buka} from './peramban.mjs';const[,,malam,...F]=process.argv,{halaman,tutup}=await buka(),BATAS=+(process.env.BATAS||8),N=Math.round((process.env.DETIK||265)*30);
try{for(const f of F){const p=await halaman(f,'laptop');await p.ev(`(()=>{let s=777;Math.random=()=>{s=s+0x6D2B79F5|0;let x=Math.imul(s^s>>>15,1|s);x=x+Math.imul(x^x>>>7,61|x)^x;return((x^x>>>14)>>>0)/4294967296};window.requestAnimationFrame=()=>0;document.querySelectorAll('dialog[open]').forEach(d=>d.close());rts.leaveHome();
rts.load(null,{map:'${process.env.PETA||'benua'}',slot:0,bots:Array.from({length:11},(_,i)=>[i+1,1+(i+1)%3,null,null,null,null,0,0,null,1,i+1,'Bot'+(i+2),'']),me:[1,0,'Kamu'],mode:'malam',hero:'knight'});
const H=rts.blds.find(b=>!b.foe&&b.type==='hall');for(let i=0;i<45;i++)rts.addUnit(['soldier','archer','mage'][i%3],H.x-7+i%15,H.z+7+Math.floor(i/15));
rts.mlm.n=${malam}-1;rts.mlm.t=rts.S.time+240;window.L=[];window.tandaMulai=function tandaMulai(){const a=performance.now();while(performance.now()-a<30);return a};return 1})()`);
 if(!process.env.TANPA){await p.cmd('Profiler.enable');await p.cmd('Profiler.setSamplingInterval',{interval:250});await p.cmd('Profiler.start')}
 const t0=await p.ev('window.T0=tandaMulai()');
 for(let k=0;k<N;k+=150)await p.ev(`(()=>{for(let i=0;i<150;i++){const t=performance.now();rts.step(1/30);L.push([t,performance.now()-t,rts.S.time])}return 1})()`);
 const L=JSON.parse(await p.ev('JSON.stringify(L)')),S=L.map(x=>x[1]).sort((a,b)=>a-b),q=x=>+S[Math.min(S.length-1,Math.floor(S.length*x))].toFixed(1);
 console.log(f,'malam',malam,'langkah',L.length,JSON.stringify({tengah:q(.5),p99:q(.99),p999:q(.999),terburuk:q(1),['>'+BATAS]:S.filter(x=>x>BATAS).length,'>12':S.filter(x=>x>12).length,unit:await p.ev('rts.units.length')}),p.errs.slice(0,2));
 if(!process.env.TANPA){const{profile:P}=await p.cmd('Profiler.stop'),M=new Map(P.nodes.map(n=>[n.id,n])),up=new Map;for(const n of P.nodes)for(const c of n.children||[])up.set(c,n.id);
  const nama=i=>M.get(i).callFrame.functionName||'?';let t=P.startTime,geser=null;const W=[];P.samples.forEach((s,i)=>{t+=P.timeDeltas[i];if(geser==null&&nama(s)==='tandaMulai')geser=t/1000-t0;W.push([t/1000,s])});
  const semua={};let j=0;for(const[a,d,w]of L){if(d<=BATAS)continue;const I={};let n=0;while(j<W.length&&W[j][0]-geser<a)j++;for(let k=j;k<W.length&&W[k][0]-geser<a+d;k++){n++;const D=new Set;for(let x=W[k][1];x!=null;x=up.get(x))D.add(nama(x));for(const x of D)I[x]=(I[x]||0)+1}
   const top=Object.entries(I).filter(([k])=>!/^\(root\)|^\?$|^step0?$/.test(k)).sort((a,b)=>b[1]-a[1]).slice(0,9);for(const[k,v]of top)semua[k]=(semua[k]||0)+v/n*d;if(!process.env.RINGKAS)console.log('  detik',w.toFixed(0),d.toFixed(1)+'ms',top.map(([k,v])=>k+' '+(v/n*100).toFixed(0)).join(', '))}
  console.log('  TOTAL ms:',Object.entries(semua).sort((a,b)=>b[1]-a[1]).slice(0,16).map(([k,v])=>k+' '+v.toFixed(0)).join(', '))}
 await p.cmd('Page.navigate',{url:'about:blank'})}}finally{await tutup()}
