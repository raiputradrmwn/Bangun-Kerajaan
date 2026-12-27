/* Panel mode Bertahan Malam: daftar pekerja, kartu membangun tanpa memilih pekerja dulu, petunjuk langkah berikutnya, tugas pasukan, jurus besar hero, berkah pagi, dan jam siang malam.
   kosongH dan bangunH = isi panel saat tidak ada yang dipilih. actM = tombol-tombolnya, true kalau tombolnya sudah ditangani */
import { asal } from '../data/hero';
import { kini, nanti } from '../inti/kini';
import { $, fmt, tulis } from '../inti/dasar';
import { B, TW } from '../data/bangunan';
import { U, dec } from '../data/unit';
import { ITEM } from '../data/item';
import { BAKAT, BERKAH, BLV, DAGANG, JENIS, KAPAK, MLM, TB, TBH, TEMPA, TL, bakatT } from '../data/malam';
import { NET, S, TC, guest, mates, purse } from '../inti/kerajaan';
import { sfx } from '../suara/bunyi';
import { ICON, wajah, RAPAT, WD } from '../gambar/adegan';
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
import { bakatBaru, pilihBakat } from '../main/hero';
import { TANDA, dagang, hadiahMisi, misiT, tanda } from '../main/siang';
import { SEKUTU, anggota, perintahSekutu, tolakAjak } from '../main/sekutu';
import { JURUS, jurus, siap, tugaskan } from '../main/regu';
import {
  SEMUA,
  aturPos,
  aturRegu,
  caraBagi,
  hero,
  ikut,
  lepasTugas,
  namaPos,
  posBangunan,
  posDi,
  ringkas,
  tempatHero,
  tugasHero
} from '../main/pasukan';
import { posTambang, naikMenara, naikTembok, beliKapak, tempa } from '../main/tempa';
import { cancelPlace, startPlace } from '../main/perintah';
import { goTo, select } from './kamera';
import { KEYS, card, cost } from './kartu';
import { mem } from './lobi';

