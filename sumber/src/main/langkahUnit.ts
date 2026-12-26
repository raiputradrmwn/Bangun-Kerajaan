/* Satu langkah untuk tiap unit, dan unit yang gugur. */
import { kini, nanti } from '../inti/kini';
import { calm } from '../inti/dasar';
import { U } from '../data/unit';
import { KIN } from '../data/hero';
import { NET, S, ally, berkah, purse, tune } from '../inti/kerajaan';
import { hgt } from '../peta/peta';
import { hilang } from '../gambar/pasukan';
import { puff } from '../gambar/partikel';
import { box, go, los, mid, untuk } from '../peta/jalur';
import { left, nearTree, nearest, nextTree, tell } from './sumberdaya';
import { sfx } from '../suara/bunyi';
import { say, toast } from '../antarmuka/pesan';
import {
  RUN,
  adjTo,
  axe5,
  axeR,
  broken,
  close,
  deposit,
  fell,
  gold,
  idle,
  leave,
  loadOf,
  look,
  nextFix,
  nextJob,
  lahan,
  onJob,
  resume,
  shaking,
  setorLain,
  toDrop,
  walkTo,
  wood
} from './unit';
import { FLY, burst, dmgOf, hpOf, lag, maxHp, nameOf, stepRest, thaw, wound } from '../tempur/hp';
import { stepAxe, stepBall, stepHeat, stepRam } from '../tempur/jurus';
import { attack, bound, eyes, rank, seek, stepFight, wild } from '../tempur/serangan';
import { bounty, giveXp, heroDown, stepHero } from './hero';
import { grab, handOn, spill, tunda } from './item';
import { board, cargo, enter, pace, putDown } from './kapal';
import { led, marching, stepFollow } from './ikut';
import { slain, stepWild } from './monster';
import { stepFolk } from './raid';

/* ===== UNIT GUGUR ===== bangkai kapal (wrecks) hanya gambar, tidak ikut disimpan */
/* crashes = kapal yang punya crash di U dan sedang jatuh karena kalah: t = detik sampai menyentuh tanah, lalu dm mengenai lawan di sekitarnya seperti serangan biasanya. Jatuhnya lurus ke bawah */
const wrecks = [],
  crashes = [],
  stepCrash = dt => {
    for (let i = crashes.length; i--;) {
      const c = crashes[i];
      if ((c.t -= dt) > 0) continue;
      crashes.splice(i, 1);
      burst(U[c.u.type], c.dm, c.u, null, c.x, c.z);
    }
  },
  perish = u => {
    const l = kini.units.filter(o => o.ship === u),
      was = kini.sel.includes(u);
    u.dead = true;
    sfx(U[u.type].mach ? 'slam' : 'die', u.x, u.z);
    leave(u);
    kini.units = kini.units.filter(o => o !== u);
    kini.sel = kini.sel.filter(o => o !== u);
    if (kini.hover === u) kini.hover = null;
    nanti.catatGugur(u);
    if (wild(u) && !u.duel) slain(u); /* unit, mesin, kapal, dan hero lawan juga memberi XP */
    else if (!u.duel && u.last && S.time - u.lastT < 5 && u.last.foe !== 1 && !ally(u.last, u))
      giveXp(u.x, u.z, bounty(u), u.last.foe || 0);
    if (!U[u.type].air) {
      hilang(u.m);
      puff(u.x, 0.6, u.z, 'dust', 12, 1.2, 0.12, 3);
      if (U[u.type].hero) heroDown(u);
      else if (!u.duel) spill(u);
      return;
    }
    const bo = U[u.type].crash;
    wrecks.push({ m: u.m, x: u.x, z: u.z, y: u.alt || FLY, v: 0, f: u.face, b: bo });
    if (bo && !(hpOf(u) > 0))
      crashes.push({
        u,
        x: u.x,
        z: u.z,
        dm: dmgOf(u) * bo,
        t: Math.sqrt(Math.max(0, (u.alt || FLY) - Math.max(-0.3, hgt(u.x, u.z)) - 1) / 4.5)
      });
    if (!U[u.type].hold) {
      if (!u.duel && !wild(u)) tell(u, nameOf(u) + (bo ? ' jatuh dan meledak.' : ' jatuh.'), 5);
      return;
    }
    putDown(u, l, true);
    for (const o of l) {
      const a = hpOf(o),
        h = Math.max(1, Math.round((a * U[u.type].live) / 100));
      o.dmg = maxHp(o) - h;
      o.alt = 2.6;
      if (a > h) say(o.x, 3, o.z, '-' + (a - h), '#ffb199');
    }
    if (was) kini.sel = [...kini.sel, ...l];
    tell(
      u,
      l.length ? `${nameOf(u)} jatuh. ${l.length} unit selamat, HP masing-masing tinggal ${U[u.type].live}%.` : nameOf(u) + ' jatuh.',
      6
    );
  };
