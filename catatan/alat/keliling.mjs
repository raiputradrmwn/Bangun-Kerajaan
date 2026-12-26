// Menguji pembagian penambang, item yang terkurung pohon, dan jauhnya Keliling di mode Bertahan Malam.
// Pakai: node keliling.mjs <html> [benih]
import {buka} from './peramban.mjs';const[,,file,benih=3]=process.argv,{halaman,tutup}=await buka({jam:true});
try{const p=await halaman(file);const j=async s=>JSON.parse(await p.ev(`JSON.stringify(${s})`));
await p.ev(`(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());rts.leaveHome();__benih(${benih});
rts.load(null,{map:'${process.env.PETA||'besar'}',slot:0,bots:Array.from({length:11},(_,i)=>[i+1,1+(i+1)%3,null,null,null,null,0,0,null,1,i+1,'Bot'+(i+2),'']),me:[1,0,'Kamu'],mode:'malam',hero:'knight'});
window.H=rts.blds.find(b=>!b.foe&&b.type==='hall');rts.S.gold=rts.S.wood=5000;H.lv=3;rts.S.mau=0;
for(let i=0;i<12;i++)rts.addUnit('worker',H.x+4,H.z+4);
window.maju=(s,f)=>{for(let k=0;k<s*30;k++){rts.step(1/30);if(f&&k%30===0)f()}};1})()`);
const isi=`rts.mines.map(m=>[m,rts.units.filter(u=>!u.foe&&u.type==='worker'&&u.task?.t==='gold'&&u.task.mine===m).length]).filter(a=>a[1]).map(a=>[a[0].n,a[1]])`;
await p.ev('maju(25);1');console.log('satu tambang [nomor, penambang]:',await j(isi),'tugas',await j('rts.kerja.hitung(rts.kerja.kru(0))'));
/* MANUAL=1: angkanya diatur pemain dulu, baru tambang kedua dibuka */ if(process.env.MANUAL)await p.ev(`rts.S.oto=0;rts.S.kerja=rts.kerja.saran(0,20);rts.S.tbn=1;1`);
await p.ev(`(()=>{const m=rts.mines.filter(m=>(m.kind||'gold')==='gold'&&m.gold>0&&!rts.guards(m)&&rts.tuan(m)==null&&!rts.kerja.tambang(0).includes(m)).sort((a,b)=>Math.hypot(a.i-H.i,a.j-H.j)-Math.hypot(b.i-H.i,b.j-H.j))[0];
if(m)for(let q=1;q<9;q++)for(let a=-q;a<=4+q;a++)for(const[i,k]of[[m.i+a,m.j+4+q],[m.i+a,m.j-3-q],[m.i+4+q,m.j+a],[m.i-3-q,m.j+a]])if(!window.pos&&rts.canPlace('pos',i,k)){window.pos=rts.addBld('pos',i,k,1);window.MB=m.n}return 1})()`);
await p.ev('if(!window.pos)for(const m of rts.mines)if(!window.pos&&(m.kind||"gold")==="gold"&&rts.tuan(m)==null){for(const u of [...rts.units])if(u.den!=null&&Math.hypot(u.x-m.i,u.z-m.j)<24){u.dead=true;rts.units.splice(rts.units.indexOf(u),1)}for(let q=1;q<9;q++)for(let a=-q;a<=4+q;a++)for(const[i,k]of[[m.i+a,m.j+4+q],[m.i+a,m.j-3-q],[m.i+4+q,m.j+a],[m.i-3-q,m.j+a]])if(!window.pos&&Math.hypot(m.i-H.i,m.j-H.j)<75&&rts.canPlace("pos",i,k)){window.pos=rts.addBld("pos",i,k,1);window.MB=m.n}}1');
console.log('Pos:',await p.ev(`window.pos?JSON.stringify({done:pos.done,foe:pos.foe||0,tambang:rts.kerja.tambang(0).map(m=>m.n),jarak:Math.round(Math.hypot(pos.x-H.x,pos.z-H.z))}):'tidak terpasang; '+rts.mines.filter(m=>(m.kind||'gold')==='gold').map(m=>m.n+':'+Math.round(Math.hypot(m.i-H.i,m.j-H.j))+(rts.guards(m)||'')).slice(0,9).join(' | ')`));
for(const t of [10,30,60]){await p.ev(`maju(${t===10?10:t===30?20:30});1`);console.log('tambang kedua dibuka, detik',t,await j(isi))}
await p.ev(`rts.S.oto=1;rts.select([]);rts.act('geser:g-');rts.act('geser:g-');maju(40);1`);console.log('angka diatur pemain:',await j(isi),'tugas',await j('rts.kerja.hitung(rts.kerja.kru(0))'));
/* item yang dikurung pohon */
console.log('item terkurung:',await p.ev(`(()=>{const T=rts.trees.filter(t=>!t.dead);const occ=new Set(T.map(t=>Math.floor(t.x)+','+Math.floor(t.z)));
let c=null,m=1e9;for(const t of T){const x=Math.floor(t.x),z=Math.floor(t.z);let ok=1;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(!occ.has((x+a)+','+(z+b)))ok=0;const d=Math.hypot(t.x-H.x,t.z-H.z);if(ok&&d>12&&d<m){m=d;c=t}}
if(!c)return 'tidak ada tempat';window.IT=rts.lay('blade',c.x,c.z);IT.x=c.x;IT.z=c.z;IT.m.position.set(c.x,0,c.z);const U=[];for(let i=0;i<8;i++){const a=i/8*6.28;const u=rts.addUnit(i%2?'archer':'soldier',H.x+4+i%4,H.z+5);U.push(u)}window.PS=U;return 'jarak '+Math.round(m)})()`));
await p.ev(`rts.select([]);rts.act('tak:2');window.J=[];window.dekat=0;window.ambilN=0;window.diam=0;maju(200,()=>{const K=rts.units.filter(u=>!u.foe&&u.tg==='k'&&!u.jg);if(!K.length)return;const x=K.reduce((a,u)=>a+u.x,0)/K.length,z=K.reduce((a,u)=>a+u.z,0)/K.length;J.push([x,z,K.every(u=>!u.task)?1:0]);if(IT&&Math.hypot(x-IT.x,z-IT.z)<5)dekat++;if(K.some(u=>u.task?.t==='take'))ambilN++});1`);
console.log('Keliling 200 detik:',await j(`({terjauh:Math.round(Math.max(...J.map(a=>Math.hypot(a[0]-H.x,a[1]-H.z)))),rata:Math.round(J.reduce((s,a)=>s+Math.hypot(a[0]-H.x,a[1]-H.z),0)/J.length),petak15:new Set(J.map(a=>Math.floor(a[0]/15)+','+Math.floor(a[1]/15))).size,menempuh:Math.round(J.slice(1).reduce((s,a,i)=>s+Math.hypot(a[0]-J[i][0],a[1]-J[i][1]),0)),detikDiam:J.filter(a=>a[2]).length,detikDekatItem:dekat,detikMengambil:ambilN,itemMasihAda:rts.drops.includes(IT)})`));
console.log('error',p.errs.length,p.errs.slice(0,3));}finally{await tutup()}
