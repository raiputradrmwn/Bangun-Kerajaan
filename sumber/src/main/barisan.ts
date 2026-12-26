/* Berjalan berombongan: tempat berdiri tiap unit, satu pencarian jalan untuk semuanya, dan jarak antar badan. */
import { kini, nanti } from '../inti/kini';
import { U } from '../data/unit';
import { S } from '../inti/kerajaan';
import { clamp, free, idx } from '../peta/peta';
import { box, freeNear, go, los, muat, sambung, serempak, tersambung, untuk } from '../peta/jalur';
import { toast } from '../antarmuka/pesan';
import { leave } from './unit';

/* peran di barisan: 0 = depan (jarak dekat), 1 = tengah (jarak jauh), 2 = belakang (mesin, Penyembuh, dan pekerja) */
const peran = u => {
  const d = U[u.type];
  return d.mach || !('dmg' in d) || u.type === 'priest' ? 2 : d.rg < 2 ? 0 : 1;
};
/* tempat berdiri untuk us (unit darat) di sekitar x, z: satu petak per unit, mesin mendapat ruang lebih. Barisannya menghadap arah jalannya, dan yang di kiri tetap di kiri supaya tidak saling menyilang */
const tempat = (us, x, z) => {
  const f0 = freeNear(x, z),
    out = new Map();
  if (!f0) return null;
  if (us.length === 1) return out.set(us[0], Math.floor(x) === f0[0] && Math.floor(z) === f0[1] ? [x, z] : [f0[0] + 0.5, f0[1] + 0.5]);
  let dx = x - us.reduce((a, u) => a + u.x, 0) / us.length,
    dz = z - us.reduce((a, u) => a + u.z, 0) / us.length;
  const l = Math.hypot(dx, dz),
    baris = l > 5;
  if (l > 0.5) {
    dx /= l;
    dz /= l;
  } else [dx, dz] = [0, 1];
  const maju = (a, b) => (a - x) * dx + (b - z) * dz,
    samping = (a, b) => (a - x) * -dz + (b - z) * dx,
    besar = us.filter(u => U[u.type].r > 0.5),
    kecil = us.filter(u => !(U[u.type].r > 0.5));
  /* petak kosong yang tersambung dengan tujuannya, dari yang terdekat */
  const need = kecil.length + besar.length * 9 + 12,
    seen = new Set([idx(...f0)]),
    /* [petak x, petak z, langkah dari tujuannya] */ l0: any[] = [[...f0, 0]];
  for (let a = 0; a < l0.length && l0.length < need * 1.6; a++) {
    const [i, j, n] = l0[a];
    for (const [p, q] of [
      [i + 1, j],
      [i - 1, j],
      [i, j + 1],
      [i, j - 1]
    ])
      if (free(p, q) && !seen.has(idx(p, q))) {
        seen.add(idx(p, q));
        l0.push([p, q, n + 1]);
      }
  }
  /* petak yang harus dicapai dengan memutar dipakai belakangan */
  const P = l0
      .map(([i, j, n]) => {
        const d = Math.hypot(i + 0.5 - x, j + 0.5 - z);
        return { i, j, x: i + 0.5, z: j + 0.5, d: d + Math.max(0, n - 1.5 * d - 2) };
      })
      .sort((a, b) => a.d - b.d),
    pakai = new Set(),
    A = [],
    M = [];
  for (const p of P) {
    if (A.length >= kecil.length) break;
    A.push(p);
    pakai.add(idx(p.i, p.j));
  }
  if (besar.length) {
    const R = P.map(p => [p.d + (baris && kecil.length ? 0.8 * maju(p.x, p.z) : 0), p])
      .sort((a: any, b: any) => a[0] - b[0])
      .map(a => a[1]) as any[];
    for (const jarak of [1, 0])
      for (const p of R) {
        if (M.length >= besar.length) break;
        let ok = true;
        for (let a = -jarak; a <= jarak && ok; a++) for (let b = -jarak; b <= jarak && ok; b++) ok = !pakai.has(idx(p.i + a, p.j + b));
        if (!ok) continue;
        M.push(p);
        pakai.add(idx(p.i, p.j));
      }
  }
  const pasang = (u, s) => {
    const n = Math.min(u.length, s.length);
    u = [...u].sort((a, b) => samping(a.x, a.z) - samping(b.x, b.z));
    s = s.slice(0, n).sort((a, b) => samping(a.x, a.z) - samping(b.x, b.z));
    for (let i = 0; i < n; i++) out.set(u[i], [s[i].x, s[i].z]);
  };
  if (baris) A.sort((a, b) => maju(b.x, b.z) - maju(a.x, a.z));
  if (baris)
    for (const r of [0, 1, 2]) {
      const g = kecil.filter(u => peran(u) === r);
      pasang(g, A.splice(0, g.length));
    }
  else pasang(kecil, A);
  pasang(besar, M);
  return out;
};
/* us berjalan bersama ke x, z. am = sambil jalan menyerang musuh yang menghadang, lalu melanjutkan jalannya */
const berjalan = (us, x, z, am?) => {
  const T = us.length && tempat(us, x, z);
  if (!T) return;
  const l = us.filter(u => T.has(u)),
    [i, j] = freeNear(x, z);
  /* mundur dari pertempuran, yaitu tujuannya tidak searah dengan musuh yang sedang dihadapi rombongannya: tiga detik pertama tidak ada yang menoleh ke musuh, supaya benar-benar bisa lepas */
  let ex = 0,
    ez = 0,
    vx = 0,
    vz = 0;
  for (const u of l) {
    const k = u.task,
      e = k?.t === 'atk' ? k.e : S.time - (u.lastT ?? -9) < 2 ? u.last : null;
    if (!e) continue;
    ex += e.x - u.x;
    ez += e.z - u.z;
    vx += x - u.x;
    vz += z - u.z;
  }
  const mundur = (vx || vz) && ex * vx + ez * vz < 0.5 * Math.hypot(ex, ez) * Math.hypot(vx, vz);
  for (const u of l) {
    if (mundur) u.sk = 3;
    leave(u);
    u.task = { t: 'move', to: T.get(u), am: am && 'dmg' in U[u.type] && !u.tn ? 1 : 0 };
  }
  const f = us[0].foe === 1 ? -1 : us[0].foe || 0,
    buntu = !l.some(u => tersambung(u.x, u.z, [i, j, i, j], 0, f));
  for (const u of l.length > 1 ? serempak(l, [i, j, i, j], 0, u => T.get(u)) : l) {
    const p = T.get(u),
      a = Math.floor(p[0]),
      b = Math.floor(p[1]);
    go(u, [a, b, a, b], 0, false, p);
  }
  if (buntu)
    toast(
      l[0].halang
        ? 'Jalannya tertutup tembok. Pasukan berhenti di depannya.'
        : 'Tidak ada jalan ke sana. Pasukan berhenti di tempat terdekat.',
      4
    );
};
/* us yang jauh menuju sasaran e bersama-sama. Begitu dekat, masing-masing mencari tempatnya sendiri (stepFight) */
const menyerbu = (us, e) => {
  const l = us.filter(u => !U[u.type].air && u.task?.t === 'atk' && Math.hypot(e.x - u.x, e.z - u.z) > 12);
  if (l.length < 3) return;
  const g = new Set(serempak(l, box(e), U[e.type]?.body > 1 ? 2 : 1));
  for (const u of l) if (!g.has(u)) Object.assign(u.task, { px: e.x, pz: e.z, rt: 0.5 + Math.random() * 0.5 });
};

