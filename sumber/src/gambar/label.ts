/* Tulisan dan garis HP di atas dunia 3D. */
import { kini, nanti } from '../inti/kini';
import { fmt, touchy } from '../inti/dasar';
import { B } from '../data/bangunan';
import { RK, U } from '../data/unit';
import { NET, S, guest, hostile, mates, sideN, tune } from '../inti/kerajaan';
import { clamp } from '../peta/peta';
import { mid } from '../peta/jalur';
import { left } from '../main/sumberdaya';
import { floats } from '../antarmuka/pesan';
import { highOf, hpOf, maxHp, nameOf } from '../tempur/hp';
import { wild } from '../tempur/serangan';
import { dropLeft } from '../main/item';
import { cargo } from '../main/kapal';
import { numbered } from '../main/ikut';
import { guards } from '../main/monster';
import { tuan } from '../main/bangunan';
import { busy } from '../main/toko';
import { cnt } from '../bot/bot';
import { onView, pick, scr } from '../antarmuka/kamera';
import { eye } from './adegan';
import { drag, ov } from '../antarmuka/masukan';
import { vacant } from '../antarmuka/petaMini';
import { clock } from '../antarmuka/panel';

const oc = ov.getContext('2d');
kini.DP = 1;
/* SK = perbesaran tulisan dan bar di atas peta, sama dengan zoom panelnya di gaya.css */
let SK = 1;
/* kecil = layar HP: hanya yang penting yang ditulis, supaya petanya tetap terlihat */
let kecil = false;
const ukurSK = () => {
  kecil = innerHeight <= 560 || innerWidth <= 600;
  SK = kecil ? 0.8 : innerWidth >= 2300 && innerHeight >= 1200 ? 1.5 : innerWidth >= 1680 && innerHeight >= 860 ? 1.2 : 1;
};
ukurSK();
addEventListener('resize', ukurSK);
/* Tiap tulisan digambar sekali ke kanvas kecilnya sendiri, lalu kanvas itu yang ditempel tiap gambar. Menulis huruf bergaris tepi puluhan kali per gambar berat, dan beratnya berbeda-beda di tiap browser. Menempel gambar murah di semuanya */
const CAP = 256,
  capL = new Map<string, any>();
let capS = '';
const cap = (t, k, s, bg) => {
  /* ukuran layar atau ketajamannya berubah: semuanya digambar ulang */
  const u = SK + ',' + kini.DP;
  if (u !== capS || capL.size >= CAP) capL.clear();
  capS = u;
  const id = t + '|' + k + s + bg;
  let o = capL.get(id);
  if (o) return o;
  const c = document.createElement('canvas'),
    g = c.getContext('2d'),
    font = `800 ${s * SK}px "Alegreya Sans",sans-serif`;
  g.font = font;
  c.width = Math.ceil((g.measureText(t).width + (bg ? 16 : 8) * SK) * kini.DP);
  c.height = Math.ceil((bg ? 24 : s * 1.5 + 6) * SK * kini.DP);
  /* mengubah ukuran kanvas mengembalikan semua pengaturannya */
  const w = c.width / kini.DP,
    h = c.height / kini.DP;
  g.setTransform(kini.DP, 0, 0, kini.DP, 0, 0);
  g.font = font;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (bg) {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
  } else {
    g.lineWidth = 4 * SK;
    g.lineJoin = 'round';
    g.strokeStyle = '#3b2417';
    g.strokeText(t, w / 2, h / 2);
  }
  g.fillStyle = k;
  g.fillText(t, w / 2, h / 2 + 1);
  capL.set(id, (o = { c, w, h }));
  return o;
};
/* tulisan yang digambar sebelum hurufnya selesai dimuat memakai huruf cadangan */
document.fonts?.addEventListener?.('loadingdone', () => capL.clear());
const label = (x, y, t, k = '#fff', s = 15, bg?) => {
  const o = cap(t, k, s, bg),
    /* tepat di titik layar, supaya hurufnya tajam */ p = v => Math.round(v * kini.DP) / kini.DP;
  oc.drawImage(o.c, p(x - o.w / 2), p(y - o.h / 2), o.w, o.h);
};
let kursorL = '';
const kursor = v => {
  if (v !== kursorL) ov.style.cursor = kursorL = v;
};
const milikT = m => {
  const t = tuan(m),
    g = guards(m);
  return m.gold <= 0 ? '' : t !== null ? (t ? `, milik ${sideN(t) || 'kerajaan lain'}` : ', milikmu') : g ? `, dijaga ${g}` : ', bebas';
};
const pbar = (x, y, v) => {
  oc.fillStyle = '#2a180f';
  oc.fillRect(x - 28 * SK, y - 4 * SK, 56 * SK, 8 * SK);
  oc.fillStyle = '#a9cf6b';
  oc.fillRect(x - 26 * SK, y - 2 * SK, 52 * SK * v, 4 * SK);
};
const hpCol = v => (v > 0.5 ? '#8ee06a' : v > 0.25 ? '#f7c23c' : '#ff6a4a');
nanti.hpCol = hpCol;

