/* Kamera dan sasaran di bawah kursor. */
import * as T from 'three';
import { kini, nanti } from '../inti/kini';
import { calm } from '../inti/dasar';
import { U } from '../data/unit';
import { clamp, idx, inn } from '../peta/peta';
import { cam, eye, scene, sun } from '../gambar/adegan';
import { highOf } from '../tempur/hp';
import { bound } from '../tempur/serangan';
import { cancelPlace, fitPlace, ownN, zoneAt } from '../main/perintah';

/* ===== KAMERA DAN PEMILIHAN ===== */
const ray = new T.Raycaster(),
  V = new T.Vector3(),
  V2 = new T.Vector2();
kini.mx = 0;
kini.my = 0;
kini.hover = null;
kini.hx = false;
const at: (x: any, y: any, h: any) => [number, number] | null = (x, y?, h?) => {
  ray.setFromCamera(V2.set((x / kini.W) * 2 - 1, 1 - (y / kini.H) * 2), cam);
  const o = ray.ray.origin,
    d = ray.ray.direction;
  if (d.y > -0.02) return null;
  const t = (h - o.y) / d.y;
  return [o.x + d.x * t, o.z + d.z * t];
};
const ground: (x: any, y: any) => [number, number] | null = (x, y) => at(x, y, 0);
nanti.ground = ground;

const scr: (x: any, y: any, z: any) => [number, number] = (x, y, z) => {
  V.set(x, y, z).project(cam);
  return [((V.x + 1) / 2) * kini.W, ((1 - V.y) / 2) * kini.H];
};
nanti.scr = scr;

