/* Tugas pasukan di mode Bertahan Malam, dan jurus besar hero.
   u.tg: 'j' = Jaga (berkeliling di kota dan mendatangi bangunan yang diserang), 'k' = Keliling (siang berburu monster, mengambil peti, dan menjelajah, senja pulang dan ikut menjaga), kosong = menunggu perintah */
import { asal } from '../data/hero';
import { kini, nanti } from '../inti/kini';
import { U } from '../data/unit';
import { S, ally, berkah, isBot, purse } from '../inti/kerajaan';
import { LAIRS, MAPS } from '../peta/peta';
import { puff } from '../gambar/partikel';
import { freeNear, tersambung } from '../peta/jalur';
import { sfx } from '../suara/bunyi';
import { say } from '../antarmuka/pesan';
import { addUnit, move } from './unit';
import { popCap, popUsed } from './sumberdaya';
import { bakat, canHit, dmgOf, highOf, hpOf, hurt, maxHp } from '../tempur/hp';
import { attack, away, enlist } from '../tempur/serangan';
import { foes, heroes, zap } from './hero';
import { berjalan } from './barisan';
import { balai, milik, tentara } from './malam';
import { penguasa } from './bangunan';
import { ARAHK, bagi, beban, beda, hero, hidup, ikut, isi as isiRegu, kirim, orang, pulangkan, sementara, sudut, tempat } from './pasukan';

