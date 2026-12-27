/* Pembagian pasukan pemain di mode Bertahan Malam: regu yang dibawa hero, Pos Jaga, dan arah wave. Bot tetap memakai cara lama di regu.ts.
   Yang disimpan di tiap pihak: bg = cara membagi (0 otomatis, 1 rata, 2 kumpul), kp = tempat kumpul [x, z], pj = Pos Jaga [[nomor, x, z, jumlah penjaga, jenis bangunan atau 0]],
   rgu = {jenis hero: [jumlah pasukan yang dibawa atau null, tugasnya, arah kelilingnya]}. Tugasnya: nomor pos, -1 = keliling sendiri, -2 = jaga kota, 0 = ikut pilihan untuk semua pasukan. Arahnya: lihat ARAHK.
   Di tiap unit: ps = nomor posnya, bt = sedang membantu di luar posnya, ka = arah wave yang dijaganya, kt = kapan arahnya terakhir berganti */
import { kini, nanti } from '../inti/kini';
import { B } from '../data/bangunan';
import { U } from '../data/unit';
import { S, SIDES, isBot, purse } from '../inti/kerajaan';
import { clamp } from '../peta/peta';
import { freeNear } from '../peta/jalur';
import { toast } from '../antarmuka/pesan';
import { away } from '../tempur/serangan';
import { foes } from './hero';
import { idle } from './unit';
import { tie } from './ikut';
import { depan } from './bangunan';
import { balai, milik, rencana, tentara } from './malam';

/* SEMUA = nilai "Semua" untuk regu. TETAP = bagian pasukan yang boleh menetap di pos */
const SEMUA = 99,
  LANGKAH = [0, 4, 8, 12, SEMUA],
  TETAP = 0.6,
  POSMAX = 6,
  JEDA = 25;
const hidup = u => u.lead && !u.lead.dead,
  orang = f => kini.units.filter(u => milik(f)(u) && tentara(u) && !u.dead && !u.camp && !u.ship && !u.duel && u.type !== 'airship'),
  ikut = h => kini.units.filter(u => u.lead === h && !u.dead && tentara(u)),
  hero = u => !!U[u.type].hero,
  jauhkah = u => (U[u.type].rg >= 2 ? 1 : 0),
  /* tidak ikut hero, tidak menetap, dan tidak sedang memegang perintah pemain */
  bebas = u => u.tg && !u.ps && !hidup(u) && !hero(u),
  sudut = (h, x, z) => Math.atan2(z - h.z, x - h.x),
  beda = (a, b) => Math.abs(((((a - b) % 6.2832) + 9.4248) % 6.2832) - 3.1416),
  isiPos = (f, id) => kini.units.filter(u => u.ps === id && milik(f)(u) && !u.dead);
/* jarak dekat dan jauh berselang-seling, yang terdekat dari x, z dulu */
const campur = (l, x, z) => {
  const q = [0, 1].map(k => l.filter(u => jauhkah(u) === k).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))),
    o = [];
  while (q[0].length || q[1].length) for (const a of q) if (a.length) o.push(a.shift());
  return o;
};
/* keadaan sementara pihak f, tidak ikut disimpan. jd = kapan tiap pos boleh mengirim atau memanggil pulang lagi */
const sementara = (m, f) => ((m.pk ??= {})[f] ??= { jd: {}, kr: new Map(), um: -1 });

