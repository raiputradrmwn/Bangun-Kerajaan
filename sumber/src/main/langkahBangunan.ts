/* Satu langkah untuk tiap bangunan. */
import { kini, nanti } from '../inti/kini';
import { calm, touchy } from '../inti/dasar';
import { B, HL, HO, HOP, MW, SHOP, UPS, gunOf, gunR, homePop, nextLv } from '../data/bangunan';
import { U, dec } from '../data/unit';
import { TL } from '../data/malam';
import { KIN, LEND } from '../data/hero';
import { NET, berkah, heroMax, isBot, owner, purse } from '../inti/kerajaan';
import { TOP } from '../gambar/model';
import { scene } from '../gambar/adegan';
import { hilang } from '../gambar/pasukan';
import { puff } from '../gambar/partikel';
import { freeNear, mid, tutup } from '../peta/jalur';
import { crewCap } from './sumberdaya';
import { sfx } from '../suara/bunyi';
import { say, toast } from '../antarmuka/pesan';
import { addUnit, loadOf, move } from './unit';
import { burst, flies, hpOf, lend, listing, maxHp, nameOf, opens, tier } from '../tempur/hp';
import { choose, enlist, rank, rivals, shoot } from '../tempur/serangan';
import { priceOf, zap } from './hero';
import { RAID, waveOf, waveT } from './raid';
import { GIFT, depan, giveGift, offSc, setLv, setOcc } from './bangunan';
import { stepCamp } from './kamp';
import { pry, repair, stepRes, unpile } from './toko';
import { relT } from './pindah';

const delBld = b => {
  setOcc(b, null);
  hilang(b.m);
  if (b.sc) scene.remove(b.sc);
  kini.blds = kini.blds.filter(o => o !== b);
  if (b.pg) kini.pagar = kini.blds.some(o => o.pg);
  kini.sel = kini.sel.filter(o => o !== b);
  nanti.miniBase(b.i, b.j, b.s);
};
nanti.delBld = delBld;

/* unit baru keluar di depan bangunan lalu menuju titik kumpul */
const spawn = (b, t) => {
  const [x, z] = mid(b),
    r = b.rally,
    [tx, tz] = r ? (r.e ? mid(r.e) : [r.x, r.z]) : depan(b, 1, 0.5),
    dx = tx - x,
    dz = tz - z,
    l = Math.hypot(dx, dz) || 1,
    f = freeNear(x + (dx / l) * (b.s / 2 + 0.8), z + (dz / l) * (b.s / 2 + 0.8));
  if (!f) return null;
  const u = addUnit(t, f[0] + 0.5, f[1] + 0.5),
    R = purse(b.foe).roster;
  /* celah di antara bangunan yang menempel bukan tempat keluar */ if (!U[t].air) pry(u);
  if (b.foe) enlist(u, b.foe);
  if (!b.foe && !NET.proxy && !U[t].hero) sfx('ready');
  if (r) nanti.command([u], r.e && !r.e.dead && r.e.gold !== 0 ? r.e : null, tx, tz);
  else if (t !== 'worker') {
    const [gx, gz] = depan(b, 2.5, (Math.random() - 0.5) * 4),
      g = freeNear(gx, gz);
    if (g) move(u, ...g);
  }
  if (U[t].hero) {
    const old = R[t];
    /* yang mengikutinya sebelum gugur menyusul lagi */ for (const o of kini.units)
      if (o.lead?.dead && o.lead.type === t && owner(o, u)) o.lead = u;
    if (old) Object.assign(u, { lv: old.lv, xp: old.xp, bag: old.bag || [] });
    else R[t] = { lv: 1, xp: 0 };
    if (old) toast(nameOf(u) + ' bangkit kembali.', 5);
    else if (Object.keys(R).length >= heroMax()) toast(`${U[t].n} datang. ${heroMax()} hero sudah terpilih dan tidak bisa diganti.`, 5);
    say(x, b.h + 0.8, z, U[t].n, '#ffe07a');
    puff(x, 1.2, z, 'gold', 16, 1.8, 0.08, 4);
    puff(u.x, 1, u.z, 'gold', 14, 1.4, 0.07, 4);
  }
  return u;
};
nanti.spawn = spawn;