/* sejauh apa regu keliling dari Balai. Peta yang lebih lega punya angkanya sendiri */
const JAUH = () => MAPS[kini.MAPK].jauh || 55;
/* tempat berjaga ke-i dari n: menghadap arah datangnya wave kalau sudah diumumkan */
const pos = (h, A, i) => {
  if (A?.length) {
    const a = A[i % A.length],
      d = Math.hypot(a[0] - h.x, a[1] - h.z) || 1;
    return [h.x + ((a[0] - h.x) / d) * 8, h.z + ((a[1] - h.z) / d) * 8];
  }
  const a = i * 2.4;
  return [h.x + Math.cos(a) * 7, h.z + Math.sin(a) * 7];
};
const pulang = (l, h, A) => {
  const G = {};
  for (const [i, u] of l.entries()) {
    const n = A?.length ? i % A.length : 0;
    (G[n] ??= []).push(u);
  }
  for (const n in G) {
    const p = pos(h, A, +n),
      q = freeNear(p[0], p[1]);
    if (q) berjalan(G[n], q[0] + 0.5, q[1] + 0.5, true);
  }
};
/* pasukan pemain f: cadangan C dibagi ke arah wave, penjaga pos tinggal di posnya, dan bangunan yang diserang (B) didatangi secukupnya */
const jagaPemain = (f, m, h, P, J, B, A, nganggur, sibuk, bela) => {
  const k = sementara(m, f),
    w = A?.length ? beban(f, m, h, A) : null;
  pulangkan(f, P, k, w, B.length);
  const C = J.filter(u => !u.ps || u.bt).sort(
      (a, b) => +hero(b) - +hero(a) || U[a.type].rg - U[b.type].rg || +a.id.slice(1) - +b.id.slice(1)
    ),
    ke = b =>
      w.reduce(
        (q, _, i) => (beda(sudut(h, A[i][0], A[i][1]), sudut(h, b.x, b.z)) < beda(sudut(h, A[q][0], A[q][1]), sudut(h, b.x, b.z)) ? i : q),
        0
      ),
    n = m.n + (m.f === 'm' ? 0 : 1);
  if (w) {
    /* wave diumumkan dan cadangannya kurang: semua pos yang sepi mengirim separuh penjaganya */
    if (k.um !== n) {
      k.um = n;
      const a = A[w.indexOf(Math.max(...w))];
      if (C.length < w.reduce((x, y) => x + y, 0) * 0.6) while (kirim(f, P, k, h, A, w, a[0], a[1]));
    }
    if (!P.bg)
      bagi(
        C.filter(u => u.type !== 'airship'),
        A,
        w
      );
  } else for (const u of C) u.ka = null;
  if (B.length) {
    /* pasukan lain yang sedang diam ikut datang: yang ditempatkan pemain, pengikut hero yang heronya tidak sedang menjalankan perintah, dan regu keliling yang dekat.
       Yang sedang menjalankan perintah pemain tidak diganggu */
    const ada = new Set(J),
      T = kini.units.filter(u => milik(f)(u) && tentara(u) && !u.camp && !u.ship && !u.duel && !u.hid && u.type !== 'airship'),
      X = T.filter(
        u =>
          !ada.has(u) && !u.todo?.length && (nganggur(u) || (u.task.t === 'fol' && u.lead)) && !(hidup(u) && (u.lead.tg || sibuk(u.lead)))
      ),
      sudah = new Set(k.kr.keys());
    for (const b of B) {
      const M = foes(b.x, b.z, 10, b).filter(e => e.k === 'unit' && (e.raid != null || e.task?.t === 'atk')),
        /* sedikit lebih kuat dari penyerangnya, dan paling sedikit empat orang */ butuh = nanti.might(M) * 1.7,
        kb = w ? ke(b) : -1;
      let kuat = 0,
        q = 0;
      for (const u of T)
        if (u.task?.t === 'atk' && (u.task.bela === b || away(b, u.task.e.x, u.task.e.z) < 10)) {
          kuat += nanti.might([u]);
          q++;
        }
      for (const u of J)
        if (u.ps && !u.bt && nganggur(u)) {
          const p = P.pj.find(a => a[0] === u.ps);
          if (p && away(b, p[1], p[2]) <= 14 && bela(u, b)) {
            kuat += nanti.might([u]);
            q++;
          }
        }
      const l = [];
      for (const u of [...C, ...X]) {
        if (!nganggur(u) && u.task.t !== 'fol') continue;
        const d = away(b, u.x, u.z);
        /* yang menjaga arah lain yang masih ramai dipanggil belakangan */
        if (d < 45) l.push([d + (w && !P.bg && u.ka != null && u.ka !== kb && w[u.ka] ? 25 : 0), u]);
      }
      l.sort((x, y) => x[0] - y[0]);
      for (const [, u] of l) {
        if (kuat >= butuh && q >= 4) break;
        if (!bela(u, b)) continue;
        const r = hero(u) ? ikut(u) : [];
        kuat += nanti.might([u, ...r]);
        q += 1 + r.length;
      }
      /* tiga detik tetap kurang: pos yang sepi membantu */
      if (kuat >= butuh * 0.7) continue;
      sudah.delete(b);
      if (!k.kr.has(b)) k.kr.set(b, S.time);
      else if (S.time - k.kr.get(b) > 3) kirim(f, P, k, h, A, w || [], b.x, b.z);
    }
    for (const b of sudah) k.kr.delete(b);
  } else k.kr.clear();
  const G: Record<string, any[]> = {},
    jauh = [];
  C.forEach((u, i) => (u.no = i));
  for (const u of J) {
    if (!nganggur(u)) {
      if (u.task.reg) u.task.reg = 0;
      continue;
    }
    const [g, x, z] = tempat(u, u.no || 0, C.length, h, A, P) as [string, number, number];
    if (g === 'h' ? away(h, u.x, u.z) > 13 : Math.hypot(u.x - x, u.z - z) > 6.5) {
      if (g === 'h') jauh.push(u);
      else (G[g] ??= [x, z]).push(u);
      continue;
    }
    /* berjalan santai di sekitar tempatnya */
    if (u.task || (u.jt = (u.jt ?? Math.random() * 6) - 1) > 0) continue;
    u.jt = 4 + Math.random() * 6;
    const s = g === 'h' ? 8 : 6,
      q = freeNear(x + (Math.random() - 0.5) * s, z + (Math.random() - 0.5) * s);
    if (!q || U[u.type].air) continue;
    kini.reach1 = 600;
    move(u, q[0], q[1], [q[0] + 0.5, q[1] + 0.5]);
    kini.reach1 = 1e9;
    if (u.task) u.task.pt = 1;
  }
  if (jauh.length) pulang(jauh, h, null);
  for (const g in G) {
    const [x, z, ...l] = G[g],
      q = freeNear(x, z);
    if (q) berjalan(l, q[0] + 0.5, q[1] + 0.5, true);
  }
};
const stepRegu = (f, m) => {
  const h = balai(f)[0];
  for (const u of heroes(f)) if (!u.duel && !u.ship && siap(u) <= 0) otomatis(u);
  if (!h) return;
  /* pasukan baru mengikuti pilihan pemain: semua jaga, separuh keliling, atau semua keliling */
  for (const u of kini.units)
    if (u.tg === undefined && milik(f)(u) && !u.camp && tentara(u))
      u.tg = u.type !== 'airship' && (T => (T === 2 || (T === 1 && (U[u.type].hero || +u.id.slice(1) % 2)) ? 'k' : 'j'))(purse(f).tak || 0);
  const P = purse(f),
    kita = !isBot(f);
  if (kita) isiRegu(f, P, orang(f));
  const L = kini.units.filter(u => milik(f)(u) && u.tg && !u.camp && !u.ship && !(kita ? hidup(u) : u.lead) && tentara(u)),
    A = m.A?.[f],
    malam = m.f === 'm' || m.t - S.time < 40,
    nganggur = u => !u.task || u.task.pt,
    K = malam ? [] : L.filter(u => u.tg === 'k' && !u.ps),
    J = malam ? L : L.filter(u => u.tg === 'j' || u.ps);
  /* bangunan yang baru saja diserang didatangi penjaga yang menganggur */
  const B = kini.blds.filter(b => (b.foe || 0) === f && !b.duel && !b.inj && S.time - (b.lastT ?? -99) < 4 && b.last),
    /* D = lawan di sekitar tiap bangunan itu, dicari hanya kalau penyerang terakhirnya tidak bisa dilawan */ D = new Map<any, any[]>();
  const jauh = [],
    bisa = (u, e) => !e.dead && !e.hid && canHit(u.type, e) && !(e === u.shun && S.time < u.shunT),
    /* yang dilawan u untuk membela b: penyerang terakhirnya. Kalau ia sudah mati, terbang, atau tidak bisa dicapai, lawan lain yang terdekat di sekitar b */
    lawan = (u, b) => {
      let L = D.get(b);
      if (!L) D.set(b, (L = foes(b.x, b.z, 10, b).filter(e => e.k === 'unit' && (e.raid != null || e.task?.t === 'atk'))));
      let q = bisa(u, b.last) ? b.last : null;
      for (const e of L) if (bisa(u, e) && (!q || away(e, u.x, u.z) < away(q, u.x, u.z))) q = e;
      return q;
    },
    /* hero h sedang menjalankan perintah pemain. Berkelahi atau pulang atas kemauannya sendiri tidak dihitung */ sibuk = h => {
      const k = h.task;
      return k?.t === 'atk' ? !k.bela && (!k.home || k.man || k.terus) : !!h.path && !k?.pt;
    },
    /* false = tidak ada yang bisa dilawan */ bela = (u, b) => {
      const e = lawan(u, b);
      if (!e) return false;
      attack(u, e, [u.x, u.z]);
      Object.assign(u.task, { man: 1, bela: b });
      return true;
    };
  /* yang keliling dan masih melawan sarang berhenti begitu waktunya tinggal cukup untuk pulang. Perintah serang dari pemain tidak diganggu */
  if (kita && malam) {
    const sisa = m.f === 'm' ? 0 : m.t - S.time,
      l = J.filter(u => {
        const k = u.task,
          d = away(h, u.x, u.z);
        return (
          u.tg === 'k' &&
          !u.ps &&
          k?.t === 'atk' &&
          !k.bela &&
          ((u.srg && !k.man) || (k.home && !k.man && !k.terus)) &&
          d > 26 &&
          d / 2.6 + 12 > sisa
        );
      });
    for (const u of l) pulang([u], h, null);
  }
  if (kita) jagaPemain(f, m, h, P, J, B, A, nganggur, sibuk, bela);
  else
    for (const u of J) {
      if (!nganggur(u)) {
        if (u.task.reg) u.task.reg = 0;
        continue;
      }
      const b = B.length ? B.reduce((a, o) => (away(o, u.x, u.z) < away(a, u.x, u.z) ? o : a)) : null;
      if (b && away(b, u.x, u.z) < 45 && bela(u, b)) continue;
      if (away(h, u.x, u.z) > 13) {
        jauh.push(u);
        continue;
      }
      /* berjalan santai di sekitar tempatnya */
      if (u.task || (u.jt = (u.jt ?? Math.random() * 6) - 1) > 0) continue;
      u.jt = 4 + Math.random() * 6;
      const p = pos(h, A, +u.id.slice(1)),
        q = freeNear(p[0] + (Math.random() - 0.5) * 8, p[1] + (Math.random() - 0.5) * 8);
      if (!q || !m || U[u.type].air) continue;
      kini.reach1 = 600;
      move(u, q[0], q[1], [q[0] + 0.5, q[1] + 0.5]);
      kini.reach1 = 1e9;
      if (u.task) u.task.pt = 1;
    }
  if (jauh.length) pulang(jauh, h, A);
  /* hero yang diberi tugas keliling berjalan sendiri dengan regunya. Yang lain keliling bersama-sama */
  const Z = kita ? K.filter(u => hero(u) && P.rgu?.[u.type]?.[1] === -1) : [],
    X = (m.rg ??= {}),
    G = [f, ...Z.map(u => f + ':' + u.type)],
    lain = k => G.filter(o => o !== k && X[o]?.s).map(o => X[o].s);
  if (kita) for (const k in X) if (k.startsWith(f + ':') && !G.includes(k)) delete X[k];
  keliling(f, m, h, Z.length ? K.filter(u => !Z.includes(u)) : K, G[0], { lain: lain(G[0]) });
  Z.forEach((u, i) => {
    const a = ARAHK[P.rgu[u.type][2] || 0];
    keliling(f, m, h, [u], G[i + 1], {
      lain: lain(G[i + 1]),
      T: [u, ...ikut(u)],
      a: a ?? (Z.length > 1 ? (i / Z.length) * 6.2832 - 3.1416 : null),
      pasti: a != null
    });
  });
};
/* satu regu keliling K dengan catatannya di m.rg[k]. s = tujuannya, bl = tujuan yang gagal dan kapan boleh dicoba lagi, j = tempat yang terakhir didatangi.
   o: lain = tujuan regu lain, yang dihindari supaya tidak bertabrakan. T = semua orangnya untuk menilai kekuatannya. a = sudut daerahnya dari Balai, dan pasti = tidak boleh keluar dari daerah itu */
