/* Memilih sasaran, menembak, dan peluru. */
import * as T from 'three';
import { kini, nanti } from '../inti/kini';
import { B, MW, TW } from '../data/bangunan';
import { ROAM, U, dec, per } from '../data/unit';
import { STAFF } from '../data/item';
import { BOTT, S, SIDES, TC, ally, isBot, purse, tune } from '../inti/kerajaan';
import { LAIRS, clamp, free, hgt } from '../peta/peta';
import { GEO, PI, col, mesh } from '../gambar/model';
import { scene } from '../gambar/adegan';
import { flat, puff } from '../gambar/partikel';
import { box, freeNear, go, mid } from '../peta/jalur';
import { SHOT, sfx } from '../suara/bunyi';
import { say, toast } from '../antarmuka/pesan';
import { idle, leave, move } from '../main/unit';
import { airX, bakat, burst, canHit, dmgOf, flies, gear, highOf, hurt, kit, knows, kv, lag } from './hp';
import { axN, cdOf, crN, crack, rush, surge } from './jurus';

/* Perisai Tabib: kubah diam di tempat Tabib berdiri saat perisainya muncul, menahan b kerusakan dari tiap serangan ke unit sendiri di dalamnya (sebelum pertahanan dari Pandai Besi). Kalau muncul lagi saat masih aktif, kubahnya pindah ke posisi terakhir Tabib dan waktunya diulang. nw = berapa kali muncul, nt = jumlah kerusakan yang tertahan */
const domeG = new T.SphereGeometry(1, 16, 5, 0, PI * 2, 0, PI / 2).toNonIndexed(),
  hoopG = new T.RingGeometry(0.965, 1, 56).rotateX(-PI / 2),
  wards = [];
domeG.computeVertexNormals();
/* lingkaran jangkauan menara yang sedang dipilih */
const reach = flat(hoopG, '#fff5df', 0.7);
reach.visible = false;
scene.add(reach);
const dropWard = i => {
  for (const o of wards[i].m.children) o.material.dispose();
  scene.remove(wards[i].m);
  wards.splice(i, 1);
};
const ward = (u, K) => {
  nanti.evt(3, u, u);
  const h = K.h,
    i = wards.findIndex(w => w.u === u),
    m = new T.Group(),
    d = new T.Mesh(
      domeG,
      new T.MeshLambertMaterial({
        color: col('#8fe3ff'),
        emissive: col('#1f5f7d'),
        transparent: true,
        opacity: 0.26,
        depthWrite: false,
        side: T.DoubleSide
      })
    );
  if (i >= 0) dropWard(i);
  d.renderOrder = 3;
  m.add(d, flat(hoopG, '#d9f6ff', 0.9));
  m.position.set(u.x, Math.max(-0.25, hgt(u.x, u.z)) + 0.12, u.z);
  scene.add(m);
  sfx('ward', u.x, u.z);
  wards.push({ u, m, x: u.x, z: u.z, r: h.prR, b: kv(K, 1), t: h.prT + gear(u, 'dur'), a: 0 });
  u.nw = (u.nw || 0) + 1;
  say(u.x, highOf(u) + 2.2, u.z, 'Perisai!', '#a8dcff');
  puff(u.x, 0.6, u.z, 'magic', 14, 2.2, 0.07, 3);
};
const guard = e => {
  let g = null;
  if (e.k === 'unit')
    for (const w of wards) if (!w.u.duel === !e.duel && ally(w.u, e) && Math.hypot(e.x - w.x, e.z - w.z) <= w.r && (!g || w.b > g.b)) g = w;
  return g;
};
nanti.guard = guard;

const stepWards = dt => {
  for (let i = wards.length; i--;) if ((wards[i].t -= dt) < 1e-6) dropWard(i);
};
/* home = tempat unit yang maju sendiri, bukan karena perintah: setelah selesai atau terlalu jauh, ia kembali ke sana */
/* terus = tujuan jalan yang dilanjutkan sesudah bertempur, untuk yang tadi sedang berjalan lalu dihadang */
const attack = (u, e, home?) => {
  /* dipanggil lagi di jalan pulang: tempatnya tetap yang semula */ if (home && u.task?.pos) home = u.task.pos;
  const terus = home ? u.task?.terus : undefined,
    /* bangunan yang sedang dibela, tetap berlaku waktu pindah sasaran */ bela = home ? u.task?.bela : undefined;
  leave(u);
  u.task = { t: 'atk', e, on: false, n: 0, home, terus, bela };
};
nanti.attack = attack;

