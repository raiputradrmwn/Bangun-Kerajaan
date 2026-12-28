/* Perintah pemain dan menaruh bangunan. */
import { kini, nanti } from '../inti/kini';
import * as T from 'three';
import { touchy } from '../inti/dasar';
import { B, HL, LVL } from '../data/bangunan';
import { U } from '../data/unit';
import { NET, S, guest, heroMax, hostile, isBot, mates, popMax, purse, tune } from '../inti/kerajaan';
import { clamp, free, idx, inn } from '../peta/peta';
import { GEO, bahanBaru, col } from '../gambar/model';
import { eye, scene } from '../gambar/adegan';
import { flat, mark, pad, puff } from '../gambar/partikel';
import { box, go, mid, tersambung } from '../peta/jalur';
import { crewCap, crewUsed, depot, nearTree, nearest, nextTree, popCap, popUsed } from './sumberdaya';
import { sfx } from '../suara/bunyi';
import { nope, pay, say, toast } from '../antarmuka/pesan';
import { FIXR, build, fix, gold, hurtBy, jobOf, leave, mends, move, toDrop, wood, works } from './unit';
import { canHit, hallLv, nameOf, titleB } from '../tempur/hp';
import { attack, away, bound, choose, rivals } from '../tempur/serangan';
import { heroSt, picked, priceOf } from './hero';
import { fetchItem } from './item';
import { boardAll, rides } from './kapal';
import { berjalan, menyerbu } from './barisan';
import { follow } from './ikut';
import { guards } from './monster';
import { folksOf, vanish } from './raid';
import {
  POS,
  arahGerbang,
  bisaPutar,
  canPlace,
  dugOut,
  fullB,
  gapMin,
  gapTo,
  halangan,
  AIR,
  arahAir,
  hallR,
  maxed,
  openR,
  penguasa,
  putar,
  whyNot,
  widens
} from './bangunan';
import { addBld } from './toko';
import { relC, relTo, relWhy } from './pindah';
import { delBld, spawn } from './langkahBangunan';
import { PJG, garis, nilaiPetak, pasang, tempatGerbang } from './tembok';

/* ===== PERINTAH ===== */
const command: (...a: any[]) => any = (us, e, x, z) => {
  const ws = us.filter(u => u.type === 'worker'),
    ot = us.filter(
      u => u.type !== 'worker'
    ); /* perintah lain membatalkan perintah ikuti, kecuali heronya ikut dalam perintah itu, atau unitnya hanya mengambil item atau naik kapal */
  /* memperbaiki tidak menghapus antrean bangunan, karena pekerjanya kembali membangun sesudahnya */ const rep =
      mends(e, us) || (e?.k === 'bld' && e.done && e.dmg > 0 && !hostile(e)),
    keep = e?.k === 'item' || (e?.k === 'unit' && !hostile(e) && !mends(e, us)),
    hit = (u, e) => {
      attack(u, e);
      u.srg = 0;
      if (u.lead) Object.assign(u.task, { home: [u.x, u.z], man: 1 });
    };
  for (const u of us) {
    const k = jobOf(u);
    if (!rep || (k?.t === 'fix' ? k.back || k : k)?.t !== 'build') u.todo = [];
    if (u.lead && !keep && !us.includes(u.lead)) u.lead = null;
  }
  if (e?.k === 'item') {
    fetchItem(us, e);
    return;
  }
  if (e?.k === 'unit' && !hostile(e) && !mends(e, us)) {
    boardAll(us, e);
    return;
  }
  if (e?.k === 'dum' || hostile(e)) {
    const at = ot.filter(u => 'dmg' in U[u.type]);
    /* yang tidak bisa mengenai musuh itu ikut maju dan menyerang musuh lain di dekatnya */ let stay = null;
    for (const u of at) {
      if (canHit(u.type, e)) {
        hit(u, e);
        continue;
      }
      const o =
        e.foe &&
        choose(
          u,
          rivals(u).filter(o => o.foe && canHit(u.type, o) && away(o, e.x, e.z) <= 9)
        );
      if (o) hit(u, o);
      else stay = u;
    }
    menyerbu(
      at.filter(u => u.task?.e === e),
      e
    );
    if (!at.length) toast(U[us[0].type].n + ' tidak bisa menyerang.');
    else if (stay)
      toast(
        nameOf(stay) +
          (U[stay.type].am ? ` hanya bisa menyerang monster udara, bukan ${nameOf(e)}.` : ' tidak bisa menyerang sasaran udara.')
      );
    return;
  }
  if (e?.k === 'mine') {
    const g = ws.length && guards(e);
    if (g) toast(`Awas, tambang ini masih dijaga ${g}. Bawa pasukan dulu.`);
    for (const u of ws) gold(u, e);
  } else if (e?.k === 'tree') {
    let f = true;
    for (const u of ws) {
      wood(u, f ? e : nearTree(e.x, e.z) || nextTree(u.x, u.z, u.foe));
      f = false;
    }
  } else if (e?.k === 'bld' && e.rel) ot.push(...ws);
  else if (e?.k === 'bld' && !e.done) {
    for (const u of ws) build(u, e);
  } else if (e?.k === 'unit' || (e?.k === 'bld' && e.dmg > 0)) {
    for (const u of ws) fix(u, e);
    if (e.k === 'unit' && U[e.type].hold)
      toast(
        'Memperbaiki Kapal Udara. Untuk menaikkan pekerja, pilih kapalnya lalu ' + (touchy ? 'ketuk' : 'klik kanan') + ' pekerjanya.',
        5
      );
  } else if (e?.k === 'bld' && ws.some(u => u.carry.n) && (e.type === 'hall' || e.type === 'mill')) {
    for (const u of ws) {
      if (!u.carry.n || (e.type === 'mill' && u.carry.k === 'gold')) {
        leave(u);
        u.task = { t: 'move' };
        go(u, box(e), 1);
        continue;
      }
      const p = u.task;
      leave(u);
      if (u.carry.k === 'gold') {
        const m =
          p?.t === 'gold'
            ? p.mine
            : nearest(
                u,
                kini.mines.filter(m => m.gold > 0)
              ) || kini.mines[0];
        u.task = { t: 'gold', mine: m, st: 'ret' };
      } else u.task = { t: 'wood', tree: p?.t === 'wood' ? p.tree : nearTree(u.x, u.z) || kini.trees[0], st: 'ret' };
      u.drop = e;
      go(u, box(e), 1);
    }
  } else ot.push(...ws);
  if (ot.length) {
    /* pasukan pemain berjalan sambil menyerang yang menghadang. Bot mengatur serangannya sendiri */
    const am = !isBot(ot[0].foe);
    let fl = 0;
    for (const u of ot)
      if (U[u.type].air) {
        const a = fl * 2.4,
          l = 1.9 * Math.sqrt(fl++),
          p = [clamp(x + Math.cos(a) * l, 1, kini.N - 1), clamp(z + Math.sin(a) * l, 1, kini.N - 1)];
        move(u, 0, 0, p);
        if (am && 'dmg' in U[u.type] && !u.tn) Object.assign(u.task, { am: 1, to: p });
      }
    berjalan(
      ot.filter(u => !U[u.type].air),
      x,
      z,
      am
    );
  }
};
nanti.command = command;

