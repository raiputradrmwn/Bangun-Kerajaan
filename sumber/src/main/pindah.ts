/* Memindahkan bangunan. */
import { kini, nanti } from '../inti/kini';
import { B } from '../data/bangunan';
import { dec } from '../data/unit';
import { tune } from '../inti/kerajaan';
import { puff } from '../gambar/partikel';
import { farT } from './sumberdaya';
import { pay, toast } from '../antarmuka/pesan';
import { leave, toDrop, walkTo } from './unit';
import { titleB } from '../tempur/hp';
import { putSc, putar, setOcc, whyNot } from './bangunan';
import { unpile } from './toko';

/* ===== MEMINDAHKAN BANGUNAN ===== jenis di RELOC yang sudah selesai dibangun bisa dipindahkan ke tempat lain di area kota sendiri, dengan aturan letak yang sama seperti membangun. Biaya dan lamanya tune.movG dan tune.movT persen dari harga dan waktu bangunnya. Berjalan sendiri tanpa pekerja, seperti naik level. Level dan HP yang hilang tetap.
   rel = sedang dipindahkan: sudah di tempat barunya, tetapi done masih false sehingga belum bisa dipakai. relWhy = alasan belum bisa dipindahkan. shiftB = hanya memindahkan letaknya, dipakai juga di layar teman */
const RELOC = ['house', 'mill', 'smith', 'altar', 'rax'],
  relT = t => (B[t].time * tune.movT) / 100,
  relC = t => ({ g: Math.round((B[t].g * tune.movG) / 100), w: Math.round((B[t].w * tune.movG) / 100), time: relT(t) });
const relWhy = b =>
  !RELOC.includes(b.type)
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
  setOcc(b, null);
  nanti.miniBase(b.i, b.j, b.s);
  puff(b.x, 0.4, b.z, 'dust', 26, 2, 0.2, 3);
  Object.assign(b, { i, j, x: i + b.s / 2, z: j + b.s / 2, aim: null });
  setOcc(b, b);
  b.m.position.set(b.x, b.m.position.y, b.z);
  if (b.sc) b.sc.position.set(b.x, 0, b.z);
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
  }
  toast(`${titleB(b)} dipindahkan, selesai dalam ${dec(relT(b.type))} detik.`, 4);
  return true;
};

export { RELOC, relC, relT, relTo, relWhy, shiftB };