/* bagian yang terbuka di atas baris tombol: k = pekerja, p = pasukan, b = bangun, d = pedagang, t = tanda. Kosong = tertutup */
let tab = '';
/* menutup bagian yang terbuka: peta kosong ditekan, Esc, atau ada yang dipilih. true kalau tadi ada yang terbuka */
const tutupTab = () => {
  const n = !!tab;
  tab = '';
  return n;
};
nanti.tutupTab = tutupTab;
/* sembunyikan semua tampilan kecuali baris atas */
nanti.lipatPanel = () => {
  const on = $('app').classList.toggle('bersih'),
    t = on ? 'Tampilkan lagi' : 'Sembunyikan tampilan';
  $('b-lipat').setAttribute('aria-pressed', on);
  $('b-lipat').title = t + ' (Spasi)';
  $('b-lipat').setAttribute('aria-label', t);
  tab = '';
};
$('b-lipat').addEventListener('click', () => {
  nanti.lipatPanel();
  nanti.ui(true);
});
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
  if (!n('sawah') && !n('dermaga'))
    return [
      'Bangun Sawah di dalam kota, atau Dermaga di tepi air. Makanannya memulihkan yang terluka di mana pun.',
      'b:sawah',
      'Bangun Sawah'
    ];
  if (m.n === 1 && !S.team && kini.bots.some(b => !b.out) && !m.aj?.some(a => a[0] === 0))
    return ['Semua kerajaan mulai sendiri. Ajak tetangga bersekutu, paling banyak 3 kerajaan.', 'daftar', 'Cari sekutu'];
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
  const lv = hallLv(0);
  if ((lv === 2 && m.n >= 4) || (lv === 3 && m.n >= 6) || (lv === 4 && m.n >= 8))
    return [`Naikkan Balai ke level ${lv + 1} untuk menambah pekerja, Rumah, dan pasukan.`, 'ke:hall', 'Ke Balai'];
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
  return `<div class="kh"><b>Pekerja ${l.length}</b><span class="mau">sampai ${langkah('mau:-1', '−', 'Kurangi jumlah pekerja yang dilatih', S.mau <= 0)}<b>${Math.min(S.mau, cap)}</b>${langkah('mau:1', '+', 'Tambah jumlah pekerja yang dilatih', S.mau >= cap)}</span>${n ? `<button data-a="idle" class="id" title="${n} pekerja menganggur">${n} diam</button>` : ''}<button data-a="oto" aria-pressed="${!P}" title="Pembagian pekerja diatur sendiri mengikuti kebutuhan">Otomatis</button><button data-a="lind" aria-pressed="${!!S.lindung}" title="Saat malam pekerja masuk ke Balai, Rumah, dan Pos Tambang">Berlindung</button></div><div class="kt">${PR.map(
    k => {
      const o = TUGAS[k],
        kosong =
          (k === 'c' && !tambang(0, 'coal').length) ||
          (k === 's' && !tally('sawah') && !tally('dermaga')) ||
          (k === 'g' && !tambang(0).length);
      return `<div class="ko${kosong ? ' off' : ''}" title="${o.n}: ${o.s}"><button data-a="lihat:${k}" aria-label="Lihat ${o.n}"><img src="${ICON[o.i]}" alt=""><b>${c[k]}${c[k] !== T[k] ? `<i>/${T[k]}</i>` : ''}</b></button><span>${{ g: 'Emas', w: 'Kayu', s: 'Makanan', c: 'Batu bara', b: 'Tukang' }[k]}</span><div>${langkah('geser:' + k + '-', '−', 'Kurangi ' + o.n, !T[k])}${langkah('geser:' + k + '+', '+', 'Tambah ' + o.n, kosong || T[k] >= Math.min(l.length, muatT(0, k)))}</div></div>`;
    }
  ).join('')}</div>`;
};
const TAK = ['Semua jaga', 'Separuh keliling', 'Semua keliling'];
const pasukanBlok = () => {
  const P = pasukan();
  if (!P.length) return '<p>Belum ada pasukan. Latih di Barak.</p>';
  const { H } = ringkas(),
    atas = H.length
      ? `<span class="sg" role="group" aria-label="Halaman">${['Hero', 'Semua pasukan'].map((n, i) => `<button data-a="hal:${i}" aria-pressed="${hal === i}">${n}</button>`).join('')}</span>`
      : '';
  if (H.length && !hal) return atas + heroBlok(H);
  return `${atas}<div class="kh"><b>Tugas ${P.length} pasukan</b></div><div><span class="sg" role="group" aria-label="Tugas pasukan">${TAK.map(
    (n, i) =>
      `<button data-a="tak:${i}" aria-pressed="${(S.tak ?? 0) === i}" title="${['Semua pasukan menjaga kota', 'Hero dan separuh pasukan berburu monster dan mengambil peti di siang hari, sisanya menjaga kota', 'Semua pasukan berburu di siang hari dan pulang sebelum malam'][i]}">${n}</button>`
  ).join(
    ''
  )}</span></div><p>${['Semuanya berkeliling di kota dan mendatangi bangunan yang diserang.', 'Hero dan separuh pasukan berburu di siang hari. Sisanya menjaga kota.', 'Semuanya berburu di siang hari dan pulang sebelum malam.'][S.tak ?? 0]}</p>${bagiBlok()}`;
};
const BAGI = [
  ['Bagi otomatis', 'Pasukan dibagi ke semua arah wave menurut banyaknya monster.'],
  ['Sebar rata', 'Pasukan berjaga merata di sekeliling kota.'],
  ['Kumpul', 'Pasukan menunggu di satu tempat pilihanmu.']
];
const jml = n => (n >= SEMUA ? 'Semua' : n),
  /* satu baris: nama, lalu kurang, jumlah, tambah */
  baris = (n, a, isi, x = '') =>
    `<div class="rg"><span>${n}</span><span class="mau">${langkah(a + '-', '−', 'Kurangi ' + n)}<b>${isi}</b>${langkah(a + '+', '+', 'Tambah ' + n)}${x}</span></div>`,
  penuhT = (n, mau) => (mau != null && mau < SEMUA && mau !== n ? `${n}/${mau}` : mau >= SEMUA ? `Semua (${n})` : n);
