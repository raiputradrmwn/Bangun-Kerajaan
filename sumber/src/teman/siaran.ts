/* Mengirim keadaan permainan antar pemain. */
import { kini, nanti } from '../inti/kini';
import { $, touchy } from '../inti/dasar';
import { B, LINE, LVL, MW, PAIR, SHOP, TW, UPS, gunOf, kindOf, nextLv, resTab } from '../data/bangunan';
import { U } from '../data/unit';
import { HERO_LV } from '../data/hero';
import { GOODS, ITEM, plusT } from '../data/item';
import { MLM, BERKAH, SULIT, TEMPA } from '../data/malam';
import { pasangRuntuh, tanda } from '../main/siang';
import { HARTA, tandaPeta } from '../main/malam';
import { perintahSekutu } from '../main/sekutu';
import { TUNE0 } from '../data/aturan';
import { BOT, NET, S, SIDES, TC, TEAMS, VNET, guest, isBot, tune } from '../inti/kerajaan';
import { LAIRS, clamp, hgt, idx, inn, siapPeta } from '../peta/peta';
import { PI } from '../gambar/model';
import { eye, scene } from '../gambar/adegan';
import { hilang } from '../gambar/pasukan';
import { drawTree } from '../gambar/panggung';
import { puff } from '../gambar/partikel';
import { buka, mid } from '../peta/jalur';
import { sfx } from '../suara/bunyi';
import { say, toast } from '../antarmuka/pesan';
import { addUnit, axeR, falling, shaking } from '../main/unit';
import { FLY, highOf, kit, thaw } from '../tempur/hp';
import { axe, breeze, butt, cdOf, crack, crust, fireball, flare, roar, squeal, stepCracks } from '../tempur/jurus';
import { bound, crewed, enlist, launch, stepShots, stepWards, ward, wild } from '../tempur/serangan';
import { leap, priceOf, zap } from '../main/hero';
import { heap } from '../main/item';
import { asleep, sob } from '../main/monster';
import { recast } from '../main/raid';
import { wrecks } from '../main/langkahUnit';
import { fullB, maxed, offSc, putSc, putar, setLv, setOcc, whyNot, workOf } from '../main/bangunan';
import { addBld, lostBag, setKind } from '../main/toko';
import { relTo, shiftB } from '../main/pindah';
import { delBld, fume, volley } from '../main/langkahBangunan';
import { order, raiseAt } from '../main/perintah';
import { garis, pasang } from '../main/tembok';
import { SEEN, miniBase } from '../antarmuka/petaMini';
import { act, lasts } from '../antarmuka/panel';
import { num, useData } from '../antarmuka/tabelData';
import { MAXP, cap, clean, fateSheet, freeCol, leaveHome, lob, lobChanged, mem, okMap, paintLobby, rowBot, view } from '../antarmuka/lobi';
import { load } from '../main/simpan';
import { WEB, leaveRoom, note, publish, quiet } from './room';

/* --- HOST --- */
/* mencatat kejadian untuk layar teman: 1 = a menyerang b, 2 = petir di a, 3 = perisai a, 4 = a meretakkan tanah di b, c, 5 = a dipanggil Tangisan Raja Goblin, 6 = Hantaman Kampak Orc dari a ke b, 7 = Kemarahan Jendral a, 8 = Bola Api dari a ke b, 9 = Gesitan a, 10 = Serudukan dari a ke b, 11 = Kulit Kuat a, 12 = a memanggil bantuan, 13 = Hawa Panas a */
const idN = e => +e.id.slice(1),
  evt = (k, a, b?, c?) => {
    if (NET.live && NET.ev.length < 140)
      NET.ev.push(k === 1 || k === 6 || k === 8 || k === 10 ? [k, idN(a), idN(b)] : k === 4 ? [4, idN(a), r2(b), r2(c)] : [k, idN(a)]);
  },
  netSay = (f, m, s) => {
    if (NET.live && NET.say.length < 30) NET.say.push([f, String(m).slice(0, 400), s]);
  };
nanti.evt = evt;
nanti.netSay = netSay;

/* menjalankan f seolah-olah pihak foe adalah pemain di layar ini. Dengan begitu perintah teman lewat fungsi yang sama persis dengan perintah pemain, termasuk semua pemeriksaannya */
const SWAP = ['gold', 'wood', 'tech', 'roster', 'team', 'col', 'name', 'out', 'end', 'bell'],
  asSide = (foe, f) => {
    const P = SIDES[foe],
      s0 = kini.sel,
      h0 = kini.hush,
      v0 = kini.voice,
      flip = () => {
        for (const l of [kini.units, kini.blds])
          for (const e of l)
            if (e.foe === foe) e.foe = 0;
            else if (!e.foe) e.foe = foe;
        for (const k of kini.mlm ? [...SWAP, ...HARTA] : SWAP) [S[k], P[k]] = [P[k], S[k]];
      };
    flip();
    NET.proxy = foe;
    kini.sel = [];
    kini.hush = false;
    kini.voice = 0;
    try {
      f();
    } catch (e) {
      console.error(e);
    } finally {
      flip();
      NET.proxy = 0;
      kini.hush = h0;
      kini.voice = v0;
      kini.sel = s0.filter(o => (o.k === 'bld' ? kini.blds.includes(o) : o.k === 'unit' ? kini.units.includes(o) : !o.dead));
    }
  };
/* tombol mode Bertahan Malam yang boleh dikirim teman. Sebagian berlaku untuk seluruh kerajaan, jadi tidak perlu ada yang dipilih */
const okM = a => {
  const [k, v = ''] = typeof a === 'string' ? a.split(':') : [''],
    pola = {
      mau: /^-?1$/,
      oto: /^$/,
      lind: /^$/,
      geser: /^[gwscb][+-]$/,
      tak: /^[012]$/,
      tb: /^$/,
      kapak: /^$/,
      tl: /^$/,
      beri2: /^[gwsc]$/,
      regu: /^[jk]$/,
      bg: /^[012]$/,
      rg: /^[a-z0-9]{2,12}[+-]$/,
      pj: /^\d{1,3}[+x-]$/,
      pjb: /^$/,
      hps: /^[a-z0-9]{2,12}\.(j|k[0-4]|\d{1,3})$/,
      jurus: /^$/,
      pos: /^\d{1,4}$/,
      dg: /^[0-3]$/,
      hb: /^[a-z]{3,9}[12]$/
    }[k];
  return !!kini.mlm && (pola ? pola.test(v) : k === 'tempa' ? hasOwn(TEMPA, v) : k === 'bk' && hasOwn(BERKAH, v));
};
const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k),
  okAct = a => {
    const e = kini.sel[0],
      b = e?.k === 'bld';
    if (!e || typeof a !== 'string') return false;
    const m = /^(t|k|r|q|f|bag|buy|beri):([a-z0-9]{1,12})$/.exec(a);
    if (!m)
      return a === 'stop' || a === 'out'
        ? !b
        : a === 'gold' || a === 'wood'
          ? !b && kini.sel.some(u => u.type === 'worker')
          : a === 'tn' || a === 'semua'
            ? !b
            : a === 'bongkar' || a === 'deret' || a === 'gerbang'
              ? b && !!e.pg && e.done
              : a === 'all'
                ? !b && !!U[e.type].hero
                : a === 'cancelb'
                  ? b && !e.done && !e.rel
                  : a === 'up'
                    ? b && !!LVL[e.type]
                    : a === 'back'
                      ? b && e.done && e.type === 'hall'
                      : a === 'cancelu'
                        ? b && e.up != null
                        : a === 'cancelr'
                          ? b && !!e.res
                          : a === 'fix'
                            ? e.dmg > 0
                            : a === 'fixall'
                              ? b
                              : false;
    const [, k, v] = m;
    return k === 't'
      ? b && e.done && hasOwn(U, v) && (U[v].from === e.type || (!!U[v].hero && !U[v].mlm && e.type === 'altar'))
      : k === 'k'
        ? b && hasOwn(e.type === 'tower' ? TW : e.type === 'multi' ? MW : {}, v)
        : k === 'buy'
          ? b && e.kind === 'shop' && GOODS.includes(v)
          : k === 'r'
            ? b && !!SHOP[e.type]?.includes(v)
            : k === 'q'
              ? b && !!e.q[v]
              : k === 'f'
                ? !b && /^[01]$/.test(v)
                : k === 'bag' || k === 'beri'
                  ? !b && (k === 'bag' ? /^\d$/ : /^\dx\d{1,8}$/).test(v)
                  : !b && hasOwn(U, v);
  };
