/* Item yang dibawa, jatuh, dan diambil. */
import { kini, nanti } from '../inti/kini';
import * as T from 'three';
import { fmt, touchy } from '../inti/dasar';
import { U, dec } from '../data/unit';
import { HX, LEND, SKILL, SK_LV, asal } from '../data/hero';
import { CLS, ITEM, TR, UNIQ_MAX, dasar, gabung, odds, sisa } from '../data/item';
import { S, isBot, mates, owner, tune } from '../inti/kerajaan';
import { free, hgt, idx, inn } from '../peta/peta';
import { GEO, mesh } from '../gambar/model';
import { scene } from '../gambar/adegan';
import { flat, puff, ringG } from '../gambar/partikel';
import { DIR, box, freeNear, go, los, search, tersambung } from '../peta/jalur';
import { tell } from './sumberdaya';
import { say, toast } from '../antarmuka/pesan';
import { idle, leave, move } from './unit';
import { hallLv, highOf, listing, maxHp, nameOf, worn } from '../tempur/hp';

/* ===== ITEM ===== bag = jenis item yang dibawa hero atau pasukan, drops = item yang tergeletak di tanah. Kelas dan efek item ada di ITEM, jumlah slot hero tiap level di HX, slot pasukan di U */
/* AUTO = pasukan dan hero yang sedang diam mengambil sendiri item yang berguna dalam jarak ini (petak). Item yang sengaja diletakkan (o.tar) dibiarkan */
const AUTO = 9;
/* capOf = jumlah slot jenis t (hero: di level lv), slots = yang sudah terbuka untuk unit u: slot pasukan terbuka di Balai level LEND.lv. Item yang sudah dibawa tetap berlaku walaupun Balai itu hancur. usable = pembawa jenis who boleh membawa item t, suits = who pembawa yang cocok */
const capOf = (t, lv?) => (U[t].hero ? HX[lv].slot : U[t].slot || 0),
  slots = u => (u.camp ? 0 : U[u.type].hero || u.foe === 1 || u.duel || hallLv(u.foe) >= LEND.lv ? capOf(u.type, u.lv) : 0),
  usable = (t, who) => !ITEM[t].only || (!U[who].hero && !ITEM[t].hero) || ITEM[t].only.includes(asal(who)),
  suits = (t, who) => !!(ITEM[t].fit?.includes(asal(who)) || ITEM[t].only?.includes(asal(who))),
  names = l => listing(l.map(k => U[k].n)),
  lockS = `Pasukan baru bisa membawa item di Balai level ${LEND.lv}.`;
nanti.slots = slots;

/* fxOf = jenis efek item t: pasif unik dibedakan menurut efeknya, senjata dan armor menurut kelasnya. Dua item yang fxOf-nya sama tidak bisa dibawa bersama. clashAt = letak item di bag yang harus diganti kalau pembawa jenis who mengambil t: yang efeknya sama, atau yang paling lemah di kelas yang sama kalau jatah kelasnya atau slotnya (full) sudah habis. -1 = tidak ada */
const UFX = ['vamp', 'hp', 'asp', 'run', 'far', 'eva', 'aura', 'dur'],
  fxOf = t => (ITEM[t].cls === 'uniq' ? UFX.find(k => k in ITEM[t]) : ITEM[t].cls),
  clashAt = (bag, t, full, who) => {
    const i = bag.findIndex(o => fxOf(o) === fxOf(t));
    if (i >= 0) return i;
    const l = bag.map((_, i) => i).filter(i => ITEM[bag[i]].cls === ITEM[t].cls);
    return l.length && (full || l.length >= UNIQ_MAX) ? l.sort((a, b) => rate(bag[a], who) - rate(bag[b], who))[0] : -1;
  },
  bagRule = `satu senjata, satu armor, dan ${UNIQ_MAX === 2 ? 'dua' : UNIQ_MAX} pasif unik yang efeknya berbeda`;
