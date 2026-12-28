/* Putaran utama. */
import { kini, nanti } from './kini';
import { NET, S, guest } from './kerajaan';
import { clamp } from '../peta/peta';
import { R } from '../gambar/render';
import { cam, scene } from '../gambar/adegan';
import { aturJauh, pilihDekat } from '../gambar/potongan';
import { susun } from '../gambar/pasukan';
import { stepMus } from '../suara/musik';
import { aim } from '../antarmuka/kamera';
import { drawMini } from '../antarmuka/petaMini';
import { ui } from '../antarmuka/panel';
import { modal } from '../antarmuka/tabelData';
import { demoCam, keepSave } from '../antarmuka/lobi';
import { guestTick, hostTick, puppet } from '../teman/siaran';
import { step } from '../main/langkah';
import { overlay } from '../gambar/label';
import { visuals } from '../gambar/gerak';
import { watchG } from '../gambar/mutu';

/* sim = memajukan permainan selama real detik. Main sendiri berhenti saat jeda atau ada menu terbuka, main dengan teman tidak pernah berhenti. Di layar teman, puppet hanya menggerakkan yang dikirim host */
/* Hitungan permainan berjalan 30 kali per detik, tidak ikut jumlah gambar per detik (20 kali kalau komputernya berat). owe = waktu yang belum dihitung, HZ = panjang satu langkah, msStep = lama menghitung satu langkah dalam milidetik */
let owe = 0;
let HZ = 1 / 30;
kini.msStep = 0;
/* jatah = berapa milidetik boleh dipakai menghitung di satu gambar. Kalau komputernya sempat tertahan, sisanya dikejar sedikit demi sedikit di gambar berikutnya (paling banyak satu detik), supaya satu jeda tidak menjadi jeda yang lebih panjang */
const JATAH = 12;
const play = (real, jatah) => {
  const mulai = performance.now();
  owe = jatah < 1e9 ? Math.min(1, owe + real) : owe + real;
  while (owe >= HZ - 1e-6) {
    owe = Math.max(0, owe - HZ);
    for (const u of kini.units) {
      u.lx = u.x;
      u.lz = u.z;
      u.lw = u.w;
    }
    const a = performance.now();
    step(HZ);
    const b = performance.now();
    kini.msStep += (b - a - kini.msStep) * 0.04;
    if (b - mulai > jatah) break;
  }
  /* komputer yang sangat berat: 15 kali per detik. Gerakannya tetap halus karena digambar di antara dua langkah */
  HZ = kini.msStep > 13 ? 1 / 15 : kini.msStep > 7 && (HZ < 0.05 || kini.msStep < 10) ? 0.05 : kini.msStep < 4 ? 1 / 30 : HZ;
};
/* selama digambar, semua yang bergerak ditaruh di antara dua langkah terakhir supaya halus. unmix mengembalikannya */
let back1 = 0;
const mix = () => {
  back1 = 0;
  if (guest() && NET.on) return;
  const f = Math.min(1, owe / HZ);
  back1 = (1 - f) * HZ;
  S.time -= back1;
  for (const s of kini.shots) {
    s.kt = s.t;
    s.t = Math.max(0, s.t - back1);
  }
  for (const u of kini.units) {
    u.kx = null;
    if (u.lx == null || u.off) continue;
    const x = u.x - u.lx,
      z = u.z - u.lz,
      w = u.w - u.lw;
    if (Math.abs(x) + Math.abs(z) > 1.5) continue;
    u.kx = u.x;
    u.kz = u.z;
    u.kw = u.w;
    u.x = u.lx + x * f;
    u.z = u.lz + z * f;
    u.w = u.lw + w * f;
  }
};
const unmix = () => {
  if (guest() && NET.on) return;
  S.time += back1;
  for (const s of kini.shots) if (s.kt != null) s.t = s.kt;
  for (const u of kini.units)
    if (u.kx != null) {
      u.x = u.kx;
      u.z = u.kz;
      u.w = u.kw;
      u.kx = null;
    }
};
const sim = (real, jatah = 1e9) => {
  if (guest() && NET.on) puppet(real);
  else if (kini.demo || (!S.pause && (NET.role || !modal()))) play(real, jatah);
  if (NET.role && (NET.acc += real) >= 0.19) {
    /* sisanya dibawa ke detak berikutnya, supaya tetap 5 kali per detik */ NET.acc = clamp(NET.acc - 0.2, -0.01, 0.1);
    NET.role === 'host' ? hostTick() : guestTick();
  }
};
nanti.sim = sim;

kini.lt = 0;
let acc = 0;
const frame = t => {
  requestAnimationFrame(frame);
  /* nyata = lama gambar yang sebenarnya, untuk menilai kelancaran */
  const nyata = Math.max(0, (t - kini.lt) / 1000 || 0),
    real = Math.min(1, nyata),
    dt = Math.min(0.1, real);
  kini.lt = t;
  sim(real, JATAH);
  aim(dt);
  if (kini.demo) demoCam();
  aturJauh();
  mix();
  visuals(real);
  susun();
  if (kini.petaG) pilihDekat(kini.petaG);
  R.render(scene, cam);
  overlay(real);
  unmix();
  watchG(nyata);
  /* panel dan peta mini: delapan kali per detik, empat kali di kualitas paling ringan */
  if ((acc += dt) > (kini.hemat ? 0.24 : 0.12)) {
    acc = 0;
    stepMus();
    if (!kini.demo) {
      ui();
      drawMini();
      keepSave();
    }
  }
};

export { frame, sim };
