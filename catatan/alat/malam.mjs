// Memainkan mode Bertahan Malam dengan pemain tiruan yang bermain biasa saja, lalu mencatat keadaan tiap fajar.
// Pakai: node malam.mjs <html> <benih> <malam> [gaya: biasa|pasif|rajin] [detik nyata paling lama] [banyak bot]
import {buka} from './peramban.mjs';const[,,file,benih=1,malam=10,gaya='biasa',batas=100,bot=11]=process.argv,{halaman,tutup}=await buka({jam:true});
try{const p=await halaman(file);await p.ev(`(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());rts.leaveHome();__benih(${benih});
 rts.nanti.hasilMalam=m=>{(window.H??=[]).push([m?'MENANG':'KALAH',Math.round(rts.S.time)])};
 rts.load(null,{map:'besar',slot:0,bots:Array.from({length:${bot}},(_,i)=>[i+1,1+(i+1)%3,null,null,null,null,0,0,null,1,i+1,'Bot'+(i+2),'']),me:[1,0,'Kamu'],mode:'malam',hero:'knight'});
 window.L=[];window.C={hadir:0};const G='${gaya}';let nf='s',ln=0;
 const uji=(t,h)=>{for(let q=3;q<22;q++)for(let a=-q;a<=q;a++)for(const[i,j]of[[h.i+a,h.j+q],[h.i+a,h.j-q],[h.i+q,h.j+a],[h.i-q,h.j+a]])if(rts.canPlace(t,i,j))return[i,j]};
 window.taruh=(t,di)=>{const h=di||rts.blds.find(b=>!b.foe&&b.type==='hall'&&b.done);if(!h)return;const c=uji(t,h);if(!c)return 0;const w=rts.kerja.pilihKru(2,h.x,h.z);if(!w.length)return 0;const n=rts.blds.length;rts.select(w);rts.startPlace(t);if(!rts.place)return 0;rts.place.i=c[0];rts.place.j=c[1];rts.place.ok=true;rts.doPlace();return rts.blds.length>n};
 window.main=()=>{const m=rts.mlm,S=rts.S,B=t=>rts.blds.filter(b=>!b.foe&&b.type===t).length,h=rts.blds.find(b=>!b.foe&&b.type==='hall'&&b.done);if(!m||!h)return;
  if(S.pilih){const k=['penjaga','pedang','menara','tambang','perisai','raga','bara','hero'].find(k=>S.pilih.includes(k))||S.pilih[0];rts.malam.pilihBerkah(0,k)}
  if(G==='pasif')return;
  const U=rts.units.filter(u=>!u.foe&&!u.jg),T=U.filter(u=>u.type!=='worker'),q=rts.blds.filter(b=>!b.foe&&!b.done).length;
  for(const u of T)if(!u.tg&&!u.task)u.tg=rts.U[u.type].hero||G==='rajin'&&+u.id.slice(1)%2?'k':'j';
  /* urutan membangun */
  const urut=['house','rax','sawah','house','tower','house','tower','smith','house','rax','tower','sawah','house','tower','house','tower','house','tower','house','obor','house','duri','duri','house','tower','obor','house','rax','house','tower','house','house'];
  if(q<2&&m.f==='s'){const c={};for(const t of urut){c[t]=(c[t]||0)+1;if(!rts.B[t])continue;if(B(t)<c[t]){if(S.gold>=(rts.B[t].g||0)&&S.wood>=(rts.B[t].w||0))taruh(t);break}}}
  if(h.up==null&&!h.q.length&&h.lv<3&&m.n>=(h.lv===1?1:4)&&G!=='pasif')rts.upLv(h);
  for(const r of rts.blds)if(!r.foe&&r.type==='rax'&&r.done&&r.q.length<2&&S.gold>250){const t=['soldier','archer','soldier','archer','mage'].filter(t=>(rts.U[t].lv||1)<=h.lv)[Math.floor(S.time/7)%4]||'soldier';rts.train?.(r,t)}
  if(m.f==='s'){const T=rts.tempa,p=rts.blds.find(b=>!b.foe&&b.type==='smith'&&b.done),lv=h.lv;
   for(const b of rts.blds)if(!b.foe&&b.type==='tower'&&b.done&&!b.kind&&!b.res&&S.gold>200)rts.equip(b,['bow','cannon','frost'][+b.id.slice(1)%3]);
   if(p){if(!S.kapak)T.beliKapak();if(S.coal>60&&S.gold>400){const t=['tombak','busurapi','perisai','jimat','tameng'].filter(t=>rts.TEMPA[t].lv<=lv)[Math.floor(S.time/30)%5];if(t)T.tempa(p,t)}
    if(!p.res)for(const k of ['atk','def']){const o=rts.UPS[k][S.tech[k]+1];if(o&&o.lv<=lv&&S.gold>o.g+200&&S.wood>o.w){rts.research(p,k);break}}}
   for(const b of rts.blds)if(!b.foe&&b.type==='tower'&&b.kind&&b.done&&(b.tl||1)<(lv>1?3:2)&&S.coal>45&&S.gold>500){T.naikMenara(b);break}
   if(S.gold>900)for(const b of rts.blds)if(!b.foe&&b.type==='house'&&b.done&&b.up==null&&b.lv<lv){rts.upLv(b);break}
   if(m.n>=1&&B('pos')<2&&S.gold>400&&S.wood>150){const k=B('pos')?'gold':'coal',l=rts.mines.filter(m=>(m.kind||'gold')===k&&m.gold>0&&!rts.guards(m)&&!rts.kerja.tambang(0,k).includes(m)).sort((a,b)=>Math.hypot(a.i-h.i,a.j-h.j)-Math.hypot(b.i-h.i,b.j-h.j))[0];if(l&&Math.hypot(l.i-h.i,l.j-h.j)<70)T.posTambang(l)}}};
 window.catat=()=>{const m=rts.mlm,S=rts.S;window.MX=Math.max(window.MX||0,rts.units.length);if(m.f===nf&&m.n===ln)return;nf=m.f;ln=m.n;const U=rts.units.filter(u=>!u.foe&&!u.jg);L.push([m.f==='m'?'senja':'fajar',m.n,'t'+Math.round(S.time/60*10)/10,'emas'+Math.round(S.gold),'kayu'+Math.round(S.wood),'bara'+Math.round(S.coal),'kru'+U.filter(u=>u.type==='worker').length,'pasukan'+U.filter(u=>u.type!=='worker').length,'hero'+U.filter(u=>rts.U[u.type].hero).map(u=>u.lv).join('/'),'bgn'+rts.blds.filter(b=>!b.foe).length,'kalah'+m.kl,m.f==='m'?rts.malam.rencana().k+' '+rts.malam.isiT([...rts.malam.rencana().b,...rts.malam.rencana().L])+' wk'+rts.malam.rencana().wk:'','tugas'+JSON.stringify(rts.kerja.hitung(rts.kerja.kru(0))),'balai'+(rts.blds.find(b=>!b.foe&&b.type==='hall')?Math.round(rts.hpOf(rts.blds.find(b=>!b.foe&&b.type==='hall'))):0)].join(' '))};1})()`);
 const t0=Date.now();let s=0;
 while((Date.now()-t0)/1000<+batas){const r=await p.ev(`(()=>{for(let k=0;k<300;k++){rts.step(1/30);if(k%30===0){main();catat()}if(rts.S.out)break}return JSON.stringify([rts.mlm.n,rts.mlm.f,rts.S.out])})()`);const[n,f,o]=JSON.parse(r);if(o||(n>=+malam&&f==='s'))break}
 console.log(gaya,'benih',benih,'nyata',((Date.now()-t0)/1000).toFixed(0)+'s');for(const l of JSON.parse(await p.ev('JSON.stringify(L)')))console.log(' ',l);console.log(' pulau:',await p.ev(`JSON.stringify(rts.malam.peringkat().map(a=>a[3]?(a[0]?'B'+rts.bots.find(b=>b.foe===a[0]).l:'KAMU')+':'+a[2]:(a[0]?'B'+rts.bots.find(b=>b.foe===a[0]).l:'KAMU')+' jatuh m'+(a[1]+1)))`),'unit',await p.ev('rts.units.length'),'maks',await p.ev('window.MX'),'ms/langkah terburuk',await p.ev('window.MS?.toFixed(1)'));console.log(' hasil:',await p.ev('JSON.stringify(window.H||0)'),'menit',await p.ev('(rts.S.time/60).toFixed(1)'),'error:',p.errs.length,p.errs.slice(0,3))
}finally{await tutup()}