/* bag dipisah jadi [yang boleh dibawa, sisanya]: mengikuti aturan clashAt dan tidak melebihi slot */
const sift = (t, lv, bag) => {
  const a = [],
    b = [],
    n = capOf(t, lv);
  for (const i of (bag || []).filter(i => ITEM[i])) (a.length < n && usable(i, t) && clashAt(a, i, false, t) < 0 ? a : b).push(i);
  return [a, b];
};
/* level yang membuka slot ke-i (mulai dari 0) untuk hero u */
const openAt = (u, i) => (U[u.type].hero ? Object.keys(HX).find(l => +l > u.lv && HX[l].slot > i) : undefined);
/* forT = nama pembawa di daftar l untuk item t */
/* everyH = item khusus hero yang bisa dibawa semua jenis hero */
const everyH = t => !!ITEM[t].hero && Object.keys(U).every(k => !U[k].hero || ITEM[t].only.includes(asal(k))),
  forT = (t, l) => (everyH(t) ? 'Semua hero' : l ? names(l) : 'Semua pembawa'),
  hitsT = t => (ITEM[t].aura ? 'Semua hero dan pasukan dalam auranya' : forT(t, ITEM[t].only)),
  kindT = t => CLS[ITEM[t].cls] + (everyH(t) ? ' khusus hero' : ITEM[t].only ? ' khusus ' + names(ITEM[t].only) : '');
