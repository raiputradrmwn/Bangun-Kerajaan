/* Memindahkan bangunan. */
import { kini, nanti } from '../inti/kini';
import { B } from '../data/bangunan';
import { dec } from '../data/unit';
import { tune } from '../inti/kerajaan';
import { puff } from '../gambar/partikel';
import { farT } from './sumberdaya';
import { pay, toast } from '../antarmuka/pesan';
import { idle, leave, toDrop, walkTo } from './unit';
import { titleB } from '../tempur/hp';
import { arahAir, putSc, putar, setOcc, whyNot } from './bangunan';
import { unpile } from './toko';

/* ===== MEMINDAHKAN BANGUNAN ===== jenis di RELOC yang sudah selesai dibangun bisa dipindahkan ke tempat lain di area kota sendiri, dengan aturan letak yang sama seperti membangun. Biaya dan lamanya tune.movG dan tune.movT persen dari harga dan waktu bangunnya. Berjalan sendiri tanpa pekerja, seperti naik level. Level dan HP yang hilang tetap.
   rel = sedang dipindahkan: sudah di tempat barunya, tetapi done masih false sehingga belum bisa dipakai. relWhy = alasan belum bisa dipindahkan. shiftB = hanya memindahkan letaknya, dipakai juga di layar teman */
const RELOC = ['house', 'mill', 'smith', 'altar', 'rax'],
  /* mode Bertahan Malam: hampir semuanya bisa digeser, murah, dan paling lama 6 detik. Balai dan Pos menempel pada tambangnya, Tembok dan Gerbang cukup dibongkar */ RELOCM =
    ['tower', 'multi', 'obor', 'duri', 'sawah', 'dermaga'],
  GESER = { harga: 20, lama: 6 },
  bisaGeser = t => RELOC.includes(t) || (!!kini.mlm && RELOCM.includes(t)),
  relT = t => (kini.mlm ? Math.min(GESER.lama, (B[t].time * tune.movT) / 100) : (B[t].time * tune.movT) / 100),
  relC = t => {
    const p = kini.mlm ? GESER.harga : tune.movG;
    return { g: Math.round((B[t].g * p) / 100), w: Math.round((B[t].w * p) / 100), time: relT(t) };
  };
const relWhy = b =>
  !bisaGeser(b.type)
    ? `${B[b.type].n} tidak bisa dipindahkan.`
    : b.rel
      ? 'Bangunan ini masih dipindahkan.'
      : !b.done
        ? 'Selesaikan dulu pembangunannya.'
        : b.up != null
          ? 'Tunggu sampai selesai naik level.'
          : b.res
            ? 'Tunggu sampai upgradenya selesai.'
            : b.q.length
              ? b.type === 'altar'
                ? 'Tunggu sampai heronya datang.'
                : 'Tunggu sampai antrean latihannya kosong.'
              : '';
const shiftB = (b, i, j) => {
  const [dx, dz] = [i - b.i, j - b.j];
  setOcc(b, null);
  nanti.miniBase(b.i, b.j, b.s);
  puff(b.x, 0.4, b.z, 'dust', 26, 2, 0.2, 3);
  Object.assign(b, { i, j, x: i + b.s / 2, z: j + b.s / 2, aim: null });
  setOcc(b, b);
  b.m.position.set(b.x, b.m.position.y, b.z);
  if (b.sc) b.sc.position.set(b.x, 0, b.z);
  /* penjaga kamp ikut pindah tempat jaganya */ for (const u of kini.units) if (u.camp === b && u.hm) u.hm = [u.hm[0] + dx, u.hm[1] + dz];
  farT.t = -1;
  unpile(b);
};
/* r = arah hadap barunya, kosong = tetap */
const relTo = (b, i, j, r?) => {
  const no = relWhy(b) || whyNot(b.type, i, j, b.foe || 0, b);
  if (no) {
    toast(no);
    return false;
  }
  if (!pay(relC(b.type), b.foe)) return false;
  shiftB(b, i, j);
  /* yang di tepi air selalu menghadap airnya, sama seperti waktu dibangun */ if (B[b.type].air) r = Math.max(0, arahAir(i, j));
  if (r != null) putar(b, r);
  b.done = false;
  b.prog = 0;
  b.rel = 1;
  b.m.position.y = -b.h * 1.15;
  putSc(b);
  /* pekerja yang sedang mengantar kayu ke sini mencari tempat setor lain, dan yang sedang memperbaikinya menyusul */
  for (const u of kini.units) {
    const k = u.task;
    if (!k) continue;
    if (k.t === 'fix' && k.b === b) {
      leave(u);
      k.st = 'go';
      walkTo(u, b);
    } else if (k.st === 'ret' && u.drop === b) toDrop(u);
    else if (k.b === b && k.t === 'tani') idle(u);
    else if (k.b === b && k.t === 'sembunyi') {
      /* yang berlindung di dalamnya mencari tempat lain */ idle(u);
      u.sm = u.rh = 0;
    }
  }
  toast(`${titleB(b)} dipindahkan, selesai dalam ${dec(relT(b.type))} detik.`, 4);
  return true;
};

export { RELOC, bisaGeser, relC, relT, relTo, relWhy, shiftB };
