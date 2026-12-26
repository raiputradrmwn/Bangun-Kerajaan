/* Cahaya, kamera, laut, dan ikon. */
import * as T from 'three';
import { kini } from '../inti/kini';
import { MW, TW } from '../data/bangunan';
import { MONS, U } from '../data/unit';
import { ITEM, PLUS_MAX, plusT } from '../data/item';
import { CAHAYA, LAUT } from './warna';
import { R } from './render';
import { GEO, PI, col, gerbangM, mesh, topOf, unitModel } from './model';

/* ===== ADEGAN ===== */
const scene: any = new T.Scene(),
  sky = col(LAUT.langit);
scene.background = sky;
scene.fog = new T.Fog(sky, 55, 120);
const hemi = () => new T.HemisphereLight(col(CAHAYA.langit), col(CAHAYA.pantul), CAHAYA.langitKuat);
const sun = new T.DirectionalLight(col(CAHAYA.matahari), CAHAYA.kuat);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.03;
sun.shadow.bias = -0.0004;
/* langit = cahaya dari atas, diredupkan saat malam (lihat gelap.ts) */
const langit = hemi();
scene.add(langit, sun, sun.target);
/* layar = ukuran layar, dibaca sekali tiap kali berubah: membacanya di setiap gambar memaksa browser menata ulang halaman */
const layar = { w: innerWidth, h: innerHeight };
addEventListener('resize', () => Object.assign(layar, { w: innerWidth, h: innerHeight }));
/* ZMIN, ZMAX = jarak kamera terdekat dan terjauh, ZOOM = jaraknya saat mulai main. WD = bukan HP tegak: kartu perintah tanpa nama dan item di kotaknya sendiri (batas yang sama ada di CSS) */
const ZMIN = 13,
  ZMAX = 230,
  ZOOM = () => (innerWidth < 700 ? 62 : 54),
  WD = () => layar.w > 600,
  /* RAPAT = layar HP, tegak maupun miring: keterangannya diringkas */ RAPAT = () => layar.w <= 600 || (layar.w <= 1000 && layar.h <= 560);
const cam = new T.PerspectiveCamera(38, 1, 1, 700),
  eye = { x: 30, z: 41.5, d: 27, yaw: 0.55, tx: 30, tz: 41.5, td: 27, tyaw: 0.55 };
kini.W = 1;
kini.H = 1;

