// Menaruh bangunan dengan jari di layar HP (sentuhan sungguhan lewat Chrome): contohnya digeser dulu, dan baru dibangun setelah tombol Bangun ditekan.
// Pakai: node geserjari.mjs <html> [ukuran] [folder foto]. PERANG=1 memakai mode Perang Kerajaan. Ukuran laptop memeriksa tikus: sekali klik tetap langsung membangun. Keluar 1 kalau ada yang gagal. GAMBAR=0 mematikan gambar WebGL
import {buka,sleep} from './peramban.mjs';const[,,file,uk='hp',dir]=process.argv,{halaman,tutup}=await buka();let gagal=0;
const ok=(n,b,x='')=>{if(!b)gagal++;console.log(b?'OK   ':'GAGAL',n,JSON.stringify(x))};
try{const p=await halaman(file,uk,process.env.GAMBAR==='0'?"for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])WebGL2RenderingContext.prototype[k]=()=>{}":''),e=p.ev;
 const T=(type,...a)=>p.cmd('Input.dispatchTouchEvent',{type,touchPoints:a.map(([x,y],id)=>({x,y,id}))});
 const tarik=async(a,b,tahan=0)=>{await T('touchStart',a);for(let k=1;k<=8;k++){await T('touchMove',[a[0]+(b[0]-a[0])*k/8,a[1]+(b[1]-a[1])*k/8]);await sleep(30)}await sleep(tahan);await T('touchEnd');await sleep(300)};
 const ketuk=async a=>{await T('touchStart',a);await T('touchEnd');await sleep(300)};
 const K=()=>e(`(()=>{const c=rts.place;return{p:c&&[c.i,c.j,c.ok],s:c&&rts.scr(c.i+(rts.B[c.t]?.s||1)/2,0,c.j+(rts.B[c.t]?.s||1)/2),n:rts.blds.filter(b=>!b.foe).length,emas:Math.round(rts.S.gold),kayu:Math.round(rts.S.wood),eye:[rts.eye.tx,rts.eye.tz],tb:[...document.querySelectorAll('#info .row button')].map(b=>b.textContent)}})()`);
 const tombol=async a=>{const r=await e(`(()=>{const b=document.querySelector('#info [data-a="${a}"]');if(!b)return 0;const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return[x,y,document.elementFromPoint(x,y)?.closest('button')===b,r.width,r.height,r.right<=innerWidth&&r.bottom<=innerHeight]})()`);if(r)await ketuk(r);return r};
 const siap=(t)=>e(`(()=>{rts.S.gold=rts.S.wood=5000;rts.select(rts.units.filter(u=>!u.foe&&u.type==='worker').slice(0,3));rts.act('b:${t}');rts.ui(true)})()`);
 await e(`(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());rts.leaveHome?.();rts.load(null,{map:'besar',slot:0,bots:[],me:[0,0,'Kamu'],mode:'${process.env.PERANG?'kerajaan':'malam'}',hero:'knight',sl:2});rts.scr??=0})()`);await sleep(2500);
 if(uk==='laptop'||uk==='desktop'){await siap('house');const M=(type,x,y,b='left')=>p.cmd('Input.dispatchMouseEvent',{type,x,y,button:type==='mouseMoved'?'none':b,clickCount:1});
  await e("(()=>{const h=rts.blds.find(b=>!b.foe&&b.type==='hall');rts.eye.tx=h.x;rts.eye.tz=h.z})()");await sleep(900);const w=await e('[innerWidth,innerHeight]');let c;
  for(const[dx,dy]of[[0,120],[120,60],[-120,60],[160,0],[-160,0],[0,-120]]){await M('mouseMoved',w[0]/2+dx,w[1]/2+dy);await sleep(250);c=await K();if(c.p?.[2]){ok('tikus: contohnya ikut penunjuk, tanpa tombol Bangun',!c.tb.includes('Bangun')&&c.tb.includes('Batal'),c);await M('mousePressed',w[0]/2+dx,w[1]/2+dy);await M('mouseReleased',w[0]/2+dx,w[1]/2+dy);await sleep(300);const d=await K();ok('tikus: sekali klik langsung terbangun',d.n===c.n+1,[c.n,d.n]);break}}
  ok('tikus: ada tempat yang boleh',c.p?.[2],c);ok('tanpa error',!p.errs.length,p.errs.slice(0,3));await tutup();process.exit(gagal?1:0)}
 await siap('house');await sleep(400);let a=await K();
 ok('contohnya muncul di tempat yang boleh, tombol Bangun ada',a.p?.[2]&&a.tb.includes('Bangun'),a);if(dir)await p.foto(dir+'/geserjari-awal.png');
 await tarik(a.s,[a.s[0]+70,a.s[1]-60]);let b=await K();
 ok('digeser dengan jari: pindah, peta diam, belum terbangun',b.p&&(b.p[0]!==a.p[0]||b.p[1]!==a.p[1])&&Math.hypot(b.s[0]-a.s[0]-70,b.s[1]-a.s[1]+60)<30&&b.n===a.n&&b.eye[0]===a.eye[0],b);if(dir)await p.foto(dir+'/geserjari-geser.png');
 await ketuk([a.s[0]-60,a.s[1]+40]);let c=await K();
 ok('ketuk tanah: pindah ke situ, belum terbangun',c.p&&c.n===a.n&&(c.p[0]!==b.p[0]||c.p[1]!==b.p[1]),c);
 const jauh=uk==='miring'?[c.s[0]+200,c.s[1]]:[c.s[0]>187?60:c.s[0]+130,c.s[1]+130];await tarik(jauh,[jauh[0]+(uk==='miring'?-60:jauh[0]<187?60:-60),jauh[1]-20]);let d=await K();
 ok('geser di luar contohnya: petanya yang bergeser',d.p&&d.p[0]===c.p[0]&&d.p[1]===c.p[1]&&d.eye[0]!==c.eye[0]&&d.n===a.n,d);await sleep(500);
 d=await K();const lebar=await e('innerWidth');await tarik(d.s,[lebar-12,d.s[1]],700);let f=await K();ok('ditahan di tepi layar: peta ikut bergeser',f.eye[0]!==d.eye[0]&&f.n===a.n,f);
 await tombol('putar');const r=await e('rts.place?.r');ok('tombol Putar masih jalan',r===1,r);
 await tombol('b:house');let g=await K();ok('Batal tidak membangun apa pun',!g.p&&g.n===a.n&&g.emas>=4900,g);
 await e(`(()=>{const h=rts.blds.find(b=>!b.foe&&b.type==='hall');rts.eye.tx=h.x;rts.eye.tz=h.z})()`);await sleep(900);await siap('house');await sleep(400);g=await K();const t=await tombol('taruh');let h=await K();
 ok('tombol Bangun: terbangun di tempat contohnya',h.n===a.n+1&&!h.p&&await e(`rts.blds.some(b=>!b.foe&&b.type==='house'&&b.i===${g.p[0]}&&b.j===${g.p[1]})`),[t,g.p,h.n]);ok('tombolnya cukup besar dan di dalam layar',t[2]&&t[4]>=40&&t[5],t);
 await siap('wall');await sleep(400);let w=await K();await ketuk(w.s);let w1=await K();ok('tembok: ketukan pertama titik awal, belum terbangun',w1.n===h.n&&w1.tb.length>1,w1.tb);
 await tarik(w1.s,[w1.s[0]+50,w1.s[1]+50]);let w2=await K();ok('tembok ditarik dengan jari, belum terbangun',w2.n===h.n&&w2.p[0]!==w1.p[0]|0,[w1.p,w2.p]);if(dir)await p.foto(dir+'/geserjari-tembok.png');
 const L=await e('rts.place.K.filter(k=>k===0).length');await tombol('taruh');let w3=await K();ok('tembok terbangun setelah tombol Bangun',L>0&&w3.n>h.n,[L,w3.n-h.n]);await e(`rts.act('b:wall')`);
 await e(`(()=>{const b=rts.blds.find(b=>!b.foe&&b.type==='house'&&b.i===${g.p[0]}&&b.j===${g.p[1]});window.RM=b;b.done=true;b.prog=1;rts.select([b]);rts.act('rel');rts.ui(true)})()`);await sleep(500);let m=await K();ok('memindahkan: mulai dari tempatnya sendiri',m.p?.[0]===g.p[0]&&m.p[1]===g.p[1]&&m.tb.includes('Pindahkan'),m);
 await tombol('taruh');let m1=await K();ok('belum digeser: tidak membayar',m1.p&&m1.kayu>=m.kayu,[m.kayu,m1.kayu]);
 await e('rts.cancelPlace()');await siap('lahan');await sleep(400);const l=await K();ok('buka lahan: ada tombol Tebang',l.tb.includes('Tebang'),l);
 ok('tanpa error',!p.errs.length,p.errs.slice(0,3));
}finally{await tutup()}process.exit(gagal?1:0);