/* tombol Menambang (gold) dan Memotong pohon (wood) untuk semua pekerja yang dipilih. Yang sudah mengerjakannya tidak diganggu, dan muatan jenis lain disetor dulu.
   Tambangnya: yang terdekat di dekat Balai sendiri dan belum berisi 5 pekerja, lalu yang terdekat di dekat Balai, lalu yang terdekat dalam 40 petak tanpa penjaga dan tidak ada Balai pihak lain di dekatnya */
const pickMine = u => {
  const l = kini.mines.filter(m => m.gold > 0),
    H = kini.blds.filter(b => b.type === 'hall' && b.done && !b.foe && !b.duel),
    home = l.filter(m => H.some(h => gapTo(m, h.i, h.j, h.s) <= hallR())),
    at = m => kini.units.filter(o => works(o, 'gold') && jobOf(o).mine === m).length;
  return (
    nearest(
      u,
      home.filter(m => at(m) < 5)
    ) ||
    nearest(u, home) ||
    nearest(
      u,
      l.filter(m => Math.hypot(mid(m)[0] - u.x, mid(m)[1] - u.z) <= 40 && !guards(m) && !nanti.taken(m, 0))
    )
  );
};
const setWork = t => {
  let n = 0;
  const l = kini.sel.filter(u => u.type === 'worker' && !u.foe && !u.ship && !works(u, t));
  for (const u of l) {
    const o = t === 'gold' ? pickMine(u) : nextTree(u.x, u.z);
    if (!o) {
      n++;
      continue;
    }
    u.todo = [];
    u.lead = null;
    if (u.carry.n && u.carry.k !== t && depot(u, u.carry.k)) {
      leave(u);
      u.task = t === 'gold' ? { t, mine: o, st: 'go' } : { t, tree: o, st: 'go' };
      toDrop(u);
    } else if (t === 'gold') gold(u, o);
    else wood(u, o);
  }
  if (n)
    toast(
      t === 'gold'
        ? `Tidak ada tambang yang aman di dekat sini. ${touchy ? 'Ketuk' : 'Klik kanan'} tambang yang kamu mau.`
        : 'Tidak ada pohon di dekat sini.'
    );
  else if (l.length && !NET.proxy) sfx('go');
  nanti.tandai(l);
};
/* perintah langsung dari pemain mengganti tugas otomatisnya (mode Bertahan Malam) */
const order = (e, p) => {
  order0(e, p);
  if (!guest()) nanti.tandai(kini.sel.filter(o => o.k === 'unit' && !o.foe && !o.camp));
};
const order0 = (e, p) => {
  if (!kini.sel.length || kini.sel[0].foe || bound(kini.sel[0])) return;
  const us = kini.sel.filter(o => o.k === 'unit'),
    b = kini.sel[0];
  if (guest()) {
    if (!us.length && !(b.k === 'bld' && b.done && (b.type === 'hall' || b.type === 'rax' || b.type === 'altar'))) return;
    nanti.cmdOut('o', nanti.refOf(e), p);
  } else if (!us.length) {
    if (b.k === 'bld' && b.done && (b.type === 'hall' || b.type === 'rax' || b.type === 'altar')) {
      b.rally = e && (e.k === 'tree' || e.k === 'mine') ? { e } : { x: p[0], z: p[1] };
      toast(
        e?.k === 'mine' ? 'Unit baru langsung ke tambang.' : e?.k === 'tree' ? 'Unit baru langsung menebang.' : 'Titik kumpul dipindah.'
      );
    } else return;
  } else if (us.length === 1 && U[b.type].hold && e?.k === 'unit' && !e.foe && !U[e.type].air) {
    e.todo = [];
    boardAll([e], b);
  } else if (e?.k === 'unit' && U[e.type].hero && !e.foe && !e.duel && us.some(u => u !== e)) {
    /* pekerja tidak bisa mengikuti hero, jadi hanya berjalan ke tempatnya */ const w = us.filter(u => u.type === 'worker'),
      o = us.filter(u => u.type !== 'worker');
    if (o.some(u => u !== e)) follow(o, e);
    if (w.length) command(w, null, ...p);
  } else command(us, e?.k === 'unit' && !hostile(e) && !rides(e, us) && !mends(e, us) ? null : e, ...p);
  if (NET.proxy) return;
  const [x, z] = e && (e.k !== 'unit' || e.foe || rides(e, us) || mends(e, us)) ? mid(e) : p;
  mark.position.set(x, 0.14, z);
  mark.material.color.copy(col(e?.k === 'dum' || hostile(e) ? '#ff6a4a' : '#ffffff'));
  if (!NET.proxy) sfx(e?.k === 'dum' || hostile(e) ? 'atk' : 'go');
  mark.t = 1;
  mark.r = e && e.k !== 'unit' ? (e.s || 1) * 0.75 : 0.5;
};
/* true kalau tempatnya tidak cukup untuk d: hitungan pekerja untuk pekerja, populasi untuk pasukan dan hero */
const noRoom = (d, f) => {
  if (d.crew) {
    const c = crewCap(f),
      l = hallLv(f);
    if (crewUsed(f) < c) return false;
    toast(
      `Pekerja sudah ${c}, paling banyak untuk Balai level ${l}.${HL[l + 1] ? ` Naikkan Balai ke level ${l + 1} supaya bisa ${HL[l + 1].men}.` : ''}`,
      4
    );
    nope('crew');
    return true;
  }
  if (!d.pop || popUsed(f) + d.pop <= popCap(f)) return false;
  toast(
    popCap(f) >= popMax(f)
      ? d.hero
        ? `${d.n} butuh ${d.pop} populasi, tetapi populasi sudah maksimum.`
        : 'Populasi sudah maksimum.'
      : d.hero
        ? `${d.n} butuh ${d.pop} populasi. Bangun Rumah dulu.`
        : 'Populasi penuh. Bangun Rumah dulu.'
  );
  nope('pop');
  return true;
};
/* mengembalikan satu pekerja di Balai b: jumlah pekerjanya berkurang dan sebagian harganya kembali. Yang dipilih: yang menganggur, lalu yang tidak membawa muatan, yang membawa muatan, dan terakhir yang sedang membangun atau memperbaiki; di antara yang sama, yang terdekat dari Balai.
   Pekerja terakhir tidak bisa dikembalikan kalau emasnya tidak cukup untuk melatih lagi, supaya kerajaannya tidak buntu */
