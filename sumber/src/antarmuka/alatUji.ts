/* Tombol uji coba di menu Data dan Atur angka. */
import { kini, nanti } from '../inti/kini';
import { $, touchy } from '../inti/dasar';
import { HL, TW } from '../data/bangunan';
import { U } from '../data/unit';
import { HERO_LV, HERO_MAX } from '../data/hero';
import { CLS, ITEM, TR } from '../data/item';
import { TUNE, TUNE0 } from '../data/aturan';
import { S, tune } from '../inti/kerajaan';
import { DUMMIES, HALL, free } from '../peta/peta';
import { PI } from '../gambar/model';
import { eye } from '../gambar/adegan';
import { hilang } from '../gambar/pasukan';
import { freeNear, mid, search } from '../peta/jalur';
import { toast } from './pesan';
import { addUnit, broken, leave } from '../main/unit';
import { FLY, listing, maxHp, nameOf, stir } from '../tempur/hp';
import { away, enlist, wild } from '../tempur/serangan';
import { canLv, heroes, lvNow } from '../main/hero';
import { clashAt, lay, slots, usable } from '../main/item';
import { cargo, enter } from '../main/kapal';
import { RAID, rollRaid, sendRaid, waveT } from '../main/raid';
import { perish } from '../main/langkahUnit';
import { putSc } from '../main/bangunan';
import { addBld, setKind } from '../main/toko';
import { delBld } from '../main/langkahBangunan';
import { goTo, select } from './kamera';
import { K } from './masukan';
import { sliders, ui } from './panel';
import { EX, FIELD, colN, cols, eco, g0, gv, num, sheet, simBag, simFill, simMax, simSheet, useData } from './tabelData';

