/* Musik latar, dibuat langsung dari kode. */
import { kini, nanti } from '../inti/kini';
import { PI } from '../gambar/model';
import { AU, SR, hiss, hum, level1, rec } from './suara';

/* ===== MUSIK LATAR =====
   Lagunya ditulis di SONG dan dimainkan alat musik buatan di INS, juga tanpa berkas audio. Tiga lagu tenang bergantian dengan susunan yang diacak dan jeda di antaranya, lalu lagu raid selama kotamu diserbu.
   MU = keadaannya: vol 0 sampai 1, k = lagu yang sedang main, ev = nadanya [detik, alat, nada, lama, keras], i = nada berikutnya, t0 = waktu mulainya, at = paling cepat mulai lagi, live = yang sedang berbunyi */
const MU: any = { vol: 0.6, c: null, out: null, ch: {}, ok: false, k: '', ev: [], len: 0, i: 0, t0: 0, at: 0, bag: [], live: new Set() };
/* nada memakai nomor MIDI: 69 = A4 = 440 Hz. midi('F#4') = 66 */
const freqOf = m => 440 * 2 ** ((m - 69) / 12),
  midi = s => {
    const [, n, a, o] = /^([A-G])([#b]?)(\d)$/.exec(s);
    return 12 * (+o + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[n] + (a === '#' ? 1 : a === 'b' ? -1 : 0);
  };
/* satu gelombang sinus dengan k putaran penuh sepanjang rekaman, jadi sambungannya mulus saat diulang */
const wave = (s, k, a, ph = Math.random() * 2 * PI) => {
  const w = (2 * PI * k) / s.length,
    q = 2 * Math.cos(w);
  let y1 = a * Math.sin(ph - w),
    y2 = a * Math.sin(ph - 2 * w);
  for (let i = 0; i < s.length; i++) {
    const y = q * y1 - y2;
    y2 = y1;
    y1 = y;
    s[i] += y;
  }
};
/* alat musik. p = nada yang direkam (nada lain digeser dari yang terdekat), d = panjang rekaman, loop = nadanya ditahan, g = keras, pan = kiri atau kanan, wet = gema, a dan r = lama naik dan lama hilangnya, mk mengisi rekaman s dengan nada f dan mengembalikan nada yang sebenarnya */
const INS = {
  /* kecapi: senar yang dipetik, desis yang berputar di jalur sepanjang satu gelombang dan makin redup */
  lute: {
    p: [42, 54, 66, 78],
    d: 3,
    g: 0.37,
    pan: -0.22,
    wet: 0.2,
    a: 0.004,
    r: 0.25,
    mk: (s, f) => {
      const L = Math.max(2, Math.floor(SR / f - 0.5)),
        k = 10 ** ((-3 * L) / SR / (f < 120 ? 3.4 : f < 240 ? 2.8 : f < 500 ? 2.1 : 1.6)),
        b = [];
      let v = 0,
        q = 0;
      for (let i = 0; i < L; i++) {
        v += 0.55 * (Math.random() * 2 - 1 - v);
        b.push(v);
      }
      const n = Math.floor(L * 0.18);
      for (let i = 0; i < L; i++) q += s[i] = b[i] - 0.6 * b[(i + n) % L];
      for (let i = 0; i < L; i++) s[i] -= q / L;
      for (let i = L; i < s.length; i++) s[i] = k * 0.5 * (s[i - L] + (i > L ? s[i - L - 1] : 0));
      return SR / (L + 0.5);
    }
  },
  flute: {
    p: [69, 76, 83],
    d: 3,
    loop: 1,
    g: 0.14,
    pan: 0.2,
    wet: 0.42,
    a: 0.055,
    r: 0.16,
    mk: (s, f) => {
      const n = s.length,
        K = Math.round(f * 3),
        B = (0.0032 * K) / 15;
      let v = 0;
      for (let i = 0; i < n; i++) {
        const t = (2 * PI * i) / n,
          p = K * t + B * Math.sin(15 * t),
          z = Math.random() * 2 - 1;
        v += 0.3 * (z - v);
        s[i] =
          (Math.sin(p) + 0.26 * Math.sin(2 * p) + 0.1 * Math.sin(3 * p) + 0.03 * Math.sin(4 * p)) * (1 + 0.07 * Math.sin(15 * t + 0.6)) +
          (z - v) * 0.035;
      }
      return K / 3;
    }
  },
  pad: {
    p: [45, 53, 61, 69],
    d: 4,
    loop: 1,
    g: 0.082,
    pan: 0,
    wet: 0.5,
    a: 0.9,
    r: 1.2,
    mk: (s, f) => {
      const K = Math.round(f * 4);
      for (let h = 1; h < 8; h++) for (const j of [-1, 0, 1]) wave(s, h * K + j, h ** -1.6);
      return K / 4;
    }
  },
  horn: {
    p: [62, 70],
    d: 3,
    loop: 1,
    g: 0.17,
    pan: 0.12,
    wet: 0.38,
    a: 0.06,
    r: 0.16,
    mk: (s, f) => {
      const K = Math.round(f * 3);
      [1, 0.85, 0.62, 0.42, 0.27, 0.17, 0.1, 0.06].forEach((a, h) => {
        wave(s, (h + 1) * K, a);
        wave(s, (h + 1) * K + 1, a * 0.3);
      });
      return K / 3;
    }
  },
  boom: {
    d: 0.5,
    g: 0.42,
    pan: 0,
    wet: 0.25,
    a: 0.001,
    r: 0.05,
    hit: c => {
      hum(c, 108, 50, 0, 0.42, 1, { h: 0.05 });
      hiss(c, 'lowpass', 420, 140, 0, 0.12, 0.4);
    }
  },
  tak: {
    d: 0.12,
    g: 0.17,
    pan: 0.3,
    wet: 0.25,
    a: 0.001,
    r: 0.03,
    hit: c => {
      hiss(c, 'bandpass', 3300, 2500, 0, 0.06, 0.7, { q: 0.8 });
      hum(c, 430, 300, 0, 0.05, 0.35);
    }
  }
};
const bakeMus = async O => {
  try {
    const o = new O(1, 1, SR);
    for (const k in INS) {
      const I = INS[k];
      I.b = [];
      if (I.hit) {
        I.b.push({ b: await rec(O, I.d, I.hit), f: 0 });
        continue;
      }
      for (const m of I.p) {
        const b = o.createBuffer(1, I.d * SR, SR),
          s = b.getChannelData(0),
          f = I.mk(s, freqOf(m));
        level1(s);
        I.b.push({ b, f });
        await new Promise(r => setTimeout(r));
      }
    }
    MU.ok = true;
  } catch (e) {
    console.error('musik', e);
  }
};
nanti.bakeMus = bakeMus;

/* bpm = ketukan per menit, bar = jumlah not seperdelapan per birama. Tiap bagian: [akor tiap birama, melodinya]. Melodi: nada.lama dalam not seperdelapan, - = diam */
const SONG = {
  pagi: {
    bpm: 84,
    bar: 8,
    A: [
      'D D G D Bm G A D',
      'A4.2 D5.2 F#5.3 E5.1 D5.2 E5.1 D5.1 A4.4 B4.2 D5.2 G5.3 F#5.1 F#5.2 D5.2 A4.4 B4.2 D5.2 F#5.3 E5.1 D5.2 B4.1 D5.1 G5.4 E5.3 F#5.1 E5.1 D5.1 C#5.2 D5.6 -.2'
    ],
    B: [
      'G D Em Bm G D C A',
      'B5.3 A5.1 G5.2 D5.2 A5.3 G5.1 F#5.2 D5.2 G5.2 F#5.1 E5.1 B4.2 E5.2 F#5.2 E5.1 D5.1 B4.4 D5.2 G5.2 B5.2 A5.1 G5.1 A5.2 F#5.2 D5.4 E5.2 G5.2 E5.2 C5.2 E5.2 D5.1 C#5.1 A4.4'
    ]
  },
  ladang: {
    bpm: 112,
    bar: 6,
    A: [
      'G G C G Em C D D G G C G Am D G G',
      'D5.2 G5.2 A5.2 B5.4 A5.1 G5.1 E5.2 G5.2 C6.2 B5.6 G5.2 B5.2 G5.2 E5.4 G5.2 F#5.2 A5.2 F#5.2 D5.6 D5.2 G5.2 A5.2 B5.3 A5.1 G5.2 E5.2 G5.2 E5.2 D5.4 B4.2 C5.2 E5.2 A5.2 F#5.3 E5.1 D5.2 G5.6 -.6'
    ],
    B: [
      'Em D C G Am Em D D Em D C G C D G G',
      'E5.3 F#5.1 G5.2 F#5.2 D5.2 A4.2 C5.3 D5.1 E5.2 D5.4 B4.2 C5.2 A4.2 C5.2 B4.2 E5.2 G5.2 F#5.4 E5.2 D5.6 E5.3 F#5.1 G5.2 A5.2 F#5.2 D5.2 G5.3 E5.1 C5.2 B4.2 D5.2 G5.2 A5.2 G5.2 E5.2 F#5.2 E5.2 D5.2 G5.6 -.6'
    ]
  },
  hutan: {
    bpm: 66,
    bar: 8,
    A: [
      'Dm G Dm C F C G Dm',
      'D5.3 E5.1 F5.2 A5.2 G5.2 B4.2 D5.4 F5.3 E5.1 D5.2 A4.2 C5.2 E5.4 -.2 F5.2 A5.2 C6.3 A5.1 G5.2 E5.2 C5.4 B4.2 D5.2 G5.2 F5.1 E5.1 D5.6 -.2'
    ],
    B: [
      'Am F C G Dm F C Dm',
      'A5.3 G5.1 E5.4 F5.2 E5.1 F5.1 A5.4 G5.3 E5.1 C5.2 E5.2 D5.6 -.2 D5.2 F5.2 A5.4 C6.3 A5.1 F5.4 E5.2 G5.2 E5.2 C5.2 D5.6 -.2'
    ]
  },
  raid: {
    bpm: 126,
    bar: 8,
    A: [
      'Dm Dm Bb C Dm Dm Bb A',
      'D4.3 D4.1 F4.2 A4.2 A4.3 G4.1 F4.4 F4.2 D4.2 Bb4.4 G4.3 A4.1 G4.2 E4.2 D4.3 D4.1 F4.2 A4.2 D5.3 C5.1 A4.4 Bb4.2 A4.2 G4.2 F4.2 E4.4 C#4.4'
    ],
    B: [
      'Gm Dm Bb C Gm Dm A A',
      'Bb4.3 A4.1 G4.4 A4.3 F4.1 D4.4 D4.2 F4.2 Bb4.4 C5.3 Bb4.1 G4.4 D5.3 C5.1 Bb4.2 G4.2 A4.2 F4.2 D4.4 E4.3 F4.1 E4.2 C#4.2 E4.8'
    ],
    form: [
      [
        ['A', '', 'r', 2],
        ['A', 'horn', 'r'],
        ['B', 'horn', 'rp'],
        ['A', 'horn', 'rp']
      ],
      [
        ['A', '', 'r', 2],
        ['B', 'horn', 'r'],
        ['A', 'horn', 'rp']
      ]
    ]
  }
};
/* susunan lagu tenang: [bagian, alat yang memegang melodi, p = dawai panjang, d = gendang pelan, r = gendang perang, jumlah birama kalau tidak penuh] */
const FORM = [
  [
    ['A', '', '', 4],
    ['A', 'lute', ''],
    ['B', 'flute', 'p'],
    ['A', 'flute', 'pd'],
    ['B', 'lute', 'p'],
    ['A', 'flute', 'p'],
    ['A', '', '', 2]
  ],
  [
    ['B', '', 'p', 4],
    ['A', 'flute', ''],
    ['B', 'lute', 'p'],
    ['A', 'lute', 'pd'],
    ['B', 'flute', 'pd'],
    ['A', 'lute', 'p'],
    ['A', '', '', 2]
  ],
  [
    ['A', '', '', 2],
    ['A', 'lute', ''],
    ['A', 'flute', 'p'],
    ['B', 'flute', 'pd'],
    ['A', 'lute', 'p']
  ]
];
/* petikan pengiring: urutan nada akor tiap not seperdelapan, -1 = diam. Yang terakhir dipakai saat kecapi memegang melodi */
const ARP = {
  8: [
    [0, 1, 2, 3, 4, 3, 2, 1],
    [0, 2, 3, 4, 5, 4, 3, 2],
    [0, 1, 3, 2, 4, 2, 3, 1],
    [0, 2, 1, 3, -1, 4, 3, 2],
    [0, -1, 2, -1, 1, -1, 2, -1]
  ],
  6: [
    [0, 2, 3, 4, 3, 2],
    [0, 1, 3, -1, 3, 2],
    [0, 2, 4, 3, 2, 3],
    [0, -1, 2, -1, 1, -1]
  ]
};
/* nada akor: akar, kuint, oktaf, terts, kuint, oktaf */
const chord = s => {
  const m = s.endsWith('m');
  let r = midi((m ? s.slice(0, -1) : s) + '3');
  if (r > 53) r -= 12;
  return [r, r + 7, r + 12, r + (m ? 15 : 16), r + 19, r + 24];
};
const compose = k => {
  const s = SONG[k],
    e = 30 / s.bpm,
    B = s.bar,
    ev = [],
    add = (t, i, m, d, g) => ev.push([Math.max(0, t + (Math.random() - 0.5) * 0.014), i, m, d, g * (0.86 + Math.random() * 0.24)]);
  let t = 0,
    c;
  for (const [p, mel, lay, bars] of nanti.pickOf(s.form || FORM)) {
    const C = s[p][0].split(' '),
      n = bars || C.length,
      all = ARP[B],
      P = mel === 'lute' ? [all[all.length - 1]] : [nanti.pickOf(all.slice(0, -1)), nanti.pickOf(all.slice(0, -1))];
    for (let b = 0; b < n; b++) {
      c = chord(C[b]);
      const t0 = t + b * B * e,
        a = P[b % 4 === 3 ? P.length - 1 : 0];
      if (!lay.includes('r'))
        for (let j = 0; j < B; j++)
          if (a[j] >= 0) add(t0 + j * e, 'lute', c[a[j]], a[j] ? 1.5 : 2.6, j ? 0.5 + 0.12 * <any>(j % 2 === 0) : 0.85);
      if (lay.includes('p')) for (const m of [c[2], c[3], c[4]]) add(t0, 'pad', m, B * e, lay.includes('r') ? 1.15 : 1);
      if (lay.includes('d')) {
        add(t0, 'boom', null, 0.45, 0.34);
        for (const j of B === 8 ? [4, 7] : [2, 4]) add(t0 + j * e, 'tak', null, 0.1, j === 4 ? 0.8 : 0.5);
      }
      /* gendang perang 3+3+2 dan bas yang berderap */
      if (lay.includes('r')) {
        for (const [j, g] of [
          [0, 1],
          [3, 0.7],
          [6, 0.8]
        ])
          add(t0 + j * e, 'boom', null, 0.45, g);
        for (const j of [2, 4, 5, 7]) add(t0 + j * e, 'tak', null, 0.1, j === 4 ? 1.3 : 0.8);
        for (const [j, q] of [
          [0, 0],
          [1, 0],
          [3, 0],
          [4, 0],
          [6, 0],
          [7, 1]
        ])
          add(t0 + j * e, 'lute', c[q], 0.34, j % 3 ? 0.75 : 1.15);
      }
    }
    if (mel) {
      let q = 0;
      for (const x of s[p][1].split(' ')) {
        const [m, l] = x.split('.');
        if (q >= n * B) break;
        if (m !== '-') add(t + q * e, mel, midi(m), mel === 'lute' ? Math.max(1.3, l * e + 0.5) : l * e * 0.95, mel === 'lute' ? 1.25 : 1);
        q += +l;
      }
    }
    t += n * B * e;
  }
  /* penutup lagu tenang: satu akor yang dipetik turun */ if (k !== 'raid') {
    c = chord(s.A[0].split(' ')[0]);
    c.forEach((m, i) => add(t + i * 0.045, 'lute', m, 2.8, 0.75));
    t += 3.2;
  }
  return { ev: ev.sort((a, b) => a[0] - b[0]), len: t };
};
/* jalur suaranya: tiap alat punya letak kiri kanan dan gemanya sendiri */
const musBus = c => {
  MU.c = c;
  MU.out = c.createGain();
  MU.fade = c.createGain();
  MU.fade.connect(MU.out).connect(AU.out);
  const n = Math.floor(c.sampleRate * 1.7),
    b = c.createBuffer(2, n, c.sampleRate),
    v = c.createConvolver(),
    l = c.createBiquadFilter();
  for (let q = 0; q < 2; q++) {
    const s = b.getChannelData(q);
    for (let i = 0; i < n; i++) s[i] = (Math.random() * 2 - 1) * Math.exp((-5.5 * i) / n) * Math.min(1, i / (c.sampleRate * 0.012));
  }
  v.buffer = b;
  l.type = 'lowpass';
  l.frequency.value = 3800;
  v.connect(l).connect(MU.fade);
  for (const k in INS) {
    const g = (MU.ch[k] = c.createGain()),
      w = c.createGain(),
      p = c.createStereoPanner?.();
    g.gain.value = INS[k].g;
    w.gain.value = INS[k].wet;
    if (p) {
      p.pan.value = INS[k].pan;
      g.connect(p).connect(MU.fade);
    } else g.connect(MU.fade);
    g.connect(w).connect(v);
  }
  volMus();
};
const volMus = () => {
  if (MU.out) MU.out.gain.value = 1.3 * MU.vol ** 1.5;
};
const playN = (k, m, t, d, g) => {
  const I = INS[k],
    c = MU.c;
  let j = 0;
  if (m != null)
    I.p.forEach((p, i) => {
      if (Math.abs(p - m) < Math.abs(I.p[j] - m)) j = i;
    });
  const { b, f } = I.b[j];
  if (!b) return;
  const n = c.createBufferSource(),
    v = c.createGain(),
    p = v.gain;
  n.buffer = b;
  if (m != null) n.playbackRate.value = freqOf(m) / f;
  n.loop = !!I.loop;
  const a = Math.min(I.a, d * 0.5);
  p.setValueAtTime(0, t);
  p.linearRampToValueAtTime(g, t + a);
  p.setValueAtTime(g, t + d);
  p.linearRampToValueAtTime(0, t + d + I.r);
  n.connect(v).connect(MU.ch[k]);
  n.start(t, I.loop ? Math.random() * I.d : 0);
  n.stop(t + d + I.r + 0.02);
  MU.live.add(n);
  n.onended = () => {
    MU.live.delete(n);
    v.disconnect();
  };
};
/* lagu yang sedang main menghilang dalam s detik, lagu berikutnya mulai paling cepat w detik sesudahnya */
const stopMus = (s, w = 0) => {
  if (!MU.c) return;
  const t = MU.c.currentTime,
    p = MU.fade.gain;
  p.cancelScheduledValues(t);
  p.setValueAtTime(p.value, t);
  p.linearRampToValueAtTime(0, t + s);
  p.setValueAtTime(1, t + s + 0.06);
  for (const n of MU.live)
    try {
      n.stop(t + s + 0.02);
    } catch (e) {}
  MU.k = '';
  MU.at = t + s + 0.1 + w;
};
/* dipanggil beberapa kali per detik. Nada dijadwalkan .7 detik lebih awal, jadi layar yang tersendat tidak membuat lagunya tersendat. Di tab yang tidak terlihat musiknya berhenti */
const stepMus = () => {
  const c = AU.ctx;
  if (!MU.ok || !AU.on || !AU.vol || c?.state !== 'running' || document.hidden) return;
  if (!(MU.vol > 0)) {
    if (MU.k) stopMus(0.2);
    return;
  }
  if (!MU.c) musBus(c);
  const now = c.currentTime,
    war = !kini.demo && nanti.raiders(0).length > 0;
  if (MU.k && war !== (MU.k === 'raid')) stopMus(war ? 0.8 : 2.5, war ? 0 : 2);
  if (!MU.k && war) MU.at = Math.min(MU.at, now + 1);
  const next = (k, t) => {
    const o = compose(k);
    Object.assign(MU, { k, ev: o.ev, len: o.len, i: 0, t0: t });
  };
  if (!MU.k) {
    if (now < MU.at) return;
    if (!war && !MU.bag.length) {
      const l = Object.keys(SONG)
        .filter(k => k !== 'raid')
        .sort(() => Math.random() - 0.5);
      if (l[0] === MU.was) l.push(l.shift());
      MU.bag = l;
    }
    next(war ? 'raid' : (MU.was = MU.bag.shift()), now + 0.15);
  } else if (MU.i >= MU.ev.length) {
    if (MU.k === 'raid') next('raid', MU.t0 + MU.len);
    else {
      if (now > MU.t0 + MU.len) {
        MU.k = '';
        MU.at = now + 7 + Math.random() * 8;
      }
      return;
    }
  }
  const o = MU.ev[MU.i];
  if (o && MU.t0 + o[0] < now - 0.02) MU.t0 = now + 0.1 - o[0];
  for (; MU.i < MU.ev.length && MU.t0 + MU.ev[MU.i][0] < now + 0.7; MU.i++) {
    const [t, k, m, d, g] = MU.ev[MU.i];
    playN(k, m, Math.max(now, MU.t0 + t), d, g);
  }
};
const wake = () => {
  if (!AU.on || !AU.vol) return;
  try {
    if (!AU.ctx) {
      const c = (AU.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' })),
        k = c.createDynamicsCompressor();
      AU.out = c.createGain();
      AU.out.connect(k).connect(c.destination);
    }
    AU.out.gain.value = 1.6 * AU.vol ** 1.5;
    if (AU.ctx.state !== 'running') AU.ctx.resume().catch(() => {});
  } catch (e) {
    AU.on = false;
  }
};

export { FORM, INS, MU, SONG, bakeMus, chord, compose, midi, musBus, playN, stepMus, stopMus, volMus, wake };
