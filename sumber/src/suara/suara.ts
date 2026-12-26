/* Efek suara, dibuat langsung dari kode. */
import { nanti } from '../inti/kini';

/* ===== SUARA =====
   Semua bunyi dibuat dari gelombang dan desis di sini, tanpa berkas audio. bake merekamnya sekali saat game dibuka, jadi memutarnya ringan.
   AU = keadaannya: ctx baru ada setelah pemain mengklik atau mengetuk (aturan browser), vol 0 sampai 1, n = yang sedang berbunyi, last = [waktu, kerasnya] terakhir tiap bunyi.
   hum = nada dari f ke to, hiss = desis yang disaring. t = mulai, d = lama, g = keras, a = lama naiknya, h = bagian yang ditahan sebelum mengecil */
const AU: any = { ctx: null, out: null, on: true, vol: 0.6, buf: {}, last: {}, n: 0, log: null },
  SR = 32000;
const swell = (c, n, t, d, g, a, h) => {
  const v = c.createGain(),
    p = v.gain;
  p.setValueAtTime(0, t);
  p.linearRampToValueAtTime(g, t + a);
  p.setValueAtTime(g, Math.max(t + a, t + d * h));
  p.exponentialRampToValueAtTime(g * 0.012, t + d);
  p.linearRampToValueAtTime(0, t + d + 0.008);
  n.connect(v).connect(c.destination);
  n.start(t);
  n.stop(t + d + 0.01);
};
const hum = (c, f, to, t, d, g, { w = 'sine', a = 0.004, h = 0, lp = 0 } = {}) => {
  const n = c.createOscillator();
  n.type = w;
  n.frequency.setValueAtTime(f, t);
  if (to !== f) n.frequency.exponentialRampToValueAtTime(to, t + d);
  if (!lp) {
    swell(c, n, t, d, g, a, h);
    return;
  }
  const l = c.createBiquadFilter();
  l.type = 'lowpass';
  l.frequency.value = lp;
  n.connect(l);
  swell(c, { connect: v => l.connect(v), start: x => n.start(x), stop: x => n.stop(x) }, t, d, g, a, h);
};
const hiss: any = (c, k, f, to, t, d, g, { q = 1, a = 0.002, h = 0 } = {}) => {
  if (!hiss.b) {
    hiss.b = c.createBuffer(1, SR * 2, SR);
    const s = hiss.b.getChannelData(0);
    for (let i = 0; i < s.length; i++) s[i] = Math.random() * 2 - 1;
  }
  const n = c.createBufferSource(),
    l = c.createBiquadFilter();
  n.buffer = hiss.b;
  n.loop = true;
  l.type = k;
  l.Q.value = q;
  l.frequency.setValueAtTime(f, t);
  if (to !== f) l.frequency.exponentialRampToValueAtTime(to, t + d);
  n.connect(l);
  swell(c, { connect: v => l.connect(v), start: x => n.start(x, Math.random()), stop: x => n.stop(x) }, t, d, g, a, h);
};
const notes = (c, l, gap, d, g, o) => l.forEach((f, i) => hum(c, f, f, i * gap, d, g, o)),
  brass = (c, f, t, d, g = 0.5) => {
    for (const k of [1, 1.006, 1.5, 2])
      hum(c, f * k * 0.97, f * k, t, d, g / (k > 1.2 ? 2.4 : 1), { w: 'sawtooth', a: 0.09, h: 0.65, lp: f * 5 });
  },
  drum = (c, t, g = 1) => {
    hum(c, 130, 46, t, 0.3, g);
    hiss(c, 'lowpass', 700, 160, t, 0.14, g * 0.5);
  };