/* penjelasan item t untuk pembawa jenis who. Tanpa who, nilai untuk pembawa yang cocok ikut disebut */
const itemT = (t, who?) => {
  const o = ITEM[t],
    fit = o.fit?.includes(asal(who));
  if (who && o.only && !o.only.includes(asal(who)))
    return `Tidak berefek untuk ${U[who].n}, hanya untuk ${everyH(t) ? 'hero' : names(o.only)}.`;
  if ('dur' in o)
    return who
      ? `${SKILL[who][1][0]} berlangsung ${dec(o.dur)} detik lebih lama.`
      : `Skill berlangsung ${dec(o.dur)} detik lebih lama: ${listing(o.only.map(k => `${SKILL[k][1][0]} (${U[k].n})`))}.`;
  if (o.arm && o.hp) return `Menahan ${dec(o.arm)} kerusakan dari tiap serangan yang diterima dan menambah HP maksimum ${fmt(o.hp)}.`;
  if ('eva' in o && !o.far) return `Peluang ${dec(o.eva)}% menghindari serangan sepenuhnya (Miss).`;
  if ('amp' in o)
    return `Memperkuat semua skill hero ${dec(o.amp)}%${o.powL ? ` dan menambah ${dec(o.powL)} serangan` : ''} tiap level heronya, sampai ${dec(o.amp * SK_LV)}%${o.powL ? ` dan ${dec(o.powL * SK_LV)} serangan` : ''} di level ${SK_LV}.${o.arm ? ` Juga menahan ${dec(who ? worn(who, [t], 'arm') : o.arm)} kerusakan dari tiap serangan yang diterima${!who && o.xarm ? `, atau ${dec(o.arm + o.xarm)} kalau dibawa ${names(o.fit)}` : ''}.` : ''}`;
  if ('aura' in o)
    return `Pembawanya serta semua hero dan pasukan dalam ${dec(o.aura)} petak mendapat tambahan ${dec(o.aPow)} serangan dan menahan ${dec(o.aArm)} kerusakan dari tiap serangan yang diterima. Beberapa aura tidak menumpuk.`;
  if ('run' in o) return `Menambah kecepatan jalan ${dec(o.run)}.`;
  if ('hp' in o)
    return o.asp
      ? `Mempercepat serangan: jedanya berkurang ${dec(o.asp)} detik, dan HP maksimum bertambah ${fmt(o.hp)}.`
      : `Menambah HP maksimum ${fmt(o.hp)}.`;
  if ('cdr' in o) {
    const b = `jumlah unit yang disembuhkan bertambah ${dec(o.plus)}`;
    return `Jeda pemulihan berkurang ${dec(o.cdr)} detik` + (fit ? ` dan ${b}.` : who ? '.' : `. Untuk ${names(o.fit)}, ${b}.`);
  }
  if ('eva' in o) {
    const a = `Menambah jarak serangan ${dec(o.far)} petak`,
      b = `peluang ${dec(o.eva)}% menghindari serangan sepenuhnya (Miss)`;
    return who ? a + (worn(who, [t], 'eva') ? ` dan memberi ${b}.` : '.') : `${a}. Khusus ${names(o.to.eva)}, ada juga ${b}.`;
  }
  /* kalau semua yang mendapat efeknya cocok, cukup nilai yang sudah dikali yang disebut */
  const all = !who && o.only?.every(k => o.fit?.includes(k)),
    b = (o.vamp ?? o.pow ?? o.arm ?? o.asp) * (all ? o.mul || 1 : 1),
    f = v =>
      o.asp != null
        ? `Mempercepat serangan: jedanya berkurang ${v} detik`
        : o.vamp != null
          ? `Memulihkan ${v} HP tiap serangan dasar`
          : o.pow != null
            ? `Menambah serangan ${v}`
            : `Menahan ${v} kerusakan dari tiap serangan yang diterima`;
  return (
    f(dec(fit ? b * (o.mul || 1) : b)) +
    (who || !o.fit || !o.mul || all ? '' : `, atau ${dec(b * o.mul)} kalau dibawa ${o.fit.map(k => U[k].n).join(' atau ')}`) +
    '.'
  );
};
/* petak terkurung: kurang dari 80 petak yang bisa dicapai dari sana */
/* halaman yang dikelilingi tembok bukan celah: temboknya sengaja dibuat, jadi isinya tidak dipindahkan keluar */
const buka1 = (i, j) => free(i, j) || (inn(i, j) && !!kini.occ[idx(i, j)]?.pg);
const shutIn: (...a: any[]) => boolean = (i, j) => {
  const s = new Set([idx(i, j)]);
  for (const n of s) {
    if (s.size > 80) return false;
    const x = n % kini.N,
      y = (n - x) / kini.N;
    for (const [a, b] of DIR) if (buka1(x + a, y + b) && buka1(x + a, y) && buka1(x, y + b)) s.add(idx(x + a, y + b));
  }
  return true;
};
/* menaruh item jenis t di petak kosong terdekat, paling jauh R petak. o = item di tanah yang dipindah, u = pembawa yang petaknya dihindari */
/* RM = warna lingkaran item di tanah, mengikuti tiernya. heap = bentuk item t di tanah, belum diberi tempat. t0 = detik permainan saat item itu jatuh, tetap sama walaupun dipindah karena ada bangunan */
const RM = Object.fromEntries(Object.entries(TR).map(([k, o]) => [k, flat(ringG, o.k, 0.9).material])),
  heap = t => {
    const o = { k: 'item', id: 'i' + kini.uid++, type: t, t0: S.time, m: new T.Group() },
      a = mesh(GEO[t]),
      r = new T.Mesh(ringG, RM[ITEM[t].tr]);
    a.scale.setScalar(1.2);
    r.renderOrder = 2;
    r.position.y = 0.12;
    r.scale.setScalar(0.55);
    o.m.add(a, r);
    scene.add(o.m);
    kini.drops.push(o);
    return o;
  },
  lay = (t, x, z, { o, u, R }: any = {}) => {
    const used = new Set([...kini.drops.filter(d => d !== o), ...(u ? [u] : [])].map(d => idx(Math.floor(d.x), Math.floor(d.z)))),
      a = u || { x, z },
      open = free(Math.floor(a.x), Math.floor(a.z));
    let f, g;
    /* petak yang terkurung pohon atau bangunan dilewati, supaya itemnya selalu bisa diambil */
    while ((f = freeNear(x, z, used, R)) && (open ? !search(a.x, a.z, [...f, ...f], 0).ok : shutIn(...f))) {
      g ??= f;
      used.add(idx(...f));
    }
    f ??= g;
    if (!f) return null;
    o ??= heap(t);
    o.x = f[0] + 0.5;
    o.z = f[1] + 0.5;
    o.m.position.set(o.x, Math.max(-0.25, hgt(o.x, o.z)), o.z);
    return o;
  };
