// Satu monster memukul Balai di siang hari: pasukan bebas datang lalu pulang, yang sedang diperintah pemain tidak diganggu. Pakai: node bela.mjs <html>
// Pukulannya dicatat langsung ke Balai tiap detik, dan monsternya dihapus begitu dua prajurit sampai.
// diam = pernah diperintah pemain lalu berdiri 20 petak dari Balai, ikut = pengikut hero yang diam di sana, jalan = sedang disuruh berjalan menjauh, pawai = pengikut hero yang sedang disuruh berjalan
import {buka} from './peramban.mjs';const{halaman,tutup}=await buka({jam:true}),cek=(n,ok,x='')=>console.log(ok?'OK   ':'GAGAL',n,JSON.stringify(x));
try{const p=await halaman(process.argv[2],'laptop');for(const cara of ['diam','ikut','jalan','pawai']){const r=await p.ev(`(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());rts.leaveHome?.();__benih(1);rts.load(null,{map:'besar',slot:0,bots:[],me:[0,0,'Kamu'],mode:'malam',hero:'knight',sl:2});
const H=rts.blds.find(b=>!b.foe&&b.type==='hall'),hero=rts.units.find(u=>!u.foe&&u.type==='knight'),K=rts.kini,N=K.N,ks=n=>K.dry[n]===1&&!K.occ[n],q=[],V=new Set();
for(let i=H.i-1;i<=H.i+H.s;i++){const n=(H.j+H.s)*N+i;if(ks(n)){q.push(n);V.add(n)}}
for(let h=0;h<q.length;h++)for(const d of [1,-1,N,-N]){const n=q[h]+d;if(!V.has(n)&&ks(n)&&Math.hypot(n%N-H.x,Math.floor(n/N)-H.z)<34){V.add(n);q.push(n)}}
const L=q.map(n=>[n%N+.5,Math.floor(n/N)+.5]),jauh=([x,z])=>Math.hypot(x-H.x,z-H.z),T=L.filter(a=>jauh(a)>=18&&jauh(a)<=24).sort((a,b)=>a[0]-b[0]),A=T[0],dekat=T.sort((a,b)=>Math.hypot(a[0]-A[0],a[1]-A[1])-Math.hypot(b[0]-A[0],b[1]-A[1])),akhir=L.filter(a=>jauh(a)>=32).sort((a,b)=>Math.hypot(a[0]-A[0],a[1]-A[1])-Math.hypot(b[0]-A[0],b[1]-A[1]))[0];
const cara='${cara}',P=[];for(let i=0;i<4;i++){const u=rts.addUnit('soldier',...dekat[i*3]);u.tg=null;P.push(u)}
hero.x=dekat[14][0];hero.z=dekat[14][1];hero.path=null;hero.task=null;hero.tg=null;
if(cara==='ikut'||cara==='pawai')P.forEach((u,i)=>{u.lead=hero;u.fs=i});
for(const u of rts.units)if(u.den!=null)u.dmg=1e9,u.dead=true;for(let k=0;k<90;k++)rts.step(1/30);
if(cara==='jalan')rts.command(P,null,...akhir);if(cara==='pawai')rts.command([hero],null,...akhir);
const awal=P.map(u=>[u.x,u.z]),g=rts.addUnit('goblin',H.x,H.z+H.s/2+1.2);g.foe=1;g.raid=0;g.task={t:'atk',e:H,on:false,n:0};
g.x=H.x;g.z=H.z+H.s/2+1.2;let t0=null,datang=null,mati=null,ganggu=0,k=0;for(;k<30*60;k++){if(!g.dead&&mati==null){g.dmg=0;if(k%30===0){H.last=g;H.lastT=rts.S.time}}rts.step(1/30);const at=P.filter(u=>u.task?.t==='atk').length;if(t0==null&&H.lastT!=null&&rts.S.time-H.lastT<1)t0=k;if(t0!=null&&datang==null&&at===P.length)datang=(k-t0)/30;
 if(t0!=null&&k-t0<90)ganggu=Math.max(ganggu,at);if((cara==='jalan'||cara==='pawai')&&t0!=null&&k-t0>=90)break;
 if(mati==null&&t0!=null&&P.filter(u=>Math.hypot(u.x-g.x,u.z-g.z)<2.5).length>=2){mati=k;g.dead=true;const i=rts.units.indexOf(g);if(i>=0)rts.units.splice(i,1)}if(mati!=null&&k-mati>30*25)break}
return{dipukul:t0,datangDetik:datang,sampai:mati==null?null:(mati-t0)/30,ikutMenyerang:ganggu,jarakAkhirDariTempat:P.map((u,i)=>Math.round(Math.hypot(u.x-awal[i][0],u.z-awal[i][1])*10)/10),jarakKeBalai:P.map(u=>Math.round(Math.hypot(u.x-H.x,u.z-H.z)))}})()`);
 if(cara==='diam'||cara==='ikut')cek(cara+': berangkat paling lama 3 detik, sampai, lalu pulang',r.datangDetik!=null&&r.datangDetik<=3&&r.sampai!=null&&r.jarakAkhirDariTempat.every(d=>d<4),r);else cek(cara+': tidak diganggu',r.dipukul!=null&&r.ikutMenyerang===0,r)}
console.log(p.errs)}catch(x){console.log(String(x).slice(0,600))}finally{await tutup()}