/* sasaran perintah: nomor unit, bangunan, atau item; 'm' + nomor tambang; 't' + nomor pohon */
const refOf = e => (!e || e.k === 'dum' ? 0 : e.k === 'mine' ? 'm' + e.n : e.k === 'tree' ? 't' + e.n : idN(e)),
  refTo = r => {
    if (typeof r === 'number')
      return r > 0 ? [kini.units, kini.blds, kini.drops].reduce((a, l) => a || l.find(o => idN(o) === r), null) || null : null;
    const n = +String(r).slice(1),
      o = String(r)[0] === 'm' ? kini.mines[n] : kini.trees[n];
    return o && !o.dead ? o : null;
  };
nanti.refOf = refOf;

/* c = [nomor, jenis, unit terpilih, a, b]: 'o' = klik kanan ke a di titik b, 'a' = tombol panel a, 'p' = membangun a di petak b, 'w' = tembok dari petak a[0], a[1] ke a[2], a[3] */
const runCmd = (f, c) => {
  /* aliansi: dijalankan apa adanya, karena asSide menukar nomor aliansinya */
  const a = c[1] === 'a' && typeof c[3] === 'string' && kini.mlm && /^(aj[stxk]?):?(\d{0,3})$/.exec(c[3]);
  if (a) {
    if (SIDES[f] && !SIDES[f].out) perintahSekutu(f, a[1], loc(+a[2]));
    return;
  }
  if (c[1] === 'td') {
    if (kini.mlm && Array.isArray(c[4]) && c[4].length === 2 && c[4].every(Number.isFinite))
      tanda(f, String(c[3]), ...(c[4].map(v => clamp(v, 0, kini.N - 0.01)) as [number, number]));
    return;
  }
  asSide(f, () => {
    const [, k, ids, a, b] = c;
    /* menaruh Pos Jaga atau tempat kumpul pasukan */ if (k === 'pj') {
      if (Array.isArray(b) && b.length === 2 && b.every(Number.isFinite)) nanti.taruhPasukan(0, a, b[0], b[1]);
      return;
    }
    if (!Array.isArray(ids)) return;
    const own = new Set(ids.slice(0, 260)),
      is = o => !o.foe && own.has(idN(o));
    kini.sel = [...kini.units.filter(u => is(u) && !u.ship && !bound(u)), ...kini.blds.filter(is)];
    if (k === 'a' && okM(a)) {
      act(a);
      return;
    }
    if (!kini.sel.length) return;
    /* angka ketiga = arah hadap bangunan */ const p =
        Array.isArray(b) && (b.length === 2 || b.length === 3) && b.every(Number.isFinite)
          ? b.slice(0, 2).map(v => clamp(v, 0, kini.N - 0.01))
          : null,
      hd = (p && b[2]) || 0;
    if (k === 'o' && p) order(refTo(a), p);
    else if (k === 'a' && okAct(a)) act(a);
    else if (k === 'v' && p) {
      const e = kini.sel[0];
      if (e.k === 'bld') relTo(e, ...(p.map(Math.floor) as [number, number]), b.length === 3 ? hd : undefined);
    } else if (k === 'w' && Array.isArray(a) && a.length === 4 && a.every(v => Number.isInteger(v) && v >= 0 && v < kini.N)) {
      const ws = kini.sel.filter(u => u.k === 'unit' && u.type === 'worker');
      if (ws.length) pasang(ws, garis([a[0], a[1]], [a[2], a[3]]));
    } else if (k === 'p' && p && a === 'lahan' && kini.mlm)
      nanti.bukaLahan(
        kini.sel.filter(u => u.k === 'unit' && u.type === 'worker'),
        ...p
      );
    else if (k === 'p' && p && hasOwn(B, a) && a !== 'wall') {
      const ws = kini.sel.filter(u => u.k === 'unit' && u.type === 'worker'),
        [i, j] = p.map(Math.floor);
      if (!ws.length) return;
      if (maxed(a)) toast(fullB(a));
      else {
        const w = whyNot(a, i, j);
        w ? toast(w) : raiseAt(ws, a, i, j, hd);
      }
    }
  });
};
/* lab = angka pihak di kiriman: 1 = monster, selain itu titik mulainya + 2, juga untuk host. r2 = dibulatkan */
const lab = f => (f === 1 ? 1 : f || kini.SLOT + 2),
  r2 = (v, n = 100) => Math.round(v * n) / n,
  TY = Object.keys(U),
  TB = Object.keys(B),
  /* item +1 sampai +3 di belakang item dasarnya */ TI = [0, 1, 2, 3].flatMap(n => Object.keys(ITEM).map(t => plusT(t, n))),
  TYN = new Map(TY.map((t, i) => [t, i]));
const taskN = k =>
  !k
    ? 0
    : k.t === 'gold'
      ? ['g', k.mine.n, k.st]
      : k.t === 'wood'
        ? k.tree
          ? ['w', k.tree.n, k.st]
          : 0
        : k.t === 'build'
          ? ['b', idN(k.b), k.st]
          : k.t === 'fix'
            ? ['f', idN(k.b), k.st]
            : k.t === 'atk'
              ? k.e.k === 'dum'
                ? ['m']
                : ['a', idN(k.e)]
              : k.t === 'take'
                ? ['t', idN(k.o)]
                : k.t === 'board'
                  ? ['s', idN(k.s)]
                  : k.t === 'fol'
                    ? ['l']
                    : k.t === 'run'
                      ? ['e', k.job?.t || '']
                      : k.t === 'tani'
                        ? ['n', idN(k.b), k.st]
                        : k.t === 'sembunyi'
                          ? ['h', idN(k.b), k.st]
                          : ['m'];
