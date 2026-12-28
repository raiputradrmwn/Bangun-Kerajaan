/* Menyimpan dan memuat permainan. */
import { kini, nanti } from '../inti/kini';
import { touchy } from '../inti/dasar';
import { LINE, LVL, PAIR, kindOf, nextLv, resTab } from '../data/bangunan';
import { U } from '../data/unit';
import { ITEM } from '../data/item';
import { LINEUP, MAIN_GOLD, START, TUNE0 } from '../data/aturan';
import { S, SIDES, TC, tune } from '../inti/kerajaan';
import { CREW, DUMMIES, HALL, LAIRS, MAPS, MINES, idx, petaBaru } from '../peta/peta';
import { tutup } from '../peta/jalur';
import { GEO, mesh } from '../gambar/model';
import { ZOOM, eye, scene } from '../gambar/adegan';
import { hilang } from '../gambar/pasukan';
import { drawTree, setMap } from '../gambar/panggung';
import { nearTree, turn } from './sumberdaya';
import { floats, toast } from '../antarmuka/pesan';
import { addUnit, build, falling, fix, gold, idle, jobOf, lahan, shaking, tani, wood } from './unit';
import { FLY, hpOf, maxHp } from '../tempur/hp';
import { axN, ballN, crN, cracks, dropCrack, hwN, ramN } from '../tempur/jurus';
import { addDum, enlist, wards, wild } from '../tempur/serangan';
import { heroes, zaps } from './hero';
import { lay, sift } from './item';
import { board, enter } from './kapal';
import { tie } from './ikut';
import { again, hatch, settled, spot } from './monster';
import { crashes, wrecks } from './langkahUnit';
import { putSc, putar, setLv, setOcc } from './bangunan';
import { addBld, setKind } from './toko';
import { cancelPlace } from './perintah';
import { baru, isiPihak, isiTambang, mulaiMalam, simpanPihak, ulangMalam } from './malam';
import { MLM } from '../data/malam';
import { newBot, saveBot } from '../bot/bot';
import { miniBase } from '../antarmuka/petaMini';
import { ui } from '../antarmuka/panel';
import { diff, useData } from '../antarmuka/tabelData';

