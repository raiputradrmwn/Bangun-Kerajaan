// Memecah versi satu file menjadi modul TypeScript di src/. Logikanya disalin apa adanya; yang berubah hanya cara antar bagian saling memanggil:
//  - import biasa untuk nama dari modul yang lebih dulu
//  - kini.x untuk variabel yang diubah atau dibaca lintas modul
//  - nanti.x untuk fungsi dari modul yang baru dimuat belakangan
// Pakai: node alat/pecah.mjs <index.html lama>
import fs from 'node:fs';import path from 'node:path';import * as prettier from 'prettier';
import {baca,urai,pola,bebas,anak} from './bedah.mjs';
/* sudah dipakai sekali. Dijalankan lagi berarti menimpa semua perubahan di src, jadi dikunci */
if(process.env.TIMPA_SRC!=='ya'){console.error('Berhenti: skrip ini menimpa seluruh folder src. Isi TIMPA_SRC=ya kalau memang itu maksudnya.');process.exit(1)}
const src=process.argv[2],{h,js:J0}=baca(src),js=J0.replace(' T=window.THREE,','');if(js===J0)throw new Error('T tidak ketemu');
const{list}=urai(js),namesOf=s=>s.type==='VariableDeclaration'?s.declarations.flatMap(d=>pola(d.id)).map(i=>i.name):s.id?[s.id.name]:[];
/* modul: [file, nama pertama di dalamnya, keterangan] sesuai urutan di versi lama */
const MOD=[['inti/dasar','$','Pembantu kecil yang dipakai di mana-mana.'],
['data/bangunan','B','Data bangunan, upgrade, dan level Balai Utama.'],['data/unit','U','Data unit, hero, dan monster.'],['data/hero','SKILL','Data skill dan level hero.'],['data/item','UNIQ_MAX','Data item dan peluang jatuhnya.'],['data/aturan','DUMMY','Angka aturan main yang bisa diatur, dan susunan awal.'],
['inti/kerajaan','tune','Keadaan permainan: tiap kerajaan, sekutu, dan daftar unit serta bangunan.'],
['peta/peta','MAPK','Bentuk pulau, titik mulai, dan pembuatan peta.'],['gambar/render','R','Penggambar WebGL.'],['gambar/model','col','Model 3D semua bangunan, unit, monster, dan item.'],['gambar/adegan','scene','Cahaya, kamera, laut, dan ikon.'],['gambar/panggung','inst','Tanah, pohon, rumput, dan batu.'],['gambar/partikel','PN','Partikel, lingkaran pilihan, dan penanda di tanah.'],
['peta/jalur','N2','Pencarian jalur (A*).'],['main/sumberdaya','left','Emas, kayu, dan populasi.'],['suara/suara','AU','Efek suara, dibuat langsung dari kode.'],['suara/musik','MU','Musik latar, dibuat langsung dari kode.'],['suara/bunyi','sfx','Memutar efek suara dan bunyi galian.'],['antarmuka/pesan','tt','Pesan singkat di layar dan angka yang melayang.'],
['main/unit','leave','Perintah dasar unit dan pekerjaan pekerja.'],['tempur/hp','FLY','HP, kekuatan, dan terluka.'],['tempur/jurus','crAt','Jurus khusus monster besar.'],['tempur/serangan','domeG','Memilih sasaran, menembak, dan peluru.'],['main/hero','heroes','Hero: skill, XP, dan level.'],['main/item','capOf','Item yang dibawa, jatuh, dan diambil.'],['main/kapal','cargo','Kapal Udara yang mengangkut pasukan.'],['main/ikut','numbered','Nomor hero dan perintah ikuti.'],['main/monster','lairs','Sarang monster.'],['main/raid','RAID','Raid monster dan Rakyat Bersatu.'],['main/langkahUnit','wrecks','Satu langkah untuk tiap unit, dan unit yang gugur.'],['gambar/pose','poseMon','Gerakan badan unit dan monster.'],
['main/bangunan','setOcc','Syarat membangun dan naik level.'],['main/kamp','strays','Penjaga Kamp Pelatihan.'],['main/toko','lostBag','Toko Item, upgrade, dan perbaikan.'],['main/pindah','RELOC','Memindahkan bangunan.'],['main/langkahBangunan','delBld','Satu langkah untuk tiap bangunan.'],['main/perintah','command','Perintah pemain dan menaruh bangunan.'],['bot/bot','bots','Kerajaan yang dijalankan komputer.'],
['antarmuka/kamera','ray','Kamera dan sasaran di bawah kursor.'],['antarmuka/masukan','K','Tetikus, sentuhan, dan papan tombol.'],['antarmuka/petaMini','mini','Peta mini dan gambar peta di lobi.'],['antarmuka/panel','ic','Panel saat bermain.'],['antarmuka/tabelData','modal','Tabel data yang bisa diubah, untuk peta uji coba.'],['antarmuka/bagan','LORE','Bagan monster, karakter, bangunan, dan item.'],['antarmuka/alatUji','!$(\'d-reset\')','Tombol uji coba di menu Data dan Atur angka.'],['antarmuka/lobi','mem','Layar awal, lobi, dan Setting.'],
['main/simpan','OLD','Menyimpan dan memuat permainan.'],['teman/room','!Object.assign(NET','Room untuk main dengan teman.'],['teman/siaran','idN','Mengirim keadaan permainan antar pemain.'],['main/simulasi','nmOf','Simulasi duel dan pengepungan.'],['main/langkah','step','Satu langkah permainan.'],['gambar/label','oc','Tulisan dan garis HP di atas dunia 3D.'],['gambar/gerak','halos','Semua yang bergerak tiap gambar.'],['gambar/mutu','GQ','Kualitas gambar dan ukuran layar.'],['inti/putaran','owe','Putaran utama.'],['mulai','!$(\'w-gfx\')','Menyalakan permainan.']];
const starts=MOD.map(([f,k])=>{const i=list.findIndex(s=>k[0]==='!'?js.startsWith(k.slice(1),s.start):namesOf(s)[0]===k);if(i<0)throw new Error('awal modul tidak ketemu: '+f+' '+k);return i});starts.forEach((s,i)=>{if(i&&s<=starts[i-1])throw new Error('urutan modul salah: '+MOD[i][0])});
const modOf=i=>{let m=0;while(m+1<starts.length&&starts[m+1]<=i)m++;return m};
/* siapa memakai siapa */
const top=new Map;list.forEach((s,i)=>{for(const n of namesOf(s))top.set(n,{m:modOf(i),kind:s.kind})});for(const x of['kini','nanti'])if(top.has(x))throw new Error('nama bentrok '+x);
const refs=[],kini=new Set,maju=new Set;list.forEach((s,i)=>bebas(s,(id,o)=>{const t=top.get(id.name),m=modOf(i);refs.push({id,o,m,t});if(!t||t.m===m)return;if(o.tulis)kini.add(id.name);if(t.m>m)(t.kind==='let'?kini:maju).add(id.name)}));for(const k of kini)maju.delete(k);
/* tempat penulisan singkat {x}, yang harus menjadi {x:kini.x} */
const ringkas=new Set,cari=n=>{if(n.type==='Property'&&n.shorthand)ringkas.add(n.key.start);for(const[,c]of anak(n))cari(c)};list.forEach(cari);
/* perubahan teks */
const ed=[],imp=MOD.map(()=>new Map),butuh=(m,f,n)=>{(imp[m].get(f)??imp[m].set(f,new Set).get(f)).add(n)};
for(const{id,o,m,t}of refs){const n=id.name;let to=null;if(!t){if(n==='T')butuh(m,'three','*');continue}if(kini.has(n)){to='kini.'+n;butuh(m,'inti/kini','kini')}else if(t.m>m){to='nanti.'+n;butuh(m,'inti/kini','nanti')}else if(t.m<m)butuh(m,MOD[t.m][0],n);
 if(to){ed.push([id.start,id.end,ringkas.has(id.start)?n+':'+to:to])}}
