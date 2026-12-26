/* Jurus khusus monster besar. */
import { kini, nanti } from '../inti/kini';
import * as T from 'three';
import { fmt } from '../inti/dasar';
import { MONS, ROAM, U, dec, per } from '../data/unit';
import { hgt, idx } from '../peta/peta';
import { PI } from '../gambar/model';
import { scene } from '../gambar/adegan';
import { flat, puff } from '../gambar/partikel';
import { freeNear } from '../peta/jalur';
import { tellTo } from '../main/sumberdaya';
import { sfx } from '../suara/bunyi';
import { say } from '../antarmuka/pesan';
import { addUnit } from '../main/unit';
import { bakat, burst, dmgOf, gear, highOf, hpOf, hurt, kv, listing, maxHp } from './hp';

/* ===== PUKULAN RETAKAN ===== untuk monster yang punya crH di U.
   crN = berapa batas HP yang sudah dilewati u. u.crk = berapa yang sudah dipakai memukul, jadi selama crN lebih besar, pukulan berikutnya meretakkan tanah. HP yang pulih melewati batasnya membuat batas itu bisa terpicu lagi.
   cracks = retakan di tanah: t = sisa waktunya, c = detik sampai kena lagi, dm = kerusakannya. Tetap ada walaupun pembuatnya sudah kalah. Tidak ikut disimpan */
const crAt = (d, h) => (!d.crH || h > d.crH || h <= 0 ? 0 : Math.floor((d.crH - h) / d.crS) + 1),
  /* monster raid tidak memakai skill ini, hanya yang tinggal di sarang */ crN = u => (u.raid == null ? crAt(U[u.type], hpOf(u)) : 0),
  crackT = d =>
    d.crH
      ? `Pukulan Retakan: saat HP-nya sampai ${fmt(d.crH)}, lalu tiap berkurang ${fmt(d.crS)} lagi, pukulan berikutnya ${dec(d.crM)} kali lebih kuat (${nanti.num(d.dmg * d.crM)}) dan meretakkan tanah dalam radius ${dec(d.crR)} petak selama ${dec(d.crT)} detik. Yang masih berdiri di atas retakan terkena ${nanti.num(d.dmg)} tiap ${dec(d.crC)} detik. Tidak berlaku saat raid.`
      : '';
/* celah bergerigi yang mengikuti tinggi tanah di x, z. l = daftar garis, tiap titiknya [x, z, setengah lebar] */
const crackG = (x, z, l, y) => {
  const P = [],
    at = (a, b) => [a, Math.max(-0.25, hgt(x + a, z + b)) + y, b];
  for (const g of l)
    for (let i = 1; i < g.length; i++) {
      const [a, b, p] = g[i - 1],
        [c, d, q] = g[i],
        n = Math.hypot(c - a, d - b) || 1,
        u = (d - b) / n,
        v = (a - c) / n,
        A = at(a + u * p, b + v * p),
        B = at(a - u * p, b - v * p),
        C = at(c + u * q, d + v * q),
        E = at(c - u * q, d - v * q);
      P.push(...A, ...B, ...C, ...C, ...B, ...E);
    }
  const o = new T.BufferGeometry();
  o.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  return o;
};
const cracks = [],
  dropCrack = i => {
    const [c] = cracks.splice(i, 1);
    scene.remove(c.m);
    for (const o of c.m.children) {
      o.geometry.dispose();
      o.material.dispose();
    }
  };