const keliling = (f, m, h, K, k, W: any) => {
  const R = ((m.rg ??= {})[k] ??= { rehat: 0, s: null, bl: {}, j: [] }),
    nganggur = u => !u.task || u.task.pt;
  if (!K.length) {
    R.s = null;
    R.rehat = 0;
    R.bl = {};
    return;
  }
  const hp = K.reduce((a, u) => a + hpOf(u), 0) / K.reduce((a, u) => a + maxHp(u), 0);
  if (hp < 0.45) R.rehat = 1;
  else if (hp > 0.85) R.rehat = 0;
  if (R.rehat) {
    const l = K.filter(u => away(h, u.x, u.z) > 11 && !(u.task?.t === 'move' && !u.task.pt));
    if (l.length && !K.some(u => S.time - (u.lastT ?? -9) < 1.5 && u.task?.t === 'atk' && hp > 0.3)) pulang(l, h, null);
    return;
  }
  /* penghuni tiap sarang, dihitung sekali untuk semua sarang */
  const isi = new Map<number, any[]>();
  for (const u of kini.units)
    if (u.den != null) {
      const D = isi.get(u.den);
      D ? D.push(u) : isi.set(u.den, [u]);
    }
  const cx = K.reduce((a, u) => a + u.x, 0) / K.length,
    cz = K.reduce((a, u) => a + u.z, 0) / K.length,
    diam = K.filter(nganggur),
    kunci = o => `${Math.floor(o.x)},${Math.floor(o.z)}`,
    selesai = () => {
      R.j.push([R.s.x, R.s.z]);
      if (R.j.length > 8) R.j.shift();
      R.s = null;
    },
    /* tidak bisa diambil: ditinggal dulu, makin sering gagal makin lama. Peti yang tiga kali gagal dianggap hilang */
    gagal = () => {
      const o = R.s,
        n = (R.bl[kunci(o)]?.[1] || 0) + 1;
      R.bl[kunci(o)] = [S.time + 60 * n, n];
      R.s = null;
      if (o.p && n > 2) m.peti = m.peti.filter(p => p[0] !== o.x || p[1] !== o.z);
    };
  if (R.s) {
    const o = R.s,
      D = o.i != null ? isi.get(o.i) : null,
      d = Math.hypot(cx - o.x, cz - o.z);
    if (
      o.i != null
        ? !D
        : o.p
          ? !m.peti.some(p => p[0] === o.x && p[1] === o.z)
          : o.w
            ? d < 5
            : o.a
              ? purse(f).ms?.[0] !== 'antar'
              : !m.tw.some(a => !a[4] && a[1] === o.x && a[2] === o.z)
    ) {
      if (o.w) {
        /* menjelajah juga ada hasilnya */ const n = 8 + 2 * m.n;
        purse(f).makan += n;
        if (!f) say(cx, 2, cz, `+${n} makanan hasil berburu`, '#c9e8a0');
      }
      selesai();
    } else {
      /* selama HP penghuninya masih berkurang waktunya diperpanjang */
      const v = D ? D.reduce((a, u) => a + hpOf(u), 0) : 0;
      if (D && v < o.hp && d < 14) o.t0 = S.time;
      o.hp = v;
      if (S.time - o.t0 > 80 + (o.jr || 0)) gagal();
      else if (K.some(u => u.task?.t === 'atk')) return;
      else if (D && d < 9) {
        for (const u of K) {
          const e = D.find(e => canHit(u.type, e));
          if (!e) continue;
          attack(u, e);
          /* melawan sarang atas kemauan sendiri. Ditaruh di orangnya karena sasarannya berganti-ganti, dan dihapus perintah serang pemain */ u.srg = 1;
        }
        return;
      }
    }
  } else if (K.some(u => u.task?.t === 'atk')) return;
  if (!R.s) R.s = tujuan(f, m, h, K, R, isi, cx, cz, W);
  if (!R.s) {
    const l = diam.filter(u => away(h, u.x, u.z) > 13);
    if (l.length) pulang(l, h, null);
    return;
  }
  const o = R.s;
  /* peti diambil satu orang langsung ke petaknya, karena barisan berhenti di sekitarnya saja */
  if (o.p && (Math.hypot(cx - o.x, cz - o.z) < 8 || o.n > 0)) {
    if (K.some(u => u.id === o.u && !nganggur(u))) return;
    if (++o.n > 4) return gagal();
    const u = diam.filter(u => !U[u.type].air).sort((a, b) => Math.hypot(a.x - o.x, a.z - o.z) - Math.hypot(b.x - o.x, b.z - o.z))[0];
    if (!u) return;
    o.u = u.id;
    move(u, Math.floor(o.x), Math.floor(o.z), [o.x, o.z]);
    return;
  }
  if (diam.length >= K.length * 0.6) {
    if (++o.n > 4) return gagal();
    const q = freeNear(o.x, o.z);
    if (q) berjalan(K, o.i != null ? q[0] + 0.5 : o.x, o.i != null ? q[1] + 0.5 : o.z, true);
  }
};
/* memilih tujuan regu K: sarang yang sanggup dilawan, peti, dan hero tertawan. Kalau tidak ada, menjelajah ke tempat yang belum lama didatangi */
const tujuan = (f, m, h, K, R, isi, cx, cz, W) => {
  const P = nanti.might(W.T || K),
    /* di luar daerahnya, atau dekat tujuan regu lain */ luar = (x, z) => W.a != null && beda(sudut(h, x, z), W.a) > (W.pasti ? 1 : 1.2),
    tolak = (x, z) => (W.pasti && luar(x, z)) || W.lain.some(o => Math.hypot(o.x - x, o.z - z) < 18),
    l = [],
    darat = K.find(u => !U[u.type].air),
    sampai = (x, z, adj) => !darat || tersambung(darat.x, darat.z, [Math.floor(x), Math.floor(z), Math.floor(x), Math.floor(z)], adj, f),
    /* cukup waktu untuk pergi lalu pulang sebelum senja */
    jalan = (x, z) => (Math.hypot(x - h.x, z - h.z) + Math.hypot(x - cx, z - cz)) / 3,
    sempat = (x, z) => jalan(x, z) + 25 < m.t - S.time,
    /* bekas tempat yang baru didatangi dinilai lebih jauh, supaya tidak berputar di situ-situ saja */
    bekas = (x, z) => (R.j.some(p => Math.hypot(p[0] - x, p[1] - z) < 15) ? 20 : 0) + (luar(x, z) ? 40 : 0),
    jarak = (x, z) => Math.hypot(x - cx, z - cz),
    tawanan = m.tw.filter(a => !a[4]),
    ms = purse(f).ms,
    seram = [];
  LAIRS.forEach(([t, x, z], i) => {
    const D = kini.lairs[i].on && isi.get(i);
    /* yang di dalam wilayah kerajaan lain tidak didatangi sendiri */ if (!D || penguasa(x, z, f) >= 0) return;
    if (nanti.might(D) * 1.5 > P) {
      seram.push([x, z]);
      return;
    }
    if (Math.hypot(x - h.x, z - h.z) > JAUH() + 25 || (U[t].air && !K.some(u => canHit(u.type, D[0])))) return;
    /* sarang yang menjaga hero tertawan didahulukan */
    l.push({
      x,
      z,
      i,
      v: (jarak(x, z) + bekas(x, z)) * (tawanan.some(a => a[3] === i) || (ms?.[0] === 'sarang' && ms[5] === i) ? 0.5 : 1)
    });
  });
  if (ms?.[0] === 'antar' && purse(f).wood >= ms[2]) l.push({ x: ms[3], z: ms[4], a: 1, v: jarak(ms[3], ms[4]) * 0.5 });
  for (const [x, z] of m.peti) if (penguasa(x, z, f) < 0) l.push({ x, z, p: 1, v: jarak(x, z) * 0.8 });
  for (const a of tawanan) if (!isi.has(a[3])) l.push({ x: a[1], z: a[2], v: jarak(a[1], a[2]) * 0.5 });
  l.sort((a, b) => a.v - b.v);
  let o = l.find(o => {
    const b = R.bl[`${Math.floor(o.x)},${Math.floor(o.z)}`];
    return !(b && S.time < b[0]) && !tolak(o.x, o.z) && sempat(o.x, o.z) && sampai(o.x, o.z, o.p ? 0 : 2);
  });
  for (let i = 0; i < 14; i++) {
    if (o && !o.w) break;
    const a = W.a != null ? W.a + (Math.random() - 0.5) * 2 : Math.random() * 6.283,
      d = 18 + Math.random() * (JAUH() - 18),
      q = freeNear(h.x + Math.cos(a) * d, h.z + Math.sin(a) * d);
    if (!q) continue;
    const [x, z] = [q[0] + 0.5, q[1] + 0.5];
    if (
      tolak(x, z) ||
      Math.hypot(x - h.x, z - h.z) < 14 ||
      jarak(x, z) < 10 ||
      !sempat(x, z) ||
      seram.some(p => Math.hypot(p[0] - x, p[1] - z) < 14)
    )
      continue;
    /* makin jauh dari bekas tempat yang didatangi makin baik */
    const v = -Math.min(40, ...R.j.map(p => Math.hypot(p[0] - x, p[1] - z))) + (luar(x, z) ? 40 : 0);
    if (o && o.v <= v) continue;
    if (sampai(x, z, 1)) o = { x, z, w: 1, v };
  }
  return o ? { ...o, n: 0, t0: S.time, jr: jarak(o.x, o.z) / 1.5, hp: 0 } : null;
};
nanti.stepRegu = stepRegu;