/* item yang tidak diambil hilang setelah tune.dropT detik (0 = tidak pernah) dan berkedip selama BLINK detik terakhir. dropLeft = sisa waktunya, offGround = mengangkat item o dari tanah, dan yang sedang menuju ke sana berhenti */
const BLINK = 15,
  dropLeft = o => (tune.dropT > 0 ? Math.max(0, tune.dropT - (S.time - o.t0)) : Infinity),
  dropTx = () => (tune.dropT > 0 ? `hilang setelah ${nanti.lasts(tune.dropT)} kalau tidak diambil` : '');
const offGround = o => {
  scene.remove(o.m);
  kini.drops = kini.drops.filter(d => d !== o);
  kini.sel = kini.sel.filter(e => e !== o);
  if (kini.hover === o) kini.hover = null;
  const l = kini.units.filter(u => u.task?.o === o);
  for (const u of l) idle(u);
  return l;
};
/* satu item diperiksa tiap langkah, bergiliran, supaya tidak ada langkah yang berat */
let giliran = 0;
const stepDrops = () => {
  if (kini.drops.length) pungut(kini.drops[++giliran % kini.drops.length]);
  if (!kini.drops.some(o => dropLeft(o) <= 0)) return;
  for (const o of [...kini.drops])
    if (dropLeft(o) <= 0) {
      puff(o.x, 0.5, o.z, 'dust', 8, 1, 0.08, 2);
      const s = new Set();
      for (const u of offGround(o))
        if (!s.has(u.foe || 0)) {
          s.add(u.foe || 0);
          tell(u, ITEM[o.type].n + ' sudah hilang sebelum sempat diambil.', 5);
        }
    }
};
const fullT = u => {
  const n = slots(u),
    l = openAt(u, n);
  if (!n) return lockS;
  return `${nameOf(u)} hanya bisa membawa ${n} item. ${l ? `Slot berikutnya terbuka di level ${l}.` : 'Letakkan yang lama dulu.'}`;
};
/* rate = seberapa berguna item t untuk pembawa jenis who, sameAt = letak item di bag u yang digantikan t (-1 kalau tidak ada, lihat clashAt) */
/* aura dinilai sama dengan Sabuk Leluhur, supaya keduanya tidak saling menggantikan sendiri */
const rate = (t, who) =>
    ((worn(who, [t], 'aPow') + worn(who, [t], 'aArm')) * 200) / 75 +
    worn(who, [t], 'hp') / 75 +
    worn(who, [t], 'pow') +
    worn(who, [t], 'arm') +
    worn(who, [t], 'vamp') +
    worn(who, [t], 'asp') * 10 +
    worn(who, [t], 'run') * 20 +
    worn(who, [t], 'far') * 1.5 +
    worn(who, [t], 'eva') / 4 +
    worn(who, [t], 'amp') * 0.6 +
    worn(who, [t], 'powL') * 1.5 +
    worn(who, [t], 'cdr') * 4 +
    worn(who, [t], 'dur') * 4 +
    worn(who, [t], 'plus'),
  sameAt = (u, t) => clashAt(u.bag, t, u.bag.length >= slots(u), u.type);
