/* Raid monster dan Rakyat Bersatu. */
import { kini, nanti } from '../inti/kini';
import { MONS, U, callBy } from '../data/unit';
import { S, SIDES, purse } from '../inti/kerajaan';
import { LAIRS, free, idx, inn } from '../peta/peta';
import { PI, unitModel } from '../gambar/model';
import { hilang, tampil } from '../gambar/pasukan';
import { puff } from '../gambar/partikel';
import { box, freeNear, go, mid, search, untuk } from '../peta/jalur';
import { nearest, tellTo, turn } from './sumberdaya';
import { addUnit, fix, hurtBy, idle, jobOf, leave, move, resume } from './unit';
import { canHit, hallLv, listing, maxHp } from '../tempur/hp';
import { attack, away, crewed, enlist, eyes, paint, seek } from '../tempur/serangan';

/* ===== RAID MONSTER =====
   Tiap kerajaan punya jadwal sendiri dan didatangi semua isi RAID.waves satu per satu, selalu berurutan: lv = level Balai yang dibutuhkan, rk = rank monsternya, satu monster untuk tiap isinya. Jedanya RAID.every detik. Balai yang naik level tidak melompati wave yang belum datang dan tidak mengulang hitungannya. Kalau Balai tertingginya belum mencapai lv wave berikutnya (atau belum punya Balai), jadwalnya berhenti, dan hitungannya mulai lagi begitu level itu tercapai. Sesudah wave terakhir tidak ada raid lagi. again = detik sampai dicoba lagi kalau tidak ada tanah lapang. warn = detik peringatan sebelumnya. drop = bagian dari peluang item biasa yang berlaku untuk monster raid (.4 = dipangkas 60%), supaya item tetap dicari dari sarang di peta.
   Di data pihak: rt = detik datangnya raid berikutnya (0 = belum ada jadwal), rv = jumlah wave yang sudah datang, rw = sudah diperingatkan.
   Terpisah dari monster di peta: monster raid dibuat baru dan tidak punya sarang (den kosong), jadi isi, patroli, dan waktu muncul lagi semua sarang tidak berubah. raid = pihak yang diserbu, rp = kecepatan jalan yang paling lambat di gelombang itu supaya tibanya bersamaan.
   raidN = [sisa monster, detik diumumkan kalah, detik gelombangnya pergi] tiap pihak. away = detik monsternya masih di sana setelah bangunan terakhir kerajaan itu hancur */
const RAID = {
  every: 300,
  warn: 30,
  away: 3,
  again: 15,
  drop: 0.4,
  waves: [
    { lv: 1, rk: ['F', 'F'] },
    { lv: 1, rk: ['F', 'E'] },
    { lv: 2, rk: ['E', 'D'] },
    { lv: 2, rk: ['D', 'C'] },
    { lv: 3, rk: ['C', 'D', 'E'] },
    { lv: 3, rk: ['C', 'D', 'E', 'F'] }
  ]
};
nanti.RAID = RAID;
kini.raidN = {};
kini.prey = {};
let rq = 0;
/* penjelasan raid di Balai level l: raidT lengkap dengan jumlahnya, raidR hanya rank-nya. waveT = nama wave ke-i (mulai dari 0) */
const wavesAt = l => RAID.waves.filter(w => w.lv === l),
  raidT = l =>
    wavesAt(l)
      .map(
        (w, i) =>
          `wave ${i + 1} berisi ${listing(Object.entries(w.rk.reduce((c, k) => ((c[k] = (c[k] || 0) + 1), c), {})).map(([k, n], j) => `${n} ${j ? '' : 'monster '}rank ${k}`))}`
      )
      .join(', '),
  raidR = l =>
    wavesAt(l)
      .map(w => 'rank ' + listing([...new Set(w.rk)]))
      .join(', lalu '),
  waveT = i => {
    const w = RAID.waves[i];
    return w ? `wave ${RAID.waves.slice(0, i + 1).filter(o => o.lv === w.lv).length} Balai ${w.lv}` : '';
  };