/* ikon tombol dirender dari model yang sama, jadi ikut berubah saat aset diganti */
const ICON: Record<string, string> = {},
  WAJAH = [
    'worker',
    'folk',
    'soldier',
    'archer',
    'mage',
    'priest',
    'knight',
    'hunter',
    'sage',
    'healer',
    'warlord',
    'ninja',
    'pyro',
    'monk'
  ],
  /* gambar untuk bingkai kecil: wajahnya kalau orang, seluruh bentuknya kalau bukan */ wajah = t => ICON[t + '_w'] || ICON[t];
{
  const s = new T.Scene(),
    l = new T.DirectionalLight(col('#fff0d0'), 1);
  l.position.set(-3, 6, 5);
  s.add(hemi(), l);
  const k = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
  /* semuanya digambar dulu di satu kanvas besar, lalu dipotong-potong. Menunggu kartu grafis sekali jauh lebih cepat daripada seratus kali lebih */
  const nama = [
    'hall',
    'hall2',
    'hall3',
    'hall4',
    'hall5',
    'house',
    'house2',
    'house3',
    'mill',
    'rax',
    'smith',
    'altar',
    'multi',
    'wall',
    'gate',
    ...Object.keys(MW),
    'tower',
    ...Object.keys(TW),
    'atk',
    'def',
    'mach',
    'bld',
    'mine',
    'mineC',
    'pos',
    'sawah',
    'dermaga',
    'obor',
    'duri',
    'petiH',
    'oak',
    'dummy',
    'kite',
    'hut',
    'worker',
    'folk',
    'soldier',
    'archer',
    'mage',
    'priest',
    'mortar',
    'ballista',
    'airship',
    'warship',
    'bomber',
    'knight',
    'hunter',
    'sage',
    'healer',
    'warlord',
    'ninja',
    'pyro',
    'monk',
    ...MONS,
    ...Object.keys(ITEM),
    /* wajah untuk bingkai: hero dan pasukan dari dekat */ ...WAJAH.map(t => t + '_w')
  ];
  const kol = Math.ceil(Math.sqrt(nama.length)),
    sisi = 144;
  R.setPixelRatio(1);
  R.setSize(kol * sisi, kol * sisi, false);
  R.setClearColor(0, 0);
  R.setScissorTest(true);
  nama.forEach((nm, i) => {
    const n = nm.replace('_w', ''),
      dekat = nm !== n,
      o = U[n] ? unitModel(n) : n === 'gate' ? gerbangM() : mesh(GEO[n]);
    if (TW[n]) o.add(topOf(n));
    if (n === 'mine') o.rotation.y = 0.6;
    if (n === 'cannon') o.children[0].rotation.y = -0.35;
    if (n === 'atk') o.rotation.set(-0.3, 0.6, -0.5);
    if (n === 'def' || n === 'mach' || n === 'bld') o.rotation.set(-0.35, 0.5, 0);
    if (U[n]?.mach) o.rotation.y = -0.35;
    s.add(o);
    const b = new T.Box3().setFromObject(o),
      m = b.getCenter(new T.Vector3()),
      r = (b.getSize(new T.Vector3()).length() / 2) * (TW[n] ? 0.58 : U[n] ? 0.86 : n === 'tome' ? 0.98 : 0.84);
    /* ikon upgrade menara: bagian atasnya saja, di situ bedanya */ if (TW[n]) m.y += 0.95;
    const q = dekat ? 0.56 * o.scale.x : r;
    if (dekat) m.set(0, 0.9 * o.scale.y, 0);
    k.left = k.bottom = -q;
    k.right = k.top = q;
    k.updateProjectionMatrix();
    k.position.copy(m).add(dekat ? new T.Vector3(9, 5, 18) : new T.Vector3(12, 11, 18));
    k.lookAt(m);
    /* baris 0 ada di atas kanvas, sedangkan WebGL menghitung dari bawah */
    const x = (i % kol) * sisi,
      y = (kol - 1 - Math.floor(i / kol)) * sisi;
    R.setViewport(x, y, sisi, sisi);
    R.setScissor(x, y, sisi, sisi);
    R.render(s, k);
    s.remove(o);
  });
  R.setScissorTest(false);
  const [a, b] = [0, 0].map(() => document.createElement('canvas').getContext('2d', { willReadFrequently: true }));
  a.canvas.width = a.canvas.height = kol * sisi;
  b.canvas.width = b.canvas.height = sisi;
  a.drawImage(R.domElement, 0, 0);
  nama.forEach((n, i) => {
    b.clearRect(0, 0, sisi, sisi);
    b.drawImage(a.canvas, (i % kol) * sisi, Math.floor(i / kol) * sisi, sisi, sisi, 0, 0, sisi, sisi);
    ICON[n] = b.canvas.toDataURL();
  });
}
/* item +1 memakai bentuk dan gambar item dasarnya */
for (const t of Object.keys(ITEM))
  for (let n = 1; n <= PLUS_MAX; n++) {
    Object.defineProperty(ICON, plusT(t, n), { value: ICON[t] });
    Object.defineProperty(GEO, plusT(t, n), { value: GEO[t] });
  }

/* lantai laut di luar pulau. Airnya sendiri ada di laut.ts */
const deep = new T.Mesh(new T.PlaneGeometry(420, 420).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: col(LAUT.dasar) }));
deep.position.set(38, -2.55, 38);
scene.add(deep);

export { ICON, wajah, RAPAT, WD, ZMAX, ZMIN, ZOOM, cam, deep, eye, langit, scene, sun };