const crack = (u, x, z) => {
  nanti.evt(4, u, x, z);
  const d = U[u.type],
    r = d.crR,
    l = [],
    m = new T.Group(),
    put = (g, c, o, n) => {
      const q = flat(g, c, o);
      q.material.side = T.DoubleSide;
      q.renderOrder = n;
      m.add(q);
    };
  for (let k = 0, n = 7, q = Math.random() * 6; k < n; k++) {
    let a = q + ((k + (Math.random() - 0.5) * 0.5) / n) * 2 * PI;
    const g = [[0, 0, 0.1]];
    for (let i = 1; i < 6; i++) {
      a += (Math.random() - 0.5) * 0.75;
      const e = (r * 0.97 * i) / 5;
      g.push([Math.sin(a) * e, Math.cos(a) * e, 0.1 * (1 - i / 5) + 0.012]);
    }
    l.push(g);
    /* satu cabang pendek */ const [bx, bz] = g[3],
      b = a + (k % 2 ? 0.7 : -0.7);
    l.push([
      [bx, bz, 0.045],
      [bx + Math.sin(b) * r * 0.2, bz + Math.cos(b) * r * 0.2, 0.03],
      [bx + Math.sin(b + 0.4) * r * 0.34, bz + Math.cos(b + 0.4) * r * 0.34, 0.008]
    ]);
  }
  /* alas gelap selebar daerah yang kena */ const o = new T.RingGeometry(0, r, 36, 3).rotateX(-PI / 2),
    v = o.attributes.position;
  for (let i = 0; i < v.count; i++) v.setY(i, Math.max(-0.25, hgt(x + v.getX(i), z + v.getZ(i))) + 0.05);
  put(o, '#2b1a10', 0.34, 1);
  put(crackG(x, z, l, 0.065), '#1d1410', 0.9, 2);
  put(
    crackG(
      x,
      z,
      l.map(g => g.map(([a, b, p]) => [a, b, p * 0.45])),
      0.075
    ),
    '#ff9a3c',
    1,
    3
  );
  m.position.set(x, 0, z);
  scene.add(m);
  cracks.push({ m, u, x, z, dm: dmgOf(u), t: d.crT, c: d.crC, a: 0 });
  sfx('blast', x, z);
  puff(x, 0.3, z, 'chip', 20, 2.4, 0.12);
  puff(x, 0.3, z, 'dust', 16, 2.4, 0.17, 4);
  say(u.x, highOf(u) + 1.6, u.z, 'Retakan!', '#ffc38a');
};
const stepCracks = dt => {
  for (let i = cracks.length; i--;) {
    const k = cracks[i],
      d = U[k.u.type];
    k.t -= dt;
    if ((k.c -= dt) < 1e-6) {
      k.c += d.crC;
      burst({ area: d.crR, bm: d.bm }, k.dm, k.u, null, k.x, k.z);
      sfx('slam', k.x, k.z);
      puff(k.x, 0.2, k.z, 'chip', 12, 2, 0.09);
      puff(k.x, 0.2, k.z, 'fire', 6, 1.6, 0.08);
    }
    if (k.t < 1e-6) dropCrack(i);
  }
};
/* ===== KEMARAHAN JENDRAL ===== fury = sedang marah, tetap begitu sampai ia kalah walaupun HP-nya pulih. furyOf = tambahan k (aPow atau aArm) untuk monster u dari jendral marah di dekatnya. Beberapa jendral tidak menumpuk. Monster raid tidak memakai dan tidak mendapatnya */
const wrath = (u, now?) => {
    const d = U[u.type];
    if (u.fury || !d.raH || u.raid != null || (!now && hpOf(u) > d.raH)) return;
    u.fury = true;
    roar(u);
  },
  /* orc u baru saja kalah: jendral sesarangnya marah */ avenge = u => {
    if (u.den != null && furyFor(u.type))
      for (const h of kini.units) if (h !== u && !h.dead && h.den === u.den && U[h.type].raTo?.includes(u.type)) wrath(h, true);
  },
  furyFor = t => MONS.some(m => U[m].raTo?.includes(t));
nanti.wrath = wrath;

const furyOf = (u, k) => {
  if (u.raid != null || !furyFor(u.type)) return 0;
  let v = 0;
  for (const h of kini.units) {
    if (!h.fury || h.dead) continue;
    const d = U[h.type];
    if (d[k] > v && d.raTo.includes(u.type) && Math.hypot(h.x - u.x, h.z - u.z) <= d.raR) v = d[k];
  }
  return v;
};
nanti.furyOf = furyOf;