const backG = () => ({ g: Math.floor((U.worker.g * tune.backP) / 100), w: Math.floor((U.worker.w * tune.backP) / 100) }),
  crewOf = (f = 0) => kini.units.filter(u => u.type === 'worker' && (u.foe || 0) === (f || 0) && !u.duel && !u.ship && !u.dead);
nanti.crewOf = crewOf;

const sendBack = b => {
  const l = crewOf(b.foe),
    P = purse(b.foe),
    o = backG(),
    busy = u => {
      const t = u.task?.t;
      return t === 'build' || t === 'fix' ? 3 : u.carry.n ? 2 : t ? 1 : 0;
    };
  if (!l.length) {
    toast('Tidak ada pekerja untuk dikembalikan.');
    return;
  }
  if (l.length === 1 && P.gold + o.g < U.worker.g) {
    toast('Sisakan 1 pekerja. Emasmu kurang untuk melatih lagi.');
    return;
  }
  const u = l.sort((p, q) => busy(p) - busy(q) || away(b, p.x, p.z) - away(b, q.x, q.z))[0],
    [x, z] = mid(b);
  vanish(u);
  P.gold += o.g;
  P.wood += o.w;
  puff(u.x, 0.6, u.z, 'gold', 10, 1, 0.08, 3);
  say(x, b.h + 0.6, z, `+${o.g} emas`, '#ffe07a');
  sfx('coin', x, z);
};
/* semua pekerja memperbaiki sampai selesai, lalu kembali ke kegiatan terakhirnya. Dengan b: bangunan itu saja. Tanpa b: semua bangunan yang rusak, pekerjanya terbagi.
   Yang lebih jauh dari FIXR petak tidak dipanggil supaya tidak menyeberangi pulau, kecuali tidak ada yang lebih dekat: hanya satu yang terdekat. Yang sedang menuju kapal tidak diganggu */