const hpbar = (e, x, y, w) => {
  const v = hpOf(e) / maxHp(e),
    t = 4 * SK;
  w *= SK;
  oc.fillStyle = '#22140c';
  oc.fillRect(x - w / 2 - 2, y - t, w + 4, t + 4);
  oc.fillStyle = hostile(e) ? '#ff6a4a' : hpCol(v);
  oc.fillRect(x - w / 2, y - t + 2, w * Math.min(1, v), t);
};
const overlay = dt => {
  oc.setTransform(kini.DP, 0, 0, kini.DP, 0, 0);
  oc.clearRect(0, 0, kini.W, kini.H);
  if (kini.demo) {
    floats.length = 0;
    return;
  }
  {
    const t = S.pause
      ? `Jeda${touchy ? '' : '. Tekan P untuk lanjut'}`
      : guest() && performance.now() - NET.heard > 3000
        ? 'Menunggu host...'
        : '';
    if (t) label(kini.W / 2, kini.H * 0.3, t, '#3b2417', 19, '#fdf0d5');
  }
  const no = numbered().map(o => o.u);
  for (const m of kini.mines)
    if (m.gold > 0) {
      const [x, y] = scr(m.i + 2, 3.1, m.j + 2);
      if (!onView(x, y)) continue;
      const n = cnt(u => u.task?.t === 'gold' && u.task.mine === m);
      if (kecil && !n && !kini.sel.includes(m)) continue;
      /* dari jauh, tambang yang kosong tidak diberi tulisan */ if (!n && eye.d > 100) continue;
      label(x, y, n + '/5 pekerja', n > 5 ? '#ffb199' : n === 5 ? '#d8f5a2' : '#fff', 15, '#3b2417e0');
    }
  for (const [i, a, b] of vacant()) {
    const [x, y] = scr(a, 0.5, b);
    if (x > -90 && y > -20 && x < kini.W + 90 && y < kini.H + 20) label(x, y, 'Titik mulai ' + (i + 1), '#3b2417', 16, '#fdf0d5');
  }
  for (const b of kini.blds) {
    const [x, z] = mid(b),
      v = busy(b);
    if (v != null) {
      const [a, y] = scr(x, (b.done ? b.h : 1.9) + 0.7, z);
      if (onView(a, y)) pbar(a, y, v);
    }
  }
  /* nama pemilik Balai lain, hijau = sekutu */
  for (const b of kini.blds)
    if (b.foe > 1 && b.type === 'hall') {
      const [x, z] = mid(b),
        [a, y] = scr(x, b.h + 1.6, z),
        f = mates(0, b.foe);
      if (onView(a, y)) label(a, y, sideN(b.foe) + (f ? ', sekutu' : ''), f ? '#d8f5a2' : '#fff', 16, '#3b2417e0');
    }
  {
    /* ringkas = di layar kecil atau dilihat dari jauh, supaya tulisannya tidak bertumpuk */ const ringkas = kecil || eye.d > 72,
      sh = e => e.dmg > 0 || (e.foe === 1 && !ringkas) || kini.hover === e || kini.sel.includes(e),
      /* saat ringkas, rank ditulis sekali untuk tiap sarang */ pernah = new Set();
    for (const u of kini.units) {
      const he = U[u.type].hero,
        d = U[u.type];
      if (u.hid || u.off || !(he || sh(u) || (ringkas && d.rk && u.den != null && !pernah.has(u.den)))) continue;
      if (d.rk) {
        const [x, y] = scr(u.x, highOf(u) + d.tl + 0.5, u.z),
          w = Math.round(28 + d.tl * 26);
        if (!onView(x, y)) continue;
        if (!ringkas || sh(u)) hpbar(u, x, y, w);
        if (ringkas) {
          if (u.den == null || pernah.has(u.den)) continue;
          pernah.add(u.den);
        }
        label(x - w / 2 - 10 - d.rk.length * 4, y, d.rk, '#22140c', 15, RK[d.rk].k);
        continue;
      }
      const [x, y] = scr(u.x, highOf(u) + (he ? (u.type === 'sage' ? 1.75 : 1.3) : 1.05), u.z);
      if (!onView(x, y)) continue;
      hpbar(u, x, y, U[u.type].air ? 56 : he || U[u.type].mach ? 46 : 32);
      if (he) {
        label(x, y - 14, 'Level ' + u.lv, '#ffe07a', 14);
        const i = no.indexOf(u);
        if (i >= 0) label(x - 39, y, i + 1, '#3b2417', 16, '#ffe07a');
      }
    }
    for (const u of kini.units)
      if (U[u.type].hold && !u.foe) {
        const n = cargo(u);
        if (n || kini.sel.includes(u)) {
          const [x, y] = scr(u.x, highOf(u) + 1.05, u.z);
          label(x, y - 17, n + '/' + U[u.type].hold, n >= U[u.type].hold ? '#ffb199' : '#fff', 14, '#3b2417e0');
        }
      }
    for (const b of kini.blds)
      if (b.done && sh(b)) {
        const [x, z] = mid(b),
          [a, y] = scr(x, b.h + 0.7, z);
        hpbar(b, a, y - (busy(b) != null ? 12 : 0), 76);
      }
    for (const e of kini.dums)
      if (!e.dead) {
        const [x, y] = scr(e.x, highOf(e) + (e.air ? 1.1 : e.s > 1 ? 1.75 : 0.95), e.z);
        hpbar(e, x, y, e.s > 1 ? 60 : 40);
      }
  }
  for (let i = floats.length; i--;) {
    const f = floats[i];
    f.l -= dt * 0.8;
    if (f.l <= 0) {
      floats.splice(i, 1);
      continue;
    }
    const [x, y] = scr(f.x, f.y + (1 - f.l) * 1.2, f.z);
    oc.globalAlpha = Math.min(1, f.l * 2);
    label(x, y, f.t, f.c, 19);
    oc.globalAlpha = 1;
  }
  /* harga tembok yang sedang ditarik, di atas ujungnya */
  if (kini.place?.t === 'wall' && kini.place.a) {
    const p = kini.place,
      n = p.K.filter(v => !v).length,
      [x, y] = scr(p.i + 0.5, 1.9, p.j + 0.5),
      t = n ? `${n} tembok, ${fmt(n * B.wall.g)} emas, ${fmt(n * B.wall.w)} kayu` : 'Tidak ada petak kosong';
    label(
      clamp(x, 120, kini.W - 120),
      Math.max(20, y - 20),
      t,
      '#3b2417',
      16,
      S.gold < n * B.wall.g || S.wood < n * B.wall.w ? '#ffb199' : '#fdf0d5'
    );
  }
  if (drag?.b === 0 && !kini.place && Math.hypot(kini.mx - drag.x, kini.my - drag.y) > 6) {
    oc.fillStyle = '#d8f5a233';
    oc.strokeStyle = '#d8f5a2';
    oc.lineWidth = 2;
    oc.fillRect(drag.x, drag.y, kini.mx - drag.x, kini.my - drag.y);
    oc.strokeRect(drag.x, drag.y, kini.mx - drag.x, kini.my - drag.y);
  } else if (kini.hx && !kini.place) {
    kini.hover = pick(kini.mx, kini.my);
    kursor(kini.hover ? 'pointer' : 'default');
    if (kini.hover) {
      const t =
        kini.hover.k === 'tree'
          ? `Pohon, ${left(kini.hover)} kayu`
          : kini.hover.k === 'mine'
            ? `Tambang, ${fmt(kini.hover.gold)} emas` + milikT(kini.hover)
            : kini.hover.k === 'item'
              ? nameOf(kini.hover) + (tune.dropT > 0 ? ', hilang dalam ' + clock(Math.ceil(dropLeft(kini.hover))) : '')
              : nameOf(kini.hover) +
                (kini.hover.k === 'unit' && wild(kini.hover) ? ' rank ' + U[kini.hover.type].rk : '') +
                ', ' +
                fmt(hpOf(kini.hover)) +
                ' HP';
      const w = cap(t, '#3b2417', 15, '#fdf0d5').w / 2 + 2;
      label(clamp(kini.mx, w, kini.W - w), kini.my - 24, t, '#3b2417', 15, '#fdf0d5');
    }
  } else kursor(kini.place ? 'none' : 'default');
};

export { hpCol, overlay };
