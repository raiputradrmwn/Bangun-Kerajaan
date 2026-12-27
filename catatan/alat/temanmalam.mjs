// Mode Bertahan Malam bersama teman, tanpa internet: Peer tiruan, pesannya diantar lewat node di komputer ini saja. PeerJS asli tetap diblokir.
// Pakai: node temanmalam.mjs <html tuan room> [html teman]
// BK_TANPA_GAMBAR=1: perintah gambar WebGL dilewati, untuk komputer tanpa kartu grafis yang terlalu lambat mengantar pesan. Aturan main dan kirimannya tetap asli, hanya fotonya kosong.
import {buka,sleep} from './peramban.mjs';const[A,B=A]=process.argv.slice(2);
const TIRU=`${process.env.BK_TANPA_GAMBAR?"for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])WebGL2RenderingContext.prototype[k]=()=>{};":''}window.__out=[];(()=>{const mk=()=>{const L={};return{on(t,f){(L[t]??=[]).push(f);return this},__f(t,...a){for(const f of L[t]||[])f(...a)}}};const P={},K={};
class Peer{constructor(id){Object.assign(this,mk());this.id=id;this.open=false;P.me=this;setTimeout(()=>{this.open=true;this.__f('open',id)},20)}
connect(to,o){const c=__conn('c'+Math.random().toString(36).slice(2),o.metadata);__out.push(['sambung',c.id,o.metadata]);return c}destroy(){this.destroyed=true}reconnect(){}}
const __conn=(id,m)=>{const c=mk();Object.assign(c,{id,metadata:m,open:false,dataChannel:{bufferedAmount:0},send(s){__out.push(['data',id,s])},close(){if(!c.open)return;c.open=false;__out.push(['tutup',id]);c.__f('close')}});K[id]=c;return c};
window.__in=l=>{for(const[t,id,x]of l){if(t==='sambung'){const c=__conn(id,x);P.me.__f('connection',c);__out.push(['siap',id]);setTimeout(()=>{c.open=true;c.__f('open')},5)}else if(t==='siap')setTimeout(()=>{K[id].open=true;K[id].__f('open')},5);else if(t==='data')K[id]?.__f('data',x);else if(t==='tutup'&&K[id]?.open){K[id].open=false;K[id].__f('close')}}};window.Peer=Peer})();`;
const{halaman,tutup}=await buka();let jalan=true;const T0=Date.now(),lap=(n,x)=>console.log(((Date.now()-T0)/1000).toFixed(1)+'s',n,typeof x==='string'?x:JSON.stringify(x));
try{const[h,g]=await Promise.all([halaman(A,'desktop',TIRU),halaman(B,'hp',TIRU)]);
 let bita=0;const antar=(async()=>{while(jalan){for(const[a,b]of[[h,g],[g,h]]){const l=await a.ev('__out.splice(0)');if(l.length){const s=JSON.stringify(l);bita+=s.length;await b.ev(`__in(${s})`)}}await sleep(25)}})();
 const tunggu=async(p,js,ms=15000)=>{const t=Date.now();for(;;){const r=await p.ev(js);if(r||Date.now()-t>ms)return r;await sleep(100)}};
 const isi=(id,v)=>`(()=>{const e=document.getElementById('${id}');e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))})()`;
 for(const[p,n]of[[h,'Budi'],[g,'Sari']]){await p.ev(`rts.view('room')`);await p.ev(isi('r-name',n))}
 await h.ev(`document.getElementById('r-make').click()`);const kode=await tunggu(h,`(document.getElementById('l-code')?.textContent||document.getElementById('l-url')?.value||'').match(/[a-z0-9]{6}$/i)?.[0]`);lap('kode room ada',!!kode);
 await g.ev(isi('r-code',kode.toLowerCase()));await g.ev(`document.getElementById('r-join').click()`);
 const masuk=await tunggu(h,`rts.lob.rows.some(r=>r.name==='Sari')`,8000);lap('teman masuk room',!!masuk);
 if(!masuk){lap('tuan room melihat',await h.ev(`document.getElementById('l-p').textContent`));lap('teman melihat',await tunggu(g,`document.getElementById('r-note').textContent`,9000));}
 else{await sleep(600);await h.ev(`document.getElementById('l-add').click();document.getElementById('l-go').click();1`);
  lap('teman masuk permainan',!!await tunggu(g,`rts.NET.on&&rts.units.some(u=>!u.foe)`,20000));
  const S=(p,js)=>p.ev(js),st=`JSON.stringify([rts.mlm.n,rts.mlm.f,Math.round(rts.mlm.t-rts.S.time),rts.mlm.peti.length,rts.mlm.tw.length])`;
  await sleep(1500);lap('mode, jam, peti, tawanan: tuan | teman',await S(h,st)+' | '+await S(g,st));
  const f=await S(h,`window.__f=rts.bots.find(b=>b.human).foe`);
  const pk=`(()=>{let h=0;for(const t of rts.trees)h=(Math.imul(h,31)+t.i*1000+t.j)|0;return rts.kini.peta.m.pb+' '+rts.trees.length+' '+h})()`;{const a=await S(h,pk),b=await S(g,pk);lap('peta sama di kedua layar',a===b?'ya '+a:'BEDA '+a+' / '+b)}
  lap('hero teman',await S(g,`rts.units.filter(u=>!u.foe&&rts.U[u.type].hero).map(u=>u.type).join()`));
  lap('panel teman',await S(g,`rts.select([]);rts.ui(true);document.getElementById('info').textContent.replace(/\\s+/g,' ').slice(0,120)`));
  await S(h,`(()=>{const P=rts.purse(__f);P.gold=P.wood=9999;P.coal=500})()`);
  await S(g,`document.querySelector('[data-a="tab:k"]')?.click();document.querySelector('[data-a="mau:-1"]')?.click();document.querySelector('[data-a="geser:w+"]')?.click();document.querySelector('[data-a="tak:2"]')?.click();1`);await sleep(1200);
  lap('perintah teman sampai (mau, oto, tak)',await S(h,`JSON.stringify([rts.purse(__f).mau,rts.purse(__f).oto,rts.purse(__f).tak])`)+' milik tuan '+await S(h,`JSON.stringify([rts.S.mau,rts.S.oto,rts.S.tak])`));
  if(await S(h,`!!rts.pasukan`)){await S(g,`(()=>{const h=rts.blds.find(b=>!b.foe&&b.type==='hall'),k=rts.units.find(u=>!u.foe&&rts.U[u.type].hero);window.__h=k.type;rts.cmdOut('pj','P',[h.x+7,h.z+7],[]);rts.select([]);rts.ui(true);if(!document.querySelector('[data-a^="bg:"]'))document.querySelector('[data-a="tab:p"]')?.click();document.querySelector('[data-a="bg:1"]')?.click();document.querySelector('[data-a="rg:'+__h+'+"]')?.click()})()`);await sleep(1500);
   await S(g,`rts.ui(true);document.querySelector('[data-a="pj:1+"]')?.click();1`);await tunggu(h,`rts.purse(__f).pj?.[0]?.[3]===6`);await tunggu(g,`rts.S.pj?.[0]?.[3]===6`);const q='bg pj rgu'.split(' ');
   const x=await S(h,`JSON.stringify(${JSON.stringify(q)}.map(k=>rts.purse(__f)[k]))`),y=await S(g,`JSON.stringify(${JSON.stringify(q)}.map(k=>rts.S[k]))`),z=await S(h,`JSON.stringify(${JSON.stringify(q)}.map(k=>rts.S[k]))`),r=JSON.parse(x);
   lap('regu dan Pos Jaga teman: '+(r[0]===1&&r[1]?.[0]?.[3]===6&&Object.values(r[2]||{})[0]?.[0]===4&&x===y&&z!==x?'LOLOS':'GAGAL'),'di tuan '+x+' di teman '+y+' milik tuan '+z)}
  await S(g,`(()=>{const h=rts.blds.find(b=>!b.foe&&b.type==='hall');for(const t of ['rax','sawah'])for(let q=4,ok=0;q<20&&!ok;q++)for(let a=-q;a<=q&&!ok;a++)for(const[i,j]of[[h.i+a,h.j+q],[h.i+q,h.j+a],[h.i-q,h.j+a]])if(rts.canPlace(t,i,j)){rts.cmdOut('p',t,[i,j],rts.units.filter(u=>!u.foe&&u.type==='worker').slice(t==='rax'?0:2,t==='rax'?2:4));ok=1;break}
   const t=rts.trees.filter(t=>!t.dead).sort((a,b)=>Math.hypot(a.x-h.x,a.z-h.z)-Math.hypot(b.x-h.x,b.z-h.z))[3];rts.cmdOut('p','lahan',[t.x,t.z],rts.units.filter(u=>!u.foe&&u.type==='worker').slice(5,7))})()`);
  await sleep(1500);lap('bangunan teman di tuan',await S(h,`rts.blds.filter(b=>b.foe===__f).map(b=>b.type).join()+' buka lahan '+rts.units.filter(u=>u.foe===__f&&u.task?.lh).length`));
  await S(h,`(()=>{for(const b of rts.blds)if(b.foe===__f)b.prog=.98;rts.mlm.n=2;rts.mlm.t=rts.S.time+4})()`);
  lap('senja di layar teman',!!await tunggu(g,`rts.mlm.f==='m'`,12000));await sleep(5000);
  lap('malam: monster incar teman tuan | teman',await S(h,`rts.units.filter(u=>u.raid===__f).length`)+' | '+await S(g,`rts.units.filter(u=>u.raid===0).length+' jam '+document.getElementById('clk').textContent`));
  lap('pekerja teman berlindung tuan | teman',await S(h,`rts.units.filter(u=>u.foe===__f&&u.task?.t==='sembunyi').length`)+' | '+await S(g,`rts.units.filter(u=>!u.foe&&u.task?.t==='sembunyi').length`));
  await S(g,`document.querySelector('.ju')?.click();1`);await sleep(700);
  await S(h,`rts.mlm.t=rts.S.time+.5`);lap('fajar dan berkah di layar teman',!!await tunggu(g,`rts.mlm.f==='s'&&!document.getElementById('berkah').hidden`,9000)+' '+await S(g,`JSON.stringify(rts.S.pilih)`));
  await S(g,`document.querySelector('#berkah [data-bk]')?.click();1`);await sleep(1200);lap('berkah teman tercatat di tuan',await S(h,`JSON.stringify([rts.purse(__f).pilih,rts.purse(__f).berkah,rts.S.pilih?.length])`));
  await g.foto((process.env.POTRET_TMP||'.')+'/teman-malam.png');
  const b0=bita,t0=Date.now();await sleep(4000);lap('data per detik',((bita-b0)/(Date.now()-t0)).toFixed(1)+' KB');
  const cocok=`JSON.stringify(rts.blds.map(b=>b.type).sort().reduce((a,t)=>(a[t]=(a[t]||0)+1,a),{}))`;const[x,y]=[await h.ev(cocok),await g.ev(cocok)];lap('bangunan sama di kedua layar',x===y?'ya '+x:'BEDA '+x+' / '+y);}
 await h.ev(`for(const b of [...rts.blds])if(b.type==='hall'&&(!b.foe||b.foe===__f))b.dmg=1e9,rts.nanti.raze?.(b)||rts.raze(b);1`);lap('kalah di layar teman',await tunggu(g,`document.getElementById('end').open&&document.getElementById('e-h').textContent+' / '+document.getElementById('e-s').textContent.slice(0,90)`,8000));lap('error',[h.errs.slice(0,3),g.errs.slice(0,3)]);jalan=false;await antar;
}finally{jalan=false;await tutup()}