const hurts = () => kini.blds.filter(b => b.done && b.dmg > 0 && !b.foe && !b.duel);
const mend = (b?) => {
  const l = b ? hurts().filter(o => o === b) : hurts();
  if (!l.length) return;
  const d = u => Math.min(...l.map(o => away(o, u.x, u.z))),
    c = crewOf()
      .filter(u => jobOf(u)?.t !== 'board')
      .sort((p, q) => d(p) - d(q)),
    near = c.filter(u => d(u) <= FIXR);
  if (!c.length) {
    toast(
      folksOf().length
        ? 'Pekerjamu masih melawan raid monster. Bangunan diperbaiki sendiri setelah raidnya berakhir.'
        : 'Tidak ada pekerja untuk memperbaiki.'
    );
    return;
  }
  let n = 0;
  for (const u of near.length ? near : c.slice(0, 1)) {
    const k = jobOf(u),
      f = k?.t === 'fix';
    if (f && (b ? k.b === b : l.includes(k.b))) {
      if (!b && !k.all) {
        k.all = 1;
        n++;
      }
      continue;
    }
    const o = b || hurtBy(u, 1e9);
    fix(u, o);
    if (!b || (f && k.all)) u.task.all = 1;
    n++;
  }
  toast(
    n
      ? `${n} pekerja memperbaiki ${b ? titleB(b) : l.length > 1 ? l.length + ' bangunan' : titleB(l[0])} sampai selesai, lalu kembali ke kegiatan sebelumnya.`
      : 'Semua pekerja sudah memperbaiki.',
    4
  );
};
const train = (b, t) => {
  const d = U[t],
    F = b.foe;
  if (d.hero) {
    const st = heroSt(t, F),
      n = picked(F).length;
    if (st === 'alive') {
      toast(d.n + ' masih hidup.');
      return;
    }
    if (st === 'queue') {
      toast(`${d.n} sedang ${purse(F).roster[t] ? 'dibangkitkan' : 'dipanggil'}.`);
      return;
    }
    if (!st && n >= heroMax(F)) {
      toast(`Sudah memilih ${heroMax(F)} hero, tidak bisa diganti.`);
      return;
    }
    if (!n) {
      if (!noRoom(d, F) && spawn(b, t)) toast(`${d.n} datang. Hero pertama gratis, hanya memakan ${d.pop} populasi.`, 5);
      return;
    }
  }
  if (d.lv > hallLv(F)) {
    toast(`${d.n} butuh Balai Utama level ${d.lv}.`);
    return;
  }
  if (maxed(t, F)) {
    toast(`${d.n} hanya boleh ${d.max}. Bisa dibuat lagi kalau yang lama hancur.`, 4);
    return;
  }
  if (b.q.length >= 5) {
    toast('Antrean penuh (5).');
    return;
  }
  if (noRoom(d, F)) return;
  if (pay(priceOf(t, F), F)) {
    b.q.push({ type: t, t: 0 });
    /* melatih pekerja sendiri menaikkan jumlah yang dijaga di panel, jadi yang gugur juga diganti */ const P = purse(F);
    if (kini.mlm && d.crew && P.mau) P.mau = Math.min(crewCap(F), Math.max(P.mau, crewUsed(F)));
  }
};
/* arah hadap yang terakhir dipakai, jadi bangunan berikutnya langsung menghadap ke sana juga */
let hadap = 0;
/* memutar bangunan yang sedang ditaruh seperempat putaran */
const putarTaruh = () => {
  if (!kini.place || !bisaPutar(kini.place.t) || B[kini.place.t].air) return false;
  hadap = kini.place.r = (kini.place.r + 1) & 3;
  fitPlace();
  sfx('go');
  return true;
};
nanti.putarTaruh = putarTaruh;
/* me = bangunan yang dipindahkan. Tanpa me berarti membangun yang baru */
const startPlace = (t, me = null) => {
  cancelPlace();
  if (t === 'lahan') {
    kini.place = { t, i: 0, j: 0, ok: false, me: null, a: null, L: [], K: [] };
    kini.ghost = new T.Mesh(
      new T.RingGeometry(nanti.LR - 0.25, nanti.LR, 44).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ color: col('#8ee06a'), transparent: true, opacity: 0.9, depthTest: false })
    );
    kini.ghost.renderOrder = 4;
    scene.add(kini.ghost);
    zoneAt();
    kini.place.jari = touchy;
    touchy ? movePlace(kini.W / 2, kini.H / 2) : movePlace(kini.mx, kini.my);
    return;
  }
  const no = me ? relWhy(me) : maxed(t) ? fullB(t) : '',
    c = me ? relC(t) : B[t];
  if (no) {
    toast(no);
    return;
  }
  if (S.gold < c.g || S.wood < c.w) {
    pay({ g: c.g, w: c.w });
    return;
  }
  /* tembok ditarik sebagai garis: a = titik awalnya, L = petak-petaknya, K = nilai tiap petak (lihat nilaiPetak) */
  kini.place = { t, i: 0, j: 0, ok: false, me, a: null, L: [], K: [], r: !bisaPutar(t) ? 0 : me ? me.rot || 0 : hadap };
  kini.ghost = new T.Mesh(GEO[t + (me && LVL[t] && me.lv > 1 ? me.lv : '')], bahanBaru({ transparent: true, opacity: 0.72 }));
  scene.add(kini.ghost);
  pad.visible = true;
  pad.scale.set(B[t].s, 1, B[t].s);
  const red = zoneAt();
  /* jari = dipakai lewat sentuhan: contohnya digeser dengan jari dulu, lalu dibangun lewat tombol. Munculnya di tengah layar, di tempat kosong yang terdekat. Yang dipindahkan mulai dari tempatnya sendiri */
  kini.place.jari = touchy;
  touchy ? awalJari() : movePlace(kini.mx, kini.my);
  if (t === 'wall') {
    toast(
      `${touchy ? 'Ketuk titik awal tembok, geser ke titik akhirnya, lalu tekan Bangun' : 'Tarik garis tembok, atau klik titik awal lalu titik akhirnya'}. Sisakan jalan, atau pasang Gerbang.`,
      5
    );
    return;
  }
  toast(
    !kini.zones.length && t === 'hall'
      ? `${B[t].n} hanya bisa dibangun di dekat tambang. Geser layar ke tambang emas dulu.`
      : `${touchy ? `Geser ${B[t].n} dengan jari ke tempat yang kamu mau` : `Klik tanah untuk ${me ? 'memilih tempat baru' : 'menaruh'} ${B[t].n}`}${B[t].air ? ' di tepi air, di dalam garis kuning' : B[t].any ? (dugOut() ? '' : ' di dalam garis kuning di sekitar tambang') : ' di dalam garis kuning'}.${red ? ` Petak merah terlalu dekat ${t === 'hall' ? 'tambang atau ' : ''}bangunan lain.` : ''}${bisaPutar(t) && !B[t].air && !touchy ? ' R untuk memutar.' : ''}${touchy ? '' : ' Esc untuk batal.'}`,
    5
  );
};
/* kotak area di sekitar layar, digambar ulang oleh aim saat kamera bergeser jauh atau bangunan sendiri bertambah, selesai, atau hancur (ownN). Hasilnya true kalau ada petak merah */
const ownN = () => {
  let n = 0;
  for (const b of kini.blds) if (!b.duel && !b.foe && !b.pg) n += b.done ? 1001 : 1;
  return n;
};
const VIEW = 85,
  zoneAt = () => {
    kini.place.n = ownN();
    const t = kini.place.t,
      X = (kini.place.cx = eye.tx),
      Z = (kini.place.cz = eye.tz),
      i0 = clamp(Math.floor(X - VIEW), 0, kini.N),
      i1 = clamp(Math.floor(X + VIEW), 0, kini.N),
      j0 = clamp(Math.floor(Z - VIEW), 0, kini.N),
      j1 = clamp(Math.floor(Z + VIEW), 0, kini.N);
    for (const o of kini.zones) {
      scene.remove(o);
      o.geometry.dispose();
    }
    kini.zones = [];
    if (t === 'lahan') return false;
    /* kotak-kotak di tanah: terang = petak yang bisa dipakai, merah = terlalu dekat bangunan lain, atau terlalu dekat tambang untuk Balai. Garis kuning = batas area membangun, atau batas jarak dari tambang untuk Balai. Seluruh bangunannya harus di dalam garis itu */
    const me = kini.place.me,
      red = [
        ...kini.blds.filter(b => !b.duel && b !== me).map(b => [b, gapMin(t, b)]),
        ...(t === 'hall' ? kini.mines.filter(m => m.gold > 0).map(m => [m, tune.hallGap]) : [])
      ].filter(a => a[1] > 0),
      P = [],
      F = [],
      E = [],
      any = B[t].any && !B[t].air && dugOut(),
      quad = (a, x, z, p, q) => a.push(x, 0, z, x, 0, q, p, 0, z, p, 0, z, x, 0, q, p, 0, q),
      cov = any ? null : new Uint8Array(kini.N * kini.N),
      into = (i, j) => any || (inn(i, j) && cov[idx(i, j)] === 1);
    if (cov && B[t].air) {
      /* petak yang tertutup bangunannya di tiap tempat yang airnya cukup dekat */
      const n = B[t].s,
        L = kini.blds.filter(b => (b.type === 'hall' || b.type === 'pos') && widens(b));
      for (let j = Math.max(1, j0 - n); j < Math.min(kini.N - n, j1); j++)
        for (let i = Math.max(1, i0 - n); i < Math.min(kini.N - n, i1); i++) {
          if (!kini.dry[idx(i, j)] || !kini.dry[idx(i + n - 1, j + n - 1)] || !L.some(b => gapTo(b, i, j, n) <= AIR.jauh)) continue;
          if (arahAir(i, j, n) < 0) continue;
          for (let q = 0; q < n * n; q++) cov[idx(i + (q % n), j + Math.floor(q / n))] = 1;
        }
    } else if (cov && B[t].any) {
      const r = (t === 'pos' ? POS.jauh : hallR()) + B[t].s;
      for (const m of kini.mines)
        if (m.gold > 0 && !halangan(m))
          for (let j = Math.max(0, j0 - 1, m.j - r); j < Math.min(kini.N, j1 + 1, m.j + m.s + r); j++)
            for (let i = Math.max(0, i0 - 1, m.i - r); i < Math.min(kini.N, i1 + 1, m.i + m.s + r); i++) cov[idx(i, j)] = 1;
    } else if (cov)
      for (const b of kini.blds)
        if (b !== me && widens(b)) {
          const r = openR(b),
            R = Math.ceil(r);
          for (let j = Math.max(0, j0 - 1, b.j - R); j < Math.min(kini.N, j1 + 1, b.j + b.s + R); j++)
            for (let i = Math.max(0, i0 - 1, b.i - R); i < Math.min(kini.N, i1 + 1, b.i + b.s + R); i++)
              if (away(b, i + 0.5, j + 0.5) <= r + 1e-6) cov[idx(i, j)] = 1;
        }
    /* batas dengan kerajaan lain hanya diperiksa kalau bangunannya memang ada di sekitar layar */
    const dekat = kini.blds.filter(b => away(b, X, Z) < VIEW * 1.5 + tune.areaB),
      lawan = dekat.some(b => !b.duel && !b.pg && b.done && !mates(b.foe || 0, 0));
    for (let j = j0; j < j1; j++)
      for (let i = i0; i < i1; i++) {
        if (!into(i, j)) continue;
        if (free(i, j) || (me && kini.occ[idx(i, j)] === me))
          quad(
            red.some(([e, g]) => gapTo(e, i, j, 1) < g) || (lawan && penguasa(i + 0.5, j + 0.5, 0, dekat) >= 0) ? P : F,
            i + 0.05,
            j + 0.05,
            i + 0.95,
            j + 0.95
          );
        if (!any && kini.dry[idx(i, j)]) {
          const w = 0.11;
          if (!into(i - 1, j)) quad(E, i - w, j - w, i + w, j + 1 + w);
          if (!into(i + 1, j)) quad(E, i + 1 - w, j - w, i + 1 + w, j + 1 + w);
          if (!into(i, j - 1)) quad(E, i - w, j - w, i + 1 + w, j + w);
          if (!into(i, j + 1)) quad(E, i - w, j + 1 - w, i + 1 + w, j + 1 + w);
        }
      }
    for (const [a, k, v, y] of [
      [F, '#f4ffd9', 0.2, 0.15],
      [P, '#e0201c', 0.42, 0.15],
      [E, '#ffc93a', 1, 0.17]
    ] as any[])
      if (a.length) {
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(a, 3));
        const o = flat(g, k, v);
        o.position.y = y;
        scene.add(o);
        kini.zones.push(o);
      }
    return P.length > 0;
  };