/* tampilannya, juga di layar teman (kejadian 7 dan 6) */
const roar = u => {
  nanti.evt(7, u);
  say(u.x, highOf(u) + 1.8, u.z, 'Kemarahan Jendral!', '#ff9b7a');
  sfx('blast', u.x, u.z);
  puff(u.x, 1, u.z, 'fire', 24, 2.6, 0.11, 3);
  puff(u.x, 0.3, u.z, 'dust', 18, 2.6, 0.17, 4);
};
const axe = (u, e) => {
  nanti.evt(6, u, e);
  u.sw = 1;
  say(u.x, highOf(u) + 1.8, u.z, 'Hantaman Kampak Orc!', '#ffc38a');
  sfx('slam', e.x, e.z);
  puff(e.x, highOf(e) * 0.7, e.z, 'fire', 10, 1.8, 0.09);
  puff(e.x, 0.3, e.z, 'chip', 12, 2, 0.09);
};
/* axN = berapa batas HP Hantaman Kampak Orc yang sudah dilewati u, axk = yang sudah dipakai, axT = sisa detik sampai hantaman keduanya mendarat. Kalau saat itu tidak ada lawan dalam jangkauan, hantamannya menunggu serangan berikutnya */
const axN = u => {
    const d = U[u.type],
      h = hpOf(u);
    return !d.axH || u.raid != null || h > d.axH || h <= 0 ? 0 : Math.floor((d.axH - h) / Math.max(1, d.axS)) + 1;
  },
  axL = d => {
    const l = [];
    for (let h = d.axH; h > 0 && l.length < 9; h -= Math.max(1, d.axS)) l.push(fmt(h));
    return listing(l);
  };
const stepAxe = (u, dt) => {
  if ((u.axT -= dt) > 1e-6) return;
  u.axT = 0;
  if (u.dead || axN(u) <= (u.axk || 0)) return;
  const d = U[u.type],
    k = u.task,
    e = nanti.seek(u, d.rg + 1.2) || (k?.t === 'atk' && k.on && !k.e.dead ? k.e : null);
  if (!e) return;
  u.axk = (u.axk || 0) + 1;
  axe(u, e);
  hurt(e, d.axD, u);
};
/* ===== BOLA API DAN GESITAN ===== ballN = berapa kali HP u sudah berkurang baS, fbk = bola api yang sudah ditembakkan. Selama masih kurang, bola berikutnya keluar begitu targetnya terjangkau, di luar serangan biasanya. fbt = jeda pendek antar bola kalau beberapa batas terlewati sekaligus. agile = sedang gesit, tetap begitu sampai ia kalah walaupun HP-nya pulih */
const ballN = u => {
  const d = U[u.type],
    h = hpOf(u);
  return !d.baS || u.raid != null || h <= 0 ? 0 : Math.floor((maxHp(u) - h) / d.baS + 1e-6);
};
/* tampilannya, juga di layar teman (kejadian 8 dan 9) */
const fireball = (u, e) => {
  nanti.evt(8, u, e);
  const d = U[u.type],
    [k, y] = d.mo || [0.7, -0.9];
  u.sw = 1;
  nanti.shoot(
    u,
    { shot: 'flame', area: d.baR, aa: d.aa, bm: d.bm, ss: (d.ss || 1) * 2.1, sp: 9, fb: 1 },
    e,
    d.baD,
    u.x + Math.sin(u.face) * k,
    Math.max(0.6, u.alt + y),
    u.z + Math.cos(u.face) * k
  );
  say(u.x, highOf(u) + 1.6, u.z, ballNm(d) + '!', '#ffb26b');
};
const breeze = u => {
  nanti.evt(9, u);
  say(u.x, highOf(u) + 1.6, u.z, 'Gesitan!', '#c8f58a');
  puff(u.x, highOf(u), u.z, 'leaf', 22, 2.6, 0.09, 3);
};
const nimble = u => {
  const d = U[u.type];
  if (u.agile || !d.swH || u.raid != null || hpOf(u) > d.swH) return;
  u.agile = true;
  breeze(u);
};
nanti.nimble = nimble;

const stepBall = (u, dt) => {
  if (u.fbt > 0) {
    u.fbt -= dt;
    if (u.fbt > 1e-6) return;
  }
  const k = u.task;
  if (k?.t !== 'atk' || !k.on || k.e.dead || k.e.hid || ballN(u) <= (u.fbk || 0)) return;
  u.fbk = (u.fbk || 0) + 1;
  u.fbt = 0.6;
  fireball(u, k.e);
};
const ballNm = d => d.baN || 'Bola Api',
  hideNm = d => d.hdN || 'Kulit Kuat';