/* TypeScript menuntut jumlah isian yang pas. Isian yang kadang tidak diberikan ditandai ?, dihitung dari semua pemanggilan */
const kurang=new Map;{const lihat=n=>{if(n.type==='CallExpression'&&n.callee.type==='Identifier'&&top.has(n.callee.name)){const i=n.arguments.findIndex(a=>a.type==='SpreadElement'),k=i<0?n.arguments.length:99;kurang.set(n.callee.name,Math.min(kurang.get(n.callee.name)??99,k))}for(const[,c]of anak(n))lihat(c)};list.forEach(lihat);
 for(const s of list)if(s.type==='VariableDeclaration')for(const d of s.declarations)if(d.init?.type==='ArrowFunctionExpression'&&d.id.type==='Identifier'){const ps=d.init.params.items??d.init.params,k=kurang.get(d.id.name)??99;for(let i=ps.length;i-->k;){const p=ps[i];if(p.type==='AssignmentPattern')continue;if(p.type!=='Identifier')break;const kur=js.slice(d.init.start,ps[0].start).includes('(');ed.push([p.end,p.end,kur?'?':'?)']);if(!kur)ed.push([p.start,p.start,'('])}}}
/* tipe yang tidak bisa ditebak sendiri oleh TypeScript, dari alat/tipe.json */
const JENIS=JSON.parse(fs.readFileSync('alat/tipe.json','utf8'));{const sisa=new Set(Object.keys(JENIS));for(const s of list)if(s.type==='VariableDeclaration')for(const d of s.declarations){const n=d.id.name;if(n in JENIS){sisa.delete(n);if(!kini.has(n))ed.push([d.id.end,d.id.end,':'+JENIS[n]])}}if(sisa.size)console.log('tipe tidak terpakai:',[...sisa].join(' '))}
/* deklarasi yang pindah ke kini */
const pecahDek=(s,m)=>{if(s.type!=='VariableDeclaration'||!namesOf(s).some(n=>kini.has(n)))return false;for(const[i,d]of s.declarations.entries()){if(d.id.type!=='Identifier')throw new Error('pola pada '+namesOf(s));const k=kini.has(d.id.name),a=i?s.declarations[i-1].end:s.start;/* teks di antara dua deklarasi: koma dan komentar */const gap=i?js.slice(a,d.start).replace(',',''):'';if(k)butuh(m,'inti/kini','kini');ed.push([a,d.id.end,(i?';'+gap:'')+(k?(d.init?'kini.'+d.id.name:`kini.${d.id.name}=undefined`):s.kind+' '+d.id.name)])}return true};
const out=MOD.map(()=>[]);
list.forEach((s,i)=>pecahDek(s,modOf(i)));ed.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);for(let i=1;i<ed.length;i++)if(ed[i][0]<ed[i-1][1])throw new Error('perubahan bertumpuk di '+js.slice(ed[i][0]-30,ed[i][1]+30));
let e=0;const potong=(a,b)=>{let r='',p=a;while(e<ed.length&&ed[e][0]<a)e++;while(e<ed.length&&ed[e][1]<=b){r+=js.slice(p,ed[e][0])+ed[e][2];p=ed[e][1];e++}return r+js.slice(p,b)};
list.forEach((s,i)=>{const m=modOf(i),a=i?list[i-1].end:js.indexOf('{')+1;let gap=js.slice(a,s.start).replace(/^;/,'');/* komentar di ujung baris tetap milik baris itu */const nl=gap.indexOf('\n');if(i&&nl>0&&/\/\*[\s\S]*\*\//.test(gap.slice(0,nl))){out[modOf(i-1)].push(gap.slice(0,nl));gap=gap.slice(nl)}if(/if\(!T\)/.test(gap))gap=gap.replace(/if\(!T\)[\s\S]*?else\s*\{/,'');
 out[m].push(gap+potong(s.start,s.end));const v=namesOf(s),x=v.filter(n=>maju.has(n));if(x.length){butuh(m,'inti/kini','nanti');out[m].push('\n'+x.map(n=>`nanti.${n}=${n};`).join('')+'\n')}});
/* nama yang diekspor: yang dipakai modul lain, juga lewat nanti */
const eks=MOD.map(()=>new Set);imp.forEach(I=>{for(const[f,S]of I){const m=MOD.findIndex(x=>x[0]===f);if(m>=0)for(const n of S)eks[m].add(n)}});for(const n of maju)eks[top.get(n).m].add(n);
const root=path.resolve('src'),rel=(a,b)=>{let r=path.posix.relative(path.posix.dirname(a),b);return r[0]==='.'?r:'./'+r},opt={parser:'typescript',printWidth:140,singleQuote:true,trailingComma:'none',arrowParens:'avoid',objectWrap:'collapse'};
const tulis=async(f,t,o=opt)=>{const p=path.join(root,f);fs.mkdirSync(path.dirname(p),{recursive:true});let r;try{r=await prettier.format(t,o)}catch(x){fs.writeFileSync(p,t);throw new Error(f+': '+x.message.slice(0,600))}fs.writeFileSync(p,r);return r.split('\n').length};
const BEBAS=new Set(fs.existsSync('alat/bebas.json')?JSON.parse(fs.readFileSync('alat/bebas.json','utf8')):[]);const sum=[];for(const[m,[f,,d]]of MOD.entries()){const I=[...imp[m]].sort((a,b)=>MOD.findIndex(x=>x[0]===a[0])-MOD.findIndex(x=>x[0]===b[0])).map(([g,S])=>g==='three'?"import * as T from 'three';":`import {${[...S].sort().join(',')}} from '${rel(f,g)}';`).join('\n');
 let isi=out[m].join('').replace(/\/\* ===== DATA: semua nama[^*]*\*\//,'').trim();const x=[...eks[m]].filter(n=>!kini.has(n)).sort();
 sum.push([f,await tulis(f+'.ts',`${BEBAS.has(f)?'// @ts-nocheck\n':''}/* ${d} */\n${I}\n\n${isi}\n${x.length?`\nexport {${x.join(',')}};\n`:''}`)])}
const byM=S=>MOD.map(([f],m)=>[f,m,[...S].filter(n=>top.get(n).m===m).sort()]).filter(a=>a[2].length);
await tulis('inti/kini.ts',`/* Penghubung antar modul, supaya tidak ada modul yang saling mengimpor berputar.
 kini = keadaan yang berubah-ubah dan dipakai banyak modul. Nilai awalnya diisi oleh modul pemiliknya.
 nanti = fungsi dari modul yang dimuat belakangan. Diisi begitu modulnya dimuat, jadi hanya boleh dipanggil saat permainan sudah berjalan. */
export const kini={${byM(kini).map(([f,,l])=>`\n/* ${f} */\n`+l.map(n=>`${n}:undefined as any`).join(',')).join(',')}};
export const nanti={${byM(maju).map(([f,,l])=>`\n/* ${f} */\n`+l.map(n=>`${n}:undefined as any`).join(',')).join(',')}};\n`,{...opt,objectWrap:'preserve'});
await tulis('main.ts',`/* Urutan ini penting: tiap modul hanya mengimpor modul di atasnya. */\nimport './gaya.css';\n${MOD.map(([f])=>`import './${f}';`).join('\n')}\n`);
/* gaya dan markup */
const css=/<style>\n?([\s\S]*?)<\/style>/.exec(h)[1];await tulis('gaya.css',css,{parser:'css',printWidth:140});
let html=h.replace(/<style>[\s\S]*?<\/style>\n?/,'').replace(/<script src="[^"]*three[^"]*"><\/script>\n?/,'');html=html.slice(0,html.lastIndexOf('<script>'))+'<script type="module" src="/src/main.ts"></script>\n</body>\n</html>\n';fs.writeFileSync('index.html',html);
console.log('modul',MOD.length,'| kini',kini.size,'| nanti',maju.size,'| baris',sum.reduce((a,s)=>a+s[1],0));console.log(sum.map(s=>s.join(' ')).join(', '));
