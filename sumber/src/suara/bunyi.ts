/* Memutar efek suara dan bunyi galian. */
import { kini } from '../inti/kini';
import { clamp } from '../peta/peta';
import { eye } from '../gambar/adegan';
import { mid } from '../peta/jalur';
import { AU, SND } from './suara';

/* bunyikan k. Dengan x, z: makin jauh dari tengah layar makin pelan, dan terdengar dari sisi kiri atau kanannya. Tanpa x, z: selalu terdengar sama keras.
   Bunyi yang sama tidak diulang sebelum jedanya lewat, kecuali yang baru jauh lebih keras karena lebih dekat */
const sfx = (k, x?, z?) => {
  const c = AU.ctx,
    b = AU.buf[k],
    s = SND[k];
  if (!s || !AU.on || !AU.vol) return;
  let v = s[2],
    p = 0;
  if (x != null) {
    if (kini.demo || document.hidden) return;
    const dx = x - eye.x,
      dz = z - eye.z,
      q = 1 - Math.hypot(dx, dz) / (10 + eye.d * 0.75);
    if (!(q > 0.04)) return;
    v *= q ** 1.5 * Math.max(0.35, 1.2 - eye.d / 117);
    p = clamp((dx * Math.cos(eye.yaw) - dz * Math.sin(eye.yaw)) / (6 + eye.d * 0.5), -0.8, 0.8);
  }
  const t = performance.now() / 1000,
    l = AU.last[k];
  if ((l && t - l[0] < s[1] && v < l[1] * 1.6) || (x != null && AU.n >= 28)) return;
  AU.last[k] = [t, v];
  AU.log?.push([k, +v.toFixed(3), +p.toFixed(2), t]);
  if (!b || c?.state !== 'running') return;
  const n = c.createBufferSource(),
    g = c.createGain(),
    o = p && c.createStereoPanner ? c.createStereoPanner() : null;
  n.buffer = b;
  if (x != null) n.playbackRate.value = 0.93 + Math.random() * 0.14;
  g.gain.value = v;
  n.connect(g);
  if (o) {
    o.pan.value = p;
    g.connect(o).connect(AU.out);
  } else g.connect(AU.out);
  AU.n++;
  n.onended = () => {
    AU.n--;
    g.disconnect();
    o?.disconnect();
  };
  n.start();
};
/* bunyi untuk pesan, dicocokkan dari kalimatnya, yang pertama cocok dipakai. Dengan begini pesan yang dikirim host ke layar teman ikut berbunyi. Kalau kalimat pesannya diubah, periksa juga daftar ini */
const CUE: any[] = [
    [/^Raid monster datang/, 'horn'],
    [/ diserang /, 'alarm'],
    [/^(Belum|Tidak) |muncul lagi/i, 'bad'],
    [/naik ke level/, 'level'],
    [/ datang\.|bangkit kembali/, 'hero'],
    [/ siap\.|selesai|tumbang|menang lawan|Kotamu selamat|\) (gugur|hancur|jatuh)|sudah kalah\./, 'good'],
    [/ (membawa|mengambil|menukar|berpindah) /, 'item'],
    [/kurang|penuh|hanya boleh|butuh|tidak (bisa|ada|cukup)|^Sudah |sudah maksimum|tertutup|terlalu|masih hidup|sedang d/, 'bad'],
    [/hancur|gugur|jatuh|kalah|habis/, 'loss']
  ],
  cue = m => {
    const c = CUE.find(([r]) => r.test(m));
    if (c) sfx(c[1]);
  };
const SHOT = { arrow: 'bow', dart: 'dart', ball: 'gun', shell: 'gun', bomb: 'bomb', orb: 'orb', ice: 'ice', flame: 'flame' };
/* ketukan beliung dari dalam tambang yang sedang dikerjakan, di sekitar kamera */
let dig = 0;
const stepDig = dt => {
  if (kini.demo || (dig -= dt) > 0) return;
  dig = 0.4 + Math.random() * 0.2;
  for (const u of kini.units) {
    const k = u.task;
    if (k?.t === 'gold' && k.st === 'in' && Math.abs(u.x - eye.x) < 48 && Math.abs(u.z - eye.z) < 48) sfx('pick', ...mid(k.mine));
  }
};

export { SHOT, cue, sfx, stepDig };
