/* Panel mode Bertahan Malam: daftar pekerja, kartu membangun tanpa memilih pekerja dulu, petunjuk langkah berikutnya, tugas pasukan, jurus besar hero, berkah pagi, dan jam siang malam.
   kosongH dan bangunH = isi panel saat tidak ada yang dipilih. actM = tombol-tombolnya, true kalau tombolnya sudah ditangani */
import { kini, nanti } from '../inti/kini';
import { $, fmt } from '../inti/dasar';
import { B, TW } from '../data/bangunan';
import { U, dec } from '../data/unit';
import { ITEM } from '../data/item';
import { BERKAH, JENIS, KAPAK, MLM, TB, TBH, TEMPA, TL } from '../data/malam';
import { S, guest } from '../inti/kerajaan';
import { ICON } from '../gambar/adegan';
import { mid } from '../peta/jalur';
import { LAIRS } from '../peta/peta';
import { crewCap, popCap, popUsed } from '../main/sumberdaya';
import { hallLv } from '../tempur/hp';
import { halangan, maxed, most, tally, tuan } from '../main/bangunan';
import { guards } from '../main/monster';
import { raiders } from '../main/raid';
import { hurts } from '../main/perintah';
import { PENUH, PR, TUGAS, geser, hitung, kru, muatT, tambang, target } from '../main/pekerjaan';
import { arahT, isiT, pilihBerkah, rencana, tentara } from '../main/malam';
import { JURUS, jurus, siap, tugaskan } from '../main/regu';
import { posTambang, naikMenara, naikTembok, beliKapak, tempa } from '../main/tempa';
import { cancelPlace, startPlace } from '../main/perintah';
import { goTo, select } from './kamera';
import { card, cost } from './kartu';

/* bagian yang terbuka di layar HP: 'k' = pekerja, 'b' = bangun, kosong = ringkas */
let tab = '';
const pasukan = () => kini.units.filter(u => !u.foe && !u.duel && !u.camp && !u.ship && tentara(u) && !u.dead),
  arahDari = (h, x, z) =>
    ['timur', 'tenggara', 'selatan', 'barat daya', 'barat', 'barat laut', 'utara', 'timur laut'][
      Math.round((Math.atan2(z - h.z, x - h.x) / Math.PI) * 4 + 8) % 8
    ];

/* ===== PETUNJUK ===== satu langkah yang paling berguna sekarang: [kalimatnya, tombolnya, tulisan tombolnya] */
const petunjuk = (): any[] => {
  const m = kini.mlm,
    h = kini.blds.find(b => b.type === 'hall' && !b.foe && b.done),
    P = pasukan(),
    n = t => tally(t),
    q = kini.blds.some(b => !b.foe && !b.done && b.type === 'rax');
  if (!h) return ['Balai Utama belum ada. Bangun satu di dekat tambang.', 'b:hall', 'Bangun Balai'];
  if (m.f === 'm')
    return S.api === 0
      ? ['Api Balai padam karena kayu kurang. Pasukanmu 20% lebih lemah sampai pagi.']
      : ['Pekerja berlindung sampai pagi. Pasukan yang menganggur menjaga kota sendiri.'];
  const bayar = MLM.api(m.n + 1);
  if (!n('rax')) return ['Bangun Barak. Tiap malam 4 Penjaga gratis keluar dari situ.', 'b:rax', 'Bangun Barak'];
  if (q) return ['Tukang bangun sedang mengerjakan Barak. Yang lain menambang dan menebang.'];
  if (S.wood < bayar) return [`Simpan ${bayar} kayu untuk Api Balai malam ini.`];
  if (popUsed() >= popCap() - 1) return ['Populasi penuh. Bangun Rumah supaya bisa menambah pasukan.', 'b:house', 'Bangun Rumah'];
  if (P.length < 4 + m.n * 2) return ['Tambah pasukan di Barak sebelum malam.', 'ke:rax', 'Ke Barak'];
  if (!n('sawah'))
    return ['Bangun Sawah di dalam kota. Makanannya memulihkan pasukan yang terluka di mana pun.', 'b:sawah', 'Bangun Sawah'];
  if (!n('tower')) return ['Bangun Menara Jaga di sisi datangnya monster.', 'b:tower', 'Bangun Menara'];
  const t = tambang(0),
    sisa = t.reduce((a, x) => a + x.gold, 0);
  if (sisa < 5000 && !kini.blds.some(b => b.type === 'pos' && !b.foe && !b.done))
    return [`Emas di tambangmu tinggal ${fmt(sisa)}. Buka tambang lain dengan Pos Tambang.`, 'cari', 'Cari tambang'];
  if (hallLv(0) === 1 && m.n >= 2) return ['Naikkan Balai ke level 2 untuk pasukan dan menara yang lebih kuat.', 'ke:hall', 'Ke Balai'];
  if (!tambang(0, 'coal').length && m.n >= 2 && !n('pos'))
    return ['Batu bara ada di tambang hitam. Pakai untuk menempa item dan menguatkan menara.', 'cari:coal', 'Cari batu bara'];
  const w = tawananku();
  if (w)
    return [`${U[w[0]].n} ditawan di ${arahDari(h, w[1], w[2])}, dijaga ${U[LAIRS[w[3]][0]].n}. Kalahkan penjaganya.`, 'tawan', 'Lihat'];
  if (hallLv(0) === 2 && m.n >= 5) return ['Naikkan Balai ke level 3 sebelum boss malam ke-10.', 'ke:hall', 'Ke Balai'];
  return ['Kuatkan pertahanan: Tembok, Obor, jebakan, dan naikkan level menara.'];
};