/* ===== SIMPAN / MUAT ===== */
/* isi tambang di versi simpanan lama; selisihnya ditambahkan saat dimuat. v1 juga memakai pohon 50 kayu */
const OLD = { 1: [5000, 8000], 2: [50000, 50000] };
/* sebelum v4 populasi maksimum bawaan 60; sebelum v5 pohon bawaan 100 kayu. Sejak v5 hanya angka yang diubah pemain yang disimpan */
/* mg = isi tambang di simpanan sudah memakai 32.000 dan 20.000. Sebelumnya 80.000 dan 50.000, jadi sisanya diperkecil dengan perbandingan yang sama (0,4) */
const upgrade = s => {
  const v = s?.v,
    less = l => l.map(g => Math.ceil(g * 0.4));
  if (v === 5) return s.mg ? s : { ...s, mg: 1, mi: less(s.mi) };
  if (!(v >= 1 && v < 5)) return null;
  const o = OLD[v],
    t = { ...s.tune };
  if ((v === 1 && t.treeWood === 50) || t.treeWood === 100) t.treeWood = TUNE0.treeWood;
  if (v < 4 && t.maxPop === 60) t.maxPop = TUNE0.maxPop;
  return { ...s, v: 5, tune: t, mg: 1, mi: o ? s.mi.map((g, i) => Math.max(0, g + MINES[i][2] - o[i])) : less(s.mi) };
};
const save = () => {
  /* Penjaga malam tidak disimpan: dipanggil lagi saat dimuat */ const us = kini.units.filter(u => !u.duel && !u.jg),
    bs = kini.blds.filter(b => !b.duel),
    /* nomor urut unit dan bangunan. Dicatat dulu, karena mencarinya satu per satu di daftar seribu unit membuat permainan tersendat tiap kali menyimpan */
    urut = l => {
      const m = new Map(l.map((o, i) => [o, i]));
      return o => m.get(o) ?? -1;
    },
    nu = urut(us),
    nb = urut(bs);
  return {
    v: 5,
    pk: 3,
    mg: 1,
    bots: kini.bots.map(saveBot),
    me: [S.team, S.col, S.name],
    out: S.out ? 1 : 0,
    end: S.end || 0,
    fate: S.fate || 0,
    map: kini.MAPK,
    mv: MAPS[kini.MAPK].ver || 1,
    /* benih susunan petanya, 0 = susunan asli */ bnh: MAPS[kini.MAPK].pb || 0,
    slot: kini.SLOT,
    gold: S.gold,
    wood: S.wood,
    time: S.time,
    kills: S.kills,
    hunt: S.hunt,
    rt: [S.rt || 0, S.rv || 0],
    /* rv berisi jumlah wave raid, bukan level Balai seperti di simpanan lama */ wv: 1,
    gf: S.gift ? 1 : 0,
    ml: kini.lairs.map((l, i) => (!l.on ? l.t : kini.units.some(u => u.den === i) ? 0 : again(i))),
    tech: Object.keys(LINE).map(k => S.tech[k]),
    roster: Object.entries<any>(S.roster).map(([t, r]) => [t, r.lv, r.xp, [...(r.bag || [])], r.pl || 0]),
    it: kini.drops.map(o => [o.type, o.x, o.z, Math.round(S.time - o.t0), ...(o.tar ? [1] : [])]),
    data: diff(),
    tune: Object.fromEntries(Object.entries(tune).filter(([k, v]) => v !== TUNE0[k])),
    eye: [eye.tx, eye.tz, eye.td, eye.tyaw],
    ez: 1,
    tr: kini.trees.filter(t => t.cut || t.dead).map(t => [t.n, t.cut, t.dead ? 1 : 0]),
    mi: kini.mines.map(m => m.gold),
    b: bs.map(b => [
      b.type,
      b.i,
      b.j,
      b.prog,
      b.q.map(q => [q.type, q.t]),
      b.rally ? (b.rally.e ? [b.rally.e.k, b.rally.e.n] : ['p', b.rally.x, b.rally.z]) : 0,
      b.dmg,
      b.lv,
      b.up,
      b.res ? [b.res.k, b.res.t] : 0,
      b.kind || 0,
      b.foe || 0,
      b.gq?.length ? [b.gq, b.gt] : 0,
      b.rel && !b.done ? 1 : 0,
      b.tl || 0,
      b.rot || 0
    ]),
    u: us.map(u => [
      u.type,
      u.x,
      u.z,
      u.carry.k,
      u.carry.n,
      (function kj(k) {
        return !k
          ? 0
          : k.t === 'gold'
            ? ['g', k.mine.n]
            : k.t === 'wood'
              ? k.lh
                ? ['l', k.lh.x, k.lh.z, k.lh.r]
                : ['w', k.tree.n]
              : k.t === 'tani'
                ? ['t', nb(k.b)]
                : k.t === 'build'
                  ? ['b', nb(k.b), kj(k.back)]
                  : k.t === 'fix'
                    ? /* yang ketiga = kegiatan yang dilanjutkan sesudahnya */ k.b.k === 'unit'
                      ? ['m', nu(k.b), kj(k.back)]
                      : ['r', nb(k.b), kj(k.back), k.all ? 1 : 0]
                    : k.t === 'board'
                      ? ['s', nu(k.s)]
                      : 0;
      })(u.type === 'folk' || u.task?.t === 'sembunyi' ? u.was : jobOf(u)),
      u.dmg,
      nu(u.ship),
      U[u.type].hero || u.bag.length || u.foe || u.type === 'folk'
        ? [
            u.lv,
            u.xp,
            u.free,
            [...u.bag],
            u.foe || 0,
            u.den ?? -1,
            u.raid ?? -1,
            /* -1 = skill yang berlaku sampai kalah sudah aktif: Kemarahan Jendral, Gesitan, atau Kulit Kuat. -2 dan -3 = sudah memanggil (cld), dengan atau tanpa Kulit Kuat */ u.cld
              ? u.hard
                ? -2
                : -3
              : u.fury || u.agile || u.hard
                ? -1
                : u.wk || 0,
            /* sisa waktu Hawa Panas */ u.hwt > 0 ? u.hwt : 0
          ]
        : 0,
      u.lead ? (u.lead.dead ? u.lead.type : nu(u.lead)) : -1,
      /* penjaga: nomor kampnya dan tempat jaganya */ u.camp ? [nb(u.camp), ...u.hm] : 0,
      /* tidak menyerang sebelum diperintah */ u.tn ? 1 : 0,
      /* mode Bertahan Malam: tugas pekerja, diperintah langsung, tugas pasukan, boss, jurus besar */ kini.mlm
        ? [u.pr || 0, u.pin || 0, u.tg || 0, u.bos || 0, u.jb || 0, u.ps || 0]
        : 0
    ]),
    ...(kini.mlm ? { mlm: { ...kini.mlm, rg: undefined, pk: undefined }, ph: simpanPihak(S), pb: kini.bots.map(simpanPihak) } : {})
  };
};
nanti.save = save;

