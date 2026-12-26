/* Semua yang bergerak tiap gambar. */
import { gelapkan } from './gelap';
import { batas } from './batas';
import { kini } from '../inti/kini';
import * as T from 'three';
import { calm } from '../inti/dasar';
import { MW, TW, gunOf, gunR } from '../data/bangunan';
import { U } from '../data/unit';
import { TR } from '../data/item';
import { S, hostile, mates, tune } from '../inti/kerajaan';
import { clamp, hgt } from '../peta/peta';
import { PI, TOP, bukaPintu, col } from './model';
import { eye, scene } from './adegan';
import { gerakLaut } from './laut';
import { rapikanTanaman } from './tanaman';
import { D, ZERO } from './panggung';
import { PM, PN, flag, flat, mark, parts, puff, ringG, rings } from './partikel';
import { hilang, tampil } from './pasukan';
import { mid } from '../peta/jalur';
import { gear } from '../tempur/hp';
import { cracks } from '../tempur/jurus';
import { hoopG, reach, wards } from '../tempur/serangan';
import { stepZaps } from '../main/hero';
import { BLINK, dropLeft } from '../main/item';
import { stepWreck } from '../main/langkahUnit';
import { poseUnit } from './pose';
import { SEEN } from '../antarmuka/petaMini';
import { LIME, RED } from '../main/simulasi';

/* lingkaran jangkauan aura di tanah, satu untuk tiap pembawanya */
const halos = [],
  stepHalo = () => {
    const l = kini.units.filter(u => !u.hid && !u.ship && !u.dead && (u.fury || (u.bag.length && U[u.type].hero && gear(u, 'aura') > 0)));
    for (let i = 0; i < Math.max(l.length, halos.length); i++) {
      const u = l[i];
      let r = halos[i];
      if (!r) {
        r = halos[i] = flat(hoopG, TR.legend.k, 0.55);
        scene.add(r);
      }
      r.visible = !!u;
      if (u) {
        r.position.set(u.x, Math.max(-0.25, hgt(u.x, u.z)) + 0.16, u.z);
        r.scale.setScalar(u.fury ? U[u.type].raR : gear(u, 'aura'));
        r.material.color.copy(col(u.fury ? '#ff4a2e' : TR.legend.k));
      }
    }
  };
/* selimut Hawa Panas, satu untuk tiap naga yang sedang memancarkannya. Bentuknya mengikuti tanah di bawahnya, dan api kecilnya hanya dibuat di sekitar layar */
const heatR = [0, 0.2, 0.4, 0.6, 0.8, 0.955, 0.965, 1],
  heatO = [0.34, 0.33, 0.31, 0.29, 0.27, 0.27, 0.85, 0.85],
  heatN = 80,
  heats = [];
