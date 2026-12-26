// Foto mode Bertahan Malam. Pakai: node fotomalam.mjs <html> <folder> <ukuran> [adegan,adegan]. Ukuran: desktop laptop hp miring tablet lebar
import {buka} from './peramban.mjs';import fs from 'node:fs';const[,,file,dir,uk='laptop',pilih='']=process.argv,{halaman,tutup}=await buka({jam:true});fs.mkdirSync(dir,{recursive:true});
const J=[['pilih',`document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.getElementById('h-malam-b').click()`],
['awal',`rts.leaveHome();__benih(5);rts.load(null,{map:'besar',slot:0,bots:Array.from({length:11},(_,i)=>[i+1,1+(i+1)%3,null,null,null,null,0,0,null,1,i+1,'Bot '+(i+2),'']),me:[1,0,'Kamu'],mode:'malam',hero:'knight'});for(let i=0;i<300;i++)rts.step(1/30)`],
['bangun',`document.querySelector('[data-a="tab:b"]')?.click()`],
['kerja',`document.querySelector('[data-a="tab:k"]')?.click()`],
['kota',`(()=>{const h=rts.blds.find(b=>b.type==='hall');rts.S.gold=rts.S.wood=9999;rts.S.coal=300;const c=(t,k)=>{for(let q=3;q<20;q++)for(let a=-q;a<=q;a++)for(const[i,j]of[[h.i+a,h.j+q],[h.i+q,h.j+a],[h.i+a,h.j-q],[h.i-q,h.j+a]])if(rts.canPlace(t,i,j)){const b=rts.addBld(t,i,j,1);if(k)rts.setKind(b,k);return b}};c('rax');c('house');c('sawah');c('sawah');c('tower','bow');c('tower','cannon');c('smith');c('obor');c('obor');c('duri');c('duri');c('house');c('mill');for(let i=0;i<10;i++)rts.addUnit(i%2?'archer':'soldier',h.x+4+i%5,h.z+6);for(let i=0;i<240;i++)rts.step(1/30);rts.ui(true)})()`],
['malam',`(()=>{rts.mlm.n=4;rts.mlm.t=rts.S.time+1;for(let i=0;i<900;i++)rts.step(1/30);rts.select([]);rts.ui(true)})()`],
['fajar',`(()=>{for(const u of [...rts.units])if(u.raid!=null)u.dmg=1e9;rts.mlm.q=[];for(let i=0;i<300;i++)rts.step(1/30);rts.select([]);rts.ui(true)})()`],
['pandai',`(()=>{rts.S.pilih=null;rts.select([rts.blds.find(b=>b.type==='smith')]);rts.ui(true)})()`],
['menara',`(()=>{rts.select([rts.blds.find(b=>b.type==='tower')]);rts.ui(true)})()`],
['tambang',`(()=>{const m=rts.mines.find(m=>m.kind==='coal');rts.select([m]);rts.goTo?.(m.i+2,m.j+2);rts.eye.x=rts.eye.tx=m.i+2;rts.eye.z=rts.eye.tz=m.j+2;rts.ui(true)})()`],
['kalah',`(()=>{rts.select([]);for(const b of [...rts.blds])if(b.type==='hall')rts.raze?rts.raze(b):b.dmg=1e9;for(let i=0;i<90;i++)rts.step(1/30)})()`]];
try{const p=await halaman(file,uk);await p.ev('__maju(1500,1000/30);1');for(const[n,js]of J){try{await p.ev(`(()=>{${js};return 1})()`)}catch(e){console.log(n,'GAGAL',String(e).slice(0,300))}if(pilih&&!pilih.split(',').includes(n))continue;await p.ev(`__maju(${n==='malam'||n==='fajar'?2600:900},1000/30);1`);await p.foto(`${dir}/${uk}-${n}.png`)}console.log(uk,'error',p.errs.length,p.errs.slice(0,4))}finally{await tutup()}
