/* Nomor hero dan perintah ikuti. */
import { kini, nanti } from '../inti/kini';
import { U } from '../data/unit';
import { S, guest, heroMax, isBot, owner, tune } from '../inti/kerajaan';
import { clamp, free, idx } from '../peta/peta';
import { go, los, mid } from '../peta/jalur';
import { toast } from '../antarmuka/pesan';
import { idle, leave } from './unit';
import { canHit, nameOf } from '../tempur/hp';
import { attack, away, bound, calm0, choose, inR, rivals } from '../tempur/serangan';
import { heroSt, heroes } from './hero';

/* ===== NOMOR HERO DAN PERINTAH IKUTI =====
   numbered = hero bernomor, urut dari yang pertama kali dipanggil: t = jenisnya, u = unitnya (null selama gugur). Nomor yang masih kosong diisi contoh hero dari menu Data */
const numbered = () => {
  /* dicari sekali untuk semua nomor, karena dipanggil tiap gambar */
  const h = heroes(),
    l = Object.keys(S.roster)
      .slice(0, heroMax())
      .map(t => ({ t, u: h.find(u => u.type === t) || null }));
  for (const u of kini.units) if (l.length < heroMax() && u.free === 2 && U[u.type].hero && !u.foe && !u.duel) l.push({ t: u.type, u });
  return l;
};
const noHero = (i, o) =>
  toast(
    !o
      ? i
        ? `Belum ada hero ${i + 1}.`
        : `Belum ada hero. ${kini.mlm ? 'Bebaskan yang ditawan monster.' : 'Panggil dulu di Altar Hero.'}`
      : heroSt(o.t) === 'queue'
        ? U[o.t].n + ' sedang dibangkitkan.'
        : `${U[o.t].n} gugur. ${kini.mlm ? 'Ia kembali saat fajar.' : 'Bangkitkan di Altar Hero.'}`
  );
/* nomor SHIPNO di bar hero dan di keyboard = Kapal Udara, juga selama heronya belum dua */
const shipNo = () => (kini.mlm ? 9 : 3),
  myShip = () => kini.units.find(u => U[u.type].hold && !u.foe && !u.duel) || null;
/* memilih u. Kamera pindah kalau u di luar layar, atau kalau ia sudah terpilih */
const toUnit = u => {
  const [x, y] = nanti.scr(u.x, 1, u.z),
    f = document.querySelector('footer').offsetHeight,
    out = x < 30 || x > kini.W - 30 || y < 70 || y > kini.H - f - 10;
  if (out || (kini.sel.length === 1 && kini.sel[0] === u)) nanti.goTo(u.x, u.z);
  nanti.select([u]);
};
/* memilih hero nomor i (mulai dari 0), atau Kapal Udara di nomor SHIPNO */
const pickHero = i => {
  if (i === shipNo() - 1) {
    const s = myShip();
    if (s) toUnit(s);
    else toast(`Belum ada ${U.airship.n}. Latih di Barak, butuh Balai level ${U.airship.lv}.`);
    return;
  }
  const o = numbered()[i],
    u = o?.u;
  if (!u) {
    noHero(i, o);
    const a = o && kini.blds.find(b => b.done && !b.foe && b.type === 'altar');
    if (a) {
      nanti.select([a]);
      nanti.goTo(...mid(a));
    }
    return;
  }
  if (u.ship) {
    nanti.select([u.ship]);
    nanti.goTo(u.x, u.z);
    toast(U[o.t].n + ' ada di dalam kapal ini.');
    return;
  }
  toUnit(u);
};
/* lead = hero yang diikuti unit u, tetap berlaku sampai ada perintah lain untuk u. led = hero itu kalau sedang bisa diikuti, tie = memasang lead dan nomor tempat (fs) di sekelilingnya */
const led = u => (u.lead && !u.lead.dead && !u.lead.ship ? u.lead : null),
  marching = h => !!h.path && h.task?.t !== 'atk';
nanti.led = led;

