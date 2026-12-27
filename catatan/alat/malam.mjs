// Memainkan mode Bertahan Malam dengan pemain tiruan yang bermain biasa saja, lalu mencatat keadaan tiap fajar.
// AUDIT=1 memeriksa kejanggalan tiap 2 detik (unit macet, pekerja menganggur, tambang kepenuhan, sasaran sekutu, angka rusak) dan ikut beraliansi.
// SL=1, 2, atau 3 memilih tingkat Santai, Normal, atau Sulit. Kerajaannya mulai sendiri-sendiri seperti di layar mulai.
// SV dan SR mengganti v dan r tingkat itu (lihat SULIT di data/malam.ts), untuk mencari angkanya.
// GAMBAR=0 mematikan gambar WebGL. Hitungan permainannya sama, tetapi jauh lebih cepat di komputer tanpa kartu grafis.
// Pakai: node malam.mjs <html> <benih> <malam> [gaya: biasa|pasif|santai|rajin] [detik nyata paling lama] [banyak bot]
import {buka} from './peramban.mjs';const[,,file,benih=1,malam=10,gaya='biasa',batas=100,bot=11]=process.argv,{halaman,tutup}=await buka({jam:true});
try{const p=await halaman(file,...(process.env.GAMBAR==='0'?['desktop',"for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])WebGL2RenderingContext.prototype[k]=()=>{}"]:[]));await p.ev(`(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());rts.leaveHome();__benih(${benih});
 rts.nanti.hasilMalam=m=>{(window.H??=[]).push([m?'MENANG':'KALAH',Math.round(rts.S.time)])};
 rts.load(null,{map:'${process.env.PETA||'besar'}',slot:0,bots:Array.from({length:${bot}},(_,i)=>[i+1,1+(i+1)%3,null,null,null,null,0,0,null,0,i+1,'Bot'+(i+2),'']),me:[0,0,'Kamu'],mode:'malam',hero:'knight',sl:${process.env.SL||2}});
 ${process.env.SV?`Object.assign(rts.SULIT[${process.env.SL||2}],{v:${process.env.SV},r:${process.env.SR||0}});`:''}window.L=[];window.C={hadir:0};const G='${gaya}';let nf='s',ln=0;
 const uji=(t,h)=>{for(let q=3;q<22;q++)for(let a=-q;a<=q;a++)for(const[i,j]of[[h.i+a,h.j+q],[h.i+a,h.j-q],[h.i+q,h.j+a],[h.i-q,h.j+a]])if(rts.canPlace(t,i,j))return[i,j]};
 window.taruh=(t,di)=>{const h=di||rts.blds.find(b=>!b.foe&&b.type==='hall'&&b.done);if(!h)return;const c=uji(t,h);if(!c)return 0;const w=rts.kerja.pilihKru(2,h.x,h.z);if(!w.length)return 0;const n=rts.blds.length;rts.select(w);rts.startPlace(t);if(!rts.place)return 0;rts.place.i=c[0];rts.place.j=c[1];rts.place.ok=true;rts.doPlace();return rts.blds.length>n};
 window.main=()=>{const m=rts.mlm,S=rts.S,B=t=>rts.blds.filter(b=>!b.foe&&b.type===t).length,h=rts.blds.find(b=>!b.foe&&b.type==='hall'&&b.done);if(!m||!h)return;
  if(S.pilih){const k=['penjaga','pedang','menara','tambang','perisai','raga','bara','hero'].find(k=>S.pilih.includes(k))||S.pilih[0];rts.malam.pilihBerkah(0,k)}
  /* kemampuan hero langsung dipilih, dan kayu yang berlebih ditukar di pedagang */
  for(const b of document.querySelectorAll('#berkah [data-hb$="1"]'))b.click();
  if(G!=='pasif'&&S.dg)for(const[i,w,ok]of[[0,200,S.gold<1500],[1,200,S.coal<150],[3,900,1],[2,120,S.makan<80]])if(ok&&S.dg.s[i]>0&&S.wood>w+500)rts.dagang(i);
  if(G==='pasif'||G==='santai'&&(window.sn=(window.sn||0)+1)%5)return;
  const U=rts.units.filter(u=>!u.foe&&!u.jg),T=U.filter(u=>u.type!=='worker'),q=rts.blds.filter(b=>!b.foe&&!b.done).length;
  for(const u of T)if(!u.tg&&!u.task)u.tg=rts.U[u.type].hero||G==='rajin'&&+u.id.slice(1)%2?'k':'j';
  /* urutan membangun */
  const urut=['house','rax','sawah','house','tower','house','tower','smith','house','rax','tower','sawah','house','tower','house','tower','house','tower','house','obor','house','duri','duri','house','tower','obor','house','rax','house','tower','house','house'].slice(0,G==='santai'?14:99);
  if(q<2&&m.f==='s'){const c={};for(const t of urut){c[t]=(c[t]||0)+1;if(!rts.B[t])continue;if(B(t)<c[t]){if(S.gold>=(rts.B[t].g||0)&&S.wood>=(rts.B[t].w||0))taruh(t);break}}}
  if(h.up==null&&!h.q.length&&h.lv<(G==='santai'?2:3)&&m.n>=(h.lv===1?(G==='santai'?3:1):4))rts.upLv(h);
  const tipis=rts.kerja.tambang(0).reduce((a,m)=>a+m.gold,0)<3500;
  for(const r of rts.blds)if(!r.foe&&r.type==='rax'&&r.done&&r.q.length<2&&S.gold>(tipis&&T.length>14?600:250)){const t=['soldier','archer','soldier','archer','mage'].filter(t=>(rts.U[t].lv||1)<=h.lv)[Math.floor(S.time/7)%4]||'soldier';rts.train?.(r,t)}
  if(m.f==='s'&&G!=='santai'){const T=rts.tempa,p=rts.blds.find(b=>!b.foe&&b.type==='smith'&&b.done),lv=h.lv;
   for(const b of rts.blds)if(!b.foe&&b.type==='tower'&&b.done&&!b.kind&&!b.res&&S.gold>200)rts.equip(b,['bow','cannon','frost'][+b.id.slice(1)%3]);
   if(p){if(!S.kapak)T.beliKapak();if(S.coal>60&&S.gold>400){const t=['tombak','busurapi','perisai','jimat','tameng'].filter(t=>rts.TEMPA[t].lv<=lv)[Math.floor(S.time/30)%5];if(t)T.tempa(p,t)}
    if(!p.res)for(const k of ['atk','def']){const o=rts.UPS[k][S.tech[k]+1];if(o&&o.lv<=lv&&S.gold>o.g+200&&S.wood>o.w){rts.research(p,k);break}}}
   for(const b of rts.blds)if(!b.foe&&b.type==='tower'&&b.kind&&b.done&&(b.tl||1)<(lv>1?3:2)&&S.coal>45&&S.gold>500){T.naikMenara(b);break}
   if(S.gold>900)for(const b of rts.blds)if(!b.foe&&b.type==='house'&&b.done&&b.up==null&&b.lv<lv){rts.upLv(b);break}
   if(m.n>=1&&B('pos')<4&&S.gold>(tipis?160:400)&&S.wood>150){const k=!tipis&&!rts.kerja.tambang(0,'coal').length?'coal':'gold',l=rts.mines.filter(m=>(m.kind||'gold')===k&&m.gold>0&&!rts.guards(m)&&!rts.kerja.tambang(0,k).includes(m)).sort((a,b)=>Math.hypot(a.i-h.i,a.j-h.j)-Math.hypot(b.i-h.i,b.j-h.j))[0];if(l&&Math.hypot(l.i-h.i,l.j-h.j)<70)T.posTambang(l)}}};
 window.catat=()=>{const m=rts.mlm,S=rts.S;window.MX=Math.max(window.MX||0,rts.units.length);if(m.f===nf&&m.n===ln)return;nf=m.f;ln=m.n;const U=rts.units.filter(u=>!u.foe&&!u.jg);L.push([m.f==='m'?'senja':'fajar',m.n,'t'+Math.round(S.time/60*10)/10,'emas'+Math.round(S.gold),'kayu'+Math.round(S.wood),'bara'+Math.round(S.coal),'kru'+U.filter(u=>u.type==='worker').length,'pasukan'+U.filter(u=>u.type!=='worker').length,'hero'+U.filter(u=>rts.U[u.type].hero).map(u=>u.lv).join('/'),'bgn'+rts.blds.filter(b=>!b.foe).length,'kalah'+m.kl,m.f==='m'?rts.malam.rencana().k+' '+rts.malam.isiT([...rts.malam.rencana().b,...rts.malam.rencana().L])+' wk'+rts.malam.rencana().wk:'','tugas'+JSON.stringify(rts.kerja.hitung(rts.kerja.kru(0))),'bgn '+['house','rax','sawah','dermaga','tower','pos','smith'].map(t=>t[0]+t[1]+rts.blds.filter(b=>!b.foe&&b.type===t).length).join(''),'makan'+Math.round(S.makan||0),'tambang'+rts.kerja.tambang(0).map(m=>Math.round(m.gold)).join('/'),'balai'+(rts.blds.find(b=>!b.foe&&b.type==='hall')?Math.round(rts.hpOf(rts.blds.find(b=>!b.foe&&b.type==='hall'))):0)].join(' '))};1})()`);

if(process.env.AUDIT)await p.ev(`(()=>{const T={};window.AU=T;const M=new Map;const cat=(k,x)=>{const o=T[k]??={n:0,c:[]};o.n++;if(o.c.length<4)o.c.push(x)};let la=0;
 const info=u=>[u.type,'f'+(u.foe||0),u.id,Math.round(u.x)+','+Math.round(u.z),u.task?.t||'-',u.task?.st||'',u.pr||u.tg||'',rts.mlm.n+rts.mlm.f+Math.round(rts.mlm.t-rts.S.time)].join(' ');
 window.audit=()=>{const t=rts.S.time,m=rts.mlm;if(!m)return;
  for(const[f,P]of Object.entries(rts.SIDES)){for(const k of ['gold','wood','coal','makan'])if(P[k]!=null&&(!Number.isFinite(P[k])||P[k]<-0.01))cat('kas rusak '+k,f+':'+P[k])}
  const mm=new Map;for(const u of rts.units){if(!Number.isFinite(u.x+u.z)||u.x<0||u.z<0||u.x>=rts.N||u.z>=rts.N){cat('di luar peta',info(u));continue}
   const o=M.get(u)||{x:u.x,z:u.z,t,d:0,k:''};M.set(u,o);if(u.hid||u.ship||u.duel||u.den!=null){o.x=u.x;o.z=u.z;o.t=t;continue}
   const k=(u.task?.t||'')+(u.path?'>':'');if(k.startsWith('atk')){const e=u.task.e;if(e&&u.foe!==1&&e.foe!==1&&e.k!=='dum'&&rts.mates(u.foe||0,e.foe||0))cat('menyerang sekutu',info(u))}
   if(u.task?.t==='gold'&&u.task.mine)mm.set(u.task.mine,(mm.get(u.task.mine)||0)+1);
   if(Math.hypot(u.x-o.x,u.z-o.z)>.6||k!==o.k){o.x=u.x;o.z=u.z;o.t=t;o.k=k;o.y=0;continue}
   const d=t-o.t;if(o.y)continue;const w=u.type==='worker';
   if(w&&!k&&d>14&&!(m.f==='m')){cat('pekerja menganggur >14 detik '+((u.foe||0)?'bot':'pemain'),info(u));o.y=1}
   else if(u.path&&d>8){cat('punya jalur tapi diam >8 detik',info(u));o.y=1}
   else if(k.startsWith('atk')&&d>12&&u.task.e&&!u.task.e.dead){const e=u.task.e,h=e.s?e.s/2:0,D=Math.max(Math.abs(e.x-u.x),Math.abs(e.z-u.z))-h;if(D>(rts.U[u.type].rg||1)+2.5){cat('menyerang dari jauh tanpa mendekat',info(u)+' jarak '+D.toFixed(1));o.y=1}}
   else if(u.raid!=null&&!k&&d>20){cat('monster malam diam >20 detik',info(u));o.y=1}
   else if(u.tg==='k'&&!(u.foe||0)&&m.f==='s'&&d>25&&!k.startsWith('atk')){cat('regu Keliling diam >25 detik',info(u));o.y=1}}
  for(const[q,n]of mm)if(n>5&&!(rts.blds.some(b=>b.k)))0;for(const[q,n]of mm)if(n>6)cat('tambang lebih dari 6 orang',q.n+':'+n);
  for(const b of rts.blds)if(!b.done&&!(b.foe||0)&&!b.rel){b.au??=[t,b.prog];if(b.prog!==b.au[1])b.au=[t,b.prog];else if(m.f==='s'&&t-b.au[0]>45){cat('bangunan tidak dikerjakan >45 detik',b.type+' '+b.i+','+b.j+' '+m.n+m.f);b.au=[t,b.prog]}}
  if(t-la>40){la=t;const b=[...document.querySelectorAll('#ajak [data-aj^="ajt"]')][0];if(b&&!document.getElementById('ajak').hidden)b.click();else{const l=[...document.querySelectorAll('#sides [data-pil]')];l[Math.floor(Math.random()*l.length)]?.click();document.querySelector('#sides [data-aj^="aj:"]')?.click()}}};return 1})()`);
 const t0=Date.now();let s=0;
 while((Date.now()-t0)/1000<+batas){const r=await p.ev(`(()=>{rts.ui(true);for(let k=0;k<300;k++){rts.step(1/30);if(k%30===0){main();catat();if(window.audit&&k%60===0)audit()}if(rts.S.out)break}return JSON.stringify([rts.mlm.n,rts.mlm.f,rts.S.out])})()`);const[n,f,o]=JSON.parse(r);if(o||(n>=+malam&&f==='s'))break}
 console.log(gaya,'benih',benih,'nyata',((Date.now()-t0)/1000).toFixed(0)+'s');for(const l of JSON.parse(await p.ev('JSON.stringify(L)')))console.log(' ',l);console.log(' pulau:',await p.ev(`JSON.stringify(rts.malam.peringkat().map(a=>a[3]?(a[0]?'B'+rts.bots.find(b=>b.foe===a[0]).l:'KAMU')+':'+a[2]:(a[0]?'B'+rts.bots.find(b=>b.foe===a[0]).l:'KAMU')+' jatuh m'+(a[1]+1)))`),'unit',await p.ev('rts.units.length'),'maks',await p.ev('window.MX'),'ms/langkah terburuk',await p.ev('window.MS?.toFixed(1)'));if(process.env.AUDIT)for(const[k,o]of Object.entries(JSON.parse(await p.ev('JSON.stringify(AU)'))))console.log('  AUDIT',k,o.n+'x',o.c.join(' | '));console.log(' hasil:',await p.ev('JSON.stringify(window.H||0)'),'menit',await p.ev('(rts.S.time/60).toFixed(1)'),'error:',p.errs.length,p.errs.slice(0,3))
}finally{await tutup()}
