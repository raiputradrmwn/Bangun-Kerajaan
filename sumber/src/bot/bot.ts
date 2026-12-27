/* Kerajaan yang dijalankan komputer. */
import { kini, nanti } from '../inti/kini';
import { B, HL, LINE, SHOP, TW, UPS, gunOf, nextLv } from '../data/bangunan';
import { U } from '../data/unit';
import { START } from '../data/aturan';
import { BOT, BOTT, S, SIDES, mates, popMax, sideN, tune } from '../inti/kerajaan';
import { LAIRS, MAPS, free, idx, inn, seg } from '../peta/peta';
import { N2, box, freeNear, los, mid, tersambung } from '../peta/jalur';
import { crewCap, nearest, nextTree, popCap, popUsed, tellTo, turn } from '../main/sumberdaya';
import { pay } from '../antarmuka/pesan';
import { broken, build, fix, gold, idle, jobOf, leave, move, wood, works } from '../main/unit';
import { canHit, dmgOf, hallLv, homeAt, hpOf, maxHp } from '../tempur/hp';
import { cdOf } from '../tempur/jurus';
import { attack, away, choose, enlist, inR, pri } from '../tempur/serangan';
import { heroQ, heroSt, picked, priceOf } from '../main/hero';
import { fetchItem, heir } from '../main/item';
import { tie } from '../main/ikut';
import { guards } from '../main/monster';
import { datangHero } from '../main/malam';
import { raidSoon } from '../main/raid';
import { perish } from '../main/langkahUnit';
import { dugOut, gapTo, hallR, maxed, sekitarnya, setOcc, tuan, upLv, whyNot } from '../main/bangunan';
import { addBld, equip, pry, research } from '../main/toko';
import { train } from '../main/perintah';

/* ===== BOT =====
   Kerajaan teman juga disimpan di bots, dengan l 0 dan tanpa giliran berpikir. Bot memakai aturan yang sama persis dengan pemain: harga, waktu, populasi, jarak bangunan, dan perintah unitnya lewat fungsi yang sama. Bedanya hanya batas di BOT. Tiap bot berpikir sekali per detik (think): manage = ekonomi dan kota, sortie = pasukan.
   Satu bot: slot = titik mulainya, l = tingkatnya, nh = detik paling cepat keluar lagi, ex = tambang baru yang diambilnya, out = sudah kalah, m = keadaan pasukannya: s = home (berjaga), go (berangkat), fight, loot (mengambil item), back (pulang); q = yang ikut, L = pemimpinnya, d = sarang sasaran, f = pihak yang diserang, r = jalur yang ditunda selama menunggu yang tertinggal */
kini.bots = [];
const newBot: (...a: any[]) => any = ([slot, l, gold, wood, tech, roster, nh, out, ex, team, hue, name, id, rt, rv, gift, kota]) => {
  const b: any = {
      slot,
      l,
      rt: rt || 0,
      rv: rv || 0,
      gift: !!gift,
      kota: kota || 0,
      human: l === 0,
      team: team || 0,
      col: hue ?? Math.min(11, slot + 1),
      name: name || (BOT[l] ? `Bot ${BOT[l].n} ${slot + 1}` : 'Teman'),
      id: id || '',
      foe: slot + 2,
      gold: gold ?? START.gold,
      wood: wood ?? START.wood,
      tech: Object.fromEntries(Object.keys(LINE).map((k, i) => [k, tech?.[i] || 0])),
      roster: Object.fromEntries((roster || []).map(([t, lv, xp, bag, pl]) => [t, { lv, xp, bag, pl: pl || undefined }])),
      nh: nh || 0,
      out: !!out,
      ex: [...(ex || [])],
      t: slot / 12,
      m: { s: 'home' },
      no: {}
    },
    [x, z] = MAPS[kini.MAPK].spawns[slot].hall,
    d = Math.hypot(kini.N / 2 - x - 2, kini.N / 2 - z - 2) || 1;
  b.c = [x + 2, z + 2];
  b.o = [(kini.N / 2 - x - 2) / d, (kini.N / 2 - z - 2) / d];
  SIDES[b.foe] = b;
  return b;
};
const saveBot = b => [
  b.slot,
  b.l,
  Math.floor(b.gold),
  b.wood,
  Object.keys(LINE).map(k => b.tech[k]),
  Object.entries<any>(b.roster).map(([t, r]) => [t, r.lv, r.xp, [...(r.bag || [])], r.pl || 0]),
  b.nh,
  b.out ? 1 : 0,
  [...b.ex],
  b.team,
  b.col,
  b.name,
  b.id,
  b.rt || 0,
  b.rv || 0,
  b.gift ? 1 : 0,
  b.kota || 0
];
const stepBots = dt => {
  for (const b of kini.bots)
    if (!b.out && !b.human && (b.t -= dt) <= 0) {
      b.t += 1;
      turn(b.foe);
      think(b);
    }
};
/* KALAH: satu pihak kalah kalau bangunan, pekerja, dan populasinya sudah nol. Unit tanpa populasi (Kapal Udara kosong) tidak dihitung dan ikut jatuh. Diperiksa tiap detik. won = tinggal satu pihak atau satu aliansi */
kini.fq = 0;
const alive = () => Object.keys(SIDES).filter(f => !SIDES[f].out),
  stepFate = dt => {
    if (kini.mlm || (kini.fq -= dt) > 0 || MAPS[kini.MAPK].spawns.length < 2) return;
    kini.fq = 1;
    const on = new Set();
    for (const u of kini.units) if (!u.duel && (U[u.type].pop !== 0 || U[u.type].crew)) on.add(u.foe || 0);
    for (const b of kini.blds) if (!b.duel && !b.pg) on.add(b.foe || 0);
    for (const f of alive())
      if (!on.has(+f)) {
        SIDES[f].out = true;
        SIDES[f].end = S.time;
        for (const u of kini.units.filter(u => !u.duel && (u.foe || 0) === +f)) perish(u);
        for (const g in SIDES) if (g !== f) tellTo(+g, sideN(+f) + ' sudah kalah.', 7);
      }
    nanti.fateSheet();
  };
