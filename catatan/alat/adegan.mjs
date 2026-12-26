// Adegan yang dipotret, berurutan. wajib = tetap dijalankan walaupun tidak dipotret, karena adegan berikutnya butuh.
const tutup=`document.querySelectorAll('dialog[open]').forEach(d=>d.close());`;
// kota contoh: angka dan bangunan dipasang langsung supaya gambarnya selalu sama
const kota=`${tutup}rts.leaveHome();rts.load(null,{map:'besar',slot:0,bots:[[3,1,null,null,null,null,0,0,null,0,1,'Bot Mudah 2',''],[6,2,null,null,null,null,0,0,null,0,2,'Bot Normal 3',''],[9,3,null,null,null,null,0,0,null,0,3,'Bot Sulit 4','']],me:[0,0,'Kamu']});
const r=rts,[hx,hz]=r.HALL;r.S.gold=2480;r.S.wood=1165;for(const u of r.units)if(u.den!=null)u.zz=1;
const put=(t,x,z,k)=>{let b=null,m=30;const s=r.B[t].s;for(let j=hz-20;j<hz+24;j++)for(let i=hx-20;i<hx+24;i++){if(i<1||j<1||i+s>=r.N||j+s>=r.N)continue;const d=Math.hypot(i-x,j-z);if(d<m&&r.canPlace(t,i,j)){m=d;b=[i,j]}}if(!b)return null;const o=r.addBld(t,b[0],b[1],1);if(k)r.setKind(o,k);return o};
const hall=r.blds.find(b=>b.type==='hall'&&!b.foe);window.K={hall,rax:put('rax',hx+8,hz-3),altar:put('altar',hx+8,hz+5),smith:put('smith',hx+1,hz-6),house:put('house',hx-5,hz-4),h2:put('house',hx-5,hz),mill:put('mill',hx-3,hz+7),tw:put('tower',hx+13,hz+2,'bow'),shop:put('multi',hx+3,hz+9,'shop')};
const near=(x,z)=>{for(let q=0;q<9;q++)for(let a=-q;a<=q;a++)for(let b=-q;b<=q;b++)if(r.free(Math.floor(x+a),Math.floor(z+b)))return[Math.floor(x+a)+.5,Math.floor(z+b)+.5]};
const add=(t,x,z)=>r.addUnit(t,...near(x,z));const W=r.units.filter(u=>u.type==='worker'&&!u.foe);r.select(W.slice(0,3));r.act('gold');r.select(W.slice(3));r.act('wood');
K.knight=add('knight',hx+6,hz+2);K.hunter=add('hunter',hx+7,hz+3);r.S.roster.knight={lv:4,xp:520};r.S.roster.hunter={lv:2,xp:140};Object.assign(K.knight,{lv:4,xp:520,bag:['fang','sword']});Object.assign(K.hunter,{lv:2,xp:140});K.hunter.dmg=180;
K.army=[];for(let i=0;i<5;i++)K.army.push(add('soldier',hx+4+i,hz+6),add('archer',hx+4+i,hz+7));r.select([]);for(let i=0;i<90;i++)r.step(1/30);`;
export const ADEGAN=[
 {n:'awal',js:`rts.toHome()`,ms:1500},
 {n:'lobi',js:`document.getElementById('h-solo').click()`,ms:6000},
 {n:'peta',js:`document.getElementById('l-maps').click()`,ms:1500},
 {n:'teman',js:`${tutup}rts.view('room')`,ms:900},
 {n:'cara',js:`rts.view('start');document.getElementById('h-how').click()`,ms:600},
 {n:'main',js:kota,ms:2500,wajib:1},
 {n:'balai',js:`rts.select([K.hall])`},
 {n:'pekerja',js:`rts.select(rts.units.filter(u=>u.type==='worker'&&!u.foe).slice(0,1))`},
 {n:'barak',js:`rts.select([K.rax]);rts.act('t:soldier');rts.act('t:archer')`},
 {n:'altar',js:`rts.select([K.altar])`},
 {n:'toko',js:`rts.select([K.shop])`},
 {n:'hero',js:`rts.select([K.knight])`},
 {n:'pasukan',js:`rts.select(K.army)`},
 {n:'setting',js:`rts.select([]);document.getElementById('b-set').click()`},
 {n:'monster',js:`${tutup}rts.monSheet()`},
 {n:'karakter',js:`${tutup}rts.charSheet()`},
 {n:'item',js:`${tutup}rts.itemSheet()`},
 {n:'kalah',js:`${tutup}rts.S.out=true;rts.S.end=2712;rts.S.fate=0;for(let i=0;i<40;i++)rts.step(1/30)`,ms:900},
];