/* cara membagi pasukan saat wave, regu tiap hero, isi tiap pos, dan sisanya */
const bagiBlok = () => {
  const { P, C } = ringkas(),
    c = S.bg || 0;
  return `<div class="kh"><b>Saat wave datang</b></div><div><span class="sg" role="group" aria-label="Cara membagi pasukan">${BAGI.map(
    ([n, d], i) => `<button data-a="bg:${i}" aria-pressed="${c === i}" title="${d}">${n}</button>`
  ).join('')}</span></div><p>${BAGI[c][1]}</p><div class="rgs">${P.map(({ p, n }) =>
    baris(namaPos(p), 'pj:' + p[0], penuhT(n, p[3]), langkah(`pj:${p[0]}x`, '×', 'Hapus ' + namaPos(p)))
  ).join(
    ''
  )}<div class="rg"><span>Cadangan</span><span class="mau"><b>${C}</b></span></div></div><div class="row"><button data-a="tp:P" aria-pressed="${kini.tdk === 'P'}" title="Tekan tempatnya di peta. Paling banyak 60% pasukan menetap di pos">${kini.tdk === 'P' ? 'Tekan tempatnya di peta' : 'Taruh Pos Jaga'}</button>${c === 2 ? `<button data-a="tp:K" aria-pressed="${kini.tdk === 'K'}">${kini.tdk === 'K' ? 'Tekan tempatnya di peta' : 'Pilih tempat kumpul'}</button>` : ''}</div>`;
};
/* pilihan tugas satu hero, dipakai di tab Pasukan dan di kartunya */
const tugasH = h => {
    const t = tugasHero(h),
      r = S.rgu?.[h.type],
      tb = (v, n, on, d) => `<button data-a="hps:${h.type}.${v}" aria-pressed="${on}" title="${d}">${n}</button>`;
    return `<span class="sg tgs" role="group" aria-label="Tugas ${U[h.type].n}">${tb('j', 'Jaga kota', t === 'j', 'Berjaga di kota dan ikut melawan wave')}${tb('k' + (r?.[2] || 0), 'Keliling', t === 'k', 'Siang berburu monster, mengambil peti, dan menjelajah dengan regunya. Pulang sebelum malam')}${(
      S.pj || []
    )
      .map(p => tb(p[0], namaPos(p), t === p[0], 'Menetap di sini dengan regunya, siang dan malam'))
      .join('')}</span>${
      t === 'k' && r?.[1] === -1
        ? `<span class="sg tgs ar" role="group" aria-label="Arah keliling ${U[h.type].n}">${['Bebas', 'Utara', 'Timur', 'Selatan', 'Barat'].map((n, i) => tb('k' + i, n, (r[2] || 0) === i, i ? 'Hanya keliling di sebelah ' + n.toLowerCase() : 'Daerahnya dibagi otomatis dengan hero lain')).join('')}</span>`
        : ''
    }`;
  },
  diMana = h => {
    const b = kini.blds.find(o => o.type === 'hall' && !o.foe && o.done),
      d = b ? Math.hypot(h.x - b.x, h.z - b.z) : 0;
    return (
      (tugasHero(h) ? '' : 'Menunggu perintahmu, ') +
      (d < 15
        ? 'di kota'
        : `${Math.round(d / 5) * 5} petak di ${ARAHN[Math.round((Math.atan2(h.z - b.z, h.x - b.x) / Math.PI) * 4 + 8) % 8]}`)
    );
  },
  ARAHN = ['timur', 'tenggara', 'selatan', 'barat daya', 'barat', 'barat laut', 'utara', 'timur laut'];
/* tab Pasukan punya dua halaman: hal 0 = hero, 1 = semua pasukan. buka = jenis hero yang pilihannya sedang terbuka */
let hal = 0,
  buka = '';
const tugasN = h => {
  const t = tugasHero(h);
  return t === 'j' ? 'Jaga kota' : t === 'k' ? 'Keliling' : t ? namaPos((S.pj || []).find(p => p[0] === t)) : 'Menunggu';
};
/* satu baris untuk tiap hero: letaknya, jumlah pasukan yang dibawa, dan tugasnya. Pilihan tugas hanya terbuka di hero yang ditekan */
const heroBlok = H =>
  `<div class="hrs">${H.map(
    ({ h, n, mau }) =>
      `<div class="hr"><img src="${wajah(h.type)}" alt=""><span class="nh"><b>${U[h.type].n}</b><small>${diMana(h)}</small></span><span class="mau" title="Pasukan yang dibawa">${langkah(`rg:${h.type}-`, '−', 'Kurangi pasukan yang dibawa ' + U[h.type].n)}<b>${penuhT(n, mau)}</b>${langkah(`rg:${h.type}+`, '+', 'Tambah pasukan yang dibawa ' + U[h.type].n)}</span><button class="tg1" data-a="hbk:${h.type}" aria-expanded="${buka === h.type}" title="Ganti tugas ${U[h.type].n}">${tugasN(h)}</button>${buka === h.type ? tugasH(h) : ''}</div>`
  ).join('')}</div>`;