/* mengubah isi bag u lewat f. Persentase HP-nya tetap, jadi memasang atau melepas item HP tidak menyembuhkan dan tidak membunuh */
const rebag = (u, f) => {
  const a = maxHp(u);
  f();
  u.dmg *= maxHp(u) / a;
};
/* letak item yang diganti kalau u mengambil t: dari sameAt, atau item apa pun yang dibawa pasukan kalau slotnya sudah penuh. -1 = masuk ke slot kosong, atau hero yang slotnya penuh */
const swapAt = (u, t) => {
  const i = sameAt(u, t);
  return i < 0 && !U[u.type].hero && u.bag.length && u.bag.length >= slots(u) ? 0 : i;
};
/* ITEM DI TANAH bisa diambil unit mana saja yang disuruh, juga pekerja, mesin, dan kapal. Begitu didapat, heir menentukan siapa yang membawanya. PICK = jarak perpindahannya dari item (petak). canBag = u boleh membawa t, gainOf = tambahan manfaat t untuk u dibanding item yang digantinya, roomFor = u punya tempat tanpa melepas item kelas lain */
/* kembar = letak item yang sama di bag u dan masih bisa ditingkatkan, jadi t menjadi +1 di situ. -1 = tidak ada */
const PICK = 12,
  kembar = (u, t) => u.bag.findIndex(o => gabung(o, t)),
  canBag = (u, t) => slots(u) > 0 && usable(t, u.type) && !u.bag.some(o => dasar(o) === dasar(t) && !gabung(o, t)),
  gainOf = (u, t) => {
    const k = kembar(u, t),
      i = k < 0 ? swapAt(u, t) : k;
    return rate(k < 0 ? t : gabung(u.bag[k], t), u.type) - (i < 0 ? 0 : rate(u.bag[i], u.type));
  },
  roomFor = (u, t) => canBag(u, t) && (sameAt(u, t) >= 0 || u.bag.length < slots(u)),
  freeFor = (u, t) => roomFor(u, t) && (kembar(u, t) >= 0 || sameAt(u, t) < 0),
  fitFor = (u, t) => suits(t, u.type) && gainOf(u, t) > 0;
/* first = unit dengan kunci terkecil, dibandingkan berurutan. nextTo = unit lain yang bisa menerima t dalam PICK petak dari x, z. bestOf = yang paling diuntungkan, lalu hero, lalu yang terdekat */
const first = (l, key) =>
    l
      .map(u => [key(u), u])
      .sort(([a], [b]) => {
        const i = a.findIndex((v, i) => v !== b[i]);
        return i < 0 ? 0 : a[i] - b[i];
      })[0]?.[1],
  nextTo = (u, t, x, z) =>
    kini.units.filter(
      q => q !== u && owner(q, u) && !q.duel && !q.ship && !q.hid && !q.dead && Math.hypot(q.x - x, q.z - z) <= PICK && roomFor(q, t)
    ),
  bestOf = (l, t, x, z) => first(l, q => [-gainOf(q, t), +!U[q.type].hero, Math.hypot(q.x - x, q.z - z)]);
