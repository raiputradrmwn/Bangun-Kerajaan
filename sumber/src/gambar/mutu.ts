/* Kualitas gambar dan ukuran layar. */
import { kini } from '../inti/kini';
import { $ } from '../inti/dasar';
import { NET, S, guest } from '../inti/kerajaan';
import { R } from './render';
import { cam, sun } from './adegan';
import { hiasan } from './tanaman';
import { toast } from '../antarmuka/pesan';
import { ov } from '../antarmuka/masukan';
import { mem } from '../antarmuka/lobi';
import { PL } from '../teman/siaran';

/* KUALITAS GAMBAR. GQ = tingkatnya: [ketajaman, ukuran bayangan]. gfx = pilihan pemain: 0 otomatis, 1 bagus, 2 ringan. Otomatis menurunkan satu tingkat tiap kali dalam empat detik rata-ratanya di bawah 45 gambar per detik, atau lebih dari 5% gambarnya lebih lama dari 33 milidetik. Sesudah turun, empat detik berikutnya tidak dinilai. Kalau sampai tingkat terakhir tidak menolong, gambarnya dikembalikan */
const GQ = [
  [2, 2048],
  [1.5, 1024],
  [1, 0],
  [0.75, 0]
];
let gfx = 0,
  lvG = 0,
  gT = 0,
  gN = 0,
  gL: number[] = [],
  gBase = 0,
  gEnd = false,
  gSkip = 1,
  fps = 0,
  fT = 0,
  fN = 0;
const setG = l => {
  lvG = l;
  const m = GQ[l][1],
    k = sun.shadow;
  sun.castShadow = !!m;
  hiasan(l < 2);
  if (m && k.mapSize.x !== m) {
    k.mapSize.set(m, m);
    (k.map as any)?.dispose();
    k.map = null;
  }
  size();
};
const setGfx = (v, quietly?) => {
  gfx = v === 1 || v === 2 ? v : 0;
  gT = gN = gBase = 0;
  gEnd = false;
  gSkip = 1;
  setG(gfx === 2 ? 2 : 0);
  $('w-gfx').value = gfx;
  if (!quietly) mem.set('gfx', gfx);
};
const watchG = real => {
  fT += real;
  fN++;
  if (fT >= 1) {
    fps = Math.round(fN / fT);
    fT = fN = 0;
    if ($('set').open) $('g-now').textContent = nowG();
  }
  if (gfx || gEnd || kini.demo || document.hidden || real > 0.5 || S.pause) {
    gT = gN = 0;
    gL = [];
    return;
  }
  gT += real;
  gL.push(real);
  gN++;
  if (gT < 4) return;
  /* f = seberapa berat: 1 = tepat di batas */
  const p95 = gL.sort((a, b) => a - b)[Math.floor(gN * 0.95)],
    f = Math.max((gT / gN) * 45, p95 / 0.033);
  gT = gN = 0;
  gL = [];
  if (gSkip-- > 0) return;
  if (f <= 1) {
    if (gBase) {
      gBase = 0;
      toast('Gambar dibuat lebih ringan supaya permainannya lancar. Bisa diubah di Setting.', 6);
    }
    return;
  }
  if (lvG < GQ.length - 1) {
    gBase = gBase || f;
    gSkip = 1;
    setG(lvG + 1);
  } else {
    gEnd = true;
    if (f > gBase * 0.85) setG(0);
  }
};
/* keterangan kelancaran di Setting, supaya mudah dicari penyebabnya kalau terasa patah-patah */
const nowG = () => {
  const v = PL.v.map(v => v[2]),
    j = v.length ? Math.max(...v) - Math.min(...v) : 0;
  return (
    `Layar ini: ${fps} gambar per detik${fps < 30 ? ' (berat)' : ''}. ` +
    (guest() && NET.on
      ? `Sambungan ke host: ${j < 0.12 ? 'lancar' : j < 0.4 ? 'agak tersendat' : 'tersendat'}.`
      : `Hitungan permainan: ${kini.msStep < 8 ? 'ringan' : kini.msStep < 20 ? 'agak berat' : 'berat'}.`)
  );
};
/* layar besar yang rapat (misalnya 4K atau Retina) tidak digambar di atas PIKSEL titik, karena bedanya hampir tidak terlihat tetapi beratnya berlipat */
const PIKSEL = 4.2e6;
const size = () => {
  kini.W = $('app').clientWidth || 1;
  kini.H = $('app').clientHeight || 1;
  kini.DP = Math.min(lvG ? 1.5 : 2, devicePixelRatio || 1);
  R.setPixelRatio(Math.min(GQ[lvG][0], devicePixelRatio || 1, Math.max(0.75, Math.sqrt(PIKSEL / (kini.W * kini.H)))));
  R.setSize(kini.W, kini.H, false);
  ov.width = kini.W * kini.DP;
  ov.height = kini.H * kini.DP;
  cam.aspect = kini.W / kini.H;
  const f = innerWidth <= 800 ? 0.1 : 0.06;
  cam.setViewOffset(kini.W, kini.H, 0, kini.H * f, kini.W, kini.H);
  cam.updateProjectionMatrix();
};

export { setGfx, size, watchG };
