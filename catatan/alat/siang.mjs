// Menguji isi siang hari di Bertahan Malam: misi, pedagang, reruntuhan, kemampuan hero, tanda, geser bangunan, dan simpannya.
// Pakai: node siang.mjs <html> [ukuran] [peta]
import {buka} from './peramban.mjs';const[,,file,uk='laptop',peta='benua']=process.argv,{halaman,tutup}=await buka({jam:true});
const cek=(n,ok,x='')=>console.log(ok?'OK   ':'GAGAL',n,typeof x==='string'?x:JSON.stringify(x));
try{const p=await halaman(file,uk),e=p.ev;await e('__maju(1500,1000/30);1');
await e(`(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());rts.leaveHome();__benih(7);const n=rts.MAPS['${peta}'].spawns.length;rts.load(null,{map:'${peta}',slot:0,bots:Array.from({length:n-1},(_,i)=>[i+1,1+i%3,null,null,null,null,0,0,null,0,(i+1)%12,'Bot '+(i+2),'']),me:[0,0,'Kamu'],mode:'malam',hero:'knight',sl:2});
 window.L=n=>{for(let i=0;i<n*30;i++)rts.step(1/30)};window.K=q=>{const b=document.querySelector(q);if(b)b.click();return !!b};window.hall=()=>rts.blds.find(b=>b.type==='hall'&&!b.foe);window.hero=()=>rts.units.find(u=>!u.foe&&u.type==='knight');
 window.ke=(u,x,z)=>{const q=rts.freeNear?rts.freeNear(x,z):[x|0,z|0];u.x=(q||[x,z])[0]+.5;u.z=(q||[x,z])[1]+.5;u.path=null;u.task=null};window.di=()=>[rts.S.gold|0,rts.S.wood|0,rts.S.coal|0,rts.S.makan|0];L(1);return 1})()`);
cek('reruntuhan terpasang',await e(`rts.mlm.rn.length>0`),await e(`rts.mlm.rn.map(r=>[r[0],Math.round(Math.hypot(r[1]-hall().x,r[2]-hall().z)),rts.LAIRS.filter(l=>l[4]).length])`));
// misi
await e(`rts.S.ms=['peti',0,1];window.a0=di();1`);await e(`(()=>{const c=rts.mlm.peti.find(c=>!c.k||1);ke(hero(),(c.x??c[0]),(c.z??c[1]));L(3)})()`);cek('misi peti',await e(`!rts.S.ms`),await e(`[a0,di()]`));
await e(`(()=>{rts.S.ms=['buru',0,1];const u=rts.units.find(u=>u.foe===1&&u.den!=null&&!rts.LAIRS[u.den][4]);window.a1=0;if(!u)return;ke(hero(),u.x+1,u.z);const id=u.id;u.hp=1;for(let i=0;i<20&&rts.units.some(v=>v.id===id);i++){hero().hp=9e3;u.hp=1;rts.hurt(u,99,hero());L(.5)}window.a1=!rts.units.some(v=>v.id===id)})()`);cek('misi berburu',await e(`a1&&!rts.S.ms`),await e(`[a1,rts.S.ms]`));
await e(`(()=>{const i=rts.LAIRS.findIndex((l,i)=>!l[4]&&l[3]==null&&rts.units.some(u=>u.den===i));rts.S.ms=['sarang',0,1,rts.LAIRS[i][1],rts.LAIRS[i][2],i];L(1);window.a2=!!rts.S.ms;window.it0=rts.items?.length;for(const u of rts.units)if(u.den===i){u.hp=0;u.dead=1}for(let k=rts.units.length;k--;)if(rts.units[k].den===i)rts.units.splice(k,1);L(2)})()`);cek('misi sarang',await e(`a2&&!rts.S.ms`));
await e(`(()=>{const h=hall(),q=[h.x+24.5,h.z+.5];rts.S.wood=0;rts.S.ms=['antar',0,100,q[0],q[1]];ke(hero(),q[0],q[1]);L(2);window.a3=!!rts.S.ms;rts.S.ms=['antar',0,100,hero().x,hero().z];rts.S.wood=150;L(2)})()`);cek('misi antar menunggu kayu, lalu selesai',await e(`a3&&!rts.S.ms&&rts.S.wood<150`),await e(`[a3,rts.S.ms,di()]`));
// pagi: misi baru dan pedagang
await e(`(()=>{ke(hero(),hall().x,hall().z+5);rts.mlm.t=rts.S.time+.5;L(2);window.n1=rts.mlm.f;for(const u of rts.units)if(!u.foe)u.hp=9e3;hall().hp=9e5;rts.mlm.t=rts.S.time+.5;L(2);rts.ui(true)})()`);
cek('pagi hari ke-2',await e(`rts.mlm.f==='s'&&n1==='m'`),await e(`[rts.S.ms,rts.S.dg]`));
cek('bot tidak punya pedagang',await e(`rts.bots.every(b=>!rts.purse(b.foe).dg&&!rts.purse(b.foe).ms)`));
await e(`rts.S.wood=5000;rts.S.gold=0;rts.S.coal=0;rts.select([]);K('#berkah.lipat button');rts.ui(true);K('#berkah div [data-bk]');rts.ui(true);window.b0=di();window.s0=[...rts.S.dg.s];K('[data-a="tab:d"]');rts.ui(true);1`);
await p.foto((process.env.POTRET_TMP||'.')+'/siang-'+uk+'.png');
const n=await e(`document.querySelectorAll('[data-a^="dg:"]').length`);for(let i=0;i<n;i++)await e(`K('[data-a="dg:${i}"]');rts.ui(true);1`);
cek('membeli di pedagang',n>0&&await e(`rts.S.dg.s.every((v,i)=>v===s0[i]-1)&&di()[1]<b0[1]&&di()[0]>0&&di()[2]>0`),await e(`[b0,di(),s0,rts.S.dg.s]`));
await e(`rts.S.wood=0;K('[data-a="dg:0"]');1`);cek('kayu kurang ditolak',await e(`rts.S.dg.s[0]===s0[0]-1`),await e(`document.getElementById('toast').textContent`));
// kemampuan hero
await e(`(()=>{const u=hero();u.lv=5;L(.2);rts.ui(true);K('#berkah.lipat button');rts.ui(true)})()`);cek('kartu kemampuan level 5',await e(`!!document.querySelector('[data-hb]')`),await e(`document.getElementById('berkah').textContent.slice(0,120)`));
await e(`window.h0=0;K('#berkah.lipat button');rts.ui(true);window.kb=[...document.querySelectorAll('[data-hb]')].length;[...document.querySelectorAll('[data-hb]')].pop()?.click();L(.5);rts.ui(true);1`);cek('kemampuan terpilih',await e(`(rts.S.roster.knight?.pl||[])[0]>0`),await e(`[kb,rts.S.roster.knight?.pl]`));
await e(`(()=>{hero().lv=10;L(.2);rts.ui(true);K('#berkah.lipat button');rts.ui(true)})()`);cek('kartu kemampuan level 10',await e(`!!document.querySelector('[data-hb]')`));await e(`document.querySelector('[data-hb]')?.click();L(.5);1`);cek('dua kemampuan tersimpan',await e(`rts.S.roster.knight.pl.every(Boolean)`),await e(`rts.S.roster.knight.pl`));
// reruntuhan
await e(`(()=>{const m=rts.mlm,a=rts.LAIRS.findIndex(l=>l[4]),r=m.rn[0];ke(hero(),r[1]+2,r[2]);window.c0=di();window.pj=rts.units.filter(u=>u.den===a).length;bukaDulu=0;L(.1);window.c1=r[3];for(let k=rts.units.length;k--;)if(rts.units[k].den===a)rts.units.splice(k,1);hero().hp=9e3;ke(hero(),r[1]+2,r[2]);L(1.5)})();var bukaDulu`);cek('reruntuhan terbuka setelah penjaganya kalah',await e(`pj>0&&!c1&&rts.mlm.rn[0][3]===1&&di()[0]>c0[0]`),await e(`[pj,c0,di()]`));
// simpan dan buka lagi
await e(`rts.S.ms=['buru',2,8];1`);const s1=await e(`JSON.stringify([rts.mlm.rn,rts.S.ms,rts.S.dg&&rts.S.dg.s,rts.S.roster.knight.pl,rts.mlm.sl])`);await e(`(()=>{const s=JSON.parse(JSON.stringify(rts.save()));rts.leaveHome();rts.load(s);L(.2)})()`);const s2=await e(`JSON.stringify([rts.mlm.rn,rts.S.ms,rts.S.dg&&rts.S.dg.s,rts.S.roster.knight.pl,rts.mlm.sl])`);cek('simpan dan lanjut',s1===s2,s1===s2?'':s1+' / '+s2);
// tanda ke sekutu bot
await e(`(()=>{const b=rts.bots[0].foe;rts.purse(b).team=rts.S.team=1;window.sk=rts.mates(0,b);const h=hall();rts.nanti.tanda(0,'k',h.x+3,h.z+8);window.sg=rts.purse(b).sg;L(3);window.gerak=rts.units.filter(u=>u.foe===b&&u.task&&'dmg' in rts.U[u.type]).length})()`);cek('tanda sampai ke sekutu bot',await e(`sk&&!!sg&&rts.mlm.td.length===1`),await e(`[sk,sg,rts.mlm.td,gerak]`));
await e(`L(21);1`);cek('tanda hilang sendiri',await e(`rts.mlm.td.length===0`));
// geser bangunan
for(const t of ['tower','multi','obor','duri','sawah','dermaga','house','smith','rax'])console.log(await e(`(()=>{rts.S.gold=rts.S.wood=9999;for(const u of rts.units)if(!u.foe)u.hp=9e3;const h=hall(),cari=(t,lewat)=>{for(let q=3;q<26;q++)for(let a=-q;a<=q;a++)for(const[i,j]of[[h.i+a,h.j+q],[h.i+q,h.j+a],[h.i-q,h.j+a],[h.i+a,h.j-q]])if((!lewat||Math.hypot(i-lewat[0],j-lewat[1])>4)&&rts.canPlace('${t}',i,j))return[i,j]};
 let b=rts.blds.find(b=>!b.foe&&b.type==='${t}'&&b.done);if(!b){const c=cari();if(!c)return 'LEWAT ${t} tidak ada tempat';b=rts.addBld('${t}',c[0],c[1],1);if(!b||!b.type)b=rts.blds.filter(b=>!b.foe&&b.type==='${t}').pop();if(!b)return 'GAGAL ${t} tidak jadi';b.done=true;b.prog=1;b.hp=b.max||b.hp;b.dmg=0}
 L(.2);b.res=0;b.q.length=0;const n=cari([b.i,b.j]);if(!n)return 'LEWAT ${t} tanpa tempat kedua';const g=di(),o=[b.i,b.j],ok=rts.relTo(b,n[0],n[1]);window.tg=!b.done;L(7.5);return (ok&&b.done&&b.i===n[0]&&b.j===n[1]?'OK   ':'GAGAL')+' geser ${t} '+o+' ke '+n+' biaya '+(g[0]-di()[0])+' emas '+(g[1]-di()[1])+' kayu, siap '+b.done+' '+document.getElementById('toast').textContent})()`));
cek('Balai tidak bisa digeser',await e(`!!rts.relWhy(hall())`),await e(`rts.relWhy(hall())`));
console.log('error',p.errs.length,p.errs.slice(0,3))}catch(x){console.log(String(x).slice(0,900))}finally{await tutup()}