/* ===== JURUS BESAR ===== satu untuk tiap hero. cd = detik sampai siap lagi, r = jaraknya */
const JURUS: Record<string, any> = {
  knight: {
    n: 'Teriakan Perang',
    cd: 45,
    r: 9,
    d: 'Semua musuh dalam 9 petak menyerang Kesatria. Selama 7 detik ia menerima separuh kerusakan, dan pasukan di dekatnya menyerang 30% lebih kuat'
  },
  hunter: { n: 'Hujan Panah', cd: 40, r: 9, d: 'Menghujani kerumunan musuh terpadat dalam 9 petak, 6 kali serangannya' },
  sage: { n: 'Badai Petir', cd: 45, r: 9, d: 'Menyambar sampai 10 musuh dalam 9 petak, 6 kali serangannya' },
  healer: {
    n: 'Cahaya Fajar',
    cd: 55,
    r: 10,
    d: 'Memulihkan 50% HP semua pasukan dalam 10 petak, dan membangkitkan sampai 3 pasukan yang gugur malam ini selama populasinya cukup'
  },
  warlord: {
    n: 'Hantaman Bumi',
    cd: 45,
    r: 5,
    d: 'Menghantam semua musuh dalam 5 petak, 5 kali serangannya, dan menahan separuh kerusakan selama 4 detik'
  },
  ninja: { n: 'Seribu Tebasan', cd: 40, r: 8, d: 'Menyambar 6 musuh terkuat dalam 8 petak, masing-masing 8 kali serangannya' },
  pyro: { n: 'Hujan Api', cd: 45, r: 9, d: 'Membakar kerumunan musuh terpadat dalam 9 petak, 6 kali serangannya' },
  monk: { n: 'Perisai Cahaya', cd: 55, r: 9, d: 'Semua pasukan dalam 9 petak hanya menerima separuh kerusakan selama 8 detik' }
};
const siap = u => Math.max(0, (u.jb || 0) - S.time);
/* pasukan yang gugur sejak senja, untuk Cahaya Fajar */
const gugur: Record<number, any[]> = {};
const catatGugur = u => {
  if (kini.mlm && u.foe !== 1 && !u.camp && !U[u.type].hero && !U[u.type].mach && tentara(u) && !u.duel)
    (gugur[u.foe || 0] ??= []).push([u.type, S.time]);
};
nanti.catatGugur = catatGugur;
const jurus = u => {
  const J = JURUS[u.type];
  if (!J || !kini.mlm || u.dead || u.ship || siap(u) > 0) return false;
  const L = foes(u.x, u.z, J.r, u).filter(e => e.k === 'unit' && !e.dead),
    /* jurus yang dikuatkan */ jk = 1 + bakat(u, 'jk') / 100,
    dm = dmgOf(u) * 6 * jk;
  if (u.type !== 'healer' && !L.length) return false;
  if (u.type === 'warlord') {
    u.tahT = 4;
    for (const e of L) if (canHit(u.type, e)) hurt(e, dmgOf(u) * 5 * jk, u);
    puff(u.x, 0.3, u.z, 'dust', 40, 5, 0.2, 4);
    sfx('slam', u.x, u.z);
  } else if (u.type === 'ninja') {
    const Q = L.filter(e => canHit(u.type, e))
      .sort((a, b) => hpOf(b) - hpOf(a))
      .slice(0, 6);
    if (!Q.length) return false;
    for (const e of Q) {
      hurt(e, dmgOf(u) * 8 * jk, u);
      puff(e.x, highOf(e), e.z, 'chip', 9, 2.2, 0.07);
    }
    sfx('hit', u.x, u.z);
  } else if (u.type === 'monk') {
    for (const o of kini.units)
      if (ally(o, u) && !o.duel && Math.hypot(o.x - u.x, o.z - u.z) <= J.r) {
        o.tahT = 8;
        puff(o.x, 0.6, o.z, 'gold', 4, 0.8, 0.07, 1);
      }
    sfx('ward', u.x, u.z);
  } else if (u.type === 'knight') {
    for (const e of L) if (canHit(e.type, u)) attack(e, u, e.hm || [e.x, e.z]);
    u.tahT = 7;
    for (const o of kini.units) if (ally(o, u) && !o.duel && Math.hypot(o.x - u.x, o.z - u.z) <= J.r) o.semT = 7;
    puff(u.x, 0.6, u.z, 'gold', 40, 4, 0.12, 4);
    sfx('slam', u.x, u.z);
  } else if (asal(u.type) === 'hunter' || u.type === 'pyro') {
    let b = L[0],
      n = 0;
    for (const e of L) {
      const c = L.filter(o => Math.hypot(o.x - e.x, o.z - e.z) <= 3.5).length;
      if (c > n) {
        n = c;
        b = e;
      }
    }
    const [x, z] = [b.x, b.z];
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * 6.283,
        r = Math.random() * 3.5;
      puff(
        x + Math.cos(a) * r,
        2.6 + Math.random() * 2,
        z + Math.sin(a) * r,
        u.type === 'pyro' ? 'fire' : 'chip',
        u.type === 'pyro' ? 5 : 2,
        0.4,
        u.type === 'pyro' ? 0.14 : 0.08,
        -2
      );
    }
    puff(x, 0.4, z, 'dust', 24, 3, 0.16, 4);
    sfx('blast', x, z);
    for (const e of foes(x, z, 3.5, u)) if (e.k === 'unit' && canHit(u.type, e)) hurt(e, dm, u);
  } else if (u.type === 'sage') {
    for (const e of L.sort((a, b) => hpOf(b) - hpOf(a)).slice(0, 10)) {
      zap(e);
      hurt(e, dm, u);
    }
  } else {
    let n = 0;
    for (const o of kini.units) {
      if (!ally(o, u) || o.duel || o.ship || U[o.type].mach || Math.hypot(o.x - u.x, o.z - u.z) > J.r) continue;
      if (o.dmg > 0) n++;
      o.dmg = Math.max(0, o.dmg - maxHp(o) * 0.5);
      puff(o.x, 0.5, o.z, 'leaf', 5, 0.7, 0.07, -1);
    }
    const f = u.foe || 0,
      G = (gugur[f] || []).filter(a => S.time - a[1] < 90);
    /* yang dibangkitkan tetap mengikuti batas populasi: tempatnya bisa sudah diisi pasukan baru */
    for (const [t] of G.splice(-3)) {
      if (popUsed(f) + U[t].pop > popCap(f)) continue;
      const q = freeNear(u.x + (Math.random() - 0.5) * 3, u.z + 1);
      if (!q) continue;
      const o = addUnit(t, q[0] + 0.5, q[1] + 0.5);
      o.tg = 'j';
      if (f) enlist(o, f);
      puff(o.x, 0.6, o.z, 'gold', 12, 1.3, 0.08, 3);
      n++;
    }
    gugur[f] = G;
    if (!n) return false;
    sfx('ward', u.x, u.z);
  }
  u.jb = S.time + J.cd * (1 - berkah('jurus', u.foe) / 100) * (1 - bakat(u, 'jb') / 100);
  say(u.x, highOf(u) + 2.2, u.z, J.n + '!', '#ffe07a');
  return true;
};
/* dipakai sendiri kalau musuhnya ramai atau ada boss. Pemain bisa menekan tombolnya lebih dulu */
const otomatis = u => {
  const J = JURUS[u.type];
  if (!J) return;
  if (u.type === 'healer') {
    const l = kini.units.filter(o => ally(o, u) && !o.duel && !o.ship && !U[o.type].mach && Math.hypot(o.x - u.x, o.z - u.z) <= J.r);
    if (l.filter(o => hpOf(o) < maxHp(o) * 0.55).length >= 3) jurus(u);
    return;
  }
  const L = foes(u.x, u.z, J.r, u).filter(e => e.k === 'unit');
  if (L.length >= 5 || L.some(e => e.bos || maxHp(e) >= 2000)) jurus(u);
};
nanti.jurus = jurus;
/* memberi tugas t ('j', 'k', atau kosong) ke us */
const tugaskan = (us, t) => {
  for (const u of us)
    if (tentara(u) && !u.camp) {
      u.tg = t;
      u.lead = null;
      u.ps = 0;
      u.jt = 0;
    }
};

export { JURUS, jurus, siap, stepRegu, tugaskan };