/* ===== JARAK ANTAR BADAN =====
   badan yang bertumpuk saling menjauh pelan-pelan, juga selama berjalan. Dorongannya selalu lebih lemah dari langkahnya, jadi tidak ada yang tertahan di jalan sempit. Pekerja yang menambang atau menebang tidak ikut, supaya penghasilannya tidak terganggu.
   berat = seberapa mudah terdorong: 0 = tidak sama sekali (monster besar) */
const berat = u => (U[u.type].rk && U[u.type].r > 0.7 ? 0 : u.task?.t === 'atk' && u.task.on ? 0.35 : u.path ? 0.6 : 1),
  ikut = u => {
    const k = u.task;
    return !u.hid && !u.ship && !(u.type === 'worker' && k && k.st !== 'wait' && k.t !== 'move');
  };
let gx = new Float32Array(512),
  gz = new Float32Array(512);
const renggang = (us, dt) => {
  const st = us.filter(ikut).sort((a, b) => a.x - b.x),
    n = st.length;
  if (gx.length < n) {
    gx = new Float32Array(n * 2);
    gz = new Float32Array(n * 2);
  }
  gx.fill(0, 0, n);
  gz.fill(0, 0, n);
  /* diurutkan dari kiri, jadi yang diperiksa hanya yang berdekatan. 2,7 = dua badan terbesar, rr = jumlah jari-jari badan. Sebagian besar pasangan gugur sebelum jaraknya dihitung */
  const sr = st.map(u => U[u.type].r),
    sf = st.map(u => !!U[u.type].air),
    sb = st.map(berat);
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      const a = st[i],
        b = st[j];
      let dx = b.x - a.x;
      if (dx > 2.7) break;
      const rr = sr[i] + sr[j];
      let dz = b.z - a.z;
      if (dz >= rr || dz <= -rr || dx >= rr || sf[i] !== sf[j]) continue;
      let d = Math.hypot(dx, dz);
      const w = sb[i] + sb[j];
      if (d >= rr || !w) continue;
      const o = rr - d;
      if (d < 0.01) {
        dx = Math.cos(i * 2.4);
        dz = Math.sin(i * 2.4);
        d = 1;
      }
      dx /= d;
      dz /= d;
      /* berpapasan, atau melewati yang sedang diam: minggir ke samping, bukan saling mendorong mundur */
      const p = a.path ? a : b.path ? b : null;
      if (p && (!a.path || !b.path || Math.cos(a.face - b.face) < 0)) {
        const fx = Math.sin(p.face),
          fz = Math.cos(p.face),
          s = (p === a ? 1 : -1) * (dx * fz - dz * fx) >= 0 ? 1 : -1,
          t = (p === a ? 1 : -1) * s;
        dx += fz * t * 0.9;
        dz -= fx * t * 0.9;
        const l = Math.hypot(dx, dz) || 1;
        dx /= l;
        dz /= l;
      }
      const v = Math.min((1.2 + (2.6 * o) / rr) * dt, o / w);
      gx[i] -= dx * v * sb[i];
      gz[i] -= dz * v * sb[i];
      gx[j] += dx * v * sb[j];
      gz[j] += dz * v * sb[j];
    }
  for (let i = 0; i < n; i++) {
    let x = gx[i],
      z = gz[i];
    const g = Math.hypot(x, z);
    if (g < 1e-4) continue;
    const u = st[i],
      m = (u.path ? Math.min(1.5, 0.5 * nanti.pace(u)) : 2.2) * dt;
    if (g > m) {
      x *= m / g;
      z *= m / g;
    }
    if (sf[i]) {
      u.x = clamp(u.x + x, 0.5, kini.N - 0.5);
      u.z = clamp(u.z + z, 0.5, kini.N - 0.5);
      continue;
    }
    untuk(u.foe === 1 ? -1 : u.foe || 0, () => {
      if (muat(u.x + x, u.z + z)) {
        u.x += x;
        u.z += z;
      } else if (muat(u.x + x, u.z)) u.x += x;
      else if (muat(u.x, u.z + z)) u.z += z;
      else if (!muat(u.x, u.z) && free(Math.floor(u.x + x), Math.floor(u.z + z))) {
        u.x += x;
        u.z += z;
      } else return;
      if (!u.path) return;
      /* geser = sudah berapa jauh terdorong sejak jalannya terakhir diperiksa */
      if ((u.geser = (u.geser || 0) + Math.min(g, m)) < 0.25 || S.time < (u.cek || 0)) return;
      u.geser = 0;
      u.cek = S.time + 0.3;
      if (!los(u.x, u.z, ...u.path[0])) sambung(u);
    });
  }
};

export { berjalan, menyerbu, peran, renggang, tempat };
