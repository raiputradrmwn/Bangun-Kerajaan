// Menguji bangunan yang ditinggal tukangnya di mode Bertahan Malam: Tukang 0, tukang gugur, dan senja di tengah pekerjaan. Juga batas jumlah pekerja setelah melatih sendiri.
// Pakai: node tukang.mjs <html>
import {buka} from './peramban.mjs';const{halaman,tutup}=await buka({jam:true});
try{const p=await halaman(process.argv[2]);const mulai=n=>p.ev(`(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());rts.leaveHome();__benih(${n});
rts.load(null,{map:'raya',slot:0,bots:[],me:[0,0,'Kamu'],mode:'malam',hero:'knight'});window.H=rts.blds.find(b=>!b.foe&&b.type==='hall');rts.S.gold=rts.S.wood=4000;for(let i=0;i<6;i++)rts.addUnit('worker',H.x+4,H.z+4);
window.maju=(s,f)=>{for(let k=0;k<s*30;k++){rts.step(1/30);if(f&&k%30===0&&f())return Math.round(k/30)}return s};
window.taruh=t=>{for(let q=4;q<20;q++)for(let a=-q;a<=q;a++)for(const[i,j]of[[H.i+a,H.j+q],[H.i+q,H.j+a],[H.i-q,H.j+a]])if(rts.canPlace(t,i,j)){rts.select([]);rts.startPlace(t);rts.place.i=i;rts.place.j=j;rts.place.ok=true;rts.doPlace();return rts.blds.find(b=>b.type===t&&!b.done)}};maju(12);return 1})()`);
 const nol=`for(let i=0;i<4;i++)rts.act('geser:b-');maju(5);1`,tk=`rts.units.filter(u=>!u.foe&&u.task?.t==='build').length`;
 await mulai(1);await p.ev(nol);console.log('Tukang 0, tugas',await p.ev('JSON.stringify(rts.kerja.hitung(rts.kerja.kru(0)))'));
 await p.ev(`window.R=taruh('rax');maju(6);1`);console.log(' tukang ke Barak',await p.ev(tk));
 await p.ev(`for(const u of [...rts.units])if(!u.foe&&u.task?.t==='build'){u.dmg=1e9;rts.nanti.perish(u)}1`);console.log(' tukangnya gugur, selesai dalam',await p.ev('maju(150,()=>R.done)'),'detik, jadi:',await p.ev('R.done'));
 await mulai(2);await p.ev(nol);await p.ev(`window.R=taruh('rax');maju(5);rts.mlm.t=rts.S.time+1;maju(4);1`);console.log('senja di tengah pekerjaan: tukang',await p.ev(tk),'fase',await p.ev('rts.mlm.f'));
 await p.ev(`rts.mlm.t=rts.S.time+1;maju(3);1`);console.log(' sesudah fajar selesai dalam',await p.ev('maju(150,()=>R.done)'),'detik, jadi:',await p.ev('R.done'));
 await mulai(3);console.log('mau',await p.ev('rts.S.mau'),'pekerja',await p.ev('rts.kerja.kru(0).length'));await p.ev(`for(let i=0;i<3;i++)rts.train(H,'worker');maju(60);1`);console.log(' melatih 3 lagi: mau',await p.ev('rts.S.mau'),'pekerja',await p.ev('rts.kerja.kru(0).length'));
 console.log('error',p.errs.length,p.errs.slice(0,2))}finally{await tutup()}