/* waveOf = wave berikutnya untuk pihak f, kosong kalau semuanya sudah datang. raidSoon = pihak f didatangi kurang dari s detik lagi */
const waveOf = (f = 0) => RAID.waves[purse(f).rv || 0] || null,
  raidSoon = (f, s) => {
    const t = purse(f).rt;
    return !kini.demo && !!t && t - S.time < s;
  };
const ARAH = ['timur', 'tenggara', 'selatan', 'barat daya', 'barat', 'barat laut', 'utara', 'timur laut'],
  raiders = f => kini.units.filter(u => u.raid === f),
  pickOf = l => l[Math.floor(Math.random() * l.length)];
nanti.raiders = raiders;
nanti.pickOf = pickOf;

/* isi satu wave: tiap rank di rk diisi satu monster darat acak dari rank itu, tanpa pendamping sarangnya. Yang hanya datang saat dipanggil (callBy) tidak ikut */
const rollRaid = rk => rk.map(k => pickOf(MONS.filter(t => U[t].rk === k && !U[t].air && !callBy(t))));
/* n petak yang tersambung di sekitar petak i, j */
const flood = (i, j, n) => {
  const S = new Set([idx(i, j)]),
    Q = [[i, j]];
  for (let q = 0; q < Q.length && Q.length < n * 2; q++) {
    const [a, b] = Q[q];
    for (const [x, z] of [
      [a + 1, b],
      [a - 1, b],
      [a, b + 1],
      [a, b - 1]
    ])
      if (free(x, z) && !S.has(idx(x, z)) && Math.hypot(x - i, z - j) < 7) {
        S.add(idx(x, z));
        Q.push([x, z]);
      }
  }
  return Q.length >= n ? Q.slice(0, n) : null;
};
/* tempat munculnya: tanah lapang yang jalannya tersambung ke kota di x, z, jauh dari pasukan, bangunan, dan sarang */
/* a0 = arah yang diminta (0 sampai 7, lihat ARAH), kosong = arah mana saja */
/* cariTitik berhenti (yield) sesudah tiap pencarian jalan, supaya bisa dikerjakan sedikit demi sedikit di beberapa langkah. raidSpot langsung sampai selesai */
function* cariTitik(x, z, n, a0?) {
  const a = freeNear(x, z);
  if (!a) return null;
  /* yang terlalu jauh dari kota tidak mungkin berpengaruh */
  const dekat = [];
  for (const l of [kini.units, kini.blds])
    for (const u of l) if (u.foe !== 1 && !u.duel && Math.abs(u.x - x) < 90 && Math.abs(u.z - z) < 90) dekat.push(u);
  for (const [lo, hi, g, l] of kini.N > 100
    ? [
        [36, 46, 20, 9],
        [28, 60, 14, 0]
      ]
    : [
        [24, 34, 14, 6],
        [15, 45, 9, 0]
      ])
    for (let q = 0; q < 60; q++) {
      const r = a0 == null ? Math.random() * 2 * PI : ((a0 + Math.random() - 0.5) * PI) / 4,
        d = lo + Math.random() * (hi - lo),
        i = Math.floor(x + Math.cos(r) * d),
        j = Math.floor(z + Math.sin(r) * d);
      if (
        !inn(i, j) ||
        !free(i, j) ||
        dekat.some(u => Math.hypot(u.x - i, u.z - j) < g) ||
        (l && LAIRS.some(([, p, q], k) => kini.lairs[k].on && Math.hypot(p - i, q - j) < l))
      )
        continue;
      const C = flood(i, j, n);
      if (!C) continue;
      kini.reach1 = 20000;
      /* tembok kotanya dianggap terbuka: raid tetap datang dan merobohkannya */ const p = untuk(-2, () =>
        search(i + 0.5, j + 0.5, [a[0], a[1], a[0], a[1]], 1)
      );
      kini.reach1 = 1e9;
      let s = 0;
      for (let k = 1; k < p.pts.length; k++) s += Math.hypot(p.pts[k][0] - p.pts[k - 1][0], p.pts[k][1] - p.pts[k - 1][1]);
      if (p.ok && s < d * 1.8) return C;
      yield;
    }
  return null;
}
const habiskan = g => {
  for (;;) {
    const r = g.next();
    if (r.done) return r.value;
  }
};
const raidSpot = (x, z, n, a0?) => habiskan(cariTitik(x, z, n, a0));
const homeOf = f => {
  const l = kini.blds.filter(b => (b.foe || 0) === f && !b.duel && !b.pg);
  return l.find(b => b.type === 'hall' && b.done) || l[0] || kini.units.find(u => (u.foe || 0) === f && !u.duel && !u.ship);
};
/* mendatangkan raid berisi L (daftar jenis monster) untuk pihak f. m = nama wave-nya */
const sendRaid = (f, L, m) => {
  const h = homeOf(f),
    [x, z] = h ? mid(h) : [0, 0],
    C = h && raidSpot(x, z, L.length);
  if (!C) return null;
  const rp = Math.min(...L.map(t => U[t].mv)),
    face = Math.atan2(x - C[0][0], z - C[0][1]);
  L.forEach((t, k) => {
    const u = enlist(addUnit(t, C[k][0] + 0.5, C[k][1] + 0.5));
    Object.assign(u, { raid: f, rp, face, sk: Math.random() * 0.4 });
    puff(u.x, 0.5, u.z, 'dust', 6, 1, 0.12, 3);
  });
  const c = {};
  for (const t of L) c[t] = (c[t] || 0) + 1;
  tellTo(
    f,
    `Raid monster datang dari ${ARAH[Math.round((Math.atan2(C[0][1] - z, C[0][0] - x) / PI) * 4 + 8) % 8]}! ${m[0].toUpperCase() + m.slice(1)}: ${listing(Object.entries(c).map(([t, n]) => `${n} ${U[t].n}`))} menuju kotamu.${nanti.crewOf(f).some(u => !u.ship) ? ` Pekerjamu berubah menjadi ${U.folk.n}.` : ''}`,
    9
  );
  return C[0];
};
/* ===== RAKYAT BERSATU =====
   Begitu raid monster datang ke sebuah kerajaan, semua pekerjanya di darat berubah menjadi Rakyat Bersatu (U.folk), juga yang baru selesai dilatih atau baru turun dari kapal. Persentase HP dan muatannya tetap, dan pekerjaan terakhirnya disimpan di u.was. Mereka hanya menyerang monster raid: yang terlihat dalam see petak, lalu yang sudah dalam near petak dari bangunan kerajaannya, paling jauh far petak dari mereka. Selama belum ada yang dekat, mereka berkumpul di Balai Utama terdekat.
   Begitu monster raidnya habis atau pergi, mereka kembali menjadi pekerja, memperbaiki semua bangunan yang rusak, lalu melanjutkan pekerjaan tadi.
   recast = mengganti wujud, rouse = pekerja menjadi Rakyat Bersatu, settle = kebalikannya, crews = memeriksa semuanya menurut c (jumlah monster raid tiap pihak), prey = monster raid yang sudah mendekati kota tiap pihak */
