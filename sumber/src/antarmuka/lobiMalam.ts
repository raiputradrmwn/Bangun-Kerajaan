/* Layar mulai mode Bertahan Malam, hasil akhirnya, dan catatan skor di browser ini. */
import { kini, nanti } from '../inti/kini';
import { $ } from '../inti/dasar';
import { U } from '../data/unit';
import { MLM, SULIT, acak } from '../data/malam';
import { MAPS, petaBaru, siapPeta } from '../peta/peta';
import { warm } from './petaMini';
import { NET, S, TC, guest, mates, purse } from '../inti/kerajaan';
import { ICON } from '../gambar/adegan';
import { sfx } from '../suara/bunyi';
import { JURUS } from '../main/regu';
import { listing } from '../tempur/hp';
import { K } from './masukan';
import { lasts } from './panel';
import { cap, keepSave, lastMap, leaveHome, mem, okMap, rowBot, seats, sulitH, toHome, view } from './lobi';
import { peringkat } from '../main/malam';
import { BOT } from '../inti/kerajaan';

const HERO = ['knight', 'hunter', 'sage', 'healer'],
  SIFAT = {
    knight: 'Tahan banting, cocok untuk pemula',
    hunter: 'Menyerang dari jauh',
    sage: 'Sihir untuk banyak musuh',
    healer: 'Memulihkan pasukan'
  };
let hero = 'knight',
  sulit = 2,
  mingguan = false;
/* nomor minggu ISO, misalnya 202652. Minggu berganti hari Senin, dan dipakai sebagai angka acak tantangannya */
const nomorMinggu = (t = Date.now()) => {
  const d = new Date(t);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const awal = new Date(d.getFullYear(), 0, 4, 12);
  return d.getFullYear() * 100 + 1 + Math.round(((+d - +awal) / 864e5 - 3 + ((awal.getDay() + 6) % 7)) / 7);
};
const namaMinggu = n => `Tantangan minggu ke-${n % 100}, ${Math.floor(n / 100)}`;
/* skor tantangan disimpan per minggu, dan hanya minggu yang terbaru */
const skorMinggu = (n = nomorMinggu()): any[] => {
  const o = mem.get('minggu');
  return o?.n === n && Array.isArray(o.l) ? o.l : [];
};
/* skor: [malam yang terlewati, monster yang kalah, detik, hero, menang, tanggal, tingkat kesulitan] */
const skor = (): any[] => (Array.isArray(mem.get('skor')) ? mem.get('skor') : []),
  urut = (a, b) => b[0] - a[0] || b[1] - a[1];
const skorH = (l, baru?, judul = 'Skor terbaikmu') =>
  l.length
    ? `<h3>${judul}</h3><ol class="sk0">${l
        .slice(0, 5)
        .map(
          a =>
            `<li${baru && a[5] === baru[5] ? ' class="on"' : ''}><img src="${ICON[a[3]] || ''}" alt=""><b>${a[0]} malam</b><span>${a[1]} monster${a[4] ? ', menang' : ''}${SULIT[a[6]] && a[6] !== 2 ? `, ${SULIT[a[6]].n.toLowerCase()}` : ''}</span><em>${lasts(Math.round(a[2] / 60) * 60)}</em></li>`
        )
        .join('')}</ol>`
    : '';
const paint = () => {
  $('hm-l').innerHTML = HERO.map(
    t =>
      `<button role="radio" aria-checked="${t === hero}" data-t="${t}"><img src="${ICON[t]}" alt=""><b>${U[t].n}</b><span>${SIFAT[t]}</span></button>`
  ).join('');
  $('hm-d').innerHTML = `<b>${JURUS[hero].n}.</b> ${JURUS[hero].d}. Tujuh hero lain ditawan monster dan bisa kamu selamatkan.`;
  const mg = nomorMinggu();
  for (const b of $('hm-g').children) b.setAttribute('aria-pressed', String(!!+b.dataset.g === mingguan));
  $('hm-t').textContent = mingguan
    ? 'Semua orang mendapat pulau, lawan, dan urutan monster yang sama sampai hari Minggu. Tingkatnya Normal dengan 12 kerajaan. Bandingkan skormu dengan teman.'
    : '';
  $('hm-t').hidden = !mingguan;
  $('hm-k').innerHTML = sulitH(sulit);
  $('hm-k').hidden = $('hm-o').hidden = mingguan;
  $('hm-s').innerHTML = mingguan ? skorH(skorMinggu(mg), 0, namaMinggu(mg)) : skorH(skor());
  const n = cap(peta);
  banyak = Math.min(banyak, n);
  $('hm-m').innerHTML = Object.keys(MAPS)
    .filter(okMap)
    .map(k => `<option value="${k}"${k === peta ? ' selected' : ''}>${MAPS[k].n}</option>`)
    .join('');
  $('hm-n').innerHTML = [1, 2, 4, 6, 8, 12]
    .filter(k => k < n)
    .concat(n)
    .map(k => `<option value="${k}"${k === banyak ? ' selected' : ''}>${k === 1 ? 'Hanya kamu' : `${k}, kamu dan ${k - 1} bot`}</option>`)
    .join('');
};
/* peta dan banyaknya kerajaan. Bawaannya semua titik mulai di peta itu terisi */
/* petanya sudah disusun selagi pemain memilih hero, jadi tombol Mulai tidak lama. Tantangan mingguan memakai susunan minggu itu */
const siap = () => {
  if (mingguan) siapPeta('benua', nomorMinggu());
  else petaBaru(peta);
  warm(mingguan ? 'benua' : peta);
};
let peta = 'benua',
  banyak = 12;
