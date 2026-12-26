/* Simulasi duel dan pengepungan. */
import { kini, nanti } from '../inti/kini';
import * as T from 'three';
import { fmt } from '../inti/dasar';
import { B, PACE, TW, UW } from '../data/bangunan';
import { U, per } from '../data/unit';
import { HX, SKILL, skLv } from '../data/hero';
import { ITEM } from '../data/item';
import { S } from '../inti/kerajaan';
import { free, idx, inn, rng } from '../peta/peta';
import { PI, bahanBaru, col } from '../gambar/model';
import { eye } from '../gambar/adegan';
import { hilang, kembarkan } from '../gambar/pasukan';
import { puff } from '../gambar/partikel';
import { freeNear, mid } from '../peta/jalur';
import { nearest } from './sumberdaya';
import { toast } from '../antarmuka/pesan';
import { addUnit, idle } from './unit';
import { NIL, hpOf, worn } from '../tempur/hp';
import { quick } from '../tempur/jurus';
import { attack, dropWard, enlist, rangeOf, wards } from '../tempur/serangan';
import { skv } from './hero';
import { sift } from './item';
import { addBld, setKind } from './toko';
import { delBld } from './langkahBangunan';
import { goTo, select } from '../antarmuka/kamera';
import { num } from '../antarmuka/tabelData';

/* ===== SIMULASI HERO DAN MENARA ===== */
/* nama t di simulasi. l = level hero, atau tingkat upgrade Gudang Kayu untuk menara */
const nmOf = (t, l) => (TW[t] ? TW[t].n + (l ? ' tingkat ' + l : '') : `${U[t].n} level ${l}`);
/* letak awal Prajurit ke-k terhadap hero t: berbaris lima-lima di depannya, sedikit di luar jangkauan supaya hero jarak jauh sempat menembak dulu */
const farOf = t => Math.max(5, Math.ceil((U[t] || TW[t]).rg + 1.5)),
  post = (t, k) => [farOf(t) + Math.floor(k / 5), [0, -1, 1, -2, 2][k % 5]];