/* ===== PANEL SAAT TIDAK ADA YANG DIPILIH ===== */
const langkah = (a, v, d, no?) => `<button data-a="${a}" class="st1" aria-label="${d}" title="${d}"${no ? ' disabled' : ''}>${v}</button>`;
/* hero yang dicari pemain ini, kalau sudah bebas semua baru milik temannya */
const tawananku = () => {
  const l = kini.mlm.tw.filter(a => !a[4]);
  return l.find(a => !a[5]) || l[0];
};
const kerjaBlok = () => {
  const l = kru(0),
    T = target(0, l.length),
    c = hitung(l),
    cap = crewCap(),
    n = l.filter(u => !u.task && !u.pin).length,
    P = S.kerja && S.oto === 0;
  return `<div class="kh"><b>Pekerja ${l.length}</b><span class="mau">sampai ${langkah('mau:-1', '−', 'Kurangi jumlah pekerja yang dilatih', S.mau <= 0)}<b>${Math.min(S.mau, cap)}</b>${langkah('mau:1', '+', 'Tambah jumlah pekerja yang dilatih', S.mau >= cap)}</span>${n ? `<button data-a="idle" class="id">${n} menganggur</button>` : ''}<button data-a="oto" aria-pressed="${!P}" title="Pembagian pekerja diatur sendiri mengikuti kebutuhan">Otomatis</button><button data-a="lind" aria-pressed="${!!S.lindung}" title="Saat malam pekerja masuk ke Balai, Rumah, dan Pos Tambang">Berlindung</button></div><div class="kt">${PR.map(
    k => {
      const o = TUGAS[k],
        kosong = (k === 'c' && !tambang(0, 'coal').length) || (k === 's' && !tally('sawah')) || (k === 'g' && !tambang(0).length);
      return `<div class="ko${kosong ? ' off' : ''}" title="${o.n}: ${o.s}"><button data-a="lihat:${k}" aria-label="Lihat ${o.n}"><img src="${ICON[o.i]}" alt=""><b>${c[k]}${c[k] !== T[k] ? `<i>/${T[k]}</i>` : ''}</b></button><span>${{ g: 'Emas', w: 'Kayu', s: 'Sawah', c: 'Batu bara', b: 'Tukang' }[k]}</span><div>${langkah('geser:' + k + '-', '−', 'Kurangi ' + o.n, !T[k])}${langkah('geser:' + k + '+', '+', 'Tambah ' + o.n, kosong || T[k] >= Math.min(l.length, muatT(0, k)))}</div></div>`;
    }
  ).join('')}</div>`;
};
const TAK = ['Semua jaga', 'Separuh keliling', 'Semua keliling'];
const pasukanBlok = () => {
  const P = pasukan();
  if (!P.length) return '';
  return `<div class="kp"><b>Pasukan ${P.length}</b><span class="sg" role="group" aria-label="Tugas pasukan">${TAK.map(
    (n, i) =>
      `<button data-a="tak:${i}" aria-pressed="${(S.tak ?? 0) === i}" title="${['Semua pasukan menjaga kota', 'Hero dan separuh pasukan berburu monster dan mengambil peti di siang hari, sisanya menjaga kota', 'Semua pasukan berburu di siang hari dan pulang sebelum malam'][i]}">${n}</button>`
  ).join('')}</span></div>`;
};
const kosongH = wd => {
  const [t, a, n] = petunjuk(),
    r = hurts().length,
    tip = `<div class="kb"><p>${t}</p>${a ? `<button class="id" data-a="${a}">${n}</button>` : ''}${r ? `<button data-a="fixall" title="Semua pekerja memperbaiki, lalu kembali ke tugasnya">Perbaiki semua <span id="fm"></span></button>` : ''}</div>`;
  if (wd) return `<div class="kr">${kerjaBlok()}${pasukanBlok()}${tip}</div>`;
  const l = kru(0),
    g = l.filter(u => !u.task && !u.pin).length;
  return `<div class="kr">${tip}${tab === 'k' ? kerjaBlok() + pasukanBlok() : ''}<div class="kx"><button data-a="tab:k" aria-pressed="${tab === 'k'}">Pekerja ${l.length}${g ? `<i>${g}</i>` : ''}</button><button data-a="tab:b" aria-pressed="${tab === 'b'}">Bangun</button></div></div>`;
};
const DAFTAR = ['house', 'rax', 'sawah', 'tower', 'wall', 'gate', 'pos', 'mill', 'smith', 'multi', 'obor', 'duri', 'hall'];
const SINGKAT = {
  mill: 'Gudang',
  smith: 'Pandai',
  multi: 'Serbaguna',
  tower: 'Menara',
  pos: 'Pos',
  duri: 'Jebakan',
  hall: 'Balai',
  wall: 'Tembok'
};
const bangunH = wd => {
  if (!wd && tab !== 'b' && !kini.sel.some(u => u.type === 'worker')) return '';
  return (
    DAFTAR.map((t, i) => {
      const m = most(t),
        n = m && `${tally(t)} dari ${m}`;
      return card(
        'b:' + t,
        t,
        { ...B[t], sn: SINGKAT[t], d: `${B[t].d}.${m ? ' Sudah ada ' + n + '.' : ''}` },
        n || B[t].fx,
        i,
        kini.place?.t === t,
        maxed(t)
      );
    }).join('') +
    card(
      'lahan',
      'oak',
      {
        n: 'Buka lahan',
        sn: 'Buka lahan',
        d: 'Pilih satu lingkaran hutan. Tiga pekerja menebang semua pohon di dalamnya sampai bersih, lalu kembali ke tugasnya. Kayunya sedikit, tapi lebih cepat dari menebang biasa'
      },
      'tebang satu area',
      -1,
      kini.place?.t === 'lahan'
    )
  );
};
/* tugas untuk pekerja yang dipilih */
const kruH = us => {
  const l = us.filter(u => u.type === 'worker');
  return l.length
    ? PR.filter(k => k !== 'b' && (k !== 'c' || tambang(0, 'coal').length) && (k !== 's' || tally('sawah')))
        .map(
          k =>
            `<button class="ld" data-a="beri2:${k}" aria-pressed="${l.every(u => u.pr === k && u.pin !== 2)}" title="${TUGAS[k].n}: ${TUGAS[k].s}"><img src="${ICON[TUGAS[k].i]}" alt="">${{ g: 'Emas', w: 'Kayu', s: 'Sawah', c: 'Batu bara' }[k]}</button>`
        )
        .join('')
    : '';
};
const reguH = us => {
  const l = us.filter(tentara);
  return kini.mlm && l.length
    ? [
        ['j', 'Jaga', 'Berkeliling di kota dan mendatangi bangunan yang diserang'],
        ['k', 'Keliling', 'Siang berburu monster, mengambil peti, dan menjelajah, pulang sebelum malam']
      ]
        .map(([k, n, d]) => `<button data-a="regu:${k}" aria-pressed="${l.every(u => u.tg === k)}" title="${d}">${n}</button>`)
        .join('')
    : '';
};
/* tambang yang dipilih */
const tambangM = m => {
  const bara = m.kind === 'coal',
    n = bara ? 'batu bara' : 'emas',
    t = tuan(m),
    p = kini.blds.find(b => b.type === 'pos' && !b.duel && nanti.gapTo(m, b.i, b.j, b.s) <= 4),
    g = guards(m),
    k = kini.units.filter(u => !u.foe && u.task?.t === 'gold' && u.task.mine === m).length;
  let s,
    r = '';
  if (m.gold <= 0) s = 'Isinya sudah habis.';
  else if (t === 0 || (p && !p.foe))
    s = p && !p.done ? 'Pos Tambang sedang dibangun di sini.' : `${k} pekerja di sini. Paling banyak ${PENUH}.`;
  else if (g) s = `Dijaga ${g}. Kalahkan dulu, lalu bangun Pos Tambang.`;
  else {
    s = halangan(m) || `Bangun Pos Tambang supaya pekerja bisa menyetor di sini dan berlindung saat malam.`;
    if (!halangan(m)) r = `<button class="ld id" data-a="pos">Bangun Pos di sini ${cost(B.pos)}</button>`;
  }
  return `<img src="${ICON[bara ? 'mineC' : 'mine']}" alt=""><div><h2>Tambang ${n}</h2><p>Sisa ${fmt(m.gold)} ${n}. ${s}</p>${r ? `<div class="row">${r}</div>` : ''}</div>`;
};
/* kartu tambahan di Pandai Besi, dan kenaikan level menara */
const smithH = () => {
  const hl = hallLv(),
    lk = o => (o.lv > hl ? 'Balai level ' + o.lv : ''),
    n = (S.tb || 1) + 1,
    o = TB[n],
    l = [];
  if (o)
    l.push(
      card(
        'tb',
        'wall',
        {
          g: o[0],
          w: o[1],
          c: o[2],
          bd: n,
          n: 'Tembok ' + n,
          d: `HP semua Tembok dan Gerbang menjadi ${dec(TBH[n])} kali HP awal, termasuk yang sudah berdiri`
        },
        o[3] > hl ? 'Balai level ' + o[3] : `HP x${dec(TBH[n])}`,
        2,
        0,
        o[3] > hl
      )
    );
  if (!S.kapak)
    l.push(
      card(
        'kapak',
        'mill',
        { g: KAPAK.g, c: KAPAK.c, n: 'Kapak Baja', d: 'Menebang 40% lebih cepat, dan membuka lahan dua kali lebih cepat' },
        lk(KAPAK) || 'tebang +40%',
        3,
        0,
        KAPAK.lv > hl
      )
    );
  Object.keys(TEMPA)
    .filter(t => ITEM[t])
    .forEach((t, i) =>
      l.push(
        card(
          'tempa:' + t,
          t,
          { g: TEMPA[t].g, c: TEMPA[t].c, n: ITEM[t].n, d: `${ITEM[t].n}: ${nanti.itemT(t)} Langsung dibawa yang paling cocok` },
          lk(TEMPA[t]) || 'tempa item',
          4 + i,
          0,
          TEMPA[t].lv > hl
        )
      )
    );
  return l.join('');
};
const menaraH = b => {
  const n = (b.tl || 1) + 1,
    o = TL[n];
  return o
    ? card(
        'tl',
        b.kind,
        {
          g: o.g,
          w: o.w,
          c: o.c,
          bd: n,
          n: 'Naik level ' + n,
          d: `${TW[b.kind].n} level ${n}: serangan x${dec(o.dmg)}, jarak +${dec(o.rg)} petak`
        },
        o.lv > hallLv() ? 'Balai level ' + o.lv : `serangan x${dec(o.dmg)}`,
        0,
        0,
        o.lv > hallLv()
      )
    : '';
};