const cancelPlace = () => {
  if (kini.ghost) scene.remove(kini.ghost);
  for (const o of kini.zones) {
    scene.remove(o);
    o.geometry.dispose();
  }
  kini.zones = [];
  kini.ghost = null;
  kini.place = null;
  pad.visible = false;
  deret.count = 0;
};
nanti.cancelPlace = cancelPlace;

/* deret = kotak-kotak di sepanjang garis tembok yang sedang ditarik: hijau = akan ditembok, merah = tidak bisa. Yang sudah terisi tidak digambar */
const deret = (() => {
  const g = new T.PlaneGeometry(0.86, 0.86).rotateX(-Math.PI / 2),
    o = new T.InstancedMesh(g, new T.MeshBasicMaterial({ transparent: true, opacity: 0.75, depthWrite: false }), PJG);
  o.instanceColor = new T.InstancedBufferAttribute(new Float32Array(PJG * 3).fill(1), 3);
  o.count = 0;
  o.frustumCulled = false;
  o.renderOrder = 3;
  scene.add(o);
  return o;
})();
const HIJAU = col('#8ee06a'),
  MERAH = col('#ff4a2e'),
  MT = new T.Matrix4();
const garisTembok = () => {
  const p = kini.place;
  p.L = p.a ? garis(p.a, [p.i, p.j]) : [[p.i, p.j]];
  p.K = p.L.map(a => nilaiPetak(a));
  p.ok = p.K.includes(0);
  let n = 0;
  p.L.forEach(([i, j], q) => {
    if (p.K[q] === 1) return;
    deret.setMatrixAt(n, MT.makeTranslation(i + 0.5, 0.19, j + 0.5));
    deret.setColorAt(n++, p.K[q] ? MERAH : HIJAU);
  });
  deret.count = n;
  deret.instanceMatrix.needsUpdate = deret.instanceColor.needsUpdate = true;
};
const movePlace = (x, y) => {
    if (!kini.place) return;
    const g = nanti.ground(x, y),
      s = B[kini.place.t]?.s || 1;
    if (g) letakPlace(Math.round(g[0] - s / 2), Math.round(g[1] - s / 2));
  },
  letakPlace = (i, j) => {
    const s = B[kini.place.t]?.s || 1;
    /* masih di petak yang sama: tidak perlu dihitung lagi */ if (i === kini.place.i && j === kini.place.j && kini.ghost.position.y) return;
    kini.place.i = i;
    kini.place.j = j;
    kini.ghost.position.set(kini.place.i + s / 2, kini.place.t === 'lahan' ? 0.3 : 0.02, kini.place.j + s / 2);
    pad.position.set(kini.place.i + s / 2, 0.16, kini.place.j + s / 2);
    fitPlace();
  },
  fitPlace = () => {
    if (kini.place.t === 'lahan') {
      const { i, j } = kini.place;
      kini.place.ok = kini.trees.some(t => !t.off && Math.hypot(t.x - i - 0.5, t.z - j - 0.5) <= nanti.LR);
      kini.ghost.material.color.copy(col(kini.place.ok ? '#8ee06a' : '#ff4a2e'));
      return;
    }
    if (kini.place.t === 'wall') {
      garisTembok();
      pad.visible = false;
      return;
    }
    if (kini.place.t === 'gate') kini.ghost.rotation.y = arahGerbang(kini.place.i, kini.place.j);
    else {
      if (B[kini.place.t].air) kini.place.r = Math.max(0, arahAir(kini.place.i, kini.place.j));
      kini.ghost.rotation.y = (kini.place.r * Math.PI) / 2;
    }
    kini.place.ok = canPlace(kini.place.t, kini.place.i, kini.place.j, 0, kini.place.me);
    pad.material.color.copy(col(kini.place.ok ? '#8ee06a' : '#ff4a2e'));
  };
