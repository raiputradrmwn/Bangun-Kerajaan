/* Mode Bertahan Malam: menempa item, menaikkan Tembok dan menara, Kapak Baja, dan membangun Pos Tambang dengan satu ketukan. Semuanya langsung jadi begitu dibayar */
import { kini } from '../inti/kini';
import { B, TW } from '../data/bangunan';
import { ITEM } from '../data/item';
import { KAPAK, TB, TEMPA, TL } from '../data/malam';
import { S } from '../inti/kerajaan';
import { puff } from '../gambar/partikel';
import { mid, tersambung } from '../peta/jalur';
import { nearest } from './sumberdaya';
import { sfx } from '../suara/bunyi';
import { pay, say, toast } from '../antarmuka/pesan';
import { jobOf } from './unit';
import { hallLv, nameOf } from '../tempur/hp';
import { itemT, lay, give } from './item';
import { POS, canPlace, gapTo, halangan, maxed, fullB } from './bangunan';
import { buyer } from './toko';
import { raiseAt } from './perintah';
import { kru } from './pekerjaan';

const kurang = lv => {
  if (hallLv(0) >= lv) return false;
  toast(`Butuh Balai Utama level ${lv}.`);
  return true;
};
const tempa = (b, t) => {
  const o = TEMPA[t];
  if (!o || b?.type !== 'smith' || !b.done || kurang(o.lv) || !pay({ g: o.g, w: 0, c: o.c })) return;
  sfx('ham', b.x, b.z);
  puff(b.x, 1, b.z, 'gold', 14, 1.4, 0.08, 4);
  const u = buyer(b, t);
  if (u) {
    give(u, t, u.x, u.z);
    toast(`${ITEM[t].n} dibawa ${nameOf(u)}. ${itemT(t, u.type)}`, 5);
  } else {
    lay(t, b.x, b.z + 2.4);
    toast(`${ITEM[t].n} diletakkan di depan ${B.smith.n}. Belum ada yang bisa membawanya.`, 5);
  }
};
const naikTembok = () => {
  const n = (S.tb || 1) + 1,
    o = TB[n];
  if (!o || kurang(o[3]) || !pay({ g: o[0], w: o[1], c: o[2] })) return;
  S.tb = n;
  for (const b of kini.blds) if (b.pg && !b.foe && b.done) puff(b.x, 0.6, b.z, 'chip', 3, 0.8, 0.07, 2);
  sfx('ham');
  toast(`Semua Tembok dan Gerbang sekarang level ${n}.`);
};
const beliKapak = () => {
  if (S.kapak || kurang(KAPAK.lv) || !pay(KAPAK)) return;
  S.kapak = 1;
  sfx('ham');
  toast('Kapak Baja jadi. Pekerja menebang lebih cepat.');
};
const naikMenara = b => {
  const n = (b?.tl || 1) + 1,
    o = TL[n];
  if (!o || b.type !== 'tower' || !b.kind || !b.done || kurang(o.lv) || !pay(o)) return;
  b.tl = n;
  b.m.scale.setScalar(1 + 0.06 * (n - 1));
  puff(b.x, 2, b.z, 'gold', 18, 1.6, 0.08, 4);
  say(b.x, b.h + 0.6, b.z, `${TW[b.kind].n} level ${n}`, '#ffe07a');
  sfx('ham', b.x, b.z);
};
/* Pos Tambang di tempat kosong terdekat dari tambang m */
const posTambang = m => {
  const no = halangan(m),
    c = kru(0),
    n = B.pos.s,
    R = POS.jauh + n,
    P = [];
  if (no || !c.length || maxed('pos')) {
    toast(no || (c.length ? fullB('pos') : 'Tidak ada pekerja untuk membangun Pos Tambang.'));
    return;
  }
  const w = c.filter(u => jobOf(u)?.t !== 'build' && !u.hid),
    u = nearest({ x: mid(m)[0], z: mid(m)[1] }, w.length ? w : c);
  for (let j = m.j - R; j <= m.j + m.s + R; j++)
    for (let i = m.i - R; i <= m.i + m.s + R; i++) {
      const g = gapTo(m, i, j, n);
      /* di depan mulut tambang kalau bisa, supaya jalan pekerjanya pendek */
      if (g >= POS.dekat && g <= POS.jauh) P.push([g * 2 + Math.hypot(i + n / 2 - mid(m)[0], j + n / 2 - (m.j + m.s + 2)), i, j]);
    }
  P.sort((a, b) => a[0] - b[0]);
  const p = P.find(([, i, j]) => canPlace('pos', i, j) && tersambung(u.x, u.z, [i, j, i + n - 1, j + n - 1], 1, 0));
  if (!p) toast('Tidak ada tanah kosong di sekitar tambang ini. Buka lahan dulu.');
  else if (raiseAt([u], 'pos', p[1], p[2])) {
    u.pin = 1;
    sfx('log');
    toast('Satu pekerja berangkat membangun Pos Tambang. Setelah jadi, penambang pindah ke sana sendiri.', 5);
  }
};
export { beliKapak, naikMenara, naikTembok, posTambang, tempa };
