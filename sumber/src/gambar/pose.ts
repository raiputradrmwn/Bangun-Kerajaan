/* Gerakan badan unit dan monster. */
import { calm } from '../inti/dasar';
import { PACE } from '../data/bangunan';
import { U } from '../data/unit';
import { BOW, STAFF } from '../data/item';
import { S, tune } from '../inti/kerajaan';
import { hgt } from '../peta/peta';
import { PI } from './model';
import { FLY } from '../tempur/hp';

/* gerakan monster. w = sedang berjalan, s = langkahnya, z = 1 tepat saat menyerang lalu turun ke 0 */
const poseMon = (u, dt) => {
  const m = u.m,
    p = m.p,
    d = U[u.type],
    big = d.r > 0.7,
    w = !!u.path,
    t = calm ? 0 : S.time + u.w0,
    s = w ? Math.sin(u.w * (big ? 6 : 11)) : 0,
    z = Math.max(0, u.sw * 2 - 1),
    up = u.sw > 0 ? -2.5 + 1.9 * Math.min(1, (1 - u.sw) * 2.6) : null;
  if (d.air) {
    u.low = Math.max(0, (u.low || 0) - dt);
    u.alt += ((u.low > 0 ? 2.5 : FLY) - u.alt) * Math.min(1, dt * 1.6);
  } else if (u.alt > 0) u.alt = Math.max(0, u.alt - dt * 4);
  m.position.set(u.x, d.air ? u.alt + Math.sin(t * 1.7) * 0.14 : hgt(u.x, u.z) + u.alt, u.z);
  /* Serudukan: badannya menerjang ke depan lalu kembali */ if (u.lg > 0) {
    u.lg = Math.max(0, u.lg - dt * 1.9);
    if (!calm) {
      const q = Math.sin(u.lg * PI) * 1.3;
      m.position.x += Math.sin(u.face) * q;
      m.position.z += Math.cos(u.face) * q;
    }
  }
  let a = u.face - m.rotation.y;
  a = Math.atan2(Math.sin(a), Math.cos(a));
  m.rotation.y += a * Math.min(1, dt * (big ? 5 : 12));
  if (p.j) {
    const q = w ? Math.abs(Math.sin(u.w * 7)) : 0.5 + Math.sin(t * 2.6) * 0.5,
      k = w ? 0.86 + q * 0.3 : 0.95 + q * 0.1;
    p.b.position.set(0, w ? q * 0.3 : 0, z * 0.4);
    p.b.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k));
    return;
  }
  p.b.position.y = w ? Math.abs(Math.cos(u.w * (big ? 6 : 11))) * 0.05 : Math.sin(t * 2) * 0.012;
  if (p.q) {
    p.b.position.z = z * (d.rk === 'S' ? 0.12 : 0.28);
    p.b.rotation.x = d.rk === 'S' ? z * 0.1 : -z * 0.14;
    p.q.forEach((l, i) => (l.rotation.x = (i === 1 || i === 2 ? -s : s) * (big ? 0.45 : 0.75)));
  }
  /* kepala Behemoth: menunduk saat jalan, menyeruduk ke atas saat menyerang */ if (p.k) {
    p.k.position.set(0, 1.14 + p.b.position.y, 0.92 + p.b.position.z);
    p.k.rotation.x = 0.14 + Math.sin(t * 1.3) * 0.05 + (w ? 0.1 : 0) - z * 0.75;
  }
  if (p.a) {
    p.l.rotation.x = s * (big ? 0.5 : 0.75);
    p.r.rotation.x = -s * (big ? 0.5 : 0.75);
    p.a.rotation.x = BOW[u.type] ? (u.task?.t === 'atk' && u.task.on ? -1.5 + u.sw * 0.18 : -s * 0.45 - 0.15) : (up ?? -s * 0.45 - 0.15);
    if (p.c) p.c.rotation.x = u.type === 'golem' || u.type === 'minigolem' ? (up ?? s * 0.45 - 0.15) : s * 0.45 - z * 0.5;
  } else if (p.l) {
    const f = d.air ? 0.12 + Math.sin(t * 6.5) * 0.55 : 0.62 + Math.sin(t * 1.7) * 0.1 + z * 0.35;
    p.r.rotation.z = f;
    p.l.rotation.z = -f;
  }
  if (p.h) p.h.rotation.z += dt * (0.5 + z * 4);
};
const poseUnit = (u, dt) => {
  const m = u.m,
    p = m.p,
    k = u.task,
    fly = U[u.type].air;
  m.visible = !u.hid;
  if (u.hid) return;
  if (U[u.type].rk) {
    poseMon(u, dt);
    return;
  }
  /* kapal yang diam turun rendah selama diperbaiki */ u.mt = Math.max(0, (u.mt || 0) - dt);
  if (fly) u.alt += ((u.mt > 0 && !k ? 2.1 : FLY) - u.alt) * Math.min(1, dt * 1.6);
  else if (u.alt > 0) u.alt = Math.max(0, u.alt - dt * 4);
  m.position.set(u.x, fly ? Math.max(1.3, u.alt) + (calm ? 0 : Math.sin(S.time * 1.6 + u.w0) * 0.09) : hgt(u.x, u.z) + u.alt, u.z);
  if (u.jp > 0) {
    u.jp = Math.max(0, u.jp - dt * 2.4);
    if (!calm) m.position.y += Math.sin(u.jp * PI) * 1.1;
  }
  let d = u.face - m.rotation.y;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  m.rotation.y += d * Math.min(1, dt * (fly ? 4 : 12));
  /* Kapal Perang: busurnya terhentak saat menembak. Kapal Pengebom: bom berikutnya terpasang sesaat sebelum dijatuhkan */
  if (fly) {
    p.a.rotation.z += dt * (u.path ? 22 : 9);
    if (p.w) p.w.position.z = -Math.max(0, u.sw * 2 - 1) * 0.22;
    if (p.o) p.o.visible = u.cd < 0.8;
    return;
  }
  if (U[u.type].mach) {
    p.l.rotation.x = p.r.rotation.x = (u.w * U[u.type].mv * PACE) / 0.35;
    const q = u.sw > 0.5 ? (u.sw - 0.5) * 2 : 0;
    if (u.type === 'mortar') p.a.position.set(0, 0.42 - q * 0.12, -0.12 - q * 0.14);
    else p.a.position.set(0, 0.74, -0.02 - q * 0.18);
    return;
  }
  const wk = u.path ? Math.sin(u.w * 11) : 0;
  p.l.rotation.x = wk * 0.75;
  p.r.rotation.x = -wk * 0.75;
  p.b.position.y = u.path ? Math.abs(Math.cos(u.w * 11)) * 0.05 : calm ? 0 : Math.sin(S.time * 2 + u.w) * 0.012;
  p.b.rotation.x = -0.6 * (u.gd = Math.max(0, (u.gd || 0) - dt));
  if (u.ev != null) {
    u.ev = Math.max(0, u.ev - dt);
    p.b.rotation.z = 1.1 * u.ev;
  }
  const hit = k && (k.st === 'chop' || k.st === 'work');
  if (hit) {
    const q = u.t;
    p.a.rotation.x = q < 0.7 ? -0.7 - 1.7 * Math.sin(((q / 0.7) * PI) / 2) : -2.4 + 1.75 * ((q - 0.7) / 0.3);
  } else if (STAFF[u.type])
    /* tongkat tegak di depan badan, menunjuk ke sasaran saat menyerang */ p.a.rotation.x = -1.3 + u.sw * 0.85 + wk * 0.06;
  else if (k?.t === 'atk' && k.on && BOW[u.type]) p.a.rotation.x = -1.5 + u.sw * 0.18;
  else if (u.sw > 0 && !BOW[u.type]) p.a.rotation.x = -2.5 + 1.9 * Math.min(1, (1 - u.sw) * 2.6);
  else p.a.rotation.x = u.path ? -wk * 0.5 - 0.15 : -0.15;
  if (p.gold) {
    p.gold.visible = u.carry.n > 0 && u.carry.k === 'gold';
    p.wood.visible = u.carry.n >= tune.woodLoad * 0.8 && u.carry.k === 'wood' && !hit;
  }
};

export { poseUnit };