const FOLK = { see: 8, near: 10, far: 60 },
  folksOf = (f = 0) => kini.units.filter(u => u.type === 'folk' && (u.foe || 0) === (f || 0) && !u.duel),
  recast = (u, t, l = 1) => {
    const v = u.dmg / maxHp(u),
      m = u.m;
    u.type = t;
    u.lv = l;
    u.m = unitModel(t);
    u.m.position.copy(m.position);
    u.m.rotation.copy(m.rotation);
    u.m.visible = m.visible;
    hilang(m);
    tampil(u.m);
    paint(u);
    u.dmg = Math.min(v * maxHp(u), maxHp(u) - 0.01);
    if (!u.hid) puff(u.x, 0.6, u.z, 'dust', 8, 1, 0.1, 3);
    if (kini.sel.includes(u)) {
      kini.sel = kini.sel.filter(o => o !== u);
      if (kini.place && !kini.sel.some(o => o.type === 'worker')) nanti.cancelPlace();
    }
  },
  rouse = (u, l) => {
    const k = jobOf(u);
    u.was = /^(gold|wood|build|fix)$/.test(k?.t) ? k : null;
    idle(u);
    u.lead = null;
    recast(u, 'folk', l);
    u.sk = Math.random() * 0.4;
  },
  settle = u => {
    const k = u.was || null;
    u.was = null;
    idle(u);
    recast(u, 'worker');
    u.task = k;
    const b = hurtBy(u);
    if (b) {
      fix(u, b);
      u.task.all = 1;
      /* memperbaiki mesin juga dilanjutkan sesudahnya */ if (k?.t === 'fix' && k.b.k === 'unit') u.task.back = k;
    } else resume(u, k);
  },
  crews = c => {
    kini.prey = {};
    const lv = {};
    for (const f in c) {
      lv[f] = Math.max(1, hallLv(+f));
      const l = kini.blds.filter(b => (b.foe || 0) === +f && !b.duel && !b.pg);
      kini.prey[f] = raiders(+f).filter(u => l.some(b => away(b, u.x, u.z) <= FOLK.near));
    }
    for (const u of [...kini.units]) {
      if (u.duel || u.ship || !crewed(u)) continue;
      const f = u.foe || 0;
      /* Balai naik level di tengah raid: ikut naik. Balai hancur: tidak turun */ if (c[f] && u.type === 'folk' && u.lv < lv[f])
        u.lv = lv[f];
      if (!c[f] === (u.type === 'worker')) continue;
      turn(f);
      u.type === 'worker' ? rouse(u, lv[f]) : settle(u);
    }
    turn(0);
  },
  stepFolk = (u, dt) => {
    if ((u.sk = (u.sk || 0) - dt) > 0) return;
    u.sk = 0.4;
    const e = seek(u, FOLK.see);
    if (e) {
      attack(u, e, [u.x, u.z]);
      return;
    }
    if (u.task) return;
    const f = u.foe || 0,
      at = (x, z, r) => {
        const a = Math.random() * 2 * PI,
          q = freeNear(x + Math.cos(a) * r, z + Math.sin(a) * r);
        if (q) move(u, ...q);
        if (u.task) u.task.pt = 1;
        if (!q || u.reach === false) u.sk = 3;
      },
      t = nearest(
        u,
        (kini.prey[f] || []).filter(e => !e.dead && canHit(u.type, e) && away(e, u.x, u.z) <= FOLK.far)
      );
    if (t) {
      at(t.x, t.z, 1);
      return;
    }
    const l = kini.blds.filter(b => (b.foe || 0) === f && !b.duel && !b.pg),
      h =
        nearest(
          u,
          l.filter(b => b.type === 'hall' && b.done)
        ) || nearest(u, l),
      d = h ? away(h, u.x, u.z) : 0;
    if (d > 6 && d <= FOLK.far) at(...mid(h), h.s / 2 + 2.5);
    else u.sk = 1;
  };
