/* Penjaga Kamp Pelatihan. */
import { kini, nanti } from '../inti/kini';
import { MW, PAIR } from '../data/bangunan';
import { U } from '../data/unit';
import { NET, tune } from '../inti/kerajaan';
import { free } from '../peta/peta';
import { puff } from '../gambar/partikel';
import { freeNear } from '../peta/jalur';
import { sfx } from '../suara/bunyi';
import { say } from '../antarmuka/pesan';
import { addUnit, idle, move } from './unit';
import { highOf } from '../tempur/hp';
import { attack, away, enlist, seek } from '../tempur/serangan';

/* ===== KAMP PELATIHAN =====
   penjaga = unit dengan u.camp (kampnya) dan u.hm (tempat munculnya, juga tempat mundurnya kalau penyerangnya terlalu jauh). callUp = memunculkan penjaga jenis t, muster = melengkapi sepasang sekaligus saat kampnya baru jadi.
   stepCamp = memanggil lagi yang gugur: b.gq = antreannya menurut urutan gugur, b.gt = detik berjalan untuk yang terdepan. Antreannya dihitung dari penjaga yang tidak ada, jadi kamp dari simpanan lama juga terisi lagi. campT = keterangannya di panel.
   stepWard = penjaga yang tidak sedang bertempur: menyerang siapa pun di area kampnya, selain itu berkeliling. wt = detik sampai jalan lagi, wd = arah putarnya */
/* strays = sasaran e bukan urusan u: terlalu jauh dari kampnya, atau bukan monster raid untuk Rakyat Bersatu */
const strays = (u, e) => (u.type === 'folk' ? e.raid == null : !!u.camp && away(e, u.camp.x, u.camp.z) > MW.camp.leash),
  guardsOf = b => kini.units.filter(u => u.camp === b && !u.dead),
  postOf = (b, i) => {
    const f = freeNear(b.x + (i ? 1.3 : -1.3), b.z + b.s / 2 + 1.2);
    return f ? [f[0] + 0.5, f[1] + 0.5] : [b.x, b.z + b.s / 2 + 1];
  },
  callUp = (b, t) => {
    const p = postOf(b, PAIR.indexOf(t)),
      u = Object.assign(addUnit(t, ...p), { camp: b, hm: p, face: 0 });
    if (b.foe) enlist(u, b.foe);
    puff(p[0], 0.6, p[1], 'gold', 12, 1.3, 0.07, 3);
    return u;
  },
  lostOf = b => PAIR.filter(t => !kini.units.some(u => u.camp === b && u.type === t && !u.dead)),
  muster = b => {
    for (const t of lostOf(b)) callUp(b, t);
  },
  stepCamp = (b, dt) => {
    const L = lostOf(b),
      q = (b.gq = (b.gq || []).filter(t => L.includes(t)));
    for (const t of L) if (!q.includes(t)) q.push(t);
    if (!q.length) {
      b.gt = 0;
      return;
    }
    b.gt = (b.gt || 0) + dt;
    if (b.gt < MW.camp.pt - 1e-6) return;
    b.gt = 0;
    const u = callUp(b, q.shift());
    say(u.x, highOf(u) + 0.9, u.z, U[u.type].n + ' kembali', '#ffe07a');
    if (!b.foe && !NET.proxy) sfx('ready');
  },
  campT = b => {
    const q = b.gq || [],
      n = PAIR.length - q.length;
    return `Penjaga ${n} dari ${PAIR.length}${q.length ? `. ${U[q[0]].n} kembali dalam ${Math.max(1, Math.ceil(MW.camp.pt - (b.gt || 0) - 1e-6))} detik${q[1] ? `, lalu ${U[q[1]].n}` : ''}` : ''}`;
  },
  stepWard = (u, dt) => {
    const k = u.task,
      C = u.camp;
    if (!k) u.wt = (u.wt ?? 1 + Math.random() * 2) - dt;
    if ((k && !k.pt) || (u.sk = (u.sk || 0) - dt) > 0) return;
    u.sk = 0.3;
    const e = seek(u, 0);
    if (e) {
      attack(u, e, u.hm);
      return;
    }
    if (k || u.wt > 0) return;
    if (!free(Math.floor(u.hm[0]), Math.floor(u.hm[1]))) u.hm = postOf(C, PAIR.indexOf(u.type));
    const R = tune.restR,
      hi = Math.min(MW.camp.walk[1], R - 1),
      lo = Math.min(MW.camp.walk[0], hi),
      D: (...a: any[]) => number = (x, z) => Math.hypot(x - C.x, z - C.z),
      out = D(u.x, u.z) > hi + 1;
    if (!u.wd || Math.random() < 0.2) u.wd = Math.random() < 0.5 ? 1 : -1;
    u.wt = 1 + Math.random() * 3;
    for (let n = 0; n < 8; n++) {
      if (n === 4) u.wd = -u.wd;
      const a = Math.atan2(u.z - C.z, u.x - C.x) + u.wd * (0.4 + Math.random() * 0.9),
        r = lo + Math.random() * (hi - lo),
        i = Math.floor(C.x + Math.cos(a) * r),
        j = Math.floor(C.z + Math.sin(a) * r),
        d = D(i + 0.5, j + 0.5);
      if (d < lo - 0.3 || d > hi + 0.3 || !free(i, j)) continue;
      kini.reach1 = 500;
      move(u, i, j, [i + 0.5, j + 0.5]);
      kini.reach1 = 1e9;
      if (!u.path || (!out && u.path.some(p => p && D(...p) > R - 0.5))) {
        idle(u);
        continue;
      }
      u.task.pt = out ? 2 : 1;
      return;
    }
    if (out) {
      move(u, Math.floor(u.hm[0]), Math.floor(u.hm[1]), u.hm);
      if (u.task) u.task.pt = 2;
    }
  };
nanti.strays = strays;
nanti.guardsOf = guardsOf;
nanti.stepWard = stepWard;

export { campT, guardsOf, muster, stepCamp, stepWard, strays };
