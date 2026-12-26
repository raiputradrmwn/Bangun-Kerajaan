/* Perintah dasar unit dan pekerjaan pekerja. */
import { KAPAK, MLM } from '../data/malam';
import { kini, nanti } from '../inti/kini';
import { HL } from '../data/bangunan';
import { U, dec } from '../data/unit';
import { NET, berkah, hostile, purse, tune } from '../inti/kerajaan';
import { free, idx, inn } from '../peta/peta';
import { PI, unitModel } from '../gambar/model';
import { tampil } from '../gambar/pasukan';
import { puff } from '../gambar/partikel';
import { box, buka, freeNear, go, los, mid } from '../peta/jalur';
import { depot, nextTree } from './sumberdaya';
import { sfx } from '../suara/bunyi';
import { say, toast } from '../antarmuka/pesan';

/* ===== UNIT ===== */
const leave = u => {
  const k = u.task;
  if (k?.t === 'gold') {
    k.mine.q = k.mine.q.filter(o => o !== u);
    if (k.mine.in === u) k.mine.in = null;
  }
  u.hid = false;
  u.path = null;
};
const idle = u => {
  leave(u);
  u.task = null;
  u.dest = -1;
};
const toDrop = u => {
  const d = depot(u, u.carry.k, u.task.tutup);
  if (!d) {
    idle(u);
    toast('Belum ada tempat setor.');
    return;
  }
  u.drop = d;
  u.task.st = 'ret';
  go(u, box(d), 1);
};
/* jalan ke tempat setor tertutup: coba tempat setor lain yang terdekat, baru menyerah kalau semuanya tertutup */
const setorLain = u => {
  const k = u.task;
  (k.tutup ||= []).push(u.drop);
  if (depot(u, u.carry.k, k.tutup)) toDrop(u);
  else {
    idle(u);
    toast('Jalan ke tempat setor tertutup.');
  }
};
const gold = (u, m) => {
  leave(u);
  u.task = { t: 'gold', mine: m, st: 'go' };
  if (u.carry.n && u.carry.k !== 'wood') toDrop(u);
  else go(u, box(m), 1);
};
const wood = (u, t) => {
  leave(u);
  if (!t) {
    idle(u);
    return;
  }
  u.task = { t: 'wood', tree: t, st: 'go' };
  if (u.carry.k === 'wood' && u.carry.n >= loadOf('wood', u.foe)) toDrop(u);
  else go(u, box(t), 1, true);
};
/* memperbaiki dan membangun: pekerja ingat kegiatan terakhirnya (back: menambang atau menebang, dan membangun kalau sedang memperbaiki) dan kembali ke situ setelah selesai. Sesudah membangun: lihat nextJob */
/* menggarap Sawah atau memancing di Dermaga b: berdiri di tepinya, makanannya masuk sendiri */
const tani = (u, b) => {
  leave(u);
  u.task = { t: 'tani', b, st: 'go' };
  u.t = 0;
  go(u, box(b), 1, true);
};
/* membuka lahan: menebang semua pohon dalam lingkaran L = {x, z, r}. Lebih cepat bersih karena tidak bolak-balik, tetapi kayunya sedikit */
const lahan = (u, L, back?) => {
  const n = new Map();
  for (const o of kini.units) if (o !== u && o.task?.lh && o.task.tree) n.set(o.task.tree, (n.get(o.task.tree) || 0) + 1);
  let t = null,
    m = 1e9;
  for (const o of kini.trees) {
    if (o.dead || Math.hypot(o.x - L.x, o.z - L.z) > L.r) continue;
    const d = Math.hypot(o.x - u.x, o.z - u.z) + 6 * (n.get(o) || 0) + (o === u.buntu ? 99 : 0);
    if (d < m) {
      m = d;
      t = o;
    }
  }
  const b = back === undefined ? (u.task?.lh ? u.task.back : jobOf(u)) : back;
  leave(u);
  if (!t) {
    resume(u, /^(gold|wood|tani|build)$/.test(b?.t) && !b.lh ? b : null);
    return false;
  }
  u.task = { t: 'wood', tree: t, st: 'go', lh: L, back: b?.lh ? null : b };
  go(u, box(t), 1, true);
  return true;
};
const job = (t, u, b) => {
    const p = jobOf(u),
      q = p?.t === 'fix' ? p.back : p,
      back =
        t === 'build'
          ? q?.t === 'build'
            ? q.back
            : /^(gold|wood|tani)$/.test(q?.t)
              ? q
              : null
          : /^(gold|wood|tani|build)$/.test(q?.t)
            ? q
            : null;
    leave(u);
    u.task = { t, b, st: 'go', back, n: 0 };
    walkTo(u, b);
  },
  build = (u, b) => job('build', u, b),
  fix = (u, b) => {
    if (b.k === 'unit') dock(b);
    job('fix', u, b);
  };