/* di kartu hero: jumlah pasukan yang dibawa dan tugasnya. Di kartu Barak dan Menara: menjadikannya pos */
const reguHero = h =>
    `<span class="mau rgh">Bawa ${langkah(`rg:${h.type}-`, '−', 'Kurangi pasukan yang dibawa')}<b>${penuhT(ikut(h).length, S.rgu?.[h.type]?.[0])}</b>${langkah(`rg:${h.type}+`, '+', 'Tambah pasukan yang dibawa')}</span>${tugasH(h)}`,
  posH = b => {
    if (!kini.mlm || (b.type !== 'rax' && b.type !== 'tower')) return '';
    const p = posDi(b);
    return `<div class="row">${p ? `<span class="mau rgh">Penjaga ${langkah(`pj:${p[0]}-`, '−', 'Kurangi penjaga')}<b>${p[3]}</b>${langkah(`pj:${p[0]}+`, '+', 'Tambah penjaga')}</span>` : ''}<button data-a="pjb" aria-pressed="${!!p}" title="Sebagian pasukan menetap di sini">${p ? 'Hapus Pos Jaga' : 'Jadikan Pos Jaga'}</button></div>`;
  };
const tb = (k, g, n, x = '') => `<button data-a="tab:${k}" aria-pressed="${tab === k}"><span class="md">${g}</span>${n}${x}</button>`,
  gb = t => `<img src="${wajah(t)}" alt="">`,
  sv = k => `<svg class="i" aria-hidden="true"><use href="#s-${k}"/></svg>`;
/* baris tombol di bawah layar, dengan panel yang sedang dibuka di atasnya */
const kosongH = () => {
  const l = kru(0),
    g = l.filter(u => !u.task && !u.pin).length;
  if ((tab === 'd' && !S.dg) || (tab === 't' && !bersekutu())) tab = '';
  return `<div class="kr">${tab === 'k' ? `<section>${kerjaBlok()}</section>` : tab === 'p' ? `<section>${pasukanBlok()}</section>` : ''}<div class="dok" role="group" aria-label="Panel">${tb('k', gb('worker'), 'Pekerja', `<b>${l.length}</b>${g ? `<i title="${g} pekerja menganggur">${g}</i>` : ''}`)}${tb('p', gb('soldier'), 'Pasukan', `<b>${pasukan().length}</b>`)}${tb('b', gb('house'), 'Bangun')}${S.dg ? tb('d', sv('dagang'), 'Pedagang') : ''}${bersekutu() ? tb('t', sv('tanda'), 'Tanda') : ''}</div></div>`;
};
const bersekutu = () => !S.out && kini.bots.some(b => !b.out && mates(0, b.foe));
/* yang dijual pedagang */
const dagangH = () =>
  DAGANG.map((o, i) => {
    const n = S.dg.s[i];
    return card(
      'dg:' + i,
      { gold: 'mine', coal: 'mineC', makan: 'sawah' }[o.k] || 'crown',
      {
        w: o.w,
        bd: n,
        n: o.k === 'item' ? 'Item langka' : `${o.v} ${o.n}`,
        d: `Tukar ${o.w} kayu dengan ${o.k === 'item' ? 'satu item acak yang kuat' : `${o.v} ${o.n}`}. Pedagangnya pergi saat senja`
      },
      n ? `sisa ${n}` : 'habis',
      i,
      0,
      !n
    );
  }).join('');
/* tanda untuk sekutu: pilih jenisnya, lalu tekan tempatnya di peta */
const tandaH = () =>
  Object.keys(TANDA)
    .map(
      k =>
        `<button data-a="td:${k}" class="${kini.tdk === k ? 'on' : ''}" data-d="${{ s: 'Sekutumu diajak menyerang ke sini', t: 'Sekutumu diminta membantu di sini', k: 'Sekutumu diminta berkumpul di sini' }[k]}. Tekan tempatnya di peta atau di peta mini"><svg class="gt" style="color:${TANDA[k].w}" aria-hidden="true"><use href="#s-tanda"/></svg><kbd></kbd><b>${TANDA[k].n}</b><span></span><span class="c"></span></button>`
    )
    .join('');