const ballT = d =>
  [
    d.baS
      ? `${ballNm(d)}: tiap HP-nya berkurang ${fmt(d.baS)}, menembakkan satu bola api ke targetnya yang mengenai semua lawan dalam ${dec(d.baR)} petak sebesar ${nanti.num(d.baD)}.`
      : '',
    d.swH ? `Gesitan: saat HP-nya sampai ${fmt(d.swH)}, jeda serangannya menjadi ${dec(d.swC)} detik sampai ${d.n} kalah.` : ''
  ]
    .filter(Boolean)
    .join(' ');
/* ===== SERUDUKAN DAN KULIT KUAT ===== ramN = berapa kali HP u sudah berkurang rmS, rmk = serudukan yang sudah dipakai. Yang belum terpakai menunggu sampai ada lawan di dekatnya. rmt = jeda pendek antar serudukan. hard = kulitnya sedang keras, tetap begitu sampai ia kalah walaupun HP-nya pulih. lg = gerakan menerjang ke depan, hanya tampilan */
const ramN = u => {
  const d = U[u.type],
    h = hpOf(u);
  return !d.rmS || u.raid != null || h <= 0 ? 0 : Math.floor((maxHp(u) - h) / d.rmS + 1e-6);
};
/* tampilannya, juga di layar teman (kejadian 10 dan 11) */
const butt = (u, e) => {
  nanti.evt(10, u, e);
  u.sw = 1;
  u.lg = 1;
  u.face = Math.atan2(e.x - u.x, e.z - u.z);
  say(u.x, highOf(u) + 1.6, u.z, 'Serudukan!', '#ffb26b');
  sfx('slam', e.x, e.z);
  puff(u.x, 0.3, u.z, 'dust', 14, 2.2, 0.18, 4);
  puff(e.x, 0.4, e.z, 'dust', 18, 2.8, 0.2, 4);
  puff(e.x, highOf(e) * 0.7, e.z, 'chip', 14, 2.2, 0.1);
};
const crust = u => {
  nanti.evt(11, u);
  say(u.x, highOf(u) + 1.6, u.z, hideNm(U[u.type]) + '!', '#e3d3b4');
  sfx('slam', u.x, u.z);
  puff(u.x, highOf(u) * 0.6, u.z, 'chip', 26, 2.4, 0.12);
  puff(u.x, 0.3, u.z, 'dust', 14, 2.2, 0.16, 4);
};
const harden = u => {
  const d = U[u.type];
  if (u.hard || !d.hdH || u.raid != null || hpOf(u) > d.hdH) return;
  u.hard = true;
  crust(u);
};
nanti.harden = harden;

const stepRam = (u, dt) => {
  if (u.rmt > 0) {
    u.rmt -= dt;
    if (u.rmt > 1e-6) return;
  }
  if (u.task?.t !== 'atk' || ramN(u) <= (u.rmk || 0)) return;
  const d = U[u.type],
    e = nanti.seek(u, d.rg + 1.2);
  if (!e) return;
  u.rmk = (u.rmk || 0) + 1;
  u.rmt = 0.6;
  butt(u, e);
  hurt(e, d.rmD * ((e.s > 1 && d.bm) || 1), u);
};
/* cld = sudah memanggil, supaya hanya sekali seumur hidupnya walaupun HP-nya sempat pulih. Yang dipanggil menghuni sarang yang sama, jadi sarang itu baru habis setelah mereka juga kalah */
const litter = u => {
  const d = U[u.type];
  if (u.cld || !d.clH || !(d.clN > 0) || u.raid != null || hpOf(u) > d.clH) return;
  u.cld = true;
  const used = new Set(),
    h = u.hm || [u.x, u.z];
  for (let k = 0; k < d.clN; k++) {
    const a = u.face + (k % 2 ? -1 : 1) * (1.05 + Math.floor(k / 2) * 0.6),
      R = (d.body || d.r) + (U[d.clT].air ? 2.6 : 1.1),
      f = freeNear(u.x + Math.sin(a) * R, u.z + Math.cos(a) * R, used, 8);
    if (!f) continue;
    used.add(idx(...f));
    const v = nanti.enlist(addUnit(d.clT, f[0] + 0.5, f[1] + 0.5)),
      q = (k % 2 ? -1 : 1) * (1.4 + Math.floor(k / 2) * 0.8);
    Object.assign(v, { den: u.den, hm: [h[0] + q, h[1]], face: u.face, cd: 0.5 });
    puff(v.x, 0.5, v.z, 'dust', 12, 1.4, 0.14, 3);
    const e = nanti.seek(v, ROAM);
    if (e) nanti.attack(v, e, v.hm);
  }
  squeal(u);
};
nanti.litter = litter;