$('hm-m').onchange = e => {
  peta = e.target.value;
  banyak = cap(peta);
  mem.set('peta2', peta);
  siap();
  paint();
};
$('hm-n').onchange = e => {
  banyak = +e.target.value;
  mem.set('banyakM', banyak);
};
$('hm-g').onclick = e => {
  const v = e.target.closest('[data-g]')?.dataset.g;
  if (!v) return;
  mingguan = v === '1';
  siap();
  paint();
};
$('hm-k').onclick = e => {
  const v = e.target.closest('[data-k]')?.dataset.k;
  if (!v) return;
  sulit = +v;
  mem.set('sulit', sulit);
  paint();
  $('hm-k').querySelector(`[data-k="${v}"]`)?.focus();
};
$('hm-l').onclick = e => {
  const t = e.target.closest('[data-t]')?.dataset.t;
  if (!t) return;
  hero = t;
  mem.set('heroM', t);
  paint();
  $('hm-l').querySelector(`[data-t="${t}"]`)?.focus();
};
$('h-malam-b').onclick = () => {
  const t = mem.get('heroM');
  if (HERO.includes(t)) hero = t;
  if (SULIT[mem.get('sulit')]) sulit = +mem.get('sulit');
  peta = lastMap();
  banyak = Math.min(cap(peta), +mem.get('banyakM') || 12);
  view('malam');
  siap();
  paint();
};
$('hm-back').onclick = () => view('start');
const mulai = () => {
  /* semuanya mulai sendiri. Tingkat botnya campuran, jadi ada yang tumbang lebih dulu */
  const mg = mingguan ? nomorMinggu() : 0,
    map = mg ? 'benua' : peta,
    n = mg ? cap('benua') : banyak,
    rows = Array.from({ length: n }, (_, i) => ({ l: i ? 1 + (i % 3) : 0, id: '', name: '', col: i % TC.length, team: 0, w: 0 })),
    /* tantangan mingguan: titik mulainya juga dari angka minggu itu, jadi sama untuk semua orang */ at = seats(
      rows,
      cap(map),
      mg ? acak(mg) : Math.random
    );
  leaveHome();
  nanti.load(null, {
    map,
    slot: at[0],
    bots: rows.slice(1).map((r, i) => rowBot({ ...r, name: `Bot ${BOT[r.l].n} ${i + 2}` }, at[i + 1])),
    me: [0, 0, mem.get('name') || 'Kamu'],
    mode: 'malam',
    sl: mg ? 2 : sulit,
    mg,
    sd: mg || undefined,
    hero
  });
};
$('hm-go').onclick = () => {
  const b = $('hm-go');
  b.disabled = true;
  b.textContent = 'Menyiapkan pulau...';
  setTimeout(() => {
    try {
      mulai();
    } finally {
      b.disabled = false;
      b.textContent = 'Mulai';
    }
  }, 50);
};

/* peringkat kerajaan di pulau ini: yang masih berdiri di atas, lalu yang paling lama bertahan */
const pulauH = () => {
  const l = peringkat();
  return l.length < 2
    ? ''
    : `<h3>Peringkat pulau</h3><ol class="sk0 pulau">${l
        .map(
          ([f, n, k, on], i) =>
            `<li${f ? '' : ' class="on"'} style="--c:${TC[purse(f).col][1]}"><em>${i + 1}</em><i></i><b>${f ? purse(f).name : 'Kamu'}</b><span>${on ? (f && mates(0, f) ? 'sekutumu' : 'bertahan') : `tumbang malam ke-${n + 1}`}</span><em>${k} monster</em></li>`
        )
        .join('')}</ol>`;
};
/* menang = malam ke-10 terlewati (m.menang 1, m.jr = juaranya) atau semua lawan tumbang (2). Selain itu Balai terakhir hancur. Setelah menang boleh lanjut tanpa akhir */
let ulang = false,
  hasil = '';