nanti.alive = alive;

const won = () => !S.out && alive().every(f => mates(0, +f)) && Object.keys(SIDES).some(f => !mates(0, +f));
const think = b => {
  const A = [],
    W: any = [],
    L = kini.blds.filter(o => o.foe === b.foe);
  /* W.off = pekerja yang sedang menjadi Rakyat Bersatu: tetap dihitung supaya tidak dilatih penggantinya */ W.off = 0;
  for (const u of kini.units)
    if (u.foe === b.foe && !u.jg) {
      if (u.type === 'folk') W.off++;
      else (u.type === 'worker' ? W : A).push(u);
    }
  manage(b, L, W, A);
  sortie(b, L, A);
};
/* kekuatan tempur gabungan daftar l (unit atau menara): akar dari total HP kali total kerusakan per detik, jadi dua kali pasukan = dua kali kekuatan */
const might: (l: any) => number = (nanti.might = l => {
  let h = 0,
    d = 0;
  for (const u of l) {
    const t = u.k === 'bld',
      q = t ? gunOf(u) : U[u.type];
    if (!q || !('dmg' in q) || u.type === 'folk') continue;
    h += hpOf(u);
    d +=
      (t ? q.dmg / q.cd : dmgOf(u) / cdOf(u)) *
      (q.area ? 1.8 : 1) *
      (q.crH && u.raid == null ? 1.8 : 1) *
      /* Bola Api */ (q.baS && u.raid == null ? 2.2 : 1) *
      /* Serudukan dan Kulit Kuat */ (q.rmS && u.raid == null ? 1.35 : 1) *
      /* Hawa Panas */ (q.hwH && u.raid == null ? 1.5 : 1) *
      (q.hero ? 1.25 : 1);
  }
  return Math.sqrt(h * d);
});
/* tempat untuk bangunan jenis t: [i, j], atau null. m = tambang yang mau diberi Balai baru. Bangunannya tidak boleh menutup jalan atau membuat petak yang terkurung */
const poolA = new Uint32Array(N2),
  poolB = new Uint32Array(N2),
  poolQ = new Int32Array(N2);
let poolS = 0;
const siteFor = (b, t, m) => {
  const s = B[t].s,
    L = kini.blds.filter(o => o.foe === b.foe),
    h = L.find(o => o.type === 'hall' && o.done),
    c = m ? [m.i + 2, m.j + 2] : h ? [h.x, h.z] : b.c,
    R = Math.ceil(m ? hallR() + 6 : h ? tune.areaB + 4 : 12),
    M = kini.mines[b.slot],
    [ox, oz] = b.o,
    same = L.filter(o => o.type === t),
    D = sekitarnya(...(c as [number, number]), R),
    P = [];
  const k = same.length,
    a = [0, 0.9, -0.9, 1.8, -1.8, 2.6, -2.6][k % 7],
    aim =
      t === 'tower'
        ? [c[0] + (ox * Math.cos(a) - oz * Math.sin(a)) * 12, c[1] + (oz * Math.cos(a) + ox * Math.sin(a)) * 12]
        : [c[0] + ox * 7, c[1] + oz * 7];
  for (let j = Math.max(1, Math.floor(c[1]) - R); j <= c[1] + R; j++)
    for (let i = Math.max(1, Math.floor(c[0]) - R); i <= c[0] + R; i++) {
      if (!free(i, j)) continue;
      const x = i + s / 2,
        z = j + s / 2,
        d = Math.hypot(x - c[0], z - c[1]);
      if ((!m && h && M.gold > 0 && seg(x, z, ...c, M.i + 2, M.j + 2) < s / 2 + 2.4) || whyNot(t, i, j, b.foe, null, D)) continue;
      let v;
      if (m) v = gapTo(m, i, j, s) * 2 + Math.hypot(x - b.c[0], z - b.c[1]) * 0.05;
      else if (t === 'hall') v = d;
      else if (t === 'house')
        /* Rumah bot berderet rapi dengan jarak minimalnya */ v =
          Math.abs(d - 10) - 3 * same.filter(o => gapTo(o, i, j, s) === tune.gapH).length;
      else if (t === 'mill') {
        let n = 0;
        for (let q = j - 3; q < j + s + 3; q++)
          for (let p = i - 3; p < i + s + 3; p++) if (inn(p, q) && kini.occ[idx(p, q)]?.k === 'tree') n++;
        v = d * 0.4 - n * 0.35;
      } else v = Math.hypot(x - aim[0], z - aim[1]);
      P.push([v, i, j]);
    }
  P.sort((p, q) => p[0] - q[0]);
  if (m || !h) return P[0]?.slice(1) || null;
  const g = freeNear(h.x + ox * 3, h.z + oz * 3);
  if (!g) return P[0]?.slice(1) || null;
  /* pool = semua petak kota yang bisa dicapai dari depan Balai */
  const Q = R + 8,
    near = (i, j) => Math.abs(i - c[0]) < Q && Math.abs(j - c[1]) < Q && free(i, j),
    pool = (n, A) => {
      const t = ++poolS;
      let a = 0,
        b = 1;
      A[n] = t;
      poolQ[0] = n;
      while (a < b) {
        const n = poolQ[a++],
          i = n % kini.N,
          j = (n - i) / kini.N;
        if (A[n + 1] !== t && near(i + 1, j)) {
          A[n + 1] = t;
          poolQ[b++] = n + 1;
        }
        if (A[n - 1] !== t && near(i - 1, j)) {
          A[n - 1] = t;
          poolQ[b++] = n - 1;
        }
        if (A[n + kini.N] !== t && near(i, j + 1)) {
          A[n + kini.N] = t;
          poolQ[b++] = n + kini.N;
        }
        if (A[n - kini.N] !== t && near(i, j - 1)) {
          A[n - kini.N] = t;
          poolQ[b++] = n - kini.N;
        }
      }
      return b;
    },
    all = pool(idx(...g), poolA),
    tA = poolS;
  for (const [, i, j] of P.slice(0, 12)) {
    const o = { i, j, s };
    let n = 0;
    for (let q = 0; q < s; q++) for (let p = 0; p < s; p++) n += <any>(poolA[idx(i + p, j + q)] === tA);
    if (!n || (g[0] >= i && g[1] >= j && g[0] < i + s && g[1] < j + s)) continue;
    setOcc(o, o, true);
    const ok = pool(idx(...g), poolB) === all - n;
    setOcc(o, null, true);
    if (ok) return [i, j];
  }
  return null;
};
/* pilihan menara dan hero bot, berurutan. ARMY = perbandingan pasukan yang dilatih, mesin dan kapal hanya dibawa menyerang wilayah lawan */
const TOWS = ['bow', 'cannon', 'frost', 'bow', 'storm', 'cannon', 'bow'],
  PALS = [
    ['knight', 'healer'],
    ['hunter', 'knight'],
    ['knight', 'sage'],
    ['sage', 'knight'],
    ['knight', 'hunter'],
    ['hunter', 'healer']
  ],
  ARMY: any = { soldier: 3, archer: 3, mage: 2, priest: 1, mortar: 1, ballista: 0.9, warship: 0.9, bomber: 0.8 };