nanti.taruhTanda = p => {
  const k = kini.tdk;
  if (!k) return false;
  kini.tdk = '';
  if (k === 'P' || k === 'K') {
    if (p) {
      if (guest()) nanti.cmdOut('pj', k, [p[0], p[1]], []);
      else nanti.taruhPasukan(0, k, p[0], p[1]);
    }
    nanti.ui(true);
    return true;
  }
  tab = '';
  if (p) {
    if (guest()) nanti.cmdOut('td', k, [p[0], p[1]], []);
    else tanda(0, k, p[0], p[1]);
    nanti.toast(`Tanda "${TANDA[k].n.toLowerCase()}" terlihat oleh sekutumu.`);
  }
  nanti.ui(true);
  return true;
};
/* kartu di atas baris tombol */
const kartuH = () => (tab === 'b' ? bangunH() : tab === 'd' && S.dg ? dagangH() : tab === 't' ? tandaH() : '');

/* ===== PETUNJUK DAN MISI ===== di kiri atas: kerusakan, misi hari ini, lalu satu langkah berikutnya */
let mh = '',
  lepit = +(mem.get('catatan') || 0),
  baca = '';
const paintMisi = () => {
  const el = $('misi'),
    m = kini.mlm;
  let h = '';
  if (m && !S.out && !kini.place) {
    const [t, a, n] = petunjuk(),
      o = S.ms;
    if (hurts().length && !kini.sel.length)
      h +=
        '<div><p id="fm"></p><button data-a="fixall" title="Semua pekerja memperbaiki, lalu kembali ke tugasnya">Perbaiki</button></div>';
    if (o)
      h += `<div title="Hadiahnya ${hadiahMisi(m.n)}. Berlaku sampai senja"><p><b>Misi</b> ${misiT(o)}</p>${o[3] || (o[0] === 'peti' && m.peti.length) ? '<button data-a="misi">Lihat</button>' : ''}</div>`;
    h += `<div><p>${t}</p>${a ? `<button class="id" data-a="${a}">${n}</button>` : ''}</div>`;
    /* yang sudah pernah dilihat: jenis misinya dan petunjuknya */ kini.ptj = (o ? o[0] + o[2] : '') + t;
    h = lepit
      ? `<button id="b-cat" data-a="catat" title="Buka catatan misi" aria-label="Buka catatan misi"><svg aria-hidden="true"><use href="#s-gulung"/></svg>${baca === kini.ptj ? '' : '<i></i>'}</button>`
      : `<section>${h}<button class="tt" data-a="catat" title="Lipat catatan" aria-label="Lipat catatan"><svg aria-hidden="true"><use href="#s-x"/></svg></button></section>`;
    if (!lepit) baca = kini.ptj;
  }
  if (h === mh) return;
  mh = h;
  el.hidden = !h;
  el.innerHTML = h;
};
$('misi').addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (b) nanti.act(b.dataset.a);
});
const DAFTAR = ['house', 'rax', 'sawah', 'dermaga', 'tower', 'wall', 'gate', 'pos', 'mill', 'smith', 'multi', 'obor', 'duri', 'hall'];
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
const bangunH = () => {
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
/* huruf kartu bangunan tetap berlaku waktu kartunya disembunyikan */
nanti.pintas = k => {
  const t = DAFTAR[KEYS.indexOf(k)];
  if (kini.mlm && t && (!kini.sel.length || kini.sel.some(u => u.type === 'worker' && !u.foe))) nanti.act('b:' + t);
};
/* tugas untuk pekerja yang dipilih */
const kruH = us => {
  const l = us.filter(u => u.type === 'worker');
  return l.length
    ? PR.filter(k => k !== 'b' && (k !== 'c' || tambang(0, 'coal').length) && (k !== 's' || tally('sawah') || tally('dermaga')))
        .map(
          k =>
            `<button class="ld" data-a="beri2:${k}" aria-pressed="${l.every(u => u.pr === k && u.pin !== 2)}" title="${TUGAS[k].n}: ${TUGAS[k].s}"><img src="${ICON[TUGAS[k].i]}" alt="">${{ g: 'Emas', w: 'Kayu', s: 'Makanan', c: 'Batu bara' }[k]}</button>`
        )
        .join('') + `<button class="ld" data-a="tab:b" aria-pressed="${tab === 'b'}">Bangun</button>`
    : '';
};
const reguH = us => {
  const l = us.filter(tentara);
  return kini.mlm && us.length === 1 && l.length && hero(l[0])
    ? reguHero(l[0])
    : kini.mlm && l.length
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
let jm = '',
  cp = -1;
const jamH = clock => {
  const m = kini.mlm,
    t = Math.max(0, Math.ceil(m.t - S.time)),
    n = raiders(0).length + (m.q?.filter(a => a[2] === 0).length || 0),
    w = m.f === 'm' ? null : m.A && rencana(0),
    k = `${m.f === 'm' ? 'Malam' : 'Siang'} ${m.f === 'm' ? m.n : m.n + 1}`,
    r = m.f === 'm' ? `<b>${n} monster</b>` : w ? `<b>${w.k === 'biasa' ? 'Dari ' + arahT(0) : JENIS[w.k].n + ', ' + arahT(0)}</b>` : '',
    /* lamanya bermain, berhenti saat kalah */ tot = clock(S.out ? S.end || S.time : S.time),
    s = [k, t, r, tot].join();
  /* cincin cakram = sisa siang atau malam ini */
  const pj = m.f === 'm' ? MLM.malam : m.n ? MLM.siang : MLM.pertama,
    p = Math.round(Math.min(100, (100 * t) / pj));
  if (cp !== p) $('cakram').style.setProperty('--p', String((cp = p)));
  if ($('v-main').textContent !== tot) $('v-main').textContent = tot;
  if (jm === s && $('v-fase').textContent === k) return;
  jm = s;
  tulis($('v-fase'), k);
  tulis($('v-time'), clock(t));
  $('v-raid').innerHTML = r;
  $('v-raid').hidden = !r;
  $('v-raid').classList.toggle('now', m.f === 'm');
  $('clk').classList.toggle('mlm', m.f === 'm');
  $('u-cak').setAttribute('href', m.f === 'm' ? '#s-bulan' : '#s-surya');
  $('clk').classList.add('mode-m');
  $('clk').title = w ? isiT([...w.b, ...w.L]) : '';
};

/* ===== JURUS BESAR ===== tombol bulat di samping gambar hero. Diperbarui tanpa membuat ulang tombolnya */
const PETIR = '<svg aria-hidden="true"><use href="#s-jurus"/></svg>';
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
      j.innerHTML = PETIR;
      j.className = 'ju';
      j.dataset.j = i;
      b.append(j);
    }
    const s = Math.ceil(siap(u)),
      t = s ? String(s) : '';
    if (j.textContent !== t || !j.title) {
      j.innerHTML = t || PETIR;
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
    else if (!jurus(h))
      nanti.toast(asal(h.type) === 'healer' && h.type !== 'monk' ? 'Belum ada yang terluka di dekatnya.' : 'Belum ada musuh di dekatnya.');
  },
  true
);