/* di atas kertas: n Prajurit menyerang hero t level l yang berdiri diam, diulang m kali dengan angka di U tanpa upgrade. Hero jarak dekat mulai dalam keadaan terkepung. bag = item yang dibawanya. p = peluang menang, h = rata-rata sisa HP saat menang (0-1), s = rata-rata sisa Prajurit saat kalah */
const RING = [
  [1, 0],
  [1, 1],
  [1, -1],
  [0, 1],
  [0, -1],
  [-1, 1],
  [-1, -1],
  [-1, 0]
];
const simDuel = (t, l, n, m = 300, bag = []) => {
  const it = k => worn(t, bag.slice(0, HX[l].slot), k),
    arm = it('arm') + it('aArm'),
    vamp = it('vamp'),
    cdr = it('cdr'),
    dur = it('dur'),
    asp = it('asp'),
    eva = it('eva') / 100,
    rg = U[t].rg + it('far'),
    bo = 1 + (it('amp') * skLv(l)) / 100,
    h = U[t],
    q = U.soldier,
    R = rng(l * 100 + n),
    M = h.hp + h.hpL * (l - 1) + it('hp'),
    dm = h.dmg + h.dmgL * (l - 1) + it('pow') + it('aPow') + it('powL') * skLv(l),
    v = skv(t, l) * bo,
    b = SKILL[t][1] ? (skv(t, l, 1) * bo) / 100 : 0,
    ck = t === 'sage' ? per(h, 'ck', l) / 100 : 0,
    pk = t === 'sage' ? per(h, 'pk', l) / 100 : 0,
    pb = t === 'healer' ? skv(t, l, 1) * bo : 0,
    near = h.rg < 2,
    D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  let w = 0,
    hs = 0,
    ls = 0;
  /* tiap Prajurit: c = petak di samping hero, p = petak awal, a = lama berjalan ke sana. at = letaknya di detik T */
  const F = RING.slice(0, n).map((c, k) => {
      const p = near ? c : post(t, k);
      return { c, p, a: D(p, c) / (q.mv * PACE) };
    }),
    at = (o, T) => {
      const f = T < o.a ? 1 - T / o.a : 0;
      return [o.c[0] + (o.p[0] - o.c[0]) * f, o.c[1] + (o.p[1] - o.c[1]) * f];
    };
  for (let i = 0; i < m; i++) {
    const s = F.map(o => ({ ...o, hp: q.hp, t: near ? R() * q.cd : o.a + (R() - 0.5) * q.cd }));
    let hp = M,
      ht = near ? (R() * h.cd) / 2 : 0,
      g = null,
      hit = 0,
      fast = 0,
      pow = -1,
      mend = 0,
      wall = -1;
    const bite = T => {
      const n = T < wall ? Math.max(0, q.dmg - pb) : q.dmg;
      return Math.max(Math.min(n, 1), n - arm);
    };
    /* T = kejadian berikutnya: serangan Prajurit e, atau giliran hero menyerang sasaran g */
    while (hp > 0 && s.length && ht < 900) {
      let e = null,
        T = ht;
      for (const o of s)
        if (o.t < T) {
          T = o.t;
          e = o;
        }
      if (t === 'healer') for (; hp < M && mend <= T; mend += h.skC - cdr) hp = Math.min(M, hp + v);
      if (e) {
        e.t += q.cd;
        if (hp === M) mend = Math.max(mend, T);
        if ((t !== 'knight' || R() >= b) && (!eva || R() >= eva)) hp -= bite(T);
        continue;
      }
      if (!g) {
        let z = 1e9;
        for (const o of s) {
          const d = D(at(o, T), [0, 0]);
          if (d < z - 0.01) {
            z = d;
            g = o;
          }
        }
        if (!near && z > rg + 0.5) {
          g = null;
          ht += 0.05;
          continue;
        }
      }
      const G = at(g, T);
      let d = dm;
      hp = Math.min(M, hp + vamp);
      if (t === 'healer' && R() * 100 < per(h, 'prC', l)) wall = T + h.prT + dur;
      if (t === 'hunter') {
        if (R() < b) fast = T + h.qkT;
        if (++hit % h.skE === 0) d *= v / 100;
      }
      if (t === 'knight') {
        for (const o of s) if (o !== g && D(at(o, T), G) <= h.skR + 0.3) o.hp -= (dm * v) / 100;
      }
      if (t === 'sage') {
        if (R() < pk) pow = T + per(h, 'pwT', l) + dur;
        const up = pow > T - 1e-6 ? b : 0;
        d *= 1 + up;
        if (R() < ck + up) {
          const z = s.filter(o => D(at(o, T), G) <= h.skR + 0.3);
          for (const o of z) o.hp -= v / (h.zs ? z.length : 1);
        }
      }
      /* selama panah terakhir masih melayang, sasarannya sempat memukul sekali lagi */
      const up = g.hp > 1e-6;
      g.hp -= d;
      if (h.shot && up && g.hp < 1e-6 && g.t < T + 0.08 + D(G, [0, 0]) / (h.shot === 'orb' ? 9 : 15) && (!eva || R() >= eva)) hp -= bite(T);
      ht += quick(fast > T + 1e-6 ? h.qkC : h.cd, asp);
      for (let j = s.length; j--;) if (s[j].hp < 1e-6) s.splice(j, 1);
      if (!s.includes(g)) g = null;
    }
    if (hp > 0 && !s.length) {
      w++;
      hs += hp / M;
    } else ls += s.length;
  }
  return { p: w / m, h: w ? hs / w : 0, s: w < m ? ls / (m - w) : 0 };
};
/* menara jenis t dengan upgrade mesin dan bangunan tingkat k melawan n Prajurit yang datang dari depan, diulang m kali. Tiap Prajurit: p = letak awal, c = petak di samping menara tempatnya memukul (SPOT), at = letaknya sekarang, f = bagian jalan yang sudah ditempuh, sl = sisa waktu melambat. fly = tembakan yang masih melayang */
const SPOT = [
  [1.5, 0.5],
  [1.5, -0.5],
  [1.5, 1.5],
  [1.5, -1.5],
  [0.5, 1.5],
  [0.5, -1.5],
  [-0.5, 1.5],
  [-0.5, -1.5]
];
const simSiege = (t, k, n, m = 20) => {
  const h = B.tower,
    w = TW[t],
    q = U.soldier,
    o = UW[k] || NIL,
    R = rng(k * 100 + n),
    M = h.hp + o.bh + o.mh,
    dm = w.dmg + o.ma,
    D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
    Z = [0, 0];
  let win = 0,
    hs = 0,
    ls = 0;
  for (let i = 0; i < m; i++) {
    const s = SPOT.slice(0, n).map((c, j) => {
        const [a, b] = post(t, j),
          p = [a + 0.5 + R() * 0.6, b + 0.5];
        return { c, p, at: p, f: 0, l: D(p, c), hp: q.hp, t: 0, sl: 0 };
      }),
      fly = [];
    let hp = M,
      cd = 0,
      g = null;
    const land = e => {
      for (const x of w.area ? s.filter(x => D(x.at, e.at) <= w.area + 0.3) : [e]) {
        x.hp -= dm;
        if (w.sl) x.sl = w.slT;
      }
    };
    for (let T = 0; hp > 0 && s.length && T < 900; T += 0.05) {
      cd = Math.max(-0.05, cd - 0.05);
      for (let j = fly.length; j--;) if ((fly[j].t -= 0.05) <= 0) land(fly.splice(j, 1)[0].e);
      for (const e of s) {
        const v = 0.05 * (e.sl > 1e-6 ? 1 - w.sl / 100 : 1);
        e.sl -= 0.05;
        if (e.f < 1) {
          e.f = Math.min(1, e.f + (q.mv * PACE * v) / e.l);
          e.at = [0, 1].map(i => e.p[i] + (e.c[i] - e.p[i]) * e.f);
        } else if ((e.t -= v) <= 0 && e.hp > 0) {
          e.t += q.cd;
          hp -= q.dmg;
          e.hp -= (q.dmg * o.br) / 100;
        }
      }
      for (let j = s.length; j--;) if (s[j].hp < 1e-6) s.splice(j, 1);
      const near = s.filter(e => D(e.at, Z) <= w.rg + 0.5).sort((a, b) => D(a.at, Z) - D(b.at, Z));
      if (!near.includes(g)) g = near[0] || null;
      if (g && cd <= 0) {
        cd = Math.min(cd, 0) + w.cd;
        for (const e of [g, ...near.filter(e => e !== g)].slice(0, w.tg)) w.shot ? fly.push({ e, t: 0.08 + D(e.at, Z) / 15 }) : land(e);
      }
    }
    if (hp > 0) {
      win++;
      hs += hp / M;
    } else ls += s.length;
  }
  return { p: win / m, h: win ? hs / win : 0, s: win < m ? ls / (m - win) : 0 };
};
const simMemo = {},
  simOf = (t, l, n) => {
    if (TW[t]) return (simMemo[JSON.stringify([t, l, n, B.tower, TW[t], UW[l], U.soldier])] ??= simSiege(t, l, n));
    const b = kini.simB.slice(0, HX[l].slot);
    return (simMemo[JSON.stringify([t, l, n, U[t], U.soldier, b, b.map(i => ITEM[i])])] ??= simDuel(t, l, n, 300, b));
  };
