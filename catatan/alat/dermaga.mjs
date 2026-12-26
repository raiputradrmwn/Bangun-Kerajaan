// Menguji Dermaga: tempatnya, arahnya, hasil makanannya, dan nelayannya. Menyimpan foto di folder kedua.
// Pakai: node dermaga.mjs <html> <folder foto>
import {buka} from './peramban.mjs';const[,,file,out]=process.argv,{halaman,tutup}=await buka({jam:true});
try{const p=await halaman(file,'laptop');console.log(await p.ev(`(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());rts.leaveHome();__benih(5);
rts.load(null,{map:'besar',slot:0,bots:[],me:[1,0,'Kamu'],mode:'malam',hero:'knight'});window.H=rts.blds.find(b=>!b.foe&&b.type==='hall');rts.S.gold=rts.S.wood=5000;const o=[];
o.push('di samping Balai: '+rts.whyNot?.('dermaga',Math.floor(H.x)+6,Math.floor(H.z)+6));
let c=null,m=1e9,n=0;for(let j=0;j<rts.N;j++)for(let i=0;i<rts.N;i++){const d=Math.hypot(i-H.i,j-H.j);if(d<m&&d<90&&rts.canPlace('dermaga',i,j)&&rts.tersambung(H.x,H.z+4,[i,j,i+2,j+2],1,0)){m=d;c=[i,j]}}
if(!c)return 'TIDAK ADA TEPI AIR YANG BISA';o.push('terdekat '+Math.round(m)+' petak di '+c);
rts.act('b:dermaga');rts.place.i=c[0];rts.place.j=c[1];rts.place.ok=true;rts.doPlace();window.D=rts.blds.find(b=>b.type==='dermaga');o.push('arah '+D?.rot);window.maju=s=>{for(let k=0;k<s*30;k++)rts.step(1/30)};return o.join('; ')})()`));
await p.ev('maju(60);1');console.log('selesai dibangun:',await p.ev('D.done'),'| makanan',await p.ev('Math.round(rts.S.makan)'));await p.ev('rts.S.makan=0;maju(60);1');
console.log('60 detik kemudian makanan',await p.ev('Math.round(rts.S.makan)'),'nelayan',await p.ev(`rts.units.filter(u=>u.task?.t==='tani'&&u.task.b===D&&u.task.st==='work').length`),'tugas',await p.ev('JSON.stringify(rts.kerja.hitung(rts.kerja.kru(0)))'));
for(const[n,d]of[['dekat',17],['sedang',30]]){await p.ev(`(()=>{const e=rts.eye;e.x=e.tx=D.x;e.z=e.tz=D.z;e.d=e.td=${d};return 1})()`);await p.ev('__maju(400);1');await p.foto(out+'/dermaga-'+n+'.png')}
await p.ev(`(()=>{const e=rts.eye;e.tx=e.x=H.x;e.tz=e.z=H.z;rts.act('b:dermaga');return 1})()`);console.log('pesan:',await p.ev(`document.getElementById('toast').textContent`));
console.log('error',p.errs)}finally{await tutup()}