const recU = u => [
  0,
  idN(u),
  TYN.get(u.type),
  lab(u.foe),
  u.lv,
  Math.round(u.xp),
  u.free,
  u.bag.length ? u.bag.map(t => TI.indexOf(t)) : 0,
  u.lead ? (u.lead.dead ? -1 - TYN.get(u.lead.type) : idN(u.lead)) : 0,
  u.ship ? idN(u.ship) : 0,
  taskN(u.task),
  /* batu bara dikirim sebagai angka minus */ u.carry.k === 'coal' ? -u.carry.n : u.carry.n * 2 + (u.carry.k === 'wood' ? 1 : 0),
  u.camp ? 'c' + idN(u.camp) : u.raid != null ? -2 - lab(u.raid) : (u.den ?? -1),
  u.fury || u.agile || u.hard ? -1 : u.wk || 0,
  /* sedang memancarkan Hawa Panas */ u.hwt > 0 ? 1 : 0,
  /* Serang otomatis dimatikan */ u.tn ? 1 : 0,
  /* mode Bertahan Malam: tugas pekerja, diperintah langsung, tugas pasukan, boss, jurus besar, Penjaga */
  ...(kini.mlm ? [[u.pr || 0, u.pin || 0, u.tg || 0, u.bos || 0, r2(u.jb || 0, 1), u.jg || 0, u.ps || 0]] : [])
];
const recB = (b, me) => [
  1,
  idN(b),
  TB.indexOf(b.type),
  lab(b.foe),
  b.i,
  b.j,
  /* 200 ke atas = sedang dipindahkan */ b.done ? 100 : (b.rel ? 200 : 0) + Math.floor(b.prog * 99),
  r2(b.dmg, 1),
  b.lv,
  b.up == null ? -1 : r2(S.time - b.up, 2),
  b.res ? [b.res.k, r2(S.time - b.res.t, 2)] : 0,
  b.kind || 0,
  me && b.q.length ? [b.q.map(q => TYN.get(q.type)), r2(S.time - b.q[0].t, 2)] : 0,
  me && b.rally ? (b.rally.e ? [refOf(b.rally.e)] : [r2(b.rally.x, 10), r2(b.rally.z, 10)]) : 0,
  me && b.gq?.length ? [b.gq.map(t => PAIR.indexOf(t)), r2(S.time - b.gt, 2)] : 0,
  /* tingkat menara, dan arah hadapnya */ ...(b.tl > 1 || b.rot ? [b.tl || 0, b.rot || 0] : [])
];
const recS = (f, P) => [
  2,
  lab(f),
  P.l ? 0 : Math.floor(P.gold),
  P.l ? 0 : Math.floor(P.wood),
  Object.keys(LINE).map(k => P.tech[k]),
  Object.entries<any>(P.roster).map(([t, r]) => {
    const l = lostBag(t, f);
    return [TYN.get(t), r.lv, Math.round(r.xp || 0), ...(l.length || r.pl ? [l.map(i => TI.indexOf(i))] : []), ...(r.pl ? [r.pl] : [])];
  }),
  P.team,
  P.col,
  P.name,
  P.out ? 1 : 0,
  Math.round(P.end || 0),
  P.off ? 1 : 0,
  P.l ? 0 : Math.round(P.rt || 0),
  P.gift ? 1 : 0,
  P.l ? 0 : P.rv || 0,
  ...(kini.mlm ? [HARTA.map(k => (P.l && k !== 'kl' ? 0 : (P[k] ?? 0)))] : [])
];
/* keadaan mode Bertahan Malam untuk layar teman. Pihak ditulis dengan nomor lab, dan antrean wave cukup jumlahnya */
const recM = m => {
  const L = o => Object.entries<any>(o || {}).map(([f, v]) => [lab(+f), v]),
    q: Record<string, number> = {};
  for (const a of m.q || []) q[a[2]] = (q[a[2]] || 0) + 1;
  return [
    6,
    m.n,
    m.f,
    r2(m.t, 1),
    m.sd,
    m.x,
    m.xs ?? 0,
    m.menang,
    m.usai || 0,
    m.hero,
    L(m.A),
    L(q),
    m.peti,
    m.tw.map(a => [...a.slice(0, 5), lab(a[5] || 0)]),
    L(m.pd),
    m.kl,
    (m.aj || []).map(a => [lab(a[0]), lab(a[1]), r2(a[2], 1), a[3]]),
    (m.jr || []).map(lab),
    m.sl || 2,
    m.mg || 0,
    m.rn || [],
    (m.td || []).map(a => [lab(a[0]), ...a.slice(1)])
  ];
};
/* keadaan cepat satu unit dalam 12 byte: nomor, letak, arah, tanda, dan HP yang hilang */
/* SK = langkah letak tiap petak. Di peta yang lebih lebar dari 409 petak langkahnya lebih kasar, supaya tetap muat dalam dua byte */
const SK = () => Math.min(160, Math.floor(65535 / kini.N));
const b64 = a => btoa(String.fromCharCode(...a)),
  stateU = u => {
    const n = idN(u),
      x = Math.round(clamp(u.x, 0, kini.N) * SK()),
      z = Math.round(clamp(u.z, 0, kini.N) * SK()),
      d = Math.min(16777215, Math.round(u.dmg * 10)),
      f = Math.round(((((u.face / (2 * PI)) % 1) + 1) % 1) * 255);
    return b64([
      (n >> 16) & 255,
      (n >> 8) & 255,
      n & 255,
      x >> 8,
      x & 255,
      z >> 8,
      z & 255,
      f,
      (u.path ? 1 : 0) | (u.hid ? 2 : 0) | (u.slT > 0 ? 4 : 0) | (u.task?.on ? 8 : 0) | (u.mt > 0 ? 16 : 0),
      d >> 16,
      (d >> 8) & 255,
      d & 255
    ]);
  };
/* kiriman satu detak, dibagi ke beberapa pesan di bawah batas 4 KB. put gagal kalau jatah detak ini habis; sisanya ikut detak berikutnya */
const LIM = 3650,
  MSGS = 6,
  bundle = () => {
    const out = [];
    let c = null,
      n = 0;
    return {
      out,
      put(k, v, z = JSON.stringify(v).length + 1) {
        if (!c || n + z > LIM) {
          if (out.length >= MSGS) return false;
          c = { t: r2(S.time) };
          n = 24;
          out.push(c);
        }
        if (k === 'u') c.u = (c.u || '') + v;
        else (c[k] ??= ((n += 6), [])).push(v);
        n += z;
        return true;
      }
    };
  };
