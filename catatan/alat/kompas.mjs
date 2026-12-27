// Kompas: jarumnya cocok dengan utara di layar, ditekan kembali ke utara, letaknya di dalam layar dan tidak menutupi tombol lain.
// Pakai: node kompas.mjs <html> [folder foto]
import {buka} from './peramban.mjs';import {writeFileSync} from 'node:fs';const{halaman,tutup}=await buka({jam:true});let gagal=0;
const cek=(n,ok,x)=>{if(!ok)gagal++;console.log(ok?'LOLOS':'GAGAL',n,JSON.stringify(x))};
try{await Promise.all(['laptop','hp','miring','kecil','tablet','hpkecil'].map(async uk=>{const p=await halaman(process.argv[2],uk),ev=async s=>JSON.parse(await p.ev(`JSON.stringify((()=>{${s}})())`));
 await ev(`document.querySelectorAll('dialog[open]').forEach(d=>d.close());rts.leaveHome?.();__benih(2);rts.load(null,{map:'benua',slot:0,bots:Array.from({length:3},(_,i)=>[i+1,1,null,null,null,null,0,0,null,1,i+1,'Bot'+(i+2),'']),me:[0,0,'Kamu'],mode:'malam',hero:'knight',sl:2});__maju(3000);return 1`);
 const r=await ev(`const E=rts.eye,k=document.getElementById('kompas'),o=[];for(const d of [0,40,90,150,180,250,320]){E.tyaw=E.yaw=d*Math.PI/180;__maju(60);
  /* titik kecil ke utara dari pusat pandangan, tinggi layarnya dikoreksi karena kamera miring */
  const a=rts.scr(E.x,0,E.z),b=rts.scr(E.x,0,E.z-.5),e=rts.scr(E.x+Math.cos(E.yaw)*.5,0,E.z-Math.sin(E.yaw)*.5),t=rts.scr(E.x-Math.sin(E.yaw)*.5,0,E.z-Math.cos(E.yaw)*.5),q=Math.hypot(e[0]-a[0],e[1]-a[1])/Math.hypot(t[0]-a[0],t[1]-a[1]);
  const layar=Math.atan2(b[0]-a[0],-(b[1]-a[1])*q)*180/Math.PI,jarum=parseFloat(k.style.getPropertyValue('--a'))*180/Math.PI;o.push([d,Math.round(((layar-jarum)%360+540)%360-180)])}
  E.tyaw=E.yaw=5.5;__maju(60);k.click();__maju(3000);const R=k.getBoundingClientRect(),c=document.elementFromPoint(R.x+R.width/2,R.y+R.height/2),tabrak=[...document.querySelectorAll('button,summary,#res,#clk>:not(button),#misi,#mini,#ctl')].filter(b=>b!==k&&b.getClientRects().length&&(q=>q.right>R.left&&q.left<R.right&&q.bottom>R.top&&q.top<R.bottom&&q.width)(b.getBoundingClientRect())).map(b=>b.id||b.title||b.textContent.slice(0,20));
  return{o,utara:+(Math.cos(E.yaw)).toFixed(3),yaw:+E.yaw.toFixed(2),kotak:[R.x,R.y,R.width].map(Math.round),dalam:R.left>=0&&R.top>=0&&R.right<=innerWidth&&R.bottom<=innerHeight,kena:k.contains(c),tabrak}`);
 cek(uk,r.o.every(x=>Math.abs(x[1])<=4)&&r.utara>.999&&r.dalam&&r.kena&&!r.tabrak.length&&!p.errs.length,{...r,errs:p.errs.slice(0,2)});
 if(process.argv[3]){await ev(`rts.eye.tyaw=rts.eye.yaw=.9;__maju(100);return 1`);writeFileSync(process.argv[3]+'/kompas-'+uk+'.png',await p.foto())}
}))}catch(x){gagal++;console.log('GAGAL',String(x).slice(0,700))}finally{await tutup();process.exitCode=gagal?1:0}