/* ===== TEMBOK BOT ===== kotak di sekeliling kota dengan gerbang di tiap sisi yang bisa dilewati, jadi pasukan dan pekerjanya tetap bebas keluar masuk. b.kota = [x0, z0, x1, z1, gerbang...], ditetapkan sekali dan ikut disimpan, supaya bagian yang roboh dibangun lagi di tempat yang sama. Pohon, tambang, dan air dibiarkan menjadi bagian pagarnya.
   Gerbangnya didahulukan, lalu temboknya mulai dari sisi yang menghadap tengah peta, sepotong demi sepotong */
const RING = { min: 9, maks: 15, tepi: 3, potong: 8, sisa: 60 };
const rencanaTembok = (b, L, h) => {
  const f = b.foe;
  let r = [h.x - RING.min, h.z - RING.min, h.x + RING.min, h.z + RING.min];
  const muat = (i, j, s) => {
    if (Math.max(Math.abs(i + s / 2 - h.x), Math.abs(j + s / 2 - h.z)) > RING.maks) return;
    r = [
      Math.min(r[0], i - RING.tepi),
      Math.min(r[1], j - RING.tepi),
      Math.max(r[2], i + s + RING.tepi),
      Math.max(r[3], j + s + RING.tepi)
    ];
  };
  for (const o of L) if (!o.pg && !o.kc) muat(o.i, o.j, o.s);
  for (const m of kini.mines) if (gapTo(m, h.i, h.j, h.s) <= hallR()) muat(m.i, m.j, 4);
  const [x0, z0, x1, z1] = [
      Math.max(r[0], h.x - RING.maks, 2),
      Math.max(r[1], h.z - RING.maks, 2),
      Math.min(r[2], h.x + RING.maks, kini.N - 3),
      Math.min(r[3], h.z + RING.maks, kini.N - 3)
    ].map(Math.round),
    G = [],
    /* sisi: k = geser dari tengahnya. Dua petak di luar dan di dalam gerbang harus kosong dan tersambung ke Balai */ sisi = (
      n,
      at,
      dx,
      dz
    ) => {
      for (let k = 0; k < n / 2 - 3; k++)
        for (const s of k ? [k, -k] : [0]) {
          const [i, j] = at(s);
          if (
            [-2, -1, 2, 3].every(q => [0, 1].every(p => free(i + (dx ? q : p), j + (dz ? q : p)))) &&
            !whyNot('gate', i, j, f) &&
            [-2, 3].every(q => tersambung(i + (dx ? q : 0) + 0.5, j + (dz ? q : 0) + 0.5, box(h), 1, f))
          ) {
            G.push([i, j]);
            return;
          }
        }
    },
    cx = (x0 + x1) >> 1,
    cz = (z0 + z1) >> 1;
  sisi(x1 - x0, s => [cx + s, z0], 0, 1);
  sisi(x1 - x0, s => [cx + s, z1 - 1], 0, 1);
  sisi(z1 - z0, s => [x0, cz + s], 1, 0);
  sisi(z1 - z0, s => [x1 - 1, cz + s], 1, 0);
  return G.length > 1 ? [x0, z0, x1, z1, ...G.flat()] : null;
};
/* pekerjaan tembok berikutnya: satu gerbang atau sepotong tembok. hand = memilih pekerja, dana = emas dan kayu yang boleh dipakai */
const tembokBot = (b, L, h, hand, dana) => {
  const now = S.time,
    f = b.foe;
  /* petak yang tidak jadi-jadi (tukangnya tidak bisa sampai) dibatalkan dan dilewati seterusnya */
  const m = L.find(o => o.pg && !o.done);
  if (m && now > (b.batasKota || 0)) {
    (b.takKota ??= new Set()).add(m.i + ',' + m.j);
    pay({ g: -B[m.type].g, w: -B[m.type].w }, f);
    nanti.delBld(m);
  }
  if (m || (b.tKota || 0) > now) return;
  b.tKota = now + 3;
  /* sedang diserang: pekerjanya jangan disuruh keluar */ if (L.some(o => now - (o.lastT ?? -99) < 8)) return;
  if (!b.kota && !(b.kota = rencanaTembok(b, L, h))) {
    b.kota = 0;
    b.tKota = now + 90;
    return;
  }
  const [x0, z0, x1, z1, ...g] = b.kota,
    G = [];
  for (let q = 0; q < g.length; q += 2) G.push([g[q], g[q + 1]]);
  const taruh = (t, l) => {
    const u = hand(l[0][0], l[0][1]);
    if (!u) return;
    const N = [];
    for (const [i, j] of l) {
      if (maxed(t, f) || !pay(B[t], f)) break;
      N.push(enlist(addBld(t, i, j), f));
    }
    if (!N.length) return;
    L.push(...N);
    build(u, N.shift());
    u.todo.push(...N);
    b.batasKota = now + 90;
    b.tKota = now + 12;
  };
  const p = G.find(([i, j]) => kini.occ[idx(i, j)]?.type !== 'gate' && !whyNot('gate', i, j, f));
  if (p) {
    if (dana[0] >= B.gate.g + RING.sisa && dana[1] >= B.gate.w) taruh('gate', [p]);
    return;
  }
  const n = Math.min(RING.potong, Math.floor((dana[0] - RING.sisa) / B.wall.g), Math.floor(dana[1] / B.wall.w));
  if (n < 3) return;
  /* petak yang masih bolong, menurut sudutnya dari arah tengah peta */
  const cx = (x0 + x1) / 2,
    cz = (z0 + z1) / 2,
    a0 = Math.atan2(b.o[1], b.o[0]),
    C = [];
  const cek = (i, j) => {
    if (
      !free(i, j) ||
      b.takKota?.has(i + ',' + j) ||
      !tersambung(i + 0.5, j + 0.5, box(h), 1, f) ||
      G.some(([p, q]) => i >= p && j >= q && i < p + 2 && j < q + 2)
    )
      return;
    const d = Math.atan2(j - cz, i - cx) - a0;
    C.push([Math.atan2(Math.sin(d), Math.cos(d)), i, j]);
  };
  for (let i = x0; i <= x1; i++) {
    cek(i, z0);
    cek(i, z1);
  }
  for (let j = z0 + 1; j < z1; j++) {
    cek(x0, j);
    cek(x1, j);
  }
  C.sort((p, q) => Math.abs(p[0]) - Math.abs(q[0]));
  const l = [];
  for (const [a, i, j] of C) {
    if (l.length >= n) break;
    if ((!l.length || a >= 0 === l[0][2] >= 0) && !whyNot('wall', i, j, f)) l.push([i, j, a]);
  }
  if (l.length) taruh('wall', l);
  else b.tKota = now + 60;
};
const manage = (b, L, W, A) => {
  const D = BOT[b.l],
    f = b.foe,
    now = S.time,
    all = t => L.filter(o => o.type === t),
    n = t => all(t).length,
    ok = t => all(t).filter(o => o.done),
    halls = ok('hall'),
    hl = hallLv(f),
    wip = L.filter(o => !o.done),
    lim = b.l > 1 ? 2 : 1,
    does = t => W.filter(u => u.task?.t === t);
  /* pekerja: empat ke tambang dulu, dua menebang, lalu tambang dipenuhi lima orang dan sisanya menebang */
  const my = kini.mines.filter(m => m.gold > 0 && m.kind !== 'coal' && halls.some(h => gapTo(m, h.i, h.j, h.s) <= hallR())),
    at = m => does('gold').filter(u => u.task.mine === m).length;
  for (const u of W) {
    if (u.task || u.ship) continue;
    const ng = does('gold').length,
      nw = does('wood').length,
      m = nearest(
        u,
        my.filter(m => at(m) < 5)
      ),
      chop = () => wood(u, nextTree(u.x, u.z, f));
    if (m && (ng < 4 || nw >= 2) && (ng % 5 || nw >= 3 || ng < 5)) gold(u, m);
    else {
      chop();
      if (!u.task && my.length) gold(u, nearest(u, my));
    }
  }
  {
    const g = does('gold').filter(u => u.task.st === 'go'),
      w = does('wood').filter(u => !u.carry.n),
      low = my.find(m => at(m) < 3);
    if (low && does('wood').length > 3 && w.length) gold(nearest({ x: low.i + 2, z: low.j + 2 }, w), low);
    else if (b.wood < 60 && b.gold > 600 && does('gold').length > 4 && g.length)
      wood(g[0], nextTree(...b.c.map((v, i) => v + b.o[i] * 3), f));
  }
  const hand = (x, z) => {
    const l = W.filter(u => !u.ship && u.task?.t !== 'run' && u.task?.t !== 'build' && u.task?.t !== 'fix' && u.task?.st !== 'in');
    return (
      nearest(
        { x, z },
        l.filter(u => !works(u, 'gold'))
      ) || nearest({ x, z }, l)
    );
  };
  for (const o of wip)
    if (!W.some(u => jobOf(u)?.b === o || u.todo.includes(o))) {
      const u = hand(o.x, o.z);
      if (u) build(u, o);
    }
  if (!does('fix').length) {
    const o =
        L.find(o => o.done && o.dmg > maxHp(o) * 0.2 && !(now - o.lastT < 6)) ||
        A.find(u => broken(u) && !u.task && u.dmg > maxHp(u) * 0.2 && Math.hypot(u.x - b.c[0], u.z - b.c[1]) < 25),
      u = o && b.gold > 50 && hand(...mid(o));
    if (u) fix(u, o);
  }
  /* belanja berurutan. Yang belum terbeli tetap disisihkan uangnya (G, K), jadi yang di bawahnya hanya memakai sisanya */
  let G = b.gold,
    K = b.wood;
  const buy = (c, fn) => {
    if (G >= c.g && K >= c.w) {
      const r = fn();
      if (r) {
        G -= c.g;
        K -= c.w;
      }
      return r;
    }
    G -= c.g;
    K -= c.w;
    return false;
  };
  const can = t => W.length > 0 && wip.reduce((a, o) => a + +!o.pg, 0) < lim && !(b.no[t] > now),
    put = (t, m) => {
      const p = siteFor(b, t, m);
      if (!p) {
        b.no[t] = now + 20;
        return false;
      }
      const u = hand(p[0], p[1]);
      if (!u || !pay(B[t], f)) return false;
      const o = enlist(addBld(t, ...p), f);
      L.push(o);
      wip.push(o);
      build(u, o);
      return true;
    },
    raise = (t, m?) => can(t) && buy(B[t], () => put(t, m));
  /* Balainya hancur: bangun lagi di tambang asalnya. Kalau tambang itu sudah habis, di tambang terdekat yang tidak dijaga monster dan belum dipakai pihak lain */
  if (!halls.length && !n('hall')) {
    const o = kini.mines[b.slot],
      m =
        o.gold > 0 || dugOut()
          ? null
          : nearest(
              { x: b.c[0], z: b.c[1] },
              kini.mines.filter(m => m.gold > 0 && !taken(m, f) && !guards(m))
            );
    if (o.gold > 0 || m || dugOut()) {
      raise('hall', m);
      return;
    }
  }
  const used = popUsed(f),
    cap = popCap(f),
    top = popMax(f),
    pend = wip.reduce((a, o) => a + (o.type === 'house' ? tune.housePop : 0), 0),
    hero = picked(f),
    H = A.filter(u => U[u.type].hero),
    hq = heroQ(f).length,
    altar = ok('altar')[0],
    want = Math.min(D.work + 5 * Math.max(0, my.length - 1), crewCap(f)),
    wq = halls.reduce((a, h) => a + h.q.length, 0);
  /* res = populasi yang disisihkan untuk hero yang belum ada */
  const res = n('altar') ? Math.max(0, (now > 200 ? D.hero : 1) - H.length - hq) * U.knight.pop : 0;
  if (W.length + (W.off || 0) + wq < want) {
    const h = halls.find(h => h.up == null && !h.q.length);
    if (h)
      buy({ g: U.worker.g, w: 0 }, () => {
        train(h, 'worker');
        return h.q.length > 0;
      });
  }
  if (cap + pend < top && cap + pend - used - res < (now > 240 ? 8 : 4)) raise('house');
  if (!n('rax') && W.length >= 6) raise('rax');
  if (!kini.mlm && !n('altar') && n('rax')) raise('altar');
  if (altar && !altar.q.length && used + 6 <= cap) {
    const t =
      hero.find(t => heroSt(t, f) === 'fallen') ||
      (hero.length < D.hero && (!hero.length || now > 200) && PALS[b.slot % PALS.length].find(t => !hero.includes(t)));
    if (t) {
      const c = hero.length ? priceOf(t, f) : { g: 0, w: 0 };
      buy(c, () => {
        train(altar, t);
        return true;
      });
    }
  }
  for (const i of [...b.ex]) {
    const m = kini.mines[i],
      own = m && L.some(o => o.type === 'hall' && gapTo(m, o.i, o.j, o.s) <= hallR());
    if (own) continue;
    if (!m || m.gold <= 0 || taken(m, f) || !L.length) {
      b.ex = b.ex.filter(k => k !== i);
      continue;
    }
    if (!guards(m)) raise('hall', m);
  }
  const gun = A.length - H.length + kini.blds.reduce((a, o) => (o.foe === f && o.type === 'rax' ? a + o.q.length : a), 0);
  const drill = max => {
    const P =
        A.reduce((a, u) => a + (U[u.type].hero ? 0 : U[u.type].pop), 0) +
        ok('rax').reduce((a, o) => a + o.q.reduce((s, q) => s + U[q.type].pop, 0), 0),
      room = Math.min(cap - used - res, Math.floor((top - 6 * D.hero) * (hl < D.hall ? 0.65 : 1)) - P);
    /* sebagian tempat disisihkan untuk pasukan yang baru terbuka di Balai tertingginya */ if (room < 2 || gun >= max) return;
    const r = ok('rax')
      .filter(o => o.q.length < 2)
      .sort((p, q) => p.q.length - q.q.length)[0];
    if (!r) return;
    const c = t => A.filter(u => u.type === t).length + ok('rax').reduce((a, o) => a + o.q.filter(q => q.type === t).length, 0),
      t = Object.keys(ARMY)
        .filter(t => U[t].lv <= hl && U[t].pop <= room && (!U[t].mach || (b.l > 1 && now > 600)))
        .sort((p, q) => (c(p) + 1) / ARMY[p] - (c(q) + 1) / ARMY[q])[0];
    if (t)
      buy(priceOf(t, f), () => {
        const v = r.q.length;
        train(r, t);
        return r.q.length > v;
      });
  };
  drill(4);
  if (!n('mill') && n('rax') && W.length >= 7) raise('mill');
  if (!n('smith') && n('mill') && now > 180) raise('smith');
  if (D.tb && now > D.tb && halls.length && W.length > 5 && ok('tower').length) {
    const g = b.gold,
      w = b.wood;
    tembokBot(b, L, halls[0], hand, [G, K]);
    G -= g - b.gold;
    K -= w - b.wood;
  }
  if (halls.length && hl < D.hall && now > [0, 270, 600, 1100, 1700][hl] && n('smith')) {
    const h = halls.find(h => h.lv === hl);
    if (h.up == null)
      buy(HL[hl + 1], () => {
        upLv(h);
        return h.up != null;
      });
  }
  if (now > 220 && n('tower') < Math.min(D.tower, 1 + Math.floor((now - 220) / 70))) raise('tower');
  {
    const o = ok('tower').find(o => !o.kind && !o.res);
    if (o) {
      const k = TOWS[all('tower').indexOf(o) % TOWS.length];
      buy(TW[k], () => {
        equip(o, k);
        return !!o.res;
      });
    }
  }
  for (const [t, at0] of [
    ['smith', 260],
    ['mill', 420]
  ]) {
    const o = ok(t)[0];
    if (!o || o.res || now < at0) continue;
    const k = SHOP[t].filter(k => UPS[k][b.tech[k] + 1]?.lv <= hl).sort((p, q) => b.tech[p] - b.tech[q])[0];
    if (k)
      buy(UPS[k][b.tech[k] + 1], () => {
        research(o, k);
        return !!o.res;
      });
  }
  if (b.l > 1 && now > 480 && n('rax') < 2) raise('rax');
  /* satu Rumah setiap kali, mulai dari yang levelnya paling rendah */
  if (now > 480 && !all('house').some(o => o.up != null)) {
    const o = ok('house')
      .filter(o => nextLv(o)?.lv <= hl)
      .sort((p, q) => p.lv - q.lv)[0];
    if (o)
      buy(nextLv(o), () => {
        upLv(o);
        return o.up != null;
      });
  }
  drill(99);
};
/* Bertahan Malam tidak punya Altar, juga untuk bot: hero pertamanya datang di awal seperti pemain, yang kedua (tingkat Normal dan Sulit) saat fajar ketiga, dan yang gugur bangkit saat fajar. malam = malam yang baru lewat */
const heroBot = (b, malam) => {
  const f = b.foe,
    h = kini.blds.find(o => o.type === 'hall' && o.done && !o.duel && o.foe === f);
  if (!h) return;
  for (const t in b.roster) if (heroSt(t, f) === 'fallen') datangHero(f, t, h.x, h.z + 3);
  const p = picked(f);
  if (p.length >= Math.min(BOT[b.l].hero, malam >= 3 ? 2 : 1)) return;
  const t = PALS[b.slot % PALS.length].find(t => !p.includes(t));
  if (t) datangHero(f, t, h.x - 1, h.z + 5);
};
nanti.heroBot = heroBot;
/* tambang m sudah dipakai Balai atau Pos Tambang pihak lain selain f */
const taken = (m, f) => (tuan(m) ?? f) !== f;
nanti.taken = taken;

