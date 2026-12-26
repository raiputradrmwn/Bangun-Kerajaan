/* Kapal Udara yang mengangkut pasukan. */
import { kini, nanti } from '../inti/kini';
import { PACE } from '../data/bangunan';
import { U } from '../data/unit';
import { S, berkah, tune } from '../inti/kerajaan';
import { idx } from '../peta/peta';
import { puff } from '../gambar/partikel';
import { freeNear, go } from '../peta/jalur';
import { toast } from '../antarmuka/pesan';
import { dock, idle, leave } from './unit';
import { bakat, gear } from '../tempur/hp';

/* ===== KAPAL UDARA: ANGKUT PASUKAN ===== */
const cargo = s => kini.units.reduce((a, u) => (u.ship === s ? a + 1 : a), 0),
  rides = (e, us) => e?.k === 'unit' && !e.foe && !!U[e.type].hold && us.some(u => !U[u.type].air);
/* kecepatan turun lurus dari mv (kosong) ke mvF (penuh) */
/* pt = berpatroli: 1 = santai, 2 = penjaga yang kembali dari luar area kampnya, jadi secepat biasa */
const pace = u =>
  kini.mlm && u.foe !== 1
    ? pace0(u) *
      (1 + (berkah('langkah', u.foe) + (U[u.type].hero ? bakat(u, 'run') : 0)) / 100) *
      /* baru istirahat */ (u.sg > S.time ? 1.15 : 1)
    : pace0(u);
const pace0 = u =>
  u.task?.pt === 1
    ? U[u.type].mv * PACE * 0.4
    : u.task?.rd
      ? u.rp * PACE
      : u.type === 'worker'
        ? tune.speed
        : U[u.type].hold
          ? PACE * (U[u.type].mv - (U[u.type].mv - U[u.type].mvF) * Math.min(1, cargo(u) / U[u.type].hold))
          : (U[u.type].mv + gear(u, 'run')) * PACE;
nanti.pace = pace;

const enter = (u, s) => {
  idle(u);
  u.todo = [];
  u.ship = s;
  u.hid = true;
  u.x = s.x;
  u.z = s.z;
  kini.sel = kini.sel.filter(o => o !== u);
};
const board = (u, s, n = 0) => {
  leave(u);
  const i = Math.floor(s.x),
    j = Math.floor(s.z);
  u.task = { t: 'board', s, n };
  go(u, [i, j, i, j], 2, true);
};
const boardAll = (us, s) => {
  const g = us.filter(u => !U[u.type].air),
    cap = U[s.type].hold;
  let room = cap - cargo(s) - kini.units.reduce((a, u) => (u.task?.t === 'board' && u.task.s === s && !g.includes(u) ? a + 1 : a), 0),
    out = 0;
  dock(s);
  for (const u of g)
    if (room > 0) {
      room--;
      board(u, s);
    } else out++;
  if (out) toast(`Tempat di kapal tidak cukup, ${out} unit tidak ikut naik (paling banyak ${cap} pasukan).`);
};
/* menaruh unit l di tanah dekat kapal s; far = cari sampai ke daratan terdekat, sejauh apa pun */
const putDown = (s, l, far?) => {
  const used = new Set(kini.units.filter(o => !o.hid && !U[o.type].air).map(o => idx(Math.floor(o.x), Math.floor(o.z))));
  let n = 0;
  /* berjarak satu petak kalau muat, kalau sempit baru rapat */
  const wide = new Set(used),
    near = (w, m) => {
      const f = freeNear(s.x, s.z, w, m > 4 ? m : 16);
      return f && Math.hypot(f[0] + 0.5 - s.x, f[1] + 0.5 - s.z) <= m ? f : null;
    };
  for (const u of l) {
    const f = near(wide, 4) || near(used, far ? kini.N * 2 : 4);
    if (!f) break;
    used.add(idx(...f));
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) wide.add(idx(f[0] + i, f[1] + j));
    Object.assign(u, { ship: null, hid: false, x: f[0] + 0.5, z: f[1] + 0.5, face: s.face });
    puff(u.x, 0.2, u.z, 'dust', 4, 0.8, 0.1, 3);
    n++;
  }
  return n;
};
/* yang populasinya paling besar turun lebih dulu, jadi mendapat tempat lebih dulu kalau tanahnya sempit */
const unload = s => {
  const l = kini.units.filter(u => u.ship === s).sort((a, b) => U[b.type].pop - U[a.type].pop),
    n = putDown(s, l);
  if (n < l.length)
    toast(
      n
        ? 'Tanah di bawah kapal tidak cukup, sebagian masih di dalam.'
        : 'Tidak ada tanah kosong di bawah kapal. Terbangkan ke daratan dulu.'
    );
};

export { board, boardAll, cargo, enter, pace, putDown, rides, unload };
