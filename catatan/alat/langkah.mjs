// Lama satu langkah hitungan. Permainannya persis sama di tiap versi, dan versinya dijalankan bergantian sedikit-sedikit supaya suhu laptop dan program lain tidak memihak.
// Pakai: node langkah.mjs <putaran> <html...>
import {buka} from './peramban.mjs';const[,,k,...F]=process.argv,{halaman,tutup}=await buka({jam:true}),H=F.map(()=>[]),med=a=>[...a].sort((x,y)=>x-y)[a.length>>1];
try{const P=[];for(const f of F){const p=await halaman(f);P.push(p);await p.ev(`__maju(1500);document.querySelectorAll('dialog[open]').forEach(d=>d.close());rts.leaveHome();__benih(7);rts.load(null,{map:'besar',slot:0,bots:[1,2,3,4,5,6,7].map(i=>[i+2,1+i%3,null,null,null,null,0,0,null,0,i,"Bot "+i,""]),me:[0,0,'Kamu']});for(let i=0;i<6000;i++)rts.step(1/30);1`)}
 for(let r=0;r<+k;r++)for(let q=0;q<P.length;q++){const i=(q+r)%P.length;H[i].push(await P[i].ev('(()=>{const t=__asli();for(let i=0;i<300;i++)rts.step(1/30);return (__asli()-t)/300})()'))}
 F.forEach((f,i)=>console.log(f.split(/[\\/]/).slice(-2)[0].padEnd(12),'tengah',med(H[i]).toFixed(3),'ms | dibanding pertama',(med(H[i].map((x,r)=>x/H[0][r]))*100).toFixed(0)+'%'))}finally{await tutup()}