$('d-reset').onclick = () => {
  useData();
  tune.speed = TUNE0.speed;
  sheet();
  ui(true);
};
$('d-copy').onclick = () => {
  const L = [];
  for (const o in FIELD) {
    L.push(
      {
        U: 'UNIT',
        H: 'HERO',
        X: 'LEVEL HERO',
        M: 'MONSTER',
        K: 'SKILL HERO UNTUK PASUKAN',
        I: 'ITEM',
        J: 'ITEM DARI MONSTER',
        G: 'ITEM JATUH SAAT HERO GUGUR',
        L: 'BALAI UTAMA',
        B: 'BANGUNAN',
        T: 'UPGRADE MENARA JAGA (tiap menara memilih satu)',
        V: 'UPGRADE BANGUNAN SERBAGUNA (tiap bangunan memilih satu)',
        R: 'UPGRADE PANDAI BESI (biaya per jalur)',
        W: 'UPGRADE GUDANG KAYU (biaya per jalur)'
      }[o]
    );
    for (const t of cols(o))
      L.push(
        colN(o, t) +
          ': ' +
          (o === 'K'
            ? EX.K.map(([n, f]: any[]) => n + ': ' + f(t)).join(' ')
            : (o === 'I' ? `Tier ${TR[ITEM[t].tr].n}; ${CLS[ITEM[t].cls]}; ` : '') +
              FIELD[o]
                .filter(([k]) => gv(o, t, k) != null)
                .map(([k, n]) => `${n} ${num(gv(o, t, k))}${gv(o, t, k) !== g0(o, t, k) ? ` (semula ${num(g0(o, t, k))})` : ''}`)
                .join('; '))
      );
    L.push('');
  }
  L.push('EKONOMI', ...eco().map(a => a.join(': ')));
  Promise.resolve()
    .then(() => navigator.clipboard.writeText(L.join('\n')))
    .then(
      () => {
        $('d-copy').textContent = 'Tersalin';
      },
      () => {
        $('d-copy').textContent = 'Gagal menyalin';
      }
    );
};
$('d-demo').onclick = () => {
  const l = [];
  for (const [t, x, z] of [
    ['soldier', 0, -3],
    ['archer', 2, -3],
    ['mage', 4, -3],
    ['priest', 6, -3],
    ['mortar', 8, -3],
    ['ballista', 10, -3],
    ['airship', 12, -10],
    ['warship', 3, -9],
    ['bomber', -1, -8]
  ]) {
    const f = freeNear(HALL[0] + x, HALL[1] + z);
    if (f) {
      const u = addUnit(t, f[0] + 0.5, f[1] + 0.5);
      u.face = PI;
      l.push(u);
    }
  }
  $('data').close();
  select(l);
  goTo(HALL[0] + 7.5, HALL[1] - 5);
  toast((DUMMIES.length ? 'Klik kanan boneka untuk menyerang, atau k' : 'K') + 'lik kanan Kapal Udara untuk naik.', 6);
};
$('d-hurt').onclick = () => {
  let h = null;
  for (const b of kini.blds)
    if (b.done && !b.foe) {
      b.dmg = Math.max(b.dmg, Math.round(maxHp(b) * 0.6));
      if (b.type === 'hall' && !h) h = b;
    }
  $('data').close();
  if (h) {
    select([h]);
    goTo(...mid(h));
  }
  toast(`HP bangunan turun ke 40%. Pilih pekerja, lalu ${touchy ? 'ketuk' : 'klik kanan'} bangunannya.`, 6);
};
/* untuk mencoba pemulihan dan perbaikan mesin selama belum ada musuh */
$('d-wound').onclick = () => {
  const l = kini.units.filter(u => !u.foe && !u.duel && !u.ship),
    m = l.some(broken) || l.some(u => U[u.type].mach);
  for (const u of l) {
    u.dmg = Math.max(u.dmg, Math.round(maxHp(u) * 0.7));
    stir(u);
  }
  $('data').close();
  toast(
    !l.length
      ? 'Belum ada unit atau hero.'
      : `HP ${l.length} unit turun ke 30%. Tabib dan skillnya bisa memulihkan mereka.${m ? ` Mesin dan kapal diperbaiki pekerja: pilih pekerja, lalu ${touchy ? 'ketuk' : 'klik kanan'} mesinnya.` : ''}`,
    7
  );
};
/* memakai kapal bermuatan yang ada; kalau tidak ada, muncul contoh kapal berisi empat unit */
$('d-drop').onclick = () => {
  let s = kini.units.filter(u => U[u.type].hold && cargo(u)).sort((a, b) => cargo(b) - cargo(a))[0];
  if (!s) {
    const f = freeNear(41, 32);
    s = addUnit('airship', f[0] + 0.5, f[1] + 0.5);
    s.alt = FLY;
    for (const t of ['soldier', 'archer', 'mage', 'mortar']) enter(addUnit(t, s.x, s.z), s);
  }
  s.fuse = 1.8;
  $('data').close();
  select([s]);
  goTo(s.x, s.z);
};
/* contoh keempat hero, tidak dihitung dalam batas hero dan populasi */
$('d-hero').onclick = () => {
  const l = [];
  for (const [t, x, z] of [
    ['knight', 32, 37],
    ['hunter', 34, 37],
    ['sage', 36, 37],
    ['healer', 38, 37]
  ]) {
    const f = freeNear(x, z);
    if (f) {
      const u = addUnit(t, f[0] + 0.5, f[1] + 0.5);
      u.face = PI;
      u.free = 2;
      l.push(u);
    }
  }
  $('data').close();
  select(l);
  goTo(37.5, 35);
  toast(`Contoh hero, tidak dihitung dalam batas ${HERO_MAX} hero. ${touchy ? 'Ketuk' : 'Klik kanan'} boneka untuk menyerang.`, 6);
};
$('t-S').onclick = e => {
  const b = e.target.closest('[data-d]');
  if (b) {
    $('data').close();
    nanti.startDuel(kini.simT, ...b.dataset.d.split('-').map(Number), kini.simB);
  }
};
$('s-bag').onclick = e => {
  const b = e.target.closest('[data-i]');
  if (!b) return;
  const t = b.dataset.i,
    k = t ? clashAt(kini.simB, t, kini.simB.length >= simMax(), kini.simT) : -1;
  if (!t) kini.simB = [];
  else if (kini.simB.includes(t)) kini.simB = kini.simB.filter(i => i !== t);
  else if (k >= 0) kini.simB = kini.simB.map((i, j) => (j === k ? t : i));
  else if (kini.simB.length < simMax()) kini.simB = [...kini.simB, t];
  else {
    $('s-bt').textContent = `Sudah ${kini.simB.length} item. Lepas salah satu dulu.`;
    return;
  }
  simBag();
  simFill();
  $('s-bag').querySelector(`[data-i="${t}"]`).focus();
};
$('s-pick').onclick = e => {
  const b = e.target.closest('[data-s]');
  if (b) {
    kini.simT = b.dataset.s;
    if (!(kini.simT in TW)) kini.simB = kini.simB.filter(t => usable(t, kini.simT));
    simSheet();
    simFill();
    $('s-pick').querySelector('[aria-pressed=true]').focus();
  }
};
/* untuk mencoba unit, upgrade, dan skill yang butuh Balai level tinggi: naik satu level tanpa biaya */
$('d-hall').onclick = () => {
  const b = kini.blds.filter(b => b.type === 'hall' && b.done && !b.foe).sort((p, q) => q.lv - p.lv)[0];
  $('data').close();
  if (!b) {
    toast('Belum ada Balai Utama yang selesai dibangun.');
    return;
  }
  select([b]);
  goTo(...mid(b));
  if (!HL[b.lv + 1]) {
    toast(`Balai Utama sudah level ${b.lv}.`);
    return;
  }
  if (b.up == null) putSc(b);
  b.up = HL[b.lv + 1].time;
};
/* menaikkan semua hero sekaligus. Untuk hero yang dipilih saja, tombolnya ada di panelnya */
$('d-lvl').onclick = () => {
  const l = kini.units.filter(u => U[u.type].hero && !u.foe && !u.duel && !u.ship);
  $('data').close();
  if (!l.length) {
    toast('Belum ada hero. Bangun Altar Hero dulu, atau munculkan contoh hero.', 5);
    return;
  }
  const top = l.every(u => u.lv >= HERO_LV);
  l.filter(canLv).forEach(lvNow);
  select(l);
  goTo(l[0].x, l[0].z);
  toast(
    top
      ? `Semua hero sudah level ${HERO_LV}.`
      : l.length > 1
        ? listing(l.map(nameOf)) + '.'
        : `${nameOf(l[0])}, bisa membawa ${slots(l[0])} item.`,
    5
  );
};
/* pengganti item dari monster selama monsternya belum ada. Muncul di dekat hero atau pasukan yang dipilih, atau di dekat hero mana saja; kalau belum ada, sekalian muncul contoh Kesatria */
$('d-item').onclick = () => {
  const ok = u => u.k === 'unit' && slots(u) && !u.foe && !u.duel && !u.ship;
  let u = kini.sel.find(ok) || kini.units.find(u => ok(u) && U[u.type].hero);
  if (!u) {
    const f = freeNear(37, 35);
    u = addUnit('knight', f[0] + 0.5, f[1] + 0.5);
    u.face = 0;
    u.free = 2;
  }
  /* berjajar tiga-tiga di sisi yang menghadap kamera */ const s = Math.sin(eye.yaw),
    c = Math.cos(eye.yaw);
  Object.keys(ITEM).forEach((t, i) => {
    const r = ((i % 3) - 1) * 1.7,
      d = 2 + ((i / 3) | 0) * 1.7;
    lay(t, u.x + s * d + r * c, u.z + c * d - r * s, { u });
  });
  $('data').close();
  select([u]);
  goTo(u.x, u.z + 1);
  toast(`${touchy ? 'Ketuk' : 'Klik kanan'} item di tanah untuk mengambilnya. ${nameOf(u)} bisa membawa ${slots(u)} item.`, 6);
};
/* untuk mencoba Altar selama belum ada musuh: hero yang sedang dipilih gugur, atau semuanya kalau tidak ada yang dipilih */
$('d-fall').onclick = () => {
  const l = heroes().filter(u => !u.ship),
    s = l.filter(u => kini.sel.includes(u)),
    a = kini.blds.find(b => b.done && !b.foe && b.type === 'altar');
  $('data').close();
  if (!l.length) {
    toast('Belum ada hero dari Altar yang bisa gugur.', 5);
    return;
  }
  for (const u of s.length ? s : l) perish(u);
  if (a) {
    select([a]);
    goTo(...mid(a));
  }
};
/* musuh latihan: unit, hero, kapal, dan bangunan musuh untuk mencoba serangan selama monster dan lawan belum ada. Diam di tempat, menyerang yang mendekat, lalu kembali. Muncul di tanah lapang terdekat dari Balai yang cukup jauh dari bangunan dan pasukan sendiri. Kalau ditekan lagi, yang lama diganti */
const CAMP = [
    ['knight', 3.5, 3.5],
    ['soldier', 1.5, 4.5],
    ['mortar', 5.5, 3.5],
    ['airship', 3.5, 0.5]
  ],
  CAMPB = [
    ['house', 0, 0],
    ['tower', 5, 0, 'bow']
  ];