nanti.perish = perish;

const stepWreck = dt => {
  for (let i = wrecks.length; i--;) {
    const w = wrecks[i],
      g = Math.max(-0.3, hgt(w.x, w.z)) + 1;
    w.v += 9 * dt;
    w.y -= w.v * dt;
    if (!w.b) {
      w.x += Math.sin(w.f) * 1.6 * dt;
      w.z += Math.cos(w.f) * 1.6 * dt;
    }
    w.m.position.set(w.x, Math.max(g, w.y), w.z);
    if (!calm) {
      w.m.rotation.x += dt * 0.45;
      w.m.rotation.z += dt * 0.5;
    }
    if (Math.random() < 0.35) puff(w.x, w.y, w.z, Math.random() < 0.35 ? 'fire' : 'soot', 1, 0.4, 0.06, -0.5);
    if (w.y <= g) {
      sfx('blast', w.x, w.z);
      puff(w.x, 0.4, w.z, 'dust', 22, 2.6, 0.15, 4);
      puff(w.x, 0.6, w.z, 'chip', 22, 2.4, 0.11);
      w.b ? puff(w.x, 0.5, w.z, 'fire', 22, 2.6, 0.15, 4) : puff(w.x, 0.5, w.z, 'fire', 5, 1, 0.06, -0.5);
      hilang(w.m);
      wrecks.splice(i, 1);
    }
  }
};