/* semua lawan dari a (unit atau bangunan): pihak musuh (foe) lawannya unit dan bangunan pemain, dan sebaliknya, ditambah sasaran latihan. Monster nanti cukup diberi foe supaya ikut bisa diserang. Peserta duel simulasi hanya berurusan dengan lawan duelnya */
/* x, z, r = cukup yang di dalam kotak r petak dari x, z, supaya cepat kalau unitnya banyak */
/* isi peta dibagi per kotak 16 petak, dibuat ulang di awal tiap langkah, supaya rivals tidak memeriksa semua unit di peta. gi = urutannya di daftar asal */
const GC = 16,
  GR: any = { on: false, n: 0, c: [] },
  gridUp = () => {
    const n = (GR.n = Math.ceil(kini.N / GC)),
      c = GR.c;
    while (c.length < n * n) c.push([]);
    for (const l of c) l.length = 0;
    const put = (e, i) => {
      e.gi = i;
      c[clamp(Math.floor(e.z / GC), 0, n - 1) * n + clamp(Math.floor(e.x / GC), 0, n - 1)].push(e);
    };
    let i = 0;
    for (const u of kini.units) put(u, i++);
    i = 1e6;
    for (const b of kini.blds) put(b, i++);
    GR.u = kini.units;
    GR.ul = kini.units.length;
    GR.b = kini.blds;
    GR.bl = kini.blds.length;
    GR.on = true;
  };
const rivals = (a, x?, z?, r?) => {
  if (GR.on && r < 48 && GR.u === kini.units && GR.ul === kini.units.length && GR.b === kini.blds && GR.bl === kini.blds.length)
    return rivalsG(a, x, z, r);
  const l = [],
    F = a.foe || 0,
    T = SIDES[F]?.team,
    D = !a.duel,
    ok = (o, m) => !o.dead && !(Math.abs(o.x - x) > r + m || Math.abs(o.z - z) > r + m),
    vs = o => {
      const g = o.foe || 0;
      return g !== F && !(T && SIDES[g]?.team === T);
    };
  for (const o of kini.units) if (vs(o) && !o.duel === D && !o.hid && !o.ship && ok(o, 0)) l.push(o);
  for (const o of kini.blds) if (vs(o) && !o.duel === D && ok(o, o.s / 2)) l.push(o);
  if (!F && D) for (const o of kini.dums) if (ok(o, 1)) l.push(o);
  return l;
};
/* sama dengan rivals, tetapi hanya memeriksa kotak di sekitar x, z. Kelebihan 4 petak untuk bangunan besar dan unit yang berpindah selama langkah ini */
const rivalsG = (a, x, z, r) => {
  const l = [],
    F = a.foe || 0,
    T = SIDES[F]?.team,
    D = !a.duel,
    n = GR.n,
    R = r + 4,
    i0 = Math.max(0, Math.floor((x - R) / GC)),
    i1 = Math.min(n - 1, Math.floor((x + R) / GC)),
    j0 = Math.max(0, Math.floor((z - R) / GC)),
    j1 = Math.min(n - 1, Math.floor((z + R) / GC));
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++)
      for (const o of GR.c[j * n + i]) {
        const g = o.foe || 0;
        if (g === F || o.dead || !o.duel !== D || (T && SIDES[g]?.team === T)) continue;
        const m = o.k === 'bld' ? r + o.s / 2 : r;
        if (Math.abs(o.x - x) > m || Math.abs(o.z - z) > m || (o.k === 'unit' && (o.hid || o.ship))) continue;
        l.push(o);
      }
  if (l.length > 1) l.sort((p, q) => p.gi - q.gi);
  if (!F && D) for (const o of kini.dums) if (!o.dead && !(Math.abs(o.x - x) > r + 1 || Math.abs(o.z - z) > r + 1)) l.push(o);
  return l;
};
/* urutan sasaran: 0 = yang bisa menyerang, 1 = pekerja, kapal angkut, dan bangunan biasa, 2 = sasaran latihan. choose = yang terdekat dari urutan terdepan. grade = urutan itu untuk penyerang a: monster tidak membedakan pekerja, pasukan, dan menara, jadi sasarannya selalu yang terdekat, dan hanya bangunan biasa yang terakhir */
/* PRI = isi daftar pri yang mencakup beberapa jenis sekaligus: hero = semua hero, gun = mesin yang berjalan di darat. pri = urutan e untuk penyerang yang punya daftar pri di U (Mortar, Mesin Pemanah, Kapal Perang, dan Kapal Pengebom): 0, 0,1, dan seterusnya kalau e ada di daftarnya dan sudah dalam jarak serangannya (priS: jarak pandangnya), selain itu -1. Jadi mesin tidak berjalan melewati musuh lain hanya untuk mengejar yang didahulukan. Musuh lain yang bisa menyerang ada di urutan sesudah daftarnya, bangunan biasa sesudah itu */
/* tembok dan gerbang (pg) diserang paling akhir, kecuali kalau menghalangi jalan */
const rank = e => (e.k === 'dum' ? 2 : e.pg || e.kc ? 1.5 : (e.k === 'unit' ? 'dmg' in U[e.type] : TW[e.kind]) ? 0 : 1),
  PRI = { hero: ['Hero', d => d.hero], gun: ['Mortar atau Mesin Pemanah', d => d.mach && !d.air] },
  pri = (a, e) => {
    const l = U[a.type]?.pri,
      d = U[e.type],
      i = l ? l.findIndex(k => (PRI[k] ? d && PRI[k][1](d) : k === e.type)) : -1;
    return i >= 0 && (U[a.type].priS ? away(e, a.x, a.z) <= Math.max(tune.see, rangeOf(a)) : reachOf(a, e) <= rangeOf(a)) ? i / 10 : -1;
  },
  priT = t => {
    const l = U[t].pri.map(k => PRI[k]?.[0] || (U[k] || B[k]).n);
    return l.slice(0, -1).join(', ') + ', lalu ' + l[l.length - 1];
  },
  grade = (a, e) => {
    if (wild(a)) return e.pg || e.kc ? 1.5 : +(e.k === 'bld' && !TW[e.kind]);
    const i = pri(a, e);
    return i < 0 ? rank(e) || (U[a.type]?.pri?.length || 0) / 10 : i;
  },
  choose = (a, l) => {
    const m = Math.min(...l.map(e => grade(a, e))),
      f = l.filter(e => grade(a, e) === m);
    if (wild(a)) return f.reduce((b, e) => (b && away(b, a.x, a.z) <= away(e, a.x, a.z) ? b : e), null);
    let o = null,
      s = 1e9;
    for (const e of f) {
      const [x, z] = mid(e),
        v = Math.hypot(x - a.x, z - a.z) + sesak(a, e);
      if (v < s) {
        s = v;
        o = e;
      }
    }
    return o;
  };