const tie = (u, h) => {
  u.lead = h || null;
  if (!h) return;
  const s = new Set(kini.units.filter(o => o !== u && owner(o, u) && o.lead?.type === h.type).map(o => o.fs));
  u.fs = 0;
  while (s.has(u.fs)) u.fs++;
};
const follow = (us, h) => {
  const l = us.filter(u => u !== h && u.type !== 'worker' && !u.foe && !u.duel && !u.ship && !bound(u));
  if (!l.length) {
    toast(
      us.some(u => u.type === 'worker')
        ? 'Pekerja tidak bisa mengikuti hero.'
        : us.length
          ? nameOf(h) + ' tidak bisa mengikuti dirinya sendiri.'
          : 'Belum ada unit yang bisa mengikuti.'
    );
    return;
  }
  for (const u of l) {
    /* dua hero tidak bisa saling mengikuti: yang diperintah belakangan yang berlaku */ for (let q = h; q; q = q.lead)
      if (q.lead === u) {
        q.lead = null;
        if (q.task?.t === 'fol') idle(q);
        break;
      }
    u.todo = [];
    tie(u, h);
    u.ft = 0;
    idle(u);
  }
  if (kini.mlm) for (const u of l) u.ps = 0;
  nanti.reguIkut(h);
  toast(`${l.length > 1 ? l.length + ' unit' : nameOf(l[0])} mengikuti ${nameOf(h)}.`);
};
const followNo = i => {
  if (guest()) {
    nanti.cmdOut('a', 'f:' + i);
    return;
  }
  const us = kini.sel.filter(o => o.k === 'unit' && !o.foe),
    o = numbered()[i];
  if (!us.length) toast('Pilih unit yang akan mengikuti hero dulu.');
  else if (!o?.u) noHero(i, o);
  else follow(us, o.u);
};
/* yang ikut lewat tombol Semua ikut: pasukan, mesin, kapal tempur, dan hero lain. Kapal Udara tidak, tetapi tetap bisa disuruh ikut sendiri. Pekerja tidak bisa mengikuti hero */
const troops = h => kini.units.filter(u => u !== h && u.type !== 'worker' && !U[u.type].hold && !u.foe && !u.duel && !u.ship && !bound(u));
/* aims = u bisa menyerang T sekarang: bukan sasaran yang barusan tidak bisa dicapainya (shun) */
const aims = (u, T) => 'dmg' in U[u.type] && canHit(u.type, T) && inR(u, T) && !(T === u.shun && S.time < u.shunT);
/* pengikut u membantu hero menyerang T, juga selama heronya masih berjalan ke sana, atau menyerang musuh lain di dekat T kalau tidak bisa mengenainya. Monster lain yang masih tenang tidak diganggu */
const help = (u, T) => {
  if (!('dmg' in U[u.type])) return false;
  const o = aims(u, T)
    ? T
    : T.k === 'dum'
      ? null
      : choose(
          u,
          rivals(u).filter(o => o.k !== 'dum' && !calm0(u, o) && aims(u, o) && away(o, T.x, T.z) <= 9)
        );
  if (!o) return false;
  attack(u, o, [u.x, u.z]);
  return true;
};
/* pengikut berdiri di tempatnya masing-masing di sekeliling hero, ikut berjalan, dan ikut menyerang. Sasaran hero selalu didahulukan: pengikut yang sedang menyerang musuh lain pindah ke sana, kecuali pengikut bot, yang sasarannya diatur brawl. Kalau heronya pergi, pertarungan yang tertinggal lebih dari 5 petak dilepas */
const stepFollow = (u, dt) => {
  const h = led(u),
    k = u.task;
  if (!h || (k && k.t !== 'fol' && !(k.t === 'atk' && k.home)) || (u.ft = (u.ft || 0) - dt) > 0) return;
  u.ft = 0.3;
  const T = h.task?.t === 'atk' && !h.task.e.dead ? h.task.e : null,
    d = Math.hypot(h.x - u.x, h.z - u.z);
  if (k?.t === 'atk') {
    if ((marching(h) && d > 5 && !(k.bela && h.task?.pt)) || (k.e.k === 'dum' && !T)) idle(u);
    else {
      if (T && k.e !== T && d <= tune.see + 4 && !isBot(u.foe) && aims(u, T)) attack(u, T, [u.x, u.z]);
      return;
    }
  } else if (T && d <= tune.see + 4 && help(u, T)) return;
  const a = u.fs * 2.4,
    r = 1.6 + 0.75 * Math.sqrt(u.fs),
    air = U[u.type].air;
  let p = null;
  for (const s of [1, 0.7, 0.45]) {
    const x = clamp(h.x + Math.cos(a) * r * s, 1, kini.N - 1),
      z = clamp(h.z + Math.sin(a) * r * s, 1, kini.N - 1);
    if (air || (free(Math.floor(x), Math.floor(z)) && los(h.x, h.z, x, z))) {
      p = [x, z];
      break;
    }
  }
  if (p ? Math.hypot(p[0] - u.x, p[1] - u.z) <= 1.3 : d <= 2.6) return;
  const q = p || [h.x, h.z];
  /* yang tertinggal jauh cukup menuju kira-kira ke sana dulu, supaya jalannya tidak dihitung ulang terus-menerus */ if (
    u.path &&
    u.fq &&
    Math.hypot(u.fq[0] - q[0], u.fq[1] - q[1]) < Math.max(1, (d - 6) * 0.4)
  )
    return;
  leave(u);
  u.task = { t: 'fol' };
  u.fq = q;
  const i = Math.floor(q[0]),
    j = Math.floor(q[1]),
    g = [[i, j, i, j], p ? 0 : 1, !p, p || undefined];
  if (p && !air && los(u.x, u.z, ...p)) {
    u.path = [p];
    u.reach = true;
    u.dest = idx(i, j);
    u.goal = g;
  } else {
    go(u, ...g);
    u.ft = u.reach ? clamp(d / 15, 0.3, 2) : 2.5;
  }
};

export { shipNo, follow, followNo, led, marching, myShip, numbered, pickHero, stepFollow, tie, troops };