const clearFoes = () => {
  const x = u => u.foe === 1 && !u.duel && !wild(u);
  for (const u of kini.units)
    if (x(u)) {
      u.dead = true;
      leave(u);
      hilang(u.m);
    }
  kini.units = kini.units.filter(u => !x(u));
  for (const b of kini.blds.filter(b => b.foe === 1)) {
    b.dead = true;
    delBld(b);
  }
  kini.sel = kini.sel.filter(o => !o.foe);
};
const camp: (...a: any[]) => [number, number] | undefined = () => {
  clearFoes();
  const h = kini.blds.find(b => b.type === 'hall' && !b.foe),
    [x, z] = h ? mid(h) : [eye.tx, eye.tz],
    a = freeNear(x, z + 4),
    L = [];
  for (const m of [tune.see + 7, tune.see + 1, 0]) {
    for (let j = 2; j < kini.N - 9; j++)
      for (let i = 2; i < kini.N - 9; i++) {
        let ok = true;
        for (let q = 0; ok && q < 6; q++) for (let p = 0; ok && p < 7; p++) ok = free(i + p, j + q);
        if (
          ok &&
          !kini.blds.some(b => away(b, i + 3.5, j + 3) < m + 3) &&
          !kini.units.some(u => !u.hid && Math.hypot(u.x - i - 3.5, u.z - j - 3) < m + 3)
        )
          L.push([Math.hypot(i + 3.5 - x, j + 3 - z), i, j]);
      }
    L.sort((p, q) => p[0] - q[0]);
    const f = L.find(([, i, j]) => !a || search(...a, [i + 3, j + 5, i + 3, j + 5], 0).ok);
    if (!f) {
      L.length = 0;
      continue;
    }
    const [, i, j] = f;
    for (const [t, p, q, k] of CAMPB) {
      const b = addBld(t, i + p, j + q, 1);
      if (k) setKind(b, k);
      enlist(b);
    }
    for (const [t, p, q] of CAMP) {
      const u = enlist(addUnit(t, i + p, j + q));
      Object.assign(u, { free: 2, face: 0, alt: U[t].air ? FLY : 0 });
    }
    return [i + 3.5, j + 3];
  }
  return null;
};
$('d-foe').onclick = () => {
  const p = camp();
  $('data').close();
  if (!p) {
    toast('Tidak ada tanah lapang untuk musuh latihan.');
    return;
  }
  goTo(...p);
  toast(`Musuh latihan muncul di sini. Bawa pasukan, lalu ${touchy ? 'ketuk' : 'klik kanan'} musuhnya untuk menyerang.`, 7);
};
/* untuk mencoba raid berikutnya tanpa menunggu. Raid yang terjadwal tetap datang pada waktunya */
$('d-raid').onclick = () => {
  $('data').close();
  const i = Math.min(S.rv || 0, RAID.waves.length - 1),
    p = sendRaid(0, rollRaid(RAID.waves[i].rk), waveT(i));
  if (p) goTo(...p);
  else toast('Tidak ada tanah lapang untuk raid monster.');
};
$('b-tune').onclick = () => {
  sliders();
  $('t-copy').textContent = 'Salin angka';
  K.clear();
  $('tune').showModal();
};
$('t-close').onclick = () => $('tune').close();
$('t-reset').onclick = () => {
  Object.assign(tune, TUNE0);
  sliders();
  ui(true);
};
$('t-copy').onclick = () => {
  const t = TUNE.map(([k, n]) => n + ': ' + tune[k]).join('\n');
  Promise.resolve()
    .then(() => navigator.clipboard.writeText(t))
    .then(
      () => {
        $('t-copy').textContent = 'Tersalin';
      },
      () => {
        $('t-copy').textContent = 'Gagal menyalin';
      }
    );
};
$('t-new').onclick = () => {
  $('tune').close();
  nanti.load(null);
};

export { camp, clearFoes };
