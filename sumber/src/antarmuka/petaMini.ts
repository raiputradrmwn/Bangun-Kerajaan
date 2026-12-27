/* Peta mini dan gambar peta di lobi. */
import { kini, nanti } from '../inti/kini';
import { $, calm } from '../inti/dasar';
import { RK, U } from '../data/unit';
import { S, hueOf, mates } from '../inti/kerajaan';
import { PETA } from '../gambar/warna';
import { LAIRS, MAPS, WORLD, idx, px, world } from '../peta/peta';
import { RAPAT, WD } from '../gambar/adegan';
import { mid } from '../peta/jalur';
import { away } from '../tempur/serangan';
import { raiders } from '../main/raid';
import { openR, tuan } from '../main/bangunan';
import { order } from '../main/perintah';
import { goTo, ground } from './kamera';

/* ===== PETA MINI ===== */
const mini = $('mini'),
  mc = mini.getContext('2d'),
  mb = document.createElement('canvas'),
  bc = mb.getContext('2d');
/* warna peta mini sebagai piksel. paintMap menggambar peta w ke canvas c: tanahnya (bg) dulu, lalu yang menempati petak (o) di atasnya */
const MC = { pine: px(PETA.cemara), oak: px(PETA.rindang), mine: px('#ffc93a') },
  hueP = {};
