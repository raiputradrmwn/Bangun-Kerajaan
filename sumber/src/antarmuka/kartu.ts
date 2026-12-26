/* Kartu perintah: gambar, nama, harga, dan hurufnya. */
import { nanti } from '../inti/kini';
import { S } from '../inti/kerajaan';
import { wajah } from '../gambar/adegan';

const ic = k => `<svg class="i"><use href="#s-${k}"/></svg>`;
const cost = o =>
  `<span class="c">${o.free ? '<em>Gratis</em>' : ''}${o.g ? `<em class="${S.gold < o.g ? 'no' : ''}">${ic('gold')}${o.g}</em>` : ''}${o.w ? `<em class="${S.wood < o.w ? 'no' : ''}">${ic('wood')}${o.w}</em>` : ''}${o.c ? `<em class="${S.coal < o.c ? 'no' : ''}">${ic('coal')}${o.c}</em>` : ''}${o.pop ? `<em class="p">${ic('pop')}${o.pop}</em>` : ''}${o.crew ? `<em class="p">${ic('crew')}${o.crew}</em>` : ''}</span>`;
/* huruf untuk kartu ke-i. Angka dipakai untuk memilih hero */
const KEYS = [...'rtyfgzcvbj'],
  SIGN = { up: 'up', uph: 'up', back: 'back', rel: 'move' },
  signOf = a => SIGN[a.split(':')[0]];
nanti.KEYS = KEYS;

/* nama di kartu: "Menara Es" cukup "Es". pj = panjang: dua kata boleh dua baris, satu kata hurufnya dikecilkan */
const namaB = o => {
  const n = (o.sn || o.n).replace(/^Menara Jaga$/, 'Menara').replace(/^Menara (?=\S)/, '').replace(/^(\S{9,}) \d+$/, '$1');
  return `<b class="${n.length > 8 ? (n.includes(' ') ? 'pj' : 'kc') : ''}"${n === o.n ? '' : ` data-n="${o.n}"`}>${n}</b>`;
};
/* data-d = keterangan lengkapnya, ditampilkan showTip. sy = tanda di pojok gambar untuk naik level, kembalikan, dan pindahkan, bd = angka di pojok gambar (stok atau tingkat). Keduanya untuk kartu tanpa nama */
const card = (a, img, o, fx, i, on?, lock?) =>
  `<button data-a="${a}" class="${lock || S.gold < o.g || S.wood < (o.w || 0) || (o.c && S.coal < o.c) ? 'poor' : ''} ${on ? 'on' : ''}" data-d="${o.d || 'Latih ' + o.n}"><img src="${wajah(img)}" alt="">${signOf(a) ? `<i class="sy"><svg aria-hidden="true"><use href="#s-${signOf(a)}"/></svg></i>` : ''}${o.bd != null ? `<em class="bd" aria-hidden="true">${o.bd}</em>` : ''}<kbd>${(KEYS[i] || '').toUpperCase()}</kbd>${namaB(o)}<span class="${lock ? 'lk' : ''}">${fx}</span>${cost(o)}</button>`;

export { KEYS, card, cost, ic };