nanti.simOf = simOf;

/* duel yang bisa ditonton. Unit duel: tidak disimpan, tidak memakan populasi, hilang sendiri setelah selesai. foe = lawan, tidak bisa dipilih dan tidak ikut upgrade */
kini.arena = null;
const RED = col('#ff6a4a'),
  LIME = col('#d8f5a2'),
  FOE = bahanBaru({ color: '#b9c8ff' });
nanti.FOE = FOE;
kembarkan(FOE, bahanBaru({ color: '#b9c8ff' }));
const endDuel = () => {
  for (const u of kini.units)
    if (u.duel) {
      u.dead = true;
      hilang(u.m);
      puff(u.x, 0.6, u.z, 'dust', 6, 0.8, 0.1, 2);
    }
  kini.units = kini.units.filter(u => !u.duel);
  for (const b of kini.blds.filter(b => b.duel)) delBld(b);
  kini.sel = kini.sel.filter(o => !o.duel);
  for (let i = wards.length; i--;) if (wards[i].u.duel) dropWard(i);
  kini.arena = null;
};
/* tanah lapang terdekat dari Balai, tanpa pohon, bangunan, atau unit lain. c = jumlah baris di sisi kamera yang juga harus kosong supaya duelnya tidak tertutup atap */
const field = W => {
  const h = kini.blds.find(b => b.type === 'hall' && !b.foe),
    [x, z] = h ? mid(h) : [eye.tx, eye.tz],
    ok = (i, j, w, c) => {
      for (let b = j - 2; b < j + 3 + c; b++)
        for (let a = i - 2; a < i - 2 + w; a++) if (b < j + 3 ? !free(a, b) : inn(a, b) && kini.occ[idx(a, b)]) return false;
      return !kini.units.some(u => !u.hid && !U[u.type].air && u.x > i - 3 && u.x < i + w - 1 && u.z > j - 3 && u.z < j + 4);
    };
  for (const [w, c] of [
    [W, 5],
    [W, 0],
    [6, 0]
  ]) {
    let p = null,
      m = 30;
    for (let j = 2; j < kini.N - 3; j++)
      for (let i = 2; i < kini.N - w; i++) {
        const d = Math.hypot(i + w / 2 - 2 - x, j - z);
        if (d < m && ok(i, j, w, c)) {
          m = d;
          p = [i, j];
        }
      }
    if (p) return p;
  }
  return null;
};
const startDuel = (t, l, n, bag = []) => {
  endDuel();
  const tw = !!TW[t],
    D = farOf(t),
    p = field(D + 5);
  if (!p) {
    toast('Tidak ada tanah lapang untuk duel.');
    return;
  }
  S.pause = false;
  const [i, j] = p,
    used = new Set([idx(i, j)]),
    k = tw ? addBld('tower', i - 1, j - 1, 1) : addUnit(t, i + 0.5, j + 0.5),
    f = [],
    nm = nmOf(t, l);
  if (tw) setKind(k, t);
  Object.assign(k, tw ? { duel: 1, tk: l } : { lv: l, xp: HX[l].xp || 0, free: 2, duel: 1, face: PI / 2, bag: sift(t, l, bag)[0] });
  for (let q = 0; q < n; q++) {
    const [a, b] = post(t, q),
      o = freeNear(i + 0.5 + a, j + 0.5 + b, used);
    if (!o) break;
    used.add(idx(...o));
    const u = addUnit('soldier', o[0] + 0.5 + (tw ? Math.random() * 0.6 : 0), o[1] + 0.5);
    Object.assign(enlist(u), { free: 2, duel: 1, face: -PI / 2 });
    f.push(u);
  }
  kini.arena = { k, f, l, n: f.length, nm, out: null };
  select([k]);
  const hp = innerWidth <= 800;
  goTo(tw && hp ? i + 1 : i + (D - 1) / (hp ? 3 : 2), hp ? j - (tw ? 3.2 : 1.7) : tw ? j - 1 : j + 0.5);
  eye.td = Math.min(eye.td, hp ? 19 + D : 12 + D);
  toast(`${nm} lawan ${f.length} Prajurit.`);
};
nanti.startDuel = startDuel;