const hostTick = () => {
  const rm = NET.room;
  if (!rm) return;
  const on = new Map();
  for (const p of rm.peers()) {
    const g = p.presence?.g;
    if (p.sameTab || !g || !/^[a-z0-9]{6}$/.test(g.id)) continue;
    if (g.v !== VNET) {
      if (!NET.tua.has(g.id)) {
        NET.tua.add(g.id);
        const m = `${clean(g.n) || 'Temanmu'} memakai versi game yang berbeda. Muat ulang halaman di kedua perangkat, lalu coba lagi.`;
        if (NET.live) toast(m, 8);
        else {
          NET.beda = m;
          paintLobby();
        }
      }
      continue;
    }
    const o = on.get(g.id);
    if (!o || p.updatedAt > o.updatedAt) on.set(g.id, p);
  }
  if (!NET.live) {
    let ch = false;
    const L = lob.rows;
    for (const [id, p] of on) {
      if (NET.ban.has(id)) continue;
      let r = L.find(r => r.id === id);
      if (!r) {
        if (L.length >= cap()) continue;
        let n = clean(p.presence.g.n) || 'Teman';
        for (let i = 2; L.some(o => !o.l && o.name === n); i++) n = clean(p.presence.g.n, 12) + ' ' + i;
        r = { l: 0, id, name: n, col: freeCol(), team: 0, w: 0 };
        /* pemain di atas, bot di bawah */ const k = L.findIndex(o => o.l);
        k < 0 ? L.push(r) : L.splice(k, 0, r);
        ch = true;
      }
      r.miss = 0;
      const w = p.presence.w;
      if (Array.isArray(w) && w[2] > r.w) {
        r.w = w[2] | 0;
        if (TC[w[0]] && !L.some(o => o !== r && o.col === w[0])) r.col = w[0] | 0;
        if (w[1] >= 0 && w[1] <= TEAMS) r.team = w[1] | 0;
        ch = true;
      }
    }
    for (let i = L.length; i-- > 1;)
      if (!L[i].l && !on.has(L[i].id) && (L[i].miss = (L[i].miss || 0) + 1) > 20) {
        L.splice(i, 1);
        ch = true;
      }
    if (ch) lobChanged();
    return;
  }
  /* teman yang tabnya dimuat ulang tanpa ingatan dikenali dari namanya */
  for (const [id, p] of on)
    if (!kini.bots.some(b => b.id === id)) {
      const n = clean(p.presence.g.n),
        b = kini.bots.find(b => b.human && b.name === n && !on.has(b.id));
      if (b) {
        b.id = id;
        publish();
      }
    }
  let any = false;
  const acks = [];
  for (const b of kini.bots) {
    if (!b.human) continue;
    const p = on.get(b.id);
    b.miss = p ? 0 : (b.miss || 0) + 1;
    b.off = !p && b.miss > 20;
    if (!p) continue;
    any = true;
    const q = p.presence.q;
    let l = NET.last.get(p.peer) || 0;
    if (Array.isArray(q))
      for (const c of q.slice(0, 24)) {
        if (!Array.isArray(c) || !(c[0] > l)) continue;
        l = c[0];
        runCmd(b.foe, c);
      }
    NET.last.set(p.peer, l);
    acks.push([b.foe, l]);
    const f = p.presence.f | 0;
    if (f > (NET.full.get(p.peer) || 0)) {
      NET.full.set(p.peer, f);
      NET.sent.clear();
      NET.st.clear();
    }
  }
  if (!any || !rm.connected()) {
    NET.sent.clear();
    NET.st.clear();
    NET.ev.length = NET.say.length = 0;
    return;
  }
  const { sent, st } = NET,
    { out, put } = bundle(),
    offer = (k, r) => {
      const s = JSON.stringify(r);
      if (sent.get(k) === s) return true;
      if (!put('r', r, s.length + 1)) return false;
      sent.set(k, s);
      return true;
    };
  NET.k++;
  /* tiap detak sebagian kecil dianggap belum terkirim, jadi pesan yang hilang tertutup sendiri dalam delapan detik */
  let n = Math.ceil(sent.size / 40);
  for (const k of sent.keys()) {
    if (n-- <= 0) break;
    sent.delete(k);
    st.delete(k);
  }
  for (const a of acks) put('a', a);
  for (const m of NET.say) put('z', m);
  for (const f in SIDES) offer('s' + f, recS(+f, SIDES[f]));
  if (kini.mlm) offer('mlm', recM(kini.mlm));
  const now = new Set();
  for (const l of [kini.units, kini.blds, kini.drops]) for (const e of l) now.add(idN(e));
  for (const i of NET.ids) if (!now.has(i)) put('d', i);
  NET.ids = now;
  for (const e of NET.ev) put('x', e);
  NET.ev.length = NET.say.length = 0;
  const state = u => {
    if (u.ship) return true;
    const s = stateU(u);
    if (st.get(u.id) === s) return true;
    if (!put('u', s, 16)) return false;
    st.set(u.id, s);
    return true;
  };
  /* synk = monster yang tertidur dan keadaan terakhirnya sudah terkirim: dilewati sampai bangun lagi. full = jatah detak ini habis */
  /* NET.at = unit tempat detak sebelumnya kehabisan jatah, supaya yang di akhir daftar tidak terus terlewat */
  let full = false;
  const UN = kini.units.length,
    A0 = (NET.at || 0) % (UN || 1);
  NET.at = 0;
  for (let i = 0; i < UN; i++) {
    const u = kini.units[(A0 + i) % UN];
    if (sent.has(u.id) && !(u.synk && asleep(u)) && !state(u)) {
      full = true;
      NET.at = (A0 + i) % UN;
      break;
    }
  }
  let ok = true;
  for (const b of kini.blds) if (ok) ok = offer(b.id, recB(b, !isBot(b.foe)));
  for (const u of kini.units)
    if (ok) {
      const nw = !sent.has(u.id),
        z = asleep(u);
      if (z && u.synk && !nw) continue;
      ok = offer(u.id, recU(u));
      if (ok && nw) ok = state(u);
      u.synk = z && ok && !full;
    }
  for (const m of kini.mines) if (ok) ok = offer('m' + m.n, [3, m.n, m.gold]);
  for (const o of kini.drops) if (ok) ok = offer(o.id, [5, idN(o), TI.indexOf(o.type), r2(o.x), r2(o.z), Math.round(o.t0)]);
  if (ok)
    for (const t of kini.trees)
      if (t.cut || t.dead) {
        if (!offer('t' + t.n, [4, t.n, t.cut, t.dead ? 1 : 0, r2(t.dir || 0, 10)])) break;
      }
  /* daftar semua yang masih ada, tiap tiga detik: [nomor awal, nomor akhir, isinya] */
  if (NET.k % 15 === 0) {
    const A = ([...now] as number[]).sort((a, b) => a - b);
    for (let i = 0; i < A.length; i += 800) {
      const c = A.slice(i, i + 800),
        v = [i ? c[0] : 0, i + 800 < A.length ? A[i + 800] - 1 : kini.uid, b64(c.flatMap(n => [(n >> 16) & 255, (n >> 8) & 255, n & 255]))];
      quiet(rm.emit('s', { t: r2(S.time), l: v }));
    }
  }
  for (const m of out) quiet(rm.emit('s', m));
};

/* --- LAYAR TEMAN --- EN = semua unit, bangunan, dan item menurut nomornya. loc = angka pihak kiriman menjadi angka di layar ini */
const EN = new Map(),
  loc = f => (f === kini.SLOT + 2 ? 0 : f),
  list = v => (Array.isArray(v) ? v : []);
nanti.EN = EN;

const cmdOut = (k, a, b?, s = kini.sel) => {
  const c = [
    ++NET.seq,
    k,
    s
      .filter(o => o.k === 'unit' || o.k === 'bld')
      .slice(0, 250)
      .map(idN),
    a,
    b ? b.map(v => r2(v)) : 0
  ];
  if (JSON.stringify([...NET.q, c]).length > 3200) {
    toast('Sambungan sedang lambat, perintah terakhir belum terkirim.');
    return;
  }
  NET.q.push(c);
  pushMe();
};
nanti.cmdOut = cmdOut;

