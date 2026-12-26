// Menyusun beberapa potret jadi satu lembar. Pakai: node lembar.mjs <hasil.jpg> <lebar tiap gambar> <kolom> <gambar...>
import {createRequire} from 'node:module';import {execSync} from 'node:child_process';
const sharp=createRequire(execSync('npm root -g').toString().trim()+'/x.js')('sharp');
const [,,out,w,cols,...f]=process.argv,W=+w,C=+cols;const im=await Promise.all(f.map(async p=>{const b=await sharp(p).resize({width:W}).toBuffer({resolveWithObject:true});return{b:b.data,h:b.info.height}}));
let y=0;const comp=[];for(let i=0;i<im.length;i+=C){const r=im.slice(i,i+C);r.forEach((m,j)=>comp.push({input:m.b,left:j*(W+10),top:y}));y+=Math.max(...r.map(m=>m.h))+10}
await sharp({create:{width:C*(W+10)-10,height:y-10,channels:3,background:'#111'}}).composite(comp).jpeg({quality:88}).toFile(out);