/* nama: [panjang rekaman, jeda paling singkat antar bunyi yang sama (detik), keras, cara membuatnya] */
const SND = {
  /* kerja */
  pick: [
    0.3,
    0.09,
    0.2,
    c => {
      hum(c, 2350, 2250, 0, 0.16, 0.5, { w: 'triangle' });
      hum(c, 3720, 3600, 0, 0.1, 0.3);
      hiss(c, 'bandpass', 4200, 2600, 0, 0.05, 0.7);
      hum(c, 210, 120, 0, 0.07, 0.5);
    }
  ],
  chop: [
    0.22,
    0.07,
    0.27,
    c => {
      hiss(c, 'bandpass', 1150, 600, 0, 0.1, 0.9, { q: 1.4 });
      hum(c, 210, 95, 0, 0.14, 1, { w: 'triangle' });
      hiss(c, 'highpass', 3200, 3200, 0, 0.02, 0.4);
    }
  ],
  ham: [
    0.2,
    0.08,
    0.2,
    c => {
      hum(c, 560, 430, 0, 0.09, 0.7, { w: 'triangle' });
      hum(c, 1240, 1130, 0, 0.05, 0.3);
      hiss(c, 'bandpass', 2400, 1500, 0, 0.035, 0.8);
    }
  ],
  tree: [
    1.5,
    0.25,
    0.42,
    c => {
      for (const [t, g] of [
        [0, 0.5],
        [0.1, 0.35],
        [0.17, 0.6],
        [0.3, 0.45],
        [0.38, 0.7],
        [0.5, 0.5]
      ])
        hiss(c, 'bandpass', 1500 - t * 900, 800, t, 0.07, g, { q: 2 });
      hiss(c, 'lowpass', 900, 300, 0.45, 0.45, 0.3, { a: 0.25 });
      hum(c, 95, 38, 0.8, 0.4, 1);
      hiss(c, 'lowpass', 620, 140, 0.8, 0.5, 0.9);
    }
  ],
  coin: [
    0.42,
    0.12,
    0.15,
    c => {
      hum(c, 1568, 1568, 0, 0.13, 0.6, { w: 'triangle' });
      hum(c, 2093, 2093, 0.06, 0.32, 0.7, { w: 'triangle' });
      hum(c, 4186, 4186, 0.06, 0.16, 0.2);
    }
  ],
  log: [
    0.25,
    0.12,
    0.24,
    c => {
      hum(c, 240, 150, 0, 0.1, 0.9, { w: 'triangle' });
      hum(c, 190, 120, 0.06, 0.13, 0.7, { w: 'triangle' });
      hiss(c, 'lowpass', 1100, 400, 0, 0.07, 0.5);
    }
  ],
  built: [
    1,
    0.15,
    0.36,
    c => {
      for (const t of [0, 0.13]) {
        hum(c, 520, 410, t, 0.08, 0.6, { w: 'triangle' });
        hiss(c, 'bandpass', 2200, 1400, t, 0.03, 0.7);
      }
      for (const f of [392, 494, 587, 784]) hum(c, f, f, 0.27, 0.65, 0.3, { w: 'triangle', a: 0.012 });
    }
  ],
  ready: [
    0.5,
    0.6,
    0.17,
    c => {
      hum(c, 392, 392, 0, 0.14, 0.6, { w: 'triangle', a: 0.012, h: 0.4 });
      hum(c, 587, 587, 0.12, 0.32, 0.7, { w: 'triangle', a: 0.012, h: 0.2 });
    }
  ],
  /* bertarung */
  hit: [
    0.26,
    0.05,
    0.26,
    c => {
      hiss(c, 'bandpass', 5200, 3000, 0, 0.05, 0.8, { q: 0.8 });
      hum(c, 2710, 2600, 0, 0.2, 0.22);
      hum(c, 1830, 1700, 0, 0.13, 0.26, { w: 'triangle' });
      hum(c, 170, 85, 0, 0.08, 0.6);
    }
  ],
  slam: [
    0.5,
    0.08,
    0.4,
    c => {
      hum(c, 125, 42, 0, 0.4, 1, { h: 0.1 });
      hiss(c, 'lowpass', 850, 160, 0, 0.26, 0.7);
    }
  ],
  bow: [
    0.2,
    0.05,
    0.19,
    c => {
      hiss(c, 'bandpass', 2300, 800, 0.01, 0.13, 0.8, { q: 1.2, a: 0.02 });
      hum(c, 360, 190, 0, 0.07, 0.6, { w: 'triangle' });
    }
  ],
  dart: [
    0.3,
    0.06,
    0.28,
    c => {
      hum(c, 230, 95, 0, 0.12, 0.9, { w: 'triangle' });
      hiss(c, 'bandpass', 1700, 500, 0.01, 0.2, 0.8, { q: 1.1, a: 0.015 });
    }
  ],
  gun: [
    0.7,
    0.08,
    0.44,
    c => {
      hum(c, 150, 36, 0, 0.5, 1, { h: 0.12 });
      hiss(c, 'lowpass', 1700, 190, 0, 0.4, 0.75);
      hiss(c, 'highpass', 2600, 2600, 0, 0.02, 0.35);
    }
  ],
  bomb: [
    0.55,
    0.1,
    0.09,
    c => {
      hum(c, 1250, 430, 0, 0.5, 0.6, { a: 0.04, h: 0.7 });
      hum(c, 140, 90, 0, 0.08, 0.4);
    }
  ],
  blast: [
    1,
    0.07,
    0.5,
    c => {
      hum(c, 95, 28, 0, 0.7, 1, { h: 0.15 });
      hiss(c, 'lowpass', 1500, 110, 0, 0.9, 0.8, { h: 0.06 });
      hiss(c, 'bandpass', 700, 260, 0.06, 0.4, 0.35);
    }
  ],
  orb: [
    0.34,
    0.06,
    0.17,
    c => {
      hum(c, 470, 1080, 0, 0.26, 0.6, { a: 0.015 });
      hum(c, 705, 1610, 0.015, 0.24, 0.35, { a: 0.015 });
      hiss(c, 'highpass', 5200, 5200, 0, 0.12, 0.1);
    }
  ],
  ice: [
    0.42,
    0.07,
    0.18,
    c => {
      for (const [f, t] of [
        [2637, 0],
        [3520, 0.035],
        [4186, 0.07]
      ])
        hum(c, f, f * 0.98, t, 0.28, 0.4);
      hiss(c, 'highpass', 6200, 6200, 0, 0.12, 0.3);
    }
  ],
  flame: [
    0.8,
    0.12,
    0.4,
    c => {
      hiss(c, 'lowpass', 2100, 380, 0, 0.72, 1, { a: 0.07, h: 0.3 });
      hiss(c, 'bandpass', 420, 240, 0, 0.6, 0.6, { a: 0.05 });
    }
  ],
  zap: [
    0.45,
    0.08,
    0.3,
    c => {
      for (const [t, g] of [
        [0, 1],
        [0.045, 0.6],
        [0.09, 0.8],
        [0.16, 0.4]
      ])
        hiss(c, 'bandpass', 3600 - t * 9000, 900, t, 0.06, g, { q: 1.6 });
      hum(c, 1100, 70, 0, 0.24, 0.35, { w: 'sawtooth', lp: 2600 });
      hiss(c, 'lowpass', 420, 110, 0.08, 0.34, 0.6);
    }
  ],
  ward: [
    0.8,
    0.2,
    0.26,
    c => {
      for (const [f, t] of [
        [440, 0],
        [660, 0.05],
        [880, 0.1],
        [1320, 0.15]
      ])
        hum(c, f, f * 1.01, t, 0.55, 0.34, { a: 0.09, h: 0.2 });
    }
  ],
  die: [
    0.34,
    0.06,
    0.24,
    c => {
      hum(c, 330, 92, 0, 0.25, 0.8, { w: 'triangle', a: 0.012 });
      hiss(c, 'lowpass', 900, 240, 0.05, 0.2, 0.6);
      hum(c, 95, 55, 0.13, 0.13, 0.6);
    }
  ],
  raze: [
    1.7,
    0.2,
    0.62,
    c => {
      hum(c, 78, 27, 0, 0.9, 1);
      for (const [t, g] of [
        [0, 1],
        [0.17, 0.7],
        [0.3, 0.85],
        [0.52, 0.6],
        [0.78, 0.4]
      ])
        hiss(c, 'lowpass', 1300 - t * 900, 150, t, 0.55, g);
      for (const t of [0.1, 0.24, 0.4, 0.62]) hiss(c, 'bandpass', 1900, 900, t, 0.05, 0.45, { q: 2 });
    }
  ],
  /* perintah dan pesan */
  tap: [
    0.06,
    0.03,
    0.1,
    c => {
      hum(c, 760, 620, 0, 0.045, 0.8, { w: 'triangle' });
    }
  ],
  go: [
    0.14,
    0.08,
    0.11,
    c => {
      hum(c, 440, 440, 0, 0.05, 0.8, { w: 'triangle' });
      hum(c, 587, 587, 0.05, 0.08, 0.8, { w: 'triangle' });
    }
  ],
  atk: [
    0.18,
    0.08,
    0.15,
    c => {
      hum(c, 330, 247, 0, 0.07, 0.9, { w: 'triangle' });
      hum(c, 247, 196, 0.06, 0.11, 0.9, { w: 'triangle' });
      hiss(c, 'bandpass', 4600, 3800, 0, 0.04, 0.35);
    }
  ],
  bad: [
    0.26,
    0.25,
    0.12,
    c => {
      for (const t of [0, 0.11]) hum(c, 175, 156, t, 0.1, 0.8, { w: 'square', a: 0.006, h: 0.4, lp: 900 });
    }
  ],
  good: [0.6, 0.6, 0.2, c => notes(c, [523, 784], 0.11, 0.4, 0.6, { w: 'triangle', a: 0.01 })],
  item: [0.55, 0.2, 0.18, c => notes(c, [1047, 1319, 1568], 0.06, 0.36, 0.45, { w: 'triangle' })],
  level: [1, 0.5, 0.27, c => notes(c, [523, 659, 784, 1047], 0.1, 0.5, 0.5, { w: 'triangle', a: 0.01 })],
  hero: [
    1.5,
    0.6,
    0.32,
    c => {
      brass(c, 262, 0, 0.26);
      brass(c, 330, 0.2, 0.26);
      brass(c, 392, 0.4, 0.95, 0.6);
      drum(c, 0, 0.6);
      drum(c, 0.4, 0.8);
    }
  ],
  loss: [1.1, 0.8, 0.26, c => notes(c, [330, 277, 220], 0.2, 0.55, 0.6, { w: 'triangle', a: 0.02, h: 0.2 })],
  alarm: [
    1.25,
    2,
    0.36,
    c => {
      for (const t of [0, 0.3, 0.6])
        for (const [k, g] of [
          [1, 0.6],
          [2.41, 0.3],
          [3.9, 0.16]
        ])
          hum(c, 660 * k, 655 * k, t, 0.55, g);
    }
  ],
  horn: [
    2.6,
    3,
    0.45,
    c => {
      brass(c, 147, 0, 0.75);
      brass(c, 196, 0.72, 1.7, 0.65);
      for (const t of [0, 0.36, 0.72, 1.08, 1.44]) drum(c, t, 0.75);
    }
  ],
  win: [
    2.6,
    1,
    0.45,
    c => {
      [
        [392, 0, 0.22],
        [392, 0.2, 0.22],
        [523, 0.4, 0.4],
        [494, 0.78, 0.22],
        [587, 0.98, 1.5]
      ].forEach(([f, t, d]) => brass(c, f, t, d));
      brass(c, 392, 0.98, 1.5, 0.4);
      for (const t of [0, 0.4, 0.98]) drum(c, t, 0.8);
    }
  ],
  lose: [
    2.7,
    1,
    0.42,
    c => {
      [
        [294, 0, 0.5],
        [277, 0.48, 0.5],
        [262, 0.96, 0.5],
        [196, 1.44, 1.2]
      ].forEach(([f, t, d]) => brass(c, f, t, d));
      drum(c, 0, 0.6);
      drum(c, 1.44, 1);
    }
  ]
};
/* rekam satu bunyi sepanjang d detik, lalu samakan puncaknya supaya angka keras di SND bisa dibandingkan */
const level1 = s => {
  let m = 0;
  for (const v of s) m = Math.max(m, Math.abs(v));
  if (m > 0) for (let i = 0; i < s.length; i++) s[i] /= m;
  return m > 0;
};
const rec = async (O, d, f) => {
  const c = new O(1, Math.ceil(d * SR), SR);
  f(c);
  const b = await c.startRendering(),
    s = b.getChannelData(0),
    e = Math.min(s.length, 480);
  if (!level1(s)) return null;
  /* ekornya dihaluskan supaya tidak berbunyi klik */ for (let i = 1; i <= e; i++) s[s.length - i] *= i / e;
  return b;
};
const bake = async () => {
  const O = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!O) return;
  for (const k in SND)
    try {
      const b = await rec(O, SND[k][0], SND[k][3]);
      if (b) AU.buf[k] = b;
    } catch (e) {
      console.error('suara', k, e);
    }
  await nanti.bakeMus(O);
};

export { AU, SND, SR, bake, hiss, hum, level1, rec };