const pushMe = () => {
  NET.dirty = false;
  quiet(NET.room?.presence({ g: { id: NET.pid, n: NET.name, v: VNET }, w: NET.want, f: NET.fr, q: NET.q }));
};
const guestTick = () => {
  const rm = NET.room;
  if (!rm) return;
  const P = rm.peers(),
    t = performance.now();
  let h = P.find(p => p.peer === NET.host && p.presence?.h);
  if (!h && (h = P.find(p => !p.sameTab && p.presence?.h))) {
    NET.host = h.peer;
    NET.fr++;
    NET.dirty = true;
  }
  if (NET.dirty) pushMe();
  if (!h) {
    if (rm.shut || t - NET.seen > (NET.on ? (WEB ? 45000 : 25000) : 8000)) hostGone();
    return;
  }
  NET.seen = t;
  if (h.presence.h.v !== VNET && !NET.on) {
    leaveRoom();
    view('room');
    note('Versi game temanmu berbeda dengan punyamu. Muat ulang halaman di kedua perangkat, lalu coba lagi.');
    return;
  }
  if (NET.going) return;
  const R = list(h.presence.h.R)
      .slice(0, MAXP)
      .filter(r => Array.isArray(r) && (r[0] === 0 || BOT[r[0]]) && TC[r[3]] && r[4] >= 0 && r[4] <= TEAMS)
      .map(([l, id, name, col, team, w, slot]) => ({
        l,
        id: String(id).slice(0, 8),
        name: clean(name, 20),
        col,
        team: team | 0,
        w: w | 0,
        slot: slot | 0
      })),
    me = R.find(r => r.id === NET.pid),
    g = h.presence.h.g;
  if (!NET.hn && R[0]?.id === 'host') NET.hn = R[0].name;
  if (NET.on) {
    return;
  }
  if (!me) {
    if (NET.listed || t - NET.t0 > 6000) {
      const m = g
        ? 'Permainan di room itu sudah berjalan, jadi belum bisa diikuti.'
        : NET.listed
          ? `${NET.hn} mengeluarkanmu dari room.`
          : 'Room itu sudah penuh.';
      leaveRoom();
      view('room');
      note(m);
    } else NET.t0 ??= t;
    return;
  }
  {
    const M = h.presence.h.M ?? 'besar';
    if (!okMap(M)) {
      leaveRoom();
      view('room');
      note('Peta di room itu belum ada di halamanmu. Muat ulang halaman ini, lalu coba lagi.');
      return;
    }
    lob.map = M;
    lob.pb = siapPeta(M, +h.presence.h.b || 0);
    lob.mlm = h.presence.h.m ? 1 : 0;
    lob.sl = SULIT[h.presence.h.m] ? +h.presence.h.m : 2;
  }
  NET.listed = true;
  /* pilihan sendiri yang belum sampai ke host tetap ditampilkan */ if (NET.want && NET.want[2] > me.w) [me.col, me.team] = NET.want;
  lob.rows = R;
  paintLobby();
  if (g) {
    NET.going = true;
    $('l-p').textContent = 'Menyiapkan peta...';
    setTimeout(() => enterGame(R, me), 60);
  }
};
const enterGame = (R, me) => {
  if (!guest()) return;
  Object.assign(tune, TUNE0);
  useData();
  leaveHome();
  load(null, {
    map: lob.map,
    pb: lob.pb || 0,
    empty: 1,
    slot: me.slot,
    bots: R.filter(r => r !== me).map(r => rowBot(r, r.slot)),
    me: [me.team, me.col, me.name],
    mode: lob.mlm ? 'malam' : '',
    sl: lob.sl
  });
  kini.sel = [];
  EN.clear();
  mem.set('code', NET.code);
  mem.set('mypid', NET.pid);
  Object.assign(NET, { on: true, going: false, born: performance.now(), heard: performance.now(), dirty: true });
  NET.fr++;
  toast(
    `Kamu di titik mulai ${kini.SLOT + 1}. ${touchy ? 'Ketuk pekerja, lalu ketuk' : 'Klik pekerja, lalu klik kanan'} tambang atau pohon.`,
    8
  );
};
const hostGone = () => {
  const was = NET.on,
    hn = NET.hn || 'temanmu';
  if (!was) {
    leaveRoom();
    view('room');
    note(`Room ${hn} sudah ditutup.`);
    return;
  }
  NET.room && quiet(NET.room.leave());
  NET.room = null;
  for (const d of document.querySelectorAll<HTMLDialogElement>('dialog[open]')) d.close();
  $('e-h').textContent = 'Room ditutup';
  $('e-p').textContent =
    `Permainan berhenti karena ${hn} keluar. Kamu bertahan ${lasts(S.time)}. Kalau room-nya dibuka lagi, kamu bisa masuk lagi dari Main dengan teman.`;
  $('e-stay').hidden = true;
  $('end').showModal();
};
/* menghapus e dari layar. show = dengan efeknya */
const killE = (e, show?) => {
  if (!e || e.dead) return;
  EN.delete(idN(e));
  e.dead = true;
  kini.sel = kini.sel.filter(o => o !== e);
  if (kini.hover === e) kini.hover = null;
  if (e.k === 'bld') {
    if (show) {
      sfx('raze', e.x, e.z);
      puff(e.x, 0.6, e.z, 'dust', 34, 2.4, 0.22, 4);
      puff(e.x, 1.2, e.z, 'chip', 24, 2.2, 0.12);
    }
    delBld(e);
    return;
  }
  if (e.k === 'item') {
    scene.remove(e.m);
    kini.drops = kini.drops.filter(o => o !== e);
    return;
  }
  kini.units = kini.units.filter(o => o !== e);
  if (show && !e.hid) sfx(U[e.type].mach ? 'slam' : 'die', e.x, e.z);
  if (show && U[e.type].air && !e.off) {
    wrecks.push({ m: e.m, x: e.x, z: e.z, y: e.alt || FLY, v: 0, f: e.face, b: U[e.type].crash });
    return;
  }
  hilang(e.m);
  if (show && !e.hid) {
    puff(e.x, 0.6, e.z, 'dust', 12, 1.2, 0.12, 3);
    if (U[e.type].hero) {
      puff(e.x, 1, e.z, 'gold', 18, 1.6, 0.08, 2);
      say(e.x, highOf(e) + 1, e.z, 'Gugur', '#ffb199');
    }
  }
};
/* memasang yang ditunjuk satu unit: hero yang diikuti, kapal yang ditumpangi, dan pekerjaannya. lo = ada yang belum datang, dicoba lagi nanti */
const bindU = u => {
  let lo = false;
  const ref = n => {
      const e = EN.get(n);
      if (!e) lo = true;
      return e || null;
    },
    [ld, sh, k, cp] = u.rw,
    was = u.task?.st;
  u.lead = !ld ? null : ld < 0 ? { dead: true, type: TY[-1 - ld] } : ref(ld);
  u.ship = sh ? ref(sh) : null;
  /* kampnya bisa datang belakangan */ u.camp = cp ? ref(cp) || {} : null;
  if (u.ship) u.hid = true;
  const st = typeof k?.[2] === 'string' ? k[2] : '';
  let t = null;
  if (Array.isArray(k)) {
    const q = k[0];
    if (q === 'g' && kini.mines[k[1]]) t = { t: 'gold', mine: kini.mines[k[1]], st };
    else if (q === 'w' && kini.trees[k[1]]) t = { t: 'wood', tree: kini.trees[k[1]], st };
    else if (q === 'l') t = { t: 'fol' };
    else if (q === 'e') t = { t: 'run', job: /^(gold|wood|build|fix)$/.test(k[1]) ? { t: k[1] } : null };
    else if (/^[bfatsnh]$/.test(q)) {
      const e = ref(k[1]);
      if (e)
        t =
          q === 'b'
            ? { t: 'build', b: e, st }
            : q === 'n' || q === 'h'
              ? { t: q === 'n' ? 'tani' : 'sembunyi', b: e, st }
              : q === 'f'
                ? { t: 'fix', b: e, st }
                : q === 'a'
                  ? { t: 'atk', e, on: !!u.on }
                  : q === 't'
                    ? { t: 'take', o: e }
                    : { t: 'board', s: e };
    }
    t ??= { t: 'move' };
  }
  u.task = t;
  if (st !== was) u.t = 0;
  u.lo = lo;
};
/* level hero tertinggi di mode yang sedang dimainkan */
const LVM = () => (kini.mlm ? MLM.level : HERO_LV);
const RECV = [
  /* unit */ ([, n, ty, f0, lv, xp, fr, bag, ld, sh, k, ca, den, wk, hw, tn, mm]) => {
    const t = TY[ty],
      f = loc(f0);
    if (!t || (f !== 1 && !SIDES[f])) return;
    let u = EN.get(n);
    if (u && u.type !== t) {
      if (!crewed(u) || !crewed({ type: t })) return;
      recast(u, t, clamp(lv | 0, 1, LVM()));
    }
    const nw = !u;
    if (nw) {
      u = addUnit(t, -9, -9);
      u.id = 'u' + n;
      if (f) enlist(u, f);
      u.hid = true;
      if (U[t].air) u.alt = FLY;
      EN.set(n, u);
      if (!f && !U[t].hero && performance.now() - NET.born > 5000) sfx('ready');
    }
    if (!nw && lv > u.lv && U[t].hero) {
      say(u.x, highOf(u) + 1.9, u.z, 'Level ' + (lv | 0), '#ffe07a');
      puff(u.x, 1, u.z, 'gold', 20, 1.8, 0.09, 4);
    }
    const c = ca < 0 ? { k: 'coal', n: -ca } : { k: ca & 1 ? 'wood' : 'gold', n: ca >> 1 };
    if (!nw && !f && u.carry.n && !c.n && u.task?.st === 'ret') sfx(u.carry.k === 'gold' ? 'coin' : 'log', u.x, u.z);
    if (!nw && !f && u.carry.n && !c.n && u.task?.st === 'ret')
      say(u.x, 2.6, u.z, '+' + u.carry.n, u.carry.k === 'gold' ? '#ffe07a' : '#ffd9a6');
    Object.assign(u, {
      lv: clamp(lv | 0, 1, LVM()),
      xp: +xp || 0,
      free: fr | 0,
      bag: list(bag)
        .map(i => TI[i])
        .filter(Boolean),
      carry: c,
      den: LAIRS[den] ? den : null,
      raid: den < -1 ? loc(-2 - den) : undefined,
      wk: wk > 0 && (wk <= 1 || kini.mlm) ? wk : 0,
      fury: wk === -1 && !!U[t].raH,
      agile: wk === -1 && !!U[t].swH,
      hard: wk === -1 && !!U[t].hdH,
      hwt: hw === 1 && U[t].hwH ? 1 : 0,
      tn: tn === 1,
      rw: [+ld || 0, +sh || 0, k, typeof den === 'string' ? +den.slice(1) || 0 : 0]
    });
    if (kini.mlm && Array.isArray(mm)) [u.pr, u.pin, u.tg, u.bos, u.jb, u.jg, u.ps] = mm;
    bindU(u);
  },
  /* bangunan */ ([, n, ty, f0, i, j, pr, dm, lv, up, res, kind, q, ra, gq, tl, hd]) => {
    const t = TB[ty],
      f = loc(f0);
    if (!t || (!SIDES[f] && f !== 1) || !inn(i, j) || !inn(i + B[t].s - 1, j + B[t].s - 1)) return;
    const rl = pr >= 200;
    if (rl) pr -= 200;
    let b = EN.get(n);
    const nw = !b;
    if (nw) {
      b = addBld(t, i | 0, j | 0, pr >= 100 ? 1 : pr / 99);
      b.id = 'b' + n;
      if (f) enlist(b, f);
      EN.set(n, b);
    } else if (b.type !== t) return;
    if (b.i !== (i | 0) || b.j !== (j | 0)) shiftB(b, i | 0, j | 0);
    if (rl) {
      b.rel = 1;
      if (b.done) {
        b.done = false;
        b.prog = 0;
        if (!b.sc) putSc(b);
      }
    }
    if (!b.done) {
      b.prog = Math.min(1, pr / 99);
      if (pr >= 100) {
        b.prog = 1;
        b.done = true;
        offSc(b);
        sfx('built', b.x, b.z);
        puff(b.x, 0.4, b.z, 'dust', 24, 1.8, 0.2, 3);
        say(b.x, b.h + 0.4, b.z, B[t].n + (b.rel ? ' selesai dipindahkan' : ' selesai'), '#ffffff');
        b.rel = 0;
      }
    }
    dm = +dm || 0;
    if (!nw && dm - b.dmg > 0.9) {
      say(b.x + (Math.random() - 0.5) * 0.5, highOf(b) + 0.8, b.z, '-' + num(Math.round(dm - b.dmg)), '#ffb199');
      b.shake = 0.35;
      b.lastT = S.time;
    }
    b.dmg = dm;
    if (lv > 0 && lv !== b.lv && LVL[t]?.[lv]) {
      setLv(b, lv);
      if (!nw) {
        sfx('built', b.x, b.z);
        puff(b.x, 0.6, b.z, 'dust', 30, 2, 0.2, 3);
        puff(b.x, 3, b.z, 'gold', 14, 2, 0.1, 4);
        say(b.x, b.h + 0.6, b.z, 'Level ' + b.lv, '#ffe07a');
      }
    }
    const T = S.time;
    if (up >= 0 && nextLv(b)) {
      if (b.up == null && !b.sc) putSc(b);
      b.up = Math.max(0, T - up);
    } else if (b.up != null) {
      b.up = null;
      offSc(b);
    }
    const K = resTab(t),
      V = k => typeof k === 'string' && hasOwn(K, k) && kindOf(k),
      w = Array.isArray(res) && hasOwn(K, res[0]);
    if (w) {
      if (!b.res && V(res[0])) putSc(b);
      b.res = { k: res[0], t: Math.max(0, T - res[1]) };
    } else if (b.res) {
      if (V(b.res.k)) offSc(b);
      b.res = null;
    }
    if (!b.kind && V(kind)) setKind(b, kind);
    putar(b, hd);
    if (tl > 1 && b.tl !== tl) {
      b.tl = tl;
      b.m.scale.setScalar(1 + 0.06 * (tl - 1));
    }
    b.gq = Array.isArray(gq)
      ? list(gq[0])
          .slice(0, PAIR.length)
          .map(i => PAIR[i])
          .filter(Boolean)
      : [];
    b.gt = b.gq.length ? Math.max(0, T - gq[1]) : 0;
    b.q = Array.isArray(q)
      ? list(q[0])
          .slice(0, 5)
          .map((y, i) => ({ type: TY[y], t: i ? 0 : Math.max(0, T - q[1]) }))
          .filter(o => o.type)
      : [];
    const r = Array.isArray(ra) ? (ra.length > 1 ? { x: +ra[0], z: +ra[1] } : refTo(ra[0])) : null;
    b.rally = r ? (r.k ? { e: r } : r) : null;
  },
  /* kerajaan */ ([, f0, g, w, te, ro, tm, , nm, out, end, off, rt, gf, rv, hm]) => {
    const P = SIDES[loc(f0)];
    if (!P) return;
    if (kini.mlm && Array.isArray(hm)) HARTA.forEach((k, i) => (P[k] = hm[i]));
    P.berkah ||= {};
    P.pilih ||= null;
    if (kini.mlm && P === S) tandaPeta();
    Object.assign(P, {
      rt: +rt || 0,
      rv: rv | 0,
      gift: !!gf,
      gold: +g || 0,
      wood: +w || 0,
      team: tm | 0,
      name: clean(nm, 20),
      end: +end || 0,
      off: !!off
    });
    Object.keys(LINE).forEach((k, i) => {
      P.tech[k] = UPS[k][te?.[i]] ? te[i] : 0;
    });
    P.roster = Object.fromEntries(
      list(ro)
        .filter(r => U[TY[r?.[0]]]?.hero)
        .map(([t, lv, xp, bag, pl]) => [
          TY[t],
          {
            pl: Array.isArray(pl) ? pl.map(v => clamp(v | 0, 0, 2)) : undefined,
            lv: clamp(lv | 0, 1, LVM()),
            xp: +xp || 0,
            bag: list(bag)
              .map(i => TI[i])
              .filter(Boolean)
          }
        ])
    );
    const baru = !!out && !P.out;
    P.out = !!out;
    if (kini.mlm && baru && P === S) nanti.hasilMalam(false);
    fateSheet();
  },
  /* tambang */ ([, n, g]) => {
    const m = kini.mines[n];
    if (!m) return;
    g = +g || 0;
    if (m.gold > 0 && g <= 0) {
      setOcc(m, null);
      kini.sel = kini.sel.filter(e => e !== m);
      miniBase();
    }
    m.gold = g;
  },
  /* pohon */ ([, n, cut, dead, dir]) => {
    const t = kini.trees[n],
      old = performance.now() - NET.born < 5000;
    if (!t || t.dead) return;
    if (!old && cut > t.cut && Math.abs(t.x - eye.x) < SEEN) {
      t.shake = 0.35;
      t.dir = +dir || 0;
      shaking.add(t);
    }
    t.cut = +cut || 0;
    if (!dead) return;
    t.dead = true;
    t.dir = +dir || 0;
    t.fall = old ? 9 : 0;
    kini.occ[idx(t.i, t.j)] = null;
    buka(t.i, t.j);
    kini.sel = kini.sel.filter(e => e !== t);
    miniBase(t.i, t.j);
    if (old) drawTree(t);
    else {
      falling.add(t);
      puff(t.x, 1.2, t.z, 'leaf', 10, 1.2, 0.1, 3);
    }
  },
  /* item */ ([, n, ty, x, z, t0]) => {
    const t = TI[ty];
    if (!t) return;
    let o = EN.get(n);
    if (!o) {
      o = heap(t);
      o.id = 'i' + n;
      EN.set(n, o);
    } else if (o.k !== 'item') return;
    o.t0 = Number.isFinite(t0) ? t0 : S.time;
    o.x = +x || 0;
    o.z = +z || 0;
    o.m.position.set(o.x, Math.max(-0.25, hgt(o.x, o.z)), o.z);
  },
  /* mode Bertahan Malam */ ([, n, f, t, sd, x, xs, mn, us, hero, A, q, peti, tw, pd, kl, aj, jr, sl, mg, rn, td]) => {
    const m = kini.mlm;
    if (!m) return;
    const O = l => Object.fromEntries(list(l).map(([a, v]) => [loc(a), v])),
      dulu = m.menang;
    Object.assign(m, {
      n: n | 0,
      f: f === 'm' ? 'm' : 's',
      t: +t || 0,
      sd: +sd || 0,
      x: x | 0,
      xs: xs | 0,
      menang: mn | 0,
      usai: us ? 1 : 0,
      hero: String(hero),
      A: list(A).length ? O(A) : null,
      q: list(q).flatMap(([a, c]) => Array.from({ length: Math.min(99, c | 0) }, () => [0, '', loc(a)])),
      peti: list(peti),
      tw: list(tw)
        .filter(a => U[a?.[0]] && LAIRS[a[3]])
        .map(a => [...a.slice(0, 5), loc(a[5])]),
      pd: O(pd),
      kl: kl | 0,
      aj: list(aj).map(a => [loc(a[0]), loc(a[1]), +a[2] || 0, a[3] ? 1 : 0]),
      jr: list(jr).map(loc),
      sl: clamp(sl | 0, 1, 3) || 2,
      mg: mg | 0,
      rn: list(rn).filter(a => U[a?.[0]]),
      td: list(td).map(a => [loc(a[0]), String(a[1]), +a[2] || 0, +a[3] || 0, +a[4] || 0])
    });
    pasangRuntuh();
    kini.jenisMalam = m.f === 'm' ? nanti.rencana(0).k : '';
    tandaPeta();
    /* menang karena semua lawan tumbang hanya untuk yang masih berdiri */
    if (m.menang && !dulu && !S.out && (m.menang === 1 || m.jr.includes(0))) nanti.hasilMalam(true);
  }
];
/* pemutar gerakan di layar teman. Letak pasukan diputar sedikit di belakang kiriman host, jadi kiriman yang telat tidak membuatnya patah-patah. v = [waktu datang, telatnya terhadap kiriman sebelumnya] selama sepuluh detik terakhir, c = selisih jam di sini dengan jam host yang sedang diputar, t = jam host yang sedang diputar, T = jam kiriman terbaru. Makin tersendat sambungannya, makin panjang cadangannya, paling lama .9 detik */
const PL = { v: [], c: 0, t: null, T: 0 },
  clockIn = T => {
    const n = performance.now() / 1000;
    if (T < PL.T - 5 || T > PL.T + 5) {
      PL.v = [];
      PL.t = null;
      PL.T = 0;
    }
    if (T <= PL.T) return;
    if (PL.T) PL.v.push([n, n - PL.T, n - T]);
    PL.T = T;
    while (PL.v.length > 50 || (PL.v.length && PL.v[0][0] < n - 10)) PL.v.shift();
    const l = PL.v.map(v => v[1]).sort((a, b) => a - b),
      /* hanya kiriman terakhir, supaya cepat pulih kalau host sempat berhenti */ m = l.length
        ? Math.min(...PL.v.slice(-8).map(v => v[2]))
        : n - T;
    PL.c =
      l.length < 4 ? Math.max(n - T + 0.26, l[l.length - 1] || 0) : clamp(l[Math.floor((l.length - 1) * 0.96)] + 0.02, m + 0.22, m + 0.9);
  };