/* s = simpanan. Tanpa s berarti permainan baru di peta m ({map, slot, bots, me}), atau mengulang di peta yang sekarang. me = [aliansi, warna, nama] pemain, empty = tanpa kota, pekerja, dan monster. Simpanan sebelum ada pilihan peta berasal dari peta uji coba. renew = susunan bot atau teman b tanpa harta dan heronya */
const renew = b => [b[0], b[1], null, null, null, null, 0, 0, null, ...b.slice(9, 13)],
  load = (s, m?) => {
    turn(0); /* isi petanya sudah berubah sejak disimpan: mulai dari awal di titik yang sama, angka yang diubah pemain tetap dipakai */
    if (s?.v === 5 && MAPS[s.map] && (s.mv || 1) !== (MAPS[s.map].ver || 1)) {
      Object.assign(tune, TUNE0, s.tune);
      useData(s.data);
      load(null, {
        map: s.map,
        slot: s.slot,
        bots: s.bots?.map(renew),
        me: s.me,
        mode: s.mlm ? 'malam' : '',
        hero: s.mlm?.hero,
        sl: s.mlm?.sl,
        mg: s.mlm?.mg,
        sd: s.mlm?.mg ? s.mlm.sd : undefined
      });
      toast('Peta ini sudah diperbarui, jadi permainannya dimulai dari awal.', 8);
      return;
    }
    const o =
        s?.v >= 1 && s.v <= 5
          ? { map: s.map, slot: s.slot, bots: s.bots, me: s.me, pb: +s.bnh || 0 }
          : m || {
              map: kini.MAPK,
              slot: kini.SLOT,
              bots: kini.bots.map(b => renew(saveBot(b))),
              me: [S.team, S.col, S.name],
              mode: kini.mlm ? 'malam' : '',
              hero: kini.mlm?.hero,
              sl: kini.mlm?.sl,
              mg: kini.mlm?.mg,
              sd: kini.mlm?.mg ? kini.mlm.sd : undefined
            },
      [tm, hue, nm] = o.me || [],
      rs = (o.bots || []).filter(([i]) => i !== (o.slot || 0) && MAPS[o.map]?.spawns[i]);
    setMap(
      MAPS[o.map] ? o.map : 'uji',
      o.slot || 0,
      rs.map(b => b[0]),
      /* permainan baru: isi petanya disusun ulang. Tantangan mingguan memakai nomor minggunya supaya sama untuk semua orang */ (o as any)
        .pb ??
        ((o as any).mg || petaBaru(MAPS[o.map] ? o.map : 'uji'))
    );
    for (const b of kini.bots) delete SIDES[b.foe];
    kini.mlm = s?.mlm ? { sl: 2, mg: 0, td: [], ...s.mlm } : !s && (o as any).mode === 'malam' ? baru(o) : null;
    ulangMalam();
    kini.bots = rs.map(newBot);
    if (kini.mlm) {
      /* permainan baru: semua kerajaan mulai tanpa aliansi */ if (!s) for (const b of kini.bots) b.team = 0;
      isiPihak(S, s?.ph);
      kini.bots.forEach((b, i) => isiPihak(b, s?.pb?.[i]));
    }
    /* simpanan lama: hitungan wave raid mulai dari awal */ if (s && !s.wv) for (const b of kini.bots) b.rv = 0;
    s = upgrade(s);
    kini.arena = null;
    cancelPlace();
    kini.sel = [];
    for (const u of kini.units) hilang(u.m);
    for (const b of kini.blds) {
      hilang(b.m);
      if (b.sc) scene.remove(b.sc);
    }
    for (const m of [...kini.mines, ...kini.dums, ...kini.shots, ...wrecks, ...zaps, ...wards, ...kini.drops]) hilang(m.m);
    wrecks.length = crashes.length = zaps.length = wards.length = 0;
    while (cracks.length) dropCrack(0);
    kini.dums = [];
    kini.shots = [];
    kini.drops = [];
    kini.hover = null;
    kini.units = [];
    kini.blds = [];
    kini.occ.fill(null);
    kini.pagar = false;
    tutup();
    falling.clear();
    shaking.clear();
    floats.length = 0;
    Object.assign(S, {
      team: (!s && kini.mlm ? 0 : tm) || 0,
      col: TC[hue] ? hue : 0,
      name: nm || 'Kamu',
      out: !!s?.out,
      end: s?.end || 0,
      fate: s?.fate || 0,
      bell: -99,
      gold: s ? Math.floor(s.gold) : START.gold,
      wood: s ? s.wood : START.wood,
      kills: s?.kills || 0,
      hunt: s?.hunt || 0,
      tech: Object.fromEntries(Object.keys(LINE).map((k, i) => [k, s?.tech?.[i] || 0])),
      roster: {},
      time: s ? s.time : 0,
      /* simpanan lama belum punya jadwal raid: hitungannya mulai saat dimuat, dari wave pertama */ rt: s?.rt?.[0] || 0,
      rv: s?.wv ? s.rt?.[1] || 0 : 0,
      gift: !!s?.gf,
      rw: false,
      pause: false
    });
    kini.fq = 1;
    kini.raidN = {};
    kini.prey = {};
    if (s) {
      Object.assign(tune, TUNE0, s.tune);
      useData(s.data);
    }
    /* keep = item yang boleh dibawa; sisanya (simpanan sebelum ada kelas item) diletakkan di tanah. Tas di roster hanya berlaku selama heronya gugur */
    const over = [],
      keep = (t, lv, bag, x, z) => {
        const [a, b] = sift(t, lv, bag);
        for (const i of b) over.push([i, x, z]);
        return a;
      };
    for (const [t, lv, xp, bag, pl] of s?.roster || [])
      S.roster[t] = {
        lv,
        xp,
        pl: pl || undefined,
        bag: s.u.some(a => a[0] === t && a[8] && a[8][2] !== 2) ? [] : keep(t, lv, bag, HALL[0] + 2, HALL[1] + 5)
      };
    if (s) {
      [eye.tx, eye.tz, eye.td, eye.tyaw] = s.eye;
      /* simpanan lama memakai pandangan yang lebih dekat */ if (!s.ez) eye.td = Math.max(eye.td, ZOOM());
    } else Object.assign(eye, { tx: HALL[0] - 1, tz: HALL[1] + 2.5, td: ZOOM(), tyaw: 0.55 });
    Object.assign(eye, { x: eye.tx, z: eye.tz, d: eye.td, yaw: eye.tyaw });
    for (const t of kini.trees) Object.assign(t, { cut: 0, dead: false, fall: 0, shake: 0, dir: 0 });
    if (s) for (const [n, q, d] of s.tr) if (kini.trees[n]) Object.assign(kini.trees[n], { cut: q, dead: !!d, fall: d ? 9 : 0 });
    for (const t of kini.trees) {
      if (!t.dead) kini.occ[idx(t.i, t.j)] = t;
      drawTree(t);
    }
    kini.mines = MINES.map(([i, j, g], n) => {
      const [kind, isi] = kini.mlm ? isiTambang(MINES, n, MAIN_GOLD) : ['gold', g],
        m = {
          k: 'mine',
          id: 'm' + n,
          n,
          i,
          j,
          s: 4,
          h: 2.4,
          kind,
          gold: s ? s.mi[n] : isi,
          q: [],
          in: null,
          m: mesh(GEO[kind === 'coal' ? 'mineC' : 'mine'])
        };
      m.m.position.set(i + 2, 0, j + 2);
      m.m.rotation.y = 0.65;
      m.m.scale.setScalar(1.06);
      scene.add(m.m);
      if (m.gold > 0) setOcc(m, m);
      return m;
    });
    if (s) {
      for (const b of s.b) {
        const o = addBld(b[0], b[1], b[2], b[3]);
        if (b[13] && !o.done) o.rel = 1;
        if (b[14]) o.tl = b[14];
        if (b[15]) putar(o, b[15]);
        o.dmg = b[6] || 0;
        if (b[7] > 1 && LVL[b[0]]?.[b[7]]) setLv(o, b[7]);
        if (b[8] != null && nextLv(o)) {
          o.up = b[8];
          putSc(o);
        }
        if (b[9] && resTab(o.type)[b[9][0]]) {
          o.res = { k: b[9][0], t: b[9][1] };
          if (kindOf(b[9][0])) putSc(o);
        }
        if (kindOf(b[10]) && resTab(o.type)[b[10]]) setKind(o, b[10]);
        if (b[11]) enlist(o, b[11]);
        if (b[12]) {
          o.gq = b[12][0].filter(t => PAIR.includes(t));
          o.gt = +b[12][1] || 0;
        }
        o.q = b[4].map(([type, t]) => ({ type, t }));
        const r = b[5];
        if (r) o.rally = r[0] === 'p' ? { x: r[1], z: r[2] } : { e: (r[0] === 'mine' ? kini.mines : kini.trees)[r[1]] };
      }
      for (const a of s.u)
        Object.assign(addUnit(a[0], a[1], a[2]), {
          carry: { k: a[3], n: a[4] },
          dmg: a[6] || 0,
          alt: U[a[0]].air ? FLY : 0,
          ...(a[8] ? { lv: a[8][0], xp: a[8][1], free: a[8][2], bag: keep(a[0], a[8][0], a[8][3], a[1], a[2]) } : {})
        });
      s.u.forEach((a, i) => {
        const u = kini.units[i],
          k = a[5];
        if (a[8]?.[4]) enlist(u, a[8][4]);
        if (a[11]) u.tn = true;
        if (a[12]) [u.pr, u.pin, u.tg, u.bos, u.jb, u.ps] = a[12];
        if (a[10] && kini.blds[a[10][0]]?.kind === 'camp') Object.assign(u, { camp: kini.blds[a[10][0]], hm: a[10].slice(1) });
        if (a[8]?.[7] > 0) u.wk = a[8][7];
        /* angka HP item bisa berubah di versi baru */ if (u.dmg >= maxHp(u)) u.dmg = maxHp(u) - 1;
        if (wild(u)) {
          u.crk = crN(u);
          u.axk = axN(u);
          u.fbk = ballN(u);
          u.rmk = ramN(u);
          u.hwk = hwN(u);
          if (a[8]?.[8] > 0 && U[u.type].hwH && !(a[8]?.[6] >= 0)) u.hwt = a[8][8];
          if (!(a[8]?.[6] >= 0)) {
            const v = a[8]?.[7];
            if (U[u.type].hdH && (v === -1 || v === -2 || hpOf(u) <= U[u.type].hdH)) u.hard = true;
            if (U[u.type].clH && (v < -1 || hpOf(u) <= U[u.type].clH)) u.cld = true;
          }
          if (U[u.type].swH && !(a[8]?.[6] >= 0) && (a[8]?.[7] === -1 || hpOf(u) <= U[u.type].swH)) u.agile = true;
          if (U[u.type].raH && !(a[8]?.[6] >= 0) && (a[8]?.[7] === -1 || hpOf(u) <= U[u.type].raH)) u.fury = true;
          u.den = a[8]?.[5] >= 0 ? a[8][5] : null;
          if (a[8]?.[6] >= 0) {
            u.raid = a[8][6];
            u.rp = kini.mlm ? Math.max(0.75, U[u.type].mv) : Math.min(...s.u.filter(q => q[8]?.[6] === u.raid).map(q => U[q[0]].mv));
          }
        }
        if (a[9] != null && u.type !== 'worker') tie(u, typeof a[9] === 'string' ? { dead: true, type: a[9] } : kini.units[a[9]]);
        if (a[7] >= 0 && kini.units[a[7]]) {
          enter(u, kini.units[a[7]]);
          return;
        }
        if (!k) return;
        /* kegiatan yang dilanjutkan sesudahnya, dari yang paling dalam */ const dulu = q => {
          if (!q) return;
          dulu(q[2]);
          if (q[0] === 't' && kini.blds[q[1]]) tani(u, kini.blds[q[1]]);
          else if (q[0] === 'g' && kini.mines[q[1]]) gold(u, kini.mines[q[1]]);
          else if (q[0] === 'w' && kini.trees[q[1]]) wood(u, kini.trees[q[1]].dead ? nearTree(u.x, u.z) : kini.trees[q[1]]);
          else if (q[0] === 'b' && kini.blds[q[1]]) build(u, kini.blds[q[1]]);
        };
        dulu(k[2]);
        if (k[0] === 't') {
          if (kini.blds[k[1]]) tani(u, kini.blds[k[1]]);
          return;
        }
        if (k[0] === 'l') {
          lahan(u, { x: k[1], z: k[2], r: k[3] }, null);
          return;
        }
        if (k[0] === 's') {
          if (kini.units[k[1]]) board(u, kini.units[k[1]]);
          return;
        }
        if (k[0] === 'm') {
          if (kini.units[k[1]]) fix(u, kini.units[k[1]]);
          return;
        }
        if (k[0] === 'g') gold(u, kini.mines[k[1]]);
        else if (k[0] === 'w') wood(u, kini.trees[k[1]].dead ? nearTree(u.x, u.z) : kini.trees[k[1]]);
        else if (kini.blds[k[1]]) {
          (k[0] === 'r' ? fix : build)(u, kini.blds[k[1]]);
          if (k[3]) u.task.all = 1;
        }
      });
      /* Rakyat Bersatu menyimpan pekerjaannya untuk nanti */ for (const u of kini.units)
        if (u.type === 'folk') {
          u.was = u.task;
          idle(u);
        }
    } else if (!m?.empty) {
      const h = addBld('hall', ...HALL, 1);
      for (const p of CREW) addUnit('worker', ...p);
      if (kini.mlm)
        for (let i = CREW.length; i < MLM.pekerja; i++) addUnit('worker', CREW[i - CREW.length][0] + 0.4, CREW[i - CREW.length][1] + 1.2);
      for (const b of kini.bots) {
        const [x, z] = MAPS[kini.MAPK].spawns[b.slot].hall;
        enlist(addBld('hall', x, z, 1), b.foe);
        for (const [p, q] of LINEUP) enlist(addUnit('worker', x + p, z + q), b.foe);
        if (kini.mlm)
          for (const [p, q] of LINEUP.slice(0, MLM.pekerja - LINEUP.length)) enlist(addUnit('worker', x + p + 0.4, z + q + 1.2), b.foe);
      }
      if (!kini.mlm)
        toast(
          `${CREW.length} pekerja menunggu perintah. ${touchy ? 'Ketuk pekerja, lalu ketuk' : 'Klik pekerja, lalu klik kanan'} tambang atau pohon.` +
            (MAPS[kini.MAPK].spawns.length > 1 ? ` Kamu di titik mulai ${kini.SLOT + 1}.` : ''),
          8
        );
      kini.sel = kini.mlm ? [] : [h];
    }
    /* simpanan sebelum ada daftar hero terpilih */
    for (const u of heroes()) S.roster[u.type] ??= { lv: u.lv, xp: u.xp };
    if (!m?.empty) for (const d of DUMMIES) addDum(...d);
    for (const [t, x, z, a, tar] of [...(s?.it || []), ...over])
      if (ITEM[t]) {
        const o = lay(t, x, z);
        if (o && a > 0) o.t0 = S.time - a;
        if (o && tar) o.tar = true;
      }
    /* sarang monster. Simpanan sebelum ada monster: semua sarang langsung terisi, kecuali yang di dekat bangunan atau pasukan */
    nanti.pasangRuntuh(!m?.empty);
    kini.lairs = LAIRS.map(() => ({ t: m?.empty ? -1 : 0, on: false }));
    if (!m?.empty)
      LAIRS.forEach((_, i) => {
        const l = kini.units.filter(u => u.den === i);
        l.forEach((u, k) => {
          u.hm = spot(i, k, l.length);
        });
        /* simpanan sebelum aturan muncul lagi yang sekarang (pk 3): penjaga tambang yang sudah kalah tidak kembali, dan rank S serta SS+ yang sudah kalah kembali */ const q =
          s?.ml?.[i] ?? 0;
        kini.lairs[i] = { t: q && (s.pk || 0) < 3 && (q < 0 || LAIRS[i][3] != null) ? again(i) : q, on: l.length > 0 };
        /* simpanan sebelum isi sarang ditambah (pk): sarang yang tidak sedang didekati pemain diisi ulang dengan susunan baru */ const old =
          s?.ml && !s.pk && l.length && !settled(i);
        if (old) {
          for (const u of l) hilang(u.m);
          kini.units = kini.units.filter(u => u.den !== i);
        }
        if (old || (!s?.ml && !(s && settled(i)))) hatch(i);
      });
    kini.lq = 0;
    /* simpanan lama Bertahan Malam: bot masih punya Altar. Heronya tetap ada, Altarnya hilang */
    if (kini.mlm && s)
      for (const b of kini.blds.filter(b => b.type === 'altar' && !b.duel)) {
        for (const u of kini.units) if (jobOf(u)?.b === b) idle(u);
        nanti.delBld(b);
      }
    if (kini.mlm && !s && !m?.empty) mulaiMalam();
    miniBase();
    ui(true);
  };
nanti.load = load;

export { load, save };