const paintMap = (w, c, o) => {
  const N = w.N,
    g = c.getContext('2d');
  if (c.width !== N) c.width = c.height = N;
  const im = g.createImageData(N, N),
    a = new Uint32Array(im.data.buffer);
  a.set(w.bg);
  o(a);
  g.putImageData(im, 0, 0);
};
/* gambar peta key di lobi, dalam keadaan awal. Lingkaran = titik mulai (num = dengan nomornya), kotak kuning = tambang lain. Peta yang belum dihitung dikerjakan warm di sela-sela gambar layar, lalu semua canvas yang menunggunya digambar */
const prevMap = (c, key, num?) => {
  c.dataset.map = key;
  c.dataset.pb = String(MAPS[key].pb || 0);
  c.dataset.num = num ? 1 : '';
  const w = WORLD[key],
    g = c.getContext('2d'),
    W = c.width;
  g.clearRect(0, 0, W, W);
  if (!w) {
    warm(key);
    return;
  }
  const { m, N } = w,
    s = W / N,
    r = W * (num ? 0.036 : 0.03);
  if (!w.pv)
    paintMap(w, (w.pv = document.createElement('canvas')), a => {
      for (const t of w.trees) a[t.j * N + t.i] = t.sp ? MC.oak : MC.pine;
    });
  g.imageSmoothingEnabled = N > W / 2;
  g.drawImage(w.pv, 0, 0, W, W);
  for (const [i, j] of m.extra) {
    g.fillStyle = '#22140c';
    g.fillRect((i + 2) * s - r * 0.7, (j + 2) * s - r * 0.7, r * 1.4, r * 1.4);
    g.fillStyle = '#ffd23f';
    g.fillRect((i + 2) * s - r * 0.42, (j + 2) * s - r * 0.42, r * 0.84, r * 0.84);
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `800 ${Math.round(r * 1.35)}px "Alegreya Sans",sans-serif`;
  m.spawns.forEach(({ hall: [i, j] }, n) => {
    const x = (i + 2) * s,
      z = (j + 2) * s;
    g.beginPath();
    g.arc(x, z, r * (num ? 1.12 : 1), 0, 7);
    g.fillStyle = '#fff';
    g.fill();
    g.lineWidth = r * 0.36;
    g.strokeStyle = '#22140c';
    g.stroke();
    if (num) {
      g.fillStyle = '#22140c';
      g.fillText(n + 1, x, z + r * 0.08);
    }
  });
};
const warmQ = [],
  warm = k => {
    if (!warmQ.includes(k) && warmQ.push(k) === 1) setTimeout(warmGo);
  },
  warmGo = () => {
    const k = warmQ[0];
    if (world(k, 14)) {
      warmQ.shift();
      for (const c of document.querySelectorAll<HTMLCanvasElement>(`canvas[data-map="${k}"]`)) prevMap(c, k, c.dataset.num);
    }
    if (warmQ.length) setTimeout(warmGo, 4);
  };
/* miniBase() = gambar ulang seluruh tanah peta mini, miniBase(i, j, s) = hanya s x s petak yang berubah */
let mbDirty = true,
  mbQ = [];
const miniBase = (i?, j?, s = 1) => {
  if (i == null || mbQ.length > 60) mbDirty = true;
  else if (!mbDirty) mbQ.push([i, j, s]);
};
nanti.miniBase = miniBase;

const dotOf = o => (o.k === 'tree' ? (o.sp ? MC.oak : MC.pine) : o.k === 'mine' ? MC.mine : (hueP[hueOf(o)] ??= px(hueOf(o))));
const drawBase = () => {
  mbDirty = false;
  mbQ = [];
  paintMap(kini.peta, mb, a => {
    for (let n = 0; n < a.length; n++) {
      const o = kini.occ[n];
      if (o) a[n] = dotOf(o);
    }
  });
};
const fixBase = () => {
  const bg = kini.peta.bg;
  for (const [i, j, s] of mbQ) {
    const im = bc.createImageData(s, s),
      a = new Uint32Array(im.data.buffer);
    for (let q = 0; q < s; q++)
      for (let p = 0; p < s; p++) {
        const n = idx(i + p, j + q);
        a[q * s + p] = kini.occ[n] ? dotOf(kini.occ[n]) : bg[n];
      }
    bc.putImageData(im, i, j);
  }
  mbQ = [];
};
/* di peta besar satu sarang cukup satu kotak, supaya tidak menutupi peta. Kotak kuning berbingkai = tambang, lingkaran putih = titik mulai yang masih kosong */
const SEEN = 110,
  vacant = () =>
    MAPS[kini.MAPK].spawns
      .map((s, i) => [i, s.hall[0] + 2, s.hall[1] + 2])
      .filter(([i, x, z]) => i !== kini.SLOT && !kini.blds.some(b => !b.duel && away(b, x, z) < 6));
nanti.SEEN = SEEN;

/* wilayah tiap kerajaan: seluruh area bangunannya yang sudah jadi, diwarnai tipis dengan warna kerajaannya */
const wilayah = (mc, s) => {
  const P = new Map();
  for (const b of kini.blds)
    if (b.done && !b.duel && !b.pg && b.foe !== 1) {
      const f = b.foe || 0;
      P.has(f) ? P.get(f).push(b) : P.set(f, [b]);
    }
  mc.globalAlpha = 0.34;
  for (const [f, l] of P) {
    mc.fillStyle = hueOf({ foe: f });
    mc.beginPath();
    for (const b of l) {
      const r = openR(b) * s,
        x = b.i * s - r,
        z = b.j * s - r,
        w = b.s * s + 2 * r;
      mc.roundRect ? mc.roundRect(x, z, w, w, r) : mc.rect(x, z, w, w);
    }
    mc.fill();
  }
  mc.globalAlpha = 1;
};
/* tanah dan wilayahnya jarang berubah, jadi disimpan di kanvas sendiri: digambar ulang kalau tanahnya atau jumlah bangunannya berubah, dan paling lama tiap 16 gambar peta (sekitar 2 detik) */
const alas = document.createElement('canvas'),
  ac = alas.getContext('2d');
let alasN = 0,
  alasS = '';
const drawMini = () => {
  const baru = mbDirty || mbQ.length;
  if (mbDirty) drawBase();
  else if (mbQ.length) fixBase();
  const s = mini.width / kini.N,
    big = kini.N > 100,
    /* tanda tambang dan sarang mengecil di peta yang lebih luas, supaya tidak menutupi petanya */ kc = Math.min(1, 440 / kini.N),
    once = new Set();
  mc.clearRect(0, 0, mini.width, mini.height);
  const sg = mini.width + ',' + mini.height + ',' + kini.N + ',' + kini.blds.length;
  if (baru || sg !== alasS || --alasN <= 0) {
    alasS = sg;
    alasN = 16;
    alas.width = mini.width;
    alas.height = mini.height;
    ac.imageSmoothingEnabled = kini.N > mini.width;
    ac.drawImage(mb, 0, 0, mini.width, mini.height);
    wilayah(ac, s);
  }
  mc.drawImage(alas, 0, 0);
  /* bingkai tambang memakai warna rank penjaganya yang terkuat, putih = tidak dijaga. Penjaganya sendiri tidak digambar lagi */
  const keep = {};
  if (big) {
    for (const u of kini.units)
      if (u.den != null) {
        const g = LAIRS[u.den][3];
        if (g != null && !(U[keep[g]]?.xp >= U[u.type].xp)) keep[g] = u.type;
      }
    for (const m of kini.mines)
      if (m.gold > 0) {
        const x = (m.i + 2) * s,
          z = (m.j + 2) * s;
        mc.fillStyle = '#22140c';
        mc.fillRect(x - 7 * kc, z - 7 * kc, 14 * kc, 14 * kc);
        const t = tuan(m);
        mc.fillStyle = keep[m.n] ? RK[U[keep[m.n]].rk].k : t !== null ? hueOf({ foe: t }) : '#fff';
        mc.fillRect(x - 6 * kc, z - 6 * kc, 12 * kc, 12 * kc);
        mc.fillStyle = '#22140c';
        mc.fillRect(x - 3.5 * kc, z - 3.5 * kc, 7 * kc, 7 * kc);
        mc.fillStyle = '#ffd23f';
        mc.fillRect(x - 2.5 * kc, z - 2.5 * kc, 5 * kc, 5 * kc);
      }
  }
  for (const u of kini.units)
    if (!u.hid) {
      if (big && u.den != null) {
        if (LAIRS[u.den][3] != null || once.has(u.den)) continue;
        once.add(u.den);
      }
      const k = U[u.type].rk,
        e = big ? 1.5 : 2,
        r = U[u.type].hero ? 5 : k && big ? (U[u.type].pack < 2 ? 3.5 : 2) * kc : k && U[u.type].pack < 2 ? 5 : 3;
      if (k) {
        mc.fillStyle = '#22140c';
        mc.fillRect(u.x * s - r - e, u.z * s - r - e, 2 * (r + e), 2 * (r + e));
      }
      mc.fillStyle = k ? RK[k].k : u.foe ? hueOf(u) : u.type === 'worker' ? '#fff' : '#ffd23f';
      mc.fillRect(u.x * s - r, u.z * s - r, 2 * r, 2 * r);
    }
  /* lingkaran merah = monster yang sedang menyerbu pemain */
  {
    const l = raiders(0);
    if (l.length) {
      const x = l.reduce((a, u) => a + u.x, 0) / l.length,
        z = l.reduce((a, u) => a + u.z, 0) / l.length;
      mc.beginPath();
      mc.arc(x * s, z * s, calm ? 18 : 16 + Math.sin(performance.now() * 0.006) * 4, 0, 7);
      mc.lineWidth = 4;
      mc.strokeStyle = '#ff4d3a';
      mc.stroke();
    }
  }
  /* mode Bertahan Malam: segitiga merah = arah datangnya wave, kotak emas = peti, lingkaran merah muda = hero yang ditawan */
  if (kini.mlm) {
    const m = kini.mlm;
    for (const [x, z] of m.peti) {
      mc.fillStyle = '#22140c';
      mc.fillRect(x * s - 6, z * s - 5, 12, 10);
      mc.fillStyle = '#ffd23f';
      mc.fillRect(x * s - 4, z * s - 3, 8, 6);
    }
    for (const [, x, z, , st] of m.tw)
      if (!st) {
        mc.beginPath();
        mc.arc(x * s, z * s, 8, 0, 7);
        mc.fillStyle = '#ff9ad0';
        mc.fill();
        mc.lineWidth = 3;
        mc.strokeStyle = '#22140c';
        mc.stroke();
      }
    /* belah ketupat = reruntuhan (abu-abu kalau sudah dibuka), kuning berlubang = tempat misi, kotak hijau = pedagang, bendera = tanda sekutu */
    const wajik = (x, z, r, w, isi = true) => {
      mc.beginPath();
      mc.moveTo(x * s, z * s - r);
      mc.lineTo(x * s + r, z * s);
      mc.lineTo(x * s, z * s + r);
      mc.lineTo(x * s - r, z * s);
      mc.closePath();
      mc.lineWidth = isi ? 3 : 7;
      mc.strokeStyle = '#22140c';
      mc.stroke();
      if (isi) mc.fillStyle = w;
      else ((mc.lineWidth = 3), (mc.strokeStyle = w));
      isi ? mc.fill() : mc.stroke();
    };
    for (const [, x, z, buka] of m.rn || []) wajik(x, z, 9, buka ? '#8b867c' : '#c9a7ff');
    if (S.ms?.[3]) wajik(S.ms[3], S.ms[4], 12, '#ffd23f', false);
    if (S.dg) {
      mc.fillStyle = '#22140c';
      mc.fillRect(S.dg.x * s - 6, S.dg.z * s - 6, 12, 12);
      mc.fillStyle = '#8fe08a';
      mc.fillRect(S.dg.x * s - 4, S.dg.z * s - 4, 8, 8);
    }
    for (const [f, k, x, z] of m.td || [])
      if (!f || mates(0, f)) {
        mc.beginPath();
        mc.arc(x * s, z * s, calm ? 14 : 10 + ((performance.now() / 60) % 14), 0, 7);
        mc.lineWidth = 4;
        mc.strokeStyle = { s: '#ff6a4d', t: '#ffd23f', k: '#7fc4ff' }[k];
        mc.stroke();
      }
    /* Pos Jaga, dan tempat kumpul kalau dipakai */
    for (const [x, z, w] of [...(S.pj || []).map(p => [p[1], p[2], '#7fc4ff']), ...(S.bg === 2 && S.kp ? [[...S.kp, '#ffd23f']] : [])] as [
      number,
      number,
      string
    ][]) {
      mc.fillStyle = w;
      mc.strokeStyle = '#1a0f08';
      mc.lineWidth = 2;
      mc.beginPath();
      mc.moveTo(x * s, z * s - 9);
      mc.lineTo(x * s + 7, z * s);
      mc.lineTo(x * s, z * s + 9);
      mc.lineTo(x * s - 7, z * s);
      mc.closePath();
      mc.fill();
      mc.stroke();
    }
    const h = kini.blds.find(b => b.type === 'hall' && !b.foe);
    if (h && m.A?.[0])
      for (const [x, z] of m.A[0]) {
        const a = Math.atan2(h.z - z, h.x - x),
          q = calm ? 1 : 1 + Math.sin(performance.now() * 0.006) * 0.15,
          p = (r, b) => [x * s + Math.cos(a + b) * r * q, z * s + Math.sin(a + b) * r * q] as [number, number];
        mc.beginPath();
        mc.moveTo(...p(17, 0));
        mc.lineTo(...p(14, 2.4));
        mc.lineTo(...p(14, -2.4));
        mc.closePath();
        mc.fillStyle = '#ff4d3a';
        mc.fill();
        mc.lineWidth = 2.5;
        mc.strokeStyle = '#fff';
        mc.stroke();
      }
  }
  for (const [, x, z] of vacant()) {
    mc.beginPath();
    mc.arc(x * s, z * s, 14, 0, 7);
    mc.lineWidth = 2.5;
    mc.strokeStyle = '#fff';
    mc.stroke();
  }
  /* Balai di peta besar terlalu kecil untuk terlihat, jadi diberi tanda sendiri */
  if (big)
    for (const b of kini.blds)
      if (b.type === 'hall' && !b.duel) {
        const [x, z] = mid(b);
        mc.fillStyle = '#fff';
        mc.fillRect(x * s - 9, z * s - 9, 18, 18);
        mc.fillStyle = hueOf(b);
        mc.fillRect(x * s - 6, z * s - 6, 12, 12);
      }
  mc.strokeStyle = '#fff';
  mc.lineWidth = 3;
  mc.beginPath();
  const f = WD() ? 0 : tinggiKaki;
  for (const [x, y] of [
    [0, 0],
    [kini.W, 0],
    [kini.W, kini.H - f],
    [0, kini.H - f]
  ]) {
    const p = ground(x, y);
    if (p) mc.lineTo(p[0] * s, p[1] * s);
  }
  mc.closePath();
  mc.stroke();
};
/* tinggi panel bawah, dicatat saat berubah saja */
let tinggiKaki = 0;
new ResizeObserver(l => (tinggiKaki = l[0].contentRect.height)).observe(document.querySelector('#app > footer'));
const miniAt: (e: any) => [number, number] = e => {
  /* bingkainya tidak ikut dihitung */
  const r = mini.getBoundingClientRect(),
    b = (mini.clientLeft * r.width) / mini.offsetWidth;
  return [((e.clientX - r.left - b) / (r.width - 2 * b)) * kini.N, ((e.clientY - r.top - b) / (r.height - 2 * b)) * kini.N];
};
mini.addEventListener('contextmenu', e => e.preventDefault());
mini.addEventListener('pointerdown', e => {
  const p = miniAt(e);
  if (kini.tdk && (!RAPAT() || mini.classList.contains('besar'))) {
    nanti.taruhTanda(p);
    kecilkan();
    return;
  }
  if (e.button === 2) {
    order(null, p);
    return;
  }
  /* di HP petanya kecil: ketukan pertama membesarkannya, ketukan berikutnya menuju tempat itu lalu mengecilkannya lagi */
  if (RAPAT() && !mini.classList.contains('besar')) {
    mini.classList.add('besar');
    return;
  }
  mini.setPointerCapture(e.pointerId);
  goTo(...p);
});
const kecilkan = () => mini.classList.remove('besar');
mini.addEventListener('pointerup', e => {
  if (mini.hasPointerCapture(e.pointerId)) kecilkan();
});
addEventListener('pointerdown', e => {
  if (e.target !== mini) kecilkan();
});
addEventListener('resize', kecilkan);
mini.addEventListener('pointermove', e => {
  if (e.buttons & 1) goTo(...miniAt(e));
});

export { SEEN, drawMini, miniBase, prevMap, vacant, warm };
