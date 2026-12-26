/* Suasana malam di mode Bertahan Malam: cahaya matahari berganti cahaya bulan yang biru, dan Obor, Balai, serta menara memberi lingkaran cahaya hangat di tanah.
   Warnanya tidak pernah segelap malam sungguhan, supaya monster dan pasukan tetap terlihat jelas */
import * as T from 'three';
import { kini } from '../inti/kini';
import { calm } from '../inti/dasar';
import { S, purse } from '../inti/kerajaan';
import { CAHAYA, LAUT } from './warna';
import { col } from './model';
import { langit, scene, sun } from './adegan';

const SIANG = { m: col(CAHAYA.matahari), l: col(CAHAYA.langit), p: col(CAHAYA.pantul), s: col(LAUT.langit) },
  SENJA = col('#ff9a5c'),
  MALAM = { m: col('#8fa8ff'), l: col('#5d74c4'), p: col('#3a3d5c'), s: col('#1c2a4a') },
  MERAH = col('#ff7a6a');
let g = 0;
/* lingkaran cahaya: gambar bulat yang memudar, digambar menambah terang */
const BANYAK = 90,
  cahaya = (() => {
    const k = document.createElement('canvas');
    k.width = k.height = 64;
    const c = k.getContext('2d'),
      w = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    w.addColorStop(0, 'rgba(255,190,96,.85)');
    w.addColorStop(0.35, 'rgba(255,150,60,.42)');
    w.addColorStop(1, 'rgba(255,120,40,0)');
    c.fillStyle = w;
    c.fillRect(0, 0, 64, 64);
    const o = new T.InstancedMesh(
      new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({
        map: new T.CanvasTexture(k),
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: T.AdditiveBlending,
        fog: false
      }),
      BANYAK
    );
    o.count = 0;
    o.frustumCulled = false;
    o.renderOrder = 2;
    o.visible = false;
    scene.add(o);
    return o;
  })();
const M4 = new T.Matrix4(),
  SINAR = { obor: 5.5, hall: 8.5, tower: 3.6, rax: 3.4, pos: 4, house: 2.4, smith: 3 };
let sig = '';
const taruh = () => {
  const s =
    kini.blds.length + ',' + (S.api ?? 1) + ',' + (kini.oborL?.length ?? 0) + ',' + kini.blds.reduce((a, b) => a + (b.done ? 1 : 0), 0);
  if (s === sig) return;
  sig = s;
  let n = 0;
  for (const b of kini.blds) {
    const r = SINAR[b.type];
    if (
      !r ||
      !b.done ||
      b.duel ||
      n >= BANYAK ||
      (b.type === 'obor' && !kini.oborL.includes(b)) ||
      (b.type === 'hall' && purse(b.foe).api === 0)
    )
      continue;
    cahaya.setMatrixAt(n++, M4.makeScale(r, 1, r).setPosition(b.x, 0.12, b.z));
  }
  cahaya.count = n;
  cahaya.instanceMatrix.needsUpdate = true;
};
/* dipanggil tiap gambar. Peralihannya sekitar 6 detik */
const gelapkan = dt => {
  const m = kini.mlm,
    mau = m && !kini.demo && !S.out ? (m.f === 'm' ? 1 : m.t - S.time < 12 ? 1 - (m.t - S.time) / 12 : 0) : 0;
  if (Math.abs(mau - g) < 0.002 && g === 0) {
    if (cahaya.visible) {
      cahaya.visible = false;
      sig = '';
    }
    return;
  }
  g += Math.max(-dt / 5, Math.min(dt / 5, mau - g));
  if (g < 0.002) g = 0;
  const senja = Math.sin(Math.min(1, g) * Math.PI) * 0.55;
  sun.color.copy(SIANG.m).lerp(MALAM.m, g).lerp(SENJA, senja);
  sun.intensity = CAHAYA.kuat * (1 - 0.5 * g);
  langit.color.copy(SIANG.l).lerp(MALAM.l, g);
  langit.groundColor.copy(SIANG.p).lerp(MALAM.p, g);
  if (m?.f === 'm' && kini.jenisMalam === 'merah') {
    sun.color.lerp(MERAH, 0.55 * g);
    langit.color.lerp(MERAH, 0.22 * g);
  }
  langit.intensity = CAHAYA.langitKuat * (1 + 0.12 * g);
  scene.background.copy(SIANG.s).lerp(MALAM.s, g);
  scene.fog.color.copy(scene.background);
  cahaya.visible = g > 0.05;
  if (cahaya.visible) {
    taruh();
    (cahaya.material as any).opacity = g * (calm ? 0.6 : 0.58 + Math.sin(performance.now() * 0.006) * 0.04);
  }
};
export { gelapkan };
