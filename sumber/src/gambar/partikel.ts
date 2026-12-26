/* Partikel, lingkaran pilihan, dan penanda di tanah. */
import * as T from 'three';
import { kini, nanti } from '../inti/kini';
import { PI, bx, c, col, cy, ico, mesh, mk } from './model';
import { eye, scene } from './adegan';
import { ZERO, inst } from './panggung';

/* partikel: serpihan kayu, debu, asap */
const PN = 220,
  PM = inst(ico(1), PN, false),
  parts: any[] = Array.from({ length: PN }, () => ({ l: 0 }));
PM.material = new T.MeshLambertMaterial();
let pi = 0;
for (let i = 0; i < PN; i++) {
  PM.setMatrixAt(i, ZERO);
  PM.setColorAt(i, new T.Color(1, 1, 1));
}
const CO = {
  chip: col('#e3b777'),
  dust: col('#dcc79a'),
  smoke: col('#eef0ea'),
  gold: col('#ffc93a'),
  leaf: col('#79ad50'),
  air: col('#d3eef4'),
  soot: col('#a39b94'),
  fire: col('#ff8a3c'),
  magic: col('#8fe3ff'),
  ice: col('#dcf5ff')
};
/* yang jauh dari layar tidak digambar, supaya tidak mengambil jatah partikel yang terlihat */
const puff = (x, y, z, k, n = 1, v = 1, s = 0.08, g = 5) => {
  if (Math.abs(x - eye.x) > nanti.SEEN || Math.abs(z - eye.z) > nanti.SEEN) return;
  while (n--) {
    const p = parts[pi];
    Object.assign(p, {
      x,
      y,
      z,
      vx: (Math.random() - 0.5) * 2 * v,
      vy: Math.random() * 2 * v + 0.4,
      vz: (Math.random() - 0.5) * 2 * v,
      l: 1,
      g,
      s: s * (0.6 + Math.random() * 0.8)
    });
    PM.setColorAt(pi, CO[k]);
    pi = (pi + 1) % PN;
  }
  PM.instanceColor.needsUpdate = true;
};

const flat: (...a: any[]) => any = (g, c, o = 1) => {
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: col(c), transparent: true, opacity: o, depthWrite: false }));
  m.renderOrder = 2;
  return m;
};
const ringG = new T.RingGeometry(0.86, 1, 36).rotateX(-PI / 2),
  rings = [],
  mark: any = flat(ringG, '#ffffff');
mark.visible = false;
scene.add(mark);
const flag: any = mesh(
  mk([
    [cy(0.04, 0.04, 1.5, 5), c.tim],
    [bx(0.6, 0.36, 0.04), c.gold, [0.32, 1.1, 0]]
  ])
);
flag.visible = false;
scene.add(flag);
kini.ghost = null;
kini.zones = [];
const pad = flat(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), '#ffffff', 0.45);
pad.visible = false;
scene.add(pad);

export { PM, PN, flag, flat, mark, pad, parts, puff, ringG, rings };