const hasilMalam = menang => {
  const m = kini.mlm;
  if (!m || kini.demo) return;
  const lewat = m.f === 'm' ? m.n - 1 : m.n,
    a = [lewat, S.kl, Math.round(S.time), m.hero, m.menang ? 1 : 0, Date.now(), m.sl],
    l = m.mg ? skorMinggu(m.mg) : skor();
  l.push(a);
  l.sort(urut);
  /* yang selesai setelah minggunya berganti tidak menimpa skor minggu yang baru */
  if (!m.mg) mem.set('skor', l.slice(0, 10));
  else if (!(mem.get('minggu')?.n > m.mg)) mem.set('minggu', { n: m.mg, l: l.slice(0, 10) });
  sfx(menang ? 'win' : 'lose');
  for (const d of document.querySelectorAll<HTMLDialogElement>('dialog[open]')) d.close();
  const jr: number[] = m.jr || [0],
    lama = lasts(Math.round(S.end || S.time)),
    juara = jr.includes(0),
    tim = jr.length > 1,
    namaJ = listing(jr.map(f => purse(f).name));
  $('e-h').textContent = !menang
    ? 'Balai Utama hancur'
    : m.menang === 2
      ? tim
        ? 'Aliansimu menang'
        : 'Kamu menang'
      : juara && kini.bots.length
        ? tim
          ? 'Aliansimu juara'
          : 'Kamu juara'
        : `Kamu bertahan ${MLM.tamat} malam`;
  $('e-p').textContent = menang
    ? `${
        m.menang === 2
          ? 'Semua kerajaan lain sudah tumbang.'
          : juara || !kini.bots.length
            ? `Malam ke-${MLM.tamat} terlewati${kini.bots.length ? ` dan ${tim ? 'aliansimu' : 'kamu'} mengalahkan monster paling banyak` : ''}.`
            : `Juaranya ${tim ? 'aliansi ' : ''}${namaJ}, karena mengalahkan monster paling banyak.`
      } Kamu mengalahkan ${S.kl} monster dalam ${lama}. Kamu bisa lanjut tanpa akhir untuk skor yang lebih tinggi.`
    : `Kamu melewati ${lewat} malam dan mengalahkan ${S.kl} monster dalam ${lama}.${NET.role === 'host' ? ' Biarkan halaman ini terbuka supaya temanmu bisa lanjut main.' : ''}`;
  $('e-s').innerHTML = pulauH() + (m.mg ? skorH(l, a, namaMinggu(m.mg)) : skorH(l, a));
  hasil = `Bangun Kerajaan, ${m.mg ? namaMinggu(m.mg) : `Bertahan Malam ${SULIT[m.sl].n}`}\n${lewat} malam, ${S.kl} monster, ${lama}${m.menang ? ', menang' : ''}\nHero: ${U[m.hero]?.n || ''}`;
  $('e-copy').hidden = false;
  $('e-copy').textContent = 'Salin hasil';
  $('e-s').hidden = false;
  $('e-stay').hidden = false;
  $('e-stay').textContent = menang ? 'Lanjut tanpa akhir' : NET.role ? 'Tonton dulu' : 'Main lagi';
  ulang = !menang && !NET.role;
  K.clear();
  if (!menang && !guest()) keepSave(true);
  $('end').showModal();
};
nanti.hasilMalam = hasilMalam;
nanti.keep = keepSave;
$('end').addEventListener('close', () => {
  if ($('end').open) return;
  $('e-s').hidden = $('e-copy').hidden = true;
  $('e-s').innerHTML = '';
});
$('e-copy').onclick = async () => {
  let ok = false;
  try {
    await navigator.clipboard.writeText(hasil);
    ok = true;
  } catch (e) {
    /* di halaman tanpa izin papan klip, pakai cara lama */
    const t = document.createElement('textarea');
    t.value = hasil;
    $('end').append(t);
    t.select();
    try {
      ok = document.execCommand('copy');
    } catch (x) {}
    t.remove();
  }
  $('e-copy').textContent = ok ? 'Tersalin' : 'Tidak bisa disalin';
};
$('e-stay').addEventListener('click', () => {
  if (!ulang) return;
  ulang = false;
  toHome();
  view('malam');
  paint();
});
export { hasilMalam, nomorMinggu, skor };