/* pekerja juga memperbaiki mesin dan kapal, dengan kecepatan dan persentase biaya yang sama seperti bangunan. broken = mesin atau kapal sendiri yang rusak. mends = perintah unit us ke e berarti memperbaiki; Kapal Udara hanya kalau semua yang dipilih pekerja, selain itu berarti naik kapal. dock = kapal diam yang melayang di atas hutan atau laut menepi dulu ke tanah kosong. walkTo, close = mendekat, dan sudah cukup dekat untuk bekerja */
const broken = e => !!U[e.type].mach && e.foe !== 1 && !e.duel && !e.ship && e.dmg > 1e-6,
  mends = (e, us) =>
    e?.k === 'unit' &&
    !hostile(e) &&
    broken(e) &&
    us.some(u => u.type === 'worker') &&
    (!U[e.type].hold || us.every(u => u.type === 'worker'));
const dock: (...a: any[]) => any = s => {
  if (!U[s.type].air || s.task || free(Math.floor(s.x), Math.floor(s.z))) return;
  const f = freeNear(s.x, s.z);
  if (f) move(s, 0, 0, [f[0] + 0.5, f[1] + 0.5]);
};
const walkTo = (u, b) => go(u, box(b), b.k === 'unit' && U[b.type].air ? 2 : 1, true),
  close = (u, b) => (b.k === 'unit' && U[b.type].air ? Math.hypot(b.x - u.x, b.z - u.z) <= 3 : adjTo(u, b));
const resume = (u, k) => (k ? onJob(u, k) : idle(u));
/* perbaikan k selesai: kalau semua bangunan harus diperbaiki (all), u lanjut ke bangunan rusak berikutnya, selain itu kembali ke kegiatan terakhirnya.
   hurtBy = bangunan rusak milik pihak u dalam r petak. Yang belum banyak pekerjanya didahulukan, lalu yang terdekat, supaya pekerjanya terbagi */
const FIXR = 60,
  hurtBy = (u, r = FIXR) => {
    let o = null,
      s = 1e9;
    for (const b of kini.blds) {
      if (!b.done || !(b.dmg > 0) || b.duel || (b.foe || 0) !== (u.foe || 0)) continue;
      const d = nanti.away(b, u.x, u.z);
      if (d > r) continue;
      const v = d + 40 * kini.units.filter(w => w !== u && jobOf(w)?.t === 'fix' && jobOf(w).b === b).length;
      if (v < s) {
        s = v;
        o = b;
      }
    }
    return o;
  };
const nextFix = (u, k) => {
  const b = k.all && hurtBy(u);
  if (b) {
    fix(u, b);
    u.task.all = 1;
  } else resume(u, k.back);
};
/* pekerja menghindar (task run): tiap serangan membuatnya lari lo sampai hi petak menjauhi penyerangnya. Serangan berikutnya menambah jarak yang belum ditempuh, paling jauh max petak. Kalau sudah wait detik tidak diserang, pekerjaan sebelumnya (job) dilanjutkan. Yang sedang menjalankan perintah jalan, naik kapal, atau mengambil item tidak dibelokkan. jobOf = pekerjaan u, juga saat sedang menghindar.
   shy di U (Kapal Udara) = menjauh sekian petak dengan cara yang sama, tetapi terbang lurus dan tetap di tempat barunya. Yang mengikuti hero kembali menyusul setelah wait detik tidak diserang */
const RUN = { lo: 1, hi: 2, max: 4, wait: 3 },
  jobOf = u => (u.task?.t === 'run' ? u.task.job : u.task),
  works = (u, t) => jobOf(u)?.t === t;