/* makanan tiap sekian detik untuk satu petani di Sawah, atau ikan untuk satu nelayan di Dermaga */
const SAWAH = { tiap: 4, makan: 4, ikan: 6 };
/* satu pohon ditebang 8 detik (4 detik dengan Kapak Baja), kayunya langsung masuk */
const LHN = { t: 8, w: 10 };
const stepLahan = (u, k, t, dt) => {
  if (t.dead) lahan(u, k.lh);
  else if (k.st === 'go') {
    if (adjTo(u, t)) {
      k.st = 'chop';
      u.t = 0;
      look(u, t);
    } else {
      /* pohonnya terkurung pohon lain: kerjakan yang di luar dulu */ if (u.buntu === t || (k.n = (k.n || 0) + 1) > 3) {
        resume(u, k.back);
        return;
      }
      u.buntu = t;
      lahan(u, k.lh);
    }
  } else if ((u.t += (dt * 5) / (LHN.t / (purse(u.foe).kapak ? 2 : 1))) >= 1) {
    u.t -= 1;
    t.cut += tune.treeWood / 5;
    t.shake = 0.35;
    t.dir = Math.atan2(t.x - u.x, t.z - u.z);
    shaking.add(t);
    sfx('chop', t.x, t.z);
    puff((t.x + u.x) / 2, 0.5, (t.z + u.z) / 2, 'chip', 4, 1, 0.05);
    if (left(t) <= 0.01) {
      fell(t, u);
      purse(u.foe).wood += LHN.w;
      say(t.x, 2, t.z, '+' + LHN.w, '#ffd9a6');
      if (!lahan(u, k.lh) && !u.foe && !NET.proxy) toast('Lahannya sudah bersih.');
    }
  }
};
const lihat = (u, p) => untuk(u.foe === 1 ? -1 : u.foe || 0, () => los(u.x, u.z, p[0], p[1]));
const stepUnit = (u, dt) => {
  if (u.dead) return;
  stepRest(u, dt);
  if (u.ship) {
    u.x = u.ship.x;
    u.z = u.ship.z;
    return;
  }
  if (u.bag.length && u.foe !== 1 && !u.duel && (u.bt = (u.bt || 0) - dt) <= 0) {
    u.bt = 1;
    handOn(u);
  }
  if (broken(u)) nanti.repair(u, u.x, u.z, dt);
  if (U[u.type].hero || KIN[u.type]) stepHero(u, dt);
  /* sumbu untuk tombol "Jatuhkan kapal" */
  if (u.fuse > 0) {
    u.fuse -= dt;
    if (Math.random() < 0.4) puff(u.x, u.alt + 0.5, u.z, Math.random() < 0.3 ? 'fire' : 'soot', 1, 0.4, 0.06, -0.5);
    if (u.fuse <= 0) {
      wound(u, hpOf(u));
      return;
    }
  }
  const v = lag(u);
  thaw(u, dt);
  u.cd = Math.max(-dt, u.cd - dt * v);
  u.sw = Math.max(0, u.sw - dt * 2.2);
  if (u.axT > 0) {
    stepAxe(u, dt);
    if (u.dead) return;
  }
  if (u.hwt > 0) {
    stepHeat(u, dt);
    if (u.dead) return;
  }
  if (U[u.type].baS) stepBall(u, dt);
  if (U[u.type].rmS) {
    stepRam(u, dt);
    if (u.dead) return;
  }
  stepFollow(u, dt);
  if (u.task?.t === 'atk' && stepFight(u, dt)) return;
  if (wild(u) && !u.duel && u.task?.t !== 'atk') stepWild(u, dt);
  if (u.camp && u.task?.t !== 'atk') nanti.stepWard(u, dt);
  if (u.tahT > 0) u.tahT -= dt;
  if (u.semT > 0) u.semT -= dt;
  if (u.type === 'folk' && u.task?.t !== 'atk') stepFolk(u, dt);
  /* bangunannya sudah pulih atau hancur sebelum pekerjanya sampai: tidak perlu berjalan sampai ke sana */ if (
    u.path &&
    u.task?.t === 'fix'
  ) {
    const k = u.task,
      b = k.b;
    if (b.k === 'bld' && (b.dmg <= 0 || !kini.blds.includes(b))) nextFix(u, k);
  }
  /* sambil berjalan: musuh yang menghadang (lebih dekat ke tujuannya daripada unit ini) diserang dulu, lalu jalannya dilanjutkan. Yang di belakang dibiarkan, jadi mundur tetap bisa */
  if (u.path && u.task?.am && !u.tn && !led(u) && tune.see && (u.sk = (u.sk || 0) - dt) <= 0) {
    u.sk = 0.3;
    const to = u.task.to,
      d = Math.hypot(to[0] - u.x, to[1] - u.z) - 0.5,
      e =
        d > 1.5 &&
        seek(
          u,
          eyes(u),
          false,
          undefined,
          undefined,
          o =>
            (o.k === 'unit' || !rank(o)) &&
            Math.hypot(o.x - to[0], o.z - to[1]) < d &&
            (o.x - u.x) * (to[0] - u.x) + (o.z - u.z) * (to[1] - u.z) > 0
        );
    if (e) {
      attack(u, e, [u.x, u.z]);
      u.task.terus = to;
      if (stepFight(u, dt)) return;
    }
  }
  if (u.path) {
    let s = pace(u) * v * dt;
    /* titik belok yang sudah dekat dilewati begitu titik sesudahnya terlihat */
    if (u.path.length > 1 && !U[u.type].air && Math.hypot(u.path[0][0] - u.x, u.path[0][1] - u.z) < 0.8 && lihat(u, u.path[1]))
      u.path.shift();
    while (u.path && s > 0) {
      const p = u.path[0];
      if (!p) {
        u.path = null;
        break;
      }
      const dx = p[0] - u.x,
        dz = p[1] - u.z,
        d = Math.hypot(dx, dz);
      if (d > 0.001) u.face = Math.atan2(dx, dz);
      if (d <= s) {
        u.x = p[0];
        u.z = p[1];
        s -= d;
        u.path.shift();
        if (!u.path.length) u.path = null;
      } else {
        u.x += (dx / d) * s;
        u.z += (dz / d) * s;
        s = 0;
      }
    }
    u.w += dt * v;
    if (u.path) return;
  }
  const k = u.task;
  /* yang diam menyerang sendiri lawan yang mendekat */ if (!k) {
    if ((wild(u) && !u.duel) || bound(u)) return;
    if ('dmg' in U[u.type] && !u.duel && tune.see && !u.tn && !(led(u) && marching(u.lead)) && (u.sk = (u.sk || 0) - dt) <= 0) {
      u.sk = 0.3;
      const e = seek(u, eyes(u));
      if (e) attack(u, e, [u.x, u.z]);
    }
    return;
  }
  if (k.t === 'move' || k.t === 'fol') {
    idle(u);
  } else if (k.t === 'run') {
    if ((!k.job && !led(u)) || S.time - (u.lastT ?? -9) >= RUN.wait) onJob(u, k.job);
  } else if (k.t === 'take') {
    const o = k.o;
    if (Math.hypot(o.x - u.x, o.z - u.z) < 0.9) grab(u, o);
    else if (k.n++ < 3) go(u, box(o), 0, false, [o.x, o.z]);
    else {
      idle(u);
      if (k.balik || k.semua) tunda(o);
      else toast(U[u.type].n + ' tidak bisa mencapai item itu.');
    }
  } else if (k.t === 'board') {
    const s = k.s;
    if (!kini.units.includes(s)) idle(u);
    else if (Math.hypot(s.x - u.x, s.z - u.z) <= 3) {
      if (cargo(s) < U[s.type].hold) {
        enter(u, s);
        puff(s.x, 1, s.z, 'dust', 3, 0.6, 0.08, 3);
      } else {
        idle(u);
        toast('Kapal sudah penuh.');
      }
    } else if (s.path || k.n < 3) board(u, s, s.path ? 0 : k.n + 1);
    else {
      idle(u);
      toast(U[u.type].n + ' tidak bisa mencapai kapal.');
    }
  } else if (k.t === 'gold') {
    const m = k.mine;
    if (k.st === 'ret') {
      if (kini.blds.includes(u.drop) && adjTo(u, u.drop)) {
        deposit(u);
        if (m.gold > 0) {
          k.st = 'go';
          go(u, box(m), 1);
        } else idle(u);
      } else if (u.reach === false) setorLain(u);
      else toDrop(u);
    } else if (m.gold <= 0 && k.st !== 'in') {
      const o = nearest(
        u,
        kini.mines.filter(m => m.gold > 0)
      );
      if (o && Math.hypot(mid(o)[0] - u.x, mid(o)[1] - u.z) < 12) gold(u, o);
      else idle(u);
    } else if (k.st === 'go') {
      if (adjTo(u, m)) {
        k.st = 'wait';
        m.q.push(u);
        look(u, m);
      } else {
        idle(u);
        toast('Jalan ke tambang tertutup.');
      }
    }
    if (k.st === 'wait' && !m.in && m.q[0] === u && m.gold > 0) {
      m.q.shift();
      m.in = u;
      u.hid = true;
      u.t = tune.mineT;
      k.st = 'in';
    } else if (k.st === 'in' && (u.t -= dt) <= 0) {
      const j = m.kind === 'coal' ? 'coal' : 'gold',
        n = Math.min(loadOf(j, u.foe), m.gold);
      m.gold -= n;
      u.carry = { k: j, n };
      u.hid = false;
      m.in = null;
      toDrop(u);
      if (m.gold <= 0) {
        toast(
          kini.mlm ? 'Tambang habis. Bangun Pos Tambang di tambang lain.' : 'Tambang habis. Bangun Balai Utama baru di dekat tambang lain.',
          5
        );
        puff(mid(m)[0], 1, mid(m)[1], 'dust', 40, 2, 0.3, 3);
        nanti.setOcc(m, null);
        kini.sel = kini.sel.filter(e => e !== m);
        nanti.miniBase();
      }
    }
  } else if (k.t === 'wood') {
    const t = k.tree;
    if (k.lh) stepLahan(u, k, t, dt);
    else if (k.st === 'ret') {
      if (kini.blds.includes(u.drop) && adjTo(u, u.drop)) {
        deposit(u);
        wood(u, t.dead ? nextTree(t.x, t.z, u.foe) : t);
        if (!u.task) toast('Pohon di sekitar sini habis.');
      } else if (u.reach === false) setorLain(u);
      else toDrop(u);
    } else if (t.dead) {
      if (u.carry.k === 'wood' && u.carry.n >= loadOf('wood', u.foe)) toDrop(u);
      else {
        wood(u, nextTree(t.x, t.z, u.foe));
        if (!u.task) toast('Pohon di sekitar sini habis.');
      }
    } else if (k.st === 'go') {
      if (adjTo(u, t)) {
        k.st = 'chop';
        u.t = u.ax = 0;
        look(u, t);
        if (u.carry.k !== 'wood') u.carry = { k: 'wood', n: 0 };
      } else {
        let o = nearTree(u.x, u.z);
        if (!o || o === t) o = nextTree(u.x, u.z, u.foe);
        if (o && o !== t) wood(u, o);
        else idle(u);
      }
    } else if ((u.t += dt * axeR(u)) >= 1) {
      u.t -= 1;
      u.ax = 0;
      const l = loadOf('wood', u.foe),
        n = Math.min(axe5(l, u.carry.n), left(t));
      t.cut += n;
      u.carry.n += n;
      t.shake = 0.35;
      t.dir = Math.atan2(t.x - u.x, t.z - u.z);
      shaking.add(t);
      sfx('chop', t.x, t.z);
      puff((t.x + u.x) / 2, 0.5, (t.z + u.z) / 2, 'chip', 4, 1, 0.05);
      if (left(t) <= 0) fell(t, u);
      if (u.carry.n >= l) toDrop(u);
    }
  } else if (k.t === 'tani') {
    const b = k.b;
    if (!kini.blds.includes(b)) idle(u);
    else if (!b.done) nextJob(Object.assign(u, { task: { t: 'build', b, back: null } }));
    else if (k.st === 'go') {
      if (adjTo(u, b)) {
        k.st = 'work';
        u.t = u.pn = 0;
        b.type === 'dermaga' ? (u.face = ((b.rot || 0) * Math.PI) / 2) : look(u, b);
      } else idle(u);
    } else {
      u.t = (u.t + dt * 0.8) % 1;
      if ((u.pn += dt) >= SAWAH.tiap) {
        u.pn = 0;
        const ikan = b.type === 'dermaga',
          n = Math.round((ikan ? SAWAH.ikan : SAWAH.makan) * (1 + berkah('panen', u.foe) / 100));
        purse(u.foe).makan = (purse(u.foe).makan || 0) + n;
        say(b.x, ikan ? 2 : 1.2, b.z, '+' + n, ikan ? '#a9dcec' : '#b9e07a');
        if (ikan) {
          const g = u.face,
            s = 1 - (+u.id.slice(1) % 3);
          puff(b.x + Math.sin(g) * 4.2 + Math.cos(g) * s, 0.1, b.z + Math.cos(g) * 4.2 - Math.sin(g) * s, 'air', 4, 0.8, 0.08, 2);
        } else puff(u.x + Math.sin(u.face) * 0.8, 0.3, u.z + Math.cos(u.face) * 0.8, 'leaf', 3, 0.7, 0.06, 1);
      }
    }
  } else if (k.t === 'sembunyi') {
    /* berlindung di dalam bangunan b sampai pagi */ if (!kini.blds.includes(k.b)) {
      idle(u);
      u.sm = 0;
    } else if (k.st === 'go') {
      if (adjTo(u, k.b)) {
        k.st = 'in';
        u.hid = true;
        kini.sel = kini.sel.filter(o => o !== u);
      } else idle(u);
    }
  } else if (k.t === 'build' || k.t === 'fix') {
    const b = k.b,
      fx = k.t === 'fix',
      un = b.k === 'unit';
    if (!(un ? kini.units.includes(b) && !b.ship : kini.blds.includes(b)) || (fx ? b.dmg <= 0 : b.done || b.rel)) {
      fx ? nextFix(u, k) : nextJob(u);
      return;
    }
    /* mesin dan kapal bisa berpindah: pekerja menyusul selama sasarannya bergerak */
    if (un) {
      if (!close(u, b)) {
        k.st = 'go';
        if (!b.path && k.n++ > 3) {
          resume(u, k.back);
          toast(`Pekerja tidak bisa mencapai ${U[b.type].n} itu. Pindahkan dulu ke tanah terbuka.`);
        } else {
          if (b.path) k.n = 0;
          walkTo(u, b);
        }
        return;
      }
      k.n = 0;
      look(u, b);
    }
    if (k.st === 'go') {
      if (un || adjTo(u, b)) {
        k.st = 'work';
        u.t = 0;
        look(u, b);
      } else {
        fx ? resume(u, k.back) : nextJob(u);
        toast('Pekerja tidak bisa mencapai bangunan itu.');
      }
    } else {
      u.t += dt * 1.4;
      if (u.t >= 1) {
        u.t = 0;
        sfx('ham', u.x, u.z);
        puff(u.x + Math.sin(u.face) * 0.6, 0.5, u.z + Math.cos(u.face) * 0.6, 'dust', 3, 0.7, 0.09, 2);
      }
    }
  }
};

export { LHN, SAWAH, crashes, perish, stepCrash, stepUnit, stepWreck, wrecks };