/* serbu = berapa unit jarak dekat yang sedang menyerang tiap sasaran, dihitung sekali tiap langkah. sesak = tambahan jarak untuk sasaran yang sekelilingnya sudah penuh, supaya yang berikutnya memilih musuh di sebelahnya */
const serbu = new Map(),
  hitungSerbu = () => {
    serbu.clear();
    for (const u of kini.units) if (u.task?.t === 'atk' && U[u.type].rg < 2) serbu.set(u.task.e, (serbu.get(u.task.e) || 0) + 1);
  },
  sesak = (a, e) =>
    U[a.type]?.rg < 2 && (serbu.get(e) || 0) - +(a.task?.e === e) >= (e.s > 1 ? 4 * e.s + 4 : U[e.type]?.body > 1 ? 14 : 7) ? 5 : 0;
/* sasaran untuk u dalam r petak. dum = sasaran latihan ikut dihitung */
/* wild = monster. eyes = jarak pandang unit u: monster memakai see-nya sendiri, dan yang sudah bertempur minimal 4. nest = tengah sarangnya, near = sasaran e masih dalam wilayahnya (ROAM) */
/* bound = unit yang bergerak sendiri dan tidak bisa diperintah: penjaga kamp dan Rakyat Bersatu. crewed = pekerja dalam wujud apa pun */
const bound = u => !!u.camp || u.type === 'folk',
  crewed = u => u.type === 'worker' || u.type === 'folk';
nanti.crewed = crewed;

const wild = u => !!U[u.type]?.rk,
  eyes = u => (wild(u) ? Math.max(U[u.type].see, u.task?.t === 'atk' ? 4 : 0) : tune.see);
nanti.wild = wild;
nanti.eyes = eyes;

const nest: (u: any) => [number, number] = u =>
    u.den != null && LAIRS[u.den] ? [LAIRS[u.den][1] + 0.5, LAIRS[u.den][2] + 0.5] : u.hm || [u.x, u.z],
  inNest = (u, e) => away(e, ...nest(u)) <= ROAM - 0.3 + U[u.type].rg;
nanti.nest = nest;