/* ===== BERKAH PAGI DAN KEMAMPUAN HERO ===== satu kartu untuk keduanya. Berkah didahulukan. Di HP mulai terlipat menjadi satu tombol supaya tidak menutupi peta */
let bk = '',
  lipat = 0,
  bkj = '';
const paintBerkah = () => {
  const el = $('berkah'),
    p = kini.mlm && !S.out && S.pilih,
    u = kini.mlm && !S.out && !p && kini.units.find(u => !u.foe && !u.duel && !u.dead && bakatBaru(u) >= 0),
    j = p ? p.join() : u ? u.type + bakatBaru(u) : '';
  if (j !== bkj) lipat = RAPAT() ? 1 : 0;
  bkj = j;
  const s = j && j + '|' + lipat;
  if (s === bk) return;
  bk = s;
  el.hidden = !j;
  if (!j) return;
  el.classList.toggle('lipat', !!lipat);
  const n = u && U[u.type].n;
  el.innerHTML = lipat
    ? `<button class="id" data-bk="buka">${p ? 'Pilih berkah pagi' : `Kemampuan baru ${n}`}</button>`
    : `<header><h2>${p ? 'Pilih satu berkah' : `${n} level ${BLV[bakatBaru(u)]}, pilih satu kemampuan`}</h2><button class="nt" data-bk="nanti">Nanti</button></header><div>${
        p
          ? p
              .map(k => {
                const o = BERKAH[k];
                return `<button data-bk="${k}"${o.kini ? '' : ` title="Punya ${S.berkah[k] || 0} dari ${o.m}"`}><img src="${ICON[o.i] || ICON.crown}" alt=""><b>${o.n}</b><span>${o.d}</span></button>`;
              })
              .join('')
          : BAKAT[u.type][bakatBaru(u)]
              .map(
                ([a, v], i) =>
                  `<button data-hb="${u.type}${i + 1}"><img src="${wajah(u.type)}" alt=""><b>${a}</b><span>${besar(bakatT(v))}</span></button>`
              )
              .join('')
      }</div>`;
};
const besar = s => s[0].toUpperCase() + s.slice(1);
$('berkah').addEventListener('click', e => {
  const b = e.target.closest('[data-hb]')?.dataset.hb;
  if (!b) return;
  nanti.act('hb:' + b);
  paintBerkah();
});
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