/* pembawa item t yang didapat u: u sendiri kalau cocok, lalu yang cocok di dekatnya, lalu u walaupun tidak cocok, lalu siapa saja di dekatnya yang punya tempat. solo = hanya u yang disuruh, jadi ia boleh melepas item yang lebih baik. null = tidak ada yang bisa membawanya */
const heir = (u, t, x, z, solo?) => {
  const l = nextTo(u, t, x, z),
    swap = canBag(u, t) && swapAt(u, t) >= 0,
    ok = q => freeFor(q, t) || gainOf(q, t) > 0;
  if (roomFor(u, t) && fitFor(u, t)) return u;
  return (
    bestOf(
      l.filter(q => fitFor(q, t)),
      t,
      x,
      z
    ) ||
    ((swap && fitFor(u, t)) || (roomFor(u, t) && ok(u)) ? u : null) ||
    bestOf(l.filter(ok), t, x, z) ||
    (swap && (solo || gainOf(u, t) > 0) ? u : null)
  );
};
const noHeir = (u, t, solo) => {
  const n = ITEM[t].n,
    far = `tidak ada hero atau pasukan yang bisa menerimanya dalam ${PICK} petak.`;
  return u.bag.some(o => dasar(o) === dasar(t))
    ? `${nameOf(u)} sudah membawa ${ITEM[u.bag.find(o => dasar(o) === dasar(t))].n}, tingkat tertinggi.`
    : ITEM[t].hero && !U[u.type].hero
      ? `${n} hanya bisa dibawa ${everyH(t) ? 'hero' : names(ITEM[t].only)}. Pilih heronya, lalu suruh mengambil item ini.`
      : capOf(u.type, u.lv) && !slots(u)
        ? lockS
        : !slots(u)
          ? `Pekerja, mesin, dan kapal tidak bisa membawa item, dan ${far}`
          : !usable(t, u.type)
            ? `${U[u.type].n} tidak bisa membawa ${n}, dan ${far}`
            : solo || U[u.type].hero
              ? fullT(u)
              : 'Yang dipilih sudah membawa item yang sama atau lebih baik.';
};
/* dari beberapa unit yang dipilih, yang mengambil adalah yang tidak sedang mengambil item lain, lalu yang bisa membawa item, lalu yang terdekat */
const fetchItem = (us, o) => {
  const t = o.type,
    mine = us.filter(u => !u.duel),
    solo = mine.length === 1,
    D = u => Math.hypot(u.x - o.x, u.z - o.z);
  if (!mine.length) {
    toast('Unit di duel simulasi tidak bisa mengambil item.');
    return;
  }
  const u = first(
    mine.filter(u => heir(u, t, o.x, o.z, solo)),
    u => [+(u.task?.t === 'take' && u.task.o !== o), +!slots(u), D(u)]
  );
  if (!u) {
    toast(
      noHeir(
        first(mine, u => [+!slots(u), D(u)]),
        t,
        solo
      ),
      5
    );
    return;
  }
  ambil(u, o, { solo });
};
const ambil: (...a: any[]) => void = (u, o, k) => {
    leave(u);
    u.task = { t: 'take', o, n: 0, ...k };
    go(u, box(o), 0, false, [o.x, o.z]);
  },
  /* item terdekat dari u dalam R petak yang ada pembawanya dan belum dituju siapa pun */
  dekatItem: (...a: any[]) => any = (u, R) =>
    first(
      kini.drops.filter(
        o =>
          !o.tar &&
          !(S.time < o.td) &&
          Math.hypot(o.x - u.x, o.z - u.z) <= R &&
          !dituju(o) &&
          (U[u.type].air || tersambung(u.x, u.z, box(o), 0, u.foe || 0)) &&
          heir(u, o.type, o.x, o.z)
      ),
      o => [Math.hypot(o.x - u.x, o.z - u.z)]
    ),
  /* bisa = u sendiri bisa memakai t dan diuntungkan */
  bisa = (u, t) => canBag(u, t) && (freeFor(u, t) || gainOf(u, t) > 0),
  dituju = o => kini.units.some(q => q.task?.o === o),
  /* tombol Ambil semua: tiap item diambil unit terdekat yang bisa memakainya, lalu masing-masing berlanjut ke item berikutnya sampai habis */
  ambilSemua = us => {
    const l = us.filter(u => !u.duel && !u.ship && !u.hid),
      sibuk = new Set();
    for (const o of kini.drops) {
      if (o.tar || dituju(o)) continue;
      const d = u => Math.hypot(u.x - o.x, u.z - o.z),
        dekat = l.filter(u => !sibuk.has(u) && d(u) <= 25).sort((a, b) => d(a) - d(b)),
        u = dekat.find(u => bisa(u, o.type)) || (dekat[0] && heir(dekat[0], o.type, o.x, o.z) ? dekat[0] : null);
      if (!u || !(U[u.type].air || tersambung(u.x, u.z, box(o), 0, u.foe || 0))) continue;
      sibuk.add(u);
      ambil(u, o, { semua: 1 });
    }
    if (!sibuk.size) toast('Tidak ada item yang bisa dibawa di dekat sini.');
    return sibuk.size;
  },
  /* item o gagal diambil sendiri: dicoba lagi nanti, makin lama makin jarang */
  tunda = o => {
    o.gg = (o.gg || 0) + 1;
    o.td = S.time + 20 * o.gg;
  },
  /* pasukan yang sedang diam mengambil sendiri item yang berguna di dekatnya, lalu kembali ke tempatnya. Tidak saat ada musuh di sekitarnya */
  pungut = o => {
    if (o.tar || S.time - o.t0 < 1 || S.time < (o.td || 0)) return;
    let u = null,
      bg = 0,
      bd = 0;
    for (const q of kini.units) {
      if (q.task?.o === o) return;
      const d = Math.hypot(q.x - o.x, q.z - o.z);
      if (d > AUTO || q.task || q.path || q.tn || q.duel || q.camp || q.ship || q.hid || q.dead) continue;
      if (q.foe === 1 || isBot(q.foe || 0) || q.type === 'folk' || q.type === 'worker' || !canBag(q, o.type)) continue;
      const g = gainOf(q, o.type);
      if (g > 0 && (!u || g > bg || (g === bg && d < bd))) {
        u = q;
        bg = g;
        bd = d;
      }
    }
    if (!u || !(U[u.type].air || (los(u.x, u.z, o.x, o.z) && tersambung(u.x, u.z, box(o), 0, u.foe || 0)))) return;
    /* tidak ada yang bisa membawanya: jangan didatangi, supaya tidak bolak-balik ke item yang sama */ if (!heir(u, o.type, o.x, o.z)) {
      tunda(o);
      return;
    }
    if (kini.units.some(q => !q.dead && !q.hid && !mates(q.foe, u.foe) && Math.hypot(q.x - o.x, q.z - o.z) < 9)) return;
    ambil(u, o, { balik: [u.x, u.z] });
  };