/* ===== JAM ===== */
let jm = '';
const jamH = clock => {
  const m = kini.mlm,
    t = Math.max(0, Math.ceil(m.t - S.time)),
    n = raiders(0).length + (m.q?.filter(a => a[2] === 0).length || 0),
    w = m.f === 'm' ? null : m.A && rencana(0),
    k = `${m.f === 'm' ? 'Malam' : 'Siang'} ${m.f === 'm' ? m.n : m.n + 1}`,
    r = m.f === 'm' ? `<b>${n} monster</b>` : w ? `<b>${w.k === 'biasa' ? 'Dari ' + arahT(0) : JENIS[w.k].n + ', ' + arahT(0)}</b>` : '',
    s = [k, t, r].join();
  if (jm === s && $('v-fase').textContent === k) return;
  jm = s;
  $('v-fase').textContent = k;
  $('v-time').textContent = clock(t);
  $('v-raid').innerHTML = r;
  $('v-raid').hidden = !r;
  $('v-raid').classList.toggle('now', m.f === 'm');
  $('clk').classList.toggle('mlm', m.f === 'm');
  $('clk').title = w ? isiT([...w.b, ...w.L]) : '';
};

/* ===== JURUS BESAR ===== tombol bulat di samping gambar hero. Diperbarui tanpa membuat ulang tombolnya */
const jurusH = (l, el) => {
  l.forEach(({ u }, i) => {
    const b = el.children[i];
    let j = b.querySelector('.ju');
    if (!kini.mlm || !u || !JURUS[u.type]) {
      j?.remove();
      return;
    }
    if (!j) {
      j = document.createElement('span');
      j.className = 'ju';
      j.dataset.j = i;
      b.append(j);
    }
    const s = Math.ceil(siap(u)),
      t = s ? String(s) : 'Jurus';
    if (j.textContent !== t) {
      j.textContent = t;
      j.classList.toggle('ok', !s);
      j.title = `${JURUS[u.type].n}: ${JURUS[u.type].d}`;
    }
  });
};
$('heroes').addEventListener(
  'click',
  e => {
    const j = e.target.closest('.ju');
    if (!j) return;
    e.stopPropagation();
    const u = kini.units.filter(u => !u.foe && !u.duel && JURUS[u.type] && !u.dead),
      t = Object.keys(S.roster)[+j.dataset.j],
      h = u.find(u => u.type === t);
    if (!h || siap(h)) return;
    if (guest()) nanti.cmdOut('a', 'jurus', 0, [h]);
    else if (!jurus(h)) nanti.toast(h.type === 'healer' ? 'Belum ada yang terluka di dekatnya.' : 'Belum ada musuh di dekatnya.');
  },
  true
);