/* tulisannya, juga di layar teman (kejadian 12) */
const squeal = u => {
  u.cld = true;
  nanti.evt(12, u);
  say(u.x, highOf(u) + 2.3, u.z, `Memanggil ${U[U[u.type].clT].n}!`, '#ffd9a0');
  sfx('blast', u.x, u.z);
  puff(u.x, 0.4, u.z, 'dust', 16, 2.6, 0.17, 4);
};
const beastT = d =>
  [
    d.rmS
      ? `Serudukan: tiap HP-nya berkurang ${fmt(d.rmS)}, menyeruduk target terdekat sebesar ${nanti.num(d.rmD)}${d.bm ? `, ke bangunan ${nanti.num(d.rmD * d.bm)}` : ''}, di luar serangan biasanya.`
      : '',
    d.hdH ? `${hideNm(d)}: saat HP-nya sampai ${fmt(d.hdH)}, menahan ${dec(d.hdA)} dari tiap serangan sampai ${d.n} kalah.` : '',
    d.clH && d.clN > 0 ? `Saat HP-nya sampai ${fmt(d.clH)}, memanggil ${d.clN} ${U[d.clT].n}, sekali saja.` : ''
  ]
    .filter(Boolean)
    .join(' ');
/* keterangan lengkap skill monster, untuk bagan di peta pengembangan */
const skillT = d =>
  [crackT, nanti.cryT, furyT, ballT, heatT, beastT]
    .map(f => f(d))
    .filter(Boolean)
    .join(' ');
/* ===== HAWA PANAS ===== hwN = berapa batas HP yang sudah dilewati u, hwk = yang sudah dipakai, hwt = sisa waktunya (detik). Kalau terpicu lagi saat masih aktif, waktunya ditambah dan tidak menumpuk. Areanya ikut bergerak bersama u */
const hwN = u => {
    const d = U[u.type],
      h = hpOf(u);
    return !d.hwH || u.raid != null || h <= 0 || h > d.hwH ? 0 : 1 + (d.hwS > 0 ? Math.floor((d.hwH - h) / d.hwS + 1e-6) : 0);
  },
  heatL = d => {
    const l = [];
    for (let h = d.hwH; h > 0 && l.length < 9; h -= d.hwS > 0 ? d.hwS : 1e9) l.push(fmt(h));
    return listing(l);
  };
const inHeat = u => {
  const R = U[u.type].hwR,
    ok = o => o !== u && !o.dead && !o.hid && !o.ship && !o.duel === !u.duel && !U[o.type]?.hwI && nanti.away(o, u.x, u.z) <= R;
  return [...kini.units.filter(ok), ...kini.blds.filter(ok)];
};
const sear = u => {
  const d = U[u.type],
    n = hwN(u);
  if (n <= (u.hwk || 0)) return;
  u.hwt = Math.max(0, u.hwt || 0) + (n - (u.hwk || 0)) * d.hwT;
  u.hwk = n;
  flare(u);
  for (const f of new Set(inHeat(u).map(o => o.foe || 0)))
    if (f !== 1)
      tellTo(
        f,
        `${d.n} memancarkan Hawa Panas selama ${nanti.num(d.hwT)} detik. Semua yang ada dalam ${dec(d.hwR)} petak darinya terkena ${nanti.num(d.hwD)} tiap detik.`,
        5
      );
};
nanti.sear = sear;