/* calm0 = monster yang belum bertempur: pasukan yang diam membiarkannya, supaya tidak ada yang berangkat sendirian ke sarang di dekat barak */
const calm0 = (u, e) => wild(e) && !wild(u) && e.raid == null && e.task?.t !== 'atk';
/* sebelum BOTT.war, bot tidak menyerang bangunan pihak lain, kecuali yang didirikan di dekat kotanya sendiri */
const truce = (u, e) =>
  isBot(u.foe) && e.k === 'bld' && S.time < BOTT.war && Math.hypot(e.x - purse(u.foe).c[0], e.z - purse(u.foe).c[1]) > 30;
/* shun = sasaran yang tidak bisa dicapai u, dilewati sampai detik shunT */
/* mineOf = tambang yang dijaga monster u. Siapa pun dalam GUARD petak dari tengah tambang itu diserang, walaupun belum masuk jarak pandangnya */
const GUARD = 6,
  /* sejauh apa lawan dikejar dari bangunan yang dibela */ BELA = 16,
  mineOf = u => (u.den != null && !u.duel ? kini.mines[LAIRS[u.den]?.[3]] : null),
  /* C = kamp yang dijaga u: sasarannya siapa pun di area pemulihan kamp itu, di mana pun penjaganya sedang berkeliling */ seek = (
    u,
    r,
    dum?,
    p = mineOf(u),
    C = u.camp,
    /* syarat tambahan untuk sasarannya */ syarat?
  ) =>
    choose(
      u,
      (C
        ? rivals(u, C.x, C.z, tune.restR)
        : rivals(u, u.x, u.z, p ? Math.max(r, Math.abs(p.i + 2 - u.x) + GUARD, Math.abs(p.j + 2 - u.z) + GUARD) : r)
      ).filter(
        e =>
          (dum || e.k !== 'dum') &&
          !calm0(u, e) &&
          !truce(u, e) &&
          (!wild(u) || u.duel || inNest(u, e)) &&
          (C ? away(e, C.x, C.z) <= tune.restR : away(e, u.x, u.z) <= r || (p && away(e, p.i + 2, p.j + 2) <= GUARD)) &&
          canHit(u.type, e) &&
          !e.inj &&
          !nanti.strays(u, e) &&
          inR(u, e) &&
          !(e === u.shun && S.time < u.shunT) &&
          (!syarat || syarat(e))
      )
    );
nanti.seek = seek;

/* dye = bentuk g dengan bagian merahnya diganti warna k: nomor di TC, atau 'x' untuk musuh latihan. raw = bentuk aslinya, dyed = bentuk yang sudah diwarnai ulang */
const dyed = new Map(),
  dye = (g, k) => {
    g = g.raw || g;
    if (!k) return g;
    const o = dyed.get(g) || dyed.set(g, {}).get(g);
    return (o[k] ??= (() => {
      const n = g.clone(),
        a = n.attributes.color,
        c = k === 'x' ? { r: 0.1, g: 0.3, b: 1.1 } : col(TC[k][1]).multiplyScalar(1.3);
      n.raw = g;
      for (let i = 0; i < a.count; i++) {
        const r = a.getX(i);
        if (r > a.getY(i) * 3.5 && r > a.getZ(i) * 3.5) a.setXYZ(i, r * c.r, r * c.g, r * c.b);
      }
      return n;
    })());
  };
/* paint = memasang warna pihaknya, dipanggil lagi tiap kali bentuk bangunannya berganti. enlist = memasukkan e ke pihak f */
const paint = e => {
    if (wild(e)) return e;
    const k = e.foe === 1 ? 'x' : purse(e.foe).col || 0;
    e.m.traverse(m => {
      if (!m.isMesh) return;
      if (e.foe === 1) m.material = nanti.FOE;
      if (m.geometry.attributes.color) m.geometry = dye(m.geometry, k);
    });
    return e;
  },
  enlist = (e, f = 1) => {
    e.foe = f;
    return paint(e);
  };
nanti.paint = paint;
nanti.enlist = enlist;

/* jarak titik x, z ke badan e (petak): ke tepinya untuk bangunan dan gubuk latihan, ke tengahnya untuk yang lain */
const away = (e, x, z) =>
  e.s > 1 ? Math.hypot(Math.max(e.i - x, 0, x - e.i - e.s), Math.max(e.j - z, 0, z - e.j - e.s)) : Math.hypot(e.x - x, e.z - z);
nanti.away = away;