/* ===== BERKAH PAGI ===== */
let bk = '',
  lipat = 0;
const paintBerkah = () => {
  const el = $('berkah'),
    p = kini.mlm && !S.out && S.pilih,
    s = p ? p.join() + lipat : '';
  if (s === bk) return;
  if (p && !bk) lipat = 0;
  bk = p ? p.join() + lipat : '';
  el.hidden = !p;
  if (!p) return;
  el.classList.toggle('lipat', !!lipat);
  el.innerHTML = lipat
    ? '<button data-bk="buka">Pilih berkah pagi</button>'
    : `<h2>Pilih satu berkah</h2><div>${p
        .map(k => {
          const o = BERKAH[k],
            n = S.berkah[k] || 0;
          return `<button data-bk="${k}"><img src="${ICON[o.i] || ICON.crown}" alt=""><b>${o.n}</b><span>${o.d}</span>${o.kini ? '' : `<small>Punya ${n} dari ${o.m}</small>`}</button>`;
        })
        .join('')}</div><button class="nt" data-bk="nanti">Nanti saja</button>`;
};
$('berkah').addEventListener('click', e => {
  const k = e.target.closest('[data-bk]')?.dataset.bk;
  if (!k) return;
  if (k === 'nanti' || k === 'buka') lipat = k === 'nanti' ? 1 : 0;
  else if (guest()) {
    nanti.cmdOut('a', 'bk:' + k);
    S.pilih = null;
  } else pilihBerkah(0, k);
  paintBerkah();
  nanti.ui(true);
});