/* mengisi regu hero dan Pos Jaga dari pasukan bebas, dan melepas yang berlebih */
const isi = (f, P, T) => {
  const R = P.rgu || {},
    Q = P.pj || [],
    ada = new Set(Q.map(a => a[0])),
    H = T.filter(hero);
  for (const h of H) {
    const r = R[h.type];
    if (h.tg && !hidup(h) && r?.[1] < 0) h.tg = r[1] === -1 ? 'k' : 'j';
    h.ps = r?.[1] > 0 && ada.has(r[1]) && !hidup(h) && h.tg ? r[1] : 0;
    /* hero yang bangkit lagi dicari regunya */
    for (const u of T) if (u.lead?.dead && u.lead.type === h.type && u.tg) tie(u, h);
  }
  const batas = Math.floor(T.length * TETAP);
  let tetap = 0;
  for (const h of H) {
    const n = R[h.type]?.[0],
      l = ikut(h);
    if (n != null) {
      const mau = h.ps ? Math.min(n, Math.max(0, batas - tetap - 1)) : n;
      if (l.length > mau)
        for (const u of l.slice(mau)) {
          u.lead = null;
          u.tg ||= 'j';
          if (u.task?.t === 'fol') idle(u);
        }
      else if (l.length < mau)
        for (const u of campur(
          T.filter(u => bebas(u) && u.task?.t !== 'atk'),
          h.x,
          h.z
        ).slice(0, mau - l.length)) {
          tie(u, h);
          u.ft = 0;
          if (u.task) idle(u);
        }
    }
    if (h.ps) tetap += 1 + ikut(h).length;
  }
  for (const u of T)
    if (u.ps && !hero(u) && (!ada.has(u.ps) || !u.tg || hidup(u))) {
      u.ps = 0;
      u.bt = 0;
    }
  for (const [id, x, z, n] of Q) {
    const l = T.filter(u => u.ps === id && !hero(u)),
      mau = Math.min(n, Math.max(0, batas - tetap));
    tetap += mau;
    if (l.length > mau)
      for (const u of l.slice(mau)) {
        u.ps = 0;
        u.bt = 0;
      }
    else if (l.length < mau)
      for (const u of campur(
        T.filter(u => bebas(u) && u.task?.t !== 'atk'),
        x,
        z
      ).slice(0, mau - l.length)) {
        u.ps = id;
        u.bt = 0;
        if (u.task) idle(u);
      }
  }
};
/* banyaknya monster di tiap arah wave: yang belum keluar dan yang masih hidup. Boss dihitung empat */
const beban = (f, m, h, A) => {
  const w = A.map(() => 0);
  if (m.f === 'm') {
    for (const a of m.q || []) if (a[2] === f && w[a[3]] != null) w[a[3]] += a[5] ? 4 : 1;
    for (const u of kini.units) {
      if (u.raid !== f || u.dead || u.foe !== 1) continue;
      u.ar ??= A.reduce(
        (q, a, i) => (beda(sudut(h, a[0], a[1]), sudut(h, u.x, u.z)) < beda(sudut(h, A[q][0], A[q][1]), sudut(h, u.x, u.z)) ? i : q),
        0
      );
      if (w[u.ar] != null) w[u.ar] += u.bos ? 4 : 1;
    }
  } else {
    const r = rencana(f);
    r.L.forEach((_, i) => w[i % A.length]++);
    r.b.forEach((_, i) => (w[i % A.length] += 4));
  }
  return w;
};
/* membagi J ke arah A menurut bebannya w: hero dengan regunya ke arah yang berbeda, lalu jarak dekat dan jauh masing-masing menurut bebannya */
const bagi = (J, A, w) => {
  const W = w.reduce((a, b) => a + b, 0),
    n = A.length;
  if (!W) {
    for (const u of J) if (u.ka == null || u.ka >= n) u.ka = +u.id.slice(1) % n;
    return;
  }
  const c = [A.map(() => 0), A.map(() => 0)],
    ph = A.map(() => 0),
    /* arah yang sudah bersih: ke arah terdekat yang masih diserang */
    dekat = i =>
      w.reduce(
        (q, v, k) =>
          v && (q < 0 || Math.hypot(A[k][0] - A[i][0], A[k][1] - A[i][1]) < Math.hypot(A[q][0] - A[i][0], A[q][1] - A[i][1])) ? k : q,
        -1
      ),
    pindah = (u, k) => {
      if (u.ka === k) return;
      u.ka = k;
      u.kt = S.time;
      if (u.task?.t === 'move') idle(u);
    },
    terikat = u => (u.task?.t === 'atk' && !u.task.pt) || S.time - (u.kt ?? -99) < 10;
  for (const u of J) {
    if (u.ka != null && u.ka >= n) u.ka = null;
    if (u.ka != null && !w[u.ka] && u.task?.t !== 'atk') pindah(u, dekat(u.ka));
  }
  const H = J.filter(hero).sort((a, b) => ikut(b).length - ikut(a).length);
  for (const u of H) {
    const k = w.reduce((q, v, i) => (v && (q < 0 || (ph[i] + 1) / v < (ph[q] + 1) / w[q]) ? i : q), -1);
    if (u.ka == null || (!terikat(u) && ph[u.ka] > ph[k])) pindah(u, k);
    ph[u.ka]++;
    for (const o of ikut(u)) c[jauhkah(o)][u.ka]++;
  }
  for (const j of [0, 1]) {
    const L = J.filter(u => !hero(u) && jauhkah(u) === j),
      N = L.length + c[j].reduce((a, b) => a + b, 0),
      jatah = w.map(v => (N * v) / W),
      sisa = [];
    for (const u of L) if (u.ka != null) c[j][u.ka]++;
    for (const u of L) {
      if (u.ka == null) sisa.push(u);
      else if (c[j][u.ka] > jatah[u.ka] * 1.2 + 1 && !terikat(u)) {
        c[j][u.ka]--;
        sisa.push(u);
      }
    }
    for (const u of sisa) {
      const k = w.reduce((q, v, i) => (v && (q < 0 || jatah[i] - c[j][i] > jatah[q] - c[j][q]) ? i : q), -1);
      c[j][k]++;
      pindah(u, k);
    }
  }
};
/* tempat berdiri kelompok, dan nomor kelompoknya */
const tempat = (u, i, n, h, A, P) => {
  const p = u.ps && !u.bt && (P.pj || []).find(a => a[0] === u.ps);
  if (p) return ['p' + u.ps, p[1], p[2]];
  if (P.bg === 2) {
    const [x, z] = P.kp || depan(h, 4);
    return ['k', x, z];
  }
  if (P.bg === 1) {
    /* paling banyak 8 titik di sekeliling kota */ const k = Math.min(8, n),
      a = ((i % k) / k) * 6.2832;
    return ['r' + (i % k), h.x + Math.cos(a) * 10, h.z + Math.sin(a) * 10];
  }
  if (A?.length && u.ka != null && A[u.ka]) {
    const a = sudut(h, A[u.ka][0], A[u.ka][1]);
    return ['a' + u.ka, h.x + Math.cos(a) * 8, h.z + Math.sin(a) * 8];
  }
  const a = +u.id.slice(1) * 2.4;
  return ['h', h.x + Math.cos(a) * 7, h.z + Math.sin(a) * 7];
};
const lawanDi = (x, z, r, f) => foes(x, z, r, { foe: f }).filter(e => e.k === 'unit' && (e.raid != null || e.task?.t === 'atk'));
/* pos yang arahnya sepi mengirim separuh penjaganya ke x, z, yang terdekat dulu. true kalau ada yang berangkat */
const kirim = (f, P, k, h, A, w, x, z) => {
  const Q = (P.pj || [])
    .filter(
      p =>
        (k.jd[p[0]] || 0) <= S.time &&
        !lawanDi(p[1], p[2], 14, f).length &&
        !(A && Math.hypot(p[1] - h.x, p[2] - h.z) > 5 && A.some((a, i) => w[i] && beda(sudut(h, a[0], a[1]), sudut(h, p[1], p[2])) < 0.8))
    )
    .sort((p, q) => Math.hypot(p[1] - x, p[2] - z) - Math.hypot(q[1] - x, q[2] - z));
  for (const p of Q) {
    const l = isiPos(f, p[0]).filter(u => !hero(u)),
      n = Math.floor(l.length / 2) - l.filter(u => u.bt).length;
    if (n <= 0) continue;
    for (const u of campur(
      l.filter(u => !u.bt),
      x,
      z
    ).slice(0, n)) {
      u.bt = 1;
      u.ka = null;
      if (u.task) idle(u);
    }
    k.jd[p[0]] = S.time + JEDA;
    return true;
  }
  return false;
};
/* penjaga yang membantu pulang saat fajar, atau kalau posnya sendiri diserang */
const pulangkan = (f, P, k, A, ramai) => {
  for (const [id, x, z] of P.pj || []) {
    const l = isiPos(f, id).filter(u => u.bt);
    if (!l.length) continue;
    const serang = lawanDi(x, z, 10, f).length;
    if (!serang && (A || ramai)) continue;
    for (const u of l) {
      u.bt = 0;
      if (u.task && (serang || u.task.t !== 'atk')) idle(u);
    }
    k.jd[id] = S.time + JEDA;
  }
};