const playOn = dt => {
  const P = performance.now() / 1000 - PL.c;
  if (PL.t == null || Math.abs(P - PL.t - dt) > 1.2) {
    PL.t = P;
    return;
  }
  PL.t += dt + clamp(P - PL.t - dt, -0.3 * dt, 0.3 * dt);
};
/* sq = letak u menurut jam host: [jam, x, z, sedang berjalan, arah]. Yang baru bergerak lagi mulai dari letaknya sekarang */
const track = (u, T, x, z, m, f) => {
  const q = u.sq || (u.sq = []),
    l = q[q.length - 1];
  if (l && T < l[0]) return;
  if (l && T === l[0]) q.pop();
  else {
    const p = l && PL.t != null && l[0] > PL.t ? [l[1], l[2]] : [u.x, u.z],
      far = Math.abs(x - p[0]) + Math.abs(z - p[1]) > 8;
    if (!l || T - l[0] > 0.45 || far) q.push([T - (far ? 0.01 : 0.2), ...p, m, f]);
  }
  q.push([T, x, z, m, f]);
  if (q.length > 16) q.shift();
};
const glide = (u, dt) => {
  const q = u.sq,
    P = PL.t;
  while (q.length > 1 && q[1][0] <= P) q.shift();
  const [a, b] = q;
  let x = a[1],
    z = a[2];
  if (b && P > a[0]) {
    const s = b[0] - a[0],
      k = (P - a[0]) / s;
    u.vx = (b[1] - x) / s;
    u.vz = (b[2] - z) / s;
    x += (b[1] - x) * k;
    z += (b[2] - z) * k;
  } /* kirimannya belum datang: teruskan sebentar ke arah yang sama */ else if (
    !b &&
    a[3] &&
    P > a[0] &&
    Math.abs(u.vx || 0) + Math.abs(u.vz || 0) < 12
  ) {
    const k = Math.min(P - a[0], 0.2);
    x += (u.vx || 0) * k;
    z += (u.vz || 0) * k;
  }
  const dx = x - u.x,
    dz = z - u.z,
    v = Math.abs(dx) + Math.abs(dz) > 8 ? 1 : 1 - Math.exp(-dt * 20);
  u.x += dx * v;
  u.z += dz * v;
  const g = b && P > a[0] ? b : a;
  u.mvg = !!g[3];
  u.face = g[4];
};
/* satu pesan dari host */
const netTake = d => {
  if (!NET.on || !d || typeof d !== 'object') return;
  NET.heard = performance.now();
  const T = +d.t || 0;
  if (!T) return;
  clockIn(T);
  S.time = Math.abs(S.time - T) > 0.6 ? T : S.time + (T - S.time) * 0.15;
  const safe = (l, f) => {
    for (const v of list(l))
      try {
        f(v);
      } catch (e) {
        console.error(e);
      }
  };
  safe(d.a, ([f, n]) => {
    if (f === kini.SLOT + 2) {
      const l = NET.q.length;
      NET.q = NET.q.filter(c => c[0] > n);
      if (NET.q.length !== l) NET.dirty = true;
    }
  });
  safe(d.r, r => RECV[r[0]]?.(r));
  if (typeof d.u === 'string') {
    const s = atob(d.u),
      g = i => s.charCodeAt(i);
    for (let i = 0; i + 11 < s.length; i += 12) {
      const u = EN.get((g(i) << 16) | (g(i + 1) << 8) | g(i + 2));
      if (!u || u.k !== 'unit') continue;
      const x = ((g(i + 3) << 8) | g(i + 4)) / SK(),
        z = ((g(i + 5) << 8) | g(i + 6)) / SK(),
        fl = g(i + 8),
        dm = ((g(i + 9) << 16) | (g(i + 10) << 8) | g(i + 11)) / 10,
        nw = u.tx == null,
        q = dm - u.dmg;
      if (!nw && !(fl & 2) && Math.abs(u.x - eye.x) < SEEN)
        if (q > 0.45) {
          say(u.x + (Math.random() - 0.5) * 0.5, highOf(u) + 0.8, u.z, '-' + num(r2(q, 1)), '#ffb199');
          u.shake = 0.35;
        } else if (q < -0.95 && !wild(u)) say(u.x, highOf(u) + 0.9, u.z, '+' + num(r2(-q, 1)), '#b8f58a');
      const fc = (g(i + 7) / 255) * 2 * PI;
      if (nw) u.face = fc;
      Object.assign(u, {
        tx: x,
        tz: z,
        dmg: dm,
        on: !!(fl & 8),
        hid: !!(fl & 2) || !!u.ship,
        slT: fl & 4 ? 0.35 : 0,
        sl: TW.frost.sl,
        mt: fl & 16 ? 0.5 : 0
      });
      if (u.task?.t === 'atk') u.task.on = u.on;
      if (nw) {
        u.x = x;
        u.z = z;
        u.m.rotation.y = u.face;
      }
      track(u, T, x, z, !!(fl & 1), fc);
    }
  }
  safe(d.d, n => killE(EN.get(n), true));
  safe(d.z, ([f, m, s]) => {
    if (f === kini.SLOT + 2) toast(String(m).slice(0, 400), clamp(+s || 3, 1, 12));
  });
  safe(d.x, ([k, n, m, z]) => {
    const a = EN.get(n),
      b = EN.get(m);
    if (!a || (a.tx == null && a.k === 'unit') || Math.abs(a.x - eye.x) > SEEN || Math.abs(a.z - eye.z) > SEEN) return;
    if (k === 2) zap(a);
    else if (k === 5) sob(a);
    else if (k === 7) roar(a);
    else if (k === 9) breeze(a);
    else if (k === 11) crust(a);
    else if (k === 12) {
      if (U[a.type]?.clT) squeal(a);
    } else if (k === 13) {
      if (U[a.type]?.hwH) flare(a);
    } else if (k === 10) {
      if (b && U[a.type]?.rmS) butt(a, b);
    } else if (k === 8) {
      if (b && U[a.type]?.baS) fireball(a, b);
    } else if (k === 6) {
      if (b && a.k === 'unit') axe(a, b);
    } else if (k === 4) {
      if (U[a.type]?.crH && Number.isFinite(m) && Number.isFinite(z)) crack(a, m, z);
    } else if (k === 3) {
      const K = a.k === 'unit' && kit(a);
      if (K?.t === 'healer') ward(a, K);
    } else if (k === 1 && b) {
      if (a.k === 'bld') {
        if (!gunOf(a)) return;
        a.aim = b;
        a.kick = 1;
        volley(a, b, 0);
      } else {
        const w = U[a.type];
        a.sw = 1;
        a.cd = cdOf(a);
        if (w.shot) launch(a, b, 0, false);
        else {
          leap(a, b);
          sfx(w.area ? 'slam' : 'hit', b.x, b.z);
          puff(b.x, highOf(b), b.z, 'chip', 3, 1, 0.05);
          if (w.area) puff(b.x, 0.3, b.z, 'dust', Math.round(w.area * 9), 2.4, 0.17, 4);
        }
      }
    }
  });
  if (Array.isArray(d.l)) {
    const [lo, hi, s] = d.l,
      a = atob(String(s)),
      on = new Set();
    for (let i = 0; i + 2 < a.length; i += 3) on.add((a.charCodeAt(i) << 16) | (a.charCodeAt(i + 1) << 8) | a.charCodeAt(i + 2));
    for (const [n, e] of [...EN]) if (n >= lo && n <= hi && !on.has(n)) killE(e);
    let miss = 0;
    for (const n of on) if (!EN.has(n)) miss++;
    /* masih banyak yang belum sampai: minta dikirim ulang */ if (miss > on.size * 0.1 && performance.now() - NET.born > 9000) {
      NET.born = performance.now();
      NET.fr++;
      NET.dirty = true;
    }
  }
};
nanti.netTake = netTake;