const heatMesh: () => any = () => {
  const n = heatR.length,
    g = new T.BufferGeometry(),
    p = new Float32Array(n * heatN * 3),
    k = new Float32Array(n * heatN * 4),
    x = [],
    a = col('#ff5a24'),
    b = col('#ffa53a');
  for (let r = 0; r < n; r++)
    for (let i = 0; i < heatN; i++) {
      const v = r * heatN + i,
        w = r * heatN + ((i + 1) % heatN),
        c = r > 5 ? b : a;
      k.set([c.r, c.g, c.b, heatO[r]], v * 4);
      if (r < n - 1) x.push(v, w, v + heatN, w, w + heatN, v + heatN);
    }
  g.setAttribute('position', new T.BufferAttribute(p, 3));
  g.setAttribute('color', new T.BufferAttribute(k, 4));
  g.setIndex(x);
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide }));
  m.frustumCulled = false;
  m.renderOrder = 2;
  scene.add(m);
  return { m, x: NaN, z: NaN, r: 0 };
};
const stepGlow = dt => {
  const l = kini.units.filter(u => u.hwt > 0 && !u.dead && !u.hid);
  for (let i = 0; i < Math.max(l.length, heats.length); i++) {
    const u = l[i],
      h = heats[i] || (heats[i] = heatMesh());
    h.m.visible = !!u;
    if (!u) continue;
    const R = U[u.type].hwR;
    if (!(Math.hypot(u.x - h.x, u.z - h.z) < 0.2) || h.r !== R) {
      h.x = u.x;
      h.z = u.z;
      h.r = R;
      const p = h.m.geometry.attributes.position;
      for (let r = 0, v = 0; r < heatR.length; r++)
        for (let q = 0; q < heatN; q++, v++) {
          const a = (q / heatN) * 2 * PI,
            x = u.x + Math.sin(a) * R * heatR[r],
            z = u.z + Math.cos(a) * R * heatR[r];
          p.setXYZ(v, x, Math.max(-0.25, hgt(x, z)) + 0.2, z);
        }
      p.needsUpdate = true;
    }
    h.m.material.opacity = calm ? 0.85 : 0.8 + 0.2 * Math.sin(performance.now() / 160);
    if (!calm && !S.pause && Math.random() < dt * 70) {
      const x = eye.x + (Math.random() - 0.5) * 30,
        z = eye.z + (Math.random() - 0.5) * 26;
      if (Math.hypot(x - u.x, z - u.z) < R) puff(x, Math.max(-0.25, hgt(x, z)) + 0.2, z, 'fire', 1, 0.4, 0.09, -1);
    }
  }
};
let tPintu = 0;
const visuals = dt => {
  stepHalo();
  stepGlow(
    dt
  ); /* unit yang jauh dari layar dilepas dari adegan dan tidak digerakkan modelnya. SEEN = jarak terjauh yang masih bisa terlihat, dalam petak */
  for (const u of kini.units) {
    const o = Math.abs(u.x - eye.x) > SEEN || Math.abs(u.z - eye.z) > SEEN;
    if (o !== !!u.off) {
      u.off = o;
      o ? hilang(u.m) : tampil(u.m);
    }
    if (!o) poseUnit(u, dt);
  }
  stepWreck(dt);
  stepZaps(dt);
  /* celahnya makin menyala sampai kena lagi */ for (const k of cracks) {
    k.a = Math.min(1, k.a + dt * 7);
    const s = calm ? 1 : 0.4 + 0.6 * k.a,
      f = Math.min(1, k.t / 0.5),
      [a, b, c] = k.m.children;
    k.m.scale.set(s, 1, s);
    a.material.opacity = 0.34 * f;
    b.material.opacity = 0.9 * f;
    c.material.opacity = f * (calm ? 0.8 : 0.25 + 0.75 * (1 - clamp(k.c / U[k.u.type].crC, 0, 1)));
  }
  for (const w of wards) {
    w.a = Math.min(1, w.a + dt * 5);
    const k = w.r * (calm ? 1 : 0.55 + 0.45 * w.a),
      f = Math.min(1, w.t / 0.4);
    w.m.scale.set(k, k * 0.6, k);
    w.m.children[0].material.opacity = 0.26 * f;
    w.m.children[1].material.opacity = 0.9 * f;
  }
  let adaP = false;
  for (let i = 0; i < PN; i++) {
    const p = parts[i];
    if (p.l <= 0) continue;
    adaP = true;
    p.l -= dt * (p.g < 0 ? 0.45 : 1.3);
    if (p.l <= 0) {
      PM.setMatrixAt(i, ZERO);
      continue;
    }
    p.vy -= p.g * dt * (p.g < 0 ? 0.3 : 1);
    p.x += p.vx * dt;
    p.y = Math.max(0.05, p.y + p.vy * dt);
    p.z += p.vz * dt;
    D.position.set(p.x, p.y, p.z);
    D.rotation.set(p.l * 4, p.l * 3, 0);
    D.scale.setScalar(p.s * (p.g < 0 ? 1.6 - p.l : Math.min(1, p.l * 2)));
    D.updateMatrix();
    PM.setMatrixAt(i, D.matrix);
  }
  if (adaP) PM.instanceMatrix.needsUpdate = true;
  for (let i = 0; i < Math.max(rings.length, kini.sel.length); i++) {
    const e = kini.sel[i];
    let r = rings[i];
    if (!r) {
      r = rings[i] = flat(ringG, '#d8f5a2', 0.95);
      scene.add(r);
    }
    r.visible = !!e && !e.hid;
    if (!r.visible) continue;
    const [x, z] = mid(e);
    r.material.color.copy(hostile(e) ? RED : LIME);
    r.position.set(x, (e.k === 'unit' ? Math.max(-0.25, hgt(x, z)) : 0) + 0.13, z);
    r.scale.setScalar(e.k === 'unit' ? 0.13 + U[e.type].r * 1.25 : e.k === 'tree' ? 0.7 : e.s > 1 ? e.s * 0.68 : 0.62);
  }
  if (!calm)
    for (const o of kini.drops) {
      const g = o.m.children[0];
      g.rotation.y = S.time * 1.2 + o.x;
      g.position.y = 0.1 + Math.sin(S.time * 2.4 + o.z) * 0.06;
      g.visible = S.pause || dropLeft(o) > BLINK || Math.sin(S.time * 8) > -0.4;
    }
  /* lingkaran jangkauan: menara, Rumah, atau Balai terpilih yang sudah punya serangan, atau menara yang sedang dikerjakan upgradenya. Untuk bangunan yang memulihkan (heal), area pemulihannya, juga saat sedang ditaruh */
  {
    const b = kini.sel[0],
      w = b?.k === 'bld' && (gunOf(b) || TW[b.res?.k]),
      r = b?.k === 'bld' && !b.foe && (MW[b.kind] || MW[b.res?.k])?.heal ? tune.restR : w ? gunR(b, w) : 0,
      p = b;
    reach.visible = !!r;
    if (r) {
      reach.position.set(p.x, 0.17, p.z);
      reach.scale.setScalar(r);
    }
  }
  /* pintu gerbang terbuka saat ada kawan di dekatnya. Dilihat lima kali per detik */
  if (kini.pagar) {
    const lihat = (tPintu -= dt) <= 0;
    if (lihat) tPintu = 0.2;
    for (const b of kini.blds) {
      if (b.type !== 'gate') continue;
      if (lihat)
        b.kawan =
          b.done &&
          kini.units.some(
            u => !u.hid && Math.abs(u.x - b.x) < 2.4 && Math.abs(u.z - b.z) < 2.4 && u.foe !== 1 && mates(u.foe || 0, b.foe || 0)
          );
      const v = b.kawan ? 1 : 0;
      if (b.bk === v) continue;
      b.bk = calm ? v : clamp((b.bk || 0) + (v ? dt : -dt) * 3.5, 0, 1);
      bukaPintu(b.m, b.bk);
    }
  }
  for (const b of kini.blds)
    if (b.top) {
      const t = b.top,
        k = (b.kick = Math.max(0, b.kick - dt * 3));
      if (!TOP[b.kind].aim) {
        if (!calm) t.rotation.y += dt * (0.6 + k * 5);
        t.scale.setScalar(1 + k * 0.3);
      } else {
        const e = b.aim;
        if (e && !e.dead) {
          let d = Math.atan2(e.x - b.x, e.z - b.z) - b.m.rotation.y - t.rotation.y;
          d = Math.atan2(Math.sin(d), Math.cos(d));
          t.rotation.y += d * Math.min(1, dt * 12);
        }
        const q = b.kind === 'cannon' ? -0.22 * k : 0;
        t.position.x = Math.sin(t.rotation.y) * q;
        t.position.z = Math.cos(t.rotation.y) * q;
      }
    }
  for (const s of kini.shots) {
    const t = Math.min(1, s.t / s.dur),
      dx = s.tx - s.x,
      dy = s.ty - s.y,
      dz = s.tz - s.z,
      x = s.x + dx * t,
      y = s.y + dy * t + s.arc * 4 * t * (1 - t),
      z = s.z + dz * t;
    s.m.position.set(x, y, z);
    s.m.lookAt(x + dx, y + dy + s.arc * 4 * (1 - 2 * t), z + dz);
  }
  for (const e of kini.dums) {
    e.shake = Math.max(0, e.shake - dt);
    e.m.visible = !e.dead;
    e.m.rotation.z = Math.sin(e.shake * 38) * e.shake * 0.5 + (e.air && !calm ? Math.sin(S.time * 1.3) * 0.035 : 0);
  }
  mark.t = Math.max(0, (mark.t || 0) - dt * 2.2);
  mark.visible = mark.t > 0;
  if (mark.visible) {
    mark.scale.setScalar(mark.r * (0.4 + mark.t));
    mark.material.opacity = mark.t;
  }
  const b = kini.sel[0];
  flag.visible = b?.k === 'bld' && !!b.rally;
  if (flag.visible) {
    const [x, z] = b.rally.e ? mid(b.rally.e) : [b.rally.x, b.rally.z];
    flag.position.set(x + (b.rally.e ? 0.6 : 0), 0, z + (b.rally.e ? 0.6 : 0));
  }
  gelapkan(dt);
  batas(dt);
  if (!calm) gerakLaut(performance.now() / 1000);
  rapikanTanaman(dt);
};

export { visuals };