/* yang bisa bertempur dari pihak lain, bukan monster. lairPow = kekuatan isi sarang di daftar d */
const outsider = (b, u) =>
    (u.foe !== 1 || u.raid != null) && !mates(u.foe, b.foe) && !u.duel && !u.hid && !u.ship && 'dmg' in U[u.type] && u.type !== 'folk',
  lairPow = d => might(kini.units.filter(u => u.den != null && d.includes(u.den)));
/* tujuan berikutnya: berburu, atau setelah BOTT.war juga menyerang wilayah lawan atau merebut tambang yang dijaga. null = belum ada yang sanggup dilawan */
/* tanda dari sekutu bot b yang masih berlaku dan cukup dekat, dipakai sekali */
const tandaKu = b => {
  const g = b.sg;
  if (!g || g[2] < S.time || Math.hypot(g[0] - b.c[0], g[1] - b.c[1]) > (MAPS[kini.MAPK].bantu || 130) + 40) return null;
  return { x: g[0], z: g[1], sg: g[3] };
};
const planOf = (b, A) => {
  const D = BOT[b.l],
    P = might(A.filter(swift)),
    far = (x, z) => Math.hypot(x - b.c[0], z - b.c[1]),
    dens = new Map();
  for (const u of kini.units) if (u.den != null && !u.duel) dens.has(u.den) ? dens.get(u.den).push(u) : dens.set(u.den, [u]);
  const hunt = () => {
    let o = null,
      s = 0;
    for (const [i, l] of dens) {
      const [, x, z, g] = LAIRS[i],
        d = far(x, z);
      if (g != null || d > 130 || !l.every(u => D.rk.includes(U[u.type].rk)) || might(l) * 1.25 > P) continue;
      const v = (l.reduce((a, u) => a + U[u.type].xp, 0) ** 0.8 / (45 + d)) * (0.7 + Math.random() * 0.6);
      if (v > s) {
        s = v;
        o = { kind: 'hunt', d: [i], x: x + 0.5, z: z + 0.5 };
      }
    }
    return o;
  };
  const mine = () => {
    if (b.ex.length >= D.ex) return null;
    let o = null,
      s = 1e9;
    for (const m of kini.mines) {
      const d = far(m.i + 2, m.j + 2);
      if (m.n < MAPS[kini.MAPK].spawns.length || m.kind === 'coal' || m.gold <= 0 || d > 130 || d > s || tuan(m) != null) continue;
      const l = [...dens].filter(([i]) => LAIRS[i][3] === m.n);
      if (might(l.flatMap(a => a[1])) * 1.2 > P) continue;
      s = d;
      o = { kind: 'mine', n: m.n, d: l.map(a => a[0]), x: m.i + 2, z: m.j - 1 };
    }
    return o;
  };
  const raid = () => {
    /* menyerang kota minimal dengan 4, 7, atau 10 unit menurut tingkatnya */ if (A.length < 1 + 3 * b.l) return null;
    const Q = might(A);
    let o = null,
      s = 0;
    for (const f of alive().map(Number)) {
      if (mates(f, b.foe)) continue;
      let l = kini.blds.filter(q => (q.foe || 0) === f && !q.duel && !q.pg);
      /* yang kotanya sudah rata: sisa pasukannya yang dikejar */ if (!l.length)
        l = kini.units.filter(u => (u.foe || 0) === f && !u.duel && !u.ship);
      if (!l.length) continue;
      const t = nearest({ x: b.c[0], z: b.c[1] }, l),
        e = might([
          ...kini.units.filter(u => (u.foe || 0) === f && !u.duel && !u.ship && Math.hypot(u.x - t.x, u.z - t.z) < 40),
          ...l.filter(q => gunOf(q) && Math.hypot(q.x - t.x, q.z - t.z) < 20)
        ]);
      if (Q < e * 0.95) continue;
      const v = (Math.min(2, Q / (e + 1)) / (60 + far(t.x, t.z))) * (0.6 + Math.random() * 0.8);
      if (v > s) {
        s = v;
        o = { kind: 'raid', f, d: [], x: t.x, z: t.z };
      }
    }
    return o;
  };
  /* tanpa Balai dan tambang asalnya sudah habis: merebut tambang didahulukan, karena Balai hanya bisa dibangun di dekat tambang */
  if (kini.mines[b.slot].gold <= 0 && !kini.blds.some(o => o.type === 'hall' && o.foe === b.foe)) return mine() || hunt();
  if (S.time < BOTT.war) return hunt();
  const r = Math.random();
  return r < 0.5 ? raid() || mine() || hunt() : r < 0.75 ? mine() || raid() || hunt() : hunt() || mine() || raid();
};
/* swift = ikut berburu, mesin lambat dan kapal menjaga kota. chief = pemimpin rombongan. brawl = tiap anggota yang sedang tidak bertempur menyerang yang terdekat di daftar l */
const swift = u => !U[u.type].mach,
  chief = q => q.find(u => u.type === 'knight') || q.find(u => U[u.type].hero) || q.find(u => !U[u.type].air) || q[0];
