/* Layar mulai mode Bertahan Malam, hasil akhirnya, dan catatan skor di browser ini. */
import { kini, nanti } from '../inti/kini';
import { $ } from '../inti/dasar';
import { U } from '../data/unit';
import { MLM } from '../data/malam';
import { MAPS } from '../peta/peta';
import { NET, S, TC, guest, mates, purse } from '../inti/kerajaan';
import { ICON } from '../gambar/adegan';
import { sfx } from '../suara/bunyi';
import { JURUS } from '../main/regu';
import { listing } from '../tempur/hp';
import { K } from './masukan';
import { lasts } from './panel';
import { cap, keepSave, lastMap, leaveHome, mem, okMap, rowBot, seats, toHome, view } from './lobi';
import { peringkat } from '../main/malam';
import { BOT } from '../inti/kerajaan';

const HERO = ['knight', 'hunter', 'sage', 'healer'],
  SIFAT = {
    knight: 'Tahan banting, cocok untuk pemula',
    hunter: 'Menyerang dari jauh',
    sage: 'Sihir untuk banyak musuh',
    healer: 'Memulihkan pasukan'
  };
let hero = 'knight';
/* skor: [malam yang terlewati, monster yang kalah, detik, hero, menang, tanggal] */
const skor = (): any[] => (Array.isArray(mem.get('skor')) ? mem.get('skor') : []),
  urut = (a, b) => b[0] - a[0] || b[1] - a[1];
const skorH = (l, baru?) =>
  l.length
    ? `<h3>Skor terbaikmu</h3><ol class="sk0">${l
        .slice(0, 5)
        .map(
          a =>
            `<li${baru && a[5] === baru[5] ? ' class="on"' : ''}><img src="${ICON[a[3]] || ''}" alt=""><b>${a[0]} malam</b><span>${a[1]} monster${a[4] ? ', menang' : ''}</span><em>${lasts(Math.round(a[2] / 60) * 60)}</em></li>`
        )
        .join('')}</ol>`
    : '';
const paint = () => {
  $('hm-l').innerHTML = HERO.map(
    t =>
      `<button role="radio" aria-checked="${t === hero}" data-t="${t}"><img src="${ICON[t]}" alt=""><b>${U[t].n}</b><span>${SIFAT[t]}</span></button>`
  ).join('');
  $('hm-d').innerHTML =
    `<b>${JURUS[hero].n}.</b> ${JURUS[hero].d}. Tiga hero lain ditawan monster dan bisa kamu selamatkan. Main bersama teman, tiap pemain punya tiga hero sendiri untuk dicari.`;
  $('hm-s').innerHTML = skorH(skor());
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
let peta = 'raya',
  banyak = 12;
$('hm-m').onchange = e => {
  peta = e.target.value;
  banyak = cap(peta);
  mem.set('peta', peta);
  paint();
};
$('hm-n').onchange = e => {
  banyak = +e.target.value;
  mem.set('banyakM', banyak);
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
  peta = lastMap();
  banyak = Math.min(cap(peta), +mem.get('banyakM') || 12);
  view('malam');
  paint();
};
$('hm-back').onclick = () => view('start');
const mulai = () => {
  /* semuanya mulai sendiri. Tingkat botnya campuran, jadi ada yang tumbang lebih dulu */
  const rows = Array.from({ length: banyak }, (_, i) => ({ l: i ? 1 + (i % 3) : 0, id: '', name: '', col: i % TC.length, team: 0, w: 0 })),
    at = seats(rows, cap(peta));
  leaveHome();
  nanti.load(null, {
    map: peta,
    slot: at[0],
    bots: rows.slice(1).map((r, i) => rowBot({ ...r, name: `Bot ${BOT[r.l].n} ${i + 2}` }, at[i + 1])),
    me: [0, 0, mem.get('name') || 'Kamu'],
    mode: 'malam',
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
let ulang = false;
const hasilMalam = menang => {
  const m = kini.mlm;
  if (!m || kini.demo) return;
  const lewat = m.f === 'm' ? m.n - 1 : m.n,
    a = [lewat, S.kl, Math.round(S.time), m.hero, m.menang ? 1 : 0, Date.now()],
    l = skor();
  l.push(a);
  l.sort(urut);
  mem.set('skor', l.slice(0, 10));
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
  $('e-s').innerHTML = pulauH() + skorH(skor(), a);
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
  $('e-s').hidden = true;
  $('e-s').innerHTML = '';
});
$('e-stay').addEventListener('click', () => {
  if (!ulang) return;
  ulang = false;
  toHome();
  view('malam');
  paint();
});
export { hasilMalam, skor };