/* tulisannya, juga di layar teman (kejadian 13) */
const flare = u => {
  nanti.evt(13, u);
  u.sw = 1;
  say(u.x, highOf(u) + 1.6, u.z, 'Hawa Panas!', '#ff9a5c');
  sfx('blast', u.x, u.z);
  puff(u.x, 1, u.z, 'fire', 40, 4, 0.14, 3);
};
/* kena tiap detik penuh. Monster lain tidak membalas naganya, dan yang mati hanya karena panasnya (scald tanpa penyerang) tidak memberi apa-apa */
const stepHeat = (u, dt) => {
  const a = Math.ceil(u.hwt - 1e-6);
  u.hwt -= dt;
  const b = Math.ceil(u.hwt - 1e-6);
  if (u.hwt < 1e-6) u.hwt = 0;
  if (b < a)
    for (const o of inHeat(u)) {
      if (o.dead) continue;
      const m = o.foe === 1;
      if (m) o.scald = true;
      hurt(o, U[u.type].hwD, m ? undefined : u);
      if (u.dead) return;
    }
};
const heatT = d =>
  d.hwH
    ? `Hawa Panas: saat HP-nya sampai ${heatL(d)}, semua yang ada dalam ${dec(d.hwR)} petak darinya terkena ${nanti.num(d.hwD)} kerusakan tiap detik selama ${nanti.num(d.hwT)} detik, termasuk bangunan, kapal, dan monster lain${MONS.some(t => U[t].hwI) ? `, kecuali ${listing(MONS.filter(t => U[t].hwI).map(t => U[t].n))}` : ''}.`
    : '';
const furyT = d =>
  d.raH
    ? `Kemarahan Jendral: saat salah satu orc di sarangnya dikalahkan atau HP-nya sampai ${fmt(d.raH)}, aura ${dec(d.raR)} petak memberi ${listing(d.raTo.map(t => U[t].n))} tambahan ${dec(d.aPow)} serangan dan menahan ${dec(d.aArm)} kerusakan dari tiap serangan, sampai ${d.n} kalah. Hantaman Kampak Orc: saat HP-nya sampai ${axL(d)}, serangan berikutnya disusul hantaman kedua sebesar ${nanti.num(d.axD)} ke target terdekat. Tidak berlaku saat raid.`
    : '';
/* Tembakan Cepat: tiap serangan berpeluang mengganti jeda serang menjadi qkC selama qkT detik. qt = sisa waktunya, qc = jedanya, nq = berapa kali aktif. Kalau muncul lagi saat masih aktif, waktunya diulang dan tidak menumpuk */
/* sisa waktu di bawah satu langkah (0,05 detik) dianggap habis, supaya jumlah panah cepatnya selalu sama */
/* asp dari item mengurangi jeda biasa maupun jeda Tembakan Cepat, paling cepat FAST detik */
const FAST = 0.2,
  quick = (cd, asp) => (asp ? Math.max(Math.min(cd, FAST), Math.round((cd - asp) * 1e3) / 1e3) : cd),
  cdOf = u =>
    quick(
      u.qt > 0.051 ? u.qc : u.agile ? Math.min(U[u.type].swC, U[u.type].cd) : U[u.type].cd,
      gear(u, 'asp') + (U[u.type].hero ? (U[u.type].cd * bakat(u, 'asp')) / 100 : 0)
    );
const rush = (u, K) => {
  u.qt = K.h.qkT;
  u.qc = Math.min(K.h.qkC, U[u.type].cd);
  u.nq = (u.nq || 0) + 1;
  say(u.x, highOf(u) + 2.2, u.z, 'Cepat!', '#c8f58a');
  puff(u.x, 0.9, u.z, 'leaf', 12, 1.5, 0.07, 3);
};
/* Daya Sihir: tiap serangan berpeluang menaikkan serangan dan peluang petirnya, termasuk pada serangan itu sendiri. pt = sisa waktunya, pv = kenaikannya (%), np = berapa kali aktif. pt dilebihkan satu langkah (0,05 detik) supaya serangan yang jatuh tepat di akhir waktunya masih ikut naik */
const surge = (u, K) => {
  u.pt = per(K.h, 'pwT', K.l) + gear(u, 'dur') + 0.051;
  u.pv = kv(K, 1);
  u.np = (u.np || 0) + 1;
  say(u.x, highOf(u) + 2.7, u.z, 'Kuat!', '#a8dcff');
  puff(u.x, 1, u.z, 'magic', 12, 1.5, 0.07, 3);
};

export {
  avenge,
  axL,
  axN,
  axe,
  ballN,
  ballNm,
  breeze,
  butt,
  cdOf,
  crAt,
  crN,
  crack,
  cracks,
  crust,
  dropCrack,
  fireball,
  flare,
  furyOf,
  harden,
  heatL,
  hideNm,
  hwN,
  litter,
  nimble,
  quick,
  ramN,
  roar,
  rush,
  sear,
  skillT,
  squeal,
  stepAxe,
  stepBall,
  stepCracks,
  stepHeat,
  stepRam,
  surge,
  wrath
};
