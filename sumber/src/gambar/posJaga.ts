/* Bendera kecil di tiap Pos Jaga dan di tempat kumpul, hanya milik pemain layar ini. Jumlahnya sedikit, jadi benda yang sama dipakai ulang */
import * as T from 'three';
import { kini } from '../inti/kini';
import { S } from '../inti/kerajaan';
import { scene } from './adegan';

const L: any[] = [],
  M = { biru: '#4f9be0', kuning: '#ffd23f' };
const buat = () => {
  const g: any = new T.Group(),
    w = new T.MeshBasicMaterial({ color: M.biru, side: T.DoubleSide }),
    c = new T.Mesh(
      new T.RingGeometry(1.15, 1.4, 32).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ color: M.biru, transparent: true, opacity: 0.75, depthWrite: false })
    ),
    t = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 2.2, 6).translate(0, 1.1, 0), new T.MeshBasicMaterial({ color: '#5b3510' })),
    k = new T.Mesh(
      new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([0.05, 2.2, 0, 1.05, 1.85, 0, 0.05, 1.5, 0], 3)),
      w
    );
  c.position.y = 0.12;
  g.add(c, t, k);
  g.w = [w, c.material];
  scene.add(g);
  return g;
};
const paintPos = () => {
  const l = kini.mlm ? [...(S.pj || []).map(p => [p[1], p[2], M.biru]), ...(S.bg === 2 && S.kp ? [[...S.kp, M.kuning]] : [])] : [];
  while (L.length < l.length) L.push(buat());
  L.forEach((g, i) => {
    g.visible = i < l.length;
    if (!g.visible) return;
    g.position.set(l[i][0], 0, l[i][1]);
    for (const w of g.w) w.color.set(l[i][2]);
  });
};
export { paintPos };
