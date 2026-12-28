// Merinci segitiga per benda di satu gambar. Pakai: node rincian.mjs <html> [jarak,jarak] [gfx]
import {buka} from './peramban.mjs';import fs from 'node:fs';
const [,,F,Z='30,60,115,170',Q='2']=process.argv,{halaman,tutup}=await buka();
const AWAL=`(()=>{const P=WebGL2RenderingContext.prototype;window.__r=null;const w=(n,f)=>{const a=P[n];P[n]=function(...x){if(window.__r){const[v,i]=f(x),k=Math.round(v/3);const o=__r[k]??=[0,0];o[0]++;o[1]+=i}return a.apply(this,x)}};
w('drawElements',x=>[x[1],1]);w('drawArrays',x=>[x[2],1]);w('drawElementsInstanced',x=>[x[1],x[4]]);w('drawArraysInstanced',x=>[x[2],x[3]])})()`;
try{const p=await halaman(F,'laptop',AWAL);
await p.ev(`(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());rts.leaveHome();${process.env.MUAT?`rts.load(${fs.readFileSync(process.env.MUAT,'utf8')});const H=rts.blds.find(b=>!b.foe&&b.type==="hall");`:`rts.load(null,{map:'besar',slot:0,bots:Array.from({length:11},(_,i)=>[i+1,1+(i+1)%3,null,null,null,null,0,0,null,1,i+1,'Bot'+(i+2),'']),me:[1,0,'Kamu'],mode:'malam',hero:'knight'});
const H=rts.blds.find(b=>!b.foe&&b.type==='hall');for(let i=0;i<45;i++)rts.addUnit(['soldier','archer','mage'][i%3],H.x-7+i%15,H.z+7+Math.floor(i/15));for(let i=0;i<150;i++)rts.step(1/30);`}return 1})()`);
const G=JSON.parse(await p.ev(`(()=>{const o={};for(const k in rts.GEO){const g=rts.GEO[k];if(!g?.attributes)continue;const n=Math.round((g.index?g.index.count:g.attributes.position.count)/3);(o[n]??=[]).push(k)}return JSON.stringify(o)})()`));
for(const z of Z.split(',')){await p.ev(`(()=>{const s=document.getElementById('w-gfx');s.value=${Q};s.dispatchEvent(new Event('change',{bubbles:true}));const H=rts.blds.find(b=>!b.foe&&b.type==='hall'),e=rts.eye;e.x=e.tx=H.x;e.z=e.tz=H.z;e.d=e.td=${z};return 1})()`);
const r=JSON.parse(await p.ev(`new Promise(ok=>setTimeout(()=>requestAnimationFrame(()=>{window.__r={};requestAnimationFrame(()=>{const r=__r;__r=null;ok(JSON.stringify(r))})}),700))`));
const l=Object.entries(r).map(([k,[c,i]])=>[+k,c,i,k*i]).sort((a,b)=>b[3]-a[3]),t=l.reduce((a,b)=>a+b[3],0);
console.log('\njarak',z,'total',Math.round(t/1000)+'rb');for(const[k,c,i,s]of l.slice(0,12))console.log(' ',Math.round(s/1000)+'rb','| segitiga',k,'x',i,'| perintah',c,'|',(G[k]||['?']).slice(0,5).join(','))}
const ks=Object.entries(G).sort((a,b)=>b[0]-a[0]).slice(0,14).map(([n,k])=>n+':'+k.slice(0,3).join('/'));console.log('terberat:',ks.join('  '))}finally{await tutup()}