const stepRaid = dt => {
  if (kini.demo || (rq -= dt) > 0) return;
  rq = 0.5;
  for (const k of nanti.alive()) {
    const f = +k,
      P = purse(f),
      w = waveOf(f);
    if (!w || hallLv(f) < w.lv) {
      P.rt = 0;
      continue;
    }
    if (!P.rt) {
      P.rt = S.time + RAID.every;
      P.rw = false;
    }
    const q = P.rt - S.time,
      m = waveT(P.rv || 0);
    if (q <= 0) {
      if (!sendRaid(f, rollRaid(w.rk), m)) {
        P.rt = S.time + RAID.again;
        continue;
      }
      P.rv = (P.rv || 0) + 1;
      P.rt += RAID.every;
      P.rw = false;
    } else if (q <= RAID.warn && !P.rw) {
      P.rw = true;
      tellTo(f, `Raid monster datang ${RAID.warn} detik lagi: ${m}. Siapkan pasukan dan menara di kotamu.`, 8);
    }
  }
  const c = {};
  for (const u of kini.units) if (u.raid != null) c[u.raid] = (c[u.raid] || 0) + 1;
  crews(c);
  /* kotanya hancur: gelombangnya pergi tanpa menjatuhkan apa pun, dan pekerja atau pasukan yang tersisa tidak dikejar */ for (const f in c) {
    const own = o => (o.foe || 0) === +f && !o.duel,
      h = kini.raidN[f]?.[2] || (kini.blds.some(b => own(b) && !b.pg) ? 0 : S.time + RAID.away);
    kini.raidN[f] = [c[f], 0, h];
    if (!h || S.time < h) continue;
    for (const u of raiders(+f)) {
      puff(u.x, 0.5, u.z, 'dust', 6, 1, 0.12, 3);
      vanish(u);
    }
    delete kini.raidN[f];
    const l = kini.units.filter(own);
    if (l.length)
      tellTo(
        +f,
        `Raid monster sudah pergi. ${l.some(crewed) ? 'Bangun Balai Utama lagi dengan pekerja yang tersisa.' : 'Kamu bertahan selama pasukanmu masih ada.'}`,
        8
      );
  }
  for (const f in kini.raidN) {
    const o = kini.raidN[f];
    if (c[f]) continue;
    if (!o[1]) o[1] = S.time + 4;
    else if (S.time >= o[1]) {
      delete kini.raidN[f];
      if (SIDES[f] && !SIDES[f].out && !o[2])
        tellTo(
          +f,
          `Raid monster berhasil dikalahkan. Kotamu selamat${!nanti.crewOf(+f).length ? '' : kini.blds.some(b => b.done && b.dmg > 0 && !b.duel && (b.foe || 0) === +f) ? ', dan pekerjamu memperbaiki bangunan yang rusak' : ', dan pekerjamu kembali bekerja'}.${(w => (!w ? ' Itu wave terakhir.' : hallLv(+f) < w.lv ? ` Wave berikutnya datang setelah Balai mencapai level ${w.lv}.` : ''))(waveOf(+f))}`,
          6
        );
    }
  }
};
/* monster raid yang tidak sedang bertempur: menyerang yang terdekat dalam 6 petak, selain itu berjalan ke bangunan terdekat dari pihak yang diserbu. rf = jalannya buntu, coba bangunan lain. HP-nya tidak pulih sendiri. Kalau bangunannya habis, stepRaid membubarkan gelombangnya */
const roamRaid = (u, dt) => {
  if ((u.sk = (u.sk || 0) - dt) > 0) return;
  u.sk = 0.4;
  const e = seek(u, Math.max(eyes(u), 6));
  if (e) {
    attack(u, e, [u.x, u.z]);
    return;
  }
  if (u.task) return;
  const f = u.raid,
    l = kini.blds.filter(o => (o.foe || 0) === f && !o.duel && !o.pg && !o.kc);
  if (!l.length) return;
  const t = u.rf
    ? pickOf(l)
    : (u.inc &&
        nearest(
          u,
          l.filter(b => u.inc.includes(b.type))
        )) ||
      nearest(u, l);
  u.task = { t: 'move', rd: 1 };
  kini.reach1 = 20000;
  go(u, box(t), 1, false);
  kini.reach1 = 1e9;
  u.rf = !u.reach;
  if (u.rf) u.sk = 3;
};
nanti.roamRaid = roamRaid;

/* menghilangkan unit u dari peta tanpa gugur: tidak ada XP, item, atau bunyi */
const vanish = u => {
  u.dead = true;
  leave(u);
  hilang(u.m);
  kini.units = kini.units.filter(o => o !== u);
  kini.sel = kini.sel.filter(o => o !== u);
  if (kini.hover === u) kini.hover = null;
};
nanti.vanish = vanish;

export {
  ARAH,
  FOLK,
  RAID,
  crews,
  folksOf,
  homeOf,
  pickOf,
  raidR,
  raidSoon,
  raidSpot,
  cariTitik,
  habiskan,
  raidT,
  raiders,
  recast,
  roamRaid,
  rollRaid,
  rouse,
  sendRaid,
  settle,
  stepFolk,
  stepRaid,
  vanish,
  waveOf,
  waveT,
  wavesAt
};