/* ===== ALIANSI ===== daftar kerajaan: baris yang ditekan membuka tombolnya. pil = kerajaan yang sedang dibuka */
let pil = -1;
const sekutuH = l => {
  const m = kini.mlm,
    n = anggota(0).length;
  return (
    `<li class="aku"><b>${S.team ? `Aliansimu ${n} dari ${SEKUTU.maks}` : 'Belum bersekutu'}</b>${S.team && !S.out ? '<button data-aj="ajk">Keluar</button>' : `<span>paling banyak ${SEKUTU.maks}</span>`}</li>` +
    [...l]
      .sort((a, b) => +!!purse(a).out - +!!purse(b).out || (+!!b - +!!a && +mates(0, b) - +mates(0, a)) || 0)
      .map(f => {
        const P = purse(f),
          a = m.aj || [],
          dari = a.some(x => x[0] === f && x[1] === 0),
          ke = a.some(x => x[0] === 0 && x[1] === f),
          t = P.out
            ? 'kalah'
            : P.off
              ? 'terputus'
              : !f
                ? ''
                : mates(0, f)
                  ? 'Sekutu'
                  : dari
                    ? 'Mengajakmu'
                    : ke
                      ? 'Menunggu'
                      : P.team
                        ? 'Aliansi ' + P.team
                        : 'Lawan',
          nm = f ? P.name : NET.role ? P.name + ' (kamu)' : 'Kamu',
          isi = `<i></i><b>${nm}</b><span>${t}</span>`;
        if (!f || P.out || S.out || mates(0, f))
          return `<li${P.out ? ' class="out"' : mates(0, f) && f ? ' class="kawan"' : ''} style="--c:${TC[P.col][1]}">${isi}</li>`;
        const no = pil === f && !dari ? tolakAjak(0, f) : '';
        return `<li class="bk" style="--c:${TC[P.col][1]}"><button data-pil="${f}" aria-expanded="${pil === f || dari}">${isi}</button>${
          dari
            ? `<div><button class="id" data-aj="ajt:${f}">Terima</button><button data-aj="ajx:${f}">Tolak</button></div>`
            : pil !== f
              ? ''
              : no
                ? `<p>${no}</p>`
                : `<div><button class="id" data-aj="aj:${f}">Ajak bersekutu</button><button data-aj="ajs:${f}">Menyerah</button></div><p>Kalau menyerah, separuh emas dan batu baramu diberikan. Bot selalu menerima.</p>`
        }</li>`;
      })
      .join('')
  );
};
/* tombol aliansi. Di layar teman perintahnya dikirim ke pembuat room dengan nomor lab */
const aturSekutu = s => {
  const [k, g] = s.split(':');
  if (guest()) {
    nanti.cmdOut('a', k + (g != null ? ':' + (+g || kini.SLOT + 2) : ''), 0, []);
    if (k === 'ajt' || k === 'ajx') kini.mlm.aj = kini.mlm.aj.filter(a => !(a[0] === +g && a[1] === 0));
  } else perintahSekutu(0, k, +g);
  pil = -1;
  nanti.ui(true);
};
$('sides').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.aj) aturSekutu(b.dataset.aj);
  else {
    pil = pil === +b.dataset.pil ? -1 : +b.dataset.pil;
    nanti.ui(true);
  }
});
/* ajakan yang datang: satu kartu kecil, yang paling lama didahulukan. Kartu berkah menunggu sampai ini dijawab */
let ak = '';
const paintAjak = () => {
  const el = $('ajak'),
    a = kini.mlm && !S.out && kini.mlm.aj?.find(a => a[1] === 0 && a[2] > S.time),
    s = a ? a[0] + ',' + a[3] : '';
  if (s !== ak) {
    ak = s;
    el.hidden = !a;
    if (a) {
      const P = purse(a[0]);
      sfx('good');
      el.innerHTML = `<p style="--c:${TC[P.col][1]}"><i></i><span><b>${P.name}</b> ${a[3] ? 'menyerah dan mau bergabung denganmu. Separuh emas dan batu baranya jadi milikmu.' : 'mengajakmu bersekutu.'}</span></p><div><button class="id" data-aj="ajt:${a[0]}">Terima</button><button data-aj="ajx:${a[0]}">Tolak <em></em></button></div>`;
    }
  }
  if (a) {
    const t = String(Math.ceil(a[2] - S.time)),
      o = el.querySelector('em');
    if (o.textContent !== t) o.textContent = t;
  }
};
$('ajak').addEventListener('click', e => {
  const k = e.target.closest('[data-aj]')?.dataset.aj;
  if (k) aturSekutu(k);
});