const flee = (u, by) => {
  const k = u.task,
    r = k?.t === 'run',
    y = U[u.type].shy,
    lo = y || RUN.lo,
    hi = y || RUN.hi;
  if (u.hid || u.ship || u.duel || (k && !r && !(y ? k.t === 'fol' : /^(gold|wood|tani|build|fix)$/.test(k.t)))) return;
  const p = r && u.path?.[u.path.length - 1],
    D = Math.min(Math.max(RUN.max, lo), lo + Math.random() * (hi - lo) + (p ? Math.hypot(p[0] - u.x, p[1] - u.z) : 0)),
    dx = u.x - by.x,
    dz = u.z - by.z,
    a = Math.hypot(dx, dz) > 0.05 ? Math.atan2(dz, dx) : Math.random() * 2 * PI;
  let q = null;
  for (const d of [D, (D + lo) / 2, lo]) {
    for (const o of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
      const x = u.x + Math.cos(a + o) * d,
        z = u.z + Math.sin(a + o) * d;
      if (y ? x >= 1 && z >= 1 && x <= kini.N - 1 && z <= kini.N - 1 : inn(Math.floor(x), Math.floor(z)) && los(u.x, u.z, x, z)) {
        q = [x, z];
        break;
      }
    }
    if (q) break;
  }
  /* terkepung: tetap di tempat dan tetap bekerja */ if (!q) return;
  const job = y ? null : jobOf(u),
    [i, j] = q.map(Math.floor);
  leave(u);
  u.task = { t: 'run', job };
  go(u, [i, j, i, j], 0, false, q);
};
/* u melanjutkan pekerjaan k yang tadi ditinggalkan */
const onJob = (u, k) => {
  leave(u);
  u.task = k || null;
  if (!k) {
    idle(u);
    return;
  }
  if (k.st === 'ret' && u.carry.n && depot(u, u.carry.k)) {
    toDrop(u);
    return;
  }
  if (k.t === 'gold') gold(u, k.mine);
  else if (k.t === 'tani') kini.blds.includes(k.b) ? tani(u, k.b) : idle(u);
  else if (k.lh) lahan(u, k.lh, k.back);
  else if (k.t === 'wood') wood(u, k.tree.dead ? nextTree(k.tree.x, k.tree.z, u.foe) : k.tree);
  else if (k.t === 'fix') {
    if (kini.units.includes(k.b) || kini.blds.includes(k.b)) {
      fix(u, k.b);
      u.task.all = k.all;
    } else nextFix(u, k);
  } else if (kini.blds.includes(k.b) && !k.b.done && !k.b.rel) build(u, k.b);
  else nextJob(u);
};
const move: (...a: any[]) => any = (u, x, z, ex) => {
  leave(u);
  u.task = { t: 'move' };
  go(u, [x, z, x, z], 0, false, ex);
};
const addUnit: (...a: any[]) => any = (type, x, z) => {
  const u = {
    k: 'unit',
    id: 'u' + kini.uid++,
    type,
    x,
    z,
    h: 1.3,
    dmg: 0,
    cd: 0,
    sw: 0,
    alt: 0,
    ship: null,
    w0: Math.random() * 6,
    face: 0.5,
    carry: { k: 'gold', n: 0 },
    task: null,
    path: null,
    dest: -1,
    todo: [],
    t: 0,
    lv: 1,
    xp: 0,
    free: 0,
    bag: [],
    sc: 0,
    hits: 0,
    rst: 0,
    rn: 0,
    w: Math.random() * 6,
    m: unitModel(type)
  };
  tampil(u.m);
  kini.units.push(u);
  return nanti.paint(u);
};
const adjTo = (u, e) => {
  const r = box(e),
    i = Math.floor(u.x),
    j = Math.floor(u.z);
  return Math.max(r[0] - i, i - r[2], r[1] - j, j - r[3]) <= 1;
};
const look = (u, e) => {
  const [x, z] = mid(e);
  u.face = Math.atan2(x - u.x, z - u.z);
};
const fell = (t, u) => {
  t.dead = true;
  t.fall = 0;
  t.dir = Math.atan2(t.x - u.x, t.z - u.z);
  kini.occ[idx(t.i, t.j)] = null;
  buka(t.i, t.j);
  falling.add(t);
  nanti.miniBase(t.i, t.j);
  kini.sel = kini.sel.filter(e => e !== t);
  puff(t.x, 1.2, t.z, 'leaf', 10, 1.2, 0.1, 3);
};
const falling: Set<any> = new Set(),
  shaking: Set<any> = new Set();
