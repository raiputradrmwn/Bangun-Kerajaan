/* Tembok dan gerbang: menarik garis tembok, membagi pekerjaannya, mengubah tembok menjadi gerbang, dan membongkarnya. */
import { kini, nanti } from '../inti/kini';
import { B } from '../data/bangunan';
import { S, purse } from '../inti/kerajaan';
import { free, idx, inn } from '../peta/peta';
import { puff } from '../gambar/partikel';
import { nearest, tell } from './sumberdaya';
import { sfx } from '../suara/bunyi';
import { pay, say, toast } from '../antarmuka/pesan';
import { build, jobOf } from './unit';
import { fullB, maxed, whyNot } from './bangunan';
import { addBld } from './toko';
import { delBld } from './langkahBangunan';

/* petak dari a ke b yang saling menempel sisi: lurus ke arah yang lebih jauh dulu, lalu belok sekali. PJG = paling panjang sekali tarik */
const PJG = 60,
  BONGKAR = 0.5;
const garis = ([i, j]: number[], [p, q]: number[]) => {
  const l = [[i, j]],
    dx = Math.sign(p - i),
    dz = Math.sign(q - j),
    maju = x => {
      while (l.length < PJG && (x ? i !== p : j !== q)) {
        x ? (i += dx) : (j += dz);
        l.push([i, j]);
      }
    },
    datar = Math.abs(p - i) >= Math.abs(q - j);
  maju(datar);
  maju(!datar);
  return l;
};
/* 0 = bisa ditembok, 1 = sudah terisi (pohon, tambang, bangunan) sehingga dilewati, 2 = di luar area atau terlarang */
const nilaiPetak = ([i, j]: number[], f = 0) => (!free(i, j) ? 1 : whyNot('wall', i, j, f) ? 2 : 0);
/* pekerja ws membuat tembok di petak-petak L. Deretannya dipotong sama panjang, satu potong untuk tiap pekerja, paling sedikit tiga petak supaya tidak berebut tempat. Hasilnya jumlah yang jadi ditaruh */
const pasang = (ws, L) => {
  const b = [];
  for (const p of L) {
    if (nilaiPetak(p)) continue;
    if (maxed('wall')) {
      toast(fullB('wall'));
      break;
    }
    if (!pay(B.wall)) break;
    b.push(addBld('wall', p[0], p[1]));
  }
  const n = b.length;
  if (!n) return 0;
  const bebas = ws.filter(u => jobOf(u)?.t !== 'build'),
    w = [...(bebas.length ? bebas : ws)],
    k = Math.min(w.length, Math.ceil(n / 3));
  for (let q = 0; q < k; q++) {
    const c = b.slice(Math.round((q * n) / k), Math.round(((q + 1) * n) / k)),
      u = nearest(c[0], w);
    w.splice(w.indexOf(u), 1);
    /* mulai dari ujung yang lebih dekat */ const e = c[c.length - 1];
    if (Math.hypot(e.x - u.x, e.z - u.z) < Math.hypot(c[0].x - u.x, c[0].z - u.z)) c.reverse();
    if (jobOf(u)?.t !== 'build') build(u, c.shift());
    u.todo.push(...c);
  }
  return n;
};
/* tempat gerbang yang menggantikan tembok b: 2x2 petak yang paling banyak memuat temboknya dan sisanya tanah kosong */
const tempatGerbang = b => {
  let o = null,
    s = 0;
  for (const i of [b.i, b.i - 1])
    for (const j of [b.j, b.j - 1]) {
      if (whyNot('gate', i, j, b.foe || 0)) continue;
      let n = 0;
      for (const [p, q] of [
        [i, j],
        [i + 1, j],
        [i, j + 1],
        [i + 1, j + 1]
      ])
        if (!free(p, q)) n++;
      if (n > s) {
        s = n;
        o = [i, j];
      }
    }
  return o;
};
/* pasukan sendiri terhalang tembok sendiri: diberi tahu paling sering tiap 20 detik */
let tBuntu = -99;
nanti.buntu = u => {
  if (Math.abs(S.time - tBuntu) < 20) return;
  tBuntu = S.time;
  tell(u, 'Jalannya tertutup tembokmu sendiri. Pilih temboknya, lalu tekan Jadikan gerbang.', 6);
};
/* membongkar tembok atau gerbang yang sudah jadi: separuh harganya kembali */
const bongkar = b => {
  const d = B[b.type],
    P = purse(b.foe),
    g = Math.floor(d.g * BONGKAR),
    w = Math.floor(d.w * BONGKAR);
  P.gold += g;
  P.wood += w;
  sfx('ham', b.x, b.z);
  puff(b.x, 0.4, b.z, 'dust', 12, 1.2, 0.15, 3);
  say(b.x, b.h + 0.3, b.z, `+${g} emas`, '#ffe07a');
  delBld(b);
};
/* deret = tembok dan gerbang sepihak yang bersambung lurus lewat b, ke arah yang lebih panjang. bongkarDeret = semuanya dibongkar sekaligus, dan yang belum jadi dibatalkan dengan harga penuh */
const deret = b => {
    const f = b.foe || 0,
      at = (i, j) => {
        const o = inn(i, j) && kini.occ[idx(i, j)];
        return o && o.pg && (o.foe || 0) === f && !o.duel ? o : null;
      },
      arah = (dx, dz) => {
        const l = new Set([b]);
        for (const s of [1, -1])
          for (let k = s > 0 ? b.s : 1; ; k++) {
            const o = at(b.i + dx * (s > 0 ? k : -k), b.j + dz * (s > 0 ? k : -k));
            if (!o) break;
            l.add(o);
          }
        return [...l];
      },
      x = arah(1, 0),
      z = arah(0, 1);
    return x.length >= z.length ? x : z;
  },
  bongkarDeret = b => {
    const P = purse(b.foe),
      l = deret(b);
    let g = 0,
      w = 0;
    for (const o of l) {
      const d = B[o.type],
        k = o.done ? BONGKAR : 1;
      g += Math.floor(d.g * k);
      w += Math.floor(d.w * k);
      puff(o.x, 0.4, o.z, 'dust', 4, 1.2, 0.15, 3);
      delBld(o);
    }
    P.gold += g;
    P.wood += w;
    sfx('ham', b.x, b.z);
    say(b.x, b.h + 0.3, b.z, `+${g} emas`, '#ffe07a');
  };
export { BONGKAR, PJG, bongkar, bongkarDeret, deret, garis, nilaiPetak, pasang, tempatGerbang };