/* memasang t di bag r. Item yang sama digabung menjadi +1. Selain itu, item yang digantinya diletakkan di x, z dan menjadi hasilnya */
const give: (...a: any[]) => any = (r, t, x, z) => {
  const k = kembar(r, t);
  if (k >= 0) {
    const a = r.bag[k],
      b = gabung(a, t),
      s = sisa(a, t);
    rebag(r, () => (r.bag[k] = b));
    if (s) lay(s, x, z, { u: r });
    puff(r.x, 0.9, r.z, 'gold', 22, 1.6, 0.07, 4);
    say(r.x, highOf(r) + 1.4, r.z, ITEM[b].n, TR[ITEM[b].tr].k);
    return null;
  }
  const i = swapAt(r, t),
    old = i < 0 ? null : r.bag[i];
  rebag(r, () => {
    if (old) r.bag[i] = t;
    else r.bag.push(t);
  });
  if (old) lay(old, x, z, { u: r });
  puff(r.x, 0.9, r.z, 'gold', 10, 1.2, 0.06, 3);
  say(r.x, highOf(r) + 1.4, r.z, ITEM[t].n, TR[ITEM[t].tr].k);
  return old;
};
const grab = (u, o) => {
  const t = o.type,
    { solo, balik, semua } = u.task || {},
    r = heir(u, t, o.x, o.z, solo);
  idle(u);
  if (!r) {
    if (balik || semua) tunda(o);
    else toast(noHeir(u, t, solo), 5);
    return;
  }
  offGround(o);
  puff(o.x, 0.5, o.z, 'gold', 10, 1.2, 0.06, 3);
  const jadi = kembar(r, t) >= 0 && gabung(r.bag[kembar(r, t)], t),
    old = give(r, t, ...(r === u ? [o.x, o.z] : [r.x, r.z]));
  /* yang disuruh mengambil semuanya lanjut ke item berikutnya, dan yang mengambil sendiri kembali ke tempatnya */
  const lagi = semua && dekatItem(u, 25);
  if (lagi) ambil(u, lagi, { semua });
  else if (balik) move(u, Math.floor(balik[0]), Math.floor(balik[1]), balik);
  toast(
    jadi
      ? `${nameOf(r)} menggabungkan dua ${ITEM[dasar(t)].n} menjadi ${ITEM[jadi].n}. ${itemT(jadi, r.type)}`
      : r === u
        ? `${nameOf(u)} ${old ? `menukar ${ITEM[old].n} dengan` : 'membawa'} ${ITEM[t].n}. ${itemT(t, u.type)}`
        : `${nameOf(u)} mengambil ${ITEM[t].n}, lalu berpindah ke ${nameOf(r)}${old ? `. ${ITEM[old].n} yang lama diletakkan di tanah` : ''}. ${itemT(t, r.type)}`,
    5
  );
};
/* item yang tidak berefek untuk pembawanya berpindah sendiri begitu ada yang cocok dan slotnya kosong di dekatnya. Diperiksa tiap detik */
const handOn = u => {
  for (const t of u.bag)
    if (!rate(t, u.type)) {
      const r = bestOf(
        nextTo(u, t, u.x, u.z).filter(q => fitFor(q, t) && freeFor(q, t)),
        t,
        u.x,
        u.z
      );
      if (r) {
        rebag(u, () => u.bag.splice(u.bag.indexOf(t), 1));
        give(r, t, r.x, r.z);
        toast(`${ITEM[t].n} berpindah dari ${nameOf(u)} ke ${nameOf(r)}. ${itemT(t, r.type)}`, 5);
        return;
      }
    }
};
/* meletakkan item ke-i di petak sebelah pembawanya, bisa diambil lagi oleh siapa saja */
const putItem = (u, i) => {
  const t = u.bag[i];
  const o = lay(t, u.x + Math.sin(u.face) * 0.6, u.z + Math.cos(u.face) * 0.6, { u, R: 4 });
  if (!o) {
    toast('Tidak ada tempat kosong untuk meletakkan item.');
    return;
  }
  o.tar = true;
  rebag(u, () => u.bag.splice(i, 1));
  toast(`${ITEM[t].n} diletakkan di tanah${tune.dropT > 0 ? ', ' + dropTx() : ''}.`);
};
/* yang bisa diberi item ke-i milik u: di dekatnya dan punya tempat atau item yang sama. Yang paling diuntungkan lebih dulu */
const penerima = (u, i) => {
    const t = u.bag[i];
    return t
      ? nextTo(u, t, u.x, u.z)
          .filter(q => freeFor(q, t) && gainOf(q, t) > 0)
          .sort((a, b) => gainOf(b, t) - gainOf(a, t))
          .slice(0, 3)
      : [];
  },
  beri = (u, i, r) => {
    const t = u.bag[i];
    if (!t || !penerima(u, i).includes(r)) return;
    rebag(u, () => u.bag.splice(i, 1));
    give(r, t, r.x, r.z);
    toast(`${ITEM[t].n} diberikan ke ${nameOf(r)}.`);
  };