const stepArena = dt => {
  const a = kini.arena;
  if (!a) return;
  if (a.out != null) {
    if ((a.out -= dt) <= 0) endDuel();
    return;
  }
  const k = a.k,
    l = a.f.filter(u => !u.dead);
  if (k.dead || !l.length) {
    a.out = 5;
    for (const u of l) idle(u);
    const nm = a.nm,
      b =
        (k.nb
          ? ` Block menahan ${k.nb} serangan.`
          : k.nq
            ? ` Tembakan Cepat aktif ${k.nq} kali.`
            : k.type === 'sage'
              ? ` Sambaran Petir keluar ${k.nz || 0} kali, Daya Sihir aktif ${k.np || 0} kali.`
              : k.type === 'healer'
                ? k.nw
                  ? ` Perisai Tabib muncul ${k.nw} kali dan menahan ${num(k.nt || 0)} kerusakan.`
                  : ' Perisai Tabib tidak muncul.'
                : '') +
        (k.nv ? ` Taring Vampire memulihkan ${num(k.nv)} HP.` : '') +
        (k.na ? ` Armor menahan ${num(k.na)} kerusakan.` : '') +
        (k.ne ? ` Mata Elang menghindari ${k.ne} serangan.` : '') +
        (k.nr ? ` Pantulan melukai penyerangnya ${num(k.nr)} HP.` : '');
    toast(
      k.dead
        ? `${nm} kalah, ${l.length} dari ${a.n} Prajurit tersisa.${b}`
        : `${nm} menang lawan ${a.n} Prajurit, sisa ${fmt(hpOf(k))} HP.${b}`,
      6
    );
    return;
  }
  for (const u of l) if (!u.task) attack(u, k);
  /* hero diam di tempat dan menyerang lawan terdekat yang terjangkau */
  if (k.k === 'unit' && !k.task) {
    const e = nearest(k, l);
    if (Math.hypot(e.x - k.x, e.z - k.z) <= rangeOf(k) + (U[k.type].rg < 2 ? 1.1 : 0.5)) attack(k, e);
  }
};

export { FOE, LIME, RED, SPOT, simDuel, simOf, simSiege, startDuel, stepArena };