/* letak pertama contohnya di layar sentuh */
const awalJari = () => {
  const { t, me } = kini.place;
  if (me) {
    const [x, y] = nanti.scr(me.x, 0, me.z);
    if (x > 30 && y > 90 && x < kini.W - 30 && y < kini.H - 150) {
      letakPlace(me.i, me.j);
      return;
    }
  }
  movePlace(kini.W / 2, kini.H / 2);
  if (t === 'wall' || kini.place.ok) return;
  const { i, j } = kini.place;
  let d = 1e9,
    c = null;
  for (let b = -9; b <= 9; b++)
    for (let a = -9; a <= 9; a++) {
      const q = Math.hypot(a, b);
      if (q >= d || !canPlace(t, i + a, j + b, 0, me)) continue;
      const [x, y] = nanti.scr(i + a + B[t].s / 2, 0, j + b + B[t].s / 2);
      if (x < 40 || y < 120 || x > kini.W - 40 || y > kini.H - 190) continue;
      d = q;
      c = [i + a, j + b];
    }
  if (c) letakPlace(c[0], c[1]);
};
const doPlace = () => {
  const me = kini.place.me;
  if (me && kini.place.i === me.i && kini.place.j === me.j && (kini.place.r || 0) === (me.rot || 0)) {
    toast(`${B[me.type].n} masih di tempat yang sama. Geser dulu ke tempat baru.`);
    return;
  }
  let ws = kini.sel.filter(u => u.type === 'worker' && u.k === 'unit' && !u.foe);
  /* mode Bertahan Malam: pekerjanya dipilihkan */ if (kini.mlm && !me && !ws.length)
    ws = nanti.pilihKru(kini.place.t === 'wall' || kini.place.t === 'lahan' ? 3 : 1, kini.place.i, kini.place.j);
  if (me ? !kini.blds.includes(me) : !ws.length) {
    cancelPlace();
    if (kini.mlm) toast('Pekerja masih berlindung. Tunggu sampai pagi, atau matikan tombol Berlindung.');
    return;
  }
  if (kini.place.t === 'lahan') {
    const { i, j, ok } = kini.place;
    if (!ok) {
      toast('Tidak ada pohon di sini. Pilih hutannya.');
      return;
    }
    if (guest()) nanti.cmdOut('p', 'lahan', [i + 0.5, j + 0.5], ws);
    else nanti.bukaLahan(ws, i + 0.5, j + 0.5);
    sfx('log');
    cancelPlace();
    nanti.ui(true);
    return;
  }
  if (kini.place.t === 'wall') {
    tarikTembok(ws);
    return;
  }
  if (!kini.place.ok) {
    toast(whyNot(kini.place.t, kini.place.i, kini.place.j, 0, me) || 'Tidak bisa di sini. Pilih tanah kosong.');
    return;
  }
  const { t, i, j, r } = kini.place;
  if (guest()) me ? nanti.cmdOut('v', 0, [i, j, r], [me]) : nanti.cmdOut('p', t, [i, j, r], ws);
  else if (!(me ? relTo(me, i, j, r) : raiseAt(ws, t, i, j, r))) return;
  sfx('log');
  cancelPlace();
  nanti.ui(true);
};
/* ketukan pertama = titik awal, kedua = titik akhir. Garis berikutnya langsung bersambung dari ujung yang tadi. Mengetuk titik awalnya lagi = satu petak itu saja, lalu mulai dari tempat lain */
const tarikTembok = ws => {
  const p = kini.place,
    q = [p.i, p.j];
  if (!p.a) {
    const v = nilaiPetak(q);
    if (v === 2) {
      toast(whyNot('wall', ...(q as [number, number])));
      return;
    }
    p.a = q;
    sfx('go');
    garisTembok();
    nanti.ui(true);
    return;
  }
  const sama = p.a[0] === q[0] && p.a[1] === q[1];
  if (p.ok) {
    if (guest()) nanti.cmdOut('w', [...p.a, ...q], 0, ws);
    else pasang(ws, p.L);
    sfx('log');
  } else if (!sama) {
    const k = p.K.indexOf(2);
    toast(k >= 0 ? whyNot('wall', ...(p.L[k] as [number, number])) : 'Petaknya sudah terisi semua.');
  }
  p.a = sama ? null : p.L[p.L.length - 1];
  garisTembok();
  nanti.ui(true);
};
/* gerbang di tempat tembok b, dibuat pekerja terdekat yang tidak sedang membangun */
const jadikanGerbang = b => {
  const p = tempatGerbang(b),
    c = crewOf(b.foe),
    ws = c.filter(u => jobOf(u)?.t !== 'build');
  if (maxed('gate', b.foe)) toast(fullB('gate'));
  else if (!p) toast('Gerbang butuh 2 x 2 petak. Kosongkan tanah di sebelah tembok ini dulu.');
  else if (!c.length) toast('Tidak ada pekerja untuk membangun gerbang.');
  else {
    const u = nearest(b, ws.length ? ws : c);
    raiseAt([u], 'gate', p[0], p[1]);
  }
};
/* mulai membangun t di i, j dengan salah satu pekerja di ws. r = arah hadapnya */
const raiseAt = (ws, t, i, j, r = 0) => {
  /* monster liar di sebelahnya langsung merobohkan bangunan yang baru dimulai, jadi uangnya tidak dibuang. Menara, gerbang, obor, dan jebakan boleh, karena memang untuk melawan */
  if (kini.mlm && !['tower', 'gate', 'obor', 'duri'].includes(t)) {
    const n = B[t].s,
      u = kini.units.find(u => u.foe === 1 && !u.duel && !u.dead && Math.hypot(u.x - i - n / 2, u.z - j - n / 2) < n / 2 + 8);
    if (u) {
      toast(`Ada ${U[u.type].n} di dekat situ. Kalahkan dulu, lalu bangun ${B[t].n}.`);
      return false;
    }
  }
  if (!pay(B[t])) return false;
  /* tembok di bawah gerbang baru dibongkar dan harganya kembali penuh */ if (t === 'gate')
    for (let q = 0; q < 4; q++) {
      const o = kini.occ[idx(i + (q & 1), j + (q >> 1))];
      if (!o?.pg) continue;
      S.gold += B.wall.g;
      S.wood += B.wall.w;
      delBld(o);
    }
  const b = addBld(t, i, j);
  putar(b, B[t].air ? Math.max(0, arahAir(i, j)) : r);
  const fr = ws.filter(u => u.task?.t !== 'build'),
    u = nearest({ x: b.i + b.s / 2, z: b.j + b.s / 2 }, fr.length ? fr : ws);
  if (fr.length) build(u, b);
  else u.todo.push(b);
  return true;
};
/* membangun Balai di dekat tambang m dengan satu ketukan: tempatnya yang paling dekat ke tambang, dikerjakan pekerja terdekat yang bisa sampai ke sana */
const ambilTambang = m => {
  const no = halangan(m),
    c = crewOf(0),
    n = B.hall.s,
    R = hallR() + n;
  if (no || !c.length) {
    toast(no || 'Tidak ada pekerja untuk membangun Balai Utama.');
    return;
  }
  const w = c.filter(u => jobOf(u)?.t !== 'build'),
    u = nearest({ x: mid(m)[0], z: mid(m)[1] }, w.length ? w : c),
    P = [];
  for (let j = m.j - R; j <= m.j + m.s + R; j++)
    for (let i = m.i - R; i <= m.i + m.s + R; i++) {
      const g = gapTo(m, i, j, n);
      if (g >= tune.hallGap && g <= hallR()) P.push([g + Math.hypot(i + n / 2 - u.x, j + n / 2 - u.z) * 0.02, i, j]);
    }
  P.sort((a, b) => a[0] - b[0]);
  const p = P.find(([, i, j]) => canPlace('hall', i, j) && tersambung(u.x, u.z, [i, j, i + n - 1, j + n - 1], 1, 0));
  if (!p) {
    toast('Tidak ada tanah kosong yang cukup di sekitar tambang ini.');
    return;
  }
  if (guest()) {
    if (S.gold < B.hall.g || S.wood < B.hall.w) pay(B.hall);
    else nanti.cmdOut('p', 'hall', [p[1], p[2]], [u]);
  } else if (!raiseAt([u], 'hall', p[1], p[2])) return;
  sfx('log');
  toast(`Satu pekerja berangkat membangun ${B.hall.n} di tambang itu.`);
};
const cancelBld = b => {
  if (b.done || b.rel) return;
  S.gold += B[b.type].g;
  S.wood += B[b.type].w;
  delBld(b);
};

export {
  ambilTambang,
  backG,
  cancelBld,
  cancelPlace,
  command,
  crewOf,
  doPlace,
  fitPlace,
  hurts,
  jadikanGerbang,
  mend,
  letakPlace,
  movePlace,
  order,
  ownN,
  pickMine,
  raiseAt,
  sendBack,
  setWork,
  startPlace,
  train,
  zoneAt
};
