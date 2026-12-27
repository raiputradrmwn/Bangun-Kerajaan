// Menghitung pasukan yang diam padahal bangunan di dekatnya sedang dipukul.
// ikut = pengikut hero, kosong = pernah diperintah pemain, jauh = pernah diperintah dan berdiri sekitar 20 petak dari Balai, di petak yang ada jalannya ke Balai.
// terlama = waktu terpanjang tanpa satu pun yang melawan, dihitung hanya selama masih ada pasukan hidup dalam 40 petak. Pakai: node diam.mjs <html> [malam] [benih,...] [mode,...]
import {buka} from './peramban.mjs';const[,,file,malam='3',benih='1,2,3',mode='ikut,kosong,jauh']=process.argv,{halaman,tutup}=await buka({jam:true});
try{const p=await halaman(file,'laptop'),e=p.ev;for(const cara of mode.split(','))for(const b of benih.split(','))console.log(cara,b,await e(`(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());rts.leaveHome?.();__benih(${b});rts.load(null,{map:'besar',slot:0,bots:[],me:[0,0,'Kamu'],mode:'malam',hero:'knight',sl:2});
const H=rts.blds.find(b=>!b.foe&&b.type==='hall'),hero=rts.units.find(u=>!u.foe&&u.type==='knight');
/* T = petak yang bisa dicapai dari Balai, 18 sampai 24 petak jauhnya, dari yang paling barat. Pasukan yang ditaruh di atas pohon atau di celah hutan tidak bisa ke mana-mana */
const K=rts.kini,N=K.N,ks=n=>K.dry[n]===1&&!K.occ[n],q=[],V=new Set();for(let i=H.i-1;i<=H.i+H.s;i++){const n=(H.j+H.s)*N+i;if(ks(n)){q.push(n);V.add(n)}}
for(let h=0;h<q.length;h++)for(const d of [1,-1,N,-N]){const n=q[h]+d;if(!V.has(n)&&ks(n)&&Math.hypot(n%N-H.x,Math.floor(n/N)-H.z)<30){V.add(n);q.push(n)}}
const T=q.map(n=>[n%N+.5,Math.floor(n/N)+.5]).filter(([x,z])=>{const d=Math.hypot(x-H.x,z-H.z);return d>=18&&d<=24}).sort((a,b)=>Math.hypot(a[0]-H.x+20,a[1]-H.z)-Math.hypot(b[0]-H.x+20,b[1]-H.z));
for(let i=0;i<20;i++){const t='${cara}'==='jauh'?T[i]:[H.x-5+i%10,H.z+6+Math.floor(i/10)],u=rts.addUnit(['soldier','archer'][i%2],...t);if('${cara}'==='ikut')u.lead=hero;if('${cara}'==='kosong'||'${cara}'==='jauh')u.tg=null}
const B0=rts.blds.filter(b=>!b.foe).length;rts.mlm.n=${malam}-1;rts.mlm.t=rts.S.time+35;let kena=0,diam=0,ada=0,pukul=0,lama=0,maks=0,urut=0;const c={};
for(let k=0;k<30*125;k++){rts.step(1/30);if(k%15)continue;const B=rts.blds.filter(b=>!b.foe&&rts.S.time-(b.lastT??-99)<1&&b.last&&!b.last.dead);if(!B.length){urut=0;continue}kena++;let lawan=0;const ada0=ada;
 for(const u of rts.units)if(!u.foe&&!u.dead&&(u.type==='soldier'||u.type==='archer'||u===hero)){const d=Math.min(...B.map(b=>Math.hypot(b.x-u.x,b.z-u.z)));if(d>40)continue;ada++;if(u.task?.t==='atk')lawan++,pukul++;else{diam++;const s=(u.task?.t||'tanpa')+(u.task?.pt?'-santai':'')+(u.path?'-jalan':'')+(u.jg?'-gratis':'');c[s]=(c[s]||0)+1}}
 if(!lawan&&ada>ada0){lama+=.5;urut+=.5;maks=Math.max(maks,urut)}else urut=0}
return JSON.stringify({detikDiserang:kena/2,pasukanDekat:ada,melawan:pukul,diam,rinci:c,detikTanpaLawan:lama,terlama:maks,balai:Math.round(H.dmg||0),bangunanHancur:B0-rts.blds.filter(b=>!b.foe).length,monster:rts.units.filter(u=>u.raid===0).length,fase:rts.mlm.f,sisa:rts.units.filter(u=>!u.foe&&u.type!=='worker').length})})()`));console.log(p.errs)}catch(x){console.log(String(x).slice(0,500))}finally{await tutup()}
