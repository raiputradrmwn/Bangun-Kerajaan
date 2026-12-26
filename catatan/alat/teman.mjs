// Main bersama tanpa internet: Peer tiruan, pesannya diantar lewat node di komputer ini saja. PeerJS asli tetap diblokir.
// Pakai: node teman.mjs <html tuan room> [html teman]
import {buka,sleep} from './peramban.mjs';const[A,B=A]=process.argv.slice(2);
const TIRU=`window.__out=[];(()=>{const mk=()=>{const L={};return{on(t,f){(L[t]??=[]).push(f);return this},__f(t,...a){for(const f of L[t]||[])f(...a)}}};const P={},K={};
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
  /* semua yang baru dikirim ke teman: tembok, gerbang, item +1 di tas dan di tanah, serang otomatis */
  await h.ev(`(()=>{const f=rts.bots.find(b=>b.human).foe,P=rts.purse(f);P.gold=P.wood=9999;const b=rts.blds.find(b=>b.foe===f);b.lv=3;const u=rts.enlist(rts.addUnit('soldier',b.x+5,b.z+4),f);window.__u=u;rts.give(u,'sword',u.x,u.z);rts.give(u,'sword',u.x,u.z);const q=rts.enlist(rts.addUnit('soldier',b.x+6.5,b.z+4),f);rts.lay('blade+2',b.x+9,b.z+9);rts.lay('plate',u.x+3,u.z+1);window.__f=f})()`);
  lap('teman melihat item +1',await tunggu(g,`rts.units.filter(u=>!u.foe&&u.bag?.length).map(u=>u.bag.join()).join(' | ')`));
  lap('teman melihat item di tanah',await tunggu(g,`rts.drops.map(o=>o.type).join()`));
  await g.ev(`rts.select([rts.units.find(u=>!u.foe&&u.bag?.length)]);rts.act('bag:0')`);await sleep(200);
  lap('tombol di HP teman',await g.ev(`[...document.querySelectorAll('#info button')].map(b=>b.textContent).join(' | ')`));
  await g.ev(`document.querySelector('[data-a^=beri]').click()`);
  lap('setelah Berikan (di tuan room)',await tunggu(h,`(()=>{const l=rts.units.filter(u=>u.foe===__f&&u.type==='soldier').map(u=>u.bag.join()||'-');return __u.bag.includes('sword+1')?0:l.join(' | ')})()`,6000)||'TIDAK BERUBAH');
  await g.ev(`(()=>{const b=rts.blds.find(b=>!b.foe&&b.type==='hall');rts.select(rts.units.filter(u=>!u.foe&&u.type==='worker'));rts.cmdOut('w',[b.i-4,b.j+8,b.i+3,b.j+8]);})()`);
  await sleep(1500);lap('tembok teman di tuan room',await h.ev(`rts.blds.filter(b=>b.foe===__f&&b.type==='wall').length`));lap('tembok di layar teman',await g.ev(`rts.blds.filter(b=>!b.foe&&b.type==='wall').length`));
  await g.ev(`rts.select(rts.units.filter(u=>!u.foe&&u.type==='soldier'));document.querySelector('[data-a=semua]')?.click();1`);await sleep(6000);
  lap('ambil semua dari HP teman',await h.ev(`rts.units.filter(u=>u.foe===__f&&u.type==='soldier').map(u=>u.bag.join()||'-').join(' | ')+'; tanah '+rts.drops.map(o=>o.type).join()`));
  await g.ev(`document.querySelector('[data-a=tn]')?.click();1`);await sleep(800);lap('serang otomatis dimatikan teman',await h.ev(`rts.units.filter(u=>u.foe===__f&&u.tn).length`));
  const b0=bita,t0=Date.now();await sleep(4000);lap('data per detik',((bita-b0)/(Date.now()-t0)).toFixed(1)+' KB');
  const cocok=`JSON.stringify(rts.blds.map(b=>b.type).sort().reduce((a,t)=>(a[t]=(a[t]||0)+1,a),{}))`;const[x,y]=[await h.ev(cocok),await g.ev(cocok)];lap('bangunan sama di kedua layar',x===y?'ya '+x:'BEDA '+x+' / '+y);}
 lap('error',[h.errs.slice(0,3),g.errs.slice(0,3)]);jalan=false;await antar;
}finally{jalan=false;await tutup()}