/* ===== PILIHAN PEMAIN ===== dijalankan tuan room atas nama pihaknya, jadi S selalu harta yang memerintah */
const kukuh = (t, v) => ((S.rgu = { ...(S.rgu || {}) })[t] = v);
/* a = jenis hero lalu + atau - */
const aturRegu = a => {
  const t = a.slice(0, -1),
    h = kini.units.find(u => !u.foe && u.type === t && !u.dead);
  if (!U[t]?.hero) return;
  const r = S.rgu?.[t],
    n = r?.[0] ?? (h ? ikut(h).length : 0),
    v = a.endsWith('+') ? (LANGKAH.find(x => x > n) ?? SEMUA) : ([...LANGKAH].reverse().find(x => x < n) ?? 0);
  kukuh(t, [v, r?.[1] || 0, r?.[2] || 0]);
  segera();
};
/* arah keliling yang bisa dipilih: 0 = bebas, lalu sudutnya dari Balai */
const ARAHK = [null, -1.5708, 0, 1.5708, 3.1416];
/* a = jenis hero, titik, lalu tugasnya: j = jaga kota, k dan nomor arah = keliling sendiri, atau nomor pos */
const tempatHero = a => {
  const [t, v = ''] = a.split('.'),
    r = S.rgu?.[t],
    h = kini.units.find(u => !u.foe && !u.duel && u.type === t && !u.dead);
  if (!U[t]?.hero) return;
  const k = v === 'j' ? -2 : v[0] === 'k' ? -1 : +v;
  if (!k || (k > 0 && !(S.pj || []).some(p => p[0] === k))) return;
  kukuh(t, [r?.[0] ?? null, k, k === -1 ? +v[1] || 0 : r?.[2] || 0]);
  if (h) {
    h.lead = null;
    h.tg = k === -1 ? 'k' : 'j';
    h.jt = 0;
    if (h.task || h.path) idle(h);
  }
  segera();
};
/* tugas hero t: 'j', 'k', nomor pos, atau kosong kalau ia menunggu perintah langsung dari pemain */
const tugasHero = h => {
  const v = S.rgu?.[h.type]?.[1] || 0;
  return v > 0 && (S.pj || []).some(p => p[0] === v) ? v : h.tg || '';
};
/* pilihan untuk semua pasukan menggantikan tugas tiap hero di us */
const lepasTugas = us => {
  for (const { type: t } of us) if (S.rgu?.[t]) kukuh(t, [S.rgu[t][0], 0, 0]);
};
const taruhPos = (x, z, t: any = 0) => {
  const l = S.pj || [];
  if (l.length >= POSMAX) {
    toast(`Paling banyak ${POSMAX} Pos Jaga. Hapus salah satu dulu.`);
    return;
  }
  const q = freeNear(clamp(x, 1, kini.N - 1), clamp(z, 1, kini.N - 1));
  if (!q) {
    toast('Pasukan tidak bisa berdiri di sini.');
    return;
  }
  S.pj = [...l, [Math.max(0, ...l.map(p => p[0])) + 1, q[0] + 0.5, q[1] + 0.5, 4, t]];
  segera();
};
/* a = nomor pos lalu +, -, atau x */
const aturPos = a => {
  const id = parseInt(a),
    k = a.slice(-1);
  S.pj = (S.pj || [])
    .filter(p => k !== 'x' || p[0] !== id)
    .map(p => (p[0] === id ? [p[0], p[1], p[2], clamp(p[3] + (k === '+' ? 2 : -2), 0, 40), p[4]] : p));
  segera();
};
const posDi = b => (S.pj || []).find(p => p[4] && Math.hypot(p[1] - b.x, p[2] - b.z) < B[b.type].s / 2 + 3.5);
const posBangunan = b => {
  if (b?.k !== 'bld' || b.foe || !b.done || (b.type !== 'rax' && b.type !== 'tower')) return;
  const p = posDi(b);
  if (p) aturPos(p[0] + 'x');
  else {
    const [x, z] = depan(b, 1.6);
    taruhPos(x, z, b.type);
  }
};
const caraBagi = v => {
  S.bg = v;
  for (const u of orang(0)) if (u.tg && !hidup(u) && !u.ps && u.task?.t === 'move') idle(u);
  segera();
};
const taruhKumpul = (x, z) => {
  S.kp = [clamp(x, 1, kini.N - 1), clamp(z, 1, kini.N - 1)];
  caraBagi(2);
};
/* pilihan baru langsung terasa, tidak menunggu detik berikutnya */
const segera = () => {
  if (kini.mlm) isi(0, S, orang(0));
};
/* perintah ikut dari pemain mengubah jumlah regunya, supaya yang baru ikut tidak langsung dilepas */
nanti.reguIkut = h => {
  const r = S.rgu?.[h.type];
  if (kini.mlm && r?.[0] != null && !h.foe) kukuh(h.type, [Math.max(r[0], ikut(h).length), r[1], r[2] || 0]);
};
nanti.taruhPasukan = (f, k, x, z) => {
  if (!kini.mlm || isBot(f) || SIDES[f]?.out) return;
  if (k === 'P') taruhPos(x, z);
  else if (k === 'K') taruhKumpul(x, z);
};