/* ===== TOMBOL ===== */
let nl = 0;
/* yang hanya mengubah layar ini, tidak dikirim ke pembuat room */
const LOKAL = ['tab', 'b', 'lahan', 'lihat', 'cari', 'tawan', 'ke'];
const actM = (k, v, e, a) => {
  if (k === 'tab') tab = tab === v ? '' : v;
  else if (k === 'lahan') kini.place?.t === 'lahan' ? cancelPlace() : startPlace('lahan');
  else if (k === 'lihat') {
    const l = kru(0).filter(u => u.pr === v),
      u = l[nl++ % l.length];
    if (u) {
      select([u]);
      goTo(u.x, u.z);
    }
  } else if (k === 'ke') {
    const l = kini.blds.filter(b => b.type === v && !b.foe && b.done).sort((a, b) => a.q.length - b.q.length)[0];
    if (l) {
      select([l]);
      goTo(...mid(l));
    }
  } else if (k === 'cari') {
    const h = kini.blds.find(b => b.type === 'hall' && !b.foe),
      m =
        h &&
        kini.mines
          .filter(m => m.gold > 0 && (m.kind || 'gold') === (v || 'gold') && !tambang(0, m.kind || 'gold').includes(m))
          .sort(
            (p, q) => Math.hypot(p.i - h.i, p.j - h.j) + (guards(p) ? 12 : 0) - Math.hypot(q.i - h.i, q.j - h.j) - (guards(q) ? 12 : 0)
          )[0];
    if (m) {
      select([m]);
      goTo(...mid(m));
    } else nanti.toast('Tidak ada tambang lain yang masih berisi.');
  } else if (k === 'tawan') {
    const w = tawananku();
    if (w) goTo(w[1], w[2]);
  } else if (
    guest() &&
    !LOKAL.includes(k) &&
    ['mau', 'oto', 'lind', 'geser', 'tak', 'pos', 'tb', 'kapak', 'tempa', 'tl', 'beri2', 'regu', 'jurus', 'bk'].includes(k)
  )
    nanti.cmdOut('a', k === 'pos' ? 'pos:' + e?.n : a, 0, e ? undefined : []);
  else if (k === 'mau') S.mau = Math.max(0, Math.min(crewCap(), Math.min(S.mau, crewCap()) + +v));
  else if (k === 'oto') {
    if (S.oto === 0) S.oto = 1;
    else {
      S.kerja = target(0, kru(0).length);
      S.oto = 0;
    }
  } else if (k === 'lind') S.lindung = S.lindung ? 0 : 1;
  else if (k === 'geser') geser(0, v[0], v[1] === '+' ? 1 : -1);
  else if (k === 'tak') {
    S.tak = +v;
    const l = pasukan().sort((a, b) => +!!U[b.type].hero - +!!U[a.type].hero || +a.id.slice(1) - +b.id.slice(1)),
      n = [0, Math.ceil(l.length / 2), l.length][S.tak];
    tugaskan(l.slice(0, n), 'k');
    tugaskan(l.slice(n), 'j');
  } else if (k === 'pos') {
    const t = v ? kini.mines[v] : e;
    if (t?.k === 'mine') posTambang(t);
  } else if (k === 'tb') naikTembok();
  else if (k === 'kapak') beliKapak();
  else if (k === 'tempa') tempa(e, v);
  else if (k === 'tl') naikMenara(e);
  else if (k === 'regu')
    tugaskan(
      kini.sel.filter(u => u.k === 'unit' && !u.foe),
      v
    );
  else if (k === 'beri2')
    nanti.beriTugas(
      kini.sel.filter(u => u.type === 'worker' && !u.foe),
      v
    );
  else if (k === 'jurus') {
    for (const u of kini.sel) if (JURUS[u.type]) jurus(u);
  } else if (k === 'bk') pilihBerkah(0, v);
  else return false;
  return true;
};
nanti.actM = actM;

export { actM, bangunH, jamH, jurusH, kosongH, kruH, menaraH, paintBerkah, reguH, smithH, tambangM };