/* jarak unit u ke sasaran e (petak): ke tepi bangunan, atau ke badan unit dan boneka. Unit jarak jauh ke Menara Jaga memakai ukuran yang sama dengan menaranya (near di stepTower), supaya jarak yang sama bisa saling membalas. inR = cukup jauh untuk diserang, hanya Mortar yang punya jarak minimum */
const reachOf = (u, e) =>
    e.s > 1 && (e.type !== 'tower' || U[u.type].rg < 2) ? away(e, u.x, u.z) : Math.hypot(e.x - u.x, e.z - u.z) - (U[e.type]?.body || 0.5),
  inR = (u, e) => !U[u.type].mn || reachOf(u, e) > U[u.type].mn + 1e-6;
nanti.inR = inR;

/* jarak serangan unit u, termasuk tambahan dari item */
const rangeOf = u => U[u.type].rg + gear(u, 'far') + (U[u.type].hero ? bakat(u, 'rg') : 0);
/* Taring Vampire: HP pulih tiap serangan dasar. nv = jumlah yang sudah pulih */
const sip = u => {
  const n = Math.min(u.dmg, gear(u, 'vamp'));
  if (n < 1e-6) return;
  u.dmg -= n;
  u.nv = (u.nv || 0) + n;
  say(u.x, highOf(u) + 0.9, u.z, '+' + nanti.num(n), '#b8f58a');
};
const fire = (u?, e?) => {
  nanti.evt(1, u, e);
  const w = U[u.type],
    K = kit(u),
    t = K?.t,
    t2 = K && knows(K, 1) ? t : '',
    luck = p => Math.random() * 100 < p;
  if (t2 === 'hunter' && luck(kv(K, 1))) rush(u, K);
  if (t2 === 'sage' && luck(per(K.h, 'pk', K.l))) surge(u, K);
  if (t2 === 'healer' && luck(per(K.h, 'prC', K.l))) ward(u, K);
  /* sisa waktu dibawa ke serangan berikutnya supaya jedanya tepat */ u.cd = Math.min(u.cd, 0) + cdOf(u);
  u.sw = 1;
  sip(u);
  const rift = crN(u) > (u.crk || 0),
    base = dmgOf(u) * (rift ? w.crM : 1),
    dm = K ? base * nanti.strike(u, e, K) : base;
  if (rift) {
    u.crk = (u.crk || 0) + 1;
    crack(u, e.x, e.z);
  }
  if (w.axH && !(u.axT > 0) && axN(u) > (u.axk || 0)) u.axT = 0.35;
  if (!w.shot) {
    if (w.area) {
      burst(w, dm, u, e, e.x, e.z);
      puff(e.x, 0.3, e.z, 'dust', Math.round(w.area * 9), 2.4, 0.17, 4);
      if (w.zp) nanti.zap(e);
    } else {
      nanti.leap(u, e);
      hurt(e, dm * airX(u.type, e), u);
    }
    sfx(w.area ? 'slam' : 'hit', e.x, e.z);
    puff(e.x, highOf(e), e.z, 'chip', 3, 1, 0.05);
    if (t === 'knight' && knows(K, 0)) nanti.cleave(u, e, dm, K);
    return;
  }
  launch(u, e, dm, dm > base);
};
/* proyektil serangan unit u ke e, sekaligus asap mortarnya. Dipakai juga di layar teman, dengan dm 0 */
const launch = (u, e, dm, crit) => {
  const w = U[u.type],
    c = Math.sin(u.face),
    f = Math.cos(u.face);
  if (u.type === 'mortar') puff(u.x + c * 0.5, 1.2, u.z + f * 0.5, 'smoke', 5, 0.5, 0.1, -0.5);
  /* k = jarak titik tembaknya dari tengah badan. Bom jatuh dari bawah kapal */
  const k = w.mo ? w.mo[0] : w.shot === 'bomb' ? 0 : w.air ? 0.7 : 0.4;
  shoot(
    u,
    w,
    e,
    dm,
    u.x + c * k,
    w.mo
      ? Math.max(0.6, u.alt + w.mo[1])
      : w.air
        ? Math.max(0.6, u.alt - (k ? 0.9 : 1.5))
        : w.hero
          ? 1.3
          : w.mach || STAFF[u.type]
            ? 1.1
            : 0.9,
    u.z + f * k,
    crit
  );
};
/* peluru yang jatuh di titik yang dibidik. Proyektil lain mengikuti sasarannya */
const LOB = { shell: 1, bomb: 1 };
/* letak e setelah t detik kalau terus berjalan di jalurnya: peluru yang jatuh dibidik ke depan sasaran yang bergerak */
const lead = (e, t) => {
  let x = e.x,
    z = e.z,
    s = e.path ? nanti.pace(e) * lag(e) * t : 0;
  for (const p of e.path || []) {
    const d = Math.hypot(p[0] - x, p[1] - z);
    if (d > s) {
      x += ((p[0] - x) / d) * s;
      z += ((p[1] - z) / d) * s;
      break;
    }
    [x, z] = p;
    s -= d;
  }
  return [x, z];
};
/* menembakkan proyektil w.shot dari x, y, z ke e. by = unit atau bangunan yang menembak */
const shoot = (by, w, e, dm, x, y, z, crit?) => {
  sfx(SHOT[w.shot], by.x, by.z);
  const m = mesh(GEO[w.shot]),
    d = Math.hypot(e.x - by.x, e.z - by.z),
    dur = w.shot === 'shell' ? 0.7 + d * 0.09 : w.shot === 'bomb' ? 0.5 : 0.08 + d / (w.sp || (w.shot === 'orb' ? 9 : 15)),
    [tx, tz] = LOB[w.shot] ? lead(e, dur) : [e.x, e.z];
  m.receiveShadow = false;
  if (w.ss) m.scale.setScalar(w.ss);
  scene.add(m);
  kini.shots.push({
    m,
    w,
    dm,
    crit,
    by,
    e,
    x,
    y,
    z,
    tx,
    ty: highOf(e),
    tz,
    t: 0,
    dur,
    arc: w.shot === 'shell' ? 2.2 + d * 0.25 : w.shot === 'arrow' ? d * 0.07 : w.shot === 'dart' || w.shot === 'ball' ? d * 0.04 : 0
  });
};
nanti.shoot = shoot;