/* loadOf = isi sekali angkut pihak f, k = gold atau wood. Di tambang lamanya tetap tune.mineT. Di pohon tetap 5 ayunan, tetapi ayunannya makin cepat mengikuti HL.chop: axeR = ayunan per detik pekerja u, diingat (u.ax) sampai ayunan berikutnya supaya level Balai tidak dicari tiap langkah. axe5 = kayu dari ayunan berikutnya untuk pekerja yang sudah membawa c dari isi penuh l */
const isiAngkut = (k, f) => (k === 'coal' ? 8 : tune[k + 'Load']) + (HL[nanti.hallLv(f)]?.[k === 'wood' ? 'loadW' : 'load'] || 0),
  loadOf = (k, f) =>
    kini.mlm
      ? Math.round(isiAngkut(k, f) * (k === 'gold' ? MLM.angkut : k === 'wood' ? MLM.angkutKayu : 1)) +
        berkah(k === 'coal' ? 'bara' : k === 'wood' ? 'kayu' : 'tambang', f)
      : isiAngkut(k, f),
  axeR = u => u.ax || (u.ax = (5 / (HL[nanti.hallLv(u.foe)] || HL[1]).chop) * (purse(u.foe).kapak ? KAPAK.v : 1)),
  axe5 = (l, c) => {
    for (let i = 1; i <= 5; i++) {
      const v = Math.round((l * i) / 5);
      if (v > c) return v - c;
    }
    return 0;
  },
  plusT = n => {
    const o = HL[n],
      l = [o.load && `+${o.load} emas`, o.loadW && `+${o.loadW} kayu`].filter(Boolean);
    return (l.length ? `, sekali angkut ${l.join(' dan ')}` : '') + (o.chop !== HL[1].chop ? `, potong kayu ${dec(o.chop)} detik` : '');
  };
const deposit = u => {
  const n = u.carry.n,
    k = u.carry.k,
    [x, z] = mid(u.drop);
  purse(u.foe)[k] += n;
  u.carry.n = 0;
  if (!u.foe && !NET.proxy) sfx(k === 'wood' ? 'log' : 'coin', x, z);
  say(x, u.drop.h + 0.3, z, '+' + n, k === 'gold' ? '#ffe07a' : k === 'coal' ? '#c9ced6' : '#ffd9a6');
};
const nextJob = u => {
  const k = u.task,
    b = k.b;
  while (u.todo.length) {
    const n = u.todo.shift();
    if (kini.blds.includes(n) && !n.done && !n.rel) {
      build(u, n);
      return;
    }
  }
  if (!b.done) {
    resume(u, k.back);
    return;
  }
  /* di Bertahan Malam tiap pekerja punya tugas: selesai membangun ia kembali ke tugasnya, dan pembagiannya diatur lagi */ if (
    kini.mlm &&
    u.pr
  ) {
    u.pin = 0;
    resume(u, k.back?.t === 'build' ? null : k.back);
    return;
  }
  if (b.type === 'mill') {
    wood(u, nextTree(u.x, u.z, u.foe));
    return;
  }
  if (b.type === 'sawah' || b.type === 'dermaga') {
    tani(u, b);
    return;
  }
  if (b.type === 'pos') {
    const m = kini.mines.filter(m => m.gold > 0 && nanti.gapTo(m, b.i, b.j, b.s) <= 4)[0];
    if (m) {
      gold(u, m);
      return;
    }
  }
  /* Balai di dekat tambang: langsung menambang di situ */
  if (b.type === 'hall') {
    const m = kini.mines
      .filter(m => m.gold > 0 && nanti.gapTo(m, b.i, b.j, b.s) <= nanti.hallR())
      .sort((p, q) => nanti.gapTo(p, b.i, b.j, b.s) - nanti.gapTo(q, b.i, b.j, b.s))[0];
    if (m) {
      gold(u, m);
      return;
    }
  }
  /* bangunan lain: kembali ke tambang atau pohon yang tadi ditinggalkan. Yang tadinya menganggur berdiri di depan pintu bangunan (sisi +z) dan menunggu perintah */
  if (k.back) {
    resume(u, k.back);
    return;
  }
  const used = new Set(
      kini.units.filter(o => o !== u && !U[o.type].air).map(o => (o.dest >= 0 ? o.dest : idx(Math.floor(o.x), Math.floor(o.z))))
    ),
    f = freeNear(b.i + b.s / 2, b.j + b.s + 0.8, used);
  if (f) move(u, ...f);
  else idle(u);
};

export {
  FIXR,
  RUN,
  addUnit,
  adjTo,
  axe5,
  axeR,
  broken,
  build,
  close,
  deposit,
  dock,
  falling,
  fell,
  fix,
  flee,
  gold,
  hurtBy,
  idle,
  jobOf,
  lahan,
  leave,
  loadOf,
  look,
  mends,
  move,
  nextFix,
  nextJob,
  onJob,
  plusT,
  resume,
  shaking,
  tani,
  setorLain,
  toDrop,
  walkTo,
  wood,
  works
};