/* sasaran di bawah kursor. Yang titiknya di luar layar dilewati: di dekat bidang kamera ukurannya di layar menjadi tak terhingga, sehingga monster yang jauh bisa menutupi seluruh layar */
const onView = (a, c) => a > -90 && c > -90 && a < kini.W + 90 && c < kini.H + 90;
const pick = (x, y, fat?) => {
  let b = null,
    m = 1e9;
  for (const u of [...kini.units, ...kini.dums.filter(d => d.air && !d.dead)]) {
    if (u.hid || (u.foe && u.duel)) continue;
    const h = highOf(u),
      [a, c] = scr(u.x, h, u.z);
    if (!onView(a, c)) continue;
    const [, d] = scr(u.x, h + 0.85, u.z),
      r = Math.max(fat ? 26 : 15, (c - d) * 0.85 * (u.k === 'dum' ? 1.1 : Math.min(U[u.type].rk ? 2.8 : 1.7, 0.5 + U[u.type].r * 1.6))),
      q = Math.hypot(a - x, c - y);
    if (q < r && q < m) {
      m = q;
      b = u;
    }
  }
  for (const o of kini.drops) {
    const [a, c] = scr(o.x, 0.45, o.z);
    if (!onView(a, c)) continue;
    const [, d] = scr(o.x, 1.3, o.z),
      r = Math.max(fat ? 26 : 15, (c - d) * 0.75),
      q = Math.hypot(a - x, c - y);
    if (q < r && q < m) {
      m = q;
      b = o;
    }
  }
  if (b) return b;
  for (let h = 5.5; h >= 0; h -= 0.25) {
    const p = at(x, y, h);
    if (!p) return null;
    const i = Math.floor(p[0]),
      j = Math.floor(p[1]);
    if (!inn(i, j)) continue;
    const o = kini.occ[idx(i, j)];
    if (o && !o.dead && h <= o.h * (o.k === 'tree' ? o.sc * 0.9 : 1)) return o;
  }
  return null;
};
/* kompas di samping jam: utara = atas peta mini. Ditekan = kamera berputar ke utara lewat arah yang terdekat */
const kompas = document.getElementById('kompas');
let arahK = NaN;
kompas.onclick = () => {
  eye.tyaw = Math.round(eye.tyaw / (2 * Math.PI)) * 2 * Math.PI;
};
const aim = dt => {
  const k = calm ? 1 : Math.min(1, dt * 10);
  const f = (nanti.K.has('w') || nanti.K.has('arrowup') ? 1 : 0) - (nanti.K.has('s') || nanti.K.has('arrowdown') ? 1 : 0),
    r = (nanti.K.has('d') || nanti.K.has('arrowright') ? 1 : 0) - (nanti.K.has('a') || nanti.K.has('arrowleft') ? 1 : 0),
    v = eye.td * 0.95 * dt;
  pan(r * v, f * v);
  eye.tyaw += ((nanti.K.has('q') ? 1 : 0) - (nanti.K.has('e') ? 1 : 0)) * dt * 1.6;
  nanti.geserTepi?.(dt);
  eye.x += (eye.tx - eye.x) * k;
  eye.z += (eye.tz - eye.z) * k;
  eye.d += (eye.td - eye.d) * k;
  eye.yaw += (eye.tyaw - eye.yaw) * k;
  const p = Math.min(1.1, 0.93 - 0.12 * (1 - (eye.d - 13) / 35)),
    c = Math.cos(p) * eye.d;
  cam.position.set(eye.x + Math.sin(eye.yaw) * c, Math.sin(p) * eye.d, eye.z + Math.cos(eye.yaw) * c);
  cam.lookAt(eye.x, 0, eye.z);
  if (eye.yaw !== arahK) kompas.style.setProperty('--a', (arahK = eye.yaw).toFixed(3) + 'rad');
  cam.updateMatrixWorld();
  if (kini.place?.me && !kini.blds.includes(kini.place.me)) cancelPlace();
  if (kini.place && (Math.max(Math.abs(eye.tx - kini.place.cx), Math.abs(eye.tz - kini.place.cz)) > 17 || kini.place.n !== ownN())) {
    zoneAt();
    fitPlace();
  }
  /* kabut menjauh bersama kamera, supaya tepi layar tetap jelas */ {
    const k = 55 * Math.max(1, eye.d / 42),
      f = scene.fog;
    if (f.near !== k) {
      f.near = k;
      f.far = (k * 120) / 55;
    }
  }
  /* dari jauh, daerah berbayangan ikut melebar dan mataharinya mundur supaya semuanya tetap di depannya */ const e = clamp(
      eye.d * 0.95,
      18,
      200
    ),
    jauh = Math.max(1, e / 50),
    s = sun.shadow.camera;
  if (s.right !== e) {
    s.left = s.bottom = -e;
    s.right = s.top = e;
    s.near = 1;
    s.far = 140 * jauh;
    s.updateProjectionMatrix();
  }
  const q = ((2 * e) / 2048) * 8,
    X = Math.round(eye.x / q) * q,
    Z = Math.round(eye.z / q) * q;
  sun.target.position.set(X, 0, Z);
  sun.position.set(X - 26 * jauh, 44 * jauh, Z + 10 * jauh);
};
const pan = (r, f) => {
  const s = Math.sin(eye.yaw),
    c = Math.cos(eye.yaw);
  eye.tx = clamp(eye.tx + r * c - f * s, 8, kini.N - 8);
  eye.tz = clamp(eye.tz - r * s - f * c, 8, kini.N - 6);
};
const goTo: (...a: any[]) => void = (x, z) => {
  eye.tx = clamp(x, 8, kini.N - 8);
  eye.tz = clamp(z, 8, kini.N - 6);
};
nanti.goTo = goTo;

const select = (l, add?) => {
  if (add) {
    const s = new Set(kini.sel.filter(e => e.k === 'unit' && !e.foe && !bound(e)));
    for (const e of l) if (e.k === 'unit' && !e.foe && !bound(e)) s.has(e) && l.length === 1 ? s.delete(e) : s.add(e);
    kini.sel = [...s];
  } else kini.sel = l;
  cancelPlace();
  nanti.ui(true);
};
nanti.select = select;

export { aim, goTo, ground, onView, pan, pick, scr, select };