/* gerak semua proyektil sampai mengenai sasaran */
const stepShots = dt => {
  for (let i = kini.shots.length; i--;) {
    const s = kini.shots[i];
    s.t += dt;
    if (!LOB[s.w.shot] && !s.e.dead) {
      s.tx = s.e.x;
      s.ty = highOf(s.e);
      s.tz = s.e.z;
    }
    if (s.t < s.dur) continue;
    scene.remove(s.m);
    kini.shots.splice(i, 1);
    if (s.w.area) {
      sfx('blast', s.tx, s.tz);
      const y = flies(s.e) ? s.ty : s.e.s > 1 ? s.e.h * 0.85 : 0.3;
      puff(s.tx, y, s.tz, 'dust', 22, 2.6, 0.2, 4);
      const f = s.w.shot === 'flame';
      puff(s.tx, y + 0.1, s.tz, f ? 'fire' : 'gold', f ? 16 : 8, 2.2, f ? 0.14 : 0.09, 5);
      /* Bola Api */ if (s.w.fb) {
        puff(s.tx, y + 0.2, s.tz, 'fire', 40, s.w.area * 1.9, 0.2, 4);
      }
    } else if (!s.e.dead) {
      if (s.crit) puff(s.tx, s.ty, s.tz, 'gold', 10, 1.6, 0.07, 3);
      if (s.w.shot === 'orb') puff(s.tx, s.ty, s.tz, 'magic', 7, 1.2, 0.07, 2);
      if (s.w.shot === 'flame') puff(s.tx, s.ty, s.tz, 'fire', 9, 1.5, 0.09, 4);
      if (s.w.shot === 'ice') puff(s.tx, s.ty, s.tz, 'ice', 9, 1.4, 0.08, 3);
    }
    burst(s.w, s.dm, s.by, s.e, s.tx, s.tz);
  }
};
const stepFight = (u, dt) => {
  const k = u.task,
    w = U[u.type],
    e = k.e,
    L = nanti.led(u),
    h = k.home && L ? [L.x, L.z] : k.home,
    W = wild(u) && !u.duel,
    c = W ? nest(u) : u.camp ? [u.camp.x, u.camp.z] : h,
    far = c ? Math.hypot(c[0] - u.x, c[1] - u.z) : 0,
    /* monster yang masih tenang tetap diserang kalau hero yang diikuti sedang menyerangnya */ mate =
      L?.task?.t === 'atk' && L.task.e === e,
    /* sasaran hero yang diikuti tidak diganti dengan musuh lain */ lock = mate && !isBot(u.foe),
    gone = e.dead || e.hid || !canHit(u.type, e) || nanti.strays(u, e) || (h && !k.man && !mate && calm0(u, e)) || (W && !inNest(u, e)),
    back = s => {
      u.sk = s;
      if (u.camp) {
        idle(u);
        u.wt = 0;
      } else if (k.terus && !L) {
        move(u, ...k.terus.map(Math.floor), k.terus);
        Object.assign(u.task, { am: 1, to: k.terus });
      } else if (far > 1 && !L) {
        move(u, Math.floor(h[0]), Math.floor(h[1]), h);
        /* mode malam: yang pulang sendiri boleh dipanggil membela bangunan di jalan */ if ((k.bela || (kini.mlm && u.foe !== 1 && !k.man)) && u.task) Object.assign(u.task, { pt: 1, pos: h });
      } else idle(u);
    };
  /* yang membela bangunan boleh jauh dari tempatnya, asalkan lawannya masih di dekat bangunan itu */
  if (
    far > (W ? ROAM - 0.3 : u.camp ? MW.camp.leash : eyes(u) + 6) &&
    !(k.bela && (e.dead || away(k.bela, e.x, e.z) <= BELA))
  ) {
    back(1);
    return true;
  }
  /* temboknya sudah roboh: kembali ke sasaran yang tadi terhalang */
  if (gone && k.lalu && !k.lalu.dead && !k.lalu.hid) {
    attack(u, k.lalu, h);
    u.task.man = k.man;
    return true;
  }
  if (gone || !inR(u, e)) {
    const n = u.duel ? null : seek(u, wild(u) ? eyes(u) + 2 : 9, !h);
    if (n) attack(u, n, h);
    else back(0);
    if (!gone && !u.duel && !h) toast(`${w.n} tidak bisa menyerang sasaran dalam ${dec(w.mn)} petak.`);
    return true;
  }
  /* monster pindah ke sasaran yang jelas lebih dekat, walaupun bukan itu yang menyerangnya */
  if (W && (u.sk = (u.sk || 0) - dt) <= 0) {
    u.sk = 0.3;
    const D = o => away(o, u.x, u.z),
      n = seek(u, Math.max(eyes(u), D(e)));
    if (n && n !== e && (grade(u, n) < grade(u, e) || D(n) < D(e) - 0.4)) {
      attack(u, n, h);
      return true;
    }
  }
  /* yang maju sendiri mendahulukan lawan yang bisa menyerang, lalu yang jelas lebih dekat. Yang sudah memukul baru pindah kalau bedanya jauh */
  if (!W && !w.pri && h && (!k.man || k.bela) && !lock && !u.duel && (u.sk = (u.sk || 0) - dt) <= 0) {
    u.sk = 0.4;
    const n = seek(u, eyes(u)),
      D = o => away(o, u.x, u.z) + sesak(u, o);
    if (n && n !== e && (rank(n) < rank(e) || (rank(n) === rank(e) && !k.lalu && D(n) < D(e) - (k.on ? 2.5 : 1)))) {
      attack(u, n, h);
      return true;
    }
  }
  /* yang punya daftar pri pindah ke sasaran yang lebih didahulukan. Sasaran yang ditunjuk pemain tidak diganti, dan mesin bot hanya pindah ke yang ada di daftar pri */
  if (w.pri && !u.duel && !lock && (h ? !k.man : isBot(u.foe)) && grade(u, e) > 0 && (u.sk = (u.sk || 0) - dt) <= 0) {
    u.sk = 0.3;
    const n = seek(u, eyes(u));
    if (n && grade(u, n) < (h ? grade(u, e) : Math.min(grade(u, e), w.pri.length / 10))) {
      attack(u, n, h);
      return true;
    }
  }
  /* jarak dekat: kalau sudah dua kali mendekat (k.n) dan sasarannya masih bergeser di petak sebelah, pukul saja dari situ */
  const d = reachOf(u, e),
    melee = w.rg < 2;
  if (
    d <= rangeOf(u) + (k.on || (melee && k.n > 1) ? 0.7 : 0) &&
    !(/* jarak 1: berjalan sampai ke petak sebelahnya, yang lebih jauh berhenti begitu sasarannya terjangkau */ w.rg < 1.5 && u.path)
  ) {
    u.path = null;
    k.on = true;
    k.n = 0;
    u.face = Math.atan2(e.x - u.x, e.z - u.z);
    if (u.cd <= 0) fire(u, e);
    return true;
  }
  /* sasaran yang berpindah dikejar: jalannya dihitung ulang paling sering tiap setengah detik */
  k.on = false;
  k.rt = (k.rt || 0) - dt;
  /* sasaran yang masih jauh cukup dikejar kira-kira dulu */
  const mv = !u.duel && Math.hypot(e.x - k.px, e.z - k.pz) > Math.max(0.8, d * 0.12);
  if (!u.path || (mv && k.rt <= 0)) {
    if (!u.path && !mv && u.halang && !u.halang.dead && u.halang !== e && kini.blds.includes(u.halang) && !ally(u, u.halang)) {
      /* terhalang tembok lawan: temboknya dirobohkan dulu */
      const o = u.halang;
      attack(u, o, h);
      Object.assign(u.task, { lalu: e, man: k.man });
      return true;
    }
    if (k.px != null && u.penuh && !u.path && !mv) {
      /* sekeliling sasarannya penuh: cari musuh lain di dekatnya, atau tunggu giliran. px kosong = sasarannya baru saja diganti, jadi dicoba didekati dulu. Tanpa itu, unit yang dikelilingi sasaran penuh berganti sasaran tiap langkah dan tidak pernah bergerak */
      if (k.rt > 0) return false;
      if (!lock && !u.duel) {
        u.shun = e;
        u.shunT = S.time + 2;
        const n = seek(u, k.man ? 5 : eyes(u));
        if (n) {
          attack(u, n, h);
          /* sasaran yang ditunjuk pemain dilanjutkan lagi sesudahnya */ if (k.man)
            Object.assign(u.task, { man: k.man, lalu: k.lalu || e });
          return true;
        }
      }
      k.n = 0;
    }
    if (mv) k.n = 0;
    if (k.n++ > 3) {
      if (W || lock || h) {
        u.shun = e;
        u.shunT = S.time + 5;
        /* monster: siapa pun yang lain di wilayahnya. Pengikut hero: musuh lain di dekatnya */ const n = seek(u, W ? ROAM * 2 : eyes(u));
        if (n) {
          attack(u, n, h);
          return true;
        }
      }
      back(3);
      if (!u.duel && !h) toast(w.n + ' tidak bisa mencapai sasaran.');
      return true;
    }
    k.px = e.x;
    k.pz = e.z;
    k.rt = 0.5;
    /* Kapal Pengebom melayang tepat di atas sasarannya */ go(
      u,
      box(e),
      U[e.type]?.body > 1 ? 2 : 1,
      melee,
      w.air && melee ? mid(e) : undefined
    );
    if (u.penuh) k.rt = 1;
  }
  return false;
};
const addDum: (...a: any[]) => any = (x, z, kind = 0) => {
  const air = kind === 1,
    s = kind === 2 ? 2 : 1;
  /* gubuk butuh 2x2 petak kosong: cari yang terdekat, supaya tidak menimpa bangunan pemain */
  if (s > 1) {
    let b = null,
      m = 12;
    for (let j = 1; j < kini.N - 2; j++)
      for (let i = 1; i < kini.N - 2; i++) {
        const d = Math.hypot(i - x, j - z);
        if (
          d < m &&
          free(i, j) &&
          free(i + 1, j) &&
          free(i, j + 1) &&
          free(i + 1, j + 1) &&
          !kini.units.some(u => !U[u.type].air && u.x > i - 0.4 && u.x < i + 2.4 && u.z > j - 0.4 && u.z < j + 2.4)
        ) {
          m = d;
          b = [i, j];
        }
      }
    if (!b) return;
    [x, z] = b;
  } else if (!air) {
    const f = freeNear(x, z);
    if (!f) return;
    [x, z] = f;
  }
  const e = {
    k: 'dum',
    id: 'd' + kini.uid++,
    i: x,
    j: z,
    s,
    x: x + s / 2,
    z: z + s / 2,
    h: s > 1 ? 1.7 : 1.4,
    air,
    dmg: 0,
    dead: false,
    back: 0,
    shake: 0,
    m: mesh(GEO[air ? 'kite' : s > 1 ? 'hut' : 'dummy'])
  };
  if (!air) nanti.setOcc(e, e);
  e.m.position.set(e.x, air ? 3.2 : 0, e.z);
  e.m.rotation.y = s > 1 ? 0 : 0.4;
  scene.add(e.m);
  kini.dums.push(e);
};

export {
  GR,
  addDum,
  attack,
  away,
  bound,
  calm0,
  choose,
  crewed,
  dropWard,
  enlist,
  eyes,
  gridUp,
  hitungSerbu,
  guard,
  hoopG,
  inR,
  launch,
  nest,
  paint,
  pri,
  priT,
  rangeOf,
  rank,
  reach,
  reachOf,
  rivals,
  seek,
  shoot,
  stepFight,
  stepShots,
  stepWards,
  ward,
  wards,
  wild
};