/* ===== UNTUK PANEL ===== */
const namaPos = p => {
  const h = balai(0)[0],
    N = q =>
      q[4]
        ? { rax: 'Barak', tower: 'Menara' }[q[4]]
        : h
          ? 'Pos ' +
            ['timur', 'tenggara', 'selatan', 'barat daya', 'barat', 'barat laut', 'utara', 'timur laut'][
              Math.round((sudut(h, q[1], q[2]) / Math.PI) * 4 + 8) % 8
            ]
          : 'Pos',
    l = (S.pj || []).filter(q => N(q) === N(p));
  return l.length > 1 ? `${N(p)} ${l.findIndex(q => q[0] === p[0]) + 1}` : N(p);
};
/* [regu tiap hero, isi tiap pos, banyaknya cadangan] milik pemain layar ini */
const ringkas = () => {
  const T = orang(0);
  return {
    H: T.filter(hero).map(h => ({ h, n: ikut(h).length, mau: S.rgu?.[h.type]?.[0], ps: S.rgu?.[h.type]?.[1] || 0 })),
    P: (S.pj || []).map(p => ({ p, n: T.filter(u => u.ps === p[0] && !hero(u)).length })),
    C: T.filter(bebas).length
  };
};

export {
  ARAHK,
  SEMUA,
  aturPos,
  aturRegu,
  bagi,
  beban,
  beda,
  caraBagi,
  hero,
  hidup,
  ikut,
  isi,
  kirim,
  lepasTugas,
  namaPos,
  orang,
  posBangunan,
  posDi,
  pulangkan,
  ringkas,
  sementara,
  sudut,
  taruhKumpul,
  taruhPos,
  tempat,
  tempatHero,
  tugasHero
};