/* menggerakkan layar teman di antara dua kiriman */
const puppet = dt => {
  if (!(dt > 0)) return;
  S.time += dt;
  playOn(dt);
  for (const u of kini.units) {
    if (u.lo) bindU(u);
    if (u.ship) {
      u.x = u.ship.x;
      u.z = u.ship.z;
      u.hid = true;
      continue;
    }
    if (u.sq?.length) glide(u, dt);
    u.path = u.mvg ? [[u.tx, u.tz]] : null;
    if (u.mvg) u.w += dt;
    u.cd = Math.max(-1, u.cd - dt);
    u.sw = Math.max(0, u.sw - dt * 2.2);
    thaw(u, dt);
    const st = u.task?.st;
    if ((st === 'chop' || st === 'work') && !u.off) {
      u.t += dt * (st === 'work' ? 1.4 : axeR(u));
      if (u.t >= 1) {
        u.t = u.ax = 0;
        sfx(st === 'chop' ? 'chop' : 'ham', u.x, u.z);
        puff(u.x + Math.sin(u.face) * 0.6, 0.5, u.z + Math.cos(u.face) * 0.6, st === 'chop' ? 'chip' : 'dust', 3, 0.8, 0.07, 3);
      }
    }
  }
  for (const b of kini.blds) {
    const [x, z] = mid(b);
    b.m.position.y = b.done ? 0 : -(1 - b.prog) * b.h * (b.pg ? 0.84 : 1.15);
    if (!b.done) continue;
    if (b.up != null) b.up = Math.min(nextLv(b)?.time || 1, b.up + dt);
    if (b.res) b.res.t = Math.min(workOf(b)?.time || 1, b.res.t + dt);
    if (b.gq?.length) b.gt += dt;
    if (b.q[0]) b.q[0].t = Math.min(priceOf(b.q[0].type, b.foe).time, b.q[0].t + dt);
    fume(b, x, z, dt);
  }
  stepShots(dt);
  stepCracks(dt);
  stepWards(dt);
  nanti.scenery(dt);
};

export { EN, PL, asSide, cmdOut, evt, guestTick, hostTick, netSay, netTake, okAct, puppet, recB, recS, recU, refOf, runCmd };