/* menara yang sudah di-upgrade menyerang musuh terdekat; sasarannya dipertahankan sampai tumbang atau keluar jangkauan. Kalau tg lebih dari 1, musuh terdekat lainnya ikut diserang. kick = hentakan bagian atasnya saat menyerang */
/* serangan menara, juga Rumah dan Balai mulai level 2 */
const stepTower = (b, dt) => {
  const w = gunOf(b),
    R = gunR(b, w) + (TL[b.tl]?.rg || 0),
    far = e => Math.hypot(e.x - b.x, e.z - b.z),
    near = e => !e.dead && !e.hid && (!flies(e) || !!w.aa) && far(e) <= R;
  b.cd = Math.max(-dt, b.cd - dt);
  /* menara bot, semua Rumah, dan semua Balai melihat sekeliling lima kali per detik */ if (
    (isBot(b.foe) || !b.kind) &&
    (b.sk = (b.sk || 0) - dt) > 0 &&
    (b.cd > 0 || !b.aim)
  )
    return;
  b.sk = 0.2;
  const all = rivals(b, b.x, b.z, R),
    l0 = all.filter(near);
  if (!b.aim || !near(b.aim) || l0.some(e => rank(e) < rank(b.aim))) b.aim = choose(b, l0);
  if (!b.aim || b.cd > 0) return;
  b.cd = Math.min(b.cd, 0) + w.cd;
  b.kick = 1;
  const dm =
      (w.dmg + (B[b.type].mach ? tier(b, 'mach').ma : 0)) *
      (kini.mlm && b.foe !== 1 ? (TL[b.tl]?.dmg || 1) * (1 + (berkah('menara', b.foe) + kini.terang(b)) / 100) : 1),
    l = [b.aim];
  if (w.tg > 1)
    l.push(
      ...all
        .filter(e => e !== b.aim && near(e))
        .sort((p, q) => far(p) - far(q))
        .slice(0, w.tg - 1)
    );
  for (const e of l) {
    nanti.evt(1, b, e);
    volley(b, e, dm);
  }
};
/* tembakan menara b ke e. Dipakai juga di layar teman, dengan dm 0 */
const volley = (b, e, dm) => {
  const w = gunOf(b),
    [r, y] = TOP[b.kind]?.p || HOP[b.type],
    d = Math.hypot(e.x - b.x, e.z - b.z) || 1,
    x = b.x + ((e.x - b.x) / d) * r,
    z = b.z + ((e.z - b.z) / d) * r;
  if (w.shot) shoot(b, w, e, dm, x, y, z);
  else {
    zap(e, [x, y, z]);
    burst(w, dm, b, e, e.x, e.z);
  }
  if (w.shot === 'ball') puff(x, y, z, 'smoke', 6, 0.6, 0.13, -0.5);
};
const stepBld = (b, dt) => {
  const [x, z] = mid(b);
  if (b.rel && !b.done) {
    b.prog += dt / Math.max(0.1, relT(b.type));
    if (b.prog >= 1) {
      b.prog = 1;
      b.done = true;
      b.rel = 0;
      offSc(b);
      sfx('built', x, z);
      puff(x, 0.4, z, 'dust', 24, 1.8, 0.2, 3);
      say(x, b.h + 0.4, z, B[b.type].n + ' selesai dipindahkan', '#ffffff');
    }
    b.m.position.y = -(1 - b.prog) * b.h * 1.15;
    return;
  }
  if (!b.done) {
    let n = 0;
    for (const u of kini.units) if (u.task?.t === 'build' && u.task.b === b && u.task.st === 'work') n++;
    if (n) b.prog += (dt / B[b.type].time) * (1 + 0.5 * (n - 1));
    if (b.prog >= 1) {
      b.prog = 1;
      b.done = true;
      if (b.sc) {
        scene.remove(b.sc);
        b.sc = null;
      }
      if (b.pg) {
        /* mulai sekarang menghalangi jalan: yang berdiri di atasnya bergeser, dan yang lewat di situ mencari jalan lain */
        tutup(b);
        unpile(b);
        b.m.position.y = 0;
        sfx(b.type === 'gate' ? 'built' : 'ham', x, z);
        puff(x, 0.3, z, 'dust', b.type === 'gate' ? 14 : 5, 1, 0.14, 3);
        if (b.type === 'gate') say(x, b.h + 0.4, z, B.gate.n + ' selesai', '#ffffff');
        return;
      }
      sfx('built', x, z);
      puff(x, 0.4, z, 'dust', 24, 1.8, 0.2, 3);
      say(x, b.h + 0.4, z, B[b.type].n + ' selesai', '#ffffff');
      if (b.type === 'tower')
        toast(`${B.tower.n} selesai, tetapi belum bisa menyerang. ${touchy ? 'Ketuk' : 'Klik'} menaranya untuk memilih upgrade.`, 6);
      if (b.type === 'multi')
        toast(`${B.multi.n} selesai. ${touchy ? 'Ketuk' : 'Klik'} bangunannya untuk memilih ${MW.shop.n} atau ${MW.camp.n}.`, 6);
    }
    b.m.position.y = -(1 - b.prog) * b.h * (b.pg ? 0.84 : 1.15);
    return;
  }
  b.m.position.y = 0;
  if (gunOf(b)) stepTower(b, dt);
  if (b.dmg > 0) repair(b, x, z, dt);
  fume(b, x, z, dt);
  if (b.res) stepRes(b, x, z, dt);
  if (b.kind === 'camp' && !b.duel) stepCamp(b, dt);
  if (b.up != null && b.type === 'house') {
    b.up += dt;
    if (b.up >= nextLv(b).time) {
      b.up = null;
      setLv(b, b.lv + 1);
      offSc(b);
      const w = HO[b.lv];
      sfx('built', x, z);
      puff(x, 0.4, z, 'dust', 22, 1.6, 0.18, 3);
      puff(x, 2.4, z, 'gold', 12, 1.8, 0.09, 4);
      say(x, b.h + 0.5, z, 'Level ' + b.lv, '#ffe07a');
      toast(
        `Rumah naik ke level ${b.lv}. Menampung ${homePop(b.lv)} populasi dan menyerang musuh dalam ${dec(w.rg)} petak, serangan ${dec(w.dmg)}.`,
        5
      );
    }
  } else if (b.up != null) {
    b.up += dt;
    if (b.up >= HL[b.lv + 1].time) {
      b.up = null;
      setLv(b, b.lv + 1);
      offSc(b);
      const gf = giveGift(b),
        o = opens(b.lv),
        t = Object.keys(SHOP)
          .filter(
            s =>
              nanti.has(s, b.foe) &&
              SHOP[s].some(k => Object.values<any>(UPS[k]).some((d, i) => d.lv === b.lv && i >= purse(b.foe).tech[k]))
          )
          .map(s => B[s].n);
      sfx('built', x, z);
      puff(x, 0.6, z, 'dust', 30, 2, 0.2, 3);
      puff(x, 3, z, 'gold', 14, 2, 0.1, 4);
      say(x, b.h + 0.6, z, 'Level ' + b.lv, '#ffe07a');
      toast(
        `Balai Utama naik ke level ${b.lv}. Pekerja sekarang bisa sampai ${crewCap(b.foe || 0)}. Sekali angkut ${loadOf('gold', b.foe)} emas atau ${loadOf('wood', b.foe)} kayu.${HL[b.lv].chop < HL[b.lv - 1].chop ? ` Memotong kayu sekarang ${dec(HL[b.lv].chop)} detik.` : ''}${gunOf(b) && !HL[b.lv - 1].dmg ? ` Balai menyerang ${gunOf(b).tg > 1 ? `sampai ${gunOf(b).tg} musuh sekaligus` : 'musuh di dekatnya'}.` : ''}${gf ? ` Satu ${U[GIFT.t].n} gratis datang.` : ''}${o ? ` Barak bisa melatih ${o}.` : ''}${t.length ? ` Upgrade baru terbuka di ${listing(t)}.` : ''}${b.lv !== LEND.lv ? '' : Object.keys(KIN).some(k => lend(k, b.foe)) ? ' Pasukan sekarang memakai skill hero.' : ' Panggil hero supaya pasukan ikut memakai skillnya.'}${b.lv === LEND.lv ? ' Pasukan juga bisa membawa satu item.' : ''}${/* wave yang menunggu level ini mulai dihitung */ waveOf(b.foe || 0)?.lv === b.lv && !purse(b.foe || 0).rt ? ` Raid ${waveT(purse(b.foe || 0).rv || 0)} datang ${RAID.every / 60} menit lagi.` : ''}`,
        8
      );
    }
  } else if (b.q.length) {
    const q = b.q[0];
    q.t += dt;
    if (q.t >= priceOf(q.type, b.foe).time && spawn(b, q.type)) b.q.shift();
  }
};
/* asap dan percikan bangunan b: cerobong, altar, dan kebakaran kalau HP-nya di bawah setengah. Dipakai juga di layar teman */
const fume = (b, x, z, dt) => {
  if (!calm && b.dmg > 0) {
    const v = hpOf(b) / maxHp(b);
    if (v < 0.5 && (b.sm -= dt) < 0) {
      b.sm = 0.22;
      puff(
        x + (Math.random() - 0.5) * b.s * 0.6,
        b.h * 0.55,
        z + (Math.random() - 0.5) * b.s * 0.6,
        v < 0.25 && Math.random() < 0.6 ? 'fire' : 'soot',
        1,
        0.3,
        b.s * 0.045,
        -0.5
      );
    }
  }
  if (b.type === 'altar' && !calm && (b.puff -= dt) < 0) {
    b.puff = b.q.length ? 0.16 : 0.7;
    puff(x + (Math.random() - 0.5) * 0.8, 1.1, z + (Math.random() - 0.5) * 0.8, 'gold', 1, 0.25, 0.05, -0.4);
  }
  if ((b.type === 'house' || b.type === 'hall') && !calm && (b.puff -= dt) < 0) {
    b.puff = 0.55;
    const o = b.type === 'house' ? [-0.45, b.lv > 2 ? 2.65 : 2.1, -0.4] : [-1.65, 4, 1.65];
    if (b.type === 'house') puff(x + o[0], o[1], z + o[2], 'smoke', 1, 0.18, 0.13, -0.5);
  }
};

export { delBld, fume, spawn, stepBld, volley };