const brawl = (q, l) => {
  for (const u of q) {
    const k = u.task;
    if (k?.t === 'take' || (k?.t === 'atk' && !k.e.dead && (k.e.k === 'unit' || l[0]?.k === 'bld' || pri(u, k.e) >= 0))) continue;
    const e = choose(
      u,
      l.filter(e => !e.dead && canHit(u.type, e) && inR(u, e) && !(e === u.shun && S.time < u.shunT))
    );
    if (e) attack(u, e);
  }
};
const sortie = (b, L, A) => {
  const now = S.time,
    D: (...a: any[]) => number = (u, x, z) => Math.hypot(u.x - x, u.z - z),
    E = kini.units.filter(u => outsider(b, u) && (D(u, ...b.c) < 60 || b.ex.length || b.m.q));
  let m = b.m;
  /* at = tempat berkumpul di kota, di dekat Rumah supaya ikut dijaga serangannya */
  const h = nearest(
      { x: b.c[0] + b.o[0] * 8, z: b.c[1] + b.o[1] * 8 },
      L.filter(o => o.type === 'house' && o.done)
    ),
    g = h ? [h.x + b.o[0] * 2, h.z + b.o[1] * 2] : [b.c[0] + b.o[0] * 8, b.c[1] + b.o[1] * 8],
    a = freeNear(...g);
  if (a) b.at = [a[0] + 0.5, a[1] + 0.5];
  if (!b.at) return;
  const stay = () => {
      for (const u of m.q || []) u.lead = null;
      m = b.m = { s: 'home' };
    },
    join = () => {
      for (const u of m.q) if (u !== m.L) tie(u, m.L);
      m.L.lead = null;
    },
    march = () => {
      const f = freeNear(m.x, m.z);
      m.r = null;
      if (f) move(m.L, ...f);
    },
    home = (run?) => {
      m.s = 'back';
      m.run = run;
      m.t0 = now;
      m.r = null;
      [m.x, m.z] = b.at;
      b.nh = now + BOTT.gap;
      for (const u of m.q) idle(u);
      join();
      march();
    };
  if (m.q) {
    m.q = m.q.filter(u => !u.dead);
    if (!m.q.length) {
      b.nh = now + BOTT.gap;
      m = b.m = { s: 'home' };
    } else if (m.L.dead) {
      m.L = chief(m.q);
      join();
      if (m.s !== 'fight' && m.s !== 'loot') march();
    }
  }
  /* kota diserang: semua yang ada di kota melawan, yang sedang di jalan tidak jauh dari sana pulang */
  const T = E.filter(u => L.some(o => away(o, u.x, u.z) <= 12));
  if (T.length) {
    if (m.q && (m.s === 'go' || m.s === 'back') && D(m.L, ...b.c) < 80) stay();
    const s = new Set(m.q || []);
    brawl(
      A.filter(u => !s.has(u) && T.some(e => D(u, e.x, e.z) < 90)),
      T
    );
    if (!m.q) return;
  }
  /* yang di kota dan menganggur berkumpul */
  {
    const s = new Set(m.q || []);
    let i = 0;
    for (const u of A)
      if (!s.has(u) && !u.task && !u.ship) {
        if (u.lead) u.lead = null;
        if (D(u, ...b.at) > 7) {
          const q = freeNear(b.at[0] + Math.cos(i * 2.4) * (1 + i * 0.3), b.at[1] + Math.sin(i * 2.4) * (1 + i * 0.3));
          i++;
          if (q) {
            pry(u);
            move(u, ...q, [q[0] + 0.5, q[1] + 0.5]);
          }
        }
      }
  }
  /* kota sekutu yang diserang dalam 130 petak (atau bantu di petanya) dibantu, tanpa menunggu waktu berburu */
  if (m.s === 'home' && b.team) {
    const o =
        kini.blds.find(
          o =>
            o.foe !== b.foe &&
            mates(o.foe, b.foe) &&
            now - o.lastT < 4 &&
            o.last &&
            !o.last.dead &&
            (o.last.foe !== 1 || o.last.raid != null) &&
            !mates(o.last.foe, b.foe) &&
            D(o, ...b.c) < (MAPS[kini.MAPK].bantu || 130)
        ) || /* tanda dari sekutunya di peta */ tandaKu(b),
      q = o ? A.filter(u => !u.ship && swift(u) && D(u, ...b.at) < 30 && hpOf(u) > maxHp(u) * 0.6) : [];
    if (q.length) {
      m = b.m = { s: 'go', kind: 'help', d: [], x: o.x, z: o.z, q, L: chief(q), p0: might(q), t0: now };
      for (const u of q) idle(u);
      if (o.sg != null) {
        tellTo(o.sg, `${b.name} menuju tandamu dengan ${q.length} pasukan.`, 4);
        b.sg = null;
      }
      join();
      march();
      return;
    }
  }
  /* mode Bertahan Malam: pulang sebelum senja dan menjaga kota sampai pagi */
  const gelap = kini.mlm && (kini.mlm.f === 'm' || kini.mlm.t - now < 40);
  if (gelap && m.q && m.s !== 'back' && m.s !== 'home') {
    home(true);
    return;
  }
  if (m.s === 'home') {
    /* menunggu raid di kota */ if (gelap || raidSoon(b.foe, 75) || kini.units.some(u => u.raid === b.foe)) return;
    if (now < BOTT.hunt || now < b.nh || !A.some(u => U[u.type].hero)) return;
    let l = A.filter(u => !u.ship && D(u, ...b.at) < 30);
    if (!l.length) return;
    /* kalau ada tempat pulih, menunggu HP-nya rata-rata 85%. Kalau tidak ada, yang HP-nya di bawah 40% menjaga kota, kecuali hero, yang bisa dibangkitkan lagi. Kalau yang sehat kurang dari 3, semuanya ikut */ if (
      homeAt(...b.at, b.foe)
    ) {
      if (l.reduce((a, u) => a + hpOf(u) / maxHp(u), 0) / l.length < 0.85) return;
    } else {
      const q = l.filter(u => U[u.type].hero || hpOf(u) >= maxHp(u) * 0.4);
      if (q.length > 2) l = q;
    }
    const p = planOf(b, l);
    if (!p) {
      b.nh = now + 15;
      return;
    }
    if (p.kind === 'mine' && !p.d.length) {
      b.ex.push(p.n);
      b.nh = now + BOTT.gap;
      return;
    }
    const q = p.kind === 'raid' ? l : l.filter(swift);
    if (!q.length) return;
    m = b.m = { s: 'go', ...p, q, L: chief(q), p0: might(q), t0: now };
    for (const u of q) idle(u);
    join();
    march();
    return;
  }
  const X = m.L,
    q = m.q,
    near = E.filter(u => D(u, X.x, X.z) <= 13 || (m.s === 'fight' && m.kind !== 'raid' && D(u, m.x, m.z) <= 12)),
    weak = () => might(q) < m.p0 * 0.35;
  if (m.s === 'go' || m.s === 'back') {
    /* disergap di jalan */ const by = [
      ...new Set(q.filter(u => now - u.lastT < 2 && u.last && !u.last.dead && u.last.k === 'unit').map(u => u.last))
    ];
    if (by.length && !m.run) {
      if (weak() && m.s === 'go') {
        home(true);
        return;
      }
      m.r = null;
      brawl(q, [...by, ...near.filter(u => !by.includes(u))]);
      return;
    }
    if (D(X, m.x, m.z) <= (m.s === 'back' ? 6 : m.kind === 'raid' ? 15 : 13)) {
      if (m.s === 'back') {
        stay();
        return;
      }
      m.w = (m.w || 0) + 1;
      if (X.task?.t === 'move') idle(X);
      if (m.w < 8 && q.filter(u => D(u, X.x, X.z) > 8).length > q.length * 0.2) return;
      m.s = 'fight';
      m.t0 = now;
      return;
    }
    if (now - m.t0 > 420) {
      if (m.s === 'go') home();
      else stay();
      return;
    }
    /* menunggu yang tertinggal, paling lama 15 detik setiap kali, atau 60 detik kalau membawa mesin untuk menyerang kota */
    const lag = !m.run && q.filter(u => D(u, X.x, X.z) > 10).length > q.length * 0.25;
    if (lag && (m.wt = (m.wt || 0) + 1) <= (m.kind === 'raid' && m.s === 'go' ? 60 : 15)) {
      if (X.path && X.task?.t === 'move') {
        m.r = X.path;
        idle(X);
      }
      return;
    }
    if (!lag) m.wt = 0;
    if (X.task?.t === 'move') return;
    if (m.r?.length && los(X.x, X.z, ...m.r[0])) {
      const p = m.r,
        [x, z] = p[p.length - 1].map(Math.floor);
      m.r = null;
      leave(X);
      X.task = { t: 'move' };
      X.path = p;
      X.reach = true;
      X.goal = [[x, z, x, z], 0, false];
    } else if (!X.task || X.task.t === 'fol') march();
    return;
  }
  if (m.s === 'fight') {
    /* pertempuran di tempat berburu tidak dikejar sampai ke kota lawan */ if (
      weak() ||
      now - m.t0 > (m.kind === 'raid' ? 600 : 180) ||
      (m.kind !== 'raid' && D(X, m.x, m.z) > 25)
    ) {
      home(weak());
      return;
    }
    let l = near;
    /* lawan lain di tempat yang sama didahulukan, sesudah itu monsternya */ if (!l.length)
      l =
        m.kind === 'raid'
          ? kini.blds.filter(o => (o.foe || 0) === m.f && !o.duel && !o.pg && D(o, X.x, X.z) < 70)
          : kini.units.filter(u => m.d.includes(u.den));
    if (!l.length && m.kind === 'raid') l = kini.units.filter(u => (u.foe || 0) === m.f && !u.duel && !u.hid && D(u, X.x, X.z) < 30);
    if (l.length) {
      brawl(q, l);
      return;
    }
    if (m.kind === 'raid') {
      home();
      return;
    }
    if (m.kind === 'mine' && !b.ex.includes(m.n)) b.ex.push(m.n);
    m.s = 'loot';
    m.t0 = now;
  }
  if (m.s === 'loot') {
    const l = now - m.t0 < 16 ? kini.drops.filter(d => D(d, m.x, m.z) <= 14 && heir(X, d.type, d.x, d.z)) : [];
    if (near.length && now - m.t0 < 30) {
      m.s = 'fight';
      return;
    }
    if (l.length) {
      for (const d of l)
        if (!q.some(u => u.task?.o === d)) {
          const c = q.filter(u => u.task?.t !== 'take');
          if (c.length) fetchItem(c, d);
        }
    } else home();
  }
};
/* cnt = jumlah unit yang memenuhi f, has = jumlah bangunan jenis t yang sudah jadi milik pihak f */
const cnt = f => kini.units.filter(f).length,
  has = (t, f = 0) => kini.blds.filter(b => b.done && (b.foe || 0) === f && b.type === t).length;
nanti.has = has;

export { alive, cnt, has, lairPow, might, newBot, saveBot, siteFor, stepBots, stepFate, taken, think, won };