const spill = u => {
  while (u.bag.length && lay(u.bag[0], u.x, u.z)) u.bag.shift();
};
nanti.spill = spill;

/* hero gugur: jumlah yang jatuh diundi dari odds, itemnya dipilih acak. Hasilnya daftar item yang jatuh, sisanya tetap di bag */
const shed = u => {
  const l = [];
  if (!u.bag.length) return l;
  const p = odds(u.bag.length);
  let r = Math.random() * 100,
    n = 3;
  while (n && (r -= p[n]) >= 0) n--;
  if (!n && u.bag.length > 2) n = 1;
  while (n-- && u.bag.length) {
    const i = Math.floor(Math.random() * u.bag.length);
    if (!lay(u.bag[i], u.x, u.z)) break;
    l.push(...u.bag.splice(i, 1));
  }
  return l;
};
nanti.shed = shed;

/* klik kotak item ke-i di panel */
const bagAct = (u, i) => {
  if (u.duel) toast('Ini duel simulasi, itemnya tidak bisa diletakkan.');
  else if (u.bag[i]) putItem(u, i);
  else
    toast(
      i < slots(u)
        ? `Slot kosong. ${touchy ? 'Ketuk' : 'Klik kanan'} item di tanah untuk mengambilnya.`
        : U[u.type].hero
          ? `Slot ini terbuka di level ${openAt(u, i)}.`
          : lockS
    );
};

nanti.itemT = itemT;
nanti.itemT = itemT;

export {
  bisa,
  BLINK,
  ambilSemua,
  bagAct,
  bagRule,
  beri,
  capOf,
  clashAt,
  dekatItem,
  dropLeft,
  dropTx,
  everyH,
  fetchItem,
  first,
  forT,
  freeFor,
  fxOf,
  gainOf,
  give,
  grab,
  handOn,
  heap,
  heir,
  hitsT,
  itemT,
  kembar,
  kindT,
  lay,
  lockS,
  names,
  offGround,
  openAt,
  penerima,
  putItem,
  rate,
  rebag,
  sameAt,
  shed,
  shutIn,
  sift,
  slots,
  spill,
  stepDrops,
  tunda,
  suits,
  swapAt,
  usable
};