/* ===== TOMBOL ===== */
let nl = 0;
/* yang hanya mengubah layar ini, tidak dikirim ke pembuat room */
const LOKAL = ['tab', 'hal', 'hbk', 'td', 'tp', 'misi', 'catat', 'b', 'lahan', 'lihat', 'cari', 'tawan', 'ke', 'daftar'];
const actM = (k, v, e, a) => {
  if (k === 'tab') tab = tab === v ? '' : v;
  else if (k === 'hal') hal = +v;
  else if (k === 'hbk') buka = buka === v ? '' : v;
  else if (k === 'td') kini.tdk = kini.tdk === v ? '' : v;
  else if (k === 'tp') kini.tdk = kini.tdk === v ? '' : v;
  else if (k === 'catat') mem.set('catatan', (lepit = lepit ? 0 : 1));
  else if (k === 'misi') {
    const o = S.ms,
      h = kini.blds.find(b => b.type === 'hall' && !b.foe);
    if (o?.[3]) goTo(o[3], o[4]);
    else if (o && h) {
      const q = [...kini.mlm.peti].sort((a, b) => Math.hypot(a[0] - h.x, a[1] - h.z) - Math.hypot(b[0] - h.x, b[1] - h.z))[0];
      if (q) goTo(q[0], q[1]);
    }
  } else if (k === 'daftar') $('d-side').open = true;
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
    [
      'mau',
      'oto',
      'lind',
      'geser',
      'tak',
      'pos',
      'tb',
      'kapak',
      'tempa',
      'tl',
      'beri2',
      'regu',
      'jurus',
      'bk',
      'dg',
      'hb',
      'bg',
      'rg',
      'pj',
      'pjb',
      'hps'
    ].includes(k)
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
    lepasTugas(pasukan());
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
  else if (k === 'regu') {
    const l = kini.sel.filter(u => u.k === 'unit' && !u.foe);
    lepasTugas(l);
    tugaskan(l, v);
  } else if (k === 'bg') caraBagi(+v);
  else if (k === 'rg') aturRegu(v);
  else if (k === 'pj') aturPos(v);
  else if (k === 'pjb') posBangunan(e);
  else if (k === 'hps') tempatHero(v);
  else if (k === 'beri2')
    nanti.beriTugas(
      kini.sel.filter(u => u.type === 'worker' && !u.foe),
      v
    );
  else if (k === 'jurus') {
    for (const u of kini.sel) if (JURUS[u.type]) jurus(u);
  } else if (k === 'dg') dagang(+v);
  else if (k === 'hb') pilihBakat(0, v.slice(0, -1), +v.slice(-1));
  else if (k === 'bk') pilihBerkah(0, v);
  else return false;
  return true;
};
nanti.actM = actM;

export {
  actM,
  jamH,
  jurusH,
  kartuH,
  kosongH,
  kruH,
  menaraH,
  paintAjak,
  paintBerkah,
  paintMisi,
  posH,
  reguH,
  sekutuH,
  smithH,
  tambangM,
  tutupTab
};
